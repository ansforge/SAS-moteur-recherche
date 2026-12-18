import { defineStore } from 'pinia';
import { ref } from 'vue';

import { routeHelper } from '@/helpers';
import { LrmService } from '@/services';

/**
 * This store is responsible of everything related to the LRM.
 * Check here for the full documentation: https://kleegroup.atlassian.net/wiki/spaces/SAS/pages/203494922/LRM+-+Logiciels+de+r+gulation+m+dicale
 */
export const useLrmData = defineStore('lrm', () => {
  const isLrmSearch = ref(!!routeHelper.getUrlParam('origin'));
  const isLrmSearchWithPreferredDoctor = ref(isLrmSearch.value && !!routeHelper.getUrlParam('practitioner'));

  const preferredDoctorCards = ref([]);

  // #region Analytics
  const practitionerTrackingContent = {
    notTransmitted: 0,
    fullText: 0,
    normed: 0,
  };
  const specialtyTrackingContent = {
    notTransmitted: 0,
    fullText: 0,
    normed: 0,
  };
  // #endregion

  /**
   * @param {import('@/types').Card[]} prefDoctorCards
   */
  function setPreferredDoctorCards(prefDoctorCards) {
    preferredDoctorCards.value = prefDoctorCards.map((x) => ({
      ...x,
      isPrefDoctor: true,
    }));
  }

  const error = ref({});

  function setError(err) {
    error.value = err;
  }

  const speciality = ref('');

  async function setSpeciality() {
    if (!isLrmSearch.value) return;

    const defaultValue = 'Consultation de médecine générale';
    const specialityParam = routeHelper.getUrlParam('specialty');
    if (!specialityParam) {
      speciality.value = defaultValue;
      specialtyTrackingContent.notTransmitted = 1;
      return;
    }

    const regex = /^urn:oid:(\d+(.\d+)+)[|][A-Za-z0-9]+$/;
    if (regex.test(specialityParam)) {
      const specialityCodeSm = specialityParam.replace('urn:oid:', '');
      speciality.value = (await LrmService.fetchSpecialtyName(specialityCodeSm)).label || defaultValue;
      specialtyTrackingContent.normed = 1;
    } else {
      speciality.value = specialityParam;
      specialtyTrackingContent.fullText = 1;
    }
  }

  /**
   * @param {string} urn - The suffix right after the urn string of form `urn:oid:1.2.250.1.71.4.2.1|`.
   * This specific oid is associated with the GIP-CPS (Groupement d’Intérêt Public - Carte de Professionnel de Santé)
   * More info: http://oid-info.com/get/1.2.250.1.71
   */
  function _parseRppsFromGipCpsUrn(urn) {
    const [, rpps] = urn.split('|');

    practitionerTrackingContent.normed = 1;

    const hasValidGP = (rpps && rpps[0] === '8' && rpps.substring(1).length === 11);
    if (!hasValidGP) {
      throw new Error({ error_code_sas: 'sas_pf_001' });
    }

    return rpps.substring(1);
  }

  /**
   * Can be either a name or a RPPS
   */
  const prefDoctorId = ref('');

  function setPrefDoctorId() {
    if (!isLrmSearch.value) return;

    try {
      const practitionerParam = routeHelper.getUrlParam('practitioner');
      if (!practitionerParam) {
        practitionerTrackingContent.notTransmitted = 1;
        throw new Error({ error_code_sas: 'sas_pf_002' });
      }

      // SAS-4419
      if (practitionerParam.startsWith('urn:oid:1.2.250.1.71.4.2.1')) {
        prefDoctorId.value = _parseRppsFromGipCpsUrn(practitionerParam);
        return;
      }

      // The urn appears to be normed but not in the right format
      if (practitionerParam.includes(':')) {
        throw new Error({ error_code_sas: 'sas_pf_001' });
      }

      practitionerTrackingContent.fullText = 1;
      prefDoctorId.value = practitionerParam;
    } catch (e) {
      setError(e);
    }
  }

  return {
    isLrmSearch,
    isLrmSearchWithPreferredDoctor,

    prefDoctorId,
    setPrefDoctorId,

    preferredDoctorCards,
    setPreferredDoctorCards,
    practitionerTrackingContent,

    error,
    setError,

    speciality,
    setSpeciality,
    specialtyTrackingContent,
  };
});
