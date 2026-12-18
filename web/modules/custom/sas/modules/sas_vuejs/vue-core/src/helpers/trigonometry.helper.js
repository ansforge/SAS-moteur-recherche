// Earth radius in meters
const R = 6371e3;
const { PI } = Math;

/**
 * transform degrees into radian value
 * @param {number} degrees
 * @returns {number}
 */
const toRadians = (degrees) => degrees * (PI / 180);

/**
 * calculates distance between 2 points with given latitude and longitude
 * @param {[number, number]} originPoint - expressed in degrees
 * @param {[number, number]} currentPoint - expressed in degrees
 * @returns {number} The distance in meters
 */
export const calculateDistance = ([originLat, originLon], [currentLat, currentLon]) => {
  // check for invalid parameters
  if (
    typeof originLat !== 'number' || typeof originLon !== 'number'
    || typeof currentLat !== 'number' || typeof currentLon !== 'number'
    || Number.isNaN(originLat) || Number.isNaN(originLon)
    || Number.isNaN(currentLat) || Number.isNaN(currentLon)
  ) {
    return NaN;
  }

  // transform to spherical coordinates
  const phi1 = toRadians(originLat);
  const phi2 = toRadians(currentLat);

  const deltaPhi = toRadians(currentLat - originLat);
  const deltaLambda = toRadians(currentLon - originLon);

  const haversine = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2)
    + Math.cos(phi1)
    * Math.cos(phi2)
    * Math.sin(deltaLambda / 2)
    * Math.sin(deltaLambda / 2);

  // length of the imaginary number
  const complexeModule = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  // distance in m
  return R * complexeModule;
};
