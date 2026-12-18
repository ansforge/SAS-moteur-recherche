export const API_ADDRESS_DATA_GOUV = 'https://data.geopf.fr/geocodage/search/';
export const API_ADDRESS_DATA_GOUV_REVERSE = 'https://data.geopf.fr/geocodage/reverse/';

export const SAS_ADDITIONAL_INFO = '/drupal/additional-data';

export const SAS_AGGREGATOR = '/aggregator/agg/practitioner/api/v1/slots';
export const SAS_AGGREGATOR_EDITOR_EFFECTOR = '/aggregator/api-sas/v1/practitioner-editors';
export const SAS_AGGREGATOR_EDITOR_LIST = '/aggregator/api-sas/v1/editors?is_active=1';
export const SAS_AGGREGATOR_MARKETPLACE_EDITOR_LIST = '/aggregator/marketplace/api/v1/editors';
export const SAS_AGGREGATOR_SOS_DOCTORS = '/aggregator/agg/sos-doctors/api/v1/slots';
export const SAS_AGGREGATOR_TOKEN = '/sas/api/aggregator/token';
export const SAS_AGGREGATOR_USER_EDITOR_LIST = '/aggregator/api-sas/v1/practitioners/national-id';

export const SAS_API = '/sas/api/sas-api';
export const SAS_API_CONFIG = '/sas/api/sas-api-config';
export const SAS_API_DRUPAL = '/sas/api';
export const SAS_API_LOCATION_AUTOCOMPLETE = '/sas/api/sas-api/address_autocomplete';
export const SAS_API_ORIENTATION = '/sas/json-api/orientation';

export const SAS_CONFIGURATION = '/sas/api/sas-api-config/config';

export const SAS_CPTS_LIST = '/sas/api/drupal/search/cpts';

export const SAS_CURRENT_USER = '/sas/json-api/user/current';
export const SAS_FILTER_DICTIONARY = '/sas/json-api/search/dictionnary';
export const SAS_DASHBOARD_AGGREGATOR_SLOTS = '/aggregator/api-sas/v1/dashboard/getSlots';
export const SAS_JSON_API = '/sas/json-api';
export const SAS_LRM_SEARCH_TRACKING = '/sas/api/analytics/log_create';

/**
 * The param must be a structure id (check NODE_TYPES.id)
 * @type {(structure: string) => string}
 */
export const SAS_SEARCH_EFFECTORS = (structure) => `/sas/api/drupal/search/${structure}/effectors`;
export const SAS_SEARCH_LOG = '/aggregator/api-sas/v1/analytics/searchlog';
export const SAS_SEARCH_TEXT_SUGGESTIONS = '/suggested/searches/ajax/get/0';

export const SAS_SOLR = '/sas/json-api/search/request';
export const SAS_SPECIALITY_REPOSITORY = '/sas/api/sas-api/get_lrm';
export const SAS_SPECIFIC_CONTENT = '/drupal/search/places';
export const SAS_STRUCTURE_MAPPING = '/sas/json-api/search/structure-mapping';
export const SAS_SUGGESTIONS = '/sas/json-api/search/suggestions';
export const SAS_TERRITORIES = '/sas/api/sas-api/get_territory';
export const SAS_TERRITORIES_FULL = '/sas/json-api/territories';

export const SAS_CALENDAR_UNAVAILABILITIES = '/sas/api/drupal/calendar/unavailabilities';
export const SAS_SOS_DOCTORS_EFFECTORS_LIST = '/drupal/sos-doctors/effectors';
export const SAS_RESET_EFFECTOR_SETTINGS = '/drupal/effector/ID_NAT_TO_REPLACE/settings/reset';
export const SAS_DECLARED_PARTICIPANTS = '/sas/api/drupal/practitioner/participation/list';
