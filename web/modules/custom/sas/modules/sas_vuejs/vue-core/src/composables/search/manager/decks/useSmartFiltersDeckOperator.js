import { countLengthOfFirstLevelProperties, onlyPermittedFilters } from '@/helpers';

/**
 * Check whether a single card is present in at least one sub array of each indexes array
 * @param {string[][][]} checkedImpactingFiltersIndexes
 * @param {string} cardId
 * @returns {boolean}
 */
const cardMatchFilters = (checkedImpactingFiltersIndexes, cardId) => {
  for (const familyIndexes of checkedImpactingFiltersIndexes) {
    let cardMatchOneFilterOfCurrentFamily = false;
    for (const filterIndex of familyIndexes) {
      if (filterIndex.includes(cardId)) {
        cardMatchOneFilterOfCurrentFamily = true;
        break;
      }
    }

    if (!cardMatchOneFilterOfCurrentFamily) {
      return false;
    }
  }

  return true;
};

/**
 * Deck operator to updates the visibility of each filters to display the ones that return cards based on the current deck.
 *
 * This was necessary to handle the hidden Geolocation filter family, and all the shenanigans that come with it
 *
 * @param {object} _
 * @param {string[]} _.impactingFilterFamilies - Families of filters that, when checked, should have an impact on the visibility of the other filters
 * @param {string[]} _.ignoredFilterFamilies - Filters families to ignore, i.e. to not alter the visibility whatsoever
 */
export function useSmartFiltersDeckOperator({
  impactingFilterFamilies,
  ignoredFilterFamilies = [],
}) {
  /**
   * @example
   * [
   *  [// Origin
   *    ['ekko', 'jinx', 'silco', 'sevika', 'singed', 'vander', 'vi', 'viktor'],//Zaun
   *    ['caitlyn', 'jayce'],//Piltover
   *    ['ambessa', 'mel'],//Noxus
   *    ['heimerdinger'],//Bandle City
   *  ],
   *  [//Sex
   *    ['ambessa', 'caitlyn', 'jinx', 'mel', 'vi'],//Female
   *    ['ekko', 'heimerdinger', 'silco', 'singed', 'vander', 'viktor'],//Male
   *  ]
   * ]
   */
  const retrieveCheckedImpactingFiltersIndexes = () => {
    /** @type {string[][][]} */
    const checkedImpactingFiltersIndexes = [];

    for (const familyId of impactingFilterFamilies) {
      /** @type {string[]} */
      const checkedFiltersWithinFamily = this.currentAppliedFilters.value[familyId];
      if (!checkedFiltersWithinFamily) continue;

      const familyIndexes = [];
      for (const checkedFilterId of checkedFiltersWithinFamily) {
        /** @type {string[]?} */
        const filterIndex = this.cardsPerFilters.value[familyId]?.[checkedFilterId];
        if (filterIndex && filterIndex.length > 0) {
          familyIndexes.push(filterIndex);
        }
      }
      if (familyIndexes.length > 0) {
        checkedImpactingFiltersIndexes.push(familyIndexes);
      }
    }

    return checkedImpactingFiltersIndexes;
  };

  /**
   * Check whether the filter should still be visible considering the current checked impacting filters
   * @param {string[][][]} checkedImpactingFiltersIndexes
   * @param {{familyId: string, id: string}} filter
   * @returns {boolean}
   */
  const filterIsRelevant = (checkedImpactingFiltersIndexes, { familyId, id }) => {
    /** @type {string[]} */
    const cardsIndexedToThisFilter = this.cardsPerFilters.value[familyId][id];

    for (const cardId of cardsIndexedToThisFilter) {
      if (cardMatchFilters(checkedImpactingFiltersIndexes, cardId)) {
        return true;
      }
    }

    return false;
  };

  /**
   * @param {import('@/types').FilterFamily} family
   */
  const weShouldIgnoreThisFamily = (family) => (
    family.visible === null || ignoredFilterFamilies.includes(family.id)
  );

  /**
   * @param {string[]} deck
   */
  const process = async (deck) => {
    /**
     * When there are no cards in deck and no normal filters are checked,
     * we hide all filter families which aren't already hidden by default
     * and short circuit the function
     */
    if (deck.length === 0 && onlyPermittedFilters({
      actual: this.currentAppliedFilters.value,
      permittedFamilies: impactingFilterFamilies,
    })) {
      for (const family of this.cardFilters.value) {
        if (weShouldIgnoreThisFamily(family)) continue;
        family.visible = false;
      }
      return;
    }

    if (this.cardFilters.value.length === 0
      || countLengthOfFirstLevelProperties(this.currentAppliedFilters.value) === 0
    ) {
      return;
    }

    const checkedImpactingFiltersIndexes = retrieveCheckedImpactingFiltersIndexes();
    for (const family of this.cardFilters.value) {
      if (weShouldIgnoreThisFamily(family)) continue;

      let numberOfVisibleFiltersInFamily = 0;

      for (const filter of family.filters) {
        if (filter.disabled || !filter.count) continue;

        if (filterIsRelevant(checkedImpactingFiltersIndexes, {
          familyId: family.id,
          id: filter.id,
        })) {
          filter.visible = true;
          numberOfVisibleFiltersInFamily++;
        } else {
          filter.visible = false;
        }
      }

      // Imo, it should be `... > 1` imo because I don't see the point of having a single visible filter if it satisfies all the cards already visible 🤔
      family.visible = numberOfVisibleFiltersInFamily > 0;
    }
  };

  return { process, flush: 'post', id: 'smart-filters' };
}
