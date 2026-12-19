# Etape 3c - Filtrage, ordonnancement et affichage des résultats

Les lots de cartes consolidés à l'[étape 3b](step-3b.md) ne sont pas affichés tels quels. Ils passent successivement par :
1. le **superviseur de lots**, qui exclut ou insère des cartes avant de les ajouter à la collection ;
2. le **gestionnaire de deck**, qui détermine, parmi les cartes de la collection, celles à afficher selon le niveau de recherche et les filtres actifs ;
3. la **pagination**, qui affiche les cartes par pages de 5 et décide de la poursuite de la collecte.

## Superviseur de lots

- [{Superviseur de lots}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/useBatchSupervisor.js#L17)  
>**[Composable] useBatchSupervisor()** = applique en séquence les opérateurs à chaque lot, puis ajoute les cartes à la collection  
```javascript
  const processesTheFirstBakedBatchInTheQueue = async () => {
    const batch = bakedBatches.value.pop();
    if (!batch) return;

    let processedBatch = batch;
    for (const operator of preBatchOperators) {
      processedBatch = await operator.process(processedBatch) ?? processedBatch;
    }

    for (const card of processedBatch) {
      collection.value.set(card.its_nid.toString(), card);
    }

    for (const operator of postBatchOperators) {
      await operator.process(processedBatch);
    }
  };
```

Pour la recherche principale, les opérateurs appliqués sont, dans l'ordre :

| Opérateur | Effet |
|---|---|
| [Exclusion hors zone](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/operators/useNoOutOfBoundsBatchOperator.js) | Retire les cartes dont le lieu d'exercice est situé au-delà du rayon de recherche (par exemple, les lieux créés à partir de l'agrégateur). Le médecin traitant est toujours conservé ([variante permissive](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchFactory.js#L69)). |
| [Exclusion des MSP non participantes](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/operators/useMspWithSasParticipationBatchOperator.js) | Retire les maisons de santé pluriprofessionnelles (MSP) qui ne participent pas au SAS. |
| [Insertion des CPTS](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/operators/useNodeInsertionBatchOperator.js) | Insère la carte d'une CPTS du territoire juste avant la première carte d'un de ses membres. Chaque CPTS n'est insérée qu'une fois. Si la spécialité recherchée est associée aux CPTS (`showOrphanCpts`, voir [étape 2](step-2.md)), les CPTS dont aucun membre n'a été trouvé sont ajoutées en fin de liste. |
| Indexation géographique | Regroupe les cartes par coordonnées, pour les regroupements de marqueurs sur la carte. |

<img src="./img/step-3c-1.png" height="50%" width="50%" title="Exclusions et insertions avant l'ajout aux résultats" />

## Niveaux de recherche et filtres

Toutes les cartes retenues sont conservées dans la collection, y compris celles sans créneau. Le niveau de recherche détermine celles qui sont affichées.

- [{Filtres de niveau de recherche}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/useFilterTransformer.js#L23)  
>**[Composable] useFilterTransformer** = critères associés à chaque filtre  
```javascript
      buildFilter('lvl1', 'Offre de soins disposant de créneaux disponibles', () => true),
      buildFilter('lvl2', 'Accepte de prendre des patients en sus des disponibilités', () => true),
...
    buildFilter('with-slot', 'avec créneaux disponibles', (card) => !!card.hasSnp),
    buildFilter('with-marketplace', 'avec place de marché', (card) => card.bs_sas_is_pdm_interfaced && !!card.marketplaceUrl),
    buildFilter('preferred-doctor', 'médecin traitant', (card) => card.isPrefDoctor),
    buildFilter('visible-by-default', 'à afficher par défaut', (card) => {
      switch (card.type) {
        case NODE_TYPES.cpts.id:
        // SAS-7702: MSP cards should be visible by default
        case NODE_TYPES.msp.id:
          return true;
        default:
          return false;
      }
    }),
...
      buildFilter('respect-lvl2-criteria', 'acceptant de prendre des patients en sus de ses disponibilités', (card) => !!card.bs_sas_overbooking),
```

Les deux niveaux visibles par l'utilisateur activent chacun un ensemble de critères masqués, combinés par un OU logique :

| Niveau | Une carte est affichée si elle… |
|---|---|
| Niveau 1 - *créneaux disponibles* (par défaut) | a au moins un créneau sur J, J+1 ou J+2 **ou** est le médecin traitant **ou** est une carte de structure (CPTS, MSP) |
| Niveau 2 - *en sus des disponibilités* | accepte des patients en sus de ses disponibilités **ou** dispose d'une place de marché active **ou** est une carte de structure (CPTS, MSP) |

<img src="./img/step-3c-2.png" height="50%" width="50%" title="Cartes affichées selon le niveau de recherche" />

>**[Const] SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS**  
```javascript
export const SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS = Object.freeze({
  'lvl1': {
    'health_offers': ['lvl1'],
    'health_offer_package': [
      'preferred-doctor',
      'visible-by-default',
      'with-slot',
    ],
  },
  'lvl2': {
    'health_offers': ['lvl2'],
    'health_offer_package': [
      'respect-lvl2-criteria',
      'visible-by-default',
      'with-marketplace',
    ],
  }
});
```

Les autres filtres proposés à l'utilisateur (types d'établissement, conventionnement, types d'intervention des créneaux, etc.) sont construits à partir des facettes renvoyées par l'index. Ils se combinent aux critères de niveau par un ET logique. Le filtre sur les types d'intervention agit au niveau des créneaux : un créneau qui ne correspond pas est masqué, et une carte sans créneau visible est retirée.

## Gestionnaire de deck

- [{Calcul des cartes à afficher}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/decks/useDeckManager.js#L73)  
>**[Composable] useDeckManager.computeCurrentDeck()** = recalcule la liste des cartes affichées à chaque nouveau lot ou changement de filtre  
```javascript
  async function computeCurrentDeck(filters) {
    for (const operator of preDeckOperators) {
      await operator.process();
    }
...
    for (const category in filters) {
...
        filteredCardIdsPerCategory[category] = computeMultipleArrayFlattening(cardIdsForCurrentCategory, 'OR');
...
    }

    let filteredCardIds = computeMultipleArrayFlattening(Object.values(filteredCardIdsPerCategory), 'AND');
    // Sorts cards according to the order in which they were inserted into the collection.
    filteredCardIds = sortListBasedOnReference(filteredCardIds, self.cards.value);

    // Apply post-deck operators
    for (const operator of postDeckOperators) {
      filteredCardIds = await operator.process(filteredCardIds) ?? filteredCardIds;
    }

    return filteredCardIds;
  }
```

Les cartes affichées conservent l'ordre dans lequel elles ont été ajoutées à la collection : médecin traitant, puis lots successifs dans l'ordre de l'index, chaque lot étant trié comme décrit à l'[étape 3b](step-3b.md).

## Pagination et poursuite de la collecte

Les cartes sont affichées par pages de 5. La collecte est suspendue dès que la page courante **et** la page suivante sont complètes, soit 10 cartes affichables avec les filtres actifs. Elle reprend automatiquement lorsque cette condition n'est plus remplie : passage à la page suivante, ou changement de niveau ou de filtre qui réduit le nombre de cartes affichables.
- [{Condition de poursuite}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/useSearchManager.js#L153)  
>**[Composable] useSearchManager - hasEnoughResult / shouldWeContinueBaking**  
```javascript
  const hasEnoughResult = computed(() => (currentDeckLot.value.length === numberOfCardPerPage
    && currentDeckNextLot.value.length === numberOfCardPerPage));

  const shouldWeContinueBaking = computed(() => {
    switch (self.currentStatus.value) {
      case SEARCH_STATUS.HAS_ENOUGH:
      case SEARCH_STATUS.FINISHED:
        return false;
      default:
        return true;
    }
  });
```

Lorsque l'index ne renvoie plus de résultat, la recherche passe à l'état `FINISHED`. Les familles de filtres sans aucun résultat sont alors masquées. Si aucune carte n'est affichable, un message d'absence de résultat est présenté. En niveau 1, un message de fin de recherche invite l'utilisateur à consulter le niveau 2.

<img src="./img/step-3c-3.png" height="50%" width="50%" title="Poursuite du chargement et fin de la recherche" />

# 
| [Retour à l'accueil](../README.md) | [Page précédente](step-3b.md) | Page suivante |
