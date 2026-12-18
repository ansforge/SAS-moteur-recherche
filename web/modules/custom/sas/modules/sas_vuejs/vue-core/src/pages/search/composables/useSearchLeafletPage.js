import { nextTick } from 'vue';
import { useScroll } from '@/composables';

/**
 * This composable function is expected to be used in conjunction with a SearchPage component
 * @param {object} states
 * @param {import("vue").ComputedRef} _.csm - The current search manager
 * @param {import("vue").ComputedRef} _.map - The leaflet map
 * @param {object} methods
 */
export const useSearchLeafletPage = (
  { csm, map },
  { enterMapCluster },
) => {
  const { scrollToElement } = useScroll();

  /**
   * Removes the 'active' and `highlighted` classes from all cards EXCEPT the `activated` one
   */
  const resetCardsHighlight = () => {
    document.querySelectorAll("[class*='search-card-item']").forEach((el) => {
      el.classList.remove('highlighted');
      if (!el.dataset.activated) {
        el.classList.remove('active');
      }
    });
  };

  /**
   * This function serve multiple purposes:
   * - To handle the classic `activation` of a marker
   * - To handle the cluster scenario
   * @param {object} _
   * @param {string?} _.id - The id of the marker
   * @param {string?} _.coordinates - A string of the form `latitude,longitude`
   */
  const onMarkerClick = async ({ id, coordinates }) => {
    resetCardsHighlight();

    if (coordinates) { // We've clicked on a cluster marker
      return enterMapCluster(coordinates);
    }

    const cardLotIndex = csm.value.getPageWhereCardOfNidIs(id);
    if (cardLotIndex === -1) {
      return;
    }

    csm.value.pageActions.goToLotOfNumber(cardLotIndex);

    await nextTick();

    const card = document.getElementById(`search-card-${id}`);
    if (!card) return;

    card.classList.toggle('active');
    scrollToElement(card);
  };

  /**
   * @param {number} id
   */
  const onCardHover = (id, highlight) => {
    map.value.setMarkerHighlight(id, highlight);
  };

  return {
    onMarkerClick,
    onCardHover,
  };
};
