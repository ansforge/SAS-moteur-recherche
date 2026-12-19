import dayjs from 'dayjs';

import {
  SAS_SEARCH_EFFECTORS,
} from '@/const';

import {
  nationalIdFormatter,
  buildQueryParameters,
  epurate,
  formatTimeZoneToHour,
  resolvePromises,
  routeHelper,
} from '@/helpers';

import {
  SearchService,
} from '@/services';

import {
  useLrmData,
  useGeolocationData,
} from '@/stores';

export function useSearchApiCalls() {
  const geolocationStore = useGeolocationData();
  const lrmStore = useLrmData();

  /**
   * Call to SOLR - the main entrypoint of data
   * @param {object} _
   * @param {number} _.page
   * @param {number} _.searchSeed
   * @param {number} _.quantity
   * @returns {Promise<import('@/types').SolrSearchGeolocation>}
   */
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

    /** @type {import('@/types').SolrSearchCommon} */
    const res = await SearchService.getSearchResults(buildQueryParameters(payload));

    return res;
  }

  /**
   * Call to SOLR - the main entrypoint of data for structures
   * It let us retrieve health professionals affiliated with a certain structure
   *
   * @param {object} _
   * @param {string} _.idNat - The national id of the structure to look for
   * @param {number} _.page
   * @param {number?} _.searchSeed
   * @param {number} _.quantity
   * @param {boolean} _.withSlot
   * @param {NODE_TYPES[keyof typeof NODE_TYPES]} _.structure
   * @returns {Promise<import('@/types').SolrSearchGeolocation>}
   */
  async function fetchEffectorsFromStructure({
    idNat, page = 1, quantity, latitude, longitude, searchSeed, structure
  }) {
    const payload = epurate({
      center_lat: latitude,
      center_lon: longitude,
      [structure.id_type]: idNat,
      page,
      qty: quantity,
      rand_id: searchSeed,
      sort: searchSeed ? 'random' : 'distance',
    });

    /** @type {import('@/types').SolrSearchCommon} */
    const res = await SearchService.getSearchResults(buildQueryParameters(payload), SAS_SEARCH_EFFECTORS(structure.id));
    return res;
  }

  /**
   * Call sas-api & aggregator & fetch results
   * @param {object} _
   * @param {import('@/types').SolrCard[]} _.solrArray
   * @param {boolean} _.withSlot
   * @returns {Promise<{
   *   sapi: {
   *   solrRes: import('@/types').SolrCard[],
   *   apiRes: import('@/types/api/sas').GetSlotByPsApiResponseWrapper
   * },
   *   aggDoctors: {
   *   solrRes: import('@/types').SolrCard[],
   *   apiRes: import('@/types/api/aggregator').AggEffector[]
   * }
   *   aggSosDoctors: {
   *   solrRes: import('@/types').SolrCard[],
   *   apiRes: import('@/types/api/aggregator').AggSOSOrganization[]
   * }
   * }>}
   */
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

  /**
   * Call sas-api to fetch slots for given cards
   * @param {import('@/types').SolrCard[]} solrArray
   */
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

  /**
   * Call aggregator to fetch slots for given cards
   * @param {object} _
   * @param {import('@/types').SolrCard[]} _.solrArray
   */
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

  /**
   * Helps to separate cards before creating the payload for each api
   * @param {import('@/types').SolrCard} card
   * @param {string} api
   * @returns {boolean}
   */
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

  /**
   * we only check the result is a LFC because it is necessary to send
   * all the LFC to update the glossary in aggregator and update the
   * status of the card => bs_sas_is_interfaced === true through aggregator and Drupal
   * @param {import('@/types').SolrCard} res
   * @returns {boolean}
   */
  function cardIsLFC(res) {
    return (
      res.tm_X3b_und_establishment_type_names?.length
      && res.itm_establishment_types?.length
      && res?.tm_X3b_und_field_precision_type_eg?.length > 0
      && res?.tm_X3b_und_establishment_type_names.some((name) => name.toLowerCase().includes('sos médecin'))
    );
  }

  // #region Handling of Sos Doctors for aggregator

  /**
   * Call aggregator to fetch slots for given sos cards
   * @param {import('@/types').SolrCard[]} solrArray
   * @returns {Promise<import('@/types').SosOrganisation[]>}
   */
  const fetchSosAggregatorResults = async (solrArray) => {
    const { siretFormatter } = nationalIdFormatter;
    const cardsToFormat = [...new Set(solrArray.map((card) => siretFormatter.addPrefix(card.ss_field_identif_siret)))];
    const payload = cardsToFormat.map((siret) => `sirets[]=${siret}`).join('&');

    return SearchService.fetchAggregSosDoctors(payload);
  };

  /**
   * @param {import('@/types').SolrCard[]} cardsWithEditorEnabled
   * @returns {{
   *  doctorsCards: import('@/types').SolrCard[],
   *  sosDoctorsCards: import('@/types').SolrCard[]
   * }}
   */
  function seperateAggregAndSosDoctorsList(cardsWithEditorEnabled = []) {
    return cardsWithEditorEnabled.reduce((acc, card) => {
      if (cardIsLFC(card)) {
        acc.sosDoctorsCards.push(card);
      } else {
        acc.doctorsCards.push(card);
      }
      return acc;
    }, { doctorsCards: [], sosDoctorsCards: [] });
  }

  // #endregion

  return {
    fetchApiResults,
    fetchSolrResults,
    fetchEffectorsFromStructure,
  };
}
