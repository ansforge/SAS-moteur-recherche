import { storeToRefs } from 'pinia';

import { useSearchFactory, DEFAULT_SEARCH_ID } from '@/composables/search/useSearchFactory';
import { useScroll } from '@/composables/useScroll.composable';
import { useDirectoryFeedBaker } from '@/composables/search/manager/bakers/useDirectoryFeedBaker';

import {
  SEARCH_LABELS,
  SEARCH_MODE,
  NODE_TYPES,
  SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS,
} from '@/const';

import {
  cookie,
  resetFiltersWithExpected,
  resolvePromises,
} from '@/helpers';

import { SearchModel as Card } from '@/models';

import {
  AddressService,
  SearchService,
  SettingService,
  UserService,
} from '@/services';

import {
  useCardCollection,
  useFilterDictionary,
  useGeolocationData,
  useLrmData,
  useMarketplaceEditors,
  useSasOrientationData,
  useTerritories,
  useUserData,
} from '@/stores';

/**
 * This composable function is expected to be used in conjunction with a SearchPage component
 *
 * It exposes crucial methods needed for the good behavior of the search page
 *
 * These methods are quite complex to follow because of the way the two search level behavior is designed.
 * Since this feature is supposed to disappear at some point,
 * it would be counter-productive to try to fit the logic in nice abstractions for the sake of it
 *
 * To work, these methods assume that the `searches` array:
 *   - is NEVER empty
 *   - starts with a native filtered search
 * @param {object} states
 * @param {import('vue').ShallowReactive<Array>} states.searches
 * @param {object} methods
 */
export const useSearchActions = (
  {
    csm, searches, map, mode, clusterCoordinates,
  },
  { leaveMapCluster },
) => {
  // #region Store
  const collectionStore = useCardCollection();
  const filterDictionaryStore = useFilterDictionary();
  const geolocationStore = useGeolocationData();
  const {
    geolocation,
    hasFailed: geolocationHasFailed,
    isPrecise: geolocationIsPrecise,
  } = storeToRefs(geolocationStore);
  const lrmStore = useLrmData();
  const marketplaceEditorsStore = useMarketplaceEditors();
  const sasOrientationStore = useSasOrientationData();
  const territoriesStore = useTerritories();
  const userStore = useUserData();
  // #endregion

  // #region Setup

  const { scrollToTop } = useScroll();

  async function initialize() {
    await fetchAndApplyConfiguration();

    await Promise.all([
      useDirectoryFeedBaker().init(),
      launchSearch(),
    ]);
  }

  /**
   * This function must be called first for this page to behave correctly.
   * It:
   *  - Initializes the LRM store
   *  - Retrieves the current user
   *  - Aggregates the settings with miscellaneous labels
   *  - Fetches a new aggregator token if the previous one is expired
   */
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

    // set user data
    userStore.setCurrentUser(responses.currentUser);

    // set all orientation datas
    sasOrientationStore.setSasParticipationSettings(responses.sasParticipation);
    sasOrientationStore.setPopinSnpSettings(responses.snpPopin ? responses.snpPopin.value : {});
    sasOrientationStore.setOrientationSettings(responses.orientation);

    // set filter labels
    filterDictionaryStore.setFilterTypeLabels(responses.dictionaryFilter);

    // set market place editors list
    marketplaceEditorsStore.setActiveEditorsList(responses.marketplaceActiveEditors);

    setSpecialNodesCollection({
      rawNodeCards: responses.cptsToFind,
      nodeType: NODE_TYPES.cpts,
    });

    territoriesStore.initTerritoriesMap(responses.territories);
  }

  // #endregion

  const drawTheSearchCircleOnMap = () => {
    const circleHasBeenDrawn = map.value.drawCircleInMap({
      radius: geolocation.value.defaultRadius,
      latitude: geolocation.value.latitude,
      longitude: geolocation.value.longitude,
    });

    if (!circleHasBeenDrawn) {
      console.error("The map isn't available yet to draw the circle");
    }
  };

  /**
   * @param {object} _
   * @param {import('@/types').SolrCard[]} _.rawNodeCards
   * @param {object} _.nodeType
   */
  const setSpecialNodesCollection = ({ rawNodeCards, nodeType }) => {
    const nodesToAdd = rawNodeCards.map((raw) => new Card({ raw: { ...raw, type: nodeType.id } }));
    if (nodesToAdd.length > 0) {
      const nodeCollection = collectionStore.getCollection(nodeType.id);
      for (const node of nodesToAdd) {
        // Right now we don't want to display the "special" nodes on the map (at least CPTS ones)
        delete node.locs_field_geolocalisation_latlon;
        nodeCollection.value.set(node[nodeType.primaryKeyAttribute].toString(), node);
      }
    }
  };

  /**
   * @param {object} _
   * @param {number} _.latitude
   * @param {number} _.longitude
   * @param {number} _.radius
   */
  const updateGeolocation = async ({ latitude, longitude, radius }) => {
    const {
      city,
      context,
      street,
      citycode: inseeCode,
      housenumber: houseNumber,
      postcode: postCode,
    } = await AddressService.fetchPropertiesByCoordinates([latitude, longitude]) || {};

    const [countyCode, countyName] = context?.split(', ') || ['', ''];

    geolocation.value = {
      ...geolocation.value,
      latitude,
      longitude,
      defaultRadius: radius,
      type: geolocationStore.GEOLOCATION_TYPE.CITY,
      city,
      countyCode,
      countyName,
      houseNumber,
      inseeCode,
      postCode,
      street,
    };
    delete geolocation.value.fullAddress;
  };

  // #region Search

  const { buildCustomSearch } = useSearchFactory();

  const launchSearch = async () => {
    await csm.value?.openTheBakery({
      withSlot: false,
      isPrecise: geolocationIsPrecise.value,
      idNat: searches[0].idNat,
    });
  };

  const shiftCurrentSearch = () => {
    const instance = searches.shift()?.manager;
    if (instance?.cleanup) {
      instance.cleanup();
    }
  };

  /**
   * @param {number} index
   */
  const spliceSearchOfIndex = (index) => {
    const splicedInstance = searches.splice(index, 1)[0]?.manager;
    if (splicedInstance?.cleanup) {
      splicedInstance.cleanup();
    }
  };

  /**
   * @param {number} addedTimestamp
   */
  const searchHasExpired = (addedTimestamp) => {
    if (!addedTimestamp) {
      // No timestamp means the search has perished as soon as it was placed in the background
      return true;
    }

    const currentTime = Date.now();
    const twoMinutes = 2 * 60 * 1000; // 2 minutes in milliseconds
    return (currentTime - addedTimestamp) > twoMinutes;
  };

  const resetAppliedFiltersFromSearch = (search) => {
    search.manager.currentAppliedFilters.value = resetFiltersWithExpected({
      actual: search.manager.currentAppliedFilters.value,
      expected: search.filtered ? SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS.lvl1 : SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS.lvl2,
      whitelist: search.impactingFilterFamilies
    });
  };

  /**
   * It shifts the top search and replace it with a new one
   * It first creates the new search before shifting the old one
   * to make sure the csm isn't empty at any given time
   * @warning It DOES NOT restart the search so to speak, it instantiate a new one
   * @returns {boolean} whether the search has actually been refreshed or not
   */
  const refreshCurrentSearch = ({ forceRefresh = false } = {}) => {
    const {
      blueprintId, filtered, idNat, addedTimestamp, hasExpired,
    } = searches[0];

    if (!forceRefresh && !searchHasExpired(addedTimestamp) && !hasExpired) return false;

    searches.unshift(buildCustomSearch({
      filtered,
      searchId: blueprintId,
      idNat,
    }));

    spliceSearchOfIndex(1);
    return true;
  };

  /**
   * Relaunch the search using a new referential point
   *
   * @param {{ latitude: number?, longitude: number?, radius: number }, { boundMapToCircle: boolean }} options
   */
  const relaunchSearch = async ({ latitude, longitude, radius }, { boundMapToCircle = false } = {}) => {
    const geolocationHadFailed = geolocationHasFailed.value;
    if (geolocationHadFailed) {
      geolocation.value = {};
    }

    scrollToTop();

    /* Clears every prior searches and node collections and shift back to default one */
    while (searches[0].blueprintId !== DEFAULT_SEARCH_ID) {
      shiftCurrentSearch();
    }

    // We leave the potential map cluster we were in no matter what
    leaveMapCluster(clusterCoordinates.value);

    // We force the next search to be filtered no matter what
    searches[0].filtered = true;
    refreshCurrentSearch({ forceRefresh: true });
    resetAppliedFiltersFromSearch(searches[0]);

    for (const type in NODE_TYPES) {
      collectionStore.deleteCollection(type);
    }

    mode.value = SEARCH_MODE.DEFAULT;

    if (!latitude && !longitude) {
      // We don't have a new referential point, so we keep the old one
      geolocation.value = { ...geolocation.value, defaultRadius: radius };
    } else {
      await updateGeolocation({ latitude, longitude, radius });
      map.value.deleteBluePoint();
    }

    drawTheSearchCircleOnMap();
    if (boundMapToCircle) {
      map.value.fitBoundsToCircle();
    }

    if (geolocationHadFailed) {
      await initialize();
    } else {
      const cptsResult = await SearchService.fetchCPTSListByInseeCode(geolocation.value.inseeCode);
      setSpecialNodesCollection({
        rawNodeCards: cptsResult,
        nodeType: NODE_TYPES.cpts,
      });

      await launchSearch();
    }
  };

  /**
   * This method is confusing because the logic behind is too
   * It would be too much of a headache trying to fit this in a smarter logical flow
   */
  const goBackToDefaultSearch = async () => {
    if (mode.value === SEARCH_MODE.CLUSTER) {
      leaveMapCluster(clusterCoordinates.value);
      return;
    }

    const fromFiltered = searches[0].filtered;
    while (searches[0].blueprintId !== DEFAULT_SEARCH_ID) {
      shiftCurrentSearch();
    }

    searches[0].filtered = fromFiltered;
    if (refreshCurrentSearch()) {
      await launchSearch();
    }
  };

  // #endregion

  return {
    drawTheSearchCircleOnMap,
    goBackToDefaultSearch,
    initialize,
    launchSearch,
    relaunchSearch,
    setSpecialNodesCollection,
    resetAppliedFiltersFromSearch,
  };
};
