<template>
  <div class="db-sos-doctors-cluster">
    <DashboardSettingsState
      v-if="!isSettingsLoading"
      :titleTxt
      :allSettings
      @show-modal="showSettingsModal = true"
    />

    <div
      v-else
      class="db-parameters has-parameters"
    >
      <strong class="loading-title">Le chargement de vos paramètres est en cours</strong>
      <RingLoader />
    </div>

    <DashboardSOSDoctorsSettingsModal
      v-if="showSettingsModal"
      :isPFGInterfaced
      :siret
      :defaultOptin="sasOptin"
      :sasPFGStructureSettings
      @close="closeSettingsModal($event)"
    />

    <DashboardAddress
      v-for="(currentPfg, idx) in pfgList"
      v-bind="currentPfg"
      :key="`pfg-${idx}`"
      :start="startDate"
      :end="endDate"
      :popinSnpSettingsData
    />

    <DashboardSOSDoctorsPSList :associationSiret="siret" />
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  watchEffect,
} from 'vue';

import dayjs from 'dayjs';
import _isEmpty from 'lodash.isempty';

import { useSchedule } from '@/composables';
import { DashboardService } from '@/services';

import DashboardAddress from '@/components/dashboard/dashboardAddress/DashboardAddress.component.vue';
import DashboardSOSDoctorsPSList from '@/components/dashboard/dashboardSOSDoctors/DashboardSOSDoctorsPSList.component.vue';
import DashboardSOSDoctorsSettingsModal from '@/components/dashboard/dashboardSOSDoctors/DashboardSOSDoctorsSettingsModal.component.vue';
import DashboardSettingsState from '@/components/dashboard/dashboardSettings/DashboardSettingsState.component.vue';
import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';

const props = defineProps({
  pfg: {
    type: Object,
    default: () => ({}),
  },
  popinSnpSettingsData: {
    type: Object,
    default: () => ({}),
  },
});

const isPFGInterfaced = computed(() => props.pfg.isInterfaced);
const isSasPFGStructureSettingsEmpty = computed(() => _isEmpty(sasPFGStructureSettings.value));
const titleTxt = computed(() => props.pfg.name);
const siret = computed(() => props.pfg.siret);

const showSlotEditBtn = computed(() => !isPFGInterfaced.value);
const showCalendarBloc = true;
const showSlotLegend = computed(() => isPFGInterfaced.value);

const sasPFGStructureSettings = ref({});
const isSettingsLoading = ref(true);

/* for now we are deactivating these blocks and it'll be finished with the SOS doctors post mvp version.
  * Cf SAS-7360 && SAS-7430
  */
// const showUnavailabilities = computed(() => !isPFGInterfaced.value);
const showComplementaryInfo = true;
const showUnavailabilities = false;

const showSosDoctorsTxt = false;
const showNoSnpCalendarMsg = computed(() => !isPFGInterfaced.value);

const noSnpCalendarMsg = computed(() => (!isPFGInterfaced.value
  ? 'Éditer pour déclarer ou modifier vos créneaux disponibles'
  : 'Les créneaux de disponibilités du point fixe de garde sont remontés de manière automatisée depuis mon agenda éditeur'));
const msgPhone = computed(() => `N° de téléphone non renseigné${!isPFGInterfaced.value ? ', merci de le mettre à jour auprès de votre Ordre' : ''}`);

const pfgList = ref([]);

/**
 * formats pfg data for child components
 * @param {import('@/types').SosDoctorsPfg} pfg
 * @returns {Array}
 */
function preparePFGData(pfg) {
  const address = {
    ...pfg,
    calendar_url: pfg.linkAvailabilityPage,
    phone_number: [...pfg.telephone],
    showSlotEditBtn,
    showCalendarBloc,
    showSlotLegend,
    showUnavailabilities,
    showComplementaryInfo,
    showSosDoctorsTxt,
    showNoSnpCalendarMsg,
    noSnpCalendarMsg,
    msgPhone,
  };

  if (!address.calendars || address.calendars.length === 0) {
    address.calendars = [{}];
  }

  const locationTitle = {
    title: pfg.title,
    subTitle: pfg.address,
    showTitle: pfg.title && pfg.address,
    titleClass: 'db-sos-doctors-sub-title',
  };

  const numTel = {
    showPhone: (
      (!isPFGInterfaced.value || address.calendars.length < 2)
      && pfg.telephone.length
    ),
    phoneClass: '',
    phone: pfg.telephone,
  };

  return {
    address,
    locationTitle,
    numTel,
  };
}

watchEffect(async () => {
  pfgList.value = props.pfg.pfgList.map(preparePFGData);
  await fetchPFGStructureSettings();
});

const { getPayloadDate } = useSchedule();

const systemTz = dayjs.tz.guess();
const startDate = ref(getPayloadDate(dayjs(), systemTz, true));
const endDate = ref(getPayloadDate(dayjs(startDate.value).add(2, 'day').format('YYYY-MM-DD'), systemTz));

const showSettingsModal = ref(false);
async function closeSettingsModal(reloadSettings = false) {
  if (reloadSettings) {
    await fetchPFGStructureSettings();
  }

  showSettingsModal.value = false;
}

const sasOptin = ref(false);
const allSettings = computed(() => {
  if (isSasPFGStructureSettingsEmpty.value) return [];

  return [
    {
      label: 'Participation au SAS',
      isActive: sasOptin.value,
    },
  ];
});

async function fetchPFGStructureSettings() {
  isSettingsLoading.value = true;
  sasPFGStructureSettings.value = await DashboardService.fetchSOSDoctorsPFGSettings(siret.value);
  sasOptin.value = (
    sasPFGStructureSettings.value.hours_available
    && sasPFGStructureSettings.value.sas_participation
  );
  isSettingsLoading.value = false;
}
</script>
