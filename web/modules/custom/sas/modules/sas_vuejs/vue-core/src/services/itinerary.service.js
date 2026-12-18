import { ApiPlugin } from '@/plugins';

export default class ItineraryService {
  /**
   * @param {string} start
   * @param {string} end
   * @param {string} profile 'pedestrian' | 'car' | 'exceptionnal'
   */
  static async getItinerary(start, end, profile) {
    try {
      const response = await ApiPlugin.post(
        'https://data.geopf.fr/navigation/itineraire',
        {
          start,
          end,
          profile,
          resource: 'bdtopo-osrm',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        },
      );

      return response.data;
    } catch (e) {
      console.error('Error fetching itinerary \n', e);
    }
  }
}
