<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue';
import { useResizeObserver } from '@vueuse/core';

const props = defineProps({
  id: {
    type: String,
    default: 'sas-slider',
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: 100,
  },
  label: {
    type: String,
    required: true,
  },
  step: {
    type: Number,
    default: 1,
  },
  message: {
    type: String,
    default: '', // or null, or undefined
  },
  prefix: {
    type: String,
    default: '',
  },
  suffix: {
    type: String,
    default: '',
  },
  small: {
    type: Boolean,
    default: false,
  },
  hideIndicators: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const slider = defineModel({
  required: true,
  type: Number,
  set(value) {
    return typeof value === 'number' ? value : Number(value);
  }
});


const emit = defineEmits(['input:released']);

/**
 * Interaction handling for `input:released`.
 *
 * Two flags coordinate pointer (drag/click) and keyboard (arrow keys) paths
 * so the value is emitted exactly once per interaction:
 *
 * - `isPointerActive` — true between pointerdown and unlock. While true the
 *   container width is frozen (inline style) to prevent flex reflow from
 *   changing the range-to-pixel mapping mid-drag.
 *
 * - `emittedSinceLastInput` — true after a pointer-initiated emit, reset on
 *   every `input` event. Prevents blur from re-emitting a value that was
 *   already committed by `change`, unless the user made additional keyboard
 *   adjustments after releasing the pointer.
 *
 * Pointer path:  @pointerdown → lock() → drag → @change → emit() + unlock() (nextTick)
 * Keyboard path: @focus → arrow keys (input events) → @blur → emit()
 * Combined:      pointer emit → arrow keys (reset flag) → @blur → emit()
 */
const input = useTemplateRef('input');
const rangeGroup = useTemplateRef('rangeGroup');
const inputWidth = ref(0);

let isPointerActive = false;
let emittedSinceLastInput = false;

/** @listens pointerdown — freeze container width to prevent reflow during drag. */
function lockLayout() {
  isPointerActive = true;
  const el = rangeGroup.value;
  if (!el) return;
  el.style.width = `${el.offsetWidth}px`;
  el.style.flexGrow = '0';
}

/** Restore natural flex sizing. Also called on pointercancel. */
function unlockLayout() {
  isPointerActive = false;
  const el = rangeGroup.value;
  if (!el) return;
  el.style.width = '';
  el.style.flexGrow = '';
}

/** @listens change — fires once on pointer release; ignored for keyboard. */
function handleChange() {
  if (!isPointerActive) return;
  emittedSinceLastInput = true;
  emit('input:released', Number(slider.value));
  nextTick(unlockLayout);
}

/** @listens input — resets the emit guard so a subsequent blur can fire. */
function handleInput() {
  emittedSinceLastInput = false;
}

/** @listens blur — commits the value for keyboard-only interactions. */
function handleBlur() {
  if (isPointerActive) unlockLayout();
  if (emittedSinceLastInput) {
    emittedSinceLastInput = false;
    return;
  }
  emit('input:released', Number(slider.value));
}

useResizeObserver(input, (entries) => {
  const { width } = entries[0]?.contentRect || {};
  inputWidth.value = width ?? inputWidth.value;
});

const stepped = computed(() => props.step !== undefined);

const outputStyle = computed(() => {
  const translateXValue = (slider.value - props.min) / (props.max - props.min) * inputWidth.value;
  return `transform: translateX(${translateXValue}px) translateX(-${translateXValue / inputWidth.value * 100}%);`;
});

const rangeStyle = computed(() => {
  const range = props.max - props.min;
  const ratioRight = (slider.value - props.min) / range;
  const innerPadding = props.small ? 12 : 24;
  const stepWidth = (inputWidth.value - innerPadding) / (range / ((props.step ?? 1) + 1));

  return {
    '--progress-right': `${(ratioRight * inputWidth.value).toFixed(2)}px`,
    ...(stepped.value ? { '--step-width': `${Math.floor(stepWidth)}px` } : {}),
  };
});

const outputValue = computed(() => {
  return (props.prefix ?? '') + slider.value + (props.suffix ?? '');
});

onMounted(() => {
  inputWidth.value = input.value?.offsetWidth ?? 0;
});
</script>


<template>
  <div
    :id="`${id}-group`"
    ref="rangeGroup"
    class="fr-range-group"
    :class="{ 'fr-range-group--error': message }"
  >
    <label
      :id="`${id}-label`"
      class="fr-label"
    >
      <slot name="label">{{ label }}</slot>
    </label>

    <div
      class="fr-range"
      data-fr-js-range="true"
      :class="{
        'fr-range--sm': small,
      }"
      :style="rangeStyle"
    >
      <span
        ref="output"
        class="fr-range__output"
        :style="outputStyle"
      >{{ outputValue }}</span>

      <input
        :id
        ref="input"
        v-model="slider"
        type="range"
        :min
        :max
        :step
        :disabled
        :aria-disabled="disabled"
        :aria-labelledby="`${id}-label`"
        @pointerdown="lockLayout"
        @input="handleInput"
        @change="handleChange"
        @blur="handleBlur"
        @pointercancel="unlockLayout"
      >

      <span
        v-if="!hideIndicators"
        class="fr-range__min"
        aria-hidden="true"
      >{{ min }}</span>
      <span
        v-if="!hideIndicators"
        class="fr-range__max"
        aria-hidden="true"
      >{{ max }}</span>
    </div>
  </div>
</template>
