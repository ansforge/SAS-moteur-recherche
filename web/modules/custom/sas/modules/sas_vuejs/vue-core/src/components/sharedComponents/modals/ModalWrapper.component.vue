<template>
  <Teleport :to="teleportTo">
    <div
      :id="modalId"
      class="wrapper-vuemodal-sas"
    >
      <!-- Backdrop -->
      <div
        id="backdrop"
        class="fade in modal-backdrop"
        @pointerup="$emit('on-close-modal')"
      />

      <!-- Modal header -->
      <div
        class="ui-dialog ui-widget ui-widget-content vuemodal-sas"
        :class="modalClass"
        :style="customStyle"
      >
        <!-- Focus management start -->
        <div
          ref="firstFocusModal"
          class="firstfocusmodal"
          aria-labelledby="ui-id-1"
          tabindex="0"
        />

        <!-- Modal title -->
        <div class="ui-dialog-titlebar">
          <span
            id="ui-id-1"
            class="ui-dialog-title"
          >
            {{ title }}
          </span>

          <!-- Close button -->
          <button
            type="button"
            class="ui-dialog-titlebar-close"
            title="Close"
            @pointerup="$emit('on-close-modal')"
          >
            <span class="ui-button-icon ui-icon ui-icon-closethick" />
            <span class="ui-button-icon-space" />
            Close
          </button>
        </div>

        <!-- Modal content -->
        <div class="ui-dialog-content">
          <slot />
        </div>

        <!-- Focus management end -->
        <div
          ref="lastFocusModal"
          class="lastfocusmodal"
          tabindex="0"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';

const props = defineProps({
  ariaLabelledby: {
    type: String,
    default: 'titlemodale',
  },
  title: {
    type: String,
    default: '',
  },
  modalClass: {
    type: String,
    default: '',
  },
  fallbackFocusElementSelector: {
    type: String,
    default: '',
  },
  modalId: {
    type: String,
    default: 'vuemodal-sas',
  },
  teleportTo: {
    type: String,
    default: 'body',
  },
  customStyle: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['on-close-modal']);

const firstFocusModal = ref(null);
const lastFocusModal = ref(null);
const previousFocusedElement = ref(null);

const keydownEvent = (e) => {
  if (e.code === 'Escape') {
    emit('on-close-modal');
  }

  if (e.code === 'Tab' && document.activeElement === lastFocusModal.value) {
    firstFocusModal.value.focus();
  }

  if (e.shiftKey && e.code === 'Tab' && document.activeElement === firstFocusModal.value) {
    lastFocusModal.value.focus();
  }
};

onMounted(() => {
  previousFocusedElement.value = document.activeElement;
  firstFocusModal.value.focus();
  document.body.classList.add('modal-open');
  document.body.addEventListener('keydown', keydownEvent);
});

onUnmounted(() => {
  document.body.classList.remove('modal-open');
  document.body.removeEventListener('keydown', keydownEvent);

  if (previousFocusedElement.value) {
    previousFocusedElement.value.focus();
  }

  if (
    document.activeElement !== previousFocusedElement.value
    && props.fallbackFocusElementSelector
  ) { // The original element has disappeared from the DOM
    const fallbackFocusElement = document.querySelector(props.fallbackFocusElementSelector);
    if (fallbackFocusElement) {
      fallbackFocusElement.focus();
    }
  }
});

</script>
