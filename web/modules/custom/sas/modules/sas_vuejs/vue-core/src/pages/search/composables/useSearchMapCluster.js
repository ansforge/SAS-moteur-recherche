import { nextTick, ref, watchEffect } from 'vue';
import { useScroll } from '@/composables';
import { SEARCH_MODE } from '@/const';

/**
 * Handles cluster behavior on the search page
 * @param {object} _
 * @param {import("vue").ComputedRef} _.csm - The current search manager
 * @param {import("vue").Ref<string>} _.mode - The current search mode
 */
export const useSearchMapCluster = ({ csm, mode }) => {

  const { scrollToElement } = useScroll();

  const clusterLabel = ref('');
  const clusterCoordinates = ref('');
  watchEffect(() => {
    if (mode.value === SEARCH_MODE.CLUSTER) {
      clusterLabel.value = csm.value.currentDeckCards.value?.[0]?.ss_field_address ?? '';
      clusterCoordinates.value = csm.value.currentDeckCards.value?.[0]?.locs_field_geolocalisation_latlon ?? '';
    } else {
      clusterLabel.value = csm.value.currentDeckCards.value?.[0]?.tm_X3b_und_title?.[0] ?? '';
    }
  });

  let pageBeforeEnteringCluster = 0;

  const enterMapCluster = async (coordinates) => {
    if (csm.value.currentAppliedFilters.value.geolocation?.includes(coordinates)) {
      return leaveMapCluster(coordinates);
    }

    pageBeforeEnteringCluster = csm.value.currentLotNumber.value;
    if (!csm.value.currentAppliedFilters.value.geolocation) {
      csm.value.currentAppliedFilters.value.geolocation = [];
    }
    csm.value.currentAppliedFilters.value.geolocation.push(coordinates);
    mode.value = SEARCH_MODE.CLUSTER;

    await nextTick();

    scrollToElement(document.querySelector('#reset-cluster'));
  };

  /**
   * @param {string} coordinates - A string of the form `latitude,longitude`
   */
  const leaveMapCluster = async (coordinates) => {
    mode.value = SEARCH_MODE.DEFAULT;

    if (!coordinates) return;

    csm.value.currentAppliedFilters.value.geolocation.splice(csm.value.currentAppliedFilters.value.geolocation.indexOf(coordinates), 1);
    clusterCoordinates.value = '';
    await nextTick();
    csm.value.pageActions.goToLotOfNumber(pageBeforeEnteringCluster);
  };

  return {
    clusterLabel,
    clusterCoordinates,

    enterMapCluster,
    leaveMapCluster,
  };
};
