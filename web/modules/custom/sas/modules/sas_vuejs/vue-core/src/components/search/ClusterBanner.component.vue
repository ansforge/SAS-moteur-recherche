<template>
  <div
    id="reset-cluster"
    class="views-row cluster-displaying"
  >
    <button
      class="reset-marker-click sas-icon-back"
      type="button"
      @click.prevent="$emit('return-to-list')"
    >
      Retour à la recherche
    </button>
    <div class="block-addr">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineEmits(['return-to-list']);
</script>
