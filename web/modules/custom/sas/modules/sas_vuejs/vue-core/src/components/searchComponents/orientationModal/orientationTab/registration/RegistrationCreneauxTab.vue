<template>
  <div class="patient-referred-container">
    <div class="register-tab patient-slot">
      <span class="date-tab txt-bold-big"> {{ dateCreneaux }} </span> <span class="txi-8"> - {{ calendarSlotData.time }}</span>
      <span
        v-for="modalite in calendarSlotData.modalite"
        :key="modalite"
        class="tag-letter"
      > {{ modalite }}</span>
    </div>
  </div>

  <p class="orientation-confirmation-txt">
    En enregistrant l'orientation vers ce professionnel de santé, je confirme l'avoir contacté par téléphone et avoir obtenu son accord
  </p>

  <div class="wrapper-btn-actions">
    <button
      type="button"
      class="btn-highlight-outline btn-cancel js-btn-cancel"
      @click="$emit('close')"
    >
      Annuler
    </button>

    <button
      type="submit"
      class="btn-hightlight-outline form-submit"
      data-cy="save-button"
      @click="save"
    >
      Enregistrer
    </button>
  </div>
</template>

<script>
import { ref } from 'vue';

export default {
  name: 'RegistrationCreneauxTab',
  props: {
    calendarSlotData: {
      type: Object,
      default: () => ({}),
    },
  },
  emits: ['registrationUpdated', 'close'],
  setup(props, { emit }) {
    const dateCreneaux = ref(props.calendarSlotData.dateByTimezone.format('dddd D/MM/YYYY'));
    const save = () => {
      emit('registrationUpdated');
    };
    return {
      dateCreneaux,
      save,
    };
  },
};
</script>
