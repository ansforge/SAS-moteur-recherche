<template>
  <div
    :class="`${filterFamily.id}-container`"
    class="search-retail__choice"
  >
    <button
      :id="filterFamily.id"
      :class="showList ? 'select-opened' : 'closed'"
      class="search-retail__choice__cta"
      type="button"
      :aria-expanded="showList"
      :aria-controls="`${filterFamily.id}-list`"
      :data-cy="`${dataCyAttr}-button`"
      @click.prevent="showList = !showList"
    >
      {{ filterFamily.label }}
      <span
        v-if="selectedItems.length"
        class="search-retail__choice__number"
      >
        {{ selectedItems.length }}
        <span class="sr-only">nombre de filtre(s) sélectionné(s) : {{ selectedItems.length }}</span>
      </span>
      <i
        class="icon-down"
        aria-hidden="true"
      />
    </button>

    <div
      v-if="showList"
      :class="`${filterFamily.id}-select`"
      class="search-retail__choice__wrapper"
    >
      <ul :id="`${filterFamily.id}-list`">
        <template v-for="filter in filterFamily.filters">
          <li
            v-if="filter.visible"
            :key="`${filterFamily.id}-${filter.id}`"
            class="search-retail__choice__option"
          >
            <div class="form-item form-type-checkbox">
              <input
                :id="`${filterFamily.id}-${filter.id}`"
                v-model="selectedItems"
                type="checkbox"
                class="filter-selector"
                :name="filterFamily.id"
                :value="filter.id"
              >
              <label
                class="filter-selector-label"
                :for="`${filterFamily.id}-${filter.id}`"
              >
                {{ filter.label }}
              </label>
            </div>
          </li>
        </template>

        <!-- apply button -->
        <li class="search-retail__choice__option-submit">
          <div class="form-item form-type-checkbox">
            <button
              type="button"
              class="btn"
              :data-cy="`${dataCyAttr}-button-apply`"
              @click.prevent="handleSubmit"
              @mousedown="trackData($event)"
            >
              Appliquer
            </button>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

import { useEulerian, useEventListener } from '@/composables';
import { SAS_FILTER_FAMILY_TRACKING_LABELS } from '@/const';
import {
  getElementWithClassInHierarchy,
  getTitlesHierarchyStringFromElement,
} from '@/helpers';
import { useTracking } from '@/stores';

/**
 * @typedef {object} Props
 * @property {import('@/types').FilterFamily<import('@/types').Card>} filterFamily
 * @property {string[]} checkedFilters
 */

/** @type {Props} */
const props = defineProps({
  filterFamily: {
    type: Object,
    required: true,
  },
  checkedFilters: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['submit']);

const showList = ref(false);
const selectedItems = ref([...props.checkedFilters]);

const clickedOutside = (evt) => {
  if (!getElementWithClassInHierarchy({
    element: evt.target,
    className: `${props.filterFamily.id}-container`,
    threshold: 7,
  })) {
    showList.value = false;
  }
};
// Using 'click' here is intended as it also handles spacebar/enter press
useEventListener({ eventName: 'click', handler: clickedOutside });

const handleSubmit = () => {
  const payload = {
    familyId: props.filterFamily.id,
    checkedFilters: selectedItems.value,
  };
  emit('submit', payload);
};

watch(showList, (isListShown) => {
  if (!isListShown) {
    // If the list view get closed, we reset the checked filters to to the original state before opening
    selectedItems.value = [...props.checkedFilters];
  }
});

watch(() => props.checkedFilters, (newCheckedFilters) => {
  selectedItems.value = newCheckedFilters;
  showList.value = false;
});

const dataCyAttr = computed(() => {
  switch (props.filterFamily.id) {
    case 'itm_establishment_types':
      return 'type-filter';

    case 'available_hours':
      return 'available-hours-filter';

    default:
      return props.filterFamily.id;
  }
});

// #region Tracking

const trackingStore = useTracking();

const {
  addTrackingData,
  sendDataToEulerian,
} = useEulerian();

function trackData(event) {
  const clickedElement = event.target;
  const headingHierarchy = getTitlesHierarchyStringFromElement(clickedElement);

  addTrackingData('actionname', `click_${headingHierarchy}`);
  addTrackingData('actionlabel', `${trackingStore.get('search_location')},${trackingStore.get('search_terms')},appliquer_filtre,${SAS_FILTER_FAMILY_TRACKING_LABELS[props.filterFamily.id]?.type ?? ''}`);

  const keyToSend = SAS_FILTER_FAMILY_TRACKING_LABELS[props.filterFamily.id]?.key;
  if (keyToSend) {
    addTrackingData(keyToSend, selectedItems.value.join(', ') || 'non défini');
    sendDataToEulerian(true, [keyToSend]);
  }
}

// #endregion

</script>
