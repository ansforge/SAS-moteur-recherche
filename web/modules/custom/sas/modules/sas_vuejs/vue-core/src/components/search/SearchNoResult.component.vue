<template>
  <div class="sas-no-result">
    <p>{{ noResultText }}</p>
    <button
      type="button"
      class="btn-highlight-outline"
      @click="handleClick"
    >
      {{ buttonLabel }}
    </button>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue';
import {
  useUserData,
  useGeolocationData,
} from '@/stores';

import {
  SAS_NO_HEALTH_OFFER_IN_ZONE_SENTENCE,
  SAS_NO_OVERBOOKING_HEALTH_OFFER_IN_ZONE_SENTENCE,
  SAS_RELAUNCH_IN_OVERBOOKING_MODE_SENTENCE,
  SAS_GEOLOCATION_HAS_FAILED,

  SEARCH_LABELS,
} from '@/const';

import {
  routeHelper,
} from '@/helpers';

const emit = defineEmits(['search:switch-to-lvl-2']);

const withSlot = inject('withSlot');

const userStore = useUserData();
const currentUser = computed(() => userStore.currentUser);

const geolocationStore = useGeolocationData();

const noResultText = computed(() => {
  if (geolocationStore.hasFailed) {
    const urlLocParam = routeHelper.getUrlParam('loc');
    const location = !urlLocParam.trim() ? '' : `: '${urlLocParam}'`;
    return SAS_GEOLOCATION_HAS_FAILED(location);
  }

  if (!currentUser.value.isRegulator) {
    return SAS_NO_HEALTH_OFFER_IN_ZONE_SENTENCE;
  }

  if (withSlot.value) {
    return `${SAS_NO_HEALTH_OFFER_IN_ZONE_SENTENCE} ${SAS_RELAUNCH_IN_OVERBOOKING_MODE_SENTENCE}`;
  }

  return SAS_NO_OVERBOOKING_HEALTH_OFFER_IN_ZONE_SENTENCE;
});

const buttonLabel = computed(() => {
  return (currentUser.value.isRegulator && withSlot.value)
    ? `Rechercher ${SEARCH_LABELS.not_filtered}`
    : 'Retour à l\'accueil';
});

const handleClick = () => {
  if (currentUser.value.isRegulator && withSlot.value) {
    emit('search:switch-to-lvl-2');
  } else {
    window.location.href = '/';
  }
};

</script>
