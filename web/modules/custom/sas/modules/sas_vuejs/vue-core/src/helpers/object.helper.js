/**
 * @warning This function mutate the object passed as parameter
 * @template {object} T
 * @param {T} object
 * @returns {T} A reference to the object passed as parameter without its `undefined` and `null` properties.
 *
 * Note that it doesn't impact any sub structures other than objects.
 * For example, `undefined` inside array properties aren't removed
 *
 * @example
 * const cleanedObject = epurate({
 *  array: [undefined, null, 0, { still: null }],
 *  empty: {},
 *  nested: { sayounara: null },
 *  string: "hello",
 *  bye: undefined,
 *  adios: null,
 * });
 *
 * console.log(cleanedObject); // { array: [undefined, null, 0, { still: null }], empty: {}, nested: {}, string: "hello" }
*/
export function epurate(object) {
  if (!isObject(object)) {
    return object;
  }

  for (const key in object) {
    if (object[key] == null) {
      delete object[key];
    } else if (typeof object[key] === 'object' && !Array.isArray(object[key])) {
      epurate(object[key]);
    }
  }

  return object;
}

/**
 * It doesn't handle:
 *   - functions (i.e. it doesn't deeply copy them)
 *   - circular reference
 *   - non enumerable properties
 *
 * @template T
 * @param {T} obj
 * @returns {T}
 */
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') {
    return obj; // Return primitives and null as is
  }

  if (Array.isArray(obj)) {
    const newArray = [];
    for (let i = 0; i < obj.length; i++) {
      newArray[i] = deepClone(obj[i]);
    }
    return newArray; // Clone arrays
  }

  // At this point we're dealing with an object
  // We can duplicate it making sure we keep its prototype intact
  const newObj = Object.create(Object.getPrototypeOf(obj));
  for (const key in obj) {
    // We make sure to ignore properties from the prototype chain
    if (Object.hasOwn(obj, key)) {
      newObj[key] = deepClone(obj[key]);
    }
  }
  return newObj; // Clone objects
};

export const isObject = (o) => (
  o !== null
  && typeof o === 'object'
  && Array.isArray(o) === false
);

/**
 * @param {object} obj
 * @returns {number}
 */
export const countLengthOfFirstLevelProperties = (obj) => {
  let count = 0;
  for (const key in obj) {
    count += obj[key]?.length || 0;
  }
  return count;
};