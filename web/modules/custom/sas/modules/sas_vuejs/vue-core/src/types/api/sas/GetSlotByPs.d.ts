export interface Payload {
    nid: number,
    rpps: string,
    adeli?: string,
    finess?: string,
    siret?: string,
    rpps_rang?: string,
    cp?: string,
    guid?: string,
    ror?: string,
}

interface Schedule {
    id: number;
    timezone: string;
}

interface Slot {
    id: number;
    schedule: Schedule;
    type: string;
    date: string;
    start_hours: string;
    end_hours: string;
    day: number;
    modalities: string[];
    real_date: string;
    orientation_count: number;
    max_patients: number;
}

export interface ApiResponse extends Payload {
    slots: Slot[];
}

export interface ApiResponseWrapper {
    [key: number]: ApiResponse;
}