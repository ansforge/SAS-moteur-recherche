import { storeToRefs } from 'pinia';

import { useGeolocationData } from '@/stores';

import { calculateDistance, parseCoordinates } from '@/helpers';

/**
 * Filters out all the cards out of the searching zone
 * @param {import('@/types').ICard[]} cards
 * @param {{centerPoint: [number, number], radiusDistance: number}} geodata
 * @returns {import('@/types').ICard[]}
 */
function filterCardsOutOfBounds(cards, { centerPoint, radiusDistance }) {
  return cards.filter((card) => {
    if (!card.locs_field_geolocalisation_latlon) return true;

    const cardCoordinates = parseCoordinates(card.locs_field_geolocalisation_latlon);

    const distanceCardToCenter = calculateDistance(centerPoint, cardCoordinates);
    return (distanceCardToCenter / 1000) <= radiusDistance;
  });
}

/**
 * This operator will remove cards that are out of bounds from the current geolocation store
 */
export function useNoOutOfBoundsBatchOperator() {
  const geolocationStore = useGeolocationData();

  const {
    hasFailed: geolocationHasFailed,
    centerPoint,
    radiusDistance,
  } = storeToRefs(geolocationStore);

  /**
   * @param {import('@/types').ICard[]} batch
   */
  const process = async (batch) => {
    if (geolocationHasFailed.value) return batch;

    return filterCardsOutOfBounds(
      batch,
      {
        centerPoint: centerPoint.value,
        radiusDistance: radiusDistance.value,
      },
    );
  };

  return { process };
}
