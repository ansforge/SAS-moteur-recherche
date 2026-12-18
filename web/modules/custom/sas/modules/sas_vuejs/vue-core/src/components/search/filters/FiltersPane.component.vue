<template>
  <div
    class="search-retail"
    aria-live="polite"
  >
    <FilterFamilyInput
      v-for="(ff) in shortcutFilters"
      :key="`filter-family-input-${ff.id}`"
      :filterFamily="ff"
      :checkedFilters="appliedFilters[ff.id]"
      @submit="submitInput"
    />

    <div
      v-if="hasVisibleFilters"
      class="search-retail__choice"
    >
      <button
        id="all_filters_btn"
        class="search-retail__choice__cta"
        type="button"
        aria-controls="sas-all-filters-modal"
        data-cy="all-filter-button"
        @click="openFiltersModal"
      >
        Tous les filtres
        <i
          class="icon-filter"
          aria-hidden="true"
        />
      </button>
    </div>

    <slot name="slider" />

    <FiltersModal
      v-if="showFiltersModal"
      :filters
      :appliedFilters
      @close="showFiltersModal = false"
      @submit="$emit('filters:apply', $event)"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';

import FilterFamilyInput from '@/components/search/filters/FilterFamilyInput.vue';
import FiltersModal from '@/components/search/filters/FiltersModal.component.vue';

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

const emit = defineEmits(['filters:apply']);

const hasVisibleFilters = computed(() => props.filters.some((ff) => ff.visible));
const showFiltersModal = ref(false);
function openFiltersModal() {
  showFiltersModal.value = true;
}

const shortcutFilters = computed(() => props.filters
    .filter((ff) => ff.visible)
    .slice(0, 4));

const submitInput = (event) => {
  const appliedFilters = { ...props.appliedFilters };
  appliedFilters[event.familyId] = event.checkedFilters;
  if (appliedFilters[event.familyId].length === 0) {
    delete appliedFilters[event.familyId];
  }

  emit('filters:apply', appliedFilters);
};

</script>
