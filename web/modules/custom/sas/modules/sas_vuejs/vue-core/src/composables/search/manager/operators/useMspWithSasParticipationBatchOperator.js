/**
 * Filters out all the MSP cards who doesn't participate in SAS
 * @param {import('@/types').ICard[]} cards
 * @returns {import('@/types').ICard[]}
 */
function filterMSPCardsWithoutSASParticipation(cards) {
  return cards.filter((card) => {
    const isCardMSP = card.itm_establishment_types?.includes(212989);

    if (!isCardMSP) return true;

    return card.bs_sas_participation;
  });
}

/**
 * This operator will remove the MSP cards that doesn't participate in SAS
 */
export function useMspWithSasParticipationBatchOperator() {
  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    return filterMSPCardsWithoutSASParticipation(batch);
  };

  return { process };
}
