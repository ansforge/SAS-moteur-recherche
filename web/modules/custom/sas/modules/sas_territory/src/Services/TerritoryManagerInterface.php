<?php

namespace Drupal\sas_territory\Services;

use Drupal\taxonomy\TermInterface;

/**
 * Interface TerritoryManagerInterface.
 *
 * Territory manager skeleton.
 *
 * @package Drupal\sas_territory\Services
 */
interface TerritoryManagerInterface {

  /**
   * Synchronize drupal term with SAS API territories.
   *
   * @param \Drupal\taxonomy\TermInterface $term
   *   Taxonomy term.
   * @param string $action
   *   Action to do.
   *
   * @return int|null
   *   SAS API territory ID.
   */
  public function synchronizeWithSasApi(TermInterface $term, string $action): ?int;

  /**
   * Generate GUID with territory name.
   *
   * @param string $term_name
   *
   * @return string
   */
  public function generateGuid(string $term_name): string;

  /**
   * Check if GUID already exists.
   *
   * @param string $guid
   * @param int|null $excluded_tid
   *
   * @return bool
   */
  public function isGuidExists(string $guid, int $excluded_tid = NULL): bool;

}
