<template>
  <div class="search-page-container">
    <SearchHeader
      :cards="csm.currentDeckCards.value"
    />

    <template v-if="!geolocationHasFailed">
      <FiltersPane
        v-if="searchMode === SEARCH_MODE.DEFAULT && csc === DEFAULT_SEARCH_ID"
        :filters="csm.transformedFilters.value"
        :appliedFilters="csm.currentAppliedFilters.value"
        @filters:apply="applyFilters"
      >
        <template #slider>
          <Slider
            v-if="showSlider"
            v-model="sliderValue"
            label="Rayon"
            small
            suffix="km"
            :min="SLIDER_MIN"
            :max="SLIDER_MAX"
            @input:released="sliderMoved"
          />
        </template>
      </FiltersPane>

      <ClusterBanner
        v-if="weAreInACluster"
        @return-to-list="goBackToDefaultSearch"
      >
        <Switch
          :current="searchMode"
          :cases="[
            {
              id: SEARCH_MODE.CLUSTER,
              value: `Résultats à l'adresse`,
            },
            {
              id: SEARCH_MODE.DEFAULT,
              value: `Résultats pour`,
            },
          ]"
        >
          <template #default="props">
            {{ props.case.value }} : <span> {{ clusterLabel }} </span>
          </template>
        </Switch>
      </ClusterBanner>

      <TheLegend />
    </template>

    <div
      id="search-results"
      class="search-results"
      :class="{ 'mini-map': isMiniMap }"
      aria-live="polite"
    >
      <SearchCardList
        :cardList="csm.cardsToDisplay.value"
        :show="showOptions"
        :miniMap="isMiniMap"
        @card:hovered="onCardHover"
        @search:switch-to-lvl-2="() => checkLvl2Filter()"
      >
        <template #pagination>
          <Pagination
            v-if="showPagination"
            :adapter="SearchPaginationAdapter"
            :actions="csm.pageActions"
            :currentLotNumber="csm.currentLotNumber.value"
            :numberOfLots="csm.numberOfLots.value"
            @go-to-lot="scrollToTop"
          />
        </template>
      </SearchCardList>

      <Map
        ref="map"
        v-model="isMiniMap"
        :pins="csm.currentDeckCards.value"
        :emphasizedPinsId="csm.currentDeckLot.value"
        @map:research-in-bounds="relaunchSearch"
        @marker:clicked="onMarkerClick"
      />
    </div>

    <SearchCardPanel ref="panel" />
  </div>
</template>

<script setup>
import _isEmpty from 'lodash.isempty';

import { storeToRefs } from 'pinia';

import {
  computed,
  nextTick,
  onMounted,
  provide,
  readonly,
  ref,
  shallowReactive,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue';

import ClusterBanner from '@/components/search/ClusterBanner.component.vue';
import FiltersPane from '@/components/search/filters/FiltersPane.component.vue';
import Map from '@/components/search/Map.component.vue';
import Pagination from '@/components/shared/Pagination.vue';
import RadioGroup from '@/components/shared/RadioGroup.vue';
import SearchHeader from '@/components/search/SearchHeader.component.vue';
import SearchCardList from '@/components/search/SearchCardList.vue';
import Slider from '@/components/shared/Slider.vue';
import Switch from '@/components/sharedComponents/Switch.component.vue';
import TheLegend from '@/components/search/TheLegend.component.vue';
import SearchCardPanel from '@/components/search/panels/SearchCardPanel.vue';

import {
  useSearchPanel,
  useSpecialSearch,
  useCypressEvents,
  useEulerian,
  useScroll,
  useSearchFactory,
  DEFAULT_SEARCH_ID,
} from '@/composables';

import {
  useSearchActions,
  useSearchMapCluster,
  useSearchLeafletPage,
} from './composables';

import {
  NODE_TYPES,
  SEARCH_MODE,
  SEARCH_STATUS,
  SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS,
} from '@/const';

import {
  onlyPermittedFilters,
  resetFiltersWithExpected,
} from '@/helpers';

import { SearchPaginationAdapter } from '@/models';

import {
  useGeolocationData,
  useTracking,
  useUserData,
} from '@/stores';

import { LrmService } from '@/services';
import { clamp } from '@vueuse/core';

/**
* To have an overview of the search logic, check this diagram:
* https://kleegroup.atlassian.net/wiki/spaces/SAS/pages/279576998/Algorithme+de+recherche
*/

const { scrollToTop } = useScroll();

// #region Store
const geolocationStore = useGeolocationData();
const {
  geolocation,
  hasFailed: geolocationHasFailed,
} = storeToRefs(geolocationStore);
const userStore = useUserData();
// #endregion

// #region Searches

useSearchPanel('panel');

const searchMode = ref(SEARCH_MODE.DEFAULT);

const { buildNativeSearch } = useSearchFactory();

const searches = shallowReactive([
  buildNativeSearch(true),
]);

/**
 * The current search manager.
 *
 * We must unshift a new SearchManager inside the reactive searches array if we want to make it the new current
 */
const csm = computed(() => searches[0]?.manager);

/**
 * Should be called `withSlotOnly` I guess
 */
const withSlot = computed(() => (
  csm.value.currentAppliedFilters.value?.health_offers?.length === 1
  && csm.value.currentAppliedFilters.value?.health_offers[0] === 'lvl1'
));
provide('withSlot', readonly(withSlot));

const checkLvl2Filter = () => {
  csm.value.currentAppliedFilters.value = resetFiltersWithExpected({
    actual: csm.value.currentAppliedFilters.value,
    expected: SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS.lvl2,
    whitelist: searches[0].impactingFilterFamilies
  });
};

/**
 * To be used wisely. Here it is for each nested <Slot>'s modal to have direct access to the collection
 * It's not secure as each sub component has the ability to mess with the collection,
 * but it's the easiest solution we have now
 */
provide('collectionId', csm.value.collectionId);

/**
 * The current search context
 */
const csc = computed(() => searches[0]?.blueprintId);
/**
 * Because some cards must look different depending on the context
 */
provide('searchContext', csc);

const weAreInACluster = computed(() => (
  searches[0]?.blueprintId !== DEFAULT_SEARCH_ID
  || searchMode.value !== SEARCH_MODE.DEFAULT));

const {
  clusterLabel,
  clusterCoordinates,
  enterMapCluster,
  leaveMapCluster,
} = useSearchMapCluster({ csm, mode: searchMode });

/** @type {Readonly<import('vue').ShallowRef<HTMLDivElement>>} */
const map = useTemplateRef('map');

const {
  drawTheSearchCircleOnMap,
  goBackToDefaultSearch,
  initialize,
  relaunchSearch,
  resetAppliedFiltersFromSearch,
} = useSearchActions({
  csm, searches, map, mode: searchMode, clusterCoordinates,
}, { leaveMapCluster });

for (const node in NODE_TYPES) {
  useSpecialSearch({
    csm,
    searches,
    withSlot,
    clusterCoordinates,
    nodeType: NODE_TYPES[node],
  }, { leaveMapCluster });
}

watch(() => searches.length, (newLength, oldLength) => {
  if (newLength > oldLength) {
    // When a new search is unshifted, we provide new default filters
    resetAppliedFiltersFromSearch(searches[0]);
  }
}, { immediate: true });

// #endregion

// #region Slider
const SLIDER_MIN = 1;
const SLIDER_MAX = 100;
const sliderValue = ref(geolocation.value?.defaultRadius ?? 1);
watch(geolocation, () => {
  const { defaultRadius } = geolocation.value || {};

  if (!defaultRadius) {
    // Geolocation likely failed
    return;
  }

  sliderValue.value = clamp(defaultRadius, SLIDER_MIN, SLIDER_MAX).toFixed();
});

const sliderMoved = (value) => {
  if (value === geolocation.value.defaultRadius) {
    // The user has not moved the slider (or returned to the current value while moving it)
    return;
  };
  relaunchSearch({ radius: value }, { boundMapToCircle: true });
};

// lazy way to know that the first initialization is done
const showSlider = computed(() => !_isEmpty(userStore.currentUser));
// #endregion

// #region Display

const showPagination = computed(() => (csm.value.numberOfLots?.value > 1));
const showLoader = computed(() => !geolocationHasFailed.value
  && (csm.value.currentStatus?.value === SEARCH_STATUS.LOADING
    || csm.value.currentStatus?.value === SEARCH_STATUS.NOT_STARTED)
  && csm.value.currentDeckLot.value.length < csm.value.numberOfCardPerPage
);
const showEndOfSearchMessage = computed(() => (
  csm.value.currentStatus.value === SEARCH_STATUS.FINISHED
    && csm.value.currentLotNumber.value === csm.value.numberOfLots.value
    && withSlot.value
));
const showNoResult = computed(() => (
  geolocationHasFailed.value ||
  (
    csm.value.currentDeck.value.length === 0
    && csm.value.currentStatus.value === SEARCH_STATUS.FINISHED
    && onlyPermittedFilters({
      actual: searches[0].manager.currentAppliedFilters.value,
      permittedFamilies: searches[0].impactingFilterFamilies,
    })
  )
));

const showOptions = computed(() => ({
  showLoader: showLoader.value,
  loaderMessage: 'Recherche de l’offre de soins disponible',
  showEndOfSearchMessage: showEndOfSearchMessage.value,
  showNoResult: showNoResult.value,
}));

// #endregion

// #region Setup

onMounted(async () => {
  if (geolocationHasFailed.value) {
    console.warn('Geolocation has failed');
    csm.value.currentStatus.value = SEARCH_STATUS.FINISHED;

    LrmService.trackingLrmGeolocationFailed();

    return;
  }

  nextTick(() => {
    drawTheSearchCircleOnMap();
    map.value.fitBoundsToCircle();
  });

  await initialize();
});

// #endregion

// #region Leaflet

const isMiniMap = ref(false);

const { onCardHover, onMarkerClick } = useSearchLeafletPage({ csm, map }, { enterMapCluster });

// #endregion

// #region Actions

/**
 * @param {Object.<string, string[]>} filtersToApply
 */
const applyFilters = (filtersToApply) => {
  csm.value.currentAppliedFilters.value = filtersToApply;
};

// #endregion

// #region Tracking/Automation

const trackingStore = useTracking();

const { addTrackingData, sendDataToEulerian } = useEulerian();
watchEffect(() => {
  addTrackingData('pagination', csm.value.currentLotNumber.value);
});

watch(withSlot, (newWithSlot) => {
  addTrackingData('search_level', newWithSlot ? 'créneau_dispo' : 'creneau_en_sus_des_disponibilites');

  if (!newWithSlot) {
    addTrackingData('actionname', 'click_Resultat_de_recherche');
    addTrackingData('actionlabel', `click,${trackingStore.get('search_location')},${trackingStore.get('search_terms')},creneaux_en_sus_des_disponibilites`);
    sendDataToEulerian(true);
  }
});

useCypressEvents({ searches });

// #endregion
</script>
