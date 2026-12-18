<template>
  <div class="patient-referred-container">
    <div class="patient-slot">
      <span class="txt-bold-big">{{ datePlage }} </span>
      <span class="txi-8">- {{ calendarSlotData.time }}</span>
      <span
        v-for="modalite in calendarSlotData.modalite"
        :key="modalite"
        class="tag-letter"
      >
        {{ modalite }}
      </span>
    </div>

    <div
      v-if="slotType === 'plage'"
      class="patient-slot available-slots mt-15-rem"
    >
      <span class="txt-bold-big mr-5">Heure du rendez-vous : </span>

      <div class="available-slots-container">
        <button
          type="button"
          class="current-available-slot"
          :class="{ 'has-error': showDatePalgeError }"
          aria-controls="available-slot-list"
          @click="showAvailableSlots = !showAvailableSlots"
        >
          {{ _isEmpty(selectedSlot) ? '' : `${selectedSlot.hours}h${selectedSlot.minutes}` }}

          <i
            class="icon"
            :class="[
              { 'icon-up': showAvailableSlots },
              { 'icon-down': !showAvailableSlots },
            ]"
            aria-hidden="true"
          >
            <span class="sr-only">consulter les horaires</span>
          </i>
        </button>

        <ul
          v-if="showAvailableSlots"
          id="available-slot-list"
          class="resetul form-select ml-5 available-slot-list"
          :aria-expanded="showAvailableSlots"
        >
          <li
            v-for="(slot, idx) in availableSlots"
            :key="idx"
            class="available-slot-item"
            :class="{ selected: slot.hours === selectedSlot.hours && slot.minutes === selectedSlot.minutes }"
          >
            <button
              type="button"
              @click="toggleAvailableSlots(slot)"
            >
              {{ `${slot.hours}h${slot.minutes}` }}
            </button>
          </li>
        </ul>
      </div>
    </div>

    <div
      v-if="showDatePalgeError"
      class="plage-error-notification"
    >
      <Notification
        status="error"
        :message="errorNotifMsg"
      />
    </div>

    <div class="patient__details">
      <h2 class="patient__details__title">
        Nombre de patients adressés
      </h2>

      <div class="patient__details__contenu">
        <div class="patient__details--placeholder">
          <button
            v-if="patientNumber !== patientNumberInit"
            class="patient__details__contenu--sup"
            type="button"
            @click="patientNumber--"
          >
            <span>-</span>
          </button>
        </div>

        <span class="sas__patient__compteur">{{ patientNumber }} / {{ maxPatientNumber }}</span>

        <div class="patient__details--placeholder">
          <button
            v-if="patientNumber === patientNumberInit"
            type="button"
            class="patient__details__contenu--ajout"
            data-cy="add-patient-button"
            @click="patientNumber++"
          >
            <span>+</span>
          </button>
        </div>
      </div>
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
      :disabled="isSaveBtnDisabled"
      @click="save"
    >
      Enregistrer
    </button>
  </div>
</template>

<script>
import { ref, computed } from 'vue';

import dayjs from 'dayjs';
import _isEmpty from 'lodash/isEmpty';

import Notification from '@/components/sharedComponents/Notification.component.vue';

import { useOrientation, useEventListener } from '@/composables';

import { getElementWithClassInHierarchy } from '@/helpers';

export default {
  name: 'RegistrationPlageTab',
  components: {
    Notification,
  },
  props: {
    calendarSlotData: {
      type: Object,
      default: () => ({}),
    },
    slotType: {
      type: String,
      default: '',
    },
  },
  emits: ['registrationUpdated', 'close'],
  setup(props, { emit }) {
    // Plage
    const { hoursSlotFormatted } = useOrientation();
    const datePlage = computed(() => {
      const dateLabel = props.calendarSlotData.dateByTimezone.format('dddd D/MM/YYYY');
      return `${dateLabel[0].toUpperCase()}${dateLabel.slice(1)}`;
    });

    const startDatePlage = ref(hoursSlotFormatted(props.calendarSlotData.startHours));
    const endDatePlage = ref(hoursSlotFormatted(props.calendarSlotData.endHours));
    const patientNumber = ref(props.calendarSlotData.orientation_count || 0);
    const patientNumberInit = ref(patientNumber.value);
    const maxPatientNumber = ref(props.calendarSlotData.max_patients);

    const isSaveBtnDisabled = computed(() => _isEmpty(selectedSlot.value) || patientNumber.value === patientNumberInit.value);
    const showDatePalgeError = computed(() => _isEmpty(selectedSlot.value) && patientNumber.value > patientNumberInit.value);
    const errorNotifMsg = computed(() =>
      `Veuillez indiquer l'heure du rendez-vous entre ${props.calendarSlotData.time} le ${datePlage.value.toLowerCase()}.`
    );

    const selectedSlot = ref({});

    /**
     * for the given time period, return an array of slots of 15 minutes each
     */
    const availableSlots = computed(() => {
      if (
        props.slotType !== 'plage'
        || !props.calendarSlotData.startDate
        || !props.calendarSlotData.endDate
      ) {
        return [];
      }

      const intervalMinutes = 15;
      let current = props.calendarSlotData.startDate ?? dayjs();
      const slots = [];

      while (
        current.isBefore(props.calendarSlotData.endDate)
        || current.isSame(props.calendarSlotData.endDate)
      ) {
        slots.push({
          hours: current.format('HH'),
          minutes: current.format('mm'),
        });

        current = current.minute(current.minute() + intervalMinutes);
      }

      return slots;
    });

    const showAvailableSlots = ref(false);
    const toggleAvailableSlots = (slot) => {
      selectedSlot.value = slot;
      showAvailableSlots.value = !showAvailableSlots.value;
    };

    // click outside of available slots list
    useEventListener({ eventName: 'click', handler: (evt) => {
      if (!getElementWithClassInHierarchy({
        element: evt.target,
        className: 'available-slots-container',
        threshold: 7,
      })) {
        showAvailableSlots.value = false;
      }
    }});

    const save = () => {
      emit('registrationUpdated', { rdvTime: selectedSlot.value });
    };

    return {
      hoursSlotFormatted,
      patientNumber,
      maxPatientNumber,
      patientNumberInit,
      datePlage,
      startDatePlage,
      endDatePlage,
      save,
      availableSlots,
      selectedSlot,
      isSaveBtnDisabled,
      showAvailableSlots,
      toggleAvailableSlots,
      _isEmpty,
      showDatePalgeError,
      errorNotifMsg,
    };
  },
};
</script>
