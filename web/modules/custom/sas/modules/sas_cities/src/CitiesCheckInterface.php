<?php

namespace Drupal\sas_cities;

use Drupal\taxonomy\TermInterface;

/**
 * CitiesCheck service interface.
 */
interface CitiesCheckInterface {

  /**
   * Check a city term against datanova repository (La Poste).
   *
   * @param \Drupal\taxonomy\TermInterface $city
   *   The city taxonomy term to check.
   * @param array $context
   *   The current batch context.
   */
  public function checkCity(TermInterface $city, array &$context);

}
