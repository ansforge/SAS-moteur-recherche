# Etape 3b - Récupération des disponibilités selon géolocalisation

Chaque lot de 25 offres de soins issu de l'index sert à interroger les sources de créneaux : l'agenda SAS (pour les offres ne disposant pas d'une solution interfacée) et l'agrégateur des logiciels de prise de rendez-vous. Les créneaux recherchés couvrent la journée courante `today`, le lendemain `tomorrow` et le surlendemain `afterTomorrow`.

<img src="./img/step-3b-1.png" height="50%" width="50%" title="Recherche des disponibilités" />

- [{Chargement progressif - Disponibilités}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/manager/bakers/useCollectionBaker.js#L143)  
>**[Composable] useCollectionBaker.fetchAndResolveApisBatch()**  
```javascript
  async function fetchAndResolveApisBatch(solrArray) {
    bakingStatus.value = BAKING_STATUS.FETCHING_APIS;
    const results = await fetchApiResults({ solrArray, withSlot: shared.bakingSettings.withSlot });
    bakingStatus.value = BAKING_STATUS.PENDING;
    return results;
  }
```

## Répartition du lot entre les sources de créneaux

- [{Disponibilités - Composition requête}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchApiCalls.composable.js#L122)
>**[Composable] useSearchApiCalls.fetchApiResults()** = répartit le lot courant entre les trois appels, lancés en parallèle  
```javascript
  async function fetchApiResults({ solrArray, withSlot = true }) {
    if (!solrArray || !Array.isArray(solrArray)) return { sapi: {}, agg: {} };

    const cardsForSapi = solrArray?.filter((res) => criteriaForApi(res, 'sas'));
    const cardsForAggregator = solrArray?.filter((res) => criteriaForApi(res, 'aggregator'));

    const {
      doctorsCards: solrDoctorCards,
      sosDoctorsCards: solrSosDoctorCards,
    } = seperateAggregAndSosDoctorsList(cardsForAggregator);

    const results = await resolvePromises({
      sapi: fetchSapiResults(cardsForSapi),
      docAggregator: fetchAggregatorResults({ solrArray: solrDoctorCards, withSlot }),
      sosAggregator: solrSosDoctorCards.length > 0 ? fetchSosAggregatorResults(solrSosDoctorCards) : [],
    });

    return {
      sapi: { solrRes: cardsForSapi, apiRes: results.sapi },
      aggDoctors: { solrRes: solrDoctorCards, apiRes: results.docAggregator },
      aggSosDoctors: { solrRes: solrSosDoctorCards, apiRes: results.sosAggregator },
    };
  }
```

Les offres de soins sont réparties selon les règles suivantes :

| Destination | Offres concernées |
|---|---|
| API calendrier SAS | Professionnels dont la solution de prise de rendez-vous est désactivée (`bs_sas_editor_disabled`), structures (CDS, MSP…) non interfacées, associations SOS Médecins non interfacées |
| Agrégateur - professionnels | Professionnels dont la solution de prise de rendez-vous est active (`bs_sas_editor_disabled === false`) |
| Agrégateur - SOS Médecins | Lieux de consultation des associations SOS Médecins |

>**[Composable] useSearchApiCalls.criteriaForApi()**  
```javascript
  const criteriaForApi = (card, api = 'sas') => {
    if (api === 'sas') {
      return (
        // verification for sos doctors associations
        (cardIsLFC(card) && !card.bs_sas_is_interfaced)
        // verification for health professionals
        || ('bs_sas_editor_disabled' in card && card.bs_sas_editor_disabled !== false)
        // verification for health structures (CDS/MSP...)
        || (!('bs_sas_editor_disabled' in card) && !card.bs_sas_is_interfaced)
      );
    }

    return (
      cardIsLFC(card)
      || card.bs_sas_editor_disabled === false
    );
  };
```

## Appel à l'API calendrier SAS

Le payload est construit à partir des identifiants des offres de soins concernées. La période couvre l'instant présent jusqu'au surlendemain 23h59, dans le fuseau horaire de l'utilisateur.
- [{Disponibilités - Construction payload API SAS}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchApiCalls.composable.js#L150)
>**[Composable] useSearchApiCalls.fetchSapiResults()**  
```javascript
  const fetchSapiResults = async (solrArray) => {
    if (!solrArray) return {};

    // to build SAS-API payload
    const currentTimezone = dayjs.tz.guess();
    const timeZoneHour = currentTimezone === 'Europe/Paris' ? '+01:00' : formatTimeZoneToHour(currentTimezone);
    const currentDate = dayjs().utc(true);
    const startDate = `${currentDate.format('YYYY-MM-DDTHH:mm:ss')}${timeZoneHour}`;
    const endDate = `${currentDate.add(2, 'day').format('YYYY-MM-DD')}T23:59:59${timeZoneHour}`;

    const payload = solrArray.map((card) => epurate({
      nid: card.its_nid,
      rpps: card.ss_field_identifiant_rpps,
      adeli: card.ss_field_personne_adeli_num,
      finess: card.ss_field_identifiant_str_finess || card.ss_field_identifiant_finess,
      siret: card.ss_field_identif_siret,
      rpps_rang: card.ss_field_identifiant_active_rpps,
      cp: card.ss_field_codepostal,
      guid: card.ss_field_identifiant,
      ror: card.ss_field_ident_service_sante_ror,
    }));

    return SearchService.fetchSasResults(
      payload,
      startDate,
      endDate,
    );
  };
```

- [{Disponibilités - Appel API SAS}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/services/search.service.js#L99)
>**[Service] SearchService.fetchSasResults()**  
```javascript
  static async fetchSasResults(payload, start, end) {
    try {
      const res = await ApiPlugin.post(
        `${SAS_JSON_API}/get-slots-by-ps`,
        payload,
        {
          params: {
            start_date: start,
            end_date: end,
          },
        },
      );
      return res?.data || null;
    } catch (e) {
      console.error('Error fetching sas availabilities\n', e);
      return null;
    }
  }
```

## Appel à l'agrégateur

L'agrégateur est désormais interrogé par **identifiant national** (RPPS, à défaut ADELI, préfixé selon le format attendu) et par département de recherche (`searchZone`). Il retourne, pour chaque professionnel, la liste de ses lieux de consultation et leurs créneaux.  
L'appel n'est effectué que si au moins une offre du lot dispose d'une solution de prise de rendez-vous active.
- [{Disponibilités - Construction payload agrégateur}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchApiCalls.composable.js#L184)
>**[Composable] useSearchApiCalls.fetchAggregatorResults()**  
```javascript
  const fetchAggregatorResults = async ({ solrArray }) => {
    const cardsWithEditorEnabled = solrArray.filter((res) => res.bs_sas_editor_disabled === false);
    if (cardsWithEditorEnabled.length === 0) {
      return {};
    }

    const { rppsFormatter, adeliFormatter } = nationalIdFormatter;

    const cardsToParse = [...new Set(cardsWithEditorEnabled.map((card) => {
      if (card.ss_field_identifiant_rpps) {
        return rppsFormatter.addPrefix(card.ss_field_identifiant_rpps);
      }

      return adeliFormatter.addPrefix(card.ss_field_personne_adeli_num);
    }))];

    const natIdList = cardsToParse
      .filter((natId) => !!natId)
      .map((natId) => `nationalIds[]=${natId}`).join('&');

    const payload = `searchZone=${geolocationStore.geolocation?.countyCode || ''}&${natIdList}`;

    return SearchService.fetchAggregatorResults(payload);
  };
```

- [{Disponibilités - Appel API agrégateur}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/services/search.service.js#L58)
>**[Service] SearchService.fetchAggregatorResults()** = `GET /aggregator/agg/practitioner/api/v1/slots`  
```javascript
  static async fetchAggregatorResults(payload) {
    try {
      const res = await ApiPlugin.get(
        `${SAS_AGGREGATOR}?${payload}`,
        {
          headers: {
            Authorization: `bearer ${await resolveAggregatorCookie()}`,
          },
        },
      );
      return res.data || null;
    } catch (e) {
      console.error('Error fetching aggregator availabilities\n', e);
      return null;
    }
  }
```

Les associations SOS Médecins font l'objet d'un appel distinct, par numéro SIRET :
- [{Disponibilités - Appel agrégateur SOS Médecins}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/composables/search/useSearchApiCalls.composable.js#L256)
>**[Composable] useSearchApiCalls.fetchSosAggregatorResults()** = `GET /aggregator/agg/sos-doctors/api/v1/slots?sirets[]=...`  

## Consolidation des créneaux

Les réponses des trois appels sont rapprochées des offres de soins de l'index pour produire des cartes complètes.
- [{Disponibilités - Consolidation}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/helpers/batchNormalizer.js#L37)
>**[Helper] batchNormalizer.normalizeBatch()**  
```javascript
export const normalizeBatch = (
  { sapi, aggDoctors, aggSosDoctors },
  { acceptCreateForAgg = true, isPreciseAddrSearch = false } = {}
) => {
  //aggreg sos
  const normalizedSosDoctors = tryNormalizeAggSosDoctors({ ... });

  //aggreg ps
  const normalizedAggLocations = tryNormalizeAggCompatibleCard({ ... });

  //other ps
  const normalizedSapiLocations = tryNormalizeSapiCompatibleCard({ ... });

  const result = [...normalizedSosDoctors, ...normalizedAggLocations, ...normalizedSapiLocations];

  return sortCardsBySasParticipationAndDistance(result, isPreciseAddrSearch);
};
```

Règles de rapprochement :
- **Agrégateur - professionnels** ([`tryNormalizeAggCompatibleCard`](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/helpers/batchNormalizer.js#L73)) : chaque lieu de consultation retourné est associé à une carte de l'index ayant le même identifiant national. Les [critères de correspondance](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/helpers/aggregator/aggregatorMatchingCriterias.helper.js) sont ensuite essayés dans l'ordre : identifiant de structure, coordonnées géographiques, distance, puis adresse.
  - En cas de correspondance, la carte de l'index est enrichie des créneaux de l'agrégateur.
  - Sinon, une nouvelle carte est créée à partir des données de l'index du même professionnel : un même professionnel peut donc apparaître sur plusieurs lieux de consultation.
  - Les offres de l'index sans réponse de l'agrégateur sont conservées, sans créneau.
- **Agrégateur - SOS Médecins** : seuls les lieux des associations participant au SAS et interfacées sont rapprochés, par SIRET puis par coordonnées géographiques ou distance. Aucune carte n'est créée.
- **API calendrier SAS** : les créneaux sont associés à la carte par identifiant de nœud (`nid`).

Chaque carte produite est marquée `hasSnp` dès qu'elle dispose d'au moins un créneau sur J, J+1 ou J+2.

## Tri des cartes d'un lot

Au sein de chaque lot, les cartes sont réordonnées en quatre groupes :
1. avec créneaux et participant au SAS ;
2. avec créneaux et ne participant pas au SAS ;
3. sans créneau et participant au SAS ;
4. sans créneau et ne participant pas au SAS.

Pour une recherche à l'adresse, chaque groupe est en outre trié par distance croissante.

<img src="./img/step-3b-2.png" height="50%" width="50%" title="Tri des cartes d'une sous-liste" />

- [{Disponibilités - Tri du lot}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/helpers/batchNormalizer.js#L186)
>**[Helper] batchNormalizer.sortCardsBySasParticipationAndDistance()**  
```javascript
const sortCardsBySasParticipationAndDistance = (cards, isPreciseAddrSearch) => {
  const cardsWithSlots = cards.filter((card) => (
    card.slotList
    && (
      card.slotList.today?.length
      || card.slotList.tomorrow?.length
      || card.slotList.afterTomorrow?.length
    )
  ));
...
  let cardsWithSasParticipation = cardsWithSlots.filter((card) => card.bs_sas_participation);
  let cardsWithoutSasParticipation = cardsWithSlots.filter((card) => !card.bs_sas_participation);
  let cardsNoSlotsWithSasParticipation = cardsWithoutSlots.filter((card) => card.bs_sas_participation);
  let cardsNoSlotsWithoutSasParticipation = cardsWithoutSlots.filter((card) => !card.bs_sas_participation);

  if (isPreciseAddrSearch) {
    const sortCardsByDistance = (cardA, cardB) => { ... };

    cardsWithSasParticipation = cardsWithSasParticipation.sort(sortCardsByDistance);
...
  }

  return cardsWithSasParticipation.concat(cardsWithoutSasParticipation, cardsNoSlotsWithSasParticipation, cardsNoSlotsWithoutSasParticipation);
};
```

L'ordre entre les lots successifs est conservé : un lot est toujours affiché après le précédent. L'ordre de l'index ne s'applique donc plus strictement qu'à l'échelle des lots de 25.

Le lot consolidé est ensuite transmis au superviseur de lots (voir [étape 3c](step-3c.md)).

# 
| [Retour à l'accueil](../README.md) | [Page précédente](step-3a.md) | [Page suivante](step-3c.md) |
