<template>
  <i
    v-if="displayIcon"
    class="icon icon-opened"
  ><span class="sr-only">Horaires d'ouverture</span></i>

  <div class="form-group">
    <div>
      <button
        id="accordion-horaires"
        :aria-controls="`collapse-horaires-${cardId}`"
        :aria-expanded="showAllHours ? 'true' : 'false'"
        class="collapse-toggle vuejs-collapse-link tracking"
        type="button"
        @click.prevent="showAllHours = !showAllHours"
      >
        <p
          class="status status--label"
          :class="[
            { 'status--open': isOpened },
            { 'status--close': !isOpened },
          ]"
        >
          {{ isOpened ? 'Ouvert ' : 'Fermé ' }}
        </p>

        <span
          v-if="nextOpenedStatus.nextTimeMsg"
          class="status status--after"
        >
          - {{ nextOpenedStatus.nextTimeMsg }}
          <span class="time">{{ nextOpenedStatus.nextTime }}</span>
        </span>

        <i
          class="icon"
          :class="[{ 'icon-up': showAllHours }, { 'icon-down': !showAllHours }]"
        >
          <span class="sr-only">consulter les horaires</span>
        </i>
      </button>
    </div>

    <SlideUpDownRgaa
      :accordionId="`collapse-horaires-${cardId}`"
      aria-labelledby="accordion-horaires"
      :active="showAllHours"
      :duration="500"
    >
      <div class="schedule">
        <ul class="timetable">
          <li
            v-for="(day, idx) in formattedHours"
            :key="idx"
            class="timetable-row"
          >
            <div class="day">
              {{ day.dayLabel }}
            </div>
            <div class="hours">
              <span
                v-for="(hour, hourKey) in day.hoursLabels"
                :key="`${idx}-${hourKey}`"
              >{{ hour }}</span>
            </div>
          </li>
        </ul>
      </div>
    </SlideUpDownRgaa>
  </div>
</template>

<script>
import { ref, computed } from 'vue';

import dayjs from 'dayjs';
import 'dayjs/locale/fr';

import isBetween from 'dayjs/plugin/isBetween';
import isoWeek from 'dayjs/plugin/isoWeek';

import SlideUpDownRgaa from '@/components/sharedComponents/plugins/SlideUpDownRgaa.vue';

dayjs.extend(isBetween);
dayjs.extend(isoWeek);

export default {
  components: { SlideUpDownRgaa },
  props: {
    cardId: {
      type: Number,
      default: null,
    },
    openingHours: {
      type: Object,
      default: () => ({}),
    },
    displayIcon: {
      type: Boolean,
      default: false,
    },
    tz: {
      type: String,
      default: 'Europe/Paris',
    },
  },
  setup(props) {
    const isoWeekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const todayValue = dayjs().tz(props.tz);
    const currentDay = isoWeekdays[todayValue.day()];
    const currentTime = {
      hour: todayValue.get('h'),
      min: todayValue.get('m'),
      sec: todayValue.get('s'),
    };
    const daysFrLabels = {
      mon: 'Lundi',
      tue: 'Mardi',
      wed: 'Mercredi',
      thu: 'Jeudi',
      fri: 'Vendredi',
      sat: 'Samedi',
      sun: 'Dimanche',
    };
    const todayHours = computed(() => props.openingHours[currentDay] ?? null);

    const showAllHours = ref(false);

    const formattedHours = computed(() => Object.entries(props.openingHours).reduce((formatted, [key, value]) => {
         
        formatted[key] = {
          dayLabel: daysFrLabels[key],
          hoursLabels: value.map(({ openingHour, closingHour }) => `${openingHour.replace(':', 'h').split(':')[0]} - ${closingHour.replace(':', 'h').split(':')[0]}`),
        };
        return formatted;
      }, {}));

    function splitHoursAndMinutes(timeLabel) {
      return {
        hour: parseInt(timeLabel.split(':')[0] ?? 0, 10),
        min: parseInt(timeLabel.split(':')[1] ?? 0, 10),
      };
    }

    function getOpeningAndClosingHours(timeObject) {
      return {
        opening: splitHoursAndMinutes(timeObject.openingHour),
        closing: splitHoursAndMinutes(timeObject.closingHour),
      };
    }

    function fillTimeLabels(timeInteger) {
      return timeInteger.toString().padStart(2, '0');
    }

    const isBefore = (time1, time2) => time1.hour < time2.hour || (time1.hour === time2.hour && time1.min < time2.min);
    const isDuring = (time, opening, closing) => (
      (
        time.hour > opening.hour
        || (time.hour === opening.hour && time.min >= opening.min)
      )
      && (
        time.hour < closing.hour
        || (time.hour === closing.hour && time.min <= closing.min)
      )
    );

    const isOpened = computed(() => {
      if (todayHours.value) {
        for (let i = 0; i < todayHours.value.length; i++) {
          const { opening, closing } = getOpeningAndClosingHours(todayHours.value[i]);

          if (isDuring(currentTime, opening, closing)) {
            return true;
          }
        }
      }

      return false;
    });

    const nextDay = computed(() => {
      for (let dayOftheWeekNbr = todayValue.day() + 1; dayOftheWeekNbr < 13; dayOftheWeekNbr++) {
        const nextPossibleDay = dayOftheWeekNbr % 7;
        const dayOftheWeekName = isoWeekdays[nextPossibleDay];
        if (
          dayOftheWeekName
          && props.openingHours[dayOftheWeekName]
        ) {
          return dayOftheWeekName;
        }
      }
      return null;
    });

    const nextOpenedStatus = computed(() => {
      if (todayHours.value) {
        for (let i = 0; i < todayHours.value.length; i++) {
          const { opening, closing } = getOpeningAndClosingHours(todayHours.value[i]);

          if (isBefore(currentTime, opening)) {
            return {
              nextTimeMsg: 'Ouvre à ',
              nextTime: `${opening.hour}h${fillTimeLabels(opening.min)}`,
            };
          }

          if (isDuring(currentTime, opening, closing)) {
            return {
              nextTimeMsg: 'Ferme à ',
              nextTime: `${closing.hour}h${fillTimeLabels(closing.min)}`,
            };
          }
        }
      }

      if (
        nextDay.value
        && props.openingHours[nextDay.value]
      ) {
        const nextDayContent = props.openingHours[nextDay.value];
        return {
          nextTimeMsg: `Ouvre ${daysFrLabels[nextDay.value]} à `,
          nextTime: nextDayContent[0].openingHour.replace(':', 'h').split(':')[0],
        };
      }

      return {
        nextTimeMsg: '',
        nextTime: '',
      };
    });

    return {
      showAllHours,
      formattedHours,
      isOpened,
      nextOpenedStatus,
      nextDay,
    };
  },
};
</script>
