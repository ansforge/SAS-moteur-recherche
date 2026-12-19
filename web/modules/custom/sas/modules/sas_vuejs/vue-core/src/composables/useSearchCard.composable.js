import { computed } from 'vue';
import _isEmpty from 'lodash.isempty';
import OrientationConst from '@/const/orientation.const';

import {
  useUserData,
} from '@/stores';

export default () => {
  const userDataStore = useUserData();

  const currentUser = computed(() => (userDataStore.currentUser));

  /**
   * SAS information should only be displayed if all the following criteria are met:
   *   - the person using the platform is a regulator
   *   - the health offer associated with this card does participate to the sas
   * @returns {boolean}
   */
  function showSasParticipation(cardData) {
    const {
      type,
      bs_sas_participation: sasParticipation,
      its_sas_structure_practitioner_count: cptsPractitionerCount,
    } = cardData;

    const validCPTSCase = (
      type === 'cpts'
      && cptsPractitionerCount > 0
    );

    return (currentUser.value.isRegulator && (sasParticipation || validCPTSCase));
  }

  const showSuperNumeraryBtn = (cardData) => (
    currentUser.value.isRegulator
    && cardData.bs_sas_overbooking
  );

  const showCPTSInfos = (cardData) => (
    showSasParticipation(cardData)
    && !_isEmpty(cardData.cptsInfos)
  );

  const showParentBloc = (cardData) => (
    cardData.its_sas_participation_via === 2
    || cardData.its_sas_participation_via === 3
  );

  function showAdditionalInfo(cardData) {
    return cardData.ss_sas_additional_info?.trim().length
      && currentUser.value.isRegulator;
  }

  /**
   * We consider that as long as a card has a marketplaceUrl, we should show the button
   * @param {import('@/types').Card} data
   */
  const showMarketplaceButton = (data) => (data.bs_sas_is_pdm_interfaced && !!data.marketplaceUrl);

  const cardTypeOrientation = OrientationConst.SURNUMERAIRE;

  return {
    showSasParticipation,
    showAdditionalInfo,
    showSuperNumeraryBtn,
    showCPTSInfos,
    showParentBloc,
    showMarketplaceButton,
    cardTypeOrientation,
    currentUser,
  };
};
