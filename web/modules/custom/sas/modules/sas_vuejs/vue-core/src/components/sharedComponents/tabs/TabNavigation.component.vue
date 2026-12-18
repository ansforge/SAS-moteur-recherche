<template>
  <div class="tabs-container">
    <h3 id="tablist-title">
      {{ mainTitle ?? 'Chargement en cours' }}
    </h3>

    <div
      role="tablist"
      class="tablist-wrapper"
      aria-labelledby="tablist-title"
    >
      <button
        v-for="tabItem of tabList"
        :id="tabItem.id"
        :key="tabItem.id"
        class="tab-item"
        :class="{ selected: tabItem.id === currentTab.id }"
        type="button"
        role="tab"
        :aria-selected="tabItem.id === currentTab.id"
        :aria-controls="`tabpanel-${tabItem.id}`"
        @click="onTabClick(tabItem)"
      >
        <span class="tab-item-label">{{ tabItem.label }}</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    tabList: {
      type: Array,
      default: () => ([]),
    },
    currentTab: {
      type: Object,
      default: () => ({}),
    },
    mainTitle: {
      type: String,
      default: '',
    },
  },
  emits: ['on-tab-click'],
  setup(props, { emit }) {
    function onTabClick(tabItem) {
      if (props.currentTab.id !== tabItem.id) {
        emit('on-tab-click', tabItem);
      }
    }

    return {
      onTabClick,
    };
  },
};
</script>
