/**
 * Special deck operator tied to a filter that will only apply its action if the said filter is checked
 *
 * @param {object} _
 * @param {string} _.familyFilterId
 * @param {string} _.filterId
 * @param {Function} _.action
 * @returns {import('@/types').BatchOperator}
 */
export function useFacadeFilterDeckOperator({ familyFilterId, filterId, action }) {
  const process = async () => {
    if (!this.currentAppliedFilters.value[familyFilterId]?.includes(filterId)) {
      // These filter monitored is not checked
      return;
    }

    action.call(this);
  };
  return { process, flush: 'pre' };
};
