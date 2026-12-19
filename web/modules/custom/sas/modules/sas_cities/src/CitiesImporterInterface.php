<?php

namespace Drupal\sas_cities;

/**
 * CitiesImporter service interface.
 */
interface CitiesImporterInterface {

  /**
   * Import a Cities csv row.
   *
   * @param array $row
   *   The current row data array.
   * @param array $context
   *   The current batch context.
   */
  public function importRow(array $row, array &$context);

}
