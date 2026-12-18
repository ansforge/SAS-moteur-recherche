export interface SOSDoctorsEffector {
  rpps: number
  settings_updated: string
  title: string
  speciality: string
}

export interface SOSDoctorsEffectorsList {
  siret: number
  effectors: SOSDoctorsEffector[]
}

export interface SettingsEffector {
  id: number
  user_id: number
  editor_disabled: boolean
  forfait_reo_enabled: boolean
  participation_sas: boolean
  participation_sas_via: number
  has_software: boolean
  hours_available: boolean
  structure_finess: string
  siret: string
  cpts_locations: number[]
  settings_updated: string
}

export interface  SosDoctorsPfg {
  address: string
  sheet_nid: string
  telephone: string
  title: string
  linkAvailabilityPage: string
  latitude: number
  longitude: number
}

export interface  SOSDoctorsAssociation {
  siret: string
  name: string
  isInterfaced: boolean,
  settingsLink: string
  pfgList: SosDoctorsPfg[]
}
