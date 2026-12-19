<template>
  <div class="db-availability">
    <div class="db-address-title">
      <h3>
        <i
          class="sas-icon sas-icon-calendar"
          aria-hidden="true"
        /> Disponibilités
      </h3>

      <div
        v-if="addressData.editorPhone?.show && addressData.calendars.length > 1"
        class="phone"
        :class="{ 'txt-red': !addressData.editorPhone?.hasNumber }"
      >
        <strong>Téléphone :</strong> {{ addressData.editorPhone?.phoneNumber }}
      </div>

      <!-- calendar page link -->
      <a
        v-if="showSlotEditBtn"
        class="btn-highlight"
        :class="{ disabled: !calendarUrl?.length }"
        :href="!calendarUrl?.length ? null : $sanitizeUrl(calendarUrl)"
        :target="!calendarUrl?.length ? null : '_blank'"
        :rel="!calendarUrl?.length ? null : 'noopener'"
        data-cy="acccess-availability-edition-button"
      >
        Éditer
      </a>
    </div>

    <!-- description for sos doctors associations aggergator dashboards -->
    <p v-if="addressData.showEditorDescription">
      Vos créneaux sont éditables sur votre solution en ligne
    </p>

    <!-- display text for SAS with SOS Médecin -->
    <p
      v-if="showSosDoctorsTxt"
      class="sas-sos-medecins"
      v-html="$sanitize(sosDoctorsText)"
    />

    <!-- display of schedule -->
    <div
      v-else-if="showNoSnpCalendarMsg && !allSlots.length"
      class="db-empty"
    >
      <p v-html="$sanitize(noSnpCalendarMsg)" />
    </div>

    <template v-else-if="showCalendarBloc">
      <div>
        <TheLegend
          :chipsToHide="{
            today: true,
            nextDays: true,
            cpts: showSlotEditBtn,
          }"
        />
      </div>

      <div class="wrapper-pagination">
        <Pagination
          :start="start"
          :end="end"
          :controls="false"
        />
      </div>

      <NavigableCalendar
        :slots="currentSlots"
        :loading="false"
        :startDate="start"
        currentPage="dashboard"
      />
    </template>
  </div>
</template>

<script>
import { computed } from 'vue';
import dayjs from 'dayjs';
import { SlotsModel } from '@/models';

import Pagination from '@/components/calendars/Pagination.component.vue';
import NavigableCalendar from '@/components/calendars/NavigableCalendar.component.vue';
import TheLegend from '@/components/search/TheLegend.component.vue';

export default {
  components: {
    Pagination,
    NavigableCalendar,
    TheLegend,
  },
  props: {
    addressData: {
      type: Object,
      default: () => ({}),
    },
    start: {
      type: String,
      default: '',
    },
    end: {
      type: String,
      default: '',
    },
    allSlots: {
      type: Array,
      default: () => ([]),
    },
  },
  setup(props) {
    const calendarUrl = computed(() => props.addressData.calendar_url || '');

    const showSlotEditBtn = computed(() => props.addressData.showSlotEditBtn);
    const sosDoctorsText = computed(() => props.addressData.sosDoctorsText);
    const noSnpCalendarMsg = computed(() => props.addressData.noSnpCalendarMsg);
    const showCalendarBloc = computed(() => props.addressData.showCalendarBloc);
    const showSosDoctorsTxt = computed(() => props.addressData.showSosDoctorsTxt);
    const showNoSnpCalendarMsg = computed(() => props.addressData.showNoSnpCalendarMsg);

    const currentSlots = computed(() => {
      const timezone = dayjs.tz.guess();
      return new SlotsModel(props.allSlots, timezone, props.addressData.isEditorCalendar);
    });

    return {
      calendarUrl,
      currentSlots,
      sosDoctorsText,
      noSnpCalendarMsg,

      showSlotEditBtn,
      showCalendarBloc,
      showSosDoctorsTxt,
      showNoSnpCalendarMsg,
    };
  },
};
</script>
