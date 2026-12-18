<template>
  <div
    class="db-parameters"
    :class="[
      { 'has-parameters': hasSettings },
      { 'no-parameter': !hasSettings },
    ]"
  >
    <h2 v-if="titleTxt">
      {{ titleTxt }}
    </h2>

    <div class="db-parameters-list">
      <ul
        v-if="hasSettings"
        class="resetul list-service-data"
      >
        <li
          v-for="(setting, idx) in allSettings"
          :key="idx"
          :class="[setting.isActive ? 'on' : 'off']"
        >
          {{ setting.label }}
        </li>
      </ul>

      <span
        v-if="!hasSettings"
        class="no-parameters-msg"
        aria-label="Veuillez renseigner vos paramètres"
      >Veuillez renseigner vos paramètres</span>

      <button
        class="btn-highlight"
        type="button"
        @click="openModal"
      >
        Éditer
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  titleTxt: {
    type: String,
    default: '',
  },
  allSettings: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['show-modal']);

function openModal() {
  emit('show-modal');
}

const hasSettings = computed(() => props.allSettings.length > 0);
</script>
