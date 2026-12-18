<?php

declare(strict_types=1);

namespace Drupal\sas_directory_pages\Entity;

use Drupal\sante_directory_pages\Entity\EntiteGeographique;
use Drupal\sas_structure\Enum\StructureConstant;

/**
 * Class representing "Entité Géographique" for SAS use.
 */
class EntiteGeographiqueSas extends EntiteGeographique {

  public function isSosDoctorPlace(): bool {
    if (!$this->hasField('field_eg_type') || $this->get('field_eg_type')->isEmpty()) {
      return FALSE;
    }

    $eg_types = $this->get('field_eg_type')->referencedEntities();
    /** @var \Drupal\taxonomy\TermInterface $eg_type */
    $eg_type = reset($eg_types);
    return $eg_type->getName() === StructureConstant::SOS_MEDECIN_TERM;
  }

  /**
   * Get structure siret.
   *
   * @return string|null
   */
  public function getSiret(): ?string {
    if (!$this->hasField('field_identif_siret') || $this->get('field_identif_siret')->isEmpty()) {
      return NULL;
    }

    return $this->get('field_identif_siret')->value;
  }

}
