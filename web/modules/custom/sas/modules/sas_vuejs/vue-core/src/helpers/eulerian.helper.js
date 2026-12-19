// https://eulerian.wiki/doku.php?id=fr:modules:collect:onsite_collection:eaactions

const noop = () => {
  // This is intentional
};

/**
 * Function that cleans the string given as parameter for Eulerian.
 * @returns {(text: string) => string | noop}
 */
export const eaCleanString = () => (window.EA_cleanString ?? noop);

/**
 * Get Eulerian attributes.
 * @returns {(element: Element) => object | noop}
 */
export const eaGetAttributes = () => (window.EA_getAttributes ?? noop);

/**
 * Convert associative array to Eulerian datalayer (before pushing it).
 * @returns {(data: object) => [] | noop}
 */
export const eaPrepare2Push = () => (window.EA_prepare2Push ?? noop);

/**
 * Convert associative array to Eulerian datalayer (before pushing event).
 * @returns {(data: object) => [] | noop}
 */
export const eaPrepare2PushEvent = () => (window.EA_prepare2PushEvent ?? noop);

/**
 * Dispatch eulerian data layer
 * @returns {(eventType: string?, dataToSend: object | array) => [] | noop}
 * The eventType parameter is optional and can be any of the following string: ["action", "button", "download", "event", "link"]
 */
export const eaPush = () => (window.EA_push ?? noop);
