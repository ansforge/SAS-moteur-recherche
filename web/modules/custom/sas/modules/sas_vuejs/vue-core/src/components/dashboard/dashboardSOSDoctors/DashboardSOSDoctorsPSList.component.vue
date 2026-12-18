<template>
  <div class="db-sos-doctors-effectors-list">
    <div class="effector-list-title">
      <h4 id="effectorListTitle">
        Liste des professionnels de santé participants au SAS via l'association SOS Médecins ou l'association de visites à domicile
      </h4>
    </div>

    <RingLoader v-if="isDataLoading" />

    <template v-else>
      <p v-if="showEmptyEffectorsMessage">
        Aucun professionnel de santé n’est actuellement inscrit au SAS au sein de cette association.
      </p>

      <table
        v-else
        class="effector-list"
        aria-describedby="effectorListTitle"
      >
        <tr>
          <th class="sr-only">
            Nom de l'effecteur
          </th>
          <th class="sr-only">
            RPPS
          </th>
          <th class="sr-only">
            Spécialité
          </th>
          <th class="sr-only">
            Date d'inscription
          </th>
          <th class="sr-only">
            Retirer de la liste
          </th>
        </tr>

        <DashboardSOSDoctorsEffectorElement
          v-for="(effector, idx) in effectorsList"
          :key="`effector-${idx}-${effector.rpps}`"
          :effector
          @open-modal-delete-effector="openModalDeleteEffector"
        />
      </table>
    </template>

    <DashboardSOSDoctorsEffectorDeleteModal
      v-if="showModalDeleteEffector"
      :effector="currentEffectorToDelete"
      @close-modal="manageEffectorDeleteModalClose"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { DashboardService } from '@/services';

import DashboardSOSDoctorsEffectorElement from '@/components/dashboard/dashboardSOSDoctors/DashboardSOSDoctorsEffectorElement.component.vue';
import DashboardSOSDoctorsEffectorDeleteModal from '@/components/dashboard/dashboardSOSDoctors/DashboardSOSDoctorsEffectorDeleteModal.component.vue';
import RingLoader from '@/components/sharedComponents/loader/RingLoader.component.vue';

const props = defineProps({
  associationSiret: {
    type: String,
    default: '',
  },
});

const isDataLoading = ref(false);

const showEmptyEffectorsMessage = ref(false);

// #region FETCH EFFECTORS
const effectorsList = ref([]);
async function fetchEffectorsList() {
  isDataLoading.value = true;
  effectorsList.value = [];
  const { effectors } = await DashboardService.fetchSOSDoctorsEffectorsList(props.associationSiret);
  effectorsList.value = effectors;
  showEmptyEffectorsMessage.value = effectors?.length === 0;
  isDataLoading.value = false;
}
onMounted(fetchEffectorsList);
// #endregion

// #region MODAL DELETE EFFECTOR
const showModalDeleteEffector = ref(false);
const currentEffectorToDelete = ref({});
/**
 * open effector deletion modal
 * @param {import('@/types').SOSDoctorsEffector} effector
 */
function openModalDeleteEffector(effector) {
  currentEffectorToDelete.value = effector;
  showModalDeleteEffector.value = true;
}

/**
 * close and reload effectors list
 * @param {boolean} shouldReload
 */
function manageEffectorDeleteModalClose(shouldReload) {
  showModalDeleteEffector.value = false;

  if (shouldReload) {
    fetchEffectorsList();
  }
}
// #endregion
</script>
