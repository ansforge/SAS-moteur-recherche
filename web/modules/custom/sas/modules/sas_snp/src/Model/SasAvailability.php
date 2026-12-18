<?php

namespace Drupal\sas_snp\Model;

/**
 * Represents the SasAvailability entity.
 */
class SasAvailability {

  /**
   * The Nid node.
   */
  private int $nid;

  /**
   * Field has snp.
   */
  private bool $hasSnp;

  /**
   * Constructor for SasAvailability.
   *
   * @param int $nid
   *   The Nid node.
   * @param bool $hasSnp
   *   The field has_snp in SAS API.
   */
  public function __construct(int $nid, bool $hasSnp) {
    $this->nid = $nid;
    $this->hasSnp = $hasSnp;
  }

  /**
   * Get the Nid node.
   *
   * @return int
   *   The Nid node.
   */
  public function getNid() {
    return $this->nid;
  }

  /**
   * Get the field has_snp in SAS API.
   *
   * @return bool
   *   The field has_snp in SAS API.
   */
  public function isHasSnp(): bool {
    return $this->hasSnp;
  }

  /**
   * Create a new SasAvailability object.
   *
   * @param int $nid
   *   The Nid node.
   * @param bool $hasSnp
   *   The field has_snp in SAS API.
   *
   * @return SASAvailability
   *   A new SASAvailability object.
   */
  public static function create(int $nid, bool $hasSnp): SasAvailability {
    return new self($nid, $hasSnp);
  }

  public function setHasSnp($hasSnp): void {
    $this->hasSnp = $hasSnp;
  }

}
