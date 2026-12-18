import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useSearchType = defineStore('useSearchType', () => {
  const isSearchStructure = ref(false);

  function setIsSearchStructure(val) {
    isSearchStructure.value = val;
  }

  return {
    isSearchStructure,
    setIsSearchStructure,
  };
});
