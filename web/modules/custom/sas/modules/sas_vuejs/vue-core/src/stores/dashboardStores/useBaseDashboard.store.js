import { ref, computed } from 'vue';
import { defineStore } from 'pinia';

export const useBaseDashboard = defineStore('useBaseDashboard', () => {
  const connectedUser = ref({});
  const currentUserIsLoading = ref(true);

  const userName = computed(() => connectedUser.value.name);
  const userRppsAdeli = computed(() => connectedUser.value.id_nat);
  const userMail = computed(() => connectedUser.value.email);
  const isSosManager = computed(() => connectedUser.value.isSosManager);

  function setCurrentUserData(userData) {
    connectedUser.value = userData ?? {};
    currentUserIsLoading.value = false;
  }

  return {
    connectedUser,
    currentUserIsLoading,
    userName,
    userRppsAdeli,
    userMail,
    isSosManager,
    setCurrentUserData,
  };
});
