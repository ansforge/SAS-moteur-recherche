import { number } from "yup";
import { TableRowItem, Infos } from "./SharedElements";

interface HealthOffer {
  rpps: string;
  firstName: string;
  lastName: string;
}

interface AgendaModality {
  isInterfaced: boolean|null;
  editorDisabled: boolean;
}

export interface Participant {
  title: string;
  specialities: string[];
  location: string;
  practitionerStructureId: string;
  practitionerSettingsUpdate: string;
  territoryLabels: string[];
  territoryIds: string[];
  healthOffer: HealthOffer;
  agendaModality: AgendaModality;
  participationModality: number;
}

export interface Participants {
  data: Participant[];
  infos: Infos;
}

export interface ParticipantsTableRow {
  practitionerSettingsUpdate: TableRowItem;
  healthOffer: TableRowItem;
  location: TableRowItem;
  participationModality: TableRowItem;
  agendaModality: TableRowItem;
  territoryLabels: TableRowItem;
}
