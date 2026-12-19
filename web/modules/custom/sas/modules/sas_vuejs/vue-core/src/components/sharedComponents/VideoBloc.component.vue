<template>
  <div
    v-if="!hasConsent"
    class="video-consent-placeholder"
  >
    <h3>YouTube est désactivé.</h3>

    <p>Autorisez le dépôt de cookies pour accéder à cette fonctionnalité</p>

    <button
      class="video-allow-consent-btn"
      type="button"
      title="Autorisez le dépôt de cookies pour accéder au service YouTube"
      @click="acceptCookies"
    >
      Autoriser
    </button>
  </div>

  <iframe
    v-else
    :id="`player-${videoTitle}`"
    type="text/html"
    :title="videoTitle"
    :width="dimensions.width"
    :height="dimensions.height"
    allowfullscreen="1"
    :src="parsedVideoUrl"
  />
</template>

<script setup>
import { defineProps, computed, ref, onMounted } from 'vue';
import { videoUrlConvert } from '@/helpers';

const props = defineProps({
  contentOrigin: {
    type: String,
    default: 'youtube',
  },
  contentUrl: {
    type: String,
    required: true,
  },
  dimensions: {
    type: Object,
    default: () => ({ width: 640, height: 360 }),
  },
  videoTitle: {
    type: String,
    default: 'Youtube video',
  }
});

const currentVideoId = computed(() => {
  return videoUrlConvert.extractVideoId(props.contentUrl);
});

const parsedVideoUrl = computed(() => {
  if (!hasConsent.value) {
    return `https://www.youtube-nocookie.com/embed/${currentVideoId.value}?enablejsapi=1&rel=0&playsinline=1`;
  }

  return videoUrlConvert.streamingPlatformEmbedUrlGenerator(props.contentUrl);
});

const hasConsent = ref(false);
onMounted(() => {
  // init consent
  if (window?.orejime?.manager) {
    hasConsent.value = window.orejime.manager.getConsent(props.contentOrigin);
  }

  // need to listen for cookie changements to update consent
  window.orejime?.manager?.on(
    'update',
    (updatedConsents) => {
      hasConsent.value = updatedConsents[props.contentOrigin];
    }
  );
});

const acceptCookies = () => {
  if (window?.orejime?.manager) {
    window.orejime.manager.setConsent(props.contentOrigin, true);
  }
};
</script>
