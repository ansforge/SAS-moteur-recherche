/**
 * Used purely to demonstrate that the BatchSupervisor mechanism works
 * @param {object} _
 * @param {string} _.location - The location string that will override the location of every cards
 */
export function useFakeLocationBatchOperator({
  location,
}) {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    if (!location) {
      console.warn('No location defined. Aborting operator.');
      return;
    }

    for (const card of batch) {
      card.locs_field_geolocalisation_latlon = location;
    }
  };

  return { process };
}
