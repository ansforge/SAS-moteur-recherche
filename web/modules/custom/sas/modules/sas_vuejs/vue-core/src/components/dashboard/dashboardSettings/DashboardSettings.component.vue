<template>
  <template v-if="!showLoader">
    <DashboardSettingsState
      :titleTxt
      :allSettings
      @show-modal="showModal = true"
    />

    <DashboardSettingsModal
      v-if="showModal"
      :open="showModal"
      :settings="effectorSettings"
      :rppsAdeli
      @close="showModal = false"
      @refresh="refreshComponent"
    />
  </template>

  <template v-if="showLoader || isCurrentUserIsLoading">
    <div class="db-parameters has-parameters">
      <strong class="loading-title">Le chargement de vos paramètres est en cours</strong>
      <RingLoader />
    </div>
  </template>
</template>

<script setup>
import { ref, computed } from 'vue';

import _isEmpty from 'lodash.isempty';
import { useEffectorDashBoard } from '@/stores';

import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';
import DashboardSettingsModal from './DashboardSettingsModal.component.vue';
import DashboardSettingsState from './DashboardSettingsState.component.vue';

const props = defineProps({
  effectorSettings: {
    type: Object,
    default: () => {},
  },
  showLoader: {
    type: Boolean,
    default: false,
  }
});

const emit = defineEmits(['refresh-settings']);

const isEffectorSettingsEmpty = computed(() => _isEmpty(props.effectorSettings));
// get editor value text
const editorStatusText = computed(() => (props.effectorSettings?.editor_disabled ? 'Créneaux éditeurs non affichés' : 'Créneaux éditeurs affichés'));
const allSettings = computed(() => {
  if (isEffectorSettingsEmpty.value) return [];

  return [
    {
      label: 'Participation au SAS',
      isActive: props.effectorSettings?.participation_sas,
    },
    {
      label: editorStatusText.value,
      isActive: !props.effectorSettings?.editor_disabled,
    },
  ];
});

const isCurrentUserIsLoading = computed(() => useEffectorDashBoardStore.currentUserIsLoading);
const titleTxt = computed(() => (isEffectorSettingsEmpty.value ? '' : 'Vos paramètres'));

// settings call API feature
const useEffectorDashBoardStore = useEffectorDashBoard();
const rppsAdeli = computed(() => useEffectorDashBoardStore.userRppsAdeli);

// modal feature
const showModal = ref(false);

/**
 *  refresh component after save/success action
 */
function refreshComponent() {
  emit('refresh-settings');
}
</script>
