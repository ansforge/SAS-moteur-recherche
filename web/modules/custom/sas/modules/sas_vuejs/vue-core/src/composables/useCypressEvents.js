import { watchEffect } from 'vue';

import { SEARCH_STATUS } from '@/const';
import { dispatchCustomEvent } from '@/helpers';

/**
 * Needed by the Cypress E2E tests suite
 */
export const useCypressEvents = ({ searches }) => {
  watchEffect(() => {
    searches[0]["cy-events"] ??= {
      gotFirstElement: false,
      previousStatus: SEARCH_STATUS.NOT_STARTED,
      lastPage: 1,
    };

    if (searches[0].manager.cards.value.length > 0 && !searches[0]["cy-events"].gotFirstElement) {
      searches[0]["cy-events"].gotFirstElement = true;
      dispatchCustomEvent('hasFirstElement', { currentSearch: searches[0].filtered ? 'level1' : 'level2' });
    }

    if (searches[0].manager.currentStatus.value === SEARCH_STATUS.FINISHED
      && searches[0]["cy-events"].previousStatus !== SEARCH_STATUS.FINISHED) {
      const numberOfCards = searches[0].manager.cards.value.length;
      if (numberOfCards === 0) {
        const cause = searches[0]["cy-events"].previousStatus === SEARCH_STATUS.NOT_STARTED ? 'geolocation' : 'no-healthcare';

        dispatchCustomEvent('hasNoResult', {
          currentSearch: searches[0].filtered ? 'level1' : 'level2',
          cause,
        });
      } else {
        dispatchCustomEvent('hasAllResults', {
          currentSearch: searches[0].filtered ? 'level1' : 'level2',
          numberOfCards,
        });
      }
    } else if (searches[0].manager.currentStatus.value === SEARCH_STATUS.HAS_ENOUGH
      && searches[0]["cy-events"].previousStatus !== SEARCH_STATUS.HAS_ENOUGH) {
      dispatchCustomEvent('hasMoreResults', { currentSearch: searches[0].filtered ? 'level1' : 'level2' });
    }

    if (searches[0].manager.currentLotNumber.value !== searches[0]["cy-events"].lastPage) {
      const currentPage = searches[0].manager.currentLotNumber.value;
      searches[0]["cy-events"].lastPage = currentPage;
      dispatchCustomEvent('onPageChange', {
        currentSearch: searches[0].filtered ? 'level1' : 'level2',
        currentPage,
        pagesCount: searches[0].manager.numberOfLots.value,
      });
    }

    searches[0]["cy-events"].previousStatus = searches[0].manager.currentStatus.value;
  });
};
