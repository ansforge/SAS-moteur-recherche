<template>
  <component
    :is="actualComponent"
    :cardData
    :mode="miniMap ? 'long' : 'compact'"
    :showOrientationModal
    data-cy="search-card"
    @open-orientation-modal="showOrientationModal = true"
    @close-orientation-modal="showOrientationModal = false"
  >
    <template #header>
      <div class="search-card-header-zone">
        <SearchCardHeader :cardData />
        <SearchCardExtra :cardData />
      </div>
    </template>

    <template #address>
      <div class="search-card-address-zone">
        <!--adress-->
        <div
          class="search-card-doctor-address"
          data-cy="card-address-label"
        >
          <a
            v-if="!cardData.isSOSMedecin"
            href="#"
            :data-details="cardData.locs_field_geolocalisation_latlon"
            :aria-label="`Zoomer sur l\'adresse ${cardData.ss_field_address}`"
            @click.prevent="handleAdressClick(cardData.locs_field_geolocalisation_latlon)"
          >
            {{ cardData.finalAddress }}
          </a>
          <template v-else>
            {{ cardData.finalAddress }}
          </template>
        </div>

        <!--opening && closing hours-->
        <div
          v-if="showOpeningHours"
          class="search-card-opening-time"
        >
          <TimeAccordion
            :cardId="cardData.its_nid"
            :openingHours
            :tz="cardData.ss_sas_timezone"
          />
        </div>
      </div>
    </template>

    <template
      v-if="showAdditionalInfo(cardData)"
      #additional
    >
      <div class="search-card-additional-info-zone">
        <AdditionalInformation
          :additionalInfo="cardData.ss_sas_additional_info"
          :cardId="cardData.its_nid"
          :triggerMode="'viewmore'"
        />
      </div>
    </template>

    <template
      v-if="showCPTSDisabledMsg"
      #cptsDisabledMessage
    >
      <p class="cpts-flux-message">
        L'éditeur du professionnel de santé n'a pas réalisé les travaux pour afficher les créneaux de type CPTS
      </p>
    </template>

    <template #calendar>
      <div class="search-card-calendar-zone">
        <div class="search-card-schedule">
          <SnpCalendar
            :key="`card-calendar-${cardData.its_nid}`"
            :cardData
            :currentIndex="cardIndex"
          />
        </div>
      </div>
    </template>

    <template #phoneNumber="phoneNumberProps">
      <div class="search-card-phone">
        <SafeLink
          v-if="phoneNumberProps.phoneNumber"
          :link="`tel:${phoneNumberProps.phoneNumber}`"
        >
          {{ phoneNumberProps.phoneNumber }}
        </SafeLink>
      </div>
    </template>

    <template
      v-if="showParentBloc(cardData)"
      #parentBloc
    >
      <SearchCardParentBloc :cardData />
    </template>

    <template
      v-if="showSuperNumeraryBtn(cardData)"
      #surnumerary="slotSurnemaryProps"
    >
      <div class="search-card-button search-card-surnumerary-button">
        <button
          type="button"
          class="btn"
          data-cy="supernumerary-button"
          @click="slotSurnemaryProps.emitButtonClick()"
          @mousedown="trackData()"
        >
          Orientation hors disponibilité
        </button>
      </div>
    </template>

    <template
      v-if="showMarketplaceButton(cardData)"
      #marketplace
    >
      <div class="search-card-button search-card-marketplace-button">
        <SafeLink
          class="btn"
          :link="cardData.marketplaceUrl"
        >
          <i
            class="icon-ext-link"
            aria-hidden="true"
          />
          Demande de prise en charge
        </SafeLink>
      </div>
    </template>

    <template
      v-if="cardData.isPrefDoctor"
      #prefDoctor
    >
      <!--preferred Dr-->
      <div class="search-card-preferred-doctor">
        <p>MÉDECIN TRAITANT</p>
      </div>
    </template>
  </component>
</template>

<script setup>
/**
 * The reason this component is written like this is because
 * we need to adapt the layout for a card based on two distinct factors:
 *  - The type of the card - managed by the `<component :is>`)
 *  - The mode (either compact/long) - managed via the slots system inside each child component
 * This system is advantageous because each child can implement specialized treatment if necessary.
 * Although it may introduce some redundancies in the way Polymorph cards are written,
 * the benefits we get from it (mostly in term of flexibility) far outweigh the drawbacks
 */

import { ref, computed } from 'vue';

import _isEmpty from 'lodash.isempty';

import { useSearchCard, useEulerian } from '@/composables';

import AdditionalInformation from '@/components/sharedComponents/AdditionalInformation.component.vue';
import SnpCalendar from '@/components/search/cards/SnpCalendar.component.vue';
import TimeAccordion from '@/components/sharedComponents/TimeAccordion.component.vue';
import SafeLink from '@/components/sharedComponents/SafeLink.component.vue';

import SearchCardParentBloc from '@/components/search/cards/blocs/SearchCardParentBloc.vue';
import SearchCardExtra from '@/components/search/cards/SearchCardExtra.component.vue';
import SearchCardHeader from '@/components/search/cards/SearchCardHeader.component.vue';

import SearchCardPolymorph from '@/components/search/cards/SearchCardPolymorph.vue';
import SearchCardPolymorphCpts from '@/components/search/cards/SearchCardPolymorphCpts.vue';
import SearchCardPolymorphMsp from '@/components/search/cards/SearchCardPolymorphMsp.vue';

import { parseCoordinates } from '@/helpers';

import { useTracking } from '@/stores';

/**
 * @typedef {object} Props
 * @property {import('@/types').ICard} cardData
 * @property {number} cardIndex
 * @property {boolean} miniMap
 */
/** @type {Props} */
const props = defineProps({
  cardData: {
    type: Object,
    default: () => ({}),
  },
  cardIndex: {
    type: Number,
    default: 0,
  },
  miniMap: {
    type: Boolean,
    default: false,
  },
});

const {
  showAdditionalInfo,
  showMarketplaceButton,
  showParentBloc,
  showSuperNumeraryBtn
} = useSearchCard();

const showOrientationModal = ref(false);

const actualComponent = computed(() => {
  switch (props.cardData.type) {
    case 'cpts': return SearchCardPolymorphCpts;
    case 'msp': return SearchCardPolymorphMsp;
    default: return SearchCardPolymorph;
  }
});

/**
 * Send coordinates event to center the map on
 * @param {number} lat
 * @param {number} lng
 */
 const flyMeToLocation = (lat, lng) => {
  const event = new CustomEvent('map::askFlyTo', {
    detail: {
      coords: { lat, lng },
    },
  });
  document.dispatchEvent(event);
};

/**
 * get fly to animation for a given marker
 * @param {string} location - A string of the form `latitude,longitude`
 */
function handleAdressClick(location) {
  const [lat, lng] = parseCoordinates(location);
  flyMeToLocation(lat, lng);
}

function groupHoursByDayOftheWeek(hoursOfOperations = []) {
  return hoursOfOperations.reduce((acc, curr) => {
    if (!acc[curr.day]) {
      acc[curr.day] = [];
    }

    acc[curr.day].push({ openingHour: curr.openingHour, closingHour: curr.closingHour });
    return acc;
  }, {});
}

const openingHours = computed(() => {
  if (
    props.cardData.bs_sas_is_interfaced
    && props.cardData.isSOSMedecin
  ) {
    return groupHoursByDayOftheWeek(props.cardData.hoursOfOperations);
  }

  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const hoursToParse = props.cardData?.scheduleData?.horaireTraite?.flat() ?? [];

  return groupHoursByDayOftheWeek(
    hoursToParse.map((item) => {
      const [day, openingHour, closingHour] = item.split('|');

      return {
          day: days[day],
          openingHour: `${openingHour.substr(0, openingHour.length - 2)}:${openingHour.substr(-2)}:00`,
          closingHour: `${closingHour.substr(0, closingHour.length - 2)}:${closingHour.substr(-2)}:00`,
      };
    }),
  );
});
const showOpeningHours = computed(() => !_isEmpty(openingHours.value));

// #region Tracking
const trackingStore = useTracking();

const {
  addTrackingData,
  sendDataToEulerian,
} = useEulerian();

function trackData() {
  addTrackingData('actionname', 'click_Resultat_de_recherche');
  addTrackingData('actionlabel', `click,${trackingStore.get('search_location')},${trackingStore.get('search_terms')},adresser_un_patient_hors_disponibilite`);

  sendDataToEulerian(true, ['pagination']);
}
// #endregion

const showCPTSDisabledMsg = computed(() => (
  props.cardData.isAggreg
  && props.cardData.isCPTS
  && props.cardData.isCptsFluxDisabled
));

</script>
