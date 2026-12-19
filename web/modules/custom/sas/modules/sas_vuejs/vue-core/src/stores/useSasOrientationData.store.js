import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

/**
 * The store responsible for storing the miscelaneous labels used in the SAS.
 * Thus every label can be freely provided depending of the requirement of the app.
 * Here, they are populated via api calls inside the Search page onMounted method
 */
export const useSasOrientationData = defineStore('SasOrientationData', () => {
  const sasParticipationSettings = ref({});
  const popinSnpSettings = ref({});
  const orientationSettings = ref({});

  function setSasParticipationSettings(settings) {
    sasParticipationSettings.value = settings;
  }

  function setPopinSnpSettings(settings) {
    popinSnpSettings.value = settings;
  }

  function setOrientationSettings(settings) {
    orientationSettings.value = settings;
  }

  const sasParticipationLabel = computed(() => sasParticipationSettings.value?.value?.pictogram_label);
  const sasParticipationFilterLabel = computed(() => sasParticipationSettings.value?.value?.filter_label);

  return {
    sasParticipationSettings,
    popinSnpSettings,
    orientationSettings,
    sasParticipationLabel,
    sasParticipationFilterLabel,
    setSasParticipationSettings,
    setPopinSnpSettings,
    setOrientationSettings,
  };
});
