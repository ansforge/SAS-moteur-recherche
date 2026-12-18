import { ScheduleFormatModel } from '@/models';
import { calculateDistance, transformLatLonToCoordinates } from '@/helpers';

export default () => {
  /**
   * get distance between target and research
   * @param value
   * @returns {string}
   */
  function getDistance(value) {
    if (!value) return '';
    return Math.ceil(value) > 1 ? `${Math.ceil(value)} km` : `${Math.ceil(value * 1000)} m`;
  }

  /**
   * get the redirection url with sas, aggregator's and location id's informations
   * @param value
   * @returns {string}
   */
  function getDetailsPageUrl(value) {
    if (!value || !value.ss_field_node_path_alias) return '';
    return `${value.ss_field_node_path_alias.replace('#q=', '')}?sas_back=${encodeURIComponent(document.location.pathname + document.location.search)}${value.isAggregator ? '&agreg=1' : ''}${value.isAggregator && value.aggregatorId ? `&location_id=${value.aggregatorId}` : ''}`;
  }

  /**
   * Check if we show/hide the sas particpation text
   * @param card
   * @param currentUser
   * @returns {string}
   */
  function showSasParticipationText(card, currentUser) {
    return currentUser.isRegulator && card.bs_sas_participation;
  }

  /**
   * @deprecated
   * Get sas participation text
   * @param card
   * @param sasParticipationData
   * @param currentUser
   * @returns {string}
   */
  function getSasParticipationText(card, sasParticipationData, currentUser) {
    let text = '';

    if (showSasParticipationText(card, currentUser)) {
      text = sasParticipationData.pictogram_label;
      text += (card.its_sas_participation_via === 2 ? ' via la CPTS' : '');
      text += (card.its_sas_participation_via === 3 ? ' via une MSP' : '');
    }

    return text;
  }

  /**
   * Check if we show the additional information
   * @param card
   * @param currentUser
   * @returns {boolean}
   */
  function showAdditionalInfo(card, currentUser) {
    return card.ss_sas_additional_info?.trim().length && currentUser.isRegulator;
  }

  /**
   * Check if we show the additional information regarding specialities
   * @param card
   * @param currentUser
   * @returns {boolean}
   */
  function showEditorSkills(card, currentUser) {
    return card.agregSpecialities?.length && currentUser.isRegulator;
  }

  function getScheduleData(horaires = [], timezone = '') {
    const scheduleFormatData = new ScheduleFormatModel(horaires, timezone);
    if (horaires.length) {
      return scheduleFormatData.getFormatScheduleData(horaires, false, null, '- Ouvre à');
    }
    return {};
  }

  /**
   * Filters out all the cards out of the searching zone
   * @param {object} geoData
   * @param {object} geoData.centerPoint
   * @param {number} geoData.radiusDistance
   * @param {import('@/types').ICard[]} cards
   * @returns {import('@/types').ICard[]}
   */
  function filterCardsByDistance({ centerPoint, radiusDistance }, cards = []) {
    return cards.filter((card) => {
      const cardCoordinates = card.locs_field_geolocalisation_latlon
      ? transformLatLonToCoordinates(card.locs_field_geolocalisation_latlon)
      : card;

      const distanceCardToCenter = calculateDistance(centerPoint, cardCoordinates);
      return (distanceCardToCenter / 1000) <= radiusDistance;
    });
  }

  return {
    getDistance,
    getDetailsPageUrl,
    showSasParticipationText,
    getSasParticipationText,
    showAdditionalInfo,
    showEditorSkills,
    getScheduleData,
    filterCardsByDistance,
  };
};
