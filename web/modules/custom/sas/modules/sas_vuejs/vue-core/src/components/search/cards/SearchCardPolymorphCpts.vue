<template>
  <div
    class="search-card search-card-cpts"
    :class="[
      `search-card-${mode}`,
    ]"
  >
    <div class="search-card-grid-col">
      <slot name="header" />
    </div>

    <div class="search-card-grid-col">
      <template v-if="mode === 'compact'">
        <div class="search-card-grid-top-right-zone">
          <slot
            name="phoneNumber"
            :phoneNumber
          />
        </div>
      </template>
      <template v-if="mode === 'long'">
        <slot
          name="phoneNumber"
          :phoneNumber
        />
      </template>
    </div>

    <div class="search-card-full-col">
      <slot name="additional" />
      <template v-if="showClusterLink">
        <hr class="cluster-link-separator">
        <NodeClusterLink
          :type="NODE_TYPES.cpts"
          :finess="cardData.ss_field_identifiant_finess"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue';
import NodeClusterLink from '@/components/shared/NodeClusterLink.vue';
import { NODE_TYPES } from '@/const';
import { phoneHelper } from '@/helpers';

/**
 * @typedef {Object} Props
 * @property {import('@/types').CptsCard} cardData
 * @property {string} mode
 */
/** @type {Props} */
const props = defineProps({
  cardData: {
    type: Object,
    default: () => ({}),
  },
  mode: {
    type: String,
    required: true,
  },
});

const searchContext = inject('searchContext', null);
const areWeGlobalContext = computed(() => searchContext?.value !== NODE_TYPES.cpts.id);

const showClusterLink = computed(() => {
  return areWeGlobalContext.value && props.cardData.its_sas_structure_practitioner_count > 0;
});

const phoneNumber = computed(() => phoneHelper.formatPhoneNumber(props.cardData.sm_sas_cpts_care_deal_phones?.[0]));

</script>
