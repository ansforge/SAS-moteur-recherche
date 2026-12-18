import { ROLES } from './roles.const';

export default {
  TAB_LIST: [
    {
      id: 'practitioner',
      label: 'Vos adresses',
      roles: [
        ROLES.EFFECTEUR.value,
        ROLES.GESTIONNAIRE_DE_STRUCTURE.value,
        ROLES.DELEGATAIRE.value,
      ],
    },
    {
      id: 'sos-doctor',
      label: 'Vos associations SOS Médecins ou de visites à domicile',
      roles: [ROLES.GESTIONNAIRE_DE_STRUCTURE.value],
    },
    {
      id: 'orientations',
      label: 'Orientations',
      roles: [],
    },
    {
      id: 'complementary-info',
      label: 'Informations complémentaires',
      roles: [
        ROLES.GESTIONNAIRE_DE_COMPTES.value,
        ROLES.REFERENT_TERRITORIAL.value,
        ROLES.REGULATEUR_OSNP.value,
        ROLES.IOA.value,
      ],
    },
    {
      id: 'declared-participants',
      label: 'Participants déclarés',
      roles: [
        ROLES.GESTIONNAIRE_DE_COMPTES.value,
        ROLES.REFERENT_TERRITORIAL.value,
        ROLES.REGULATEUR_OSNP.value,
        ROLES.IOA.value,
      ],
    },
  ],
};
