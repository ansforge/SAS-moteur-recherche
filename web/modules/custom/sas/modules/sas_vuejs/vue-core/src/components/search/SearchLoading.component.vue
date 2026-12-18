<template>
  <Spinner>
    <slot>
      Recherche de l’offre de soins disponible
    </slot>
  </Spinner>
</template>
<script>
import Spinner from '@/components/sharedComponents/loader/Spinner.component.vue';

export default {
  components: {
    Spinner,
  },
};
</script>
