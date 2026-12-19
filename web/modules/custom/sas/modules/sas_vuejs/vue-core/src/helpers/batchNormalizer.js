import { SearchModel as Card } from '@/models';
import { nationalIdFormatter, aggMatchingCrits } from '@/helpers/aggregator';
import { deepClone } from '@/helpers/object.helper';

const {
  sosDoctorsCrits,
  healthProfessionalsCrits,
  applyAggregMatchingCriterias,
} = aggMatchingCrits;

/**
 * This function is crucial in the workflow of the SAS.
 * Its internal logic is susceptible to change depending on the API used and their versions.
 *
 * @param {object} _
 * @param {{
 *   solrRes: import('@/types').SolrCard[],
 *   apiRes: import('@/types/api/sas').GetSlotByPsApiResponseWrapper
 * }} _.sapi
 * @param {{
 *   solrRes: import('@/types').SolrCard[],
 *   apiRes: import('@/types/api/aggregator').AggEffector[]
 * }} _.aggDoctors
 * @param {{
 *   solrRes: import('@/types').SolrCard[],
 *   apiRes: import('@/types/api/aggregator').AggSOSOrganization[]
 * }} _.aggSosDoctors
 *
 * @param {object} options
 * @param {boolean} options.acceptCreateForAgg
 * Needed to fulfill the requirement of SAS-9960.
 * Would be too much of a hassle to refactorize the whole thing just for this small detail
 * Especially considering it will ultimately be replaced by Nuxt
 *
 * @returns {import('@/types').ICard[]}
 */
export const normalizeBatch = (
  { sapi, aggDoctors, aggSosDoctors },
  { acceptCreateForAgg = true, isPreciseAddrSearch = false } = {}
) => {
  //aggreg sos
  const normalizedSosDoctors = tryNormalizeAggSosDoctors({
    solrSOSAssos: aggSosDoctors?.solrRes || [],
    aggSOSAssos: aggSosDoctors?.apiRes || [],
  });

  //aggreg ps
  const normalizedAggLocations = tryNormalizeAggCompatibleCard({
    solrAggLocations: aggDoctors?.solrRes || [],
    aggDoctors: aggDoctors?.apiRes || [],
    acceptCreate: acceptCreateForAgg,
  });

  //other ps
  const normalizedSapiLocations = tryNormalizeSapiCompatibleCard({
    solrSapiLocations: sapi.solrRes || [],
    sapiLocations: sapi?.apiRes || [],
  });

  /** @type {import('@/types').ICard[]} */
  const result = [...normalizedSosDoctors, ...normalizedAggLocations, ...normalizedSapiLocations];

  return sortCardsBySasParticipationAndDistance(result, isPreciseAddrSearch);
};

/**
 * @param {object} _
 * @param {import('@/types').SolrCard[]} _.solrAggLocations
 * @param {import('@/types/api/aggregator').AggEffector[]} _.aggDoctors
 * @param {boolean} _.acceptCreate
 * @returns {import('@/types').ICard[]} empty if it failed to match any aggregator items
 */
const tryNormalizeAggCompatibleCard = ({ solrAggLocations, aggDoctors, acceptCreate }) => {
  const results = [];

  if (!solrAggLocations.length) return results;

  // for better correspondances agg data structure is flattened
  const aggLocations = aggDoctors.flatMap(aggDr => {
    if (!aggDr.locations.length) return [];

    const { nationalId, firstname, lastname } = aggDr;
    return aggDr.locations.map(loc => ({ ...loc, nationalId, firstname, lastname }));
  });

  const { rppsFormatter, adeliFormatter } = nationalIdFormatter;

  for (const aggLoc of aggLocations) {
    const { nationalId } = aggLoc;
    const onlyNatIdMatchingDoctors = solrAggLocations.filter((loc) => {
      const {
        ss_field_identifiant_rpps: rpps,
        ss_field_personne_adeli_num: adeli,
      } = loc;

      return (
        rppsFormatter.addPrefix(rpps) === rppsFormatter.addPrefix(nationalId)
        || adeliFormatter.addPrefix(adeli) === adeliFormatter.addPrefix(nationalId)
      );
    });

    const foundLocation = applyAggregMatchingCriterias({
      aggregLocation: aggLoc,
      listToMatch: onlyNatIdMatchingDoctors,
      matchingCriterias: healthProfessionalsCrits,
    });

    if (foundLocation) {
      //update card
      results.push(new Card({
        raw: foundLocation,
        agg: { ...aggLoc, action: 'update' },
      }));
    } else if (!foundLocation && acceptCreate) {
      /* good to know : we will always get a rpps in the aggregator response.
       * we can use this to find a match in solr response for basic card creation.
       */
      const matchedWithRpps = solrAggLocations.find((loc) => {
        if (loc.ss_field_identifiant_rpps) {
          return rppsFormatter.addPrefix(nationalId) === rppsFormatter.addPrefix(loc.ss_field_identifiant_rpps);
        }

        if (loc.ss_field_personne_adeli_num) {
          return adeliFormatter.addPrefix(nationalId) === adeliFormatter.addPrefix(loc.ss_field_personne_adeli_num);
        }

        return false;
      });

      if (!matchedWithRpps) continue;
      // we need a solr base to create a new agg card with the right information
      const baseRef = formatSolrLocationForAggNewCard(matchedWithRpps ?? {});

      //create card
      results.push(new Card({
        raw: baseRef,
        agg: {
          ...aggLoc,
          its_nid: Math.floor(100000 + Math.random() * 900000),
          action: 'create'
        },
      }));
    }
  }

  const addedAggCards = results.map((card) => card.ss_field_identifiant_active_rpps);

  // all the untreated solr cards must be added after with default SOLR values
  solrAggLocations.forEach((card) => {
    if (addedAggCards.includes(card.ss_field_identifiant_active_rpps)) return;

    addedAggCards.push(card.ss_field_identifiant_active_rpps);
    results.push(new Card({
      raw: card,
      agg: { action: 'update' },
    }));
  });

  return results;
};

/**
 *
 * @param {import('@/types').SolrCard} raw
 * @returns {import('@/types').SolrCard}
 */
const formatSolrLocationForAggNewCard = (raw) => {
  const cloneRaw = deepClone(raw);

  delete cloneRaw.dist;
  delete cloneRaw.ss_sas_additional_info;
  delete cloneRaw.ss_sas_cpts_finess;
  delete cloneRaw.ss_field_identifiant_finess;

  return cloneRaw;
};

/**
 * Order by sas participation
 * Niveau 1 : LRM
 * Niveau 2 : Par participation au SAS
 * Niveau 3 : reste de l'offre de soins
 * @param {import('@/types').ICard[]} cards
 * @param {boolean} isPreciseAddrSearch
 */
const sortCardsBySasParticipationAndDistance = (cards, isPreciseAddrSearch) => {
  const cardsWithSlots = cards.filter((card) => (
    card.slotList
    && (
      card.slotList.today?.length
      || card.slotList.tomorrow?.length
      || card.slotList.afterTomorrow?.length
    )
  ));

  const cardsWithoutSlots = cards.filter((card) => (
    card.slotList
    && (
      card.slotList.today?.length === 0
      && card.slotList.tomorrow?.length === 0
      && card.slotList.afterTomorrow?.length === 0
    )
  ));

  // sort by slot && with sas participation
  let cardsWithSasParticipation = cardsWithSlots.filter((card) => card.bs_sas_participation);

  // sort by slot && without sas participation
  let cardsWithoutSasParticipation = cardsWithSlots.filter((card) => !card.bs_sas_participation);

  // sort with sas participation
  let cardsNoSlotsWithSasParticipation = cardsWithoutSlots.filter((card) => card.bs_sas_participation);

  // sort without sas participation
  let cardsNoSlotsWithoutSasParticipation = cardsWithoutSlots.filter((card) => !card.bs_sas_participation);

  if (isPreciseAddrSearch) {
    const sortCardsByDistance = (cardA, cardB) => {
      const hasDistA = typeof cardA.dist === 'number';
      const hasDistB = typeof cardB.dist === 'number';

      if (hasDistA && hasDistB) return cardA.dist - cardB.dist;

      if (hasDistA) return -1;

      if (hasDistB) return 1;

      return 0;
    };

    cardsWithSasParticipation = cardsWithSasParticipation.sort(sortCardsByDistance);
    cardsWithoutSasParticipation = cardsWithoutSasParticipation.sort(sortCardsByDistance);
    cardsNoSlotsWithSasParticipation = cardsNoSlotsWithSasParticipation.sort(sortCardsByDistance);
    cardsNoSlotsWithoutSasParticipation = cardsNoSlotsWithoutSasParticipation.sort(sortCardsByDistance);
  }

  return cardsWithSasParticipation.concat(cardsWithoutSasParticipation, cardsNoSlotsWithSasParticipation, cardsNoSlotsWithoutSasParticipation);
};

/**
 * @param {object} _
 * @param {import('@/types').SolrCard[]} _.solrSOSAssos
 * @param {import('@/types/api/aggregator').AggSOSOrganization[]} _.aggSOSAssos
 * @returns {import('@/types').ICard[]} empty if it failed to match any aggregator items
 */
const tryNormalizeAggSosDoctors = ({ solrSOSAssos, aggSOSAssos }) => {
  const results = [];
  const interfacedAssos = solrSOSAssos.filter((assos) => (assos.bs_sas_participation && assos.bs_sas_is_interfaced)) ?? [];

  if (!interfacedAssos.length) return results;

  // for better correspondances agg data structure is flattened
  const sosLocations = aggSOSAssos.flatMap(aggAssos => {
    if (!aggAssos.locations.length) return [];

    const { identifier, name } = aggAssos;
    return aggAssos.locations.map(loc => ({ ...loc, nationalId: identifier, associationTitle: name }));
  });

  const { siretFormatter } = nationalIdFormatter;

  for (const aggAsso of sosLocations) {
    const matchedSosAssos = interfacedAssos.filter(
      (asso) => siretFormatter.addPrefix(asso.ss_field_identif_siret) === siretFormatter.addPrefix(aggAsso.nationalId)
    );

    const foundLfc = applyAggregMatchingCriterias({
      aggregLocation: aggAsso,
      listToMatch: matchedSosAssos,
      matchingCriterias: sosDoctorsCrits,
    });

    // no card creations for now
    if (!foundLfc) continue;

    // only updates
    results.push(new Card({
      raw: foundLfc,
      agg: { ...aggAsso, action: 'update' },
    }));
  }

  const addedAggAssos = results.map((res) => res.its_nid);

  // all the untreated solr cards must be added after with default SOLR values
  interfacedAssos.forEach((assos) => {
    if (addedAggAssos.includes(assos.its_nid)) return;

    addedAggAssos.push(assos.its_nid);
    results.push(new Card({
      raw: assos,
      agg: { action: 'update' },
    }));
  });

  return results;
};

/**
 * @param {object} _
 * @param {import('@/types').SolrCard} _.solrSapiLocations
 * @param {import('@/types/api/sas').GetSlotByPsApiResponseWrapper} _.sapiLocations
 * @returns {import('@/types').ICard[]} empty if it failed to match any sas api items
 */
const tryNormalizeSapiCompatibleCard = ({ solrSapiLocations, sapiLocations }) => {
  const results = [];
  const sapiMap = new Map(Object.entries(sapiLocations));

  for (const card of solrSapiLocations) {
    if (!card.its_nid) continue;

    results.push(new Card({
      raw: card,
      sapi: sapiMap.get(card.its_nid?.toString()) || {},
    }));
  }

  return results;
};
