import { TableRowItem, Infos } from "./SharedElements";

export interface Unavailability {
  type: string;
  dates: string[];
  title: string;
  rpps: string;
  location: string;
  territoryLabels: string[];
  territoryIds: string[];
  specialities: string[];
}

export interface Unavailabilities {
  unavailabilities: Unavailability[];
  infos: Infos;
}

export interface UnavailabilitiesTableRow {
  type: TableRowItem;
  dates: TableRowItem;
  title: TableRowItem;
  rpps: TableRowItem;
  specialities: TableRowItem;
  location: TableRowItem;
}
