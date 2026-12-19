<template>
  <div
    aria-live="polite"
    class="search-header"
  >
    <h1>
      <span
        v-if="title"
        :class="{ 'txt-red': geolocationHasFailed }"
      >
        {{ title }}
      </span>

      <div
        v-if="!geolocationHasFailed"
        class="tooltip"
        data-direction="right"
      >
        <button
          id="sas-search-tooltip-btn"
          class="tooltip__initiator"
          type="button"
          aria-describedby="sas-search-tooltip-msg"
        >
          <i
            class="sas-icon sas-icon-info-circle"
            aria-hidden="true"
          />
        </button>

        <div
          id="sas-search-tooltip-msg"
          class="tooltip__item left"
          role="tooltip"
          aria-hidden="true"
        >
          <span>
            L'offre de soins correspondant à "{{ text }}" est identifiée {{ geolocationIsPrecise ? "en fonction de la distance depuis l'adresse recherchée" : 'aléatoirement sur la zone correspondante' }}.
          </span>
          <br>
          <span>
            Pour modifier le rayon de la zone de recherche, vous êtes invités à :
          </span>
          <ul>
            <li>
              (Dé)zoomer sur la carte
            </li>
            <li>
              Relancer la recherche via le bouton "Rechercher sur cette zone"
            </li>
          </ul>
        </div>
      </div>
    </h1>

    <p
      v-if="showLocalTimeZoneLabel"
      class="search-header--subtitle"
    >
      Tous les créneaux sont affichés dans le créneau horaire local
    </p>

    <Switch
      v-if="errorCode === 'sas_pf_001'"
      :current="errorCode"
      :cases="[
        {
          id: 'sas_pf_001',
          value: `Le médecin traitant renseigné dans le logiciel de régulation médicale n'a pas pu être identifié`,
        },
      ]"
    >
      <template #default="current">
        <p
          v-if="current.case"
          class="search-header--subtitle"
        >
          {{ current.case.value }}
        </p>
      </template>
    </Switch>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import {
  useLrmData,
  useGeolocationData,
 } from '@/stores';
import { routeHelper, formatTimeZoneToHour } from '@/helpers';
import Switch from '@/components/sharedComponents/Switch.component.vue';

/**
 * @typedef {object} Props
 * @property {import('@/types').ICard[]} cards
 */
/** @type {Props} */
const props = defineProps({
  cards: {
    type: Object,
    default: () => ({}),
  },
});

const lrmStore = useLrmData();
const geolocationStore = useGeolocationData();
const {
  hasFailed: geolocationHasFailed,
  isPrecise: geolocationIsPrecise,
  fullAddress,
  radiusDistance,
} = storeToRefs(geolocationStore);

const text = lrmStore.speciality || routeHelper.getUrlParam('text');

const title = computed(() => {
  if (geolocationHasFailed.value) {
    const currentZone = !fullAddress.value.trim() ? '' : `"${fullAddress.value}"`;
    return `La zone ${currentZone} n'est pas reconnue par le moteur de recherche SAS`;
  }

  let radiusDistanceText = '';
  if (radiusDistance.value < 1) {
    radiusDistanceText = ` dans un rayon de ${(radiusDistance.value * 1000).toFixed(0)} m`;
  } else {
    radiusDistanceText = ` dans un rayon de ${radiusDistance.value.toFixed(0)} km`;
  }

  if (!fullAddress.value) {
    return `Résultats pour la zone ciblée${radiusDistanceText}`;
  }

  return geolocationIsPrecise.value
    ? `Résultats pour l'adresse "${fullAddress.value}"${radiusDistanceText}`
    : `Résultats pour la zone "${fullAddress.value}"${radiusDistanceText}`;
});

const showLocalTimeZoneLabel = computed(() => {
  const currentBrowserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return props.cards.some((card) => (
    card.calculatedTimeZone
    && formatTimeZoneToHour(card.calculatedTimeZone) !== formatTimeZoneToHour(currentBrowserTimezone)
  ));
});

const errorCode = computed(() => (lrmStore.error?.error_code_sas ?? ''));

</script>
