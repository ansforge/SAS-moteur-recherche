<template>
  <div class="declaration-db">
    <div class="bg-grey declarations-banner">
      <span
        id="tableDescription"
        class="txt-bold"
      >
        Liste des professionnels de santé du territoire qui ont déclaré sur la plateforme numérique du SAS
        une participation à la prise en charge des soins non programmés sur orientation de la régulation du SAS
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
            Aucun professionnel de santé du territoire n’a déclaré, sur la plateforme numérique du SAS, une participation à la prise en charge des soins non programmés sur orientation de la régulation du SAS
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

import dayjs from 'dayjs';
import 'dayjs/locale/fr';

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
  practitionerSettingsUpdate: {
    label: 'Date de modification du formulaire',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  healthOffer: {
    label: 'Offre de soins',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  specialities: {
    label: 'Spécialité',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  location: {
    label: 'Lieux d\'activité',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  participationModality: {
    label: 'Modalité de participation',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  isInterfaced: {
    label: 'Modalité d\'agenda',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
  territoryLabels: {
    label: 'Territoire',
    sortable: false,
    applySort: null,
    class: [],
    sortBy: '',
  },
}));

/**
 * formats participants for custom table
 * @param {import('@/types').Participant[]} participants
 * @returns {import('@/types').ParticipantsTableRow[]}
 */
function formatParticipantsForCustomTable(participants = []) {
  const tableRowKeys = [
    'practitionerSettingsUpdate',
    'healthOffer',
    'specialities',
    'location',
    'participationModality',
    'isInterfaced',
    'territoryLabels',
  ];

  /**
   * calculates the label to display according to the sas participation number
   * @param {object} _
   * @param {number} _.participationVia
   * @param {string} _.structureName
   * @returns {string}
   */
  const participationType = ({ participationVia, structureName }) => {
    switch (participationVia) {
      case 1:
        return 'Participation à titre individuel';

      case 2:
      case 3:
        if (structureName) {
          return `Participation via ${structureName}`;
        } else {
          return participationVia === 2 ? 'Participe au SAS' : 'Participation via MSP';
        }

      case 4:
        return 'Participation via une association SOS Médecins ou une association de visites à domicile';

      default:
        return 'Participe au SAS';
    }
  };

  const formatRowValues = (key, rowElem) => {
    switch (key) {
      case 'practitionerSettingsUpdate':
        if (rowElem) {
          const timeStamp = dayjs.unix(rowElem);
          return timeStamp.format('dddd DD MMMM YYYY');
        } else {
          return 'NA';
        }

      case 'healthOffer':
        return `${rowElem?.label ?? ''}<br>${rowElem?.idNat ?? ''}`;

      case 'specialities':
        return rowElem?.length ? rowElem.join('<br>') : 'NA';

      case 'participationModality':
        return participationType(rowElem);

      case 'isInterfaced':
        if (rowElem !== null) {
          return rowElem ? 'Agenda éditeur interfacé' : 'Agenda SAS';
        }

        return 'NA';

      case 'territoryLabels':
        return rowElem?.length ? rowElem.join('<br>') : '';

      default:
        return rowElem;
    }
  };

  return participants.reduce((acc, elem) => {
    const currentCol = {};

    tableRowKeys.forEach((rowKey) => {
      currentCol[rowKey] = {
        value: formatRowValues(rowKey, elem[rowKey] ?? ''),
        class: [],
      };
    });

    acc.push(currentCol);
    return acc;
  }, []);
}

async function fetchAndFormatParticipants() {
  isDataLoading.value = true;
  const res = await DashboardService.fetchDeclaredParticipants(territoryIds.value, currentLotNumber.value ?? 1);
  tableRows.value = formatParticipantsForCustomTable(res.data);
  totalNbrOfResults.value = res.infos?.total ?? 0;
  isDataLoading.value = false;
  scrollToTop();
}

watchEffect(fetchAndFormatParticipants);
</script>
