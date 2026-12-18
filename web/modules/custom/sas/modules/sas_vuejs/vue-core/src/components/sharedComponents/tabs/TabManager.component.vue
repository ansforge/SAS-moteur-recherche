<template>
  <div class="tab-manager">
    <div :class="tabsContainerClass">
      <TabNavigation
        :tabList
        :currentTab
        :mainTitle
        @on-tab-click="onTabChange"
      />
    </div>

    <div
      :id="`tabpanel-${currentTab.id}`"
      class="tabpanel-container"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="currentTab.id"
    >
      <slot name="tabContent" />
    </div>
  </div>
</template>

<script>
import { ref, watchEffect } from 'vue';

import TabNavigation from '@/components/sharedComponents/tabs/TabNavigation.component.vue';

export default {
  components: {
    TabNavigation,
  },
  props: {
    /**
     * an array of tabs that has to respect
     * at least this structure
     * [{ id: 'adresses', label: 'Vos adresses' }]
     */
    tabList: {
      type: Array,
      default: () => ([]),
    },
    mainTitle: {
      type: String,
      default: '',
    },
    defaultTab: {
      type: Object,
      default: () => ({}),
    },
    tabsContainerClass: {
      type: Array,
      default: () => ([]),
    },
  },
  emits: ['on-tab-change'],
  setup(props, { emit }) {
    /**
     * a tab must respect at least this structure
     * { id: 'adresses', label: 'Vos adresses' }
     */
    const currentTab = ref({});

    function onTabChange(tab) {
      currentTab.value = tab;
      emit('on-tab-change', tab);
    }

    watchEffect(() => {
      currentTab.value = props.defaultTab;
    });

    return {
      currentTab,
      onTabChange,
    };
  },
};
</script>
