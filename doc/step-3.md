# Etape 3 - Chargement progressif du résultat de la recherche

Le chargement progressif est traité par la page `Search.page.vue` de l'application VueJS.
- [{Chargement et navigation}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/pages/search/Search.page.vue#L336)  

Lorsque le composant est monté, la zone de recherche (cercle centré sur le point géolocalisé, de rayon égal au rayon par défaut) est tracée sur la carte, puis la recherche est initialisée.  
Si la géolocalisation a échoué, aucune requête n'est émise : la page affiche directement un message d'absence de résultat.
>**[Page] onMounted()**  
```javascript
onMounted(async () => {
  if (geolocationHasFailed.value) {
    console.warn('Geolocation has failed');
    csm.value.currentStatus.value = SEARCH_STATUS.FINISHED;

    LrmService.trackingLrmGeolocationFailed();

    return;
  }

  nextTick(() => {
    drawTheSearchCircleOnMap();
    map.value.fitBoundsToCircle();
  });

  await initialize();
});
```

## Initialisation

<img src="./img/step-3.png" height="50%" width="50%" title="Initialisation de la page de recherche" />

- [{Initialisation de la recherche}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/pages/search/composables/useSearchActions.js#L82)  
>**[Composable] useSearchActions.initialize()** = charge la configuration puis lance la recherche  
```javascript
  async function initialize() {
    await fetchAndApplyConfiguration();

    await Promise.all([
      useDirectoryFeedBaker().init(),
      launchSearch(),
    ]);
  }
```

>**[Composable] useSearchActions.fetchAndApplyConfiguration()** = récupère en parallèle le contexte nécessaire à la recherche  
```javascript
  async function fetchAndApplyConfiguration() {
    // LRM search config
    await lrmStore.setSpeciality();
    lrmStore.setPrefDoctorId();

    // set aggregator token
    if (!cookie.getCookie('sas_aggregator_token')) {
      await SettingService.fetchAggregatorToken();
    }

    const responses = await resolvePromises({
      currentUser: UserService.getCurrentUser(),
      sasParticipation: SettingService.getSasApiSettingsByParam('sas_participation'),
      snpPopin: SettingService.getSasApiSettingsByParam('popin_snp'),
      orientation: SettingService.getSasApiSettingsByParam('orientation_general'),
      dictionaryFilter: SettingService.fetchFilterDictionary(),
      marketplaceActiveEditors: SearchService.fetchMarketplaceActiveEditors(),
      cptsToFind: SearchService.fetchCPTSListByInseeCode(geolocation.value.inseeCode),
      territories: SettingService.getTerritoriesFull(),
    });
...
    setSpecialNodesCollection({
      rawNodeCards: responses.cptsToFind,
      nodeType: NODE_TYPES.cpts,
    });
...
  }
```

Cette phase prépare notamment :
- la spécialité et le médecin traitant transmis par un logiciel de régulation médicale (LRM), le cas échéant ;
- le jeton d'accès à l'agrégateur de créneaux ;
- la liste des éditeurs de places de marché actifs ;
- la liste des **CPTS** couvrant la commune recherchée (à partir du code INSEE), mise de côté pour être insérée plus tard dans les résultats (voir [étape 3c](step-3c.md)).

## Le gestionnaire de recherche

La recherche est pilotée par un gestionnaire de recherche (`SearchManager`), construit à partir d'un modèle de configuration (*blueprint*).
- [{Modèles de recherche}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchFactory.js#L106)  
>**[Composable] useSearchFactory - SEARCHES_BLUEPRINT** = configuration de la recherche principale  
```javascript
const SEARCHES_BLUEPRINT = {
  [DEFAULT_SEARCH_ID]: {
    numberOfCardPerPage: NUMBER_OF_CARD_PER_PAGE,
    useCollectionBaker: useSmartCollectionBaker,
    useFilterTransformer: useMainSearchFilterTransformer,
    batchOperatorModels: [
      useMorePermissiveNoOutOfBoundsBO,
      useMspWithSasParticipationBatchOperator,
      () => partial(useNodeInsertionBatchOperator, NODE_TYPES.cpts.id, showOrphanCpts),
    ],
    deckOperators: [
      useHealthOffersFFDO,
      ...useSlotFiltersDeckOperators({ ... }),
      partial(useSmartFiltersDeckOperator, { ... }),
    ],
    initiallyAppliedFilters: {
      'health_offers': ['lvl1'],
    },
  },
...
};
```

- [{Gestionnaire de recherche}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/useSearchManager.js#L46)  
>**[Composable] useSearchManager()** = orchestre les briques ci-dessous  

| Brique | Rôle | Détail |
|---|---|---|
| `useCollectionBaker` | Interroge l'index Solr, puis l'API SAS et l'agrégateur, et produit des lots de cartes complètes | [Etape 3a](step-3a.md), [Etape 3b](step-3b.md) |
| `useBatchSupervisor` | Applique une chaîne d'opérateurs à chaque lot (exclusions, insertions) avant de l'ajouter à la collection | [Etape 3c](step-3c.md) |
| `useFilterTransformer` | Construit les filtres proposés à l'utilisateur à partir des facettes Solr | [Etape 3c](step-3c.md) |
| `useDeckManager` | Calcule la liste des cartes à afficher (*deck*) selon les filtres actifs | [Etape 3c](step-3c.md) |
| `usePagination` | Gère la page courante (5 cartes par page) | [Etape 3c](step-3c.md) |

La recherche est lancée sans filtrage préalable sur la disponibilité (`withSlot: false`) : toutes les offres de soins de la zone sont récupérées, puis le filtrage par niveau de recherche s'effectue à l'affichage.
>**[Composable] useSearchActions.launchSearch()**  
```javascript
  const launchSearch = async () => {
    await csm.value?.openTheBakery({
      withSlot: false,
      isPrecise: geolocationIsPrecise.value,
      idNat: searches[0].idNat,
    });
  };
```

## Les deux niveaux de recherche

La page propose deux niveaux de recherche, sous forme de filtres exclusifs :
- **Niveau 1** (par défaut) - *Offre de soins disposant de créneaux disponibles* : cartes ayant au moins un créneau sur J, J+1 ou J+2, médecin traitant et cartes de structure (CPTS, MSP).
- **Niveau 2** - *Accepte de prendre des patients en sus des disponibilités* : professionnels acceptant des patients au-delà de leurs créneaux, ou disposant d'une place de marché active, quelles que soient leurs disponibilités.

Le passage d'un niveau à l'autre ne relance aucune requête : il modifie uniquement les cartes affichées parmi celles déjà récupérées (voir [étape 3c](step-3c.md)).

## Relance de la recherche

La recherche est entièrement relancée (nouveau gestionnaire, collection vidée, CPTS rechargées) lorsque l'utilisateur :
- modifie le rayon de recherche à l'aide du curseur (1 à 100 km) ;
- demande une recherche sur la zone affichée par la carte (nouveau centre obtenu par géocodage inverse).

- [{Relance de la recherche}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/pages/search/composables/useSearchActions.js#L288)  
>**[Composable] useSearchActions.relaunchSearch()**  

Des recherches secondaires peuvent également être ouvertes depuis une carte de structure (membres d'une CPTS ou d'une MSP) ou depuis un regroupement de marqueurs sur la carte. Elles s'empilent au-dessus de la recherche principale et réutilisent la même mécanique, avec leur propre modèle.

# 
| [Retour à l'accueil](../README.md) | [Page précédente](step-2.md) | [Page suivante](step-3a.md) |
