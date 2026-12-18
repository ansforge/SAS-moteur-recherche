/**
 * Deck operator that add the header card no matter what filters are checked
 */
export function useClusterHeaderDeckOperator() {
  /**
   * @param {string[]} deck
   */
  const process = async (deck) => {
    if (deck[0] !== this.cards.value[0]) {
      return [this.cards.value[0], ...deck];
    }
  };

  return { process, flush: 'post' };
}
