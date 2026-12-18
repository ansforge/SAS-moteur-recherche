<template>
  <div
    v-if="areWeGlobalContext && cardData.ss_sas_cpts_finess"
    class="cluster-link-block"
  >
    <NodeClusterLink
      :type="NODE_TYPES.msp"
      :finess="cardData.ss_sas_cpts_finess"
    />
  </div>
</template>

<script setup>
import NodeClusterLink from '@/components/shared/NodeClusterLink.vue';

import { NODE_TYPES } from '@/const';

defineProps({
  cardData: {
    type: Object,
    default: () => ({}),
  },
  areWeGlobalContext: {
    type: Boolean,
    required: true,
  }
});

</script>
