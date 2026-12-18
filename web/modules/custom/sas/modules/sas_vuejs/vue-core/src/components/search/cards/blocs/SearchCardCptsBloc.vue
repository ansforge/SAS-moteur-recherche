<template>
  <div class="search-card-cpts-info">
    <div
      v-if="cardData.cptsInfos?.label"
      class="search-card-cpts-name"
    >
      <span>{{ cardData.cptsInfos.label }}</span>
    </div>

    <div
      v-if="cardData.cptsInfos?.phone"
      class="search-card-cpts-phone"
    >
      <SafeLink :link="`tel:${cardData.cptsInfos.phone}`">
        {{ cardData.cptsInfos.phone }}
      </SafeLink>
    </div>
  </div>

  <div
    v-if="areWeGlobalContext && cardData.ss_sas_cpts_finess"
    class="cluster-link-block"
  >
    <NodeClusterLink
      :type="NODE_TYPES.cpts"
      :finess="cardData.ss_sas_cpts_finess"
    />
  </div>
</template>

<script setup>
import NodeClusterLink from '@/components/shared/NodeClusterLink.vue';
import SafeLink from '@/components/sharedComponents/SafeLink.component.vue';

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
