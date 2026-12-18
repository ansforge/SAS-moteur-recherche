<template>
  <div v-if="cardData && !cardData.doNotShowSlots">
    <div>
      <div>
        <!-- Hours Section -->
        <div class="consultation-table">
          <div class="wrapper availabilities-calendar">
            <SnpCalendarSection
              :dayVal="showAll ? todayVal : todayVal.slice(0, limitCount)"
              :dayName="'today'"
              :currentData="cardData"
              :currentPage="notInDefaultContext"
              @open-modal-orientation="$emit('open-modal-orientation', $event)"
            />
            <SnpCalendarSection
              :dayVal="showAll ? tomorrowVal : tomorrowVal.slice(0, limitCount)"
              :dayName="'tomorrow'"
              :currentData="cardData"
              :currentPage="notInDefaultContext"
              @open-modal-orientation="$emit('open-modal-orientation', $event)"
            />
            <SnpCalendarSection
              :dayVal="showAll ? afterTomorrowVal : afterTomorrowVal.slice(0, limitCount)"
              :dayName="'afterTomorrow'"
              :currentData="cardData"
              :currentPage="notInDefaultContext"
              @open-modal-orientation="$emit('open-modal-orientation', $event)"
            />
          </div>

          <!-- View more Section if exists -->
          <div
            v-if="showMoreSlotsButton"
            class="view-more-wrapper"
          >
            <button
              v-if="!showAll"
              type="button"
              class="btn-link"
              data-cy="view-more-availability-link"
              @click.prevent="showAll = true"
            >
              Voir plus de créneaux
            </button>

            <button
              v-else
              type="button"
              class="btn-link"
              data-cy="view-less-availability-link"
              @click.prevent="showAll = false"
            >
              Voir moins de créneaux
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  computed,
  onMounted,
  ref,
  watch,
  inject,
} from 'vue';
import {
  CalendarSlotListModel,
} from '@/models';
import SnpCalendarSection from '@/components/shared/SnpCalendarSection.vue';

const props = defineProps({
  cardData: { type: Object, default: () => ({}) },
  currentIndex: { type: Number, default: 0 },
});

defineEmits([
  'open-modal-orientation',
]);

const limitCount = ref(4);
const showAll = ref(false);
const todayVal = ref([]);
const tomorrowVal = ref([]);
const afterTomorrowVal = ref([]);
const calendarSlotList = new CalendarSlotListModel(props.cardData);

const showMoreSlotsButton = computed(() => {
  if (!props.cardData.slotList) {
    return false;
  }

  return (
    todayVal.value.length > limitCount.value
    || tomorrowVal.value.length > limitCount.value
    || afterTomorrowVal.value.length > limitCount.value
  );
});

/**
 * fetch slot list data from CalendarSlotListModel
 */
const fetchSlotList = () => {
  const slotList = calendarSlotList.getSlotList();

  todayVal.value = slotList.today || [];
  tomorrowVal.value = slotList.tomorrow || [];
  afterTomorrowVal.value = slotList.afterTomorrow || [];
};

/**
 * We need the current search context on search page to determine the slot visibility.
 * This will be used in special cases like CPTS and MSP clusters.
 */
const searchContext = inject('searchContext', null);
const notInDefaultContext = computed(() => searchContext?.value !== 'default' ? searchContext?.value : '');

onMounted(() => {
  fetchSlotList();
});

watch(() => props.cardData, () => {
  fetchSlotList();
});

</script>
