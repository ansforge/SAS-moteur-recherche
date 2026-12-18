import type { ConsultationType, DayOfWeek, SlotType } from "@/types/api/aggregator/Miscellaneous";

// #region Global

interface Organization {
    identifier: string;
}

export interface Slot {
    /** UTC+0 */
    start: string;

    /** UTC+0 */
    end: string;

    status: string;
    types: SlotType[];
    consultationTypes: ConsultationType[];
    reservationLink?: string;
    specialities: string[];
    organizations?: Organization[];
}

interface Day {
    /** Of the form: YYYY-MM-DD */
    day: string;
    slots: Slot[];
}

interface Schedule {
    days: Day[];
}

interface Geolocation {
    line: string;
    zipCode: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
}

export interface GenericLocation extends Geolocation {
    phones: string[];
    schedule: Schedule;
}

// #endregion

// #region Effector

interface EffectorId {
    nationalId: string;
    firstname: string | null;
    lastname: string | null;
    isRegistered: boolean;
}


export interface EffectorLocation extends GenericLocation {
    finess: string | null;
    siret: string | null;
    rppsRang: string;

    country: string;
    cpts?: boolean;
}

export interface Effector extends EffectorId {
    locations: EffectorLocation[];
}

// #endregion

// #region SOS

interface HoursOfOperation {
    day: DayOfWeek

    /** Of the form: hh:mm:ss */
    closingHour: string;

    /** Of the form: hh:mm:ss */
    openingHour: string;
}


export interface SOSLocation extends GenericLocation {
    name: string;
    hoursOfOperations: HoursOfOperation[];
}

export interface SOSOrganization {
    identifier: string;
    name: string;
    locations: SOSLocation[];
}

// #endregion