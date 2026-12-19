<template>
  <div
    class="search-card"
    :class="[
      `search-card-${mode}`,
    ]"
  >
    <div class="search-card-grid-col">
      <slot name="header" />
      <template v-if="mode === 'compact'">
        <slot name="address" />
      </template>
      <slot name="parentBloc" />
      <slot
        name="surnumerary"
        :emitButtonClick
      />
      <slot name="marketplace" />
    </div>

    <div class="search-card-grid-col">
      <template v-if="mode === 'compact'">
        <div class="search-card-grid-top-right-zone">
          <slot
            name="phoneNumber"
            :phoneNumber
          />
          <slot name="prefDoctor" />
        </div>
      </template>
      <template v-if="mode === 'long'">
        <slot
          name="phoneNumber"
          :phoneNumber
        />
        <slot name="address" />
      </template>
      <slot name="additional" />
      <template v-if="mode === 'compact'">
        <slot name="cptsDisabledMessage" />
        <slot name="calendar" />
      </template>
    </div>

    <template v-if="mode === 'long'">
      <div class="search-card-grid-col">
        <div class="search-card-grid-top-right-zone">
          <slot name="prefDoctor" />
        </div>
        <slot name="cptsDisabledMessage" />
        <slot name="calendar" />
      </div>
    </template>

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
/**
 * This component is used in collaboration with `SearchCard`.
 * It places the slots provided by `SearchCard` to form the right layout depending of the mode (compact or long).
 * It also handles the surnumerary orientation modal.
 */
import { computed } from 'vue';
import OrientationConst from '@/const/orientation.const';
import OrientationModal from '@/components/searchComponents/orientationModal/OrientationModal.component.vue';

/**
 * @typedef {Object} Props
 * @property {import('@/types').ICard} cardData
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

const emit = defineEmits(['open-orientation-modal', 'close-orientation-modal', 'go-to-cpts-page']);

const emitButtonClick = () => {
  emit('open-orientation-modal');
};

const phoneNumber = computed(() => props.cardData?.finalPhoneNumber);

const cardTypeOrientation = OrientationConst.SURNUMERAIRE;
</script>
