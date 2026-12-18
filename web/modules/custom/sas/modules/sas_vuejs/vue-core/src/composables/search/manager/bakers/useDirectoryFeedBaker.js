import { useSearchApiCalls } from '@/composables/search/useSearchApiCalls.composable';

import { hashGenerator } from '@/helpers';

/**
 * This composable serves a unique purpose in the context of the SAS.
 * It simply calls the aggregator once with a batch of maximum 25 cards.
 * You can think of it as a kind of engine oil for the good behaviour of the aggregator in the long run.
 */
export function useDirectoryFeedBaker() {
  const self = {};

  const { fetchSolrResults, fetchApiResults } = useSearchApiCalls();

  self.init = async ({
    searchSeed = null,
  } = {}) => {
    const solrRes = await fetchSolrResults({
      page: 1,
      quantity: 25,
      searchSeed: searchSeed ?? Number(hashGenerator()),
    });

    const solrArray = solrRes?.data?.grouped?.ss_field_custom_group?.groups?.map((solrCard) => solrCard?.doclist?.docs[0]) || [];

    /**
     * @todo Only call aggreg v1 AND sos aggregator
     */
    await fetchApiResults({ solrArray, withSlot: false });
  };

  return self;
}
