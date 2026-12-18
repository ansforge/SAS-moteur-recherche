<template>
  <div class="search-list">
    <SearchNoResult
      v-if="show?.showNoResult"
      @search:switch-to-lvl-2="$emit('search:switch-to-lvl-2')"
    />

    <template v-else>
      <ul class="search-card-list">
        <li
          v-for="(card, idx) in cardList"
          :id="`search-card-${card.its_nid}`"
          :key="`card-list-item-${idx}`"
          class="search-card-item"
          :class="[
            { active: card.its_nid === currentHoveredCardId },
            { 'large-card': miniMap },
          ]"
          @pointerenter="onMouseEnterCard(card)"
          @pointerleave="onMouseLeaveCard(card)"
        >
          <SearchCard
            :key="`card-item-${card.its_nid}`"
            :cardData="card"
            :cardIndex="idx"
            :miniMap
          />
        </li>

        <li
          v-if="show?.showLoader"
          class="search-loader"
          data-cy="search-loader"
        >
          <SearchLoading>
            {{ show.loaderMessage }}
          </SearchLoading>
        </li>

        <li
          v-if="show?.showEndOfSearchMessage"
          class="search__end__results"
        >
          <SearchEndCard
            @search:switch-to-lvl-2="$emit('search:switch-to-lvl-2')"
          />
        </li>
      </ul>
      <slot name="pagination" />
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';

import SearchCard from '@/components/search/cards/SearchCard.vue';
import SearchNoResult from '@/components/search/SearchNoResult.component.vue';
import SearchLoading from '@/components/search/SearchLoading.component.vue';
import SearchEndCard from '@/components/search/cards/SearchEndCard.vue';


/**
 * @typedef {Object} ShowOptions
 * @property {boolean} showLoader
 * @property {string?} loaderMessage
 * @property {boolean} showNoResult
 * @property {boolean} showEndOfSearchMessage
 */

/**
 * @typedef {Object} Props
 * @property {import('@/types').ICard[]} cardList
 * @property {boolean} miniMap
 * @property {ShowOptions} show
 */

defineProps({
  cardList: {
    type: Array,
    default: () => ([]),
  },
  miniMap: {
    type: Boolean,
    default: false,
  },
  show: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits([
  'card:hovered',
  'search:switch-to-lvl-2'
]);

/** @type {import('vue').Ref<string | null>} */
const currentHoveredCardId = ref(null);

/**
 * @param {import('@/types').ICard} card
 */
function onMouseEnterCard(card) {
  currentHoveredCardId.value = card?.its_nid || null;
  emit('card:hovered', card.its_nid ?? NaN, true);
}

/**
 * @param {import('@/types').ICard} card
 */
function onMouseLeaveCard(card) {
  currentHoveredCardId.value = null;
  emit('card:hovered', card.its_nid ?? NaN, false);
}

</script>
