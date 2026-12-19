/**
 * Every filter families that are susceptible to appear in the UI
 */
export const SAS_FILTER_FAMILY_LABELS = Object.freeze({
  default: {
    itm_establishment_types: 'Types',
    tm_X3b_und_field_add_offre_labels: 'En ce moment',
    itm_convention_type_number: 'Conventionnement',
    sm_os_type_prise_charge_ref: 'Prise en charge',
    im_field_types_horaires: 'Consultation',
    itm_field_maternite_level_tid: 'Niveau de maternité',
    sas_custom_filters: 'Plages de disponibilités',
    opened_hours: "Heures d'ouverture",
    parametres: 'Paramètres',
  },
  custom: {
    health_offers: "Affichage de l'offre de soins",
    geolocation: 'Geolocalisation',
    available_hours: 'Disponible sous',
    participation_via: 'Participation au SAS',
    health_offer_package: 'Offre de soins',
    intervention_types: "Types d'intervention",
    slot_types: "Types de créneaux",
  },
});

export const SAS_FILTER_FAMILY_TRACKING_LABELS = Object.freeze({
  itm_establishment_types: {
    key: 'search_type',
    type: 'types',
  },
  available_hours: {
    key: 'search_time',
    type: 'disponibilite',
  },
  itm_convention_type_number: {
    key: 'search_category',
    type: 'conventionnement',
  },
});

export const SAS_HEALTH_OFFERS_LEVEL_DEFAULT_FILTERS = Object.freeze({
  'lvl1': {
    'health_offers': ['lvl1'],
    'health_offer_package': [
      'preferred-doctor',
      'visible-by-default',
      'with-slot',
    ],
  },
  'lvl2': {
    'health_offers': ['lvl2'],
    'health_offer_package': [
      'respect-lvl2-criteria',
      'visible-by-default',
      'with-marketplace',
    ],
  }
});
