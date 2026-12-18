import {
  SAS_API_DRUPAL,
  SAS_AGGREGATOR_EDITOR_LIST,
  SAS_AGGREGATOR_USER_EDITOR_LIST,
  SAS_AGGREGATOR_EDITOR_EFFECTOR,
  SAS_CALENDAR_UNAVAILABILITIES,
  SAS_SOS_DOCTORS_EFFECTORS_LIST,
  SAS_RESET_EFFECTOR_SETTINGS,
  SAS_DECLARED_PARTICIPANTS,
} from '@/const';
import SettingService from '@/services/setting.service';
import { cookie } from '@/helpers';
import { ApiPlugin } from '@/plugins';

let controller;
export default class DashboardClass {
  static async getDashboardUserSettings(rppsAdeli) {
    let res = null;
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/user/${rppsAdeli}/settings`);
    } catch (err) {
      console.warn(`Error fetching getDashboardUserSettings : ${err}`);
    }
    return res?.data || {};
  }

  static async updateDashboardUserSettings(payload, rppsAdeli, isFirstSave) {
    let res = null;
    const reqMethod = isFirstSave ? 'post' : 'patch';
    const reqUri = isFirstSave ? `${SAS_API_DRUPAL}/drupal/user/settings` : `${SAS_API_DRUPAL}/drupal/user/${rppsAdeli}/settings`;
    const token = await this.getDrupalToken();
    try {
      res = await ApiPlugin[reqMethod](
        reqUri,
        payload,
        {
          headers: {
            common: {
              'X-CSRF-TOKEN': token,
            },
          },
        },
      );
    } catch (err) {
      console.error('Error during the dashboard settings update registration : ', err);
    }
    return res?.data || {};
  }

  static async getDrupalToken() {
    let res = null;
    try {
      res = await ApiPlugin.get('/session/token');
    } catch (err) {
      console.error('Error during fetch drupal token');
    }
    return res?.data || null;
  }

  static async getEditorList() {
    let res = null;
    try {
      res = await ApiPlugin.get(
        `${SAS_AGGREGATOR_EDITOR_LIST}`,
        {
          headers: {
            Authorization: `bearer ${cookie.getCookie('sas_aggregator_token')}`,
          },
        },
      );
    } catch (err) {
      console.warn(`Error fetching getEditorList : ${err}`);
    }
    return res?.data || {};
  }

  static async fetchUserEditorList(rppsAdeli) {
    let res = null;
    try {
      res = await ApiPlugin.get(
        `${SAS_AGGREGATOR_USER_EDITOR_LIST}/${rppsAdeli}`,
        {
          headers: {
            Authorization: `bearer ${cookie.getCookie('sas_aggregator_token')}`,
          },
        },
      );
    } catch (err) {
      console.warn(`Error fetching fetchUserEditorList : ${err}`);
    }
    return res?.data || {};
  }

  static async putUserEditorList(payload, rppsAdeli) {
    let res = null;
    try {
      if (!cookie.getCookie('sas_aggregator_token')) {
        await SettingService.fetchAggregatorToken();
      }
      res = await ApiPlugin.put(
        `${SAS_AGGREGATOR_EDITOR_EFFECTOR}/${rppsAdeli}/bulk`,
        payload,
        {
          headers: {
            Authorization: `bearer ${cookie.getCookie('sas_aggregator_token')}`,
          },
        },
      );
    } catch (err) {
      console.warn(`Error fetching fetchUserEditorList : ${err}`);
    }
    return res?.status || null;
  }

  static async getAutocompleteList(req, type) {
    let res = null;
    try {
      if (controller) {
        controller.abort();
      }

      controller = new AbortController();
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/structure/list/${type}?search=${req}`, { signal: controller.signal });
    } catch (err) {
      if (err.message !== 'canceled') {
        console.error(`Error fetching getAutocompleteList : ${err}`);
      }
    }
    return res?.data || {};
  }

  static async fetchAutocompleteLabel(idType, structureId) {
    let res = null;
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/structure/${idType}/${structureId}/info`);
    } catch (err) {
      console.warn(`Error fetching fetchAutocompleteLabel : ${err}`);
    }
    return res?.data || null;
  }

  static async fetchUserAddresses(rppsAdeli) {
    let res = null;
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/user/${rppsAdeli}/addresses`);
    } catch (err) {
      console.warn(`Error fetching getDashboardUserSettings : ${err}`);
    }
    return res?.data || {};
  }

  /**
   * returns a list of all sos associations linked to the userId
   * @param {Number} userId
   * @returns {Object}
   */
  static async fetchSosAssosList(userId) {
    let res = null;
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/sos-doctors/list?userId=${userId}`);
    } catch (err) {
      console.error(`Error fetching PFG list : ${err}`);
    }

    return res?.data ?? {};
  }

  /**
   * returns the given structure's current settings configuration
   * example of return
   * {
   *  "id":39,
   *  "uuid":"4d713184-144e-4ed6-ae9e-c9a762cd18f8",
   *  "structure_id":"31170262500014",
   *  "id_type":"siret",
   *  "sas_participation":true,
   *  "hours_available":true,
   *  "practitioner_count":null,
   *  "updated":"2023-04-17T14:00:30+00:00",
   *  "uid":206351,
   *  "metatag":null,
   *  "base_field_display_alias":null
   * }
   * @param {String} structureId
   * @returns {Object}
   */
  static async fetchSOSDoctorsPFGSettings(structureId) {
    let res = null;
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}/drupal/structure/${structureId}/settings`);
    } catch (err) {
      console.error(`Error fetching sos doctors PFG settings : ${err}`);
    }

    return res?.data || {};
  }

  /**
   * updates the given structure's current settings configuration
   * example of payload
   * {
   *  "structure_id":"31170262500014",
   *  "id_type":"siret",
   *  "sas_participation":true,
   *  "hours_available":true,
   *  "practitioner_count":null,
   * }
   * @param {Object} structureParams
   * @returns {Object}
   */
  static async setSOSDoctorsPFGSettings(reqMethod, structureParams) {
    let res = null;

    const token = await this.getDrupalToken();
    const settingsUrl = reqMethod === 'post'
      ? `${SAS_API_DRUPAL}/drupal/structure/settings`
      : `${SAS_API_DRUPAL}/drupal/structure/${structureParams.structure_id}/settings`;

    try {
      res = await ApiPlugin[reqMethod](
        settingsUrl,
        structureParams,
        {
          headers: {
            common: {
              'X-CSRF-TOKEN': token,
            },
          },
        },
      );
    } catch (err) {
      console.error(`Error modifying sos doctors PFG settings : ${err}`);
    }

    return res?.data || {};
  }

  /**
   * fetch unavailabilities for the given regulator
   * @param {string[]} territories
   * @param {number} batchNumber
   * @param {number} qty
   * @returns {import('@/types').Unavailabilities}
   */
  static async fetchUnavailabilities(territories, batchNumber, qty = 10) {
    let res = null;
    const territoriesFormatted = territories.map((territoryId) => `territory_ids[]=${territoryId}`).join('&');

    try {
      res = await ApiPlugin.get(`${SAS_CALENDAR_UNAVAILABILITIES}?${territoriesFormatted}&page=${batchNumber}&qty=${qty}`);
    } catch (err) {
      console.error(`Error fetching unavailabilities : ${err}`);
    }

    return res?.data || [];
  }

  /**
   * fetch the list of practitioners linked to a SOS Doctors association
   * @param {string} associationSiret
   * @returns {import('@/types').SOSDoctorsEffectorsList}
   */
  static async fetchSOSDoctorsEffectorsList(associationSiret) {
    let res = {};
    try {
      res = await ApiPlugin.get(`${SAS_API_DRUPAL}${SAS_SOS_DOCTORS_EFFECTORS_LIST}?siret=${associationSiret}`);
    } catch (err) {
      console.error(`Error fetching sos doctors effectors list : ${err}`);
    }

    return res?.data || {};
  }

  /**
   * reset the settings of a given effector
   * @param {string} idNational
   * @param {object} payload
   * example of payload { "notify_user": "int", 1/0 }
   * @returns {import('@/types').SettingsEffector}
   */
  static async resetEffectorSettings(idNational, notifyUser = 0) {
    let res = null;
    const reqUri = `${SAS_API_DRUPAL}${SAS_RESET_EFFECTOR_SETTINGS.replace('ID_NAT_TO_REPLACE', idNational)}?notify_user=${notifyUser}`;
    const token = await this.getDrupalToken();

    try {
      res = await ApiPlugin.patch(
        reqUri,
        {},
        {
          headers: {
            common: {
              'X-CSRF-TOKEN': token,
            },
          },
        },
      );
    } catch (err) {
      console.error('Error during the reset of the effector settings : ', err);
    }
    return res?.data || {};
  }

  /**
   * fetch sas participants for the given regulator
   * @param {string[]} territories
   * @param {number} batchNumber
   * @param {number} qty
   * @returns {import('@/types').Participants}
   */
  static async fetchDeclaredParticipants(territories, batchNumber, qty = 10) {
    let res = null;
    const territoriesFormatted = territories.map((territoryId) => `territory_ids[]=${territoryId}`).join('&');

    try {
      res = await ApiPlugin.get(`${SAS_DECLARED_PARTICIPANTS}?${territoriesFormatted}&page=${batchNumber}&qty=${qty}`);
    } catch (err) {
      console.error(`Error fetching declared SAS participants : ${err}`);
    }

    return res?.data || [];
  }
}
