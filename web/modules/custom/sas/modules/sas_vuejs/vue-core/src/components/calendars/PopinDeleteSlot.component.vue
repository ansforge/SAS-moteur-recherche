<template>
  <button
    type="button"
    class="js-btn-open-modal-sas"
    @click="open = true"
  >
    <span class="sr-only">Supprimer l'horaire de consultation SNP</span>
    <i
      class="sas-icon sas-icon-trash"
      aria-hidden="true"
      data-cy="deletion-button"
    />
  </button>

  <ModalWrapper
    v-if="open"
    :title
    modalClass="modal-delete-slot"
    @on-close-modal="close"
  >
    <div>
      <div
        v-if="loading"
        class="simple-loader-backdrop"
      >
        <div class="center-content-horizontal">
          <div class="loader-wrapper">
            <div class="lds-ring">
              <div />
              <div />
            </div>
          </div>
        </div>
      </div>
      <p v-if="subtitle">
        {{ subtitle }}
      </p>
      <div>
        <div class="form-item radio-standard">
          <input
            id="radio-remove-recurrence"
            v-model="picked"
            type="radio"
            value="all"
            name="removal-radio"
            :disabled="type === 'dated'"
          >
          <label
            for="radio-remove-recurrence"
            data-cy="recurrence-deletion-label"
          >
            Supprimer le créneau ou la plage pour toutes les semaines à compter du {{ dateFormatted }}
          </label>
        </div>

        <div class="form-item radio-standard">
          <input
            id="radio-remove-specific"
            v-model="picked"
            type="radio"
            value="single"
            name="removal-radio"
          >
          <label for="radio-remove-specific">
            Supprimer cette occurence uniquement : {{ dateFormatted }}
          </label>
        </div>
      </div>

      <div class="wrapper-btn-actions">
        <button
          type="button"
          class="btn-highlight-outline btn-cancel js-btn-cancel"
          @click="close"
        >
          Annuler
        </button>
        <button
          class="btn-hightlight-outline form-submit"
          type="button"
          :disabled="loading"
          data-cy="save-button"
          @click="deleteSlot"
        >
          Enregistrer
        </button>
      </div>
    </div>
  </ModalWrapper>
</template>

<script>
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { ref, computed } from 'vue';
import { CalendarService } from '@/services';
import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';

export default {
  components: { ModalWrapper },
  props: {
    date: {
      type: String,
      required: true,
    },
    type: {
      type: String, // recurring, dated
      required: true,
    },
    id: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    subtitle: {
      type: String,
      default: '',
    },
  },
  emits: ['submit'],
  setup(props, { emit }) {
    const open = ref(false);
    const loading = ref(false);
    const picked = ref('single'); // single, all

    function close() {
      picked.value = 'single';
      open.value = false;
    }

    const dateFormatted = computed(() => dayjs(props.date).format('DD/MM/YYYY'));

    async function deleteSlot() {
      loading.value = true;
      const disableAllOccurences = picked.value === 'all';
      try {
        await CalendarService.deleteSlot(CalendarService.getNodeId(), {
          id: props.id,
          type: props.type,
          disableAllOccurences,
          date: dayjs(props.date).format('YYYY-MM-DDTHH:mm:ssZ'),
        });
        emit('submit');
        close();
      } catch (e) {
        console.error('Error deleting slot', e);
      } finally {
         loading.value = false;
      }
    }

    return {
      open,
      loading,
      picked,
      dateFormatted,
      close,
      deleteSlot,
    };
  },
};
</script>
