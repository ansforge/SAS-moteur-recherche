type FilterCriteria<T> = Filter<T>[] | ((element: T) => boolean);

/**
 * @example
 * // Filter<ICard>
 * const ParticipationViaCptsFilter = {
 *     id: 'cpts',
 *     label: 'CPTS',
 *     criteria: (card) => {
 *         return card.its_sas_participation_via === 2
 *     }
 * }
 */
export interface Filter<T> {
  /** a slugified version of the label */
  id: string;

  /** the actual name of the filter */
  label: string;

  /** the actual logic of the filter */
  criteria: (element: T) => boolean;

  visible: boolean;

  checked?: boolean;

  active?: boolean;

  /**
   * Warning: The simple presence of this property imply that the filter is disabled, NOT ITS VALUE.
   * This property exists to mitigate the cost of indexing new cards in new filters.
   */
  disabled?: boolean;

  /** the estimated number of results for this filter */
  count?: number;
}

/**
 * Could have been called FilterCategory since in the codebase,
 * the term `category` is used interchangeably
 *
 * @example
 * // FilterFamily<ICard>
 * const ParticipationViaFilterFamily = {
 *  id: 'participation-via',
 *  label : 'Participation via',
 *  visible: true,
 *  filters: [
 *      {
 *          id: 'cpts',
 *          label: 'CPTS',
 *          visible: true,
 *          criteria: (card) => {
 *              return card.its_sas_participation_via === 2
 *          }
 *      },
 *      {
 *          id: 'msp',
 *          label: 'MSP',
 *          visible: true,
 *          criteria: (card) => {
 *              return card.its_sas_participation_via === 3
 *          }
 *      },
 *      {
 *          id: 'sos',
 *          label: 'SOS',
 *          visible: true,
 *          criteria: (card) => {
 *              return card.its_sas_participation_via === 4
 *          }
 *      },
 *   ],
 * }
 */
export interface FilterFamily<T> {
  id: string;
  label: string;
  filters: Filter<T>[];

  /**
   * At which level does this family apply its filters?
   *
   * `'card'` or `undefined` means normal (i.e. at the card level)
   *
   * `'slot'` means at the slot level for each card.
   * When at least a single filter from a family of level `slot` is checked,
   * any cards with zero slots visible shouldn't appear
   */
  level?: 'card' | 'slot';

  /**
   * If `null`, the filter family should never be visible
   */
  visible: boolean | null;
}
