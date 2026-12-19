import { SlotList } from '@/types/Card';
export interface Marker {
    /** The [lat, lng] of the marker */
    coordinates: [number, number]

    isCluster: boolean;

    properties: {
        id: string;
        icon: string;
        title: string;
    };

    /** The class of the marker icon in terms of CSS */
    class: string;

    type: string;
}