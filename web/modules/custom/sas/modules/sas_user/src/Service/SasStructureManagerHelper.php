<?php

declare(strict_types = 1);

namespace Drupal\sas_user\Service;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_snp\Enum\SnpConstant;
use Drupal\sas_structure\Enum\StructureConstant;
use Drupal\sas_structure\Service\CptsHelper;
use Drupal\sas_user\Enum\SasUserConstants;
use Drupal\user\UserInterface;

/**
 * Class SasStructureManagerHelper.
 *
 * Specific helper for Structure manager user account.
 *
 * @package Drupal\sas_user\Service
 */
class SasStructureManagerHelper implements SasStructureManagerHelperInterface {

  /**
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

  /**
   * @var \Drupal\sas_structure\Service\CptsHelper
   */
  protected CptsHelper $cptsHelper;

  /**
   * @param \Drupal\sas_structure\Service\CptsHelper $cpts_helper
   *   CPTS helper.
   */
  public function __construct(
    EntityTypeManagerInterface $entity_type_manager,
    CptsHelper $cpts_helper,
  ) {
    $this->entityTypeManager = $entity_type_manager;
    $this->cptsHelper = $cpts_helper;
  }

  /**
   * {@inheritDoc}
   */
  public function getCptsPlaceNids(UserInterface $user): array {
    $nids = [];

    if ($user->hasField(StructureConstant::CPTS_USER_FIELD_NAME) &&
      !$user->get(StructureConstant::CPTS_USER_FIELD_NAME)->isEmpty()) {
      $finess_list = array_column($user->get(StructureConstant::CPTS_USER_FIELD_NAME)->getValue(), 'value');

      foreach ($finess_list as $finess) {
        $usersData = $this->cptsHelper->getUserDataForCpts($finess);
        $nidsList = $this->cptsHelper->getNidsFromUserSettings($usersData);
        $nids = array_merge($nids, $nidsList);
      }

    }

    return array_unique($nids);
  }

  public function getStructureManagerStructureTypes(UserInterface $user): array {
    if (!in_array(SnpConstant::SAS_GESTIONNAIRE_STRUCTURE, $user->getRoles())) {
      return [];
    }

    return array_values(array_filter([
      $this->isStructureManager($user, StructureConstant::CDS_USER_FIELD_NAME) ? 'cds' : NULL,
      $this->isStructureManager($user, StructureConstant::CPTS_USER_FIELD_NAME) ? 'cpts' : NULL,
      $this->isStructureManager($user, StructureConstant::SOS_MEDECIN_USER_FIELD_NAME) ? 'sos-doctor' : NULL,
    ]));
  }

  /**
   * {@inheritDoc}
   */
  public function isStructureManager(UserInterface $user, string $structure): bool {
    // Check if the user has the structure.
    $hasStructure = $user->hasField($structure) && !$user->get($structure)->isEmpty();

    // Check if the user has the 'structure manager' role.
    $isStructureManagerRole = in_array(SnpConstant::SAS_GESTIONNAIRE_STRUCTURE, $user->getRoles());

    return $hasStructure && $isStructureManagerRole;
  }

  public function findStructureManagersByStructureId(string $structureId, string $structureType): array {
    $structureFieldName = match($structureType) {
      StructureConstant::STRUCTURE_TYPE_CPTS => StructureConstant::CPTS_USER_FIELD_NAME,
      StructureConstant::STRUCTURE_TYPE_CDS => StructureConstant::CDS_USER_FIELD_NAME,
      StructureConstant::STRUCTURE_TYPE_SOS_MEDECIN => StructureConstant::SOS_MEDECIN_USER_FIELD_NAME,
      default => NULL
    };

    if (NULL === $structureFieldName) {
      return [];
    }

    return $this->entityTypeManager->getStorage('user')->loadByProperties([
      'roles' => SasUserConstants::SAS_STRUCT_MANAGER_ROLE,
      $structureFieldName => $structureId,
    ]);
  }

}
