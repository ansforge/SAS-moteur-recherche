<template>
  <SearchCardHeadline
    v-bind="headlineProps"
    @panel:open="openPanel"
  />

  <!--SOS Médecins PFG-->
  <template v-if="cardData.isSOSMedecin && !cardData.bs_sas_is_interfaced">
    <div
      v-for="(PFGname, idx) in cardData.tm_X3b_und_field_precision_type_eg"
      :key="`pfg-${idx}`"
      class="card-elm-item"
    >
      {{ PFGname }}
    </div>
  </template>

  <!--bloc activities && specialities-->
  <div
    v-if="specialities"
    class="search-card-specialities"
  >
    <ul class="search-card-specialities-list resetul">
      <li
        v-for="(speciality, idx) in specialities"
        :key="idx"
        class="search-card-speciality"
      >
        {{ speciality }}
      </li>
    </ul>
  </div>

  <div v-if="showDistance">
    <span data-cy="card-distance-label">{{ getDistance(cardData.dist) }}</span>
  </div>

  <!-- bloc conventionnement secteur -->
  <div
    v-if="cardData.tm_X3b_und_convention_type?.length"
    class="card-elm-item"
  >
    <div class="list-specialities">
      <ul class="resetul">
        <li>
          {{ cardData.tm_X3b_und_convention_type[0] }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

import { useSearchCard } from '@/composables';

import SearchCardHeadline from '@/components/search/cards/SearchCardHeadline.component.vue';

import {
  useUserData,
  useGeolocationData,
  useActions,
} from '@/stores';

/**
 * @typedef {object} Props
 * @property {import('@/types').ICard} cardData
 */
/** @type {Props} */
const props = defineProps({
  cardData: {
    type: Object,
    default: () => ({}),
  },
});

const actionStore = useActions();
const userDataStore = useUserData();
const geolocationStore = useGeolocationData();
const { showSasParticipation } = useSearchCard();

const currentUser = computed(() => (userDataStore.currentUser));

const showDistance = computed(() => (geolocationStore.isPrecise && props.cardData.dist));

const cardUrl = computed(() => {
  if (props.cardData.ss_field_node_path_alias) {
    const base = props.cardData.ss_field_node_path_alias.replace('#q=', '');
    const query = `?sas_back=${encodeURIComponent(document.location.pathname + document.location.search)}`;

    const agregParams = [];
    if (props.cardData.isAggregator) {
      agregParams.push('&agreg=1');
      if (props.cardData.aggregatorId) {
        agregParams.push(`&location_id=${props.cardData.aggregatorId}`);
      }
    }

    return `${base}${query}${agregParams.join('')}`;
  }
    return '';
});

const showEditorSkills = computed(() => (
  props.cardData?.agregSpecialities?.length
  && currentUser.value.isRegulator
));

const specialities = computed(() => {
  if (props.cardData.isSOSMedecin) {
    return [];
  }

  const specSet = new Set(props.cardData?.tm_X3b_und_field_specialite_name ?? []);

  if (showEditorSkills.value) {
    props.cardData?.agregSpecialities.forEach((spec) => specSet.add(spec));
  }

  specSet.delete(props.cardData.cardSubTitle);
  return Array.from(specSet);
});

/**
 * get distance between target and research
 * @param {number} value
 * @returns {string}
 */
const getDistance = (value) => {
  if (!value) return '';
  return Math.ceil(value) > 1 ? `${Math.ceil(value)} km` : `${Math.ceil(value * 1000)} m`;
};

const openPanel = () => {
  actionStore.pushAction({
    type: `panel:open`,
    payload: props.cardData,
  });
};

const headlineProps = computed(() => {
  const {
    defaultPicto,
    cardTitle,
    cardSubTitle,
    sasParticipationLabel,
    sasForfaitReuLabel,
  } = props.cardData;

  return {
    showSasParticipation: showSasParticipation(props.cardData),
    cardUrl: cardUrl.value,
    defaultPicto,
    cardTitle,
    cardSubTitle,
    sasParticipationLabel,
    sasForfaitReuLabel,
  };
});

</script>
