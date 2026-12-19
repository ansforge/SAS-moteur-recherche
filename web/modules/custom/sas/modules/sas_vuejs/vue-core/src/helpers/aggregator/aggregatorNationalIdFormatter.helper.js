const adeliWithPrefix = /^0\d{9}$/;
const adeliWithoutPrefix = /^\d{9}$/;

const finessWithPrefix = /^1[A-Za-z0-9]{9}$/;
const finessWithoutPrefix = /^[A-Za-z0-9]{9}$/;

const siretWithPrefix = /^3\d{14}$/;
const siretWithoutPrefix = /^\d{14}$/;

const rppsRangWithPrefix = /^4\d{14}$/;
const rppsRangWithoutPrefix = /^\d{14}$/;

const rppsWithPrefix = /^8\d{11}$/;
const rppsWithoutPrefix = /^\d{11}$/;

/**
 * verifies if the given national ID has the given prefix and if not adds it
 * @param {object} _
 * @param {number} _.natId
 * @param {RegExp} _.idPattern
 * @param {string} _.prefix
 * @returns {string}
 */
const addPrefix = ({natId, idPattern, prefix}) => {
  if (idPattern.test(natId)) {
    return natId;
  }

  return `${prefix}${natId}`;
};

/**
 * verifies if the given national Id hasn't got the given prefix and if not removes it
 * @param {object} _
 * @param {number} _.natId
 * @param {RegExp} _.idPattern
 * @returns {string}
 */
const removePrefix = ({natId, idPattern}) => {
  if (idPattern.test(natId)) {
    return natId;
  }

  return natId.toString().substring(1);
};

export const nationalIdFormatter = {
  adeliFormatter: {
    /**
     * @param {string|number} adeli
     * @returns {string}
     */
    addPrefix: (adeli) => addPrefix({ natId: adeli, idPattern: adeliWithPrefix, prefix: '0'}),
    /**
     * @param {string|number} adeli
     * @returns {string}
     */
    removePrefix: (adeli) => removePrefix({ natId: adeli, idPattern: adeliWithoutPrefix}),
  },
  finessFormatter: {
    /**
     * @param {string|number} finess
     * @returns {string}
     */
    addPrefix: (finess) => addPrefix({ natId: finess, idPattern: finessWithPrefix, prefix: '1'}),
    /**
     * @param {string|number} finess
     * @returns {string}
     */
    removePrefix: (finess) => removePrefix({ natId: finess, idPattern: finessWithoutPrefix}),
  },
  siretFormatter: {
    /**
     * @param {string|number} siret
     * @returns {string}
     */
    addPrefix: (siret) => addPrefix({ natId: siret, idPattern: siretWithPrefix, prefix: '3'}),
    /**
     * @param {string|number} siret
     * @returns {string}
     */
    removePrefix: (siret) => removePrefix({ natId: siret, idPattern: siretWithoutPrefix}),
  },
  rppsRangFormatter: {
    /**
     * @param {string|number} rppsRang
     * @returns {string}
     */
    addPrefix: (rppsRang) => addPrefix({ natId: rppsRang, idPattern: rppsRangWithPrefix, prefix: '4'}),
    /**
     * @param {string|number} rppsRang
     * @returns {string}
     */
    removePrefix: (rppsRang) => removePrefix({ natId: rppsRang, idPattern: rppsRangWithoutPrefix}),
  },
  rppsFormatter: {
    /**
     * @param {string|number} rpps
     * @returns {string}
     */
    addPrefix: (rpps) => addPrefix({ natId: rpps, idPattern: rppsWithPrefix, prefix: '8'}),
    /**
     * @param {string|number} rpps
     * @returns {string}
     */
    removePrefix: (rpps) => removePrefix({ natId: rpps, idPattern: rppsWithoutPrefix}),
  },
};
