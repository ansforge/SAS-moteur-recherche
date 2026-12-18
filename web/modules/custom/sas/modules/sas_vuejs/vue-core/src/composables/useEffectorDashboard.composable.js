import { computed } from 'vue';
import { useEffectorDashBoard } from '@/stores';

export default () => {
    /**
     * check value and show error text
     * @param { Number } val
     * @param { Number } inputVal
     * @returns { Object }
     */
    const autocompleteValueCheck = (val, inputVal) => {
      let errorTextSasVia = '';

      if (val === 2) {
        errorTextSasVia = 'Veuillez sélectionner une CPTS dans les suggestions qui vous sont proposées.';
      } else if (val === 3) {
        errorTextSasVia = 'Veuillez sélectionner une MSP dans les suggestions qui vous sont proposées.';
      } else if (val === 4) {
        errorTextSasVia = 'Veuillez sélectionner une association SOS Médecins ou une association de visites à domicile dans les suggestions qui vous sont proposées.';
      }

      // this is for CPTS & MSP cases Cf https://kleegroup.atlassian.net/browse/SAS-10659
      const regExForAlphanum = /\([a-zA-Z0-9]{9}\)/;
      // this is for SOS doctors
      const regExForNum = /\(\d{14}\)/;

      const checkValue = (val === 2 || val === 3) ? regExForAlphanum.test(inputVal) : regExForNum.test(inputVal);

      return {
        check: checkValue,
        error: !checkValue ? errorTextSasVia : '',
     };
    };

    const effectorDashBoardStore = useEffectorDashBoard();

    async function getSlotsIds(addresses) {
      let scheduleIds = [];

      if (!effectorDashBoardStore.isSosMedecinsChecked && !effectorDashBoardStore.isEditorsChecked) {
        scheduleIds = addresses.map((address) => address.schedule_id);
      }

      await effectorDashBoardStore.setSlots(scheduleIds);
    }

    const isEditorsChecked = computed(() => effectorDashBoardStore.isEditorsChecked);

    function getCorrectPhoneNumber(address) {
      const hasNumber = (!!address.phone_number?.[0]);
      const numTel = address.phone_number?.[0];
      const msgPhone = `N° de téléphone non renseigné${!isEditorsChecked.value ? ', merci de le mettre à jour auprès de votre Ordre' : ''}`;

      return {
        showPhone: (!isEditorsChecked.value || address.calendars?.length < 2),
        phone: (hasNumber && numTel) ? numTel : msgPhone,
        phoneClass: !hasNumber ? 'txt-red' : '',
      };
    }

    return {
      autocompleteValueCheck,
      getSlotsIds,
      getCorrectPhoneNumber,
    };
};
