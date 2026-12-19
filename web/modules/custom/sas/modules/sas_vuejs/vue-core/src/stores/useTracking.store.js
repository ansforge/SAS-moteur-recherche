import { defineStore } from 'pinia';
import { reactive, readonly } from 'vue';

export const useTracking = defineStore('tracking', () => {
  // State
  const trackingData = reactive(new Map());

  // Actions
  function get(key) {
    return trackingData.get(key);
  }

  function add(key, value) {
    trackingData.set(key, value);
  }

  return {
    get,
    add,

    // for debug purposes
    trackingData: readonly(trackingData),
  };
});
