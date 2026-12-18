export interface Payload {
    search_parameter: {
        search_zone: string;
        county_ids: unknown[];
        'search-type': string;
    }
    [key: string]: PayloadCard;
}

interface PayloadCard {
    rpps: string;
    adeli: string;
    finess: string;
    siret: string;
    rpps_rang: string;
    cp: string;
    address: string;
    phone: string[];

    latitude: string;
    longitude: string;
}

interface Slot {
    consultation_type: string[];

    /** Of ISO format */
    end: string;

    slot_reservation_link: string;

    slot_status: string;

    /** Of ISO format */
    start: string;
}

export interface ApiResponse {
    action: string;
    address?: {
        city: string;
        country: string;
        cp: string;
        latitude: number;
        line: string;
        longitude: number;
    };
    id?: number;
    id_structure: {
        adeli: string;
        finess?: string;
        rpps: string;
        rpps_rang?: string;
        siret?: string;
    };
    practitioner?: {
        firstname: string;
        lastname: string;
        phone: string;
        profession: string;
        specialities: string[];
    };
    slot: [] | {
        [date: string]: Slot[];
    };
}

export interface ApiResponseWrapper {
    [key: number]: ApiResponse;
}