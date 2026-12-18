<template>
  <div
    class="additional-information-wrapper"
    :class="triggerMode === 'title' ? 'trigger-title' : 'trigger-viewmore'"
  >
    <button
      v-if="triggerMode === 'title'"
      id="accordion-additional-information"
      type="button"
      :aria-controls="`collapse-additional-information-${cardId}`"
      :aria-expanded="!isPreview ? 'true' : 'false'"
      class="collapse-toggle vuejs-collapse-link tracking"
      @click.prevent="isPreview = !isPreview"
    >
      <strong class="additional-information-title">{{ additionalInfoTitle }}</strong>
      <i
        v-if="showArrowBtn"
        class="icon"
        :class="[{ 'icon-up': !isPreview }, { 'icon-down': isPreview }]"
      >
        <span class="sr-only">consulter les {{ additionalInfoTitle }}</span>
      </i>
    </button>
    <SlideUpDownRgaa
      :accordionId="`collapse-additional-information-${cardId}`"
      aria-labelledby="accordion-additional-information"
      :active="!isPreview"
      :duration="350"
      :useHidden="false"
      :initialHeight
    >
      <div
        ref="infoContainer"
        class="additional-information-text"
        :class="{ open: !isPreview && additionalInfo.length > 100 }"
      >
        <div class="additional-information-content">
          <p
            v-if="isString"
            v-html="$sanitize(previewInfo)"
          />

          <template v-else>
            <ul class="additional-skills-list resetul">
              <li
                v-for="(label, idx) in previewInfo"
                :key="`label-${idx}`"
              >
                {{ label }}
              </li>
            </ul>
          </template>
        </div>

        <button
          v-if="triggerMode === 'viewmore' && showArrowBtn"
          :aria-controls="`collapse-additional-information-${cardId}`"
          :aria-expanded="!isPreview"
          :aria-label="btnAriaLabel"
          class="collapse-toggle vuejs-collapse-link tracking"
          type="button"
          @click.prevent="isPreview = !isPreview"
        >
          {{ isPreview ? 'Voir plus' : 'Voir moins' }}
        </button>
      </div>
    </SlideUpDownRgaa>
  </div>
</template>
<script>

import { ref, computed } from 'vue';
import SlideUpDownRgaa from '@/components/sharedComponents/plugins/SlideUpDownRgaa.vue';

export default {
  components: {
    SlideUpDownRgaa,
},
  props: {
    additionalInfo: {
      type: [Array, String],
      default: () => ([]),
    },
    cardId: {
      type: Number,
      default: null,
    },
    additionalInfoTitle: {
      type: String,
      default: '',
    },
    triggerMode: {
      type: String,
      default: 'title',
    },
  },
  setup(props) {
    const isString = computed(() => typeof props.additionalInfo === 'string');

    const isPreview = ref(true);

    const previewInfo = computed(() => {
      if (isString.value) {
        if (!isPreview.value) {
          return props.additionalInfo;
        }

        const displayedString = props.additionalInfo.slice(0, 100);
        const partsWithLineReturn = displayedString.split('<br>');
        const isTruncated = props.additionalInfo.length > 100 || partsWithLineReturn.length > 2;

        return `${partsWithLineReturn.slice(0, 2).join('<br>')} ${isTruncated ? '...' : ''}`;
      }

      return (isPreview.value && props.additionalInfo.length > 2)
      ? props.additionalInfo.slice(0, 2)
      : props.additionalInfo;
    });

    const showArrowBtn = computed(() => {
      if (isString.value) {
        return (
          props.additionalInfo.length > 100
          || props.additionalInfo.split('<br>').length > 2
        );
      }

      return props.additionalInfo.length > 2;
    });

    const infoContainer = ref(null);
    const initialHeight = computed(() => Math.min(infoContainer.value?.offsetHeight ?? 0, 103).toString() || '0');

    const btnAriaLabel = computed(() => `Afficher ${isPreview.value ? 'plus' : 'moins'} d'informations`);

    return {
      isString,
      infoContainer,
      isPreview,
      initialHeight,
      previewInfo,
      showArrowBtn,
      btnAriaLabel,
    };
  },
};
</script>
