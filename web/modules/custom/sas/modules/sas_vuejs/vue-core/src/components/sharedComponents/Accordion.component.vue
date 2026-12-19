<template>
  <div
    class="accordion box"
    :class="{ disable }"
  >
    <button
      class="btn-collapse btn-accordion"
      type="button"
      :aria-expanded="open"
      aria-controls="collapseDoctors"
      data-once="collapse"
      :disabled="disable"
      @click="open = !open"
    >
      <slot name="title" />
    </button>
    <div
      v-show="open"
      class="collapse"
    >
      <div class="collapse-container">
        <slot name="content" />
      </div>
    </div>
  </div>
</template>
<script>
import { ref } from 'vue';

export default {
  name: 'Accrodion',
  props: {
    disable: {
      type: Boolean,
      default: false,
    },
    defaultState: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const open = ref(props.defaultState);

    return {
      open,
    };
  },
};
</script>
