<template>
  <div
    class="search-card search-card-cpts"
    :class="[
      `search-card-${mode}`,
    ]"
  >
    <div class="search-card-grid-col">
      <slot name="header" />

      <template v-if="mode === 'compact'">
        <slot name="address" />
      </template>

      <slot
        name="surnumerary"
        :emitButtonClick
      />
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

        <slot name="address" />
      </template>
    </div>

    <div class="search-card-full-col">
      <slot name="additional" />

      <template v-if="showClusterLink">
        <hr class="cluster-link-separator">

        <NodeClusterLink
          :type="NODE_TYPES.msp"
          :finess="cardData.ss_field_identifiant_finess"
        />
      </template>
    </div>

    <div class="search-card-other-zone">
      <!--orientation modal-->
      <OrientationModal
        v-if="showOrientationModal"
        :cardData
        :type="cardTypeOrientation"
        @close="$emit('close-orientation-modal')"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue';

import { NODE_TYPES } from '@/const';
import OrientationConst from '@/const/orientation.const';

import { phoneHelper } from '@/helpers';

import NodeClusterLink from '@/components/shared/NodeClusterLink.vue';
import OrientationModal from '@/components/searchComponents/orientationModal/OrientationModal.component.vue';

/**
 * @typedef {Object} Props
 * @property {import('@/types').CptsCard} cardData
 * @property {string} mode
 * @property {boolean} showOrientationModal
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
  showOrientationModal: {
    type: Boolean,
    default: false,
  },
});

const searchContext = inject('searchContext', null);
const areWeGlobalContext = computed(() => searchContext?.value !== NODE_TYPES.msp.id);

const showClusterLink = computed(() => {
  return areWeGlobalContext.value;
});

const phoneNumber = computed(() => phoneHelper.formatPhoneNumber(props.cardData?.tm_X3b_und_field_phone_number?.[0]));

const cardTypeOrientation = OrientationConst.SURNUMERAIRE;

const emit = defineEmits(['open-orientation-modal', 'close-orientation-modal']);

const emitButtonClick = () => {
  emit('open-orientation-modal');
};
</script>
