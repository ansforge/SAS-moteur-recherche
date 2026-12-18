import {
  computed, watch, toRaw, nextTick, onMounted, onUnmounted,
} from 'vue';
import _isEmpty from 'lodash.isempty';

import { parseCoordinates } from '@/helpers';

import { useUserData } from '@/stores';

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

/**
 * get icon type from health offer type
 * @param {string} healthOffer
 * @returns {number}
 */
function getIconTypeFromHealthOffer(healthOffer) {
  return healthOfferToIconMap.get(healthOffer) || 2;
}

const CLUSTER_ID_SEPARATOR = '-';

/**
 * @disclaimer This composable should be used only once per leaflet map.
 *
 * This composable is responsible of:
 *
 * - handling a layer group of markers for a given leaflet map
 * - displaying the correct pins on the map in sync with the `pins` given as parameter
 * - handling the pins to make bigger on the map in sync with the `emphasizedPinsId`
 * - managing the different map events related to the pins
 * - emmiting the appropriate Vue events on user interaction
 *
 * Some specification to keep in mind:
 * - A pin is considered `active` when its DOM Element receives the `.active` class
 * - A pin with the `.highlighted` class gets a border around it
 *
 * @param {object} _
 * @param {import('leaflet')} _.L
 * @param {import('vue').Ref<import('leaflet').Map>} _.map
 * @param {import('vue').Ref<HTMLElement>} _.mapElement
 * @param {Readonly<import('vue').Ref<import('@/types').ICard[]>>} _.pins - An immutable array of all the cards that we want to display as pins on the map
 * @param {Readonly<import('vue').Ref<string[]>>} _.emphasizedPinsId - An immutable array of all the card pins to emphasize on the map
 * @param {*} _.emit - Vue's emit
 */
export const useSearchLeafletMap = ({
  L, map, mapElement, pins, emphasizedPinsId, emit,
}) => {
  const userDataStore = useUserData();
  const currentUser = computed(() => userDataStore.currentUser);

  const markerLayerGroup = L.layerGroup();

  // #region Events

  onMounted(async () => {
    await nextTick();
    mapElement.value.addEventListener('click', onMapClick);
    mapElement.value.addEventListener('mouseover', onMapHover);
  });

  onUnmounted(() => {
    mapElement.value.removeEventListener('click', onMapClick);
    mapElement.value.removeEventListener('mouseover', onMapHover);
  });

  let hoverTimeoutId = null;
  let currentActiveMarkerLayer = null;

  const onMapHover = (event) => {
    clearTimeout(hoverTimeoutId);

    const { target } = event;

    if (target.dataset.markerId) {
      const markerLayer = markerLayerGroup.getLayer(target.dataset.leafletId);
      if (!markerLayer) return;

      if (target === currentActiveMarkerLayer?._icon) {
        // We're trying to re-open the same marker on hover, so we don't do anything
        return;
      }

      hoverTimeoutId = setTimeout(() => {
        if (currentActiveMarkerLayer?._icon) {
          currentActiveMarkerLayer.closePopup();
          currentActiveMarkerLayer._icon.classList.remove('active');
        }
        markerLayer.openPopup();
        currentActiveMarkerLayer = markerLayer;
      }, 500);
      emit('marker:hovered', parseInt(target.dataset.markerId, 10), true);
    } else if (currentActiveMarkerLayer?._icon && !currentActiveMarkerLayer._icon.classList.contains('active')) {
      currentActiveMarkerLayer.closePopup();
      currentActiveMarkerLayer = null;
    }
  };

  const onMapClick = (event) => {
    clearTimeout(hoverTimeoutId);

    const { target } = event;

    if (!target.dataset.markerId) {
      // Used to clean the active card in the parent component
      mapElement.value.querySelectorAll('.leaflet-custom-marker').forEach((markerEl) => markerEl.classList.remove('active'));
      currentActiveMarkerLayer = null;
      emit('marker:clicked', NaN);
      return;
    }

    mapElement.value.querySelectorAll('.leaflet-custom-marker').forEach((markerEl) => {
      if (markerEl.dataset.markerId === target.dataset.markerId) return;
      markerEl.classList.remove('active');
    });

    // We've clicked on a cluster marker
    if (target.dataset.markerId.includes(CLUSTER_ID_SEPARATOR)) {
      emit('marker:clicked', { coordinates: target.dataset.coordinates });
      return;
    }

    const markerLayer = markerLayerGroup.getLayer(target.dataset.leafletId);
    if (!markerLayer) return;

    if (!target.classList.contains('active')) {
      target.classList.add('active');
      currentActiveMarkerLayer = markerLayer;
      markerLayer.openPopup();
    } else {
      markerLayer.closePopup();
    }

    emit('marker:clicked', { id: target.dataset.markerId });
  };

  // #endregion

  // #region Watchers

  /**
   * Initialize the map search settings
   */
  watch(map, (newMap) => {
    // Explanation for why we need toRaw() here: https://stackoverflow.com/a/73588115
    markerLayerGroup.addTo(toRaw(newMap));

    newMap.on('popupclose', (e) => {
      const relatedMarker = e.popup?._source?._icon;
      if (!relatedMarker) return;

      relatedMarker.classList.remove('active');
    });
  }, { once: true });

  watch(pins, (newPins) => {
    // If the map is not ready, do nothing
    if (_isEmpty(map.value)) return;

    markerLayerGroup.clearLayers();

    if (newPins.length) {
      _updateCurrentMarkers(newPins);
    }
  });

  /**
   * Manage which marker should be emphasized on the map
   */
  watch(emphasizedPinsId, (newEmphasizedPinsId) => {
    const markers = mapElement.value?.querySelectorAll('.leaflet-custom-marker');
    if (!markers) return;

    markers.forEach((marker) => {
      marker.classList.remove('emphasized');

      if (
        marker.dataset.markerId
        && newEmphasizedPinsId.includes(marker.dataset.markerId)
      ) {
        marker.classList.add('emphasized');
        return;
      }

      if (marker.dataset.markerId?.includes(CLUSTER_ID_SEPARATOR)) {
        const clusterIds = marker.dataset.markerId.split(CLUSTER_ID_SEPARATOR);

        if (newEmphasizedPinsId.some((id) => clusterIds.includes(id))) {
          marker.classList.add('emphasized');
        }
      }
    });
  });

  // #endregion

  // #region Actions

  /**
   * Group cards by their coordinates
   * @param {import('@/types').ICard[]} cards
   * @returns {Object.<string, import('@/types').ICard[]>}
   */
  const _groupCardsByCoords = (cards) => {
    const groupByCoords = {};
    for (const card of cards) {
      if (!card.locs_field_geolocalisation_latlon) continue;
      if (!groupByCoords[card.locs_field_geolocalisation_latlon]) {
        groupByCoords[card.locs_field_geolocalisation_latlon] = [];
      }
      groupByCoords[card.locs_field_geolocalisation_latlon].push(card);
    }
    return groupByCoords;
  };

  /**
   * update current list of markers and clusters
   * @param {import('@/types').ICard[]} cards
   */
  function _updateCurrentMarkers(cards = []) {
    const cardsByCoords = _groupCardsByCoords(cards);

    // Then we create a marker for every latlng couple
    for (const coordinates in cardsByCoords) {
      if (!Object.hasOwn(cardsByCoords, coordinates)) continue;

      const marker = _computeMarkerDetails(cardsByCoords[coordinates], coordinates);
      if (!marker) continue;

      _createMarkerScaffold(marker);
    }
  }

  /**
   * @param {number} id
   * @param {boolean} state
   */
  const setMarkerHighlight = (id, state) => {
    const listMarkers = [...mapElement.value.querySelectorAll('.leaflet-custom-marker')];

    const marker = listMarkers.find((m) => parseInt(m.dataset.markerId, 10) === id);
    if (!marker) return;

    // We do not highlight clusters pins
    if (marker.dataset.markerId.includes(CLUSTER_ID_SEPARATOR)) return;

    if (state) {
      marker.classList.add('highlighted');
    } else {
      marker.classList.remove('highlighted');
    }
  };

  // #endregion

  // #region Factories

  /**
   * Create a generic marker with a static icon and appropriate coordinates.
   * It gets added to the `markerLayerGroup`
   * @param {import('@/types').Marker} marker
   * @returns {L.Marker}
   */
  const _createMarkerScaffold = (marker) => {
    const icon = L.divIcon({
      className: `leaflet-custom-marker ${marker.class}`,
      // Note: Needed to tell Leaflet that it shouldn't try to handle the icon size itself
      iconSize: null,
    });

    const markerLayer = L.marker(marker.coordinates, { icon }).addTo(markerLayerGroup);

    markerLayer._icon.dataset.leafletId = markerLayer._leaflet_id;
    markerLayer._icon.dataset.markerId = marker.properties.id;
    markerLayer._icon.dataset.coordinates = marker.coordinates.join(',');

    if (marker.properties.icon) {
      markerLayer._icon.dataset.icon = marker.properties.icon;
    }

    if (!marker.properties.id.includes(CLUSTER_ID_SEPARATOR)) {
      const matchingCard = pins.value.find((card) => card.its_nid.toString() === marker.properties.id);
      const popup = L.popup({
        maxWidth: 250,
        closeButton: false,
      }).setContent(createMarkerPopupInnerHtml(matchingCard, { userIsRegulator: currentUser.value.isRegulator }));

      markerLayer.bindPopup(popup).off('click');
    }

    return markerLayer;
  };

  // #endregion

  return {
    setMarkerHighlight,
  };
};

/**
 * Compute marker details. Returns `null` if we should not create a marker
 * @param {import('@/types').Card[]} cardsAtLocation
 * @param {string} location
 * @returns {import('@/types').Marker | null}
 */
const _computeMarkerDetails = (cardsAtLocation, location) => {
  const isCluster = cardsAtLocation.length > 1;
  const markerId = isCluster
    ? cardsAtLocation.map((card) => card.its_nid).join(CLUSTER_ID_SEPARATOR)
    : cardsAtLocation[0]?.its_nid.toString();

  /** @type {import('@/types').Marker} */
  const marker = {
    coordinates: parseCoordinates(location),
    properties: {
      icon: getIconTypeFromHealthOffer(cardsAtLocation[0]?.ss_type || ''),
      id: markerId,
    },
    class: _computeMarkerClass(cardsAtLocation),
    isCluster,
  };

  return marker;
};

/**
 * This function holds the logic to compute the marker class
 * @param {import('@/types').Card[]} cards
 * @returns {string}
 */
const _computeMarkerClass = (cards) => {
  if (cards[0]?.isPrefDoctor) {
    return 'marker-single-position-preferred-doctor';
  }

  let classBasedOnAvailability = 'marker-single-position';
  for (const card of cards) {
    if (card.slotList.today.length) {
      return 'marker-single-position-current';
    }

    if (card.slotList.tomorrow.length || card.slotList.afterTomorrow.length) {
      classBasedOnAvailability = 'marker-single-position-soon';
    }
  }
  return classBasedOnAvailability;
};

/**
 * @param {import('@/types').ICard} card
 * @returns {string} the HTML representation of the popup
 */
const createMarkerPopupInnerHtml = (card, { userIsRegulator = false }) => {
  if (!card) return '';

  const namePs = card?.tm_X3b_und_title;
  let titlesPs = card?.tm_X3b_und_field_profession_name?.join(' ') || card?.sm_establishment_type_names;

  if (card?.tm_X3b_und_establishment_type_names?.length) {
    const hasPharmacie = card.tm_X3b_und_establishment_type_names.some((el) => (el.toLowerCase() === 'pharmacie'));

    titlesPs = hasPharmacie
      ? 'Pharmacie'
      : card?.tm_X3b_und_establishment_type_names[0];
  }

  const templateTitlePs = titlesPs
    ? `<div class="subtitle">${titlesPs}</div>`
    : '';

  const phoneNumber = card?.finalPhoneNumber;
  const templatePhoneNumber = !phoneNumber
    ? ''
    : `<div class="item--icon tel">
      <i class="asip-icon asip-icon-telephone">
        <span class="sr-only">Téléphone</span>
      </i>
      <span>${phoneNumber}</span>
    </div>`;

  let labels = '';
  const offreLabel = card?.sm_field_custom_label_permanent_label;
  if (offreLabel) {
    labels = '<div class="labels-wrapper">';

    offreLabel.forEach((label) => {
      labels
        += `<div class='label--item'>${label}</div>`;
    });
    labels += '</div>';
  }

  let templateContributionSas = '';
  if (userIsRegulator && card.bs_sas_participation) {
    templateContributionSas = `<div class="contribution-sas">${card.sasParticipationLabel}</div>`;
  }

  return `<div class="card-popup">
    <div class="popup--wrapper">
      <div class="popup--content">
        <div class="map-pin-item map-res-${card?.its_nid} type-2">
          <div class="name-ps">${namePs}</div>
        </div>
        ${templateTitlePs}
        ${labels}
        ${templatePhoneNumber}
        ${templateContributionSas}
      </div>
    </div>
  </div>`;
};
