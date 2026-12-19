import { ROLES } from '@/const';

export class UserModel {
  constructor(data = {}) {
    this.firstname = data.firstname || '';
    this.lastname = data.lastname || '';
    this.email = data.email || '';
    this.county = data.county || '';
    this.countyNumber = data.county_number || '';
    this.territoryApiId = data.territory_api_id || [];
    this.territory = data.territory || [];
    this.roles = data.roles || [];
  }

  get isRegulateurIOA() {
    return this.roles.some((r) => r === ROLES.IOA.value);
  }

  get isRegulateurOSNP() {
    return this.roles.some((r) => r === ROLES.REGULATEUR_OSNP.value);
  }

  get isRegulator() {
    return this.isRegulateurOSNP || this.isRegulateurIOA;
  }
}
