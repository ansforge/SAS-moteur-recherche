# Etape 3a - Récupération de l'offre de soins selon géolocalisation

Après initialisation et à partir du périmètre de recherche issu de la géolocalisation (point central et rayon), l'offre de soins associée à la spécialité est extraite de l'index du référentiel national.

<img src="./img/step-3a-1.png" height="50%" width="50%" title="Recherche de l'offre de soins" />

## Démarrage de la collecte

La collecte des cartes est assurée par un *collection baker*. Pour la recherche principale, `useSmartCollectionBaker` traite d'abord le cas du médecin traitant, puis délègue au baker générique.
- [{Démarrage de la collecte}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/bakers/useSmartCollectionBaker.js#L60)  
>**[Composable] useSmartCollectionBaker.init()**  
```javascript
  const initializePreferredDoctorSearch = async () => {
    if (
      lrmStore.isLrmSearchWithPreferredDoctor
      && !('error_code_sas' in lrmStore.error)
    ) {
      const data = await SearchService.fetchPrefDoctor(lrmStore.prefDoctorId);
...
      const apiRes = await fetchApiResults({ solrArray: data, withSlot: false });
      const prefDoctorCards = batchNormalizer.normalizeBatch({ ...apiRes });

      if (prefDoctorCards) {
        base.bakedBatches.value.push(prefDoctorCards.map((card) => ({ ...card, isPrefDoctor: true })));
      }
    }
...
  };

  const init = async ({
    withSlot = true,
    isPrecise = false,
    searchSeed = null,
  }) => {
    await initializePreferredDoctorSearch();
    await base.init({ withSlot, isPrecise, searchSeed });
  };
```

Pour une recherche LRM qui transmet un médecin traitant, celui-ci est recherché et ses disponibilités sont récupérées avant tout le reste : il forme le premier lot et apparaît donc en tête des résultats. Il reste affiché même s'il exerce hors de la zone de recherche.

## Requête à l'index Solr

Le baker générique interroge l'index par **pages de 100 résultats**. Chaque page est ensuite découpée en **4 lots de 25 offres de soins** (voir plus bas).
- [{Offre de soins - Composition requête}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchApiCalls.composable.js#L37)
>**[Composable] useSearchApiCalls.fetchSolrResults()** = construit les paramètres de la requête Solr  
```javascript
  async function fetchSolrResults({
    page = 1,
    searchSeed,
    quantity,
  }) {
    if (geolocationStore.hasFailed) {
      return null;
    }

    const payload = epurate({
      etb: 'treat',
      page,
      qty: quantity,
      rand_id: searchSeed,
      what: lrmStore.isLrmSearch ? lrmStore.speciality : routeHelper.getUrlParam('text'),
    });

    if (lrmStore.prefDoctorId) {
      payload.pref_doctor = lrmStore.prefDoctorId;
    }

    if (geolocationStore.geolocation) {
      payload.center_lat = geolocationStore.geolocation.latitude;
      payload.center_lon = geolocationStore.geolocation.longitude;
      payload.radius = geolocationStore.geolocation.radius ?? geolocationStore.geolocation.defaultRadius;
      payload.sort = geolocationStore.geolocation.type === 'address' ? 'distance' : 'random';
    }

    const res = await SearchService.getSearchResults(buildQueryParameters(payload));

    return res;
  }
```

Les paramètres transmis sont :
- `what` : la spécialité recherchée (ou transmise par le LRM) ;
- `center_lat`, `center_lon`, `radius` : le périmètre de recherche ;
- `page`, `qty` : la pagination (100 résultats par page) ;
- `rand_id` : une graine aléatoire tirée au début de la recherche, qui garantit un ordre aléatoire stable d'une page à l'autre ;
- `sort` : le tri, qui dépend de la nature de la géolocalisation :
  - `distance` si la géolocalisation est obtenue à partir d'une adresse,
  - `random` dans tous les autres cas, dont département, commune et code postal (utilisation du [mode random de tri de Solr](https://solr.apache.org/docs/8_11_1/solr-core/org/apache/solr/schema/RandomSortField.html)).

La recherche n'est plus restreinte aux offres disposant de créneaux (le paramètre `has_slot` n'est plus envoyé) : le filtrage selon la disponibilité est désormais réalisé côté navigateur (voir [étape 3c](step-3c.md)).

- [{Offre de soins - Appel API index Solr}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/services/search.service.js#L41)
>**[Service] SearchService.getSearchResults()**  
```javascript
  static async getSearchResults(payload, baseUrl = SAS_SOLR) {
    // have to remove all quotations marks added by the payload model
    const currentParams = decodeURI(new URLSearchParams(payload).toString());

    try {
      const result = await ApiPlugin.get(`${baseUrl}?${currentParams}`);
      return result?.data;
    } catch (e) {
      console.error('Error fetching getResults \n', e);
      return { error: 'Error fetching getResults' };
    }
  }
```

## Tri appliqué par l'index

Côté serveur, la requête Solr filtre les offres de soins situées dans le cercle de recherche et applique le tri demandé. Dans les deux cas, les offres participant au SAS sont placées en priorité.
- [{Offre de soins - Filtre géographique et tri Solr}](../web/modules/custom/sas/modules/sas_search/src/Service/SasSolrQueryManager.php#L382)
>**[Service] SasSolrQueryManager.getGeolocationFilterAndSort()**  
```php
    switch ($sort) {
      case SasSolrQueryConstant::SEARCH_SORT_DISTANCE:
        $this->setQueryItem(sprintf(
          'sort=bs_sas_participation desc, geodist(locs_field_geolocalisation_latlon,%s,%s) asc, its_nid desc',
          $center_lat,
          $center_lon
        ));
        break;

      case SasSolrQueryConstant::SEARCH_SORT_RANDOM:
        $this->setQueryItem(sprintf(
          'sort=bs_sas_participation desc, random_%s desc, ds_date_common_for_sort desc, its_nid desc', $this->request->get('rand_id')
        ));
        break;
...
    }

    // Add concentric localisation filter.
    $this->setQueryItem(sprintf('pt=%s,%s', $center_lat, $center_lon));
    $this->setQueryItem('fq={!geofilt}');
    $this->setQueryItem(sprintf('d=%f', $radius));
    $this->setQueryItem('sfield=locs_field_geolocalisation_latlon');
```

<img src="./img/step-3a-2.png" height="50%" width="50%" title="Tri de l'offre de soins" />

Les résultats sont regroupés par lieu d'exercice (`group.field=ss_field_custom_group`) : chaque groupe donne une carte. La requête retourne aussi les facettes qui servent à construire les filtres proposés à l'utilisateur.

Chaque carte contient des éléments de signalétique du professionnel de santé ou de la structure, dont :
- ss_field_identifiant_rpps : identifiant RPPS du PS
- ss_field_identifiant_active_rpps : identifiant RPPS-rang
- ss_field_personne_adeli_num : identifiant ADELI du PS
- ss_field_identifiant_finess / ss_field_identifiant_str_finess : identifiant FINESS
- ss_field_identif_siret : identifiant SIRET
- ss_field_ident_service_sante_ror : identifiant ROR
- ss_field_codepostal : code postal du lieu d'exercice
- locs_field_geolocalisation_latlon : coordonnées du lieu d'exercice
- bs_sas_participation : participation au SAS
- bs_sas_overbooking : accepte des patients en sus de ses disponibilités
- bs_sas_editor_disabled : solution de prise de rendez-vous désactivée (créneaux à rechercher dans l'agenda SAS)
- bs_sas_is_pdm_interfaced : dispose d'une place de marché

## Découpage en lots

- [{Offre de soins - Découpage en lots}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/bakers/useCollectionBaker.js#L101)
>**[Composable] useCollectionBaker.fetchAndResolveSolrBatch()**  
```javascript
  async function fetchAndResolveSolrBatch() {
    bakingStatus.value = BAKING_STATUS.FETCHING_SOLR;
...
    const solrRes = await fetchSolrResults({
      page: currentSolrPageNumber.value,
      quantity: numberOfResultsPerSolrBatch,
      searchSeed,
    });

    currentSolrPageNumber.value++;

    const solrCards = solrRes?.data?.grouped?.ss_field_custom_group?.groups?.map((solrCard) => solrCard?.doclist?.docs[0]) || [];
...
    setFilterFacetsToMonitor({
      solrRes,
      currentFilterFacets: filtersToMonitor,
    });

    const solrLots = divideArrayIntoChunks({
      array: solrCards,
      chunkSize: numberOfCardsPerApiLot.value,
      expectedNumberOfChunks: numberOfApiLotPerSolrBatch,
    });

    bakingStatus.value = BAKING_STATUS.PENDING;
    return solrLots;
  }
```

Chaque lot de 25 offres de soins est ensuite soumis à l'API SAS et à l'agrégateur pour déterminer les créneaux disponibles (voir [étape 3b](step-3b.md)).  
Lorsque les 4 lots d'une page ont été traités, la page Solr suivante est demandée, tant que l'affichage n'a pas assez de résultats. La collecte s'arrête définitivement lorsque l'index ne renvoie plus de résultat.

<img src="./img/step-3a-3.png" height="50%" width="50%" title="Traitement par lots de l'offre de soins" />

>**[Composable] useCollectionBaker.doTheCooking()** = boucle de collecte  
```javascript
  async function doTheCooking() {
    if (solrSlicedRes.value.length === 0) {
      solrSlicedRes.value = await fetchAndResolveSolrBatch();
      if (solrSlicedRes.value.length === 0) {
        closeBakery();
      }
    } else {
      const currentSolrSlicedRes = solrSlicedRes.value.shift();
      if (currentSolrSlicedRes.length === 0) {
        closeBakery();
      } else {
        const apiRes = await fetchAndResolveApisBatch(currentSolrSlicedRes);
        const isPreciseAddrSearch = geolocationStore.geolocation.type === 'address';
        const bakedBatch = batchNormalizer.normalizeBatch({ ...apiRes }, { isPreciseAddrSearch });
        bakedBatches.value.push(bakedBatch);
      }
    }
    await ringTheBell();
  }
```

# 
| [Retour à l'accueil](../README.md) | [Page précédente](step-3.md) | [Page suivante](step-3b.md) |
