/**
 * Reset the visibility of all slots to true
 * Called at each new computing of the deck.
 * It might be quite costly but it shouldn't be that noticeable
 * to the user if he modify filters not too frequently
 */
function useResetSlotVisibilityDO() {
  const process = async () => {
    this.collection.value.forEach((card) => {
      if (!card.slotList) return;
      Object.values(card.slotList)?.forEach(
        /**
         * @param {import('@/types').Slot[]} slots
         */
        (slots) => slots.forEach(
          (slot) => (slot.visible = true)
        )
      );
    });
  };

  return { process, flush: 'pre' };
};

/**
 * Deck operators that update the visibility of each slot depending on the current filters and remove cards without visible slots.
 *
 * @param {object} _
 * @param {string[]} _.slotFilterFamilies - Filters that, when checked, should have an impact on the visibility of the card slots
 * @param {(import('@/types').BatchOperator<string> | () => import('@/types').BatchOperator<string>)[]} _.deckOperators
 */
export function useSlotFiltersDeckOperators({ slotFilterFamilies, deckOperators }) {
  /**
   * The only moment where we'll need to apply this logic is
   * if two slot filters from different families are checked at the same time
   */
  function useRemoveCardWithoutVisibleSlotsDO() {
    const atLeastOneSlotFilterIsChecked = () => {
      return Object.keys(this.currentAppliedFilters.value).some((ffId) =>
        slotFilterFamilies.includes(ffId)
      );
    };

    /**
     * @param {string[]} deck
     */
    const process = async (deck) => {
      if (!atLeastOneSlotFilterIsChecked()) {
        // no slot filter is checked so we don't have to apply the logic below
        return deck;
      }

      const idsOfCardWithVisibleSlots = deck.filter((cardId) => {
        /**
         * @type {import('@/types').Card}
         */
        const card = this.collection.value.get(cardId);
        return Object.values(card.slotList).some(
          /**
           * @param {import('@/types').Slot[]} daySlots
           */
          (daySlots) => {
            return daySlots.some((slot) => slot.visible);
          });
      });

      return idsOfCardWithVisibleSlots;
    };

    return { process, flush: 'post', id: 'remove-card-without-visible-slots' };
  };

  return [
    useResetSlotVisibilityDO,
    ...deckOperators,
    useRemoveCardWithoutVisibleSlotsDO,
  ];
}
