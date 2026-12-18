export interface SolrSearchCommon {
    data: {
        grouped: {
            ss_field_custom_group: {
                matches: number;
                ngroups: number;
                groups: SolrCardDocument[]
            }
        }
        facet_counts: {
            facet_queries: {}
            facet_fields: FilterFacets
            facet_ranges: {}
            facet_intervals: {}
            facet_heatmaps: {}
        }
        highlighting: []
    }
    infos: {
        // enlargment: {
        //     used: boolean;
        // }
        start: number;
        page: string;
        length: number;
        end: number;
        ip_client: string;
        timeStart: number;
        timeReq: number;
        timeEnd: number;
        time: string;
    }
}

export interface SolrSearchGeolocation extends SolrSearchCommon {
    infos: SolrSearchCommon['infos'] & {
        location: SolrSearchGeolocationLocation
    }
}

export interface SolrSearch extends SolrSearchCommon {
    infos: SolrSearchCommon['infos'] & {
        location: SolrSearchLocation
    }
}

interface SolrSearchLocation {
    type: string;
    lat_max: string;
    lon_max: string;
    coin_ne: string;
    lat_min: string;
    lon_min: string;
    coin_so: string;
    lat_center: string;
    lon_center: string;
    center: string;
    region_code: string;
    county_code: string;
    county_list: Array;
    city: string;
    postal_code: string;
}

interface SolrSearchGeolocationLocation {
    type: "county" | "city" | "address";
    lat_center: number;
    lon_center: number;
    center: string;
    radius: number;
    county_code: string;
    county_list: Array;
    city: string;
    postal_code: string;
}

export interface SolrCardDocument {
    groupValue: string;
    doclist: {
        numFound: number;
        start: number;
        maxScore: number;
        numFoundExact: boolean;
        docs: SolrCard[];
    };
}

export interface SolrCard {
    /** If `undefined`, it means it is a structure */
    bs_sas_editor_disabled?: boolean;

    bs_sas_forfait_reo: boolean;
    bs_sas_is_interfaced: boolean;
    bs_sas_is_pdm_interfaced: boolean;
    bs_sas_overbooking: boolean;

    /** Should be `true` if the health offer participate to the SAS */
    bs_sas_participation: boolean;


    /** *Only in precise search* - Distance in meters */
    dist: number;

    /** Of the form: `YYYY-MM-DDTHH:mm:ssZ` */
    ds_changed: string;

    id: string;
    itm_convention_type_number: number[];
    itm_establishment_types: number[];
    index_id: string;
    its_field_profession: number;
    its_nid: number;
    its_sas_participation_via: number;

    /**
     * Of the form: `lat,long`.
     * @example `48.831600,2.280600`
     */
    locs_field_geolocalisation_latlon: string;

    score: number;
    sm_sas_territory_ids: string[];
    sm_sas_territory_labels: string[];
    ss_field_address: string;
    ss_field_codepostal: string;
    ss_field_custom_group: string;
    ss_field_department_code: string;
    ss_field_identifiant_active_rpps: string;
    ss_field_identifiant_finess: string;
    ss_field_identifiant_str_finess?: string;
    ss_field_identifiant_rpps: string;
    ss_field_identif_siret: string;
    ss_field_identifiant: string;
    ss_field_node_path_alias: string;
    ss_field_personne_adeli_num?: string;
    ss_field_region_code: string;
    ss_field_site_internet: string;
    ss_field_site_internet_title: string;
    ss_field_street: string;
    ss_sas_timezone: string;
    ss_type: string;

    tm_X3b_und_establishment_type_names: string[];
    tm_X3b_und_field_department: string[];
    tm_X3b_und_field_phone_number: string[];
    tm_X3b_und_field_precision_type_eg: string[];
    tm_X3b_und_field_region: string[];
    tm_X3b_und_field_ville: string[];
    tm_X3b_und_title: string[];
}

export interface FilterFacets {
    [category: string]: {
        [item: string]: number;
    };
}