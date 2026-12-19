import { ApiPlugin } from '@/plugins';
import { cookie } from '@/helpers';
import {
  SAS_AGGREGATOR,
  SAS_AGGREGATOR_MARKETPLACE_EDITOR_LIST,
  SAS_AGGREGATOR_SOS_DOCTORS,
  SAS_API_DRUPAL,
  SAS_CPTS_LIST,
  SAS_DASHBOARD_AGGREGATOR_SLOTS,
  SAS_JSON_API,
  SAS_SOLR,
  SAS_SPECIFIC_CONTENT,
} from '@/const';

import SettingService from '@/services/setting.service';

const resolveAggregatorCookie = async () => (cookie.getCookie('sas_aggregator_token') ?? await SettingService.fetchAggregatorToken());

export default class SearchClass {
  /**
   * @param {string} prefDoctorId - either a name or a rpps
   * @returns {Promise<import('@/types').SolrCardDocument[]>|{ error_code_sas: number; error_message_sas: string; }}
   */
  static async fetchPrefDoctor(prefDoctorId) {
    try {
      const result = await ApiPlugin.get(`${SAS_SOLR}/pref-doctor?pref_doctor=${prefDoctorId}`);
      return result?.data;
    } catch (e) {
      console.error('Error fetching pref doctor \n', e);
      return {
        error_code_sas: 500,
        error_message_sas: 'Error fetching pref doctor',
      };
    }
  }

  /**
   * This function is both used by regular and CPTS search
   * @param {string} payload
   */
  static async getSearchResults(payload, baseUrl = SAS_SOLR) {
    // have to remove all quotations marks added by the payload model
    const currentParams = decodeURI(new URLSearchParams(payload).toString());

    try {
      const result = await ApiPlugin.get(`${baseUrl}?${currentParams}`);
      return result?.data;
    } catch (e) {
      console.error('Error fetching getResults \n', e);
      return { error: 'Error fetching getResults' };
    }
  }

  /**
   * @param {string} payload
   * @returns {Promise<import('@/types/api/aggregator').AggEffector[] | null>}
   */
  static async fetchAggregatorResults(payload) {
    try {
      const res = await ApiPlugin.get(
        `${SAS_AGGREGATOR}?${payload}`,
        {
          headers: {
            Authorization: `bearer ${await resolveAggregatorCookie()}`,
          },
        },
      );
      return res.data || null;
    } catch (e) {
      console.error('Error fetching aggregator availabilities\n', e);
      return null;
    }
  }

  static async getAggregatorV2Results(payload) {
    try {
      const res = await ApiPlugin.post(
        SAS_DASHBOARD_AGGREGATOR_SLOTS,
        payload,
        {
          headers: {
            Authorization: `bearer ${await resolveAggregatorCookie()}`,
          },
        },
      );
      return res.data || null;
    } catch (e) {
      console.error('Error fetching fetchAggregatorResults \n', e);
      return {};
    }
  }

  /**
   * @param {import('@/types/api/sas').GetSlotByPsPayload} payload
   * @param {string} start
   * @param {string} end
   * @returns {Promise<import('@/types/api/sas').GetSlotByPsApiResponseWrapper | null>}
   */
  static async fetchSasResults(payload, start, end) {
    try {
      const res = await ApiPlugin.post(
        `${SAS_JSON_API}/get-slots-by-ps`,
        payload,
        {
          params: {
            start_date: start,
            end_date: end,
          },
        },
      );
      return res?.data || null;
    } catch (e) {
      console.error('Error fetching sas availabilities\n', e);
      return null;
    }
  }

  static async fetchMarketplaceActiveEditors() {
    try {
      const res = await ApiPlugin.get(
        `${SAS_AGGREGATOR_MARKETPLACE_EDITOR_LIST}?enabled=1&format=marketplace_short_description`,
        {
          headers: {
            Authorization: `bearer ${await resolveAggregatorCookie()}`,
          },
        },
      );
      return res.data || [];
    } catch (e) {
      console.error('Error fetching marketplace editor list\n', e);
      return [];
    }
  }

  /**
   * fetch the list of cpts attached to the given code insee
   * @param {string} inseeCode
   * @returns {Promise<import('@/types').CptsCard[]>}
   */
  static async fetchCPTSListByInseeCode(inseeCode) {
    try {
      const result = await ApiPlugin.get(`${SAS_CPTS_LIST}?code_insee=${inseeCode}`);
      return Array.isArray(result.data) ? result.data : [];
    } catch (e) {
      console.error(`Error fetching CPTS list with ${inseeCode}\n`, e);
      return [];
    }
  }

  /**
   * fetch a specific content by id type and id
   * possible id types => finess / siret / rpps / adeli
   * @param {object} _
   * @param {string} _.idType
   * @param {string} _.id
   * @returns {Promise<import('@/types').SolrCard | null>}
   */
  static async fetchSpecificNodeContent({ idType, id }) {
    try {
      const res = await ApiPlugin.get(`${SAS_API_DRUPAL}${SAS_SPECIFIC_CONTENT}?id_type=${idType}&id=${id}`);
      return res.data?.[0] ?? null;
    } catch (err) {
      console.error(`Error fetching node: (type: ${idType}, node: ${id})`, err);
      return null;
    }
  }

  /**
   * fetch sos doctors associations by list of sirets from aggregator
   * @param {string} payload list of sirets
   * @returns {Promise<import('@/types').SosOrganisation[] | []} of SOS doctors associations
   */
  static async fetchAggregSosDoctors(payload) {
    try {
      const res = await ApiPlugin.get(
        `${SAS_AGGREGATOR_SOS_DOCTORS}?${payload}`,
        {
          headers: {
            Authorization: `bearer ${await resolveAggregatorCookie()}`,
          },
        },
      );
      return res.data || [];
    } catch (err) {
      console.error('Error fetching aggreg sos doctors\n', err);
      return [];
    }
  }
}
