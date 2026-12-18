import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { OrientationService } from '@/services';

dayjs.extend(utc);
dayjs.extend(timezone);

export default () => {
  /**
   * Format hours
   */
  function hoursSlotFormatted(hours) {
    let hoursFormat = hours;
    if (hours.length === 3) {
      hoursFormat = `0${hours}`;
    }
    return `${hoursFormat.substring(0, 2)}h${hoursFormat.substring(2, 4)}`;
  }

  /**
   * Format date and time to post to server side with GMT+00:00
   * need date string
   * @returns {string}
   */
  function formatDateTime(dateValue = null, rdvTime = null) {
    let date = dateValue ? dayjs(dateValue) : dayjs();

    if (rdvTime) {
      date = dayjs(`${date.format('YYYY-MM-DD')}T${rdvTime.hours}:${rdvTime.minutes}:00+01:00`);
    }

    return date.tz('GMT').format('YYYY-MM-DDTHH:mm:ss+00:00');
  }

  async function setOrientationRegistration(orientationPayload) {
    const data = await OrientationService.postOrientation(orientationPayload);
    const errorMessage = {
      status: 'error',
      message: 'Une erreur est survenue, veuillez sélectionner un autre créneau',
    };
    const successMessage = {
      status: 'success',
      // keep message empty because is handle in NotificationTab.component.vue with Notification.vue slot
      message: '',
    };
    let notificationContent = {};
    if (
      data
      && Object.keys(data).length
      && Object.getPrototypeOf(data) === Object.prototype
      && !data.error
    ) {
      notificationContent = successMessage;
    } else if (data?.error?.code === 'slot_full') {
      notificationContent = {
        status: 'error',
        message: 'Une erreur est survenue, veuillez sélectionner un autre créneau',
      };
    } else {
      notificationContent = errorMessage;
    }

    return {
      notification: notificationContent,
      currentData: data,
    };
  }

  return {
    hoursSlotFormatted,
    formatDateTime,
    setOrientationRegistration,
  };
};
