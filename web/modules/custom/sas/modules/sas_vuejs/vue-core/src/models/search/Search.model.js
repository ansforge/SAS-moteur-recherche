import _isEmpty from 'lodash.isempty';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import isToday from 'dayjs/plugin/isToday';
import isBetween from 'dayjs/plugin/isBetween';

import { NODE_TYPES } from '@/const';
import {
  phoneHelper,
  epurate,
  nationalIdFormatter,
} from '@/helpers';

import Slot from '@/models/search/Slot.model';
import ScheduleFormat from './ScheduleFormat.model';

import {
  useSasOrientationData,
  useMarketplaceEditors,
  useTerritories,
} from '@/stores';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isToday);
dayjs.extend(isBetween);

export default class SearchClass {
  /**
   * @param {object} _
   * @param {import('@/types').SolrCard} _.raw
   * @param {import('@/types/api/sas').GetSlotByPsApiResponse} _.sapi
   * @param {import('@/types/api/aggregator').GetSlotByPsApiResponse} _.agg
   */
  constructor({
    raw = {}, agg = {}, sapi = {}, popinSnpSettingsData = {},
  }) {
    const isAggreg = !_isEmpty(agg);

    const isLfc = (
      raw.tm_X3b_und_establishment_type_names?.length
      && raw.itm_establishment_types?.length
      && raw.tm_X3b_und_field_precision_type_eg?.length > 0
      && raw.tm_X3b_und_establishment_type_names.some((name) => name.toLowerCase().includes('sos médecin'))
    );

    if (isLfc) {
      raw.tm_X3b_und_establishment_type_names = ['SOS Médecins ou association de visites à domicile'];
    }

    const { configFields: aggConfigFields, skillsEditor } = SearchClass.resolveAgregFields({
      agg,
      solr: raw,
      isLfc,
    });

    const slotTz = SearchClass.getSlotTimeZone(raw, sapi);
    const slotsListAndTable = SearchClass.getSlotsTime(
      isAggreg ? agg : sapi,
      isAggreg,
      slotTz,
      popinSnpSettingsData,
      raw.ss_sas_cpts_finess,
    );

    let finalPhoneNumber = phoneHelper.formatPhoneNumber(
      SearchClass.resolveFinalPhoneNumber({
        raw,
        aggConfigFields,
        isLfc,
        slotList: slotsListAndTable.slotList,
      }),
    );

    const finalAddress = SearchClass.resolveFinalAddress({
      isLfc,
      agg,
      raw,
    });

    if (
      isLfc
      && raw.bs_sas_is_interfaced
      && !aggConfigFields.final_phone_number
    ) {
      finalPhoneNumber = '';
    }

    // #region CPTS
    // add cpts flag to itm_establishment_types
    const isCPTS = (
      raw.its_sas_participation_via === 2
      && (raw.ss_sas_cpts_finess?.length > 0 || raw.ss_field_identifiant_finess?.length > 0)
      && agg.action !== 'create'
    );

    let cptsInfos;

    if (isCPTS) {
      const {
        sm_sas_cpts_phone,
        ss_sas_cpts_label,
      } = raw;

      cptsInfos = epurate({
        label: ss_sas_cpts_label,
        phone: phoneHelper.formatPhoneNumber(sm_sas_cpts_phone?.[0]),
      });
    }
    // #endregion

    const { title, subtitle } = SearchClass.resolveCardTitleAndSubtitle(raw, aggConfigFields, isLfc);

    const agregSpecialitiesSet = new Set(skillsEditor);
    agregSpecialitiesSet.delete(subtitle);
    const agregSpecialities = Array.from(agregSpecialitiesSet);

    if (raw.ss_sas_additional_info) {
      raw.ss_sas_additional_info = raw.ss_sas_additional_info.replace(/\r+/g, '\n').replace(/\n+/g, '<br>');
    }

    const marketplaceId = SearchClass.resolveMarketplaceId(raw);

    const extra = epurate({
      marketplaceUrl: SearchClass.resolveMarketplaceUrl(marketplaceId),
      type: SearchClass.resolveCardType(raw),
    });

    if (extra.type === NODE_TYPES.cpts.id) {
      // We NEVER want to display the CPTS card on the map
      delete raw.locs_field_geolocalisation_latlon;
    }

    Object.assign(this, {
      ...raw,
      finalPhoneNumber,
      isSOSMedecin: isLfc,
      scheduleData: SearchClass.resolveScheduleData(raw.sm_field_horaires, slotTz),
      ...slotsListAndTable,
      ...aggConfigFields,
      sasParticipationLabel: SearchClass.resolveSasParticipationLabel(raw.its_sas_participation_via),
      sasForfaitReuLabel: SearchClass.resolveSasForfaitReuLabel(),
      finalAddress,
      defaultPicto: SearchClass.resolveCardPictoAndText(raw),
      cardTitle: title,
      cardSubTitle: subtitle,
      calculatedTimeZone: slotTz,
      agregSpecialities,
      sasTerritories: SearchClass.resolveSasTerritories(raw),
      isCPTS,
      cptsInfos,
      isMSP: raw.its_sas_participation_via === 3,
      ...extra,
      isAggreg,
    });
  }

  /**
 * The following is needed because we don't have a clean and straightforward way to have the marketplace id otherwise
 *
 * @param {import('@/types').Card} card
 * @returns {number}
 */
  static resolveMarketplaceId(card) {
    if (!card?.bs_sas_is_pdm_interfaced) {
      return NaN;
    }

    return card.itm_sas_pdm_list?.[0] ?? NaN;
  }

  /**
   * It looks within the marketplace store to find the marketplace editor that matches the id
   * @param {number} id
   * @returns {string} - an empty string if the id is not found
   */
  static resolveMarketplaceUrl(id) {
    if (Number.isNaN(id)) {
      return '';
    }

    let marketplaceBaseUrl = '';

    const marketplaceStore = useMarketplaceEditors();
    for (const activeEditor of marketplaceStore.activeEditorsList) {
      if (activeEditor.editor.id === id) {
        marketplaceBaseUrl = activeEditor.url;
        break;
      }
    }

    const environment = window.drupalSettings?.sas_environment;
    if (environment && marketplaceBaseUrl) {
      try {
        const marketplaceUrl = new URL(marketplaceBaseUrl);
        const marketplaceQueryParams = new URLSearchParams(marketplaceUrl.search);

        marketplaceQueryParams.set('origin', environment);
        marketplaceUrl.search = marketplaceQueryParams.toString();

        return marketplaceUrl.toString();
      } catch (error) {
        return '';
      }
    }

    return marketplaceBaseUrl;
  }

  /**
   * @param {object} _
   * @param {import('@/types/api/aggregator').GetSlotByPsApiResponse} _.agg
   */
  static resolveAgregFields = ({
    agg,
    solr,
    isLfc,
  }) => {
    if (_isEmpty(agg)) {
      return {
        configFields: {
          doNotShowSlots: false,
          isSasApi: true,
        },
        skillsEditor: [],
      };
    }

    const {
      schedule,
      action,
    } = agg;

    let configFields = {
      isAggregator: true,
      action,
    };

    // sos doctors information
    if (isLfc) {
      configFields.hoursOfOperations = agg.hoursOfOperations ?? [];
      configFields.nameLFC = agg.name ?? '';
      configFields.sosAssociationTitle = agg.associationTitle ?? '';
      configFields.sosAssociationSiret = agg.nationalId ?? '';
    }

    // complete ps specialities from agreg
    configFields = { ...configFields, ...this.defineAggConfigFields(solr, agg) };

    // Extract all specialities without duplicates
    const specialities = new Set();
    schedule?.days?.forEach(day => {
      day?.slots?.forEach(slot => {
        if (!slot.specialities?.length) return;

        slot.specialities.forEach(speciality => {
          specialities.add(speciality);
        });
      });
    });

    return {
      configFields,
      skillsEditor: Array.from(specialities),
    };
  };

  static defineAggConfigFields = (solr, agg) => {
    const {
      line,
      zipCode,
      city,
      latitude,
      longitude,
      cpts,
      action,
      phones,
      firstname,
      lastname,
      rppsRang,
    } = agg;

    const aggAddr = `${line ?? ''}, ${zipCode ?? ''} ${city ?? ''}`;
    const latLon = `${latitude ?? null},${longitude ?? null}`;
    const phone = phones?.length ? phones[0] : '';

    const baseConfig = {
      its_nid: Math.floor(100000 + Math.random() * 900000),
      ss_field_address: line && zipCode && city ? aggAddr : solr.ss_field_address,
      ss_field_codepostal: zipCode ?? solr.ss_field_codepostal,
      tm_X3b_und_field_ville: city ?? solr.tm_X3b_und_field_ville,
      locs_field_geolocalisation_latlon: latitude && longitude ? latLon : solr.locs_field_geolocalisation_latlon,
      final_phone_number: phone ?? '',
      isCptsFluxDisabled: cpts === false,
    };

    if (action === 'create') {
      return {
        ...baseConfig,
        ss_field_address: aggAddr,
        locs_field_geolocalisation_latlon: latLon,
        tm_X3b_und_field_nom: [lastname],
        tm_X3b_und_field_prenom: [firstname],
        ss_field_identifiant_active_rpps: rppsRang,
      };
    }

    return baseConfig;
  };

  /**
   * @param {object} _
   * @param {import('@/types').SolrCard} _.raw
   */
  static resolveFinalPhoneNumber = ({
    raw,
    aggConfigFields,
    isLfc,
    slotList,
  }) => {
    const hasSlots = (
      slotList.today?.length > 0
      || slotList.tomorrow?.length > 0
      || slotList.afterTomorrow?.length > 0
    );

    // ps with editor slots
    if (
      aggConfigFields.isAggregator
      && hasSlots
    ) {
      return aggConfigFields.final_phone_number;
    }

    // sos doctors with editor activated
    if (
      isLfc
      && raw.bs_sas_is_interfaced
    ) {
      return aggConfigFields.final_phone_number ?? '';
    }

    // for cpts anchor cards
    if (raw.type === 'cpts') {
      return raw.sm_sas_cpts_care_deal_phones?.[0] ?? '';
    }

    return (
      raw.tm_X3b_und_field_phone_number?.[0]
      || raw.tm_X3b_und_telephones?.[0]
      || raw.tm_X3b_und_etb_telephones?.[0]
      || ''
    );
  };

  static getSlotsTime(data, isAggregator, slotTimeZone, popinSnpSettingsData, cptsFiness) {
    let result = {
      slotList: {
        today: [],
        tomorrow: [],
        afterTomorrow: [],
      },
      slotTable: {
        next4Hours: [],
        next4to8Hours: [],
        next8to12Hours: [],
        next12to24Hours: [],
        next24to48Hours: [],
        next48to72Hours: [],
      },
    };

    let slots = [];
    if (isAggregator) {
      const { finessFormatter } = nationalIdFormatter;

      // Getting slots from aggregator
      const allSlots = data?.schedule?.days?.flatMap(
        /**
         * @param {object} _
         * @param {import('@/types/api/aggregator').AggSlot[]} _.slots
         */
        ({ slots }) => {
          //remove non compatible slots
          if (!slots?.length) return [];

          const filteredSlots = [];

          for (const slot of slots) {
            /* cf. https://kleegroup.atlassian.net/browse/SAS-10026 */
            const isValidCptsSlot = (
              slot.organizations?.find((org) => finessFormatter.addPrefix(org.identifier) === finessFormatter.addPrefix(cptsFiness))
              && slot.types?.includes('CPTS')
            );

            if (slot.types?.length === 1 && slot.types?.[0] === 'CPTS' && !isValidCptsSlot) {
              continue;
            }

            filteredSlots.push({ ...slot, isCptsSlot: isValidCptsSlot });
          }

          return filteredSlots;
        }) || [];

      slots = allSlots.map((slot) => new Slot(
        slot,
        slotTimeZone,
        isAggregator,
        popinSnpSettingsData,
      ));
    } else if (Array.isArray(data.slots)) {
      slots = [...data.slots.map((slot) => new Slot(slot, slotTimeZone, isAggregator, popinSnpSettingsData))];
    } else {
      slots = [];
    }

    if (slots?.length) {
      slots.forEach((slotItem) => {
        const currentDateRef = dayjs().tz(slotTimeZone);
        let isTimeInThePast = false;

        if (isAggregator) {
          isTimeInThePast = currentDateRef.toDate() > slotItem.startDate.toDate();
        }

        if (isTimeInThePast) return;

        const newSlotItem = {
          ...slotItem,
          slotGuid: Math.floor(Math.random() * 1000),
        };

        result = { ...result, ...slotItem.modalityTypes };
        const slotTableKeys = SearchClass.getSlotTableKeys(slotItem);
        slotTableKeys.forEach((tableKey) => {
          if (result.slotTable[tableKey]) {
            result.slotTable[tableKey].push(newSlotItem);
          }
        });

        if (result.slotList[SearchClass.getSlotListKey(slotItem)]) {
          result.slotList[SearchClass.getSlotListKey(slotItem)].push(newSlotItem);
        }

        result.isTodayExist = result.slotList.today.length > 0;
      });

      const slotOrderByDateTime = (itemA, itemB) => itemA.dateByTimezone - itemB.dateByTimezone;
      const listKeys = ['today', 'tomorrow', 'afterTomorrow'];
      const tableKeys = ['next4Hours', 'next4to8Hours', 'next8to12Hours', 'next12to24Hours', 'next24to48Hours', 'next48to72Hours'];

      listKeys.forEach((key) => result.slotList[key].sort(slotOrderByDateTime));
      tableKeys.forEach((key) => result.slotTable[key].sort(slotOrderByDateTime));

      result.isSansRdvExist = !!slots.find((x) => x.horaire_type && x.horaire_type === 6);
      result.hasSnp = (result.slotList.today.length || result.slotList.tomorrow.length || result.slotList.afterTomorrow.length);
      result.aggregatorId = isAggregator ? data.id : null;
    }

    return result;
  }

  static getSlotTimeZone = (currentCard, sapi) => {
    let defaultTimezone = '';
    // if has slots && timezone is in slots
    if (sapi.slots?.length) {
      const slotTimeZone = sapi.slots.find((slot) => slot.schedule?.timezone && slot.schedule.timezone !== '');
      defaultTimezone = slotTimeZone?.schedule?.timezone;
    }

    // else if get solr timezone
    if (!defaultTimezone && currentCard.ss_sas_timezone) {
      defaultTimezone = currentCard.ss_sas_timezone;
    }

    // else get current user timezone || default timezone
    if (!defaultTimezone) {
      defaultTimezone = 'Europe/Paris';
    }

    return defaultTimezone;
  };

  /**
   *
   * @param {dayjs} slotDate
   * @param {dayjs} rangeStart
   * @param {dayjs} rangeEnd
   * @returns Boolean
   */
  static dateIsInRange = (slotDate, rangeStart, rangeEnd) => {
    const { startDate, endDate } = slotDate;

    const startDateObject = startDate.toObject();
    const endDateObject = endDate.toObject();

    // recreate dates to remove the timezone modifications
    const startDateToCompare = dayjs(`${startDateObject.years}-${startDateObject.months + 1}-${startDateObject.date} ${startDateObject.hours}:${startDateObject.minutes}`);
    const endDateToCompare = dayjs(`${endDateObject.years}-${endDateObject.months + 1}-${endDateObject.date} ${endDateObject.hours}:${endDateObject.minutes}`);

    return (
      startDateToCompare.isBetween(rangeStart, rangeEnd)
      || endDateToCompare.isBetween(rangeStart, rangeEnd)
      || (startDateToCompare <= rangeStart && endDateToCompare >= rangeEnd)
    );
  };

  /**
   * Get slotTable key
   * Check the time of the slot to be in which column
   */
  static getSlotTableKeys = (slotItem) => {
    const currentDate = dayjs();

    const getDateRangeKeys = (slotDate) => {
      const ranges = [
        { start: 0, end: 4, key: 'next4Hours' },
        { start: 4, end: 8, key: 'next4to8Hours' },
        { start: 8, end: 12, key: 'next8to12Hours' },
        { start: 12, end: 24, key: 'next12to24Hours' },
        { start: 24, end: 48, key: 'next24to48Hours' },
        { start: 48, end: 72, key: 'next48to72Hours' },
      ];

      return ranges
        .filter((range) => SearchClass.dateIsInRange(slotDate, currentDate.add(range.start, 'h'), currentDate.add(range.end, 'h')))
        .map((range) => range.key);
    };

    return [...new Set(getDateRangeKeys(slotItem))];
  };

  static getSlotListKey = (slotItem) => {
    const currentDate = new Date();
    const todayDay = currentDate.getDate();
    const tomorrowDay = dayjs().add(1, 'day').date();
    const afterTomorrowDay = dayjs().add(2, 'day').date();

    if (slotItem.startDate.date() === todayDay) {
      return 'today';
    }
    if (slotItem.startDate.date() === tomorrowDay) {
      return 'tomorrow';
    }
    if (slotItem.startDate.date() === afterTomorrowDay) {
      return 'afterTomorrow';
    }
    return '';
  };

  /**
   * formats opening/closing hours
   * @param {Array} horaires
   * @param {String} slotTimezone
   * @returns {Object} formatted schedule data
   */
  static resolveScheduleData = (horaires = [], slotTimezone = '') => {
    const scheduleFormat = new ScheduleFormat(horaires, slotTimezone);

    return horaires.length
      ? scheduleFormat.getFormatScheduleData(horaires, false, null, '- Ouvre à')
      : {};
  };

  /**
   * sets the title && subtitle for the card
   * @param {import('@/types').SolrCard} card
   */
  static resolveCardTitleAndSubtitle = (card, aggregFields, isLfc = false) => {
    const cardTitles = {
      title: card.tm_X3b_und_title?.length ? card.tm_X3b_und_title[0] : '',
      subtitle: '',
    };

    switch (card.ss_type) {
      case 'professionnel_de_sante':
        cardTitles.subtitle = card.tm_X3b_und_field_profession_name?.length
          ? card.tm_X3b_und_field_profession_name[0]
          : '';
        break;

      case 'service_de_sante':
      case 'finess_institution':
      case 'entite_geographique':
      case 'health_institution':
      case 'care_deals':
        if (
          isLfc
          && aggregFields.isAggregator
          && aggregFields.sosAssociationTitle
          && aggregFields.nameLFC
        ) {
          cardTitles.title = `${aggregFields.sosAssociationTitle} - ${aggregFields.nameLFC}`;
          break;
        }

        cardTitles.subtitle = card?.tm_X3b_und_establishment_type_names?.length
          ? card.tm_X3b_und_establishment_type_names[0]
          : '';
        break;

      default:
        break;
    }

    return cardTitles;
  };

  /**
   * sets card icon type and icon text
   * @param {Object} card
   * @returns {{icon: string, iconText: string}} card icon && icon text
   */
  static resolveCardPictoAndText = (card) => {
    const picto = {
      icon: '',
      iconText: '',
    };

    switch (card.ss_type) {
      case 'professionnel_de_sante':
        picto.icon = 'icon-stethoscope';
        picto.iconText = 'Professionel de santé';
        break;

      case 'service_de_sante':
      case 'finess_institution':
        picto.icon = 'icon-pharmacie';
        picto.iconText = 'Service de santé';
        break;

      case 'entite_geographique':
      case 'care_deals':
        picto.icon = 'icon-hospital';
        picto.iconText = 'Établissement de soins';
        break;

      case 'health_institution':
        picto.icon = card.type === 'cpts' ? 'icon-pharmacie' : 'icon-hospital';
        picto.iconText = 'Établissement de soins';
        break;

      default:
        break;
    }

    return picto;
  };

  /**
   * sets sas participation label for the card
   */
  static resolveSasParticipationLabel = (sasParticipationVia) => {
    const sasOrientationData = useSasOrientationData();

    const sasParticipationLabel = sasOrientationData.sasParticipationLabel ?? 'Accepte de prendre des patients en sus de ses disponibilités';

    switch (sasParticipationVia) {
      case 2: return `${sasParticipationLabel} via la CPTS`;
      case 3: return `${sasParticipationLabel} via une MSP`;
      default: return sasParticipationLabel;
    }
  };

  static resolveSasForfaitReuLabel = () => {
    const sasOrientationData = useSasOrientationData();
    return sasOrientationData.sasForfaitReuLabel;
  };

  /**
   * @param {object} _
   * @param {import('@/types').SolrCard} _.raw
   * @returns
   */
  static resolveFinalAddress = ({
    isLfc,
    agg,
    raw,
  }) => {
    if (agg.action === 'create') {
      return isLfc
        ? agg.city
        : `${agg.line}, ${agg.zipCode} ${agg.city}`;
    }

    return isLfc
      ? raw.tm_X3b_und_field_ville?.[0]
      : raw.ss_field_address;
  };

  /**
   * @param {import('@/types').SolrCard} card
   */
  static resolveCardType = (card) => {
    if (card.itm_establishment_types?.includes(212989)) {
      return NODE_TYPES.msp.id;
    }

    return card.type ?? 'default';
  };

  /**
   * It uses the territories store prealably filled with the drupalId/sasId map
   * @param {import('@/types').SolrCard} card
   */
  static resolveSasTerritories = (card) => {
    const territoriesStore = useTerritories();
    return card.sm_sas_territory_ids?.map((drupalId) => (
      parseInt(territoriesStore.territoriesMap.get(drupalId), 10))
    ).filter((n) => !isNaN(n)) || [];
  };
}
