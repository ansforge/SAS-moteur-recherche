<template>
  <ModalWrapper
    title="Vos paramètres"
    modalClass="modal-modif-dispo"
    @on-close-modal="emitCloseModal"
  >
    <div class="sas-snp-user-data-form">
      <h2>Je participe au SAS en tant qu’association SOS Médecins ou de visites à domicile</h2>

      <div class="form-item-participation-sas form-item">
        <input
          id="edit_sas_participation"
          v-model="sasOptin"
          type="checkbox"
          name="sas_participation"
          class="form-checkbox"
        >
        <label
          for="edit_sas_participation"
          class="option"
        >
          <template v-if="isPFGInterfaced">
            J'accepte la remontée des créneaux de disponibilités de mon association dans la plateforme numérique
            du SAS et d'être directement contacté par la régulation afin que mon association soit sollicitée pour
            prendre des patients en sus de ses disponibilités
          </template>
          <template v-else>
            Je déclare sur l'honneur mettre en visibilité à minima 2 heures de disponibilité par semaine pour chaque médecin
            généraliste de mon association SOS Médecins ou de visites à domicile sur mon agenda de la plateforme numérique SAS
          </template>
        </label>
      </div>

      <div class="wrapper-btn-actions">
        <button
          type="button"
          class="btn-highlight-outline btn-cancel"
          @click="emitCloseModal(false)"
        >
          Annuler
        </button>
        <button
          type="button"
          class="btn-hightlight-outline form-submit"
          @click="updateOptin"
        >
          Enregistrer
        </button>
      </div>
    </div>
  </ModalWrapper>
</template>

<script>
import { ref } from 'vue';
import _isEmpty from 'lodash.isempty';
import { DashboardService } from '@/services';

import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';

export default {
  components: { ModalWrapper },
  props: {
    isPFGInterfaced: {
      type: Boolean,
      default: false,
    },
    siret: {
      type: String,
      default: '',
    },
    defaultOptin: {
      type: Boolean,
      default: false,
    },
    sasPFGStructureSettings: {
      type: Object,
      default: () => {},
    },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const sasOptin = ref(props.defaultOptin);

    function emitCloseModal(reloadSettings = false) {
      emit('close', reloadSettings);
    }

    async function updateOptin() {
      const reqMethod = _isEmpty(props.sasPFGStructureSettings) ? 'post' : 'patch';
      await DashboardService.setSOSDoctorsPFGSettings(
        reqMethod,
        {
          structure_id: props.sasPFGStructureSettings.structure_id ?? props.siret,
          id_type: props.sasPFGStructureSettings.id_type ?? 'siret',
          sas_participation: sasOptin.value,
          hours_available: sasOptin.value,
          practitioner_count: props.sasPFGStructureSettings.practitioner_count ?? null,
        },
      );

      emitCloseModal(true);
    }

    return {
      sasOptin,
      emitCloseModal,
      updateOptin,
    };
  },
};
</script>
