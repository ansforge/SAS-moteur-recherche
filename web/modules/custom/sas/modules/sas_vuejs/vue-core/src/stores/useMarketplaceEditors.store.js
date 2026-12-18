import { defineStore } from 'pinia';

import { ref } from 'vue';

export const useMarketplaceEditors = defineStore('useMarketplaceEditors', () => {
  const activeEditorsList = ref([]);

  function setActiveEditorsList(editors) {
    activeEditorsList.value = editors;
  }

  return {
    activeEditorsList,
    setActiveEditorsList,
  };
});
