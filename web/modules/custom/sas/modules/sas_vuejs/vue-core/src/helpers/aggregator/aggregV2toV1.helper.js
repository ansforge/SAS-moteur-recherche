export const aggregSlotV2toV1 = (slot) => ({
  start: slot.startDate ?? null,
  end: slot.endDate ?? null,
  consultation_type: slot.consultationType ?? [],
  slot_reservation_link: slot.reservationLink ?? [],
  specialities: slot.specialities ?? [],
});

/**
 * @returns {import('@/types/api/aggregator').GetSlotByPsApiResponse}
 */
export const aggregLocationV2toV1 = (location) => {
  const {
    line,
    zipCode,
    city,
    country,
    latitude,
    longitude,
    phones,
    name,
    hoursOfOperations,
    schedule,
    sosAssociationTitle,
    sosAssociationSiret,
  } = location;

  const phone = phones[0] || '';
  const slot = schedule?.days?.reduce((acc, day) => ({ ...acc, [day.day]: day.slots }), {}) || {};

  return {
    action: '',
    id: 1,
    nid: null,
    slot,
    hoursOfOperations,
    sosAssociationTitle,
    sosAssociationSiret,
    nameLFC: name,
    id_structure: {
      rpps: '',
      adeli: '',
      finess: '',
      siret: '',
      rpps_rang: '',
    },
    address: {
      line,
      cp: zipCode,
      city,
      country,
      latitude,
      longitude,
    },
    practitioner: {
      profession: '',
      lastname: '',
      firstname: '',
      phone,
      specialities: [],
    },
  };
};
