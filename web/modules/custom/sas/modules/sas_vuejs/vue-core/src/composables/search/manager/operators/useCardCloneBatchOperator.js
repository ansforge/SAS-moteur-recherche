import { deepClone } from '@/helpers';

/**
 * @callback Predicate
 * @template T
 * @param {T} value - The current element being processed in the array.
 * @param {number} index - The index of the current element being processed in the array.
 * @param {T[]} array - The array that `predicate` was called upon.
 * @returns {boolean} - The result of the predicate function.
 */

/**
 * Used purely to demonstrate that the BatchSupervisor mechanism works
 * @param {object} _
 * @param {Predicate<import('@/types').ICard>} _.predicateToClone - A predicate that determines if a card should be cloned
 * @param {'begin' | 'end' | 'next-to'} _.insertAt - The strategy to insert the cloned card
 */
export function useCardCloneBatchOperator({
  predicateToClone,
  insertAt = 'next-to',
}) {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    const indexToClone = batch.findIndex(predicateToClone);
    if (indexToClone === -1) {
      return;
    }

    const clonedCard = deepClone(batch[indexToClone]);
    if (!clonedCard) {
      return;
    }

    clonedCard.its_nid = `cloned-${clonedCard.its_nid}`;

    switch (insertAt) {
      case 'begin':
        batch.unshift(clonedCard);
        break;
      case 'end':
        batch.push(clonedCard);
        break;
      case 'next-to':
        batch.splice(indexToClone, 0, clonedCard);
        break;
      default:
    }
  };

  return { process };
}
