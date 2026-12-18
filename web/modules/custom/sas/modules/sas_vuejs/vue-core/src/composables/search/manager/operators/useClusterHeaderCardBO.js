import { NODE_TYPES } from '@/const';

import { SearchModel as Card } from '@/models';

import { SearchService } from '@/services';

import { useCardCollection } from '@/stores';

/**
 * Responsible of prepending the cluster header card to the batch.
 *
 * @param {object} _
 * @param {string} nodeTypeId - The type of node this operator is responsable of
 * @param {string} idNat
 */
export function useClusterHeaderCardBO({ nodeTypeId, idNat }) {
  const collectionStore = useCardCollection();

  let processed = false;

  const process = async (batch) => {
    if (processed) return;

    const nodeType = NODE_TYPES[nodeTypeId];
    if (nodeType) {
      const nodeIdNat = idNat.toString();
      let nodeCard = collectionStore.getCollection(nodeTypeId).value.get(nodeIdNat);
      if (!nodeCard) {
        const rawNodeCard = await SearchService.fetchSpecificNodeContent({ idType: nodeType.id_type, id: nodeIdNat });

        // We NEVER want to display the CPTS card on the map
        delete rawNodeCard.locs_field_geolocalisation_latlon;

        // @todo handle the `null` case
        nodeCard = new Card({ raw: { ...rawNodeCard, type: nodeTypeId } });
      }
      processed = true;
      return [nodeCard, ...batch];
    }
  };

  return { process };
}
