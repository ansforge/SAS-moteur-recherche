import { defineStore } from 'pinia';
import { watch } from 'vue';

import { useQueue } from '@/composables/useQueue';

/**
 * This store let deep children indicate that an action should occur somewhere.
 * Anything can register a callback to react to any event.
 * Prefer using native emits/v-on when possible to not bloat this store.
 * Use this store as a last resort if the components you want to be interacting are too far from each other in the component tree.
 *
 * @todo Think of a freeing method for callbacks (maybe a `once` attribute?)
 */
export const useActions = defineStore('actions', () => {
  const actions = useQueue();

  const pushAction = (action) => {
    actions.value.push(action);
  };

  const actionCallbacks = [];
  const registerCallback = async (cb) => {
    actionCallbacks.push(cb);
  };

  watch(() => actions.value.size, async (newSize, oldSize) => {
    if (newSize <= oldSize) {
      // Only process on push
      return;
    }

    const action = actions.value.pop();
    if (!action) return;

    for (const cb of actionCallbacks) {
      await cb(action);
    }
  });

  return {
    pushAction,
    registerCallback,

    // For debug purposes
    actions,
  };
});
