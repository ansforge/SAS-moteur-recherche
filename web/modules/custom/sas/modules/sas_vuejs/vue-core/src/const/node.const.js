/**
 * Every national id type
 */
export const ID_TYPES = Object.freeze({
  finess: 'finess',
  siret: 'siret',
  adeli: 'adeli',
  rpps: 'rpps',
});

/**
 * The different types of special nodes that may be used in the SAS at some point
 */
export const NODE_TYPES = Object.freeze({
  cpts: {
    id: 'cpts',
    id_type: ID_TYPES.finess,
    primaryKeyAttribute: 'ss_field_identifiant_finess',
    effectorCardForeignKeyAttribute: 'ss_sas_cpts_finess',
    participationCode: 2,
  },
  msp: {
    id: 'msp',
    id_type: ID_TYPES.finess,
    participationCode: 3,
  },
});