import { ApiPlugin } from '@/plugins';
import { SAS_SPECIALITY_REPOSITORY, SAS_LRM_SEARCH_TRACKING } from '@/const';
import { routeHelper } from '@/helpers';

export class LrmService {
  static async fetchSpecialtyName(id) {
    try {
      const res = await ApiPlugin.get(`${SAS_SPECIALITY_REPOSITORY}/${id}`);
      return res?.data?.data || {};
    } catch (e) {
      console.error('Error fetching lrm specialty name', e);
      return {};
    }
  }

  /**
   * @param {{ searchContainsPreferredDoctor: boolean, origin: string }}
   */
  static async trackingLrmSolrResponse({ searchContainsPreferredDoctor, origin }) {
    try {
      ApiPlugin.post(
        SAS_LRM_SEARCH_TRACKING,
        {
          logName: 'LrmRedirectionStatus',
          date: new Date().toISOString(),
          origin: 'sas-front',
          content: {
            origin,
            redirectTo: searchContainsPreferredDoctor ? 'search_page_mt' : 'search_page',
            url: window.location.href,
          },
        },
      );
    } catch (e) {
      console.error('Error posting lrm search tracking', e);
    }
  }

  static async trackingLrmUrlFormat(isPractitioner, trackingContent) {
    try {
      ApiPlugin.post(
        SAS_LRM_SEARCH_TRACKING,
        {
          logName: `Lrm${isPractitioner ? 'Practitioner' : 'Specialty'}UrlFormat`,
          date: new Date().toISOString(),
          origin: 'sas-front',
          content: trackingContent,
        },
      );
    } catch (e) {
      console.error('Error posting lrm url format tracking', e);
    }
  }

  static async trackingLrmGeolocationFailed() {
    try {
      ApiPlugin.post(
        SAS_LRM_SEARCH_TRACKING,
        {
          logName: 'LrmRedirectionStatus',
          date: new Date().toISOString(),
          origin: 'sas-front',
          content: {
            origin: routeHelper.getUrlParam('origin'),
            redirectTo: 'search_error',
            url: window.location.href,
          },
        },
      );
    } catch (e) {
      console.error('Error posting lrm search geolocation failed tracking', e);
    }
  }
}
