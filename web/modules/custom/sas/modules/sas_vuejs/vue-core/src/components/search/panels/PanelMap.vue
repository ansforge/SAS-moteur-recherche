<template>
  <!-- itinerary -->
  <div
    v-if="distance && duration"
    class="card-panel-item card-panel-itinerary"
  >
    <span class="itinerary-label">Itinéraire</span>

    <!-- infos -->
    <div class="itinerary-content">
      <i
        class="sas-icon sas-icon-directions_car"
        aria-label="Itinéraire le plus rapide en voiture"
      />

      <div class="itinerary-infos">
        <p>Distance estimée : {{ distance }}</p>
        <p>Temps de trajet estimé : {{ duration }}</p>
      </div>
    </div>
  </div>

  <!-- map -->
  <div class="card-panel-item card-panel-map">
    <SkeletonComponent
      v-if="isMapLoading"
      :height="'450px'"
    />

    <div
      id="searchCardPanelMap"
      ref="panelMap"
      class="card-panel-item card-panel-mapbox-container mapbox-container"
      :style="{ visibility: isMapLoading ? 'hidden' : 'visible' }"
    />
  </div>
</template>

<script setup>
import {
  defineProps,
  useTemplateRef,
  ref,
  onMounted,
} from 'vue';

import { parseCoordinates } from '@/helpers';

import { ItineraryService } from '@/services';

import SkeletonComponent from '@/components/sharedComponents/Skeleton/Skeleton.component.vue';

/**
 * @typedef {Object} Props
 * @property {import('@/types').ICard} cardData
 */
/** @type {Props} */
const props = defineProps({
  card: {
    type: Object,
    default: () => ({}),
  },
  routeColor: {
    type: String,
    default: '#3388ff',
  },
  routeWeight: {
    type: Number,
    default: 3,
  },
});

/** @type {Readonly<import('vue').ShallowRef<HTMLDivElement>>} */
const mapEl = useTemplateRef('panelMap');

/** @type {import('vue').Ref<import('leaflet').Map | null>} */
const mapInstance = ref(null);
const distance = ref(0);
const duration = ref(0);

/**
 * draw map with initial config
 * @param {import('leaflet')} L
 * @param {string | HTMLElement} anchor
 */
const initMiniMap = (L, anchor) => {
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
  mapInstance.value = map;
  new L.Control.Zoom({ position: 'topright' }).addTo(map);

  map.on('load', () => {
    map.invalidateSize();

    window.ResizeSensor(mapEl.value, () => {
      map.invalidateSize();
    });
  });

  L.tileLayer(`${tileUrl}?key=${apiKey}`, {
    tileSize: 512,
    zoomOffset: -1,
    minZoom: 1,
    maxZoom: 22,
    attribution: '\u003ca href="https://www.maptiler.com/copyright/" target="_blank"\u003e\u0026copy; MapTiler\u003c/a\u003e '
               + '\u003ca href="https://www.openstreetmap.org/copyright" target="_blank"\u003e\u0026copy; OpenStreetMap contributors\u003c/a\u003e',
    crossOrigin: true,
  }).addTo(map);
};

/**
 * @param {import('leaflet')} L
 * @param {import('leaflet').Map} map
 * @param {[number, number]} coordinates [lat, lng]
 */
const drawCardPin = (L, map, coordinates) => {
  /**
   * 1 => icon asip-icon asip-icon-hospital
   * 2 => icon asip-icon asip-icon-stethoscope
   * 3 => icon asip-icon asip-icon-pharmacie
   */
  const healthOfferToIconMap = new Map([
    ['entite_geographique', 1],
    ['health_institution', 1],
    ['care_deals', 1],
    ['professionnel_de_sante', 2],
    ['service_de_sante', 3],
    ['finess_institution', 3],
  ]);

  const markerIcon = healthOfferToIconMap.get(props.card?.ss_type || '') || 2;
  const markerClass = `marker-single-position${props.card?.isPrefDoctor ? '-preferred-doctor' : ''}`;

  const icon = L.divIcon({
    html: `<div class="leaflet-custom-marker ${markerClass}" data-icon="${markerIcon}"></div>`,
    // Note: Needed to tell Leaflet that it shouldn't try to handle the icon size itself
    iconSize: null,
  });

  L.marker(coordinates, { icon }).addTo(map);
};

const isMapLoading = ref(true);
onMounted(async () => {
  isMapLoading.value = true;
  initMiniMap(window.L, mapEl.value);

  const map = mapInstance.value;
  const coordinates = parseCoordinates(props.card.locs_field_geolocalisation_latlon);
  const centerPoint = coordinates.length ? coordinates : [46.5286, 2.4389];

  drawCardPin(window.L, map, centerPoint);

  const startPoint = window.drupalSettings?.sas_vuejs?.parameters?.location
    || { latitude: 46.5286, longitude: 2.4389 };

  /**
   * get the itinerary and place it on the map
   */
  try {
    const res = await ItineraryService.getItinerary(
      `${startPoint.longitude},${startPoint.latitude}`,
      `${centerPoint[1]},${centerPoint[0]}`,
      'car',
    );

    const geoJson = res?.geometry ?? null;
    if (
      geoJson
      && geoJson.coordinates?.length > 2
    ) {
      // adding route layer
      const routeLayer = window.L.geoJSON(geoJson, {
        style: { color: props.routeColor, weight: props.routeWeight },
      }).addTo(map);

      // adjust the map view
      map.fitBounds(routeLayer.getBounds(), { padding: [40, 40] });

      // add a white circle for the starting point to make it visible
      const [startLng, startLat] = geoJson.coordinates[0];
      window.L.circleMarker(
        [startLat, startLng],
        { radius: 6, color: props.routeColor, fillColor: '#fff', fillOpacity: 1, weight: 2 },
      ).addTo(map);

      duration.value = formatDuration(res.duration);
      distance.value = formatDistance(res.distance);
    } else {
      map.setView(centerPoint, 17);
    }
  } catch {
    map.setView(centerPoint, 17);
  }
  isMapLoading.value = false;
});

function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = (seconds % 60).toFixed(0);

  return [
    hrs > 0 ? `${hrs}h` : '',
    mins > 0 || hrs > 0 ? `${mins}min` : '',
    `${secs}s`,
  ].filter(Boolean).join(' ');
}

function formatDistance(m) {
  return m < 1000 ? `${m}m` : `${(m / 1000).toPrecision(2)} Km`;
}
</script>
