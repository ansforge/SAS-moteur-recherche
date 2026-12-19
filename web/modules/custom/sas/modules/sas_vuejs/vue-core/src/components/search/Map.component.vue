<template>
  <div class="search-map">
    <div class="map-wrapper">
      <button
        class="relaunch-search show-btn"
        type="button"
        @click.prevent="researchInBounds"
      >
        Rechercher sur cette zone
      </button>

      <div
        :id="mapId"
        ref="map"
        class="mapbox-container"
      />
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  nextTick,
  toRef,
  useTemplateRef,
} from 'vue';
import { storeToRefs } from 'pinia';

import {
  useEulerian,
  useEventListener,
  useLeafletMap,
  useSearchLeafletMap,
} from '@/composables';

import {
  useTracking,
  useUserData,
  useGeolocationData,
} from '@/stores';

/**
 * @typedef {Object} Props
 * @property {string} mapId
 * @property {import('@/types').ICard[]} pins
 * @property {string[]} emphasizedPinsId
 */

 /** @type {Props} */
const props = defineProps({
  mapId: {
    type: String,
    default: 'mapbox_sas_vuejs',
  },
  pins: {
    type: Array,
    default: () => ([]),
  },
  emphasizedPinsId: {
    type: Array,
    default: () => ([]),
  }
});

const emit = defineEmits([
  'map:research-in-bounds',
  'marker:hovered',
  'marker:clicked',
]);

const userDataStore = useUserData();
const currentUser = computed(() => userDataStore.currentUser);

const geolocationStore = useGeolocationData();
const {
  geolocation,
  hasFailed: geolocationHasFailed,
  isPrecise: geolocationIsPrecise,
} = storeToRefs(geolocationStore);

/** @type {import('vue').Ref<import('leaflet').Map | null>} */
const currentMap = ref(null);

/** @type {Readonly<import('vue').ShallowRef<HTMLDivElement>>} */
const mapEl = useTemplateRef('map');

const {
  drawBluePoint,
  deleteBluePoint,
  drawCircleInMap,
  fitCircleInMap,
  getLayer,
} = useLeafletMap({
  L: window.L,
  map: currentMap,
});

const {
  setMarkerHighlight,
} = useSearchLeafletMap({
  L: window.L,
  map: currentMap,
  mapElement: mapEl,
  pins: toRef(() => props.pins),
  emphasizedPinsId: toRef(() => props.emphasizedPinsId),
  emit,
});

/**
 * Fit the viewport to contain the currently drawn circle. Do nothing if no circle have been drawn yet
 * @param {number} padding
 */
const fitBoundsToCircle = (padding = 30) => {
  const circleLayer = getLayer('circle');

  if (!circleLayer) {
    console.error("Can't find circle layer");
    return false;
  }

  currentMap.value.fitBounds(circleLayer.getBounds(), { padding: [padding, padding] });
  return true;
};

/**
 * draw map with initial config
 * @param {import('leaflet')} L
 * @param {string | HTMLElement} anchor
 */
const init = (L, anchor) => {
  const { apiKey, tileUrl } = window.drupalSettings?.sas_vuejs?.parameters?.maptiler_settings || {};

  if (!apiKey) {
    console.error('MapTiler API key is missing');
  }

  const map = L.map(anchor, {
    zoomControl: false,
    wheelPxPerZoomLevel: 150,
    zoomDelta: 0.9,
    zoomSnap: 0,
  });
  new L.Control.Zoom({ position: 'topright' }).addTo(map);

  map.on('load', () => {
    map.invalidateSize();

    window.ResizeSensor(mapEl.value, () => {
      map.invalidateSize();
    });
  });

  /**
   * @see https://stackoverflow.com/a/78573401
   */
  L.Marker.prototype._animateZoom = function (opt) {
    if (!this._map) {
      return;
    };
    const pos = this._map._latLngToNewLayerPoint(this._latlng, opt.zoom, opt.center).round();
    this._setPos(pos);
  };

  /**
   * zoom on France if geolocation has failed
   */
  const centerPoint = geolocationHasFailed.value
    ? [46.5286, 2.4389]
    : [geolocation.value.latitude, geolocation.value.longitude];

  map.setView(centerPoint, 6);

  L.tileLayer(`${tileUrl}?key=${apiKey}`, {
    tileSize: 512,
    zoomOffset: -1,
    minZoom: 1,
    maxZoom: 22,
    attribution: '\u003ca href="https://www.maptiler.com/copyright/" target="_blank"\u003e\u0026copy; MapTiler\u003c/a\u003e '
               + '\u003ca href="https://www.openstreetmap.org/copyright" target="_blank"\u003e\u0026copy; OpenStreetMap contributors\u003c/a\u003e',
    crossOrigin: true,
  }).addTo(map);

  currentMap.value = map;
};

// init map on component mount
onMounted(async () => {
  await nextTick();
  init(window.L, mapEl.value);
});

useEventListener({
  eventName: 'map::askFlyTo',
  handler: flyToMarker,
});

// #region Tracking

const trackingStore = useTracking();

const {
  addTrackingData,
  sendDataToEulerian,
} = useEulerian();

function trackData() {
  addTrackingData('actionname', 'click_Resultat_de_recherche');
  addTrackingData('actionlabel', `click,${trackingStore.get('search_location')},${trackingStore.get('search_terms')},relancer_la_recherche`);

  sendDataToEulerian(true);
}

// #endregion

/**
 * emit current bounds on relaunch search btn click
 */
function researchInBounds() {
  const { latitude, longitude, radius } = fitCircleInMap();

  trackData();
  emit('map:research-in-bounds', { latitude, longitude, radius });
}

/**
 * zoom into given marker on map
 */
function flyToMarker(event) {
  if (!event?.detail) return;

  currentMap.value.flyTo(
    event.detail?.coords,
    15,
    {
      animate: true,
      duration: 0.5,
      easeLinearity: 0.1,
    },
  );
}

watch([geolocation, currentUser, currentMap], async () => {
  // If the user isn't authorized or if the search isn't a precise one, do nothing
  if (!currentUser.value.isRegulator || !geolocationIsPrecise.value) return;

  drawBluePoint({
    latitude: geolocation.value.latitude,
    longitude: geolocation.value.longitude,
    streetLabel: geolocationStore.streetLabel,
    cityLabel: geolocationStore.cityLabel,
  });
});

defineExpose({
  // Actions
  deleteBluePoint,
  drawCircleInMap,
  fitBoundsToCircle,

  // Composables
  setMarkerHighlight,
});

</script>
