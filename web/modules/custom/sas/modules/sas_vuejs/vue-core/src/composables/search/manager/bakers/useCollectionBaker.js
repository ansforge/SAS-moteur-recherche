import {
  setFilterFacetsToMonitor,
  useISolrCollectionBaker,
} from '@/composables/search/manager/bakers/useICollectionBaker';
import { useSearchApiCalls } from '@/composables/search/useSearchApiCalls.composable';

import { BAKING_STATUS } from '@/const';

import {
  batchNormalizer,
  divideArrayIntoChunks,
} from '@/helpers';

import { useGeolocationData } from '@/stores';

/**
 * This composable is responsible of the creation of sanitized cards batches.
 *
 * It builds these batches via a multitude of networks calls:
 * - First it calls a SolR endpoint to get a list of raw data of cards (i.e. without any slots).
 * - Using this incomplete and messy data, it calls the SAS API and the aggregator in parallel to bake a list of complete card following a list of special treatment.
 *
 * @type {import('@/types').CollectionBakerFactory}
 */
export function useCollectionBaker({
  filtersToMonitor,
  numberOfResultsPerSolrBatch = 100,
  numberOfApiLotPerSolrBatch = 4,
  shouldWeContinueBaking,
}) {
  const shared = useISolrCollectionBaker({
    filtersToMonitor,
    numberOfResultsPerSolrBatch,
    numberOfApiLotPerSolrBatch,
    shouldWeContinueBaking,
    doTheCooking,
  });

  const {
    bakedBatches,
    bakingStatus,
    cleanTheOvens,
    closeBakery,
    currentSolrPageNumber,
    numberOfCardsPerApiLot,
    removeImproperCookingFromSolrBatch,
    ringTheBell,
    solrSlicedRes,
  } = shared;


  const { fetchSolrResults, fetchApiResults } = useSearchApiCalls();

  const geolocationStore = useGeolocationData();

  /**
  * "Turns on the ovens".
  * The entrypoint that initializes the whole baking. It can be called only once
  */
  const init = async ({
    withSlot = true,
    isPrecise = false,
    searchSeed = null,
  } = {}) => {
    if (bakingStatus.value !== BAKING_STATUS.NOT_OPEN_YET) {
      // A collection baker isn't supposed to work twice
      return;
    }

    cleanTheOvens(searchSeed);
    shared.bakingSettings = {
      withSlot,
      isPrecise,
    };
    await ringTheBell();
  };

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

  /**
   * fetch data from SOLR with given parameters
   */
  async function fetchAndResolveSolrBatch() {
    bakingStatus.value = BAKING_STATUS.FETCHING_SOLR;

    const {
      internalSearchSeed: searchSeed,
      bakingSettings
    } = shared;

    const solrRes = await fetchSolrResults({
      page: currentSolrPageNumber.value,
      quantity: numberOfResultsPerSolrBatch,
      searchSeed,
    });

    currentSolrPageNumber.value++;

    const solrCards = solrRes?.data?.grouped?.ss_field_custom_group?.groups?.map((solrCard) => solrCard?.doclist?.docs[0]) || [];

    removeImproperCookingFromSolrBatch(
      solrCards,
      { withSlot: bakingSettings.withSlot }
    );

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

  /**
   * Launch sas api && agreg to get at least 5 cards
   * @param {import('@/types').SolrCard[]} solrSlicedRes
   */
  async function fetchAndResolveApisBatch(solrArray) {
    bakingStatus.value = BAKING_STATUS.FETCHING_APIS;
    const results = await fetchApiResults({ solrArray, withSlot: shared.bakingSettings.withSlot });
    bakingStatus.value = BAKING_STATUS.PENDING;
    return results;
  }

  return {
    init,
    bakedBatches,
    bakingStatus,
  };
}
