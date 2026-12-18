import { SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS } from '@/const';
import { computeMultipleArrayFlattening } from '@/helpers';

/**
 * Special deck operator tied to a filter that will only apply its action if the said filter is checked
 *
 * @param {object} _
 * @param {string} _.familyFilterId
 * @param {string} _.filterId
 * @param {Function} _.action
 * @returns {import('@/types').BatchOperator}
 */
export function useHealthOffersFFDO() {
  const process = async () => {
    const familyFilterId = 'health_offers';
    if (!this.currentAppliedFilters.value[familyFilterId]) {
      // No filter from this family are checked, we leave and make sure no health offer package filters are applied
      delete this.currentAppliedFilters.value['health_offer_package'];
      return;
    }

    const currentlyCheckedHealthOffersFilters = this.currentAppliedFilters.value[familyFilterId];

    const computedHealthOfferPackageFilters = computeMultipleArrayFlattening(
      currentlyCheckedHealthOffersFilters.map(id => (
        SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS[id].health_offer_package
      )),
      'OR'
    );

    this.currentAppliedFilters.value['health_offer_package'] = computedHealthOfferPackageFilters;
  };
  return { process, flush: 'pre' };
};
