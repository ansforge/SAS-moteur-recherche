import type { ComputedRef, Ref } from "vue";
import type { FilterFacets } from "@/types/api/Solr";
import type { FilterFamily } from "@/types/Filter";
import type { Queue } from "@/types/DataStructures";
import { BAKING_STATUS } from "@/const";
import { ICard, Card } from "./Card";

export type CustomAgent<T> = (value: Ref<T>, context?: unknown) => T?;

export interface BatchOperator<T> {
  /**
   * This method can mutate the batch.
   * The context needed by the logic is passed to the constructor of the BatchOperator
   *
   * Note that the batch can be empty
   */
  process: (batch: T[]) => Promise<T[]?>;

  /**
   * `undefined` equals `'pre'`
   */
  flush?: 'pre' | 'post';
}

type BakingStatus = typeof BAKING_STATUS[keyof typeof BAKING_STATUS];

export interface CollectionBakerFactory<T> {
  (_: {
    shouldWeContinueBaking: ComputedRef<boolean>;
    filtersToMonitor: Ref<FilterFacets>;
    numberOfResultsPerSolrBatch: number;
    numberOfApiLotPerSolrBatch: number;
  }): CollectionBaker<T>;
}

export interface CollectionBaker<T> {
  bakedBatches: Ref<Queue<T>>;
  bakingStatus: Ref<BakingStatus>;
  init: (withSlot: boolean, isPrecise: boolean, searchSeed?: number) => Promise<void>;
}

export interface DeckManagerCommonProps<T> {
  /**
   * The collection to monitor
   */
  collection: Readonly<Ref<Map<string, T>>>;

  /**
   * When modified it recompute the current deck
   */
  currentAppliedFilters: Ref<Record<string, string[]>>;

  /**
   * The actual filters related to the collection
   */
  cardFilters: Ref<FilterFamily<T>[]>;

  deckOperators: (BatchOperator<string> | Function)[];
}

export interface DeckManagerFactory<T> {
  (_: DeckManagerCommonProps<T>): DeckManager;
}


export interface DeckManager {

  /**
   * Array of nid/uid.
   * It corresponds to the the current cards that match the current filters
   */
  currentDeck: Ref<string[]>;

  /**
   * An array of cards id. It is reactive since a modification of this array
   * must trigger a recomputation of the filters associated with it.
   * We could watch the collection itself but it's simpler to manipulate a collection of string
   * rather than a map of complex object
   */
  cards: ComputedRef<string[]>;

  /**
   * This variable is updated dynamically each time a new card is added
   * OR each time a new card filter is added.
   * Only the cards id are stored for obvious performance reason
   *
   * @example
   * {
   *   itm_convention_type_number: {
   *     1: ["cardId1", "cardId2"],
   *     3: ["cardId3"],
   *     4: ["cardId4"],
   *   },
   *   itm_establishment_types: {
   *     182315: ["cardId1", "cardId3", "cardId4"],
   *     222605: ["cardId5"],
   *   },
   *   schedule: {
   *     between_0_4: ["cardId6"],
   *     between_5_9: ["cardId7"],
   *     between_10_14: ["cardId8"],
   *   }
   * }
   */
  cardsPerFilters: Ref<Object.<string, Object.<string, string[]>>>
}

export interface FilterTransformer<T> {
  (_: {
    filtersToMonitor: Ref<FilterFacets>
  }): {
    transformedFilters: Ref<FilterFamily<T>[]>;
    batchOperators?: BatchOperator<T>[];
  };
}
