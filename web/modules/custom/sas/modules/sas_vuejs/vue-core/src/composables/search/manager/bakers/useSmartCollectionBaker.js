import { useSearchApiCalls } from '@/composables/search/useSearchApiCalls.composable';

import {
  batchNormalizer,
  isObject,
  routeHelper
} from '@/helpers';

import {
  LrmService,
  SearchService
} from '@/services';
import { useLrmData } from '@/stores';

import { useCollectionBaker } from './useCollectionBaker';

/**
 * This composable is responsible of the creation of sanitized cards batches.
 *
 * It builds these batches via a multitude of networks calls:
 * - First it calls a SolR endpoint to get a list of raw data of cards (i.e. without any slots).
 * - Using this incomplete and messy data, it calls the SAS API and the aggregator in parallel to bake a list of complete card following a list of special treatment.
 *
 * @type {import('@/types').CollectionBakerFactory}
 */
export function useSmartCollectionBaker({
  filtersToMonitor,
  numberOfResultsPerSolrBatch = 100,
  numberOfApiLotPerSolrBatch = 4,
  shouldWeContinueBaking,
}) {
  const lrmStore = useLrmData();

  const { fetchApiResults } = useSearchApiCalls();

  const base = useCollectionBaker({
    filtersToMonitor,
    numberOfResultsPerSolrBatch,
    numberOfApiLotPerSolrBatch,
    shouldWeContinueBaking,
  });

  /**
   * 3 logs for LRM analytics :
   *  - redirect to  : search_page/search_page_mt
   *  - LrmPractitionerUrlFormat : {notTransmitted: 0/1, fullText: 0/1, normed: 0/1}
   *  - LrmSpecialtyUrlFormat : {notTransmitted: 0/1, fullText: 0/1, normed: 0/1}
   */
  const launchLogsForLrm = () => {
    LrmService.trackingLrmSolrResponse(
      {
        searchContainsPreferredDoctor: lrmStore.isLrmSearchWithPreferredDoctor,
        origin: routeHelper.getUrlParam('origin'),
      },
    );
    LrmService.trackingLrmUrlFormat(true, lrmStore.practitionerTrackingContent);
    LrmService.trackingLrmUrlFormat(false, lrmStore.specialtyTrackingContent);
  };

  const initializePreferredDoctorSearch = async () => {
    if (
      lrmStore.isLrmSearchWithPreferredDoctor
      && !('error_code_sas' in lrmStore.error)
    ) {
      const data = await SearchService.fetchPrefDoctor(lrmStore.prefDoctorId);

      if (isObject(data)) {
        lrmStore.setError({ error_code_sas: 'sas_pf_001' });
      }

      const apiRes = await fetchApiResults({ solrArray: data, withSlot: false });
      const prefDoctorCards = batchNormalizer.normalizeBatch({ ...apiRes });

      if (prefDoctorCards) {
        base.bakedBatches.value.push(prefDoctorCards.map((card) => ({ ...card, isPrefDoctor: true })));
      }
    }

    // logs for analytic
    launchLogsForLrm();
  };

  const init = async ({
    withSlot = true,
    isPrecise = false,
    searchSeed = null,
  }) => {
    await initializePreferredDoctorSearch();
    await base.init({ withSlot, isPrecise, searchSeed });
  };

  return { ...base, init };
}
