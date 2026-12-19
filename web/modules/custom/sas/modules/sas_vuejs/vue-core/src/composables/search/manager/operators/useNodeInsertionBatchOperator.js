import { watch } from 'vue';

import { NODE_TYPES } from '@/const';

import { useCardCollection } from '@/stores';

/**
 * @param {string} nodeTypeId - The type of node this operator is responsable of
 */
export function useNodeInsertionBatchOperator(nodeTypeId, showOrphanNodes) {
  const collectionStore = useCardCollection();

  const nodeCollection = collectionStore.getCollection(nodeTypeId);

  /** @type {Map<string, boolean>} */
  const nodesToProcess = new Map();

  /**
   * We shouldn't need to watch for deletion based on the way the search logic as a whole is designed to work.
   */
  watch(nodeCollection, (newMap) => {
    newMap.forEach((_, key) => {
      nodesToProcess.set(key, nodesToProcess.get(key) ?? false);
    });
  }, { immediate: true, deep: true });

  const process = async (batch) => {
    const { effectorCardForeignKeyAttribute } = NODE_TYPES[nodeTypeId];
    const insertions = [];

    for (const card of batch) {
      const foreignKey = card[effectorCardForeignKeyAttribute]?.toString();

      if (nodesToProcess.get(foreignKey) === false) {
        nodesToProcess.set(foreignKey, true);
        insertions.push({
          index: batch.indexOf(card),
          nodeId: foreignKey,
        });
      }
    }

    // Perform the insertions after the iteration, adjusting indices
    let offset = 0;
    for (const { index, nodeId } of insertions) {
      const node = nodeCollection.value.get(nodeId);
      batch.splice(index + offset, 0, node);
      offset++;
    }

    if (showOrphanNodes && this.lastDance) {
      processOrphanNodes(batch);
    };
  };

  const processOrphanNodes = async (batch) => {
    let unprocessedNodeInserted = 0;

    for (const [id, processed] of nodesToProcess) {
      if (!processed) {
        const node = nodeCollection.value.get(id);
        node.tags ??= new Set();
        node.tags.add('orphan');
        batch.push(node);
        unprocessedNodeInserted++;
      }
    }
  };

  return { process };
}
