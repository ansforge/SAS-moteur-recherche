/**
 * Similar to calling `new URLSearchParams({ ... }).toString()`
 * except it also handles nested objects
 * @param {object} obj
 */
export const buildQueryParameters = (obj) => {
  const flattenedObj = Object.entries(obj).reduce((acc, [key, value]) => {
    acc[key] = typeof value === 'object' ? JSON.stringify(value) : value;
    return acc;
  }, {});

  const params = new URLSearchParams(flattenedObj);
  return params.toString();
};

export function debounce(func, timeout = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => { func.apply(this, args); }, timeout);
  };
}

/**
 * Resolves an object of promises and returns an object with the same keys and resolved values.
 *
 * @param {Object.<string, Promise<*>>} promises
 */
export const resolvePromises = async (promises) => {
  const responsesArray = await Promise.all(Object.values(promises));
  return Object.fromEntries(
    Object.keys(promises).map((key, i) => [key, responsesArray[i]]),
  );
};

/**
 * Let us fix some argument for a function
 * with the advantage of keeping its `this` context intact compared to using `bind`
 * c.f. https://javascript.info/bind#going-partial-without-context
 * @param {Function} func
 * @param  {...any} argsBound
 * @returns {Function} same function but with some fixed arguments
 */
export const partial = (func, ...argsBound) => function (...args) {
  return func.call(this, ...argsBound, ...args);
};
