/**
 * This function takes an array of arrays of strings and a parameter (either 'AND' or 'OR').
 * If the parameter is 'AND', it will return an array of strings that exist in every sub-array.
 * If the parameter is 'OR', it will return a set of all unique strings from all sub-arrays.
 *
 * @param {string[][]} arrays - The array of arrays of strings.
 * @param {string} operation - The operation to perform. Can be either 'AND' or 'OR'.
 * @returns {string[]} - If the operation is valid, returns an array of strings. Otherwise, returns an empty array.
 *
 * @example
 * const arr = [['frisk', 'toriel', 'sans'], ['toriel', 'sans', 'papyrus'], ['sans', 'papyrus', 'undyne']];
 * computeMultipleArrayFlattening(arr, 'AND');     // ['sans']
 * computeMultipleArrayFlattening(arr, 'OR');      // ['frisk', 'toriel', 'sans', 'papyrus', 'undyne']
 * computeMultipleArrayFlattening(arr, 'INVALID'); // []
 */
export const computeMultipleArrayFlattening = (arrays, operation = 'AND') => {
  // As a safeguard, if the arrays is not formatted correctly, we return an empty array
  if (arrays.length === 0) return [];

  if (operation === 'AND') {
    return arrays.reduce((a, b) => a.filter(c => b.includes(c)));
  } else if (operation === 'OR') {
    return [...new Set([].concat(...arrays))];
  }

  return [];
};


/**
 * Divide an array into small batches
 * @param {object} _
 * @param {unknown[]} _.array
 * @param {number} _.chunkSize
 * @param {number} _.expectedNumberOfChunks - Used as a means of optimization.
 * For example, let's say we are fetching 100 resources from a single network call
 * and want to dispatch them in lot of 25.
 * At some point, we get a call that returns to us 25, 50 or 75 resources.
 * Without this variable (which let us know we wanted to build 4 lots),
 * we couldn't assume that we arrived at the end of the list, triggering an avoidable last call.
 *
 * @returns {unknown[][]} returns a 2D array of chunks or an empty array
 */
export const divideArrayIntoChunks = ({ array, chunkSize, expectedNumberOfChunks = 0 }) => {
  if (!array || array.length === 0) return [];

  if (chunkSize <= 0) {
    throw new RangeError('Invalid input: chunkSize must be greater than 0.');
  }

  const chunks = [];

  const numberOfChunks = Math.floor(array.length / chunkSize) + (array.length % chunkSize > 0 ? 1 : 0);
  for (let i = 0; i < numberOfChunks; i++) {
    const sliceStart = i * chunkSize;
    const sliceEnd = (i + 1) * chunkSize;
    const sliceLimit = Math.min(sliceEnd, array.length);
    const currentResults = array.slice(sliceStart, sliceLimit);
    chunks[i] = currentResults;
  }

  if (expectedNumberOfChunks && chunks.length < expectedNumberOfChunks) {
    chunks.push([]);
  }

  return chunks;
};