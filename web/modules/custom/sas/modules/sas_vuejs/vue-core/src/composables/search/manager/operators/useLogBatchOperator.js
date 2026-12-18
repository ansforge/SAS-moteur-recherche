/* eslint-disable no-console */
import { NODE_TYPES } from '@/const';

export function useLogPotentialAnchorCardsBatchOperator() {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    for (const card of batch) {
      for (const type in NODE_TYPES) {
        const { effectorCardForeignKeyAttribute: foreignKeyLabel } = NODE_TYPES[type];
        if (card[foreignKeyLabel]) {
          console.log(`${card.its_nid} card can be an anchor card for node card ${card[foreignKeyLabel]} of type "${NODE_TYPES[type].id}"`);
        }
      }
    }
  };

  return { process };
}
