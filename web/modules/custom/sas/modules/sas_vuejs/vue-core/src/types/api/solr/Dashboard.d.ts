
export interface DashboardAddress {
  sheet_nid: string
  title: string
  id_nat: {
    prefix: string
    id: string
  }

  rpps_rang: string
  finess: string | null;
  siret: string | null;

  address: string
  street: string
  city: string
  postcode: string

  latitude: number
  longitude: number

  phone_number: string[]
  timeslot_nid: string
  schedule_id: string
  last_update: string
  calendar_url: string
}
