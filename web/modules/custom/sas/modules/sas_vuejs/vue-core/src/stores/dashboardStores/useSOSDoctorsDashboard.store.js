import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

import { useBaseDashboard } from './useBaseDashboard.store';

export const useSOSDoctorsDashboard = defineStore('useSOSDoctorsDashboard', () => {
  const useBaseDashboardStore = useBaseDashboard();

  const connectedUser = computed(() => useBaseDashboardStore.connectedUser);
  const currentUserIsLoading = computed(() => useBaseDashboardStore.currentUserIsLoading);
  const userName = computed(() => useBaseDashboardStore.userName);

  const sosAssosList = ref([]);

  function setSosAssosList(list) {
    sosAssosList.value = list;
  }

  return {
    connectedUser,
    currentUserIsLoading,
    userName,

    sosAssosList,
    setSosAssosList,
  };
});
