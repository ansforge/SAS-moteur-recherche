import {
  ref, computed, watch,
} from 'vue';

import {
  computeMultipleArrayFlattening,
  countLengthOfFirstLevelProperties,
} from '@/helpers';

/**
 * This composable is used to manage filters of a collection.
 * It is bind to it and update its internal filters based on it.
 * It indexes every cards in an object of the form `{category: [cardId1, cardId2, ...]}`
 *
 * Note that we don't watch `filtersToMonitor` update inside this composable.
 * The reason is that theoretically, in our search logic,
 * the adding of new filters to monitor takes place before the baking of the cards associated with the said filters.
 * Hence, it doesn't make sense to trigger a computation of the existing cards with the new filters
 * as they will logically not match with them (with the assumption that Solr gave us filters facets matching the cards to begin with)
 *
 * @type {import('@/types').DeckManagerFactory}
 */
export function useDeckManager({
  collection,
  currentAppliedFilters,
  cardFilters,
  deckOperators = [],
}) {
  const self = {};

  self.collection = collection;
  self.currentAppliedFilters = currentAppliedFilters;
  self.cardFilters = cardFilters;

  /**
   * @type {import('vue').Ref<string[]>}
   */
  self.currentDeck = ref([]);

  /**
   * @type {import("vue").ComputedRef<string[]>}
   */
  self.cards = computed(() => ([...collection.value.keys()]));

  /**
   * @type {import('vue').Ref<Object.<string, Object.<string, string[]>>>}
   */
  self.cardsPerFilters = ref({});

  /**
   * @type {import('@/types').BatchOperator<string>[]}
   */
  const actualOperators = deckOperators.map((dop) => (typeof dop === 'function' ? dop.call(self) : dop));
  const preDeckOperators = actualOperators.filter((dop) => (!dop.flush || dop.flush === 'pre'));
  const postDeckOperators = actualOperators.filter((dop) => (dop.flush === 'post'));

  /**
   * We are watching for a change of filters.
   * When it happens we recompute the current deck for it to match the filters (only if the they actually changed)
   */
  watch(currentAppliedFilters, async (newAppliedFilters, oldAppliedFilters) => {
    if (JSON.stringify(newAppliedFilters) === JSON.stringify(oldAppliedFilters)) {
      return;
    }
    self.currentDeck.value = await computeCurrentDeck(newAppliedFilters);
  }, { deep: true });

  /**
   * Compute the current cards that match the specified filters
   * based on the pre-computation of `cardsPerFilters`
   * @param {Record<string, string[]>} filters
   */
  async function computeCurrentDeck(filters) {
    for (const operator of preDeckOperators) {
      await operator.process();
    }

    const filteredCardIdsPerCategory = {};

    if (countLengthOfFirstLevelProperties(filters) === 0) {
      // If no filters are applied, we return all the cards
      return [...self.cards.value];
    }

    for (const category in filters) {
      /**
       * If this category doesn't exist in the `cardsPerFilters`
       * OR if the category is actually empty, we consider it's an empty array and therefore,
       * there will likely be no cards displayed because of it
       *
       * Note that the first condition shouldn't happen if this composable is used correctly
       */
      if (!Object.hasOwn(self.cardsPerFilters.value, category)
        || filters[category].length === 0) {
        filteredCardIdsPerCategory[category] = [];
      } else {
        /** @type {string[][]} */
        const cardIdsForCurrentCategory = [];

        for (const item of filters[category]) {
          cardIdsForCurrentCategory.push(self.cardsPerFilters.value[category][item] ?? []);
        }

        filteredCardIdsPerCategory[category] = computeMultipleArrayFlattening(cardIdsForCurrentCategory, 'OR');
      }
    }

    let filteredCardIds = computeMultipleArrayFlattening(Object.values(filteredCardIdsPerCategory), 'AND');
    // Sorts cards according to the order in which they were inserted into the collection.
    filteredCardIds = sortListBasedOnReference(filteredCardIds, self.cards.value);

    // Apply post-deck operators
    for (const operator of postDeckOperators) {
      filteredCardIds = await operator.process(filteredCardIds) ?? filteredCardIds;
    }

    return filteredCardIds;
  }

  watch(self.cards, async (newCards, oldCards) => {
    /**
     * We can make this assumption/optimization because
     * cards are only pushed at the end of the collection and never deleted.
     */
    const addedCards = newCards.slice(oldCards?.length || 0);
    if (addedCards.length === 0) return;

    indexesCardsInKnownFilters(addedCards);
    self.currentDeck.value = await computeCurrentDeck(currentAppliedFilters.value);
  }, {
    immediate: true,
  });


  /**
   * It indexes new cards in the `cardsPerFilters`
   * and it mutates the `cardFilters` to update the counters of each filter
   * @param {string[]} cards
   */
  function indexesCardsInKnownFilters(cards) {
    for (const cardId of cards) {
      const card = collection.value.get(cardId);
      if (!card) {
        console.warn(`Unable to find card of id ${cardId} in collection`);
        continue;
      }

      for (const category of cardFilters.value) {
        for (const filter of category.filters) {
          if (!filter.disabled && filter.criteria(card)) {
            _pushCardInFilter({
              categoryId: category.id,
              filterId: filter.id,
              cardId
            });
          }
        }
      }
    }
  }

  /**
   * @param {object} _
   * @param {string} _.categoryId
   * @param {string} _.filterId
   * @param {string} _.cardId
   */
  function _pushCardInFilter({ categoryId, filterId, cardId }) {
    if (!self.cardsPerFilters.value[categoryId]) {
      self.cardsPerFilters.value[categoryId] = {};
    }

    if (!self.cardsPerFilters.value[categoryId][filterId]) {
      self.cardsPerFilters.value[categoryId][filterId] = [];
    }

    self.cardsPerFilters.value[categoryId][filterId].push(cardId);

    const filterToUpdate = cardFilters.value
      .find((ff) => ff.id === categoryId)?.filters
      ?.find((filter) => filter.id === filterId);
    if (!filterToUpdate) return;

    filterToUpdate.count ??= 0;
    filterToUpdate.count++;
  }

  /**
   * @template T
   * @param {T[]} list
   * @param {T[]} referenceList
   */
  function sortListBasedOnReference(list, referenceList) {
    const referenceDictionary = {};
    referenceList.forEach((value, index) => {
      referenceDictionary[value] = index;
    });

    return list.sort((a, b) => referenceDictionary[a] - referenceDictionary[b]);
  }

  return self;
}

