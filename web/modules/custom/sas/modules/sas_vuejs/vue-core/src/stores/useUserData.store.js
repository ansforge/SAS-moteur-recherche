import { defineStore } from 'pinia';
import { ref } from 'vue';
import { UserModel } from '@/models';

export const useUserData = defineStore('userData', () => {
  const currentUser = ref({});
  function setCurrentUser(userInfo) {
    currentUser.value = new UserModel(userInfo);
  }

  return {
    currentUser,
    setCurrentUser,
  };
});
