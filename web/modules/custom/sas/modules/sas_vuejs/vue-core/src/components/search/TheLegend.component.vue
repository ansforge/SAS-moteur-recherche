<template>
  <ul class="legend-table">
    <!-- Today -->
    <li
      v-if="!chipsToHide.today"
      class="tag"
    >
      <span class="chip chip-blue" />
      {{ legendSettings.today }}
    </li>

    <!-- Next days -->
    <li
      v-if="!chipsToHide.nextDays"
      class="tag"
    >
      <span class="chip chip-green" />
      {{ legendSettings.nextDays }}
    </li>

    <!-- CPTS slots -->
    <li
      v-if="!chipsToHide.cpts"
      class="tag"
    >
      <span class="chip-cpts-slots" />
      {{ legendSettings.cptsSlots }}
    </li>

    <!-- Modalities -->
    <li class="legend-modalities">
      <div
        v-for="(modality, idx) in legendSettings.modalities"
        :key="`legend-modality-${idx}`"
        class="legend-modality"
      >
        <span class="tag-letter">{{ modality.initial }}</span><span class="modality-snp-label">{{ modality.text }}</span>
      </div>
    </li>
  </ul>
</template>

<script setup>
const props = defineProps({
  settings: {
    type: Object,
    default: () => ({}),
  },
  chipsToHide: {
    type: Object,
    default: () => ({
      today: false,
      nextDays: false,
      cpts: false,
    }),
  }
});

const legendSettings = {
  today: 'AUJOURD\'HUI',
  nextDays: 'PROCHAINS JOURS',
  cptsSlots: 'CPTS',
  modalities: [
    {
      initial: 'C',
      text: 'Consultation en cabinet',
    },
    {
      initial: 'T',
      text: 'Téléconsultation',
    },
    {
      initial: 'D',
      text: 'Visite à domicile',
    },
  ],
  ...props.settings,
};

</script>
