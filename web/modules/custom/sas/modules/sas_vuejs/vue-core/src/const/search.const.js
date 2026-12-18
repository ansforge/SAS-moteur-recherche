/**
 * Used by the CollectionBaker family of composable
 */
export const BAKING_STATUS = Object.freeze({
  NOT_OPEN_YET: 'not-open',
  FETCHING_SOLR: 'fetching-solr',
  FETCHING_APIS: 'fetching-apis',
  PENDING: 'pending-for-instructions',
  CLOSED: 'closed',
});

/**
 * The different states the SearchManager can be
 */
export const SEARCH_STATUS = Object.freeze({
  /**
   * The search hasn't been initialized yet
   */
  NOT_STARTED: 'not-started',

  /**
   * The baking of cards is happening
   */
  LOADING: 'loading',

  /**
   * In the current context (pagination + current deck), we don't need to fetch more cards
   */
  HAS_ENOUGH: 'has-enough',

  /**
   * No more solr result to query from
   */
  FINISHED: 'finished',
});

/**
 * The different modes the search page can be in.
 * This is much of a workaround to the thorn in the side that represents the cluster mode as it stands
 */
export const SEARCH_MODE = Object.freeze({
  DEFAULT: 'default',
  CLUSTER: 'cluster',
});

export const SEARCH_LABELS = Object.freeze({
  filtered: 'Afficher les PS disposant de créneaux disponibles',
  not_filtered: 'Créneaux en sus des disponibilités',
});

export const SAS_GEOLOCATION_HAS_FAILED = (value) => (`Le moteur de recherche SAS n’a pas identifié de localisation pour l’adresse ${value}. Pour corriger la localisation, vous pouvez renseigner une nouvelle adresse dans le champ "Renseigner une adresse" ou identifier la zone de recherche sur la carte et cliquer sur "Rechercher sur cette zone"`);
export const SAS_NO_HEALTH_OFFER_IN_ZONE_SENTENCE = 'Aucune offre de soins n’est disponible dans les 48h sur la zone/adresse recherchée.';
export const SAS_NO_OVERBOOKING_HEALTH_OFFER_IN_ZONE_SENTENCE = 'Aucune offre de soins n’a accepté d’être contactée par la régulation médicale pour prendre en charge des patients en sus des disponibilités dans la zone/adresse recherchée.';
export const SAS_RELAUNCH_IN_OVERBOOKING_MODE_SENTENCE = `Veuillez lancer la recherche "${SEARCH_LABELS.not_filtered}" pour identifier l’offre de soins acceptant d'être contactée par la régulation médicale pour prendre en charge des patients en sus des disponibilités.`;
