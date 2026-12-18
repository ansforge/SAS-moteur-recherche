<template>
  <div class="declaration-db">
    <div class="bg-grey declarations-banner">
      <span
        id="tableDescription"
        class="txt-bold"
      >
        Liste des indisponibilités déclarées par les professionnels de santé du territoire dans l'agenda SAS
      </span>
    </div>

    <div class="declaration-table">
      <CustomTable
        :tableHeaders
        :tableRows
        :loading="isDataLoading"
        :tableAttributes="{ 'aria-describedby': 'tableDescription' }"
        @on-table-sort="sortTableByCol"
      >
        <template #emptyTable>
          <p aria-describedby="tableDescription">
            Aucune indisponibilité renseignée
          </p>
        </template>
      </CustomTable>
    </div>

    <div class="declaration-pagination-wrapper">
      <Pagination
        v-if="showPagination"
        :adapter="SearchPaginationAdapter"
        :actions="pageActions"
        :currentLotNumber
        :numberOfLots
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watchEffect } from 'vue';

import { useUserData } from '@/stores';
import { DashboardService } from '@/services';
import { usePagination, useScroll } from '@/composables';
import { SearchPaginationAdapter } from '@/models';

import CustomTable from '@/components/sharedComponents/CustomTable.component.vue';
import Pagination from '@/components/shared/Pagination.vue';

const userDataStore = useUserData();
const currentUser = computed(() => userDataStore.currentUser);
const territoryIds = computed(() => currentUser.value?.territory.map((zone) => Object.keys(zone).shift()));

const NBR_RESULTS_PER_PAGE = 10;
const totalNbrOfResults = ref(0);
const numberOfLots = computed(() => Math.ceil(totalNbrOfResults.value / NBR_RESULTS_PER_PAGE));
const showPagination = computed(() => numberOfLots.value > 1);

const isDataLoading = ref(true);

const {
  currentLotNumber,
  actions: pageActions,
} = usePagination({
  numberOfLots,
});

const { scrollToTop } = useScroll();

const tableRows = ref([]);
const tableHeaders = computed(() => ({
    type: {
      label: 'Type de déclaration',
      sortable: false,
      applySort: null,
      class: [],
      sortBy: '',
    },
    dates: {
      label: 'Date',
      sortable: true,
      applySort: null,
      class: [],
      sortBy: '',
    },
    title: {
      label: 'Offre de soins',
      sortable: false,
      applySort: null,
      class: [],
      sortBy: '',
    },
    rpps: {
      label: 'RPPS',
      sortable: false,
      applySort: null,
      class: [],
      sortBy: '',
    },
    specialities: {
      label: 'Spécialité(s)',
      sortable: false,
      applySort: null,
      class: [],
      sortBy: '',
    },
    location: {
      label: 'Lieu d\'activité',
      sortable: false,
      applySort: null,
      class: [],
      sortBy: '',
    },
  }
));

/**
 * Sort tableRows by column
 * @param {object} currentHeader
 * @param {string} currentHeader.name
 * @param {string} currentHeader.sortBy
 */
function sortTableByCol({ name, sortBy }) {
  if (
    name
    && tableHeaders.value[name]
  ) {
    tableHeaders.value[name].sortBy = sortBy;
    const sortByCoeff = sortBy === 'asc' ? 1 : -1;

    tableRows.value.sort((a, b) => {
      const valueA = a[name]?.value ?? '';
      const valueB = b[name]?.value ?? '';

      if (valueA === valueB) {
        return 0;
      }

      const sortingOrder = valueA > valueB ? 1 : -1;
      return sortingOrder * sortByCoeff;
    });
  }
}

/**
 * formats unavailabilities for custom table
 * @param {import('@/types').Unavailability[]} unavailabilities
 * @returns {import('@/types').UnavailabilitiesTableRow[]}
 */
function formatUnavailabilitiesForCustomTable(unavailabilities = []) {
  const tableRowKeys = [
    'type',
    'dates',
    'title',
    'rpps',
    'specialities',
    'location',
  ];

  const formatRowValues = (key, rowElem) => {
    switch (key) {
      case 'dates':
      return rowElem?.length ? rowElem.map((row) => `Du ${row.start} au ${row.end}`).join('<br>') : '';

      case 'specialities':
        return rowElem?.length ? rowElem.join('<br>') : '';

      default:
        return rowElem;
    }
  };

  return unavailabilities.reduce((acc, elem) => {
    const currentCol = {};

    tableRowKeys.forEach((rowKey) => {
      currentCol[rowKey] = {
        value: formatRowValues(rowKey, elem[rowKey] ?? ''),
        class: [],
      };
    });

    /**
     * in the case when we have an indefinite unavailability and a temporary unavailability
     * dates of the second case could be returned by the end point. In this case we dont want
     * to display them.
     */
    if (currentCol.type?.value?.toLowerCase() === 'indisponibilité pour une durée indéterminée') {
      currentCol.dates.value = '';
    }

    acc.push(currentCol);
    return acc;
  }, []);
}

async function fetchAndFormatUnavailabilities() {
  isDataLoading.value = true;
  const res = await DashboardService.fetchUnavailabilities(territoryIds.value, currentLotNumber.value ?? 1);
  tableRows.value = formatUnavailabilitiesForCustomTable(res.unavailabilities);
  totalNbrOfResults.value = res.infos?.total ?? 0;
  isDataLoading.value = false;
  scrollToTop();
}

watchEffect(fetchAndFormatUnavailabilities);
</script>
