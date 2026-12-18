<?php

namespace Drupal\sas_snp\Service;

/**
 * Interface PdmInterfacedHelperInterface.
 *
 * Interface to implements to manage helpers functions for is interfaced PDM.
 */
interface PdmInterfacedHelperInterface {

  /**
   * Get a list of PDM IDs associated with a given Nat ID.
   *
   * @param string $id_nat
   *   The Nat ID to search for.
   *
   * @return array An array of associated PDM IDs, or NULL if none found.
   */
  public function getByIdNat(string $id_nat): array;

  /**
   * Updates the PDM_ID if the NAT_ID exists, otherwise inserts a new record.
   *
   * @param string $id_nat
   *   The NAT_ID.
   * @param mixed $id_pdm
   *   The PDM_ID.
   */
  public function save(string $id_nat, mixed $id_pdm);

  /**
   * Checks if the given NAT ID is interfaced with any PDM.
   *
   * @param string $idNat
   *   The NAT ID to check.
   *
   * @return bool TRUE if interfaced, FALSE otherwise.
   */
  public function isPmdInterfaced(string $idNat): bool;

  /**
   * Get the PDM interfacing id for a given NAT ID.
   *
   * @param $idNat
   *
   * @return bool|array
   */
  public function get($idNat): bool|array;

}
