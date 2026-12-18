<template>
  <fieldset>
    <slot name="legend">
      <legend>Select an option:</legend>
    </slot>

    <div
      v-for="(opt, index) in options"
      :key="index"
      :class="radioClass"
    >
      <input
        :id="opt.id"
        v-model="selected"
        type="radio"
        :value="opt.label"
        :disabled="opt.disabled"
      >
      <label
        :for="opt.id"
        :data-cy="opt.dataCy"
      >
        {{ opt.label }}
      </label>
    </div>
  </fieldset>
</template>

<script setup>
const props = defineProps({
  options: {
    type: Array,
    required: true,
  },
  radioClass: {
    type: String,
    default: '',
  },
});

const selected = defineModel({
  type: Boolean,
  required: true,
});
</script>
