import {
  ref, computed, watch, onUnmounted, watchEffect,
} from 'vue';

import { useBatchSupervisor } from '@/composables/search/manager/useBatchSupervisor';
import { useCollectionBaker as useGenericCollectionBaker } from '@/composables/search/manager/bakers/useCollectionBaker';
import { useDeckManager as useGenericDeckManager } from '@/composables/search/manager/decks/useDeckManager';
import { useSimpleFilterTransformer as useGenericFilterTransformer } from '@/composables/search/manager/useFilterTransformer';
import { usePagination } from '@/composables/usePagination.composable';

import { useCardCollection } from '@/stores';

import { BAKING_STATUS, SEARCH_STATUS } from '@/const';

/**
 * This composable is the backbone of the SAS search logic (frontend-wise).
 * It is tightly coupled with the card collection store.
 *
 * ***How does it work?***
 *
 * It juggles with a bunch of composable internally and exposes what's relevant for external components.
 * Here are the composables it works with and in what order they are called:
 *
 * - *`useCollectionBaker`*: Solely responsible of fetching and aggregating the collection of cards. (*it can be specialized*)
 * - `useFilterTransformer`: Extracts the filters facets provided with the collection and transform them in a format that the `DeckManager` can consume.
 * It also provides fresh new filters to monitor that are not based on the collection.
 * - `useBatchSupervisor`: Work with a queue of operators that manages which card will eventually be added to the collection.
 * - `useDeckManager`: Manage every cards and indexes their ids per every filters they have to facilitate retrieval later on.
 * - `usePagination`: Generic and agnostic composable to manage the current page number and its siblings.
 *
 * Every composables can theoretically be specialized if needed though in reality it will mostly be the CollectionBaker because the rest of the system should work in most cases.
 *
 * @param {Object} _
 * @param {string} _.collectionId
 * @param {number} _.numberOfCardPerPage
 * @param {import('@/types').CollectionBakerFactory<import('@/types').ICard>} _.useCollectionBaker - The composable function to be instantiated here responsible of building the collection of cards
 * @param {import('@/types').FilterTransformer<import('@/types').Card>} _.useFilterTransformer - The composable function to be instantiated here responsible of transforming raw filters into consumable ones
 * @param {import('@/types').DeckManagerFactory<import('@/types').ICard>} _.useDeckManager - The composable function to be instantiated here responsible of managing the collection of cards depending on the current applied filters
 * @param {(import('@/types').BatchOperator<import('@/types').ICard> | Function)[]} _.batchOperators - The operators that will be used within the BatchSupervisor to alter the batches
 * @param {(import('@/types').BatchOperator<string> | Function)[]} _.deckOperators - The operators that will be used by the DeckManager to alter something under its control before or after computing the current deck
 * @param {Object.<string, string[]>} _.initiallyAppliedFilters - The initial filters to be applied
 *
 * @todo See if we can turn readonly some of the variables exposed by this composable for more robustness
 * @todo As a mean of optimization, it would be nice to add a way to pause the querying of new batch if, for example, the search is put in the background
 */
export function useSearchManager({
  collectionId,
  numberOfCardPerPage = 5,
  useCollectionBaker = useGenericCollectionBaker,
  useFilterTransformer = useGenericFilterTransformer,
  useDeckManager = useGenericDeckManager,
  batchOperators = [],
  deckOperators = [],
  initiallyAppliedFilters = {},
}) {
  const collectionStore = useCardCollection();

  /**
   * We put the shallowReactivity to false right now because we need to watch and react to the `slotData.orientation_count`
   */
  const collection = collectionStore.getCollection(collectionId, { shallowReactivity: false });

  const self = {};

  /** @type {import('vue').Ref<SEARCH_STATUS[keyof typeof SEARCH_STATUS]>} */
  self.currentStatus = ref(SEARCH_STATUS.NOT_STARTED);

  const filtersToMonitor = ref({});

  /**
   * @type {import('vue').Ref<Object.<string, string[]>>}
   *
   * The key is the id of the filter family and each value in the array correspond to an id of the filter inside the same family
   *
   * @example
   * {
   *  "participation-via": ["individual", "cpts"],
   *  "schedule": ["between-0-and-4"],
   * }
   */
  const currentAppliedFilters = ref(initiallyAppliedFilters);

  const {
    transformedFilters,
    batchOperators: filterTransformerBatchOperators,
  } = useFilterTransformer(filtersToMonitor);
  self.transformedFilters = transformedFilters;

  const {
    cards,
    currentDeck,
    cardsPerFilters,
  } = useDeckManager({
    collection,
    currentAppliedFilters,
    cardFilters: transformedFilters,
    deckOperators,
  });
  const currentDeckCards = computed(() => (currentDeck.value.map((id) => (collection.value.get(id)))));

  const numberOfLots = computed(() => Math.ceil(currentDeck.value.length / numberOfCardPerPage));

  self.cards = cards;

  const {
    currentLotNumber,
    actions: pageActions,
  } = usePagination({
    numberOfLots,
  });

  /**
   * @param {string} nid
   * @returns {number} Starting at `1`. `-1` if the card hasn't been found
   */
  function getPageWhereCardOfNidIs(nid) {
    const cardIndex = currentDeck.value.indexOf(nid);

    if (cardIndex === -1) return -1;

    return Math.ceil((cardIndex + 1) / numberOfCardPerPage);
  }

  /**
   * When applied filters (truly) change, we go back to the first page
   */
  watch(currentAppliedFilters, (newAppliedFilters, oldAppliedFilters) => {
    if (JSON.stringify(newAppliedFilters) === JSON.stringify(oldAppliedFilters)) {
      return;
    }
    pageActions.goBackToFirstLot();
  }, { deep: true });

  function computeCurrentDeckLot(lotIndex) {
    const startIndex = (lotIndex - 1) * numberOfCardPerPage;
    const endIndex = (lotIndex) * numberOfCardPerPage;

    return currentDeck.value.slice(startIndex, endIndex);
  }

  const currentDeckLot = computed(() => (computeCurrentDeckLot(currentLotNumber.value)));
  const currentDeckNextLot = computed(() => (computeCurrentDeckLot(currentLotNumber.value + 1)));

  /**
   * Retrieves the cards from the collection based on:
   *
   * - the current deck (list of ids)
   * - the current lot number
   * - the number of cards per page
   */
  const cardsToDisplay = computed(() => (currentDeckLot.value.map((id) => (collection.value.get(id)))));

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

  const {
    init: openTheBakery,
    bakingStatus,
    bakedBatches,
  } = useCollectionBaker({
    shouldWeContinueBaking,
    filtersToMonitor,

    numberOfResultsPerSolrBatch: 100,
    numberOfApiLotPerSolrBatch: 4,
  });

  const shouldWeAlreadyBeProcessingBatches = computed(() => (bakingStatus.value !== BAKING_STATUS.NOT_OPEN_YET));

  useBatchSupervisor({
    bakedBatches,
    batchOperators: [
      usePreLastDanceBatchOperator.call(self),
      ...batchOperators.map((bo) =>
        // This ternary is what let us instantiate **super** batch operators
        (typeof bo === 'function' ? bo.call(self) : bo)),
      ...filterTransformerBatchOperators,
      usePostLastDanceBatchOperator.call(self),
    ],
    collection,
    shouldWeAlreadyBeProcessingBatches,
  });

  ; (() => {
    const stop = watchEffect(() => {
      if (self.currentStatus.value === SEARCH_STATUS.NOT_STARTED) {
        self.currentStatus.value = bakingStatus.value === BAKING_STATUS.NOT_OPEN_YET
          ? SEARCH_STATUS.NOT_STARTED
          : SEARCH_STATUS.LOADING;
        return;
      }
      if (self.currentStatus.value === SEARCH_STATUS.FINISHED) return stop();

      if (hasEnoughResult.value) {
        self.currentStatus.value = SEARCH_STATUS.HAS_ENOUGH;
      } else {
        self.currentStatus.value = SEARCH_STATUS.LOADING;
      }
    });
  })();

  const cleanup = () => {
    collectionStore.deleteCollection(collectionId);
  };
  onUnmounted(() => {
    cleanup();
  });

  return {
    ...self,

    // Pagination
    pageActions,
    currentLotNumber,
    numberOfLots,

    // Meta
    numberOfCardPerPage,

    // Filters
    currentAppliedFilters,
    transformedFilters,

    // Deck (ICard)
    cardsToDisplay,
    currentDeckCards,

    // Deck (String)
    currentDeckLot,
    cards,

    // Actions
    getPageWhereCardOfNidIs,
    openTheBakery,
    cleanup,

    // for debug purposes (value in devtools might be stale)
    collectionId,
    currentDeck,
    currentDeckNextLot,
    collection,
    filtersToMonitor,
    bakingStatus,
    shouldWeContinueBaking,
    cardsPerFilters,
    hasEnoughResult,
  };
}

/**
 * These two Batch Operators are needed to confirm the true end of the search manager and act accordingly.
 */

function usePreLastDanceBatchOperator() {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    if (batch.length === 0) {
      this.lastDance = true;
    }
  };

  return {
    process,
  };
}

function usePostLastDanceBatchOperator() {
  const process = async () => {
    if (this.lastDance) {
      this.currentStatus.value = SEARCH_STATUS.FINISHED;

      // At the end of the search we hide visible filter families
      // with zero indexed results
      // We don't hide filters individually because it was decided that
      // fixed filters should either be all visible or all hidden
      this.transformedFilters.value.forEach((filterFamily) => {
        if (filterFamily.visible !== true) {
          // It's already hidden so we skip it
          return;
        }
        let familyIsUseless = true;
        for (const filter of filterFamily.filters) {
          if (filter.count > 0) {
            familyIsUseless = false;
            break;
          }
        }
        filterFamily.visible = !familyIsUseless;
      });
    }
  };

  return {
    process,
    flush: 'post',
  };
}
