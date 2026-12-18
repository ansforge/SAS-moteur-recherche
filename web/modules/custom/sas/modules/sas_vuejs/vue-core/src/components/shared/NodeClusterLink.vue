<template>
  <button
    class="cluster-link"
    type="button"
    @click="tryToEnterNodeCluster(finess)"
  >
    <slot>
      Voir les professionnels de la {{ type.id.toUpperCase() }}
    </slot>
  </button>
</template>

<script setup>
import { computed, defineEmits } from 'vue';
import { NODE_TYPES } from '@/const';
import { useActions } from '@/stores';

const props = defineProps({
  type: {
    type: Object,
    required: true,
  },
  finess: {
    type: String,
    required: true,
  },
});

const emits = defineEmits(['enter-node-cluster']);

const actionStore = useActions();

const shouldForceLevel2 = computed(() => (
  props.type === NODE_TYPES.msp
  || props.type === NODE_TYPES.cpts
));

function tryToEnterNodeCluster(finess) {
  actionStore.pushAction({
    type: `${props.type.id}:enter-cluster`,
    payload: {
      finess,
      forceLevel2: shouldForceLevel2.value,
    },
  });
  emits('enter-node-cluster');
}
</script>
