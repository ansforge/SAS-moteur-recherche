import _isEmpty from 'lodash.isempty';
import {
  ref, watch,
} from 'vue';

import { NODE_TYPES, SAS_FILTER_FAMILY_LABELS } from '@/const';

import { partial } from '@/helpers';

import { useFilterDictionary } from '@/stores';

/**
 * @param {string} id
 * @param {string} label
 * @param {Function} criteria
 * @returns {import('@/types').Filter}
 */
const buildFilter = (id, label, criteria, visible = false) => ({
  id, label, criteria, visible,
  checked: false,
});

const healthOfferFilterFamilyCustomAgent = (filters) => {
  const familyId = 'health_offers';

  if (filters.value.find((ff) => ff.id === familyId)) {
    console.warn(`Filter family with id ${familyId} already exists!`);
    return;
  }

  filters.value.push({
    id: familyId,
    label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
    visible: true,
    /**
     * These are "facade" filters.
     * i.e. there activation should trigger the activation of other hidden filters from other families (e.g. `health_offer_package`)
     * which themselves do the actual filtering.
     *
     * This behavior (the activation chain) is executed thanks to a DeckOperator (unfortunately).
     */
    filters: [
      buildFilter('lvl1', 'Offre de soins disposant de créneaux disponibles', () => true),
      buildFilter('lvl2', 'Accepte de prendre des patients en sus des disponibilités', () => true),
    ],
  });
};

const buildCommonHealthOfferPackageFilterFamilyFilters = () => (
  [
    buildFilter('with-slot', 'avec créneaux disponibles', (card) => !!card.hasSnp),
    buildFilter('with-marketplace', 'avec place de marché', (card) => card.bs_sas_is_pdm_interfaced && !!card.marketplaceUrl),
    buildFilter('preferred-doctor', 'médecin traitant', (card) => card.isPrefDoctor),
    buildFilter('visible-by-default', 'à afficher par défaut', (card) => {
      switch (card.type) {
        case NODE_TYPES.cpts.id:
        // SAS-7702: MSP cards should be visible by default
        case NODE_TYPES.msp.id:
          return true;
        default:
          return false;
      }
    }),
  ]
);

const mainHealthOfferPackageFilterFamilyCustomAgent = (filters) => {
  const familyId = 'health_offer_package';

  if (filters.value.find((ff) => ff.id === familyId)) {
    console.warn(`Filter family with id ${familyId} already exists!`);
    return;
  }

  filters.value.push({
    id: familyId,
    label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
    visible: null,
    filters: [
      buildFilter('respect-lvl2-criteria', 'acceptant de prendre des patients en sus de ses disponibilités', (card) => !!card.bs_sas_overbooking),
      ...buildCommonHealthOfferPackageFilterFamilyFilters(),
    ],
  });
};

const mspHealthOfferPackageFilterFamilyCustomAgent = (filters) => {
  const familyId = 'health_offer_package';

  if (filters.value.find((ff) => ff.id === familyId)) {
    console.warn(`Filter family with id ${familyId} already exists!`);
    return;
  }

  filters.value.push({
    id: familyId,
    label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
    visible: null,
    filters: [
      // Within a MSP cluster, we want to display every cards even if they don't support overbooking
      buildFilter('respect-lvl2-criteria', 'participant au SAS', (card) => !!card.bs_sas_participation),
      ...buildCommonHealthOfferPackageFilterFamilyFilters(),
    ],
  });
};

/**
 * This family and its filters are visible all the time
 *
 * @param {import('vue').Ref<import('@/types').FilterFamily<import('@/types').Card>[]>} filters
 */
export const interventionTypeFilterFamilyCustomAgent = (filters) => {
  const familyId = 'intervention_types';

  if (filters.value.find((ff) => ff.id === familyId)) {
    console.warn(`Filter family with id ${familyId} already exists!`);
    return;
  }

  /**
   * @param {string[]} possibleTypes
   * @param {string} name
   */
  const interventionTypeFilterBuilder = (possibleTypes, name) => {
    return buildFilter(
      possibleTypes.join('_'),
      name,
      /**
       * @param {import('@/types').Card} card
       */
      (card) => {
        return Object.values(card.slotList).some(
          /**
           * @param {import('@/types').Slot[]} slots
           * @returns {boolean}
           */
          (slots) => slots.some(
            (slot) => possibleTypes.some(
              (type) => slot.modalities?.includes(type)
            )
          )
        );
      },
      true,
    );
  };

  filters.value.push({
    id: familyId,
    label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
    visible: true,
    filters: [
      interventionTypeFilterBuilder(['AMB', 'physical'], 'Consultation en cabinet'),
      interventionTypeFilterBuilder(['VR', 'teleconsultation'], 'Téléconsultation'),
      interventionTypeFilterBuilder(['HH', 'home'], 'Visite à domicile'),
    ],
  });
};

/**
 * @param {import('vue').Ref<import('@/types').FilterFamily<import('@/types').Card>[]>} filters
 */
export const availableWithinFilterFamilyCustomAgent = (filters) => {
  const familyId = 'available_hours';

  if (filters.value.find((ff) => ff.id === familyId)) {
    console.warn(`Filter family with id ${familyId} already exists!`);
    return;
  }

  const availableWithinFilterBuilder = (from, to) => {
    const id = from === 0 ? `next${to}Hours` : `next${from}to${to}Hours`;

    return buildFilter(
      id,
      `Sous ${from}h et ${to}h`,
      (card) => card.slotTable?.[id]?.length > 0
    );
  };

  filters.value.push({
    id: familyId,
    label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
    visible: false,
    filters: [
      availableWithinFilterBuilder(0, 4),
      availableWithinFilterBuilder(4, 8),
      availableWithinFilterBuilder(8, 12),
      availableWithinFilterBuilder(12, 24),
      availableWithinFilterBuilder(24, 48),
      availableWithinFilterBuilder(48, 72),
    ],
  });
};

/**
 * @param {import('vue').Ref<import('@/types').FilterFamily<import('@/types').Card>[]>} filters
 * @param {object} context
 * @param {import('@/types').FilterDictionary} context.filterTypeLabels
 */
export const cptsCustomAgent = (filters, { filterTypeLabels }) => {
  const familyId = 'itm_establishment_types';
  const filterId = '222605';

  let filterFamily = filters.value.find((ff) => ff.id === familyId);
  if (!filterFamily) {
    console.warn(`Unable to find filter family with id ${familyId}, let's create it!`);
    filterFamily = {
      id: familyId,
      label: SAS_FILTER_FAMILY_LABELS.default[familyId],
      visible: false,
      filters: [],
    };
    filters.value.push(filterFamily);
  }

  /**
   * Because filterTypeLabels is sometimes empty, we have to use a fallback value here.
   * This is either a bug or a misunderstanding on our part of how pinia works.
   */
  const cptsLabel = filterTypeLabels?.[familyId]?.[filterId] ?? 'Communauté Professionnelle Territoriale de Santé (CPTS)';

  filterFamily.filters.push(
    {
      ...buildFilter(filterId, cptsLabel, (card) => card.type === 'cpts'),
      disabled: true,
    }
  );
};

/**
 * This function lets us sort the `filters` according to the order of the `familyKeys`
 *
 * @param {string[]} familyKeys
 * @param {import('vue').Ref<import('@/types').FilterFamily<import('@/types').Card>[]>} filters
 */
export const filterFamilySorterCustomAgent = (familyKeys, filters) => {
  // Create a map to store the index of each familyKey for quick lookup
  const familyKeyIndexMap = new Map();
  familyKeys.forEach((key, index) => {
    familyKeyIndexMap.set(key, index);
  });

  // Sort the filters based on the index of their id in the familyKeys array
  filters.value.sort((a, b) => {
    const indexA = familyKeyIndexMap.get(a.id);
    const indexB = familyKeyIndexMap.get(b.id);

    // If either id is not found in familyKeys, keep their relative order
    if (indexA === undefined) return 1;
    if (indexB === undefined) return -1;

    return indexA - indexB;
  });
};

/**
 * This composable is used to transform the `filtersToMonitor` into a format that the `useDeckManager` can easily consume.
 * It starts by building what are known as default filters and then calls each custom agent passed as parameter to generate custom filters
 *
 * @param {Object} _
 * @param {import('@/types').CustomAgent<import('@/types').FilterFamily<import('@/types').Card>[]>[]} _.customAgents
 * @param {import('vue').Ref<import('@/types').FilterFacets>} _.filtersToMonitor - The filters facets given by Solr that we must transform into manageable ones
 */
export function useFilterTransformer(customAgents, filtersToMonitor) {
  const dictionaryStore = useFilterDictionary();

  /**
   * Some values of the filters dicitionnary needs to be formatted for wording purposes
   * Ex : SOS doctors case (SAS-9448) we need to add a prefix
   * @param {string} familyId
   * @param {string} key
   * @returns {string} filter name
   */
  function filterFamilyLabelFormatting(familyId, key) {
    let filterLabel = dictionaryStore.filterTypeLabels[familyId][key];

    if (familyId === 'itm_establishment_types' && key === '222141') {
      filterLabel += ' ou association de visites à domicile';
    }

    return filterLabel;
  }

  /**
   * @type {import('vue').Ref<import('@/types').FilterFamily<import('@/types').Card>[]>}
   */
  const transformedFilters = ref([]);

  /**
   * @param {object} _
   * @param {string} _.familyId
   * @param {Object.<string, number>} _.data
   */
  const buildDefaultFilterFamilyMembers = ({ familyId, data }) => Object.keys(data).map((key) => ({
    id: key,
    label: filterFamilyLabelFormatting(familyId, key),
    criteria: (card) => {
      if (Array.isArray(card[familyId])) {
        return card[familyId].find((value) => value.toString() === key);
      }
      return card[familyId]?.toString() === key;
    },
    visible: false,
    checked: false,

    /**
     * Used for optimization purposes
     * Needed because visible only doesn't suffice to tell that a single filter is disabled.
     * Also it is disabled at first because there is no need to check its criteria while
     * no cards related to this filter have been found
     */
    disabled: true,
  }));

  /**
   * @type {import('@/types').BatchOperator<import('@/types').ICard>}
   */
  const geolocationFiltersBatchOperator = {
    /**
     * Responsible of aggregating the geolocation filter family with new `lat,lon` filters based on the cards given
     *
     * **This operator function is needed for the cluster mechanism to work properly**
     *
     * Note that the Geolocation FilterFamily thus created is hidden by default
     * @param {import('@/types').ICard[]} batch
     */
    process: async (batch) => {
      const familyId = 'geolocation';

      let filterFamily = transformedFilters.value.find((filter) => filter.id === familyId);
      if (!filterFamily) {
        filterFamily = {
          id: familyId,
          label: SAS_FILTER_FAMILY_LABELS.custom[familyId],
          visible: null,
          filters: [],
        };
        transformedFilters.value.push(filterFamily);
      }

      for (const card of batch) {
        const { locs_field_geolocalisation_latlon: cardGeolocation } = card;
        if (!cardGeolocation) continue;

        const foundGeolocationFilterForCurrentCard = filterFamily.filters.find((filter) => filter.id === cardGeolocation);
        if (!foundGeolocationFilterForCurrentCard) {
          filterFamily.filters.push(buildFilter(
            cardGeolocation,
            cardGeolocation,
            (cardToTest) => cardToTest.locs_field_geolocalisation_latlon === cardGeolocation)
          );
        }
      }
    },
  };

  const filtersVisibilityBatchOperator = {
    /**
     * The batch operator responsible of setting the filters visible property to true if they match with any of the given cards
     * It is additive only, it's not supposed to hide a filter or its family
     * @param {import('@/types').ICard[]} batch
     */
    process: async (batch) => {
      for (const card of batch) {
        for (const filterFamily of transformedFilters.value) {
          if (filterFamily.visible === null) continue;

          for (const filter of filterFamily.filters) {
            if (filter.visible || !filter.criteria(card)) {
              continue;
            }

            delete filter.disabled;
            filter.visible = true;
            filterFamily.visible = true;
          }
        }
      }
    },
  };

  /**
   * @param {import('@/types').FilterFacets} filters
   */
  const transformDefaultFilters = (filters) => {
    for (const [key, value] of Object.entries(filters)) {
      const filterFamily = {
        id: key,
        label: SAS_FILTER_FAMILY_LABELS.default[key],
        visible: false,
        filters: buildDefaultFilterFamilyMembers({ familyId: key, data: value }),
      };
      transformedFilters.value.push(filterFamily);
    }
  };

  /**
   * The whole filter translation happens right here and ONLY once
   * This is an optimization allowed by the fact that Solr always gives us
   * all the facets that will eventually emerge from the search
   */
  ; (() => {
    const unwatch = watch(filtersToMonitor, () => {
      if (_isEmpty(filtersToMonitor.value)) {
        return;
      }

      transformDefaultFilters(filtersToMonitor.value);

      for (const agent of customAgents) {
        transformedFilters.value = agent(transformedFilters, {
          filterTypeLabels: dictionaryStore.filterTypeLabels
        }) ?? transformedFilters.value;
      }

      unwatch();
    });
  })();


  return {
    batchOperators: [
      geolocationFiltersBatchOperator,
      filtersVisibilityBatchOperator,
    ],
    transformedFilters,
  };
}

/**
 * The order is purely arbitrary. It is what the product owner wants
 */
const conveniantFilterFamilySorterCustomAgent = partial(filterFamilySorterCustomAgent, [
  'health_offers',
  'itm_establishment_types',
  'available_hours',
  'intervention_types',
]);

const commonAgents = [
  healthOfferFilterFamilyCustomAgent,
  availableWithinFilterFamilyCustomAgent,
  interventionTypeFilterFamilyCustomAgent,
  conveniantFilterFamilySorterCustomAgent,
];

export const useSimpleFilterTransformer = partial(useFilterTransformer, []);
export const useMainSearchFilterTransformer = partial(useFilterTransformer, [
  cptsCustomAgent,
  mainHealthOfferPackageFilterFamilyCustomAgent,
  ...commonAgents
]);
export const useMspClusterSearchFilterTransformer = partial(useFilterTransformer, [
  mspHealthOfferPackageFilterFamilyCustomAgent,
  ...commonAgents
]);
export const useNodeClusterSearchFilterTransformer = partial(useFilterTransformer, [
  mainHealthOfferPackageFilterFamilyCustomAgent,
  ...commonAgents,
]);
