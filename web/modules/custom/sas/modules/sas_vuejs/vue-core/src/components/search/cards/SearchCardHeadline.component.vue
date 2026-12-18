<template>
  <div class="search-card-title">
    <!--logo participation au SAS-->
    <i
      v-if="showSasParticipation"
      :title="sasParticipationLabel"
      class="sas-icon sas-icon-cnam"
      aria-hidden="true"
    >
      <span class="sr-only">{{ sasParticipationLabel }}</span>
    </i>

    <!--logo type card-->
    <i
      v-else
      class="icon"
      :class="defaultPicto.icon"
      aria-hidden="true"
    >
      <span class="sr-only">{{ defaultPicto.iconText }}</span>
    </i>

    <!--card title-->
    <div class="search-card-title-detail">
      <h2>
        <button
          class="card-title-btn"
          data-track="sas-clic-contenu-consultation"
          data-cy="card-title-label"
          @click="$emit('panel:open')"
        >
          {{ cardTitle }}
        </button>
      </h2>

      <p
        v-if="cardSubTitle.length"
        class="b-position"
        data-cy="card-type-label"
      >
        {{ cardSubTitle }}
      </p>
    </div>
  </div>
</template>

<script setup>

defineProps({
  showSasParticipation: {
    type: Boolean,
    default: false,
  },
  defaultPicto: {
    type: Object,
    default: () => ({}),
  },
  cardUrl: {
    type: String,
    default: '',
  },
  cardTitle: {
    type: String,
    default: '',
  },
  cardSubTitle: {
    type: String,
    default: '',
  },
  sasParticipationLabel: {
    type: String,
    default: '',
  },
  sasForfaitReuLabel: {
    type: String,
    default: '',
  },
});

defineEmits(['panel:open']);

</script>
