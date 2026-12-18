<template>
  <ModalWrapper
    :title="'Tous les filtres'"
    :modalId="'sas-all-filters-modal'"
    modalClass="modal-all-filters"
    @on-close-modal="$emit('close')"
  >
    <div class="all__filters__container">
      <template v-for="(ff, ffCount) in mockedDisplayedFilters">
        <div
          v-if="ff.visible"
          :key="`${ff.id}-wrapper-${ffCount}`"
          :class="`${ff.id}-wrapper`"
          class="all__filters__group"
        >
          <h3>{{ ff.label }}</h3>

          <ul
            v-if="ff.filters.length"
            :id="`${ff.id}-list`"
            class="resetul all__filters__group-items"
          >
            <template v-for="(filter, fCount) in ff.filters">
              <li
                v-if="filter.visible"
                :key="`filter-${filter.id}-group`"
                class="all__filters__group-item"
              >
                <div class="form-item form-type-checkbox">
                  <input
                    :id="`filter-${filter.id}-item-${fCount}`"
                    v-model="filter.checked"
                    type="checkbox"
                    class="filter-selector"
                  >
                  <label
                    class="filter-selector-label"
                    :for="`filter-${filter.id}-item-${fCount}`"
                  >
                    {{ filter.label }}
                  </label>
                </div>
              </li>
            </template>
          </ul>
        </div>
      </template>

      <!-- Submit & Reset -->
      <div class="wrapper-btn-actions">
        <div class="all__filters__actions">
          <div class="btn-container">
            <button
              type="button"
              class="btn outline-blue reset-btn"
              @click="resetFilters({ resetHiddenFilters: false })"
            >
              Réinitialiser
            </button>

            <button
              type="button"
              class="btn submit-btn"
              @click="applyCheckedFilters"
            >
              Appliquer
            </button>
          </div>
        </div>
      </div>
    </div>
  </ModalWrapper>
</template>

<script setup>
import { ref } from 'vue';

import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';
import { useEulerian } from '@/composables';
import { SAS_FILTER_FAMILY_TRACKING_LABELS } from '@/const';
import { deepClone } from '@/helpers';
import { useTracking } from '@/stores';

/**
 * For this component, we don't watch the filters given as props because we can assume that they will never change
 * while this modal is open
 *
 * @todo reconciliate the current state of the component with the new state on change of props
 */

/**
 * @typedef {object} Props
 * @property {import('@/types').FilterFamily<import('@/types').Card>[]} filters
 * @property {Object.<string, string[]>} appliedFilters
 */

/** @type {Props} */
const props = defineProps({
  filters: {
      type: Array,
      default: () => ([]),
    },
    appliedFilters: {
      type: Object,
      default: () => ({}),
    },
});

const emit = defineEmits([
  'close',
  'submit',
]);

const mockedDisplayedFilters = ref(mockFilters(props.filters, props.appliedFilters));

/**
 * @param {import('@/types').FilterFamily<import('@/types').Card>[]} filters
 * @param {Object.<string, string[]>} appliedFilters
 * @returns {import('@/types').FilterFamily<import('@/types').Card>[]}
 */
function mockFilters(filters, appliedFilters) {
  const mockedFilters = deepClone(filters);
  mockedFilters.forEach((ff) => {
    ff.filters.forEach((filter) => {
      filter.checked = appliedFilters[ff.id]?.includes(filter.id);
    });
  });

  return mockedFilters;
}

/**
 * @param {import('@/types').FilterFamily<import('@/types').Card>[]} filters
 * @returns {Object.<string, string[]>}
 */
function extractCheckedFilters(filters) {
  return filters.reduce((acc, ff) => {
    const checkedFiltersForFamily = ff.filters
      .filter((filter) => filter.checked)
      .map((filter) => filter.id);

    if (checkedFiltersForFamily.length > 0) {
        acc[ff.id] = checkedFiltersForFamily;
    }

    return acc;
  }, {});
}

function applyCheckedFilters({ shouldWeTrackData = true } = {}) {
  const checkedFilters = extractCheckedFilters(mockedDisplayedFilters.value);
  if (shouldWeTrackData) {
    trackData(checkedFilters);
  }
  emit('submit', checkedFilters);
  emit('close');
}

/**
 * @param {object} _
 * @param {boolean} _.resetHiddenFilters
 */
function resetFilters({ resetHiddenFilters }) {
  mockedDisplayedFilters.value.forEach((ff) => {
    if (!resetHiddenFilters && !ff.visible) return;
    ff.filters.forEach((filter) => {
      if (!resetHiddenFilters && !filter.visible) return;
      filter.checked = false;
    });
  });

  applyCheckedFilters({ shouldWeTrackData: false });
}

// #region Tracking

const trackingStore = useTracking();

const {
  addTrackingData,
  sendDataToEulerian,
} = useEulerian();

/**
 * @param {Object.<string, string[]>} checkedFilters
 */
function trackData(checkedFilters) {
  addTrackingData('actionname', `click_Resultat_de_recherche`);
  addTrackingData('actionlabel', `${trackingStore.get('search_location')},${trackingStore.get('search_terms')},appliquer tous les filtres`);

  const keysToSend = [];
  Object.entries(checkedFilters).forEach(([ffId, checkedIds]) => {
    const trackingKey = SAS_FILTER_FAMILY_TRACKING_LABELS[ffId]?.key;
    if (trackingKey) {
      keysToSend.push(trackingKey);
      addTrackingData(trackingKey, checkedIds.join(','));
    }
  });

  sendDataToEulerian(true, keysToSend);
}

// #endregion

</script>
