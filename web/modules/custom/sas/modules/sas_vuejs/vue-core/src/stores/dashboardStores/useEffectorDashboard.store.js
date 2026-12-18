import dayjs from 'dayjs';
import 'dayjs/locale/fr';

import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { DashboardService, CalendarService } from '@/services';
import { phoneHelper, aggMatchingCrits, nationalIdFormatter } from '@/helpers';

import { useBaseDashboard } from './useBaseDashboard.store';

import useSchedule from '@/composables/useSchedule.composable';

export const useEffectorDashBoard = defineStore('useEffectorDashBoard', () => {
  const useBaseDashboardStore = useBaseDashboard();

  // user & addresses feature
  const connectedUser = computed(() => useBaseDashboardStore.connectedUser);
  const currentUserIsLoading = computed(() => useBaseDashboardStore.currentUserIsLoading);

  const userAddresses = ref([]);
  const isSosMedecinsChecked = ref(false);
  const isEditorsChecked = ref(false);

  const showSlotEditBtn = computed(() => (!isEditorsChecked.value && !isSosMedecinsChecked.value));
  const showCalendarBloc = computed(() => (!isSosMedecinsChecked.value && !currentUserIsLoading.value));
  const showSlotLegend = computed(() => !isEditorsChecked.value);
  const showUnavailabilities = computed(() => showSlotEditBtn.value);
  const showComplementaryInfo = computed(() => !isSosMedecinsChecked.value);
  const showSosDoctorsTxt = computed(() => isSosMedecinsChecked.value);
  const showNoSnpCalendarMsg = computed(() => showSlotEditBtn.value && !currentUserIsLoading.value);

  const sosDoctorsText = 'En tant que participant au SAS via une association SOS Médecins ou une association de visites à domicile, vos créneaux de disponibilités sont édités par le gestionnaire de structure de l\'association déclarée dans votre formulaire';
  const noSnpCalendarMsg = 'Éditer pour déclarer des disponibilités';
  const msgPhone = computed(() => `N° de téléphone non renseigné${!isEditorsChecked.value ? ', merci de le mettre à jour auprès de votre Ordre' : ''}`);

  async function getCurrentUserAddresses(rppsAdeli) {
    try {
      const res = await DashboardService.fetchUserAddresses(rppsAdeli);
      userAddresses.value = res.map((addr, idx) => {
        const hasNumber = !!addr.phone_number?.[0];
        const locationTitle = {
          title: `Adresse ${idx + 1} : `,
          subTitle: addr.address,
          showTitle: !!addr.address,
          titleClass: '',
        };
        const editorPhone = {
          show: isEditorsChecked.value,
          hasNumber,
          phoneNumber: hasNumber ? addr.phone_number?.[0] : msgPhone,
        };

        return {
          ...addr,
          locationTitle,
          editorPhone,
          showSlotEditBtn,
          showCalendarBloc,
          showSlotLegend,
          sosDoctorsText,
          noSnpCalendarMsg,
          showUnavailabilities,
          showComplementaryInfo,
          showSosDoctorsTxt,
          showNoSnpCalendarMsg,
          calendars: [],
        };
      });
    } catch (err) {
      console.error('store fetchUserAddresses failed');
    }
  }

  const userName = computed(() => useBaseDashboardStore.userName);

  /**
   * Create a basic location object to be used for aggregation
   * @returns {Object}
   */
  const createAggLocation = () => {
    const { title, id_nat, last_update } = userAddresses.value?.[0] || {};

    return {
      action: 'create',
      sheet_nid: null,
      title,
      id_nat,
      timeslot_nid: null,
      schedule_id: null,
      last_update,
      calendar_url: null,
      isNewAddress: true,
      isEditorCalendar: true,
      showSlotEditBtn,
      showCalendarBloc,
      showSlotLegend,
      sosDoctorsText,
      noSnpCalendarMsg,
      showUnavailabilities,
      showComplementaryInfo,
      showSosDoctorsTxt,
      showNoSnpCalendarMsg,
    };
  };

  /**
   * finds correspondances for all aggreg results
   * with the given criteria and updates location details
   * if not creates a new location
   * @param {Object} calendar
   */
  function addCalendarToAddress(calendar) {
    const currentAddress = aggMatchingCrits.applyAggregMatchingCriterias({
      aggregLocation: calendar,
      listToMatch: userAddresses.value,
      matchingCriterias: aggMatchingCrits.healthProfessionalsCrits,
    });

    const {
      line,
      zipCode,
      city,
      schedule,
      phones,
      rppsRang,
      finess,
      siret,
      latitude,
      longitude,
    } = calendar;

    const { finessFormatter } = nationalIdFormatter;

    const allSlots = [];
    schedule.days?.flatMap(({ slots }) => {
      if (!slots?.length) return [];

      const finessToMatch = currentAddress?.cptsFiness || null;

      for (const slot of slots) {
        /* cf. https://kleegroup.atlassian.net/browse/SAS-10026 */
        const isValidCptsSlot = (
          slot.organizations?.find((org) => finessFormatter.addPrefix(org.identifier) === finessFormatter.addPrefix(finessToMatch))
          && slot.types?.includes('CPTS')
        );

        if (slot.types?.length === 1 && slot.types?.[0] === 'CPTS' && !isValidCptsSlot) {
          continue;
        }

        allSlots.push({ ...slot, isCptsSlot: isValidCptsSlot });
      }
    }) || [];

    const address = `${line}, ${zipCode} ${city}`;
    const aggregTel = phones?.[0] ? phoneHelper.formatPhoneNumber(phones[0]) : null;

    if (currentAddress) {
      currentAddress.address = address;
      currentAddress.calendars.push({ allSlots });
      currentAddress.isEditorCalendar = true;
      currentAddress.action = 'update';

      if (aggregTel) {
        currentAddress.phone_number = currentAddress.calendars.length > 1
          ? [...currentAddress.phone_number, aggregTel]
          : [aggregTel];
      }
    } else {
      const newAddr = createAggLocation();
      // update with aggr values
      newAddr.rpps_rang = rppsRang;
      newAddr.finess = finess;
      newAddr.siret = siret;
      newAddr.address = address;
      newAddr.latitude = latitude;
      newAddr.longitude = longitude;
      newAddr.street = line;
      newAddr.city = city;
      newAddr.postcode = zipCode;
      newAddr.phone_number = aggregTel ? [aggregTel] : [];
      newAddr.calendars = [{ allSlots }];
      newAddr.isNewAddress = true;
      newAddr.isEditorCalendar = true;
      newAddr.showSlotEditBtn = showSlotEditBtn.value;
      newAddr.showCalendarBloc = showCalendarBloc.value;
      newAddr.showSlotLegend = showSlotLegend.value;
      newAddr.sosDoctorsText = sosDoctorsText;
      newAddr.noSnpCalendarMsg = noSnpCalendarMsg;
      newAddr.editorPhone = {
        hasNumber: !!aggregTel,
        phoneNumber: aggregTel || msgPhone,
        show: isEditorsChecked.value,
      };

      userAddresses.value.push(newAddr);
    }
  }

  const userRppsAdeli = computed(() => useBaseDashboardStore.userRppsAdeli);

  // schedules & slots feature
  const allSlots = ref([]);
  const scheduleIsLoading = ref(false);

  const { getPayloadDate } = useSchedule();
  const systemTz = dayjs.tz.guess();
  const start = ref(getPayloadDate(dayjs(), systemTz, true));
  const end = ref(getPayloadDate(dayjs(start.value).add(2, 'day').format('YYYY-MM-DD'), systemTz));

  async function setSlots(scheduleIds) {
    if (scheduleIds.length) {
      scheduleIsLoading.value = true;
      const paramsConfig = {
        scheduleIds,
        startDate: start.value,
        endDate: end.value,
        orientationStrategy: 3,
        showExpired: 0,
      };
      try {
        allSlots.value = await CalendarService.getAllSlotsByScheduleIds(
          paramsConfig,
        );

        userAddresses.value.forEach((addr) => {
          const currentSlots = !addr.isEditorCalendar
            ? allSlots.value[addr.schedule_id]
            : [];
          addr.calendars.splice(0, 1, { allSlots: currentSlots });
        });
      } catch (e) {
        console.error(e);
      } finally {
        scheduleIsLoading.value = false;
      }
    } else {
      allSlots.value = [];
    }
  }

  const getSlots = computed(() => allSlots.value);

  function getSlotsByAddress(scheduleId) {
    return allSlots.value[scheduleId] ?? [];
  }

  function setSosMedecinsCheckedStatus(status) {
    isSosMedecinsChecked.value = status;
  }

  function setEditorCheckedStatus(status) {
    isEditorsChecked.value = (status || status === undefined);
  }

  return {
    connectedUser,
    userName,
    userRppsAdeli,
    currentUserIsLoading,

    getCurrentUserAddresses,
    userAddresses,
    allSlots,
    scheduleIsLoading,
    getSlots,
    setSlots,
    getSlotsByAddress,
    isSosMedecinsChecked,
    isEditorsChecked,
    setSosMedecinsCheckedStatus,
    setEditorCheckedStatus,
    addCalendarToAddress,
  };
});
