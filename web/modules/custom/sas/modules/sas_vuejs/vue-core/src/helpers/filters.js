import _isEmpty from "lodash.isempty";
import { deepClone } from "./object.helper";

/**
 * This function verifies that `actual` contains zero or only filters labelled as permitted ones
 * @param {object} _
 * @param {Object.<string, string[]>} _.actual
 * @param {string[]} _.permittedFamilies
 * @returns {boolean}
 */
export const onlyPermittedFilters = ({ actual, permittedFamilies }) => {
  if (_isEmpty(actual)) {
    return true;
  }

  for (const family of Object.keys(actual)) {
    if (permittedFamilies.includes(family) === true) {
      continue;
    }

    return false;
  }

  return true;
};

/**
 * It returns an object that contains what's present inside the expected
 * while still keeping what was whitelisted from the `actual` object
 * @param {object} _
 * @param {Object.<string, string[]>} _.actual - The filters to base the reset from
 * @param {Object.<string, string[]>} _.expected
 * @param {string[]} _.whitelist - Filters families within this array aren't removed from the `actual` object
 * except if the `expected` object already define these families
 * @returns {Object.<string, string[]>}
 */
export const resetFiltersWithExpected = ({ actual, expected, whitelist }) => {
  const result = deepClone(expected);

  // Add whitelisted filters from the actual object to the result if they haven't been added before
  for (const family of whitelist) {
    if (actual[family] && !result[family]) {
      result[family] = [...actual[family]];
    }
  }

  return result;
};
