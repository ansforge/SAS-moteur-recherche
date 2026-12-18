<template>
  <tr class="effector-list-element">
    <td class="effector-list-info">
      {{ title }}
    </td>
    <td class="effector-list-info">
      {{ rpps }}
    </td>
    <td class="effector-list-info">
      {{ speciality }}
    </td>
    <td class="effector-list-info">
      Inscrit le {{ updatedDate }}
    </td>
    <td>
      <button
        class="effector-list-remove-btn"
        type="button"
        aria-label="Retirer l'effecteur"
        @click="removeEffector"
      >
        <i class="icon icon-close" />
      </button>
    </td>
  </tr>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  effector: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['open-modal-delete-effector']);

const rpps = computed(() => props.effector.rpps ?? '');
const updatedDate = computed(() => props.effector.settings_updated ?? '');
const speciality = computed(() => props.effector.speciality ?? '');
const title = computed(() => props.effector.title ?? '');

function removeEffector() {
  emit('open-modal-delete-effector', props.effector);
}
</script>
