<template>
  <component
    :is="actualComponent"
    :cardData
    :areWeGlobalContext
  />
</template>

<script setup>
import { computed, inject } from 'vue';
import SearchCardCptsBloc from './SearchCardCptsBloc.vue';
import SearchCardMspBloc from './SearchCardMspBloc.vue';

import { DEFAULT_SEARCH_ID } from '@/composables';

const props = defineProps({
  cardData: {
    type: Object,
    default: () => ({}),
  },
});

const actualComponent = computed(() => {
  switch (props.cardData.its_sas_participation_via) {
    case 2: return SearchCardCptsBloc;
    case 3: return SearchCardMspBloc;
    default: return null;
  }
});

const searchContext = inject('searchContext', null);
const areWeGlobalContext = computed(() => (searchContext?.value === DEFAULT_SEARCH_ID));

</script>
