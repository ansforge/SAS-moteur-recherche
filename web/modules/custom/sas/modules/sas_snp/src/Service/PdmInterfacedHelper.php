<?php

namespace Drupal\sas_snp\Service;

use Drupal\Core\Database\Connection;

/**
 * This class Handles interfacing with PDM data.
 *
 * Provides functionality for managing and retrieving associations between NAT IDs and PDM IDs.
 *
 * @package Drupal\sas_snp\Service
 */
class PdmInterfacedHelper {

  /**
   * Database service.
   *
   * @var \Drupal\Core\Database\Connection
   */
  protected Connection $database;

  /**
   * @param \Drupal\Core\Database\Connection $database
   */
  public function __construct(
    Connection $database,
  ) {
    $this->database = $database;
  }

  /**
   * {@inheritDoc}
   */
  public function getByIdNat(string $id_nat): array {
    return $this->database->select('sas_pdm_interfaced', 'spi')
      ->fields('spi', ['id_pdm'])
      ->condition('spi.id_nat', $id_nat, '=')
      ->execute()
      ->fetchCol();

  }

  /**
   * {@inheritDoc}
   */
  public function save($id_nat, $id_pdm) {
    $this->database->merge('sas_pdm_interfaced')
      ->keys([
        'id_nat' => $id_nat,
      ])
      ->fields([
        'id_pdm' => $id_pdm,
      ])
      ->execute();
  }

  /**
   * {@inheritDoc}
   */
  public function isPmdInterfaced($idNat): bool {
    $result = $this->get($idNat);

    return (bool) $result;
  }

  public function get($idNat): bool|array {
    return $this->database->select('sas_pdm_interfaced', 'p')
      ->fields('p')
      ->condition('id_nat', $idNat)
      ->execute()
      ->fetchAssoc();
  }

}
