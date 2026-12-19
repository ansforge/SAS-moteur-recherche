/**
 * @deprecated We don't need to do "true" filtered search anymore
 * @param {string[]} [ignoredTypes] - Cards with this type will be ignored, hence displayed even though they are not available
 */
export function useWithAvailibilitiesOnlyBatchOperator(ignoredTypes) {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => (batch.filter((card) => (
    card.hasSnp ||
    (Array.isArray(ignoredTypes) && ignoredTypes.indexOf(card.type) !== -1)
  )));


  return { process };
}
