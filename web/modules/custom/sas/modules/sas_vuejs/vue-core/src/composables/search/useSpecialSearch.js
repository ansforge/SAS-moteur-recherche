import { useScroll } from '@/composables/useScroll.composable';
import { useSearchFactory } from '@/composables/search/useSearchFactory';

import {
  useActions,
} from '@/stores';

/**
 * This composable is used to enable the structure cluster search.
 * It actively watch for the corresponding event and do the following on trigger:
 * - Unshift the structure search to the array of searches
 * - Add the structure card to the appropriate collection
 * - Start the baking of effectors affiliated to the structure
 */
export const useSpecialSearch = ({
  csm, searches, withSlot, clusterCoordinates, nodeType,
}, {
  leaveMapCluster,
}) => {
  const actionStore = useActions();
  const { buildCustomSearch } = useSearchFactory();

  const { scrollToTop } = useScroll();

  actionStore.registerCallback(async ({ type, payload }) => {
    if (type === `${nodeType.id}:enter-cluster`) {
      await leaveMapCluster(clusterCoordinates.value);

      const idNat = payload?.finess?.toString();
      if (!idNat) {
        console.error(`Can't enter ${nodeType.id.toUpperCase()} cluster without a valid ${nodeType.id_type}`);
        return;
      }

      scrollToTop();

      searches.unshift(buildCustomSearch({
        filtered: payload.forceLevel2 ? false : withSlot.value,
        searchId: nodeType.id,
        idNat,
      }));

      await csm.value.openTheBakery({
        withSlot: false,
        idNat,
      });
    }
  });
};
