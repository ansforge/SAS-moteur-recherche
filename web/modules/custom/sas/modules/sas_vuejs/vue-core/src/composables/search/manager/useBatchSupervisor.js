import { watch } from 'vue';

/**
 * This composable is responsible of altering batches of baked cards from the Collection Baker.
 * It does this by calling each batch operators in sequence then it pushes the cards resulting from this chain of call to the collection.
 *
 * Note that the batch operators can mutate the batch when processing it.
 * Though a batch operator can decide to return a new batch instead of mutating it.
 * When doing so, every following operators will be called on this new batch.
 *
 * @param {object} _
 * @param {import('vue').Ref<import('@/types').Queue<import('@/types').ICard[]>>} _.bakedBatches - The freshly baked batches to eventually add to the collection
 * @param {import('@/types').BatchOperator<import('@/types').ICard>[]} _.batchOperators - The operators that will be used to alter the batches
 * @param {import('vue').Ref<Map<string, ICard>>} _.collection - The collection to populate
 * @param {import('vue').ComputedRef<boolean>?} _.shouldWeAlreadyBeProcessingBatches - [Optional] Useful to delay the treatment of earlier batches
 */
export function useBatchSupervisor({
  bakedBatches,
  batchOperators,
  collection,
  shouldWeAlreadyBeProcessingBatches,
}) {
  /**
   * Batch operators without a flush property are set as `pre` ones by default
   */
  const preBatchOperators = batchOperators.filter((bo) => (!bo.flush || bo.flush === 'pre'));
  const postBatchOperators = batchOperators.filter((bo) => (bo.flush === 'post'));

  watch(() => bakedBatches.value.size, async (newSize, oldSize) => {
    if (newSize <= oldSize || shouldWeAlreadyBeProcessingBatches?.value === false) {
      // Only process on push and when ready
      return;
    }

    while (bakedBatches.value.size > 0) {
      await processesTheFirstBakedBatchInTheQueue();
    }
  });

  const processesTheFirstBakedBatchInTheQueue = async () => {
    const batch = bakedBatches.value.pop();
    if (!batch) return;

    let processedBatch = batch;
    for (const operator of preBatchOperators) {
      processedBatch = await operator.process(processedBatch) ?? processedBatch;
    }

    for (const card of processedBatch) {
      /**
       * We convert the id to a string because it will facilitate the handling of
       * uuid for cards directly fetched from the aggregator without a nid
       */
      collection.value.set(card.its_nid.toString(), card);
    }

    for (const operator of postBatchOperators) {
      await operator.process(processedBatch);
    }
  };
}
