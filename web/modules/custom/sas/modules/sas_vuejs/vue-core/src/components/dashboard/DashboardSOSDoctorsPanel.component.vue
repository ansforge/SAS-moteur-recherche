<template>
  <div v-if="isStillLoading">
    <strong class="loading-title">Le chargement de vos paramètres est en cours</strong>
    <RingLoader />
  </div>

  <template v-else>
    <DashboardSOSDoctorsPFG
      v-for="(sosAssos, idx) in sosAssosList"
      :key="`${sosAssos.siret}${idx}`"
      :pfg="sosAssos"
      :popinSnpSettingsData
    />
  </template>
</template>

<script setup>
import { ref, computed, watchEffect } from 'vue';

import { DashboardService, SearchService, CalendarService } from '@/services';
import { useSOSDoctorsDashboard } from '@/stores';

import {
  nationalIdFormatter,
  aggMatchingCrits,
  phoneHelper
} from '@/helpers';

import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';
import DashboardSOSDoctorsPFG from '@/components/dashboard/dashboardSOSDoctors/DashboardSOSDoctorsPFG.component.vue';

const isStillLoading = ref(true);
const useSOSDoctorsDashboardStore = useSOSDoctorsDashboard();
const userId = computed(() => useSOSDoctorsDashboardStore.connectedUser?.uid ?? '');
const sosAssosList = computed(() => useSOSDoctorsDashboardStore.sosAssosList);

// beacause it is not very well defined on drupal side
const popinSnpSettingsData = ref({});

const { siretFormatter } = nationalIdFormatter;

/**
 * get the list of aggregator sos doctors associations by siret numbers
 * @param {import('@/types').SOSDoctorsAssociation[]} assosList
 * @returns {import('@/types').SosOrganisation[]}
 */
async function fetchAggregSosAssosciations(assosList) {
  const siretsList = [...new Set(assosList.map((sosAssos) => siretFormatter.addPrefix(sosAssos.siret)))];

  const payload = siretsList.map((siret) => `sirets[]=${siret}`).join('&');
  const aggregSlotList = await SearchService.fetchAggregSosDoctors(payload);

  return aggregSlotList ?? [];
}

function findSosAssosBySiret(sosAssosList, siret) {
  return sosAssosList.find((sosAssos) => siretFormatter.addPrefix(sosAssos.siret) === siretFormatter.addPrefix(siret));
}

/**
 * This function helps to merge the aggreg slots with the corresponding PFG from
 * the SOS doctors associations list
 * @param {import('@/types').SOSDoctorsAssociation[]} sosAssosList
 * @param {import('@/types').SosOrganisation} sosAggregAssos
 */
function mergeSosAssosWithAggregSlots(sosAssosList, sosAggregAssos) {
  if (sosAggregAssos.locations.length === 0) return;

  const currentSosAssos = findSosAssosBySiret(sosAssosList, sosAggregAssos.identifier);

  if (!currentSosAssos) return;

  sosAggregAssos.locations.forEach((location) => {
    const foundPfg = aggMatchingCrits.applyAggregMatchingCriterias({
      aggregLocation: location,
      listToMatch: currentSosAssos.pfgList,
      matchingCriterias: aggMatchingCrits.sosDoctorsCrits,
    });

    if (!foundPfg) return;

    const {
      phones,
      schedule,
      line,
      zipCode,
      city,
      name,
    } = location;

    const allSlots = schedule.days?.flatMap((day) => day.slots ?? []) || [];
    const address = `${line}, ${zipCode} ${city}`;
    const aggregTel = phones?.[0] ? phoneHelper.formatPhoneNumber(phones[0]) : '';

    foundPfg.title = name;
    foundPfg.address = address;
    foundPfg.telephone = aggregTel;
    foundPfg.editorPhone = {
      hasNumber: aggregTel !== null,
      phoneNumber: aggregTel,
      show: aggregTel !== null,
    };
    foundPfg.isEditorCalendar = true;
    foundPfg.showEditorDescription = allSlots.length > 0;

    if ('calendars' in foundPfg) {
      foundPfg.calendars.push({ allSlots });
    } else {
      foundPfg.calendars = [{ allSlots }];
    }
  });
}

/**
 * init the sos doctors associations list
 * and their slots (aggregator or sas api)
 */
async function initSosDoctorsAssosList() {
  isStillLoading.value = true;

  popinSnpSettingsData.value = await CalendarService.getPopinCreateDispoConfig();
  const res = await DashboardService.fetchSosAssosList(userId.value);
  const assosList = res?.list ?? [];

  const interfacedAssosList = assosList.filter((assos) => assos.isInterfaced) ?? [];

  if (interfacedAssosList.length > 0) {
    const aggregSosAssosList = await fetchAggregSosAssosciations(interfacedAssosList);
    aggregSosAssosList.forEach((sosAggregAssos) => mergeSosAssosWithAggregSlots(assosList, sosAggregAssos));
  }

  useSOSDoctorsDashboardStore.setSosAssosList(assosList);
  isStillLoading.value = false;
}

watchEffect(initSosDoctorsAssosList);
</script>
