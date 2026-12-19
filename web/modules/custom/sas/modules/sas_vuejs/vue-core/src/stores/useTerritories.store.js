import { defineStore } from 'pinia';
import { reactive } from 'vue';

/**
 * This store simply holds a map of territories with their respective drupalId and sasId (sas-api)
 * It is needed by the orientation mechanism because
 * we must pass the sasId whereas it is the drupal one that is indexed in solr right now
 */
export const useTerritories = defineStore('territories', () => {

  /** @type {import('vue').Reactive<Map<string, string>>} */
  const territoriesMap = reactive(new Map());

  function initTerritoriesMap(raw) {
    territoriesMap.clear();

    for (const { drupalId, sasApiId } of raw) {
      territoriesMap.set(drupalId, sasApiId);
    }
  }

  return {
    territoriesMap,
    initTerritoriesMap,
  };
});
