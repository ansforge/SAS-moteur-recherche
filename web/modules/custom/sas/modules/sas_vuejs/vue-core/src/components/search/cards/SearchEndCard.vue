<template>
  <div class="search__end__results__container">
    L’ensemble de l’offre de soins avec disponibilité a été proposé.
    {{ SAS_RELAUNCH_IN_OVERBOOKING_MODE_SENTENCE }}

    <a
      href="#"
      class="link"
      @click.prevent="switchToLvl2"
    >
      Rechercher en sus des disponibilités
    </a>
  </div>
</template>
<script setup>
import { useScroll } from '@/composables';
import { SAS_RELAUNCH_IN_OVERBOOKING_MODE_SENTENCE } from '@/const';

const emit = defineEmits(['search:switch-to-lvl-2']);

const { scrollToTop } = useScroll();

const switchToLvl2 = () => {
    emit('search:switch-to-lvl-2');
    scrollToTop();
};

</script>