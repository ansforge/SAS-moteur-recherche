<template>
  <div>
    <!--title + spé-->
    <slot name="headline">
      <!--specialities-->
      <!--sas participation + icon-->
    </slot>

    <!--cpts/msp link-->
    <slot name="clusterLink" />

    <slot name="phoneNumber">
      <!--tel cpts / msp -->
      <!--tel -->
    </slot>

    <slot name="additional" />

    <slot name="address" />

    <!-- map -->
    <PanelMap
      v-if="card.type !== 'cpts'"
      :card
    />
  </div>
</template>

<script setup>
import { defineProps } from 'vue';

import PanelMap from './PanelMap.vue';

/**
 * @typedef {Object} Props
 * @property {import('@/types').ICard} cardData
 */
/** @type {Props} */
const props = defineProps({
  card: {
    type: Object,
    default: () => ({}),
  },
});
</script>
