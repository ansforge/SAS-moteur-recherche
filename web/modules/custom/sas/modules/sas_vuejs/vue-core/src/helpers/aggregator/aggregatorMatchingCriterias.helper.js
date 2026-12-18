import { aggMatchingRules } from '@/helpers/aggregator/aggregatorMatchingRules.helper';

export const aggMatchingCrits = {
  // aggreg matching criterias for sos doctors
  sosDoctorsCrits: [
    aggMatchingRules.checkByLatitudeAndLongitude,
    aggMatchingRules.checkByDistance,
  ],
  // aggreg matching criterias for health professionals
  healthProfessionalsCrits: [
    aggMatchingRules.checkByStructureId,
    aggMatchingRules.checkByLatitudeAndLongitude,
    aggMatchingRules.checkByDistance,
    aggMatchingRules.checkByAddress,
  ],
  /**
   * apply given list of matching criteras to find the matching location to a given aggreg location
   * @param {object} _
   * @param {import('@/types/api/aggregator').AggGenericLocation} _.aggregLocation reference location from aggregator
   * @param {import('@/types').SolrCard[]} _.listToMatch list of elements to match
   * @param {Function[]} _.matchingCriterias matching criterias list
   * @returns {object|null} matched location
   */
  applyAggregMatchingCriterias: ({ aggregLocation, listToMatch, matchingCriterias }) => {
    let locationFound = null;

    for (const criteria of matchingCriterias) {
      locationFound = criteria(aggregLocation, listToMatch);

      if (locationFound) break;
    }

    return locationFound;
  }
};

