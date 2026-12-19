import { ref, onMounted } from 'vue';
import {
  eaCleanString,
  eaPrepare2PushEvent,
  eaPush,
  routeHelper,
  cookie,
} from '@/helpers';
import { useTracking, useLrmData } from '@/stores';

export const useEulerian = () => {
  const trackingStore = useTracking();
  const lrmStore = useLrmData();

  const drupalDataLayer = ref({});

  /**
   * minimum required for eulerian data layer
   */
  const eaDataLayer = {
    domain: '',
    actionname: '',
    actionlabel: '',
  };

  /**
   * eulerian cookie is active or inexistant, unless you deactivate it
   * specifically through the cgu page, so we have to handle all cases
   * eulerian_cnil_cookie=false|true|null
   * @returns {boolean}
   */
  function getEulerianCookieValue() {
    const eulerianCookie = cookie.getCookie('eulerian_cnil_cookie');
    return (JSON.parse(eulerianCookie) !== false);
  }

  /**
   * Formats the eaDataLayer into eulerian datalayer
   * @param {string[]} drupalMergeElements
   * @returns {Array} array formatted for eulerian
   */
  function initEulerianDataArray(drupalMergeElements = []) {
    eaDataLayer.actionname = eaCleanString()(trackingStore.get('actionname'));
    eaDataLayer.actionlabel = eaCleanString()(trackingStore.get('actionlabel'));

    for (const label of drupalMergeElements) {
      if (drupalDataLayer.value?.datalayer[label]) {
        eaDataLayer[label] = drupalDataLayer.value?.datalayer[label];
      }
    }

    return eaPrepare2PushEvent()(eaDataLayer) ?? [];
  }

  /**
   * Sends the tracking data to Eulerian.
   * @param {boolean} isAction
   * @param {string[]} wantedKeys - The data to be sent to Eulerian.
   */
  function sendDataToEulerian(isAction, actionKeys = [], drupalMergeElements = []) {
    const formattedEulerian = initEulerianDataArray(drupalMergeElements);
    const eulerianCnilCookie = getEulerianCookieValue();

    for (const key of actionKeys) {
      formattedEulerian.push('actionpname', eaCleanString()(key));
      formattedEulerian.push('actionpvalue', eaCleanString()(trackingStore.get(key)));
    }

    if (eulerianCnilCookie) {
      if (isAction) {
        eaPush()('action', formattedEulerian);
      } else {
        eaPush()(formattedEulerian);
      }
    }
  }

  onMounted(() => {
    drupalDataLayer.value = window.drupalSettings?.eulerian ?? {};
    eaDataLayer.domain = eaCleanString()(drupalDataLayer.value?.domain);

    const searchLocation = window.drupalSettings?.sas_vuejs?.parameters?.location_input || null;
    const searchSpeciality = lrmStore.isLrmSearch
      ? lrmStore.speciality
      : routeHelper.getUrlParam('text');

    trackingStore.add('search_terms', searchSpeciality);
    trackingStore.add('search_location', searchLocation);
  });

  return {
    getEulerianCookieValue,
    addTrackingData: trackingStore.add,
    sendDataToEulerian,
  };
};
