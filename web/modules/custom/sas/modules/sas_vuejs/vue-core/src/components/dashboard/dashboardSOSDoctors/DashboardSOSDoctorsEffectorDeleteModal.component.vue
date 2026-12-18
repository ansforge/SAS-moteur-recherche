<template>
  <ModalWrapper
    title="Annuler la déclaration du professionnel de santé"
    modalClass="modal-delete-effector"
    @on-close-modal="closeModalDeleteEffector"
  >
    <div class="modal-delete-effector-content">
      <p v-if="!showNotificationBanner">
        Je confirme que le professionnel de santé "{{ effector.title }} ({{ effector.rpps }})" ne participe pas,
        via mon association SOS Médecins ou mon association de visites à domicile, à la prise en charge des soins non
        programmés orientés par la régulation du SAS via la plateforme numérique du SAS.
        <br><br>
        Pour plus d'information sur les modalités de participation, vous pouvez retrouver le règlement arbitral
        <SafeLink
          :link="urlPageConvention"
          openInNewTab="true"
          title="Voir le texte final de la convention médicale"
        >
          ici
        </SafeLink>.
      </p>

      <RingLoader v-if="isLoading" />

      <Notification
        v-if="showNotificationBanner"
        v-bind="notificationData"
      />

      <div class="wrapper-btn-actions">
        <button
          v-if="!isLoading"
          type="button"
          class="btn-highlight-outline"
          :class="[
            { 'btn-cancel': !showNotificationBanner },
            { 'form-submit': showNotificationBanner },
          ]"
          @click="closeModalDeleteEffector"
        >
          {{ !showNotificationBanner ? 'Annuler' : 'Fermer' }}
        </button>

        <button
          v-if="!isLoading && !showNotificationBanner"
          type="button"
          class="btn-hightlight-outline form-submit"
          @click="deleteEffectorFromList"
        >
          Enregistrer
        </button>
      </div>
    </div>
  </ModalWrapper>
</template>

<script setup>
import { ref } from 'vue';
import _isEmpty from 'lodash.isempty';
import { DashboardService } from '@/services';

import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';
import Notification from '@/components/sharedComponents/Notification.component.vue';
import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';
import SafeLink from '@/components/sharedComponents/SafeLink.component.vue';

const props = defineProps({
  effector: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['close-modal']);

/**
 * close modal
 * @param {boolean} reloadEffectors
 */
function closeModalDeleteEffector(reloadEffectors = false) {
  emit('close-modal', reloadEffectors);
}

const showNotificationBanner = ref(false);
const isLoading = ref(false);
const notificationData = ref({});
/**
 * reset effector settings
 */
async function deleteEffectorFromList() {
  isLoading.value = true;
  const res = await DashboardService.resetEffectorSettings(props.effector.rpps, 1);
  isLoading.value = false;

  notificationData.value = {
    status: _isEmpty(res) ? 'error' : 'success',
    message: _isEmpty(res)
    ? 'Une erreur est survenue, veuillez réessayer. Si le problème persiste, contactez le support'
    : 'La participation du professionnel de santé a bien été annulée',
  };
  showNotificationBanner.value = true;
}

const urlPageConvention = 'https://www.ameli.fr/loire-atlantique/medecin/negociations-conventionnelles/texte-final-convention-medicale-2024';
</script>
