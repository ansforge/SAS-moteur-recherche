import { defineStore } from 'pinia';

import { ref } from 'vue';

export const useFilterDictionary = defineStore('useFilterDictionary', () => {
  const filterTypeLabels = ref({});

  function setFilterTypeLabels(labelTypes) {
    filterTypeLabels.value = labelTypes;
  }

  return {
    filterTypeLabels,
    setFilterTypeLabels,
  };
});
