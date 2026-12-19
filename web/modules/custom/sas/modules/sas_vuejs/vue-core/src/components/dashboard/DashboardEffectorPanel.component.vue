<template>
  <div class="db-addresses">
    <DashboardSettings
      v-if="isDashBoardSettingsVisible"
      :effectorSettings
      :showLoader="showSettingsLoader"
      @refresh-settings="fetchUserSettingsAndAdressList"
    />

    <template v-if="!cardIsLoading">
      <template v-if="addresses.length > 0">
        <DashboardAddress
          v-for="(address, idx) in addresses"
          :key="`address-${idx}`"
          :locationTitle="{
            title: `Adresse ${idx + 1} : `,
            subTitle: address.address,
            showTitle: !!address.address,
            titleClass: '',
          }"
          :address
          :start
          :end
          :numTel="getCorrectPhoneNumber(address)"
        />
      </template>

      <div
        v-else
        class="db-empty"
      >
        <p>
          Si vous êtes régulateur et que vous souhaitez utiliser le SAS, rapprochez-vous de votre ARS afin qu'un compte vous soit créé.<br>
          Si vous ne disposez pas de numéro RPPS / Adeli, vous pourrez vous connecter en login / mot de passe une fois votre compte créé.<br>
          Si vous êtes effecteur, vous ne pouvez pas effectuer d'action dans le SAS car vous ne disposez pas de lieux d'exercice sur <a href="https://www.sante.fr/">https://sante.fr</a>
        </p>
      </div>
    </template>

    <template v-if="cardIsLoading || isCurrentUserIsLoading">
      <div class="db-address">
        <div class="db-address-header">
          <div class="db-contact">
            <strong>Le chargement de vos adresses est en cours</strong>
          </div>
        </div>

        <div class="db-address-content d-flex justify-content-center">
          <RingLoader />
        </div>
      </div>
    </template>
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

import {
 SearchService,
 DashboardService,
} from '@/services';

import { useEffectorDashBoard } from '@/stores';
import { useEffectorDashboard, useSchedule } from '@/composables';
import { EffectorSettingsModel } from '@/models';

import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';
import DashboardAddress from '@/components/dashboard/dashboardAddress/DashboardAddress.component.vue';
import DashboardSettings from '@/components/dashboard/dashboardSettings/DashboardSettings.component.vue';

const props = defineProps({
  currentTab: {
    type: Object,
    default: () => ({}),
  },
});

const useEffectorDashBoardStore = useEffectorDashBoard();
const rppsAdeli = computed(() => useEffectorDashBoardStore.userRppsAdeli);
const connectedUserRoles = computed(() => useEffectorDashBoardStore.connectedUser.roles ?? []);
const cardIsLoading = ref(true);

// fetch user addresses feature
const addresses = computed(() => {
  const {
    cpts_locations,
    structure_finess,
  } = effectorSettings.value ?? {};

  return useEffectorDashBoardStore.userAddresses.map((addr) => {
    if (cpts_locations?.includes(addr.rpps_rang)) {
      addr.cptsFiness = structure_finess;
    }

    return addr;
  });
});
const { getSlotsIds, getCorrectPhoneNumber } = useEffectorDashboard();
const { getPayloadDate } = useSchedule();

const isEditorsChecked = computed(() => useEffectorDashBoardStore.isEditorsChecked);

/**
 * set aggreg calendars to the corresponding address
 * @param {Array} aggregSlots
 */
function setAggregatorSlots(aggregSlots) {
  // there will be only a one result beacause we only send on nationalId
  const aggregLocations = aggregSlots[0]?.locations ?? [];

  if (!aggregLocations.length) {
    useEffectorDashBoardStore.userAddresses.forEach((addr) => addr.calendars.push({}));
  } else {
    aggregLocations.forEach((location) => useEffectorDashBoardStore.addCalendarToAddress(location));
  }

  initEmptyCalendar();
}

// current user is owner of dashboard check
const isDashBoardOwner = computed(() => window?.drupalSettings?.sas_vuejs?.isDashboardOwner || false);
const isDashBoardSettingsVisible = computed(() => isDashBoardOwner.value && addresses.value?.length > 0);

/**
 * fetch all addresses for the given nationalId
 */
async function fetchAdressList() {
  cardIsLoading.value = true;
  await useEffectorDashBoardStore.getCurrentUserAddresses(rppsAdeli.value);

  if (isEditorsChecked.value) {
    const resAggreg = await SearchService.fetchAggregatorResults(`searchZone=&nationalIds[]=${rppsAdeli.value}`);
    setAggregatorSlots(resAggreg);
  } else {
    await getSlotsIds(addresses.value);
    initEmptyCalendar();
  }

  cardIsLoading.value = false;
}

const showSettingsLoader = ref(false);
const effectorSettings = ref({});

/**
 * fetch user settings for the given nationalId
 */
async function fetchUserSettings() {
  showSettingsLoader.value = true;

  effectorSettings.value = {};
  const res = await DashboardService.getDashboardUserSettings(rppsAdeli.value);

  if (!_isEmpty(res)) {
    effectorSettings.value = { ...new EffectorSettingsModel(res).getSettingsData() };
  }

  const {
    has_software,
    hours_available,
    editor_disabled,
    participation_sas_via,
  } = effectorSettings.value;

  const sasEnabledEditor = (
    has_software
    && hours_available
    && !editor_disabled
    && (
      participation_sas_via === 1
      || participation_sas_via === 2
      || participation_sas_via === 3
    )
  );

  const sasDisabledEditor = (
    !editor_disabled
    && hours_available
    && participation_sas_via === null
  );

  useEffectorDashBoardStore.setEditorCheckedStatus(sasEnabledEditor || sasDisabledEditor);
  useEffectorDashBoardStore.setSosMedecinsCheckedStatus(
    !has_software
    && !hours_available
    && participation_sas_via === 4,
  );

  showSettingsLoader.value = false;
}

const userIsIOAOnly = ['authenticated', 'sas_ioa'];
function userHasGivenRoles(allowedValues) {
  return (
    connectedUserRoles.value.every((value) => allowedValues.includes(value))
    && connectedUserRoles.value.length === allowedValues.length
  );
}

async function fetchUserSettingsAndAdressList() {
  await fetchUserSettings();
  await fetchAdressList();
}

watchEffect(async () => {
/**
 * the nationalID (RPPS) comes through an async call
 * so we have to wait for it
 */
  if (rppsAdeli.value) {
    await fetchUserSettingsAndAdressList();
  }

  /**
   * for now we have to remove the loader manually beacause it's not
   * in place for IOA users.
   */
  if (
    connectedUserRoles.value
    && userHasGivenRoles(userIsIOAOnly)
  ) {
    cardIsLoading.value = false;
  }
});

const systemTz = dayjs.tz.guess();
const start = ref(getPayloadDate(dayjs(), systemTz, true));
const end = ref(getPayloadDate(dayjs(start.value).add(2, 'day').format('YYYY-MM-DD'), systemTz));

const isCurrentUserIsLoading = computed(() => useEffectorDashBoardStore.currentUserIsLoading);

/**
 * if address doesn't have any calendar, this function adds an empty object to create
 * the placeholder for display purposes
 */
function initEmptyCalendar() {
  // init any empty calendars
  useEffectorDashBoardStore.userAddresses.forEach((addr) => {
    if (!addr.calendars.length) {
      addr.calendars.push({});
    }
  });
}
</script>
