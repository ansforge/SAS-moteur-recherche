import {
  useSearchManager,

  useSmartCollectionBaker,
  useStructureEffectorsCollectionBaker,

  useMainSearchFilterTransformer,
  useMspClusterSearchFilterTransformer,
  useNodeClusterSearchFilterTransformer,

  useClusterHeaderDeckOperator,
  useHealthOffersFFDO,
  useSlotFiltersDeckOperators,
  useSmartFiltersDeckOperator,

  useNodeInsertionBatchOperator,
  useNoOutOfBoundsBatchOperator,
  useMspWithSasParticipationBatchOperator,
} from '@/composables/search/manager';

import { NODE_TYPES } from '@/const';

import { partial } from '@/helpers';

const NUMBER_OF_CARD_PER_PAGE = 5;

export const DEFAULT_SEARCH_ID = 'default';

const { showOrphanCpts = false } = window.drupalSettings?.sas_vuejs?.parameters || {};

const IMPACTING_FILTER_FAMILIES = ['health_offers', 'health_offer_package', 'geolocation'];
const FILTER_FAMILIES_ALWAYS_VISIBLE = ['health_offers', 'intervention_types'];
const SLOT_FILTER_FAMILIES = ['intervention_types'];

function interventionTypesSlotDeckOperator() {
  const process = async () => {
    const familyId = 'intervention_types';
    if (!this.currentAppliedFilters.value[familyId]
      || this.currentAppliedFilters.value[familyId].length === 0
    ) {
      // No filter from this family are checked, we leave
      return;
    }

    const checkedFiltersTypes = this.currentAppliedFilters.value[familyId].flatMap((f) => f.split('_'));

    this.collection.value.forEach((card) => {
      if (!card.slotList) return;
      Object.values(card.slotList).forEach(
        /**
         * @param {import('@/types').Slot[]} daySlots
         */
        (daySlots) => {
          for (const slot of daySlots) {
            if (!checkedFiltersTypes.some((type) => slot.modalities?.includes(type))) {
              slot.visible = false;
            }
          }
        }
      );
    });
  };
  return { process, flush: 'post', id: 'intervention-types' };
};

/**
 * Same as the normal one but it accept preferred doctors no matter where they are
 */
const useMorePermissiveNoOutOfBoundsBO = () => {
  const { process: baseProcess } = useNoOutOfBoundsBatchOperator();

  const process = async (batch) => {
    const processedBatch = await baseProcess(batch);

    /** @type {Set<string>} */
    const idsToKeep = new Set(processedBatch.map(c => c.its_nid));
    batch.filter(c => c.isPrefDoctor).forEach(c => {
      idsToKeep.add(c.its_nid);
    });

    return batch.reduce((acc, card) => {
      const cardMustBeKept = idsToKeep.has(card.its_nid);
      if (cardMustBeKept) {
        return [...acc, card];
      }
      return acc;
    }, []);
  };

  return { process };
};

/**
 * This variable contains blueprints used by the searchFactory to build valid SearchManagers instances
 *
 * The batch operators management may seem a bit complicated
 * but it's actually quite straightforward:
 * Basically, we have three types of batch operators exposed in the blueprints:
 *   - The ***classic*** one - Just a simple function that will be called in the `buildAnySearch` to build the actual object that represent the batch operator
 *   - The ***partial*** one - Same as above but with default parameters already setup (it's called with the `partial` function)
 *   - The ***super*** one - (can also be a partial at the same time).
 *     It's special feature is that its `this` context is bound to the SearchManager that uses it.
 *     It can be dangerous and that's why it's not the default behavior.
 *     The main difference in term of implementation is that after being instantiated by the factory, it still is in the state of a function to be called.
 */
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
      ...useSlotFiltersDeckOperators({
        slotFilterFamilies: SLOT_FILTER_FAMILIES,
        deckOperators: [
          interventionTypesSlotDeckOperator,
        ]
      }),
      partial(useSmartFiltersDeckOperator, {
        impactingFilterFamilies: IMPACTING_FILTER_FAMILIES,
        ignoredFilterFamilies: FILTER_FAMILIES_ALWAYS_VISIBLE,
      }),
    ],
    initiallyAppliedFilters: {
      'health_offers': ['lvl1'],
    },
  },
  [NODE_TYPES.cpts.id]: {
    numberOfCardPerPage: NUMBER_OF_CARD_PER_PAGE,
    useCollectionBaker: partial(useStructureEffectorsCollectionBaker, {
      structure: NODE_TYPES.cpts,
      acceptCreateForAgg: false,
    }),
    deckOperators: [
      useHealthOffersFFDO,
      useClusterHeaderDeckOperator,
    ],
    useFilterTransformer: useNodeClusterSearchFilterTransformer,
    initiallyAppliedFilters: {
      'health_offers': ['lvl1'],
    },
  },
  [NODE_TYPES.msp.id]: {
    numberOfCardPerPage: NUMBER_OF_CARD_PER_PAGE,
    useCollectionBaker: partial(useStructureEffectorsCollectionBaker, {
      structure: NODE_TYPES.msp,
      acceptCreateForAgg: true,
    }),
    deckOperators: [
      useHealthOffersFFDO,
      useClusterHeaderDeckOperator,
    ],
    useFilterTransformer: useMspClusterSearchFilterTransformer,
    initiallyAppliedFilters: {
      'health_offers': ['lvl1'],
    },
  },
};

/**
 * This composable let us build SearchManager easily
 */
export const useSearchFactory = () => {
  /**
   * Build a SearchManager from a blueprint
   *
   * @param {object} _
   * @param {boolean} _.filtered
   * @param {string} _.searchId
   * @param {unknown} _.idNat
   */
  const buildAnySearch = (context) => {
    const { searchId, idNat } = context;

    const blueprint = SEARCHES_BLUEPRINT[searchId];

    const searchCollectionPrefixId = idNat ? `${searchId}-${idNat}` : searchId;
    const collectionId = `${searchCollectionPrefixId}-${(new Date()).getTime()}`;

    const searchManager = useSearchManager({
      ...blueprint,
      collectionId,
      batchOperators: blueprint.batchOperatorModels?.map((buildOperator) => buildOperator()),
    });

    return searchManager;
  };

  /**
   * @param {boolean} filtered
   */
  const buildNativeSearchWithMetadata = (filtered) => ({
    addedTimestamp: Date.now(),
    blueprintId: DEFAULT_SEARCH_ID,
    filtered,
    manager: buildAnySearch({ searchId: DEFAULT_SEARCH_ID }),
    impactingFilterFamilies: [...IMPACTING_FILTER_FAMILIES],
  });

  /**
   * @param {object} _
   * @param {boolean} _.filtered
   * @param {string} _.searchId
   * @param {string} _.idNat
   */
  const buildCustomSearchWithMetadata = ({ filtered, searchId, idNat }) => ({
    addedTimestamp: Date.now(),
    blueprintId: searchId,
    filtered,
    manager: buildAnySearch({ searchId, idNat }),
    idNat,
    impactingFilterFamilies: [...IMPACTING_FILTER_FAMILIES],
  });

  return {
    buildCustomSearch: buildCustomSearchWithMetadata,
    buildNativeSearch: buildNativeSearchWithMetadata,
  };
};
