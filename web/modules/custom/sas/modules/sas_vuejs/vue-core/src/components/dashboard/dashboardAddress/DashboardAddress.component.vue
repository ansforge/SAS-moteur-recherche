<template>
  <div
    class="db-address"
    data-cy="address-bloc"
  >
    <div class="db-address-header">
      <div class="db-contact">
        <h2 v-if="locationTitle.showTitle">
          <strong>{{ locationTitle.title }}</strong>
          <span :class="locationTitle.titleClass">{{ locationTitle.subTitle }}</span>
        </h2>

        <div
          v-if="numTel.showPhone"
          class="phone"
          :class="numTel.phoneClass"
        >
          <strong>Téléphone :</strong> {{ numTel.phone }}
        </div>
      </div>

      <span v-if="lastUpdate">Dernière mise à jour le {{ lastUpdate }}</span>
    </div>

    <div class="db-address-content">
      <div
        class="db-calendar-container"
        :class="{ 'db-multiple-calendars': address.calendars?.length > 1 }"
      >
        <DashboardAvailabilities
          v-for="(calendar, idx) in address.calendars"
          :key="`calendar-effector-${idx}`"
          :addressData="address"
          :start
          :end
          :allSlots="calendar.allSlots"
        />
      </div>

      <div
        v-if="showUnavailabilities || showComplementaryInfo"
        class="db-side-content"
      >
        <DashboardUnavailabilities
          v-if="showUnavailabilities"
          :timeslotNid="address.timeslot_nid || ''"
          :isDisabled="showSosDoctorsTxt"
        />

        <DashboardComplementaryInfo
          v-if="showComplementaryInfo"
          :sheetNid
          :userIdNat
          :isDisabled="showSosDoctorsTxt"
          :isAggregOnlyAddress="address.isNewAddress"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue';
import { useEffectorDashBoard } from '@/stores';

import DashboardComplementaryInfo from '@/components/dashboard/dashboardAddress/DashboardComplementaryInfo.component.vue';
import DashboardUnavailabilities from '@/components/dashboard/dashboardAddress/DashboardUnavailabilities.component.vue';
import DashboardAvailabilities from '@/components/dashboard/dashboardAddress/DashboardAvailabilities.component.vue';

export default {
  components: {
    DashboardUnavailabilities,
    DashboardComplementaryInfo,
    DashboardAvailabilities,
  },
  props: {
    address: {
      type: Object,
      default: () => ({}),
    },
    locationTitle: {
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
    numTel: {
      type: Object,
      default: () => ({}),
    },
  },
  setup(props) {
    const useEffectorDashBoardStore = useEffectorDashBoard();

    const lastUpdate = computed(() => props.address.last_update);

    const showUnavailabilities = computed(() => props.address.showUnavailabilities);
    const showComplementaryInfo = computed(() => props.address.showComplementaryInfo);
    const showSosDoctorsTxt = computed(() => props.address.showSosDoctorsTxt);

    const sheetNid = computed(() => (props.address.sheet_nid ? parseInt(props.address.sheet_nid, 10) : null));
    const userIdNat = computed(() => useEffectorDashBoardStore.connectedUser.id_nat ?? null);

    return {
      lastUpdate,

      showUnavailabilities,
      showComplementaryInfo,
      showSosDoctorsTxt,

      sheetNid,
      userIdNat,
    };
  },
};
</script>
