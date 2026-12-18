import {
  SAS_CONFIGURATION,
  SAS_AGGREGATOR_TOKEN,
  SAS_TERRITORIES_FULL,
  SAS_FILTER_DICTIONARY,
  SAS_TERRITORIES,
  SAS_LRM_SEARCH_TRACKING,
} from '@/const';
import { ApiPlugin } from '@/plugins';
import { cookie } from '@/helpers';

export default class SettingClass {
  static async fetchFilterDictionary() {
    try {
      const res = await ApiPlugin.get(`${SAS_FILTER_DICTIONARY}`);
      return res.data;
    } catch (e) {
      console.error('Error fetching filter dictionary\n', e);
      return {};
    }
  }

  static async getSasApiSettingsByParam(settingsParam) {
    try {
      const result = await ApiPlugin.get(`${SAS_CONFIGURATION}/${settingsParam}`);
      return result?.data?.data;
    } catch (e) {
      console.error(`Error fetching sas api settings named ${settingsParam}\n`, e);
      return {};
    }
  }

  /**
   * It also set the token in a temporary cookie on success
   * @returns {Promise<string | null>} the token, or null if it fails
   */
  static async fetchAggregatorToken() {
    try {
      const res = await ApiPlugin.post(SAS_AGGREGATOR_TOKEN);
      const token = res?.data?.data || null;

      cookie.setCookie('sas_aggregator_token', token, 55 * 60);
      return token;
    } catch (e) {
      console.error('Error fetching aggregator token\n', e);
      return null;
    }
  }

  static async postSearchLog(searchType, regulatorTerritories) {
    try {
      await ApiPlugin.post(
        SAS_LRM_SEARCH_TRACKING,
        {
          logName: 'AnalyticsFrontSearch',
          date: new Date().toISOString(),
          origin: 'sas-front',
          content: {
            regulatorSas: regulatorTerritories || [],
            searchType: searchType || '',
          },
        },
      );
    } catch (e) {
      console.error('Error fetching post search log', e);
    }
  }

  static async getTerritories() {
    try {
      const result = await ApiPlugin.get(`${SAS_TERRITORIES}`);
      return result?.data?.data;
    } catch (e) {
      console.error('Error fetching territories \n', e);
      return {};
    }
  }

  static async getTerritoriesFull() {
    try {
      const result = await ApiPlugin.get(`${SAS_TERRITORIES_FULL}`);
      return result?.data;
    } catch (e) {
      console.error('Error fetching territories from Drupal\n', e);
      return {};
    }
  }
}
