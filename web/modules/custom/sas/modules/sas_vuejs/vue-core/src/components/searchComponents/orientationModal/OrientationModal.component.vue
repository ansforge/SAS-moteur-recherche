<template>
  <ModalWrapper
    v-if="openModal"
    :title="modalTitle"
    modalClass="modal-modif-dispo"
    @on-close-modal="$emit('close')"
  >
    <Spinner v-if="isLoading">
      Traitement de la requête
    </Spinner>

    <component
      :is="componentName"
      v-else
      v-bind="componentProps"
      @registration-updated="registrationUpdated"
      @confirmation-save="confirmationSave"
      @confirmation-update="confirmationUpdate"
      @notification-confirmed="notificationConfirmed"
      @close="$emit('close')"
    />
  </ModalWrapper>
</template>

<script>
import { ref, computed, inject } from 'vue';

import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import Spinner from '@/components/sharedComponents/loader/Spinner.component.vue';
import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';
import RegistrationTab from '@/components/searchComponents/orientationModal/orientationTab/RegistrationTab.component.vue';
import ConfirmationTab from '@/components/searchComponents/orientationModal/orientationTab/ConfirmationTab.component.vue';
import NotificationTab from '@/components/searchComponents/orientationModal/orientationTab/NotificationTab.component.vue';

import { useUserData, useCardCollection } from '@/stores';
import { useOrientation, useSearchHelper } from '@/composables';

import { SLOT_TYPES } from '@/const';

import { epurate } from '@/helpers';

dayjs.extend(timezone);

const title = {
  surnumeraire: 'ADRESSER UN PATIENT HORS CRÉNEAUX',
  creneaux: 'ADRESSER UN PATIENT',
  plage: 'ADRESSER UN PATIENT',
};

export default {
  name: 'OrientationModal',
  components: {
    Spinner,
    ModalWrapper,
    RegistrationTab,
    ConfirmationTab,
    NotificationTab,
  },
  props: {
    cardData: {
      type: Object,
      default: () => ({}),
    },
    calendarSlotData: {
      type: Object,
      default: () => ({}),
    },
    type: {
      type: String,
      default: '',
    },
    open: {
      type: Boolean,
      default: true,
    },
  },
  emits: ['close'],
  setup(props, { emit }) {
    /**
     * @type {string}
     */
    const collectionId = inject('collectionId', null);

    const collectionStore = useCardCollection();

    /**
     * We put the shallowReactivity to false right now because we need to watch the `slotData.orientation_count`
     * I would have prefer to make properties reactive because of that but it's simpler this way
     */
    const collection = collectionStore.getCollection(collectionId, { shallowReactivity: false });

    const userDataStore = useUserData();

    const { getDetailsPageUrl } = useSearchHelper();
    const {
      formatDateTime,
      setOrientationRegistration,
    } = useOrientation();

    const isLoading = ref(false);
    const openModal = ref(props.open);
    const componentName = ref(RegistrationTab.name);
    const payload = ref({});
    const modalTitle = computed(() => title[props.type]);
    const response = ref({});
    const componentProps = ref(createProps());

    const registrationUpdated = ({ surnumeraireDate = null, rdvTime = null }) => {
      componentName.value = ConfirmationTab.name;
      componentProps.value = createProps(surnumeraireDate || props.calendarSlotData.real_date);

      if (rdvTime) {
        componentProps.value.rdvTime = rdvTime;
      }
    };

    /**
     * SAS-1944 :
     *  - OSNP && classic => 1
     *  - OSNP && surnuméraire => 2
     *  - IOA => 3
     *
     * @param {Object} user
     * @param {SLOT_TYPES[keyof typeof SLOT_TYPES]} slotType
     */
    const computeOrientationType = (user, slotType) => {
      if (user.isRegulateurOSNP) {
        if (
          slotType === SLOT_TYPES.CRENEAUX
          || slotType === SLOT_TYPES.PLAGE
        ) {
          return 1;
        } else {
          return 2;
        }
      } else if (user.isRegulateurIOA) {
        return 3;
      }

      return 0;
    };

    function getOrientationPayload() {
      const user = userDataStore.currentUser;
      const { type, cardData } = props;
      const slotData = props.calendarSlotData;
      const slotDate = componentProps.value.date;

      payload.value = {
        regulator: {
          email: user.email || '',
          lastname: user.lastname || '',
          firstname: user.firstname || '',
          // SAS-1857 : Id territory id from SF instead of drupal
          territory: (user.territoryApiId || []).map((id) => ({ id: parseInt(id, 10) })),
          county: user.county || '',
          county_number: user.countyNumber || '',
        },
        orientation_date: formatDateTime(),
        orientation_timezone: dayjs.tz.guess(),
        orientation_type: computeOrientationType(user, type),
        orientation_status: 0,
        slot_date: formatDateTime(slotDate, componentProps.value.rdvTime),
        slot: type === SLOT_TYPES.SURNUMERAIRE ? null : { id: slotData.id },
        slot_modality: slotData.modalities || [],
        orientation_time: componentProps.value.rdvTime,
      };

      if (slotData.timezone) {
        payload.value['slot_timezone'] = slotData.timezone;
      }

      payload.value.recipient = epurate({
        address: cardData.ss_field_address,
        county: cardData.tm_X3b_und_field_department?.[0],
        county_number: cardData.ss_field_department_code,
        effector_rpps: cardData.ss_field_identifiant_rpps,
        effector_adeli: cardData.ss_field_personne_adeli_num,
        effector_is_sas: cardData.isSasApi,
        effector_speciality: cardData.tm_X3b_und_field_specialite_name?.[0],
        effector_territory: cardData.sasTerritories.map((id) => ({ id })),
        name: cardData.tm_X3b_und_title[0],
        structure_finess: cardData.ss_field_identifiant_finess ?? cardData.ss_field_identifiant_str_finess ?? cardData.ss_sas_cpts_finess,
        structure_siret: cardData.ss_field_identif_siret,
        structure_type: cardData.tm_X3b_und_establishment_type_names?.[0],
        type: (type === SLOT_TYPES.SURNUMERAIRE && cardData.ss_sas_cpts_finess) ? 2 : 1,
      });
    }

    async function confirmationSave(date) {
      isLoading.value = true;

      getOrientationPayload();
      response.value = await setOrientationRegistration(payload.value);

      const { rdvTime } = componentProps.value;
      componentName.value = NotificationTab.name;
      componentProps.value = createProps(date, false, response.value.notification);
      componentProps.value.rdvTime = rdvTime ?? {};

      isLoading.value = false;
    }

    const confirmationUpdate = (date) => {
      componentName.value = RegistrationTab.name;
      componentProps.value = createProps(date, true);
    };

    const notificationConfirmed = () => {
      if (componentProps.value.type !== SLOT_TYPES.SURNUMERAIRE) {
        refreshSingleSlotWithinCollection({
          cardId: props.cardData.its_nid.toString(),
          updatedSlot: response.value?.currentData?.slot,
        });
      }

      emit('close');
    };

    /**
     * Locally refresh a single slot assigned to a card within a collection
     *
     * @param {{ cardId: string, updatedSlot: import('@/types').Slot }}
     */
    function refreshSingleSlotWithinCollection({ cardId, updatedSlot }) {
      /** @type {import('@/types').Card} */
      const cardWithSlotToUpdate = collection.value?.get(cardId);

      if (!cardWithSlotToUpdate || !updatedSlot) {
        return;
      }

      for (const day in cardWithSlotToUpdate.slotList) {
        if (!Object.hasOwn(cardWithSlotToUpdate.slotList, day)) continue;
        const targetedSlotIndex = cardWithSlotToUpdate.slotList[day].findIndex((slot) => slot.id === updatedSlot.id);
        if (targetedSlotIndex === -1) {
          continue;
        }

        const targetedSlot = cardWithSlotToUpdate.slotList[day][targetedSlotIndex];
        const isSingleSlot = targetedSlot.max_patients === -1;
        const slotIsFullNow = targetedSlot.max_patients !== -1 && targetedSlot.max_patients <= updatedSlot.orientation_count;

        if (isSingleSlot || slotIsFullNow) {
            cardWithSlotToUpdate.slotList[day].splice(targetedSlotIndex, 1);
        } else {
          cardWithSlotToUpdate.slotList[day][targetedSlotIndex].orientation_count = updatedSlot.orientation_count;
        }
        return;
      }
    }

    function fetchRecipientType(typeName) {
      if (
        typeName
        && props.cardData
        && props.cardData[typeName]
        && props.cardData[typeName][0]
      ) {
        return props.cardData[typeName][0];
      }
      return '';
    }

    function createProps(date = dayjs(), update = false, notificationContent = {}) {
      const summary = computed(() => {
        const infos = [{
          label: fetchRecipientType('tm_X3b_und_field_profession_name') || fetchRecipientType('tm_X3b_und_establishment_type_names'),
          phone: props.cardData.finalPhoneNumber || '',
        }];

        if (props.cardData.isCPTS) {
          infos.push(props.cardData.cptsInfos);
        }

        return {
          name: props.cardData?.tm_X3b_und_title ? props.cardData?.tm_X3b_und_title[0] : null,
          href: getDetailsPageUrl(props.cardData),
          infos,
        };
      });

      return {
        summary,
        type: props.type,
        calendarSlotData: props.calendarSlotData,
        date,
        update,
        notification: notificationContent,
        additionalInfo: props.cardData.ss_sas_additional_info ?? '',
      };
    }

    return {
      openModal,
      componentName,
      componentProps,
      registrationUpdated,
      confirmationSave,
      confirmationUpdate,
      notificationConfirmed,
      modalTitle,
      isLoading,
      payload,
      formatDateTime,
      setOrientationRegistration,
      response,
      getDetailsPageUrl,
    };
  },
};
</script>
