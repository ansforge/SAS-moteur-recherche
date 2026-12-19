/**
 * @param {string} str - A string of the form `latitude,longitude`
 * @returns {[number, number]} An array of the form `[latitude, longitude]` or `[NaN, NaN]` if the string is invalid
 */
export function parseCoordinates(str, separator = ',') {
  if (typeof str !== 'string') {
    return [NaN, NaN];
  }

  const geoLocSplit = str.split(separator);

  const latitude = parseFloat(geoLocSplit[0]);
  const longitude = parseFloat(geoLocSplit[1]);

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return [NaN, NaN];
  }

  return [latitude, longitude];
}
