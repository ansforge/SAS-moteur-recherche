<template>
  <div class="formation-bloc-file d-flex">
    <i class="icon icon-download" />
    <a
      :href="$sanitizeUrl(fileUrl)"
      download="download"
      @mousedown="trackData($event)"
    >Télécharger: {{ fileName }}</a>
  </div>
</template>

<script>
import { computed } from 'vue';
import { useEulerian } from '@/composables';
import {
  getTitlesHierarchyStringFromElement,
} from '@/helpers';

export default {
  props: {
    component: {
      type: String,
      default: 'FileBloc',
    },
    content: {
      type: Object,
      default: () => ({}),
    },
    type: {
      type: String,
      default: 'file',
    },
  },
  setup(props) {
    const fileUrl = computed(() => props.content.file);
    const fileName = computed(() => {
      const currentName = decodeURI(fileUrl.value.split('/').at(-1));
      return currentName.length > 25 ? `${currentName.slice(0, 25)}...` : currentName;
    });

    const {
      addTrackingData,
      sendDataToEulerian,
    } = useEulerian();

    function trackData(event) {
      const clickedElement = event.target;
      const headingHierarchy = getTitlesHierarchyStringFromElement(clickedElement);
      const docName = decodeURI(fileUrl.value.split('/').at(-1));
      const filetype = docName.split('.').pop();

      addTrackingData('actionname', `download_${headingHierarchy}`);
      addTrackingData('actionlabel', `download,content,${filetype},${docName},${document.title}`);
      sendDataToEulerian(true);
    }

    return {
      fileUrl,
      fileName,
      trackData,
    };
  },
};
</script>
