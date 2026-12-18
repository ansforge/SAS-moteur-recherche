import { useTemplateRef } from 'vue';

import {
  useActions,
} from '@/stores';

/**
 * This composable is used to enable the search panel mechanism.
 *
 * @param {string} panelId
 */
export const useSearchPanel = (panelId) => {
  const actionStore = useActions();

  const panel = useTemplateRef(panelId);

  actionStore.registerCallback(async ({ type, payload }) => {
    if (type !== 'panel:open') return;

    panel.value.toggle(payload);
  });
};
