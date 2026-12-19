import { dequal } from 'dequal';

import { computed, ref, watch } from 'vue';

import { useQueue } from '@/composables/useQueue';
import { BAKING_STATUS } from '@/const';

import { hashGenerator } from '@/helpers';

import { useMarketplaceEditors } from '@/stores';

const defaultFacetFields = {
  itm_establishment_types: {},
  itm_convention_type_number: {},
  itm_field_maternite_level_tid: {},
};

/**
 * Set filter facets for a given search.
 * It's up to the Baker to fill in these facets according to the results provided by Solr,
 * but ultimately it's the DeckManager that consumes them.
 * @warning Right now the numbers set in the filter facets object isn't used in our filter logic, only the keys are.
 * @param {object} _
 * @param {import('@/types/api/Solr').SolrSearchGeolocation} _.solrRes
 * @param {import('vue').Ref<import('@/types').FilterFacets>} _.currentFilterFacets
 */
export const setFilterFacetsToMonitor = ({ solrRes, currentFilterFacets }) => {
  const { facet_fields } = solrRes.data?.facet_counts || { facet_fields: defaultFacetFields };

  /**
   * It means that the facets that we already monitor are exactly the same as the one given by the solr batch
   * This should theoretically never happen
   */
  if (dequal(currentFilterFacets.value, facet_fields)) return;

  currentFilterFacets.value = facet_fields;
};

/**
 * This composable isn't supposed to be used as is inside components.
 * It exposes methods to be used by other CollectionBaker.
 * It also does shared internal logic
 *
 * @param {object} _
 * @param {number} _.numberOfResultsPerSolrBatch
 * @param {number} _.numberOfApiLotPerSolrBatch
 * @param {import('vue').ComputedRef<boolean>} _.shouldWeContinueBaking
 * @param {function} _.doTheCooking

 */
export function useISolrCollectionBaker({
  filtersToMonitor,
  numberOfResultsPerSolrBatch,
  numberOfApiLotPerSolrBatch,
  shouldWeContinueBaking,
  doTheCooking
}) {
  const self = {};

  const marketplaceStore = useMarketplaceEditors();

  self.numberOfCardsPerApiLot = computed(() => (numberOfResultsPerSolrBatch / numberOfApiLotPerSolrBatch));

  if (!Number.isInteger(self.numberOfCardsPerApiLot.value)) {
    throw new RangeError('Invalid input: numberOfResultsPerSolrBatch divided by numberOfApiLotPerSolrBatch must returns an integer. Please adjust the values accordingly.');
  }

  if (self.numberOfCardsPerApiLot.value === 1) {
    throw new RangeError('Invalid input: numberOfApiLotPerSolrBatch can\'t be equal to numberOfResultsPerSolrBatch. Please adjust the value accordingly.');
  }

  /**
   * Buffer for SOLR results by packets of <numberOfResultsPerApiLot>
   * @type {import('vue').Ref<import('@/types').SolrCard[][]>}
   */
  self.solrSlicedRes = ref([]);

  /**
   * It tells us which solr page we want to fetch
   */
  self.currentSolrPageNumber = ref(1);

  /** @type {import('vue').Ref<BAKING_STATUS[keyof typeof BAKING_STATUS]>} */
  self.bakingStatus = ref(BAKING_STATUS.NOT_OPEN_YET);

  self.bakingSettings = {};

  /**
   * The freshly baked cards that will eventually be pushed in the collection
   * This is needed because this isn't this composable's job to push them in the collection
   */
  self.bakedBatches = useQueue();


  /**
   * This function is there to remove cards that are not valid before they join the collection.
   * It's a bit of an anti-pattern as it would theoretically be the role of the API to remove cards that are not valid
   * before they reach us but we have to do it ourselves for now.
   *
   * The definition of which card are valid or not is left to the discretion of the product owner
   * @param {import('@/types').SolrCard[]} batch
   * @param {object} context
   * @param {boolean} context.withSlot
   */
  self.removeImproperCookingFromSolrBatch = (batch, context) => {
    batch.reduce((acc, card) => {
      if (
        // It doesn't participate to the SAS so we don't consider its potential slots
        !card.bs_sas_overbooking
        // but it has a marketplace
        && card.bs_sas_is_pdm_interfaced
        // though this marketplace appears to be disabled
        && !marketplaceStore.activeEditorsList.some((activeEditor) => activeEditor.editor.id === card.itm_sas_pdm_list?.[0])
        // and we are in level 2...
        && !context.withSlot
      ) {
        // so we ditch the card
        return acc;
      }

      return [...acc, card];
    }, []);
  };

  /**
   * The random seed used by the backend to randomly sort the result
   */
  self.internalSearchSeed = 0;

  self.cleanTheOvens = (searchSeed) => {
    filtersToMonitor.value = {};
    self.currentSolrPageNumber.value = 1;
    self.internalSearchSeed = searchSeed ?? parseInt(hashGenerator(), 10);
    self.solrSlicedRes.value = [];
    self.bakingStatus.value = BAKING_STATUS.PENDING;
    self.bakingSettings = {};
  };

  self.closeBakery = () => {
    self.bakingStatus.value = BAKING_STATUS.CLOSED;
    self.bakedBatches.value.push([]);
  };

  /**
   * Notifies the bakery that we would like a new batch
   */
  self.ringTheBell = async () => {
    if (self.bakingStatus.value === BAKING_STATUS.PENDING && shouldWeContinueBaking.value) {
      await doTheCooking();
    }
  };

  (() => {
    const stopWorking = watch(shouldWeContinueBaking, () => {
      if (self.bakingStatus.value === BAKING_STATUS.CLOSED) {
        stopWorking();
      }

      if (shouldWeContinueBaking.value) {
        self.ringTheBell();
      }
    });
  })();

  return self;
}
