import { calculateDistance } from '@/helpers/trigonometry.helper';
import { nationalIdFormatter } from '@/helpers/aggregator/aggregatorNationalIdFormatter.helper';

export const aggMatchingRules = {
  /**
   * @param {{rppsRang: string, siret: string, finess: string}} location
   * @param {import('@/types').DashboardAddress[]} addresses
   */
  checkByStructureId: (location, addresses) => {
    const {
      rppsRang,
      siret,
      finess,
    } = location;

    if (!rppsRang && !siret && !finess) {
      return null;
    }

    const {
      rppsRangFormatter,
      siretFormatter,
      finessFormatter,
    } = nationalIdFormatter;

    return addresses.find((addr) => {
      const {
        rpps_rang: dashboardRppsRang,
        siret: dashboardSiret,
        finess: dashboardFiness,
        ss_field_identifiant_active_rpps: searchCardRppsRang,
        ss_field_identif_siret: searchCardSiret,
        ss_field_identifiant_finess: searchCardFiness,
      } = addr;

      // dashboard pages doesn't have the same attributes as SOLR
      if (dashboardRppsRang || dashboardSiret || dashboardFiness) {
        return (
          rppsRangFormatter.addPrefix(dashboardRppsRang) === rppsRangFormatter.addPrefix(rppsRang)
          || siretFormatter.addPrefix(dashboardSiret) === siretFormatter.addPrefix(siret)
          || finessFormatter.addPrefix(dashboardFiness) === finessFormatter.addPrefix(finess)
        );
      }

      // search page with SOLR attributes
      return (
        rppsRangFormatter.addPrefix(searchCardRppsRang) === rppsRangFormatter.addPrefix(rppsRang)
        || siretFormatter.addPrefix(searchCardSiret) === siretFormatter.addPrefix(siret)
        || finessFormatter.addPrefix(searchCardFiness) === finessFormatter.addPrefix(finess)
      );
    });
  },
  /**
   * @param {{latitude: number, longitude: number}} location
   * @param {import('@/types').DashboardAddress[]} addresses
   */
  checkByLatitudeAndLongitude: (location, addresses) => {
    if (!location.latitude || !location.longitude) {
      return null;
    }

    return addresses.find((addr) => {
      const { latitude, longitude } = addr.locs_field_geolocalisation_latlon
        ? transformLatLonToCoordinates(addr.locs_field_geolocalisation_latlon)
        : addr;

      return latitude === location.latitude && longitude === location.longitude;
    });
  },
  /**
   * It's considered a match if the distance between the location and the address is less than 10m
   * @param {{latitude: number, longitude: number}} location
   * @param {import('@/types').DashboardAddress[]} addresses
   */
  checkByDistance: (location, addresses) => {
    if (!location.latitude || !location.longitude) {
      return null;
    }

    return addresses.find((addr) => {
      const { latitude, longitude } = addr.locs_field_geolocalisation_latlon
        ? transformLatLonToCoordinates(addr.locs_field_geolocalisation_latlon)
        : addr;

      return calculateDistance([latitude, longitude], [location.latitude, location.longitude]) <= 50;
    });
  },
  /**
   * @param {{line: string, city: string, zipCode: string}} location
   * @param {import('@/types').DashboardAddress[]} addresses
   */
  checkByAddress: (location, addresses) => {
    const { line, city, zipCode } = location;

    if (!line || !city || !zipCode) {
      return null;
    }

    return addresses.find((addr) => {
      const {
        street: dashboardStreet,
        city: dashboardCity,
        postcode: dashboardPostcode,
        ss_field_address: searchCardAddr,
      } = addr;

      if (dashboardStreet && dashboardCity && dashboardPostcode) {
        return (
          dashboardStreet?.toLowerCase() === line?.toLowerCase()
          && dashboardCity?.toLowerCase() === city?.toLowerCase()
          && dashboardPostcode?.toLowerCase() === zipCode?.toLowerCase()
        );
      }

      return searchCardAddr === `${line}, ${zipCode} ${city}`;
    });
  },
};

export function transformLatLonToCoordinates(latlon) {
  const geoLocSplit = (latlon || '').split(',');

  return {
    latitude: geoLocSplit[0] ? parseFloat(geoLocSplit[0]) : NaN,
    longitude: geoLocSplit[1] ? parseFloat(geoLocSplit[1]) : NaN,
  };
}
