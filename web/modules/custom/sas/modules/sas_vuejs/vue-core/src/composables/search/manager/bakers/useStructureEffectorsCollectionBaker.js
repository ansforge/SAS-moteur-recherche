import {
  setFilterFacetsToMonitor,
  useISolrCollectionBaker,
} from '@/composables/search/manager/bakers/useICollectionBaker';
import { useSearchApiCalls } from '@/composables/search/useSearchApiCalls.composable';

import { BAKING_STATUS, NODE_TYPES } from '@/const';

import {
  batchNormalizer,
  divideArrayIntoChunks,
} from '@/helpers';

import { SearchModel as Card } from '@/models';

import { SearchService } from '@/services';

import { useCardCollection, useGeolocationData } from '@/stores';

/**
 * This composable is asked to aggregate sanitized batches of cards affiliated with certain structure.
 *
 * It builds these from a multitude of networks calls:
 * - First it calls a SolR endpoint to get a list of raw data of cards.
 * - Using this incomplete data, it calls the SAS API and the aggregator to bake a list of complete card following a list of special treatment.
 *
 * This specific baker must be pre-instantiated with a call to partial to set the structure to look for
 */
export function useStructureEffectorsCollectionBaker(
  {
    structure,
    /** {@see https://kleegroup.atlassian.net/browse/SAS-9960} */
    acceptCreateForAgg,
  },
  {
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

  const collectionStore = useCardCollection();
  const geolocationStore = useGeolocationData();

  const { fetchEffectorsFromStructure, fetchApiResults } = useSearchApiCalls();

  /**
   * "Turns on the ovens".
   * The entrypoint that initializes the whole baking. It can be called only once
   * @param {object} _
   * @param {string} _.idNat - The CPTS finess id to look for when searching for effectors
   */
  const init = async ({
    withSlot = true,
    searchSeed = null,
    idNat,
  }) => {
    if (bakingStatus.value !== BAKING_STATUS.NOT_OPEN_YET) {
      // A collection baker isn't supposed to work twice
      return;
    }

    cleanTheOvens(searchSeed);
    shared.bakingSettings = {
      withSlot,
      idNat,
    };

    await handleHeaderCard(idNat.toString());

    await ringTheBell();
  };

  async function handleHeaderCard(id) {
    let nodeCard = collectionStore.getCollection(structure.id).value.get(id);
    if (!nodeCard) {
      console.warn(`${structure.id.toUpperCase()} of ${structure.id_type} ${id} is not present in our collection. We must fetch it before continuing.`);
      const rawNodeCard = await SearchService.fetchSpecificNodeContent({ idType: structure.id_type, id });

      // @todo handle the `null` case
      nodeCard = new Card({ raw: { ...rawNodeCard, type: structure.id } });
    }
    bakedBatches.value.push([nodeCard]);
  }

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
        const bakedBatch = batchNormalizer.normalizeBatch(
          { ...apiRes },
          { acceptCreateForAgg }
        );
        bakedBatches.value.push(bakedBatch);
      }
    }
    await ringTheBell();
  }

  /**
   * fetch data from SOLR with given filters
   */
  async function fetchAndResolveSolrBatch() {
    bakingStatus.value = BAKING_STATUS.FETCHING_SOLR;

    const {
      internalSearchSeed: searchSeed,
      bakingSettings
    } = shared;

    const solrRes = await fetchEffectorsFromStructure({
      idNat: bakingSettings.idNat,
      page: currentSolrPageNumber.value,
      searchSeed,
      longitude: geolocationStore.geolocation?.longitude,
      latitude: geolocationStore.geolocation?.latitude,
      quantity: numberOfResultsPerSolrBatch,
      structure
    });

    currentSolrPageNumber.value++;

    const solrCards = solrRes?.data || [];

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
   * @param {import('@/types').SolrCard[]} solrArray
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
