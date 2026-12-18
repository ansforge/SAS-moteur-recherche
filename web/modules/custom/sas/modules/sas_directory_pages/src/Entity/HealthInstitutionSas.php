<?php

declare(strict_types=1);

namespace Drupal\sas_directory_pages\Entity;

use Drupal\node\NodeInterface;
use Drupal\sante_directory_pages\Entity\HealthInstitution;
use Drupal\sas_directory_pages\Entity\Feature\SasSnpHelperInterface;
use Drupal\sas_directory_pages\Entity\Feature\SasSnpHelperTrait;

/**
 * HealthInstitutionSas class.
 */
class HealthInstitutionSas extends HealthInstitution implements SasSnpHelperInterface {

  use SasSnpHelperTrait;

  /**
   * Get list of intervention zone from associated health offer.
   *
   * @return array<\Drupal\taxonomy\Entity\Term>
   */
  public function getInterventionZoneList($uo_type_taxonomy_term = NULL): array {
    $intervention_zone_list = [];

    $care_deals = $this->getCareDeals($uo_type_taxonomy_term);
    if (!empty($care_deals)) {
      foreach ($care_deals as $care_deal) {
        if ($care_deal instanceof CareDealsSas) {
          $intervention_zone_list = array_merge($intervention_zone_list, $care_deal->getInterventionZoneList());
        }
      }
    }

    return $intervention_zone_list;
  }

  public function getInterventionCityInseeList($uo_type_taxonomy_term = NULL): array {
    $intervention_zone_list = $this->getInterventionZoneList($uo_type_taxonomy_term);

    if (empty($intervention_zone_list)) {
      return [];
    }

    $insee_list = [];
    foreach ($intervention_zone_list as $intervention_zone) {
      if ($intervention_zone->bundle() !== 'cities') {
        continue;
      }

      if (
        $intervention_zone->hasField('field_insee')
        && !$intervention_zone->get('field_insee')->isEmpty()
      ) {
        $insee_list[] = $intervention_zone->get('field_insee')->value;
      }
    }

    return $insee_list;
  }

  /**
   * Get establishment's care deals with optional filtering by UO type.
   *
   * @param null $uo_type_taxonomy_term
   *
   * @return array
   */
  public function getCareDeals($uo_type_taxonomy_term = NULL): array {

    if (!$uo_type_taxonomy_term) {
      return parent::getCareDeals();
    }

    $term_storage = $this->entityTypeManager()->getStorage(entity_type_id: 'taxonomy_term');
    $terms = $term_storage->loadByProperties(['name' => $uo_type_taxonomy_term]);
    $taxonomy_term_id = reset($terms) ? reset($terms)->id() : NULL;

    if (!$taxonomy_term_id) {
      return parent::getCareDeals();
    }

    $storage = $this->entityTypeManager()->getStorage(entity_type_id: 'node');
    $query = $storage->getQuery();
    $ids = $query->condition('type', 'care_deals')
      ->condition('status', NodeInterface::PUBLISHED)
      ->condition('field_establishment', $this->id())
      ->condition('field_uo_type.target_id', $taxonomy_term_id)
      ->accessCheck()
      ->execute();
    return !empty($ids) ? $storage->loadMultiple($ids) : [];

  }

}
