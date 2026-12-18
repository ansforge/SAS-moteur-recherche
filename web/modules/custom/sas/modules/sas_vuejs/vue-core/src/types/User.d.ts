export interface User {
    firstname: string;
    lastname: string;
    email: string;

    county: string;
    countyNumber: string;

    territoryApiId: string[];
    territory: Array<{ [key: string]: string }>;

    roles: string[];
}
