<?php

declare(strict_types=1);

namespace Drupal\sas_user\Service;

use Drupal\sas_structure\Enum\StructureConstant;
use Drupal\sas_user\Enum\SasUserConstants;
use Drupal\user\UserInterface;

/**
 * Layout management service.
 */
final class SasAccountLayoutHelper {

  /**
   * @var \Drupal\sas_user\Service\SasStructureManagerHelperInterface
   */
  private SasStructureManagerHelperInterface $structureManagerHelper;

  public function __construct(
    SasStructureManagerHelperInterface $structure_manager_helper,
  ) {
    $this->structureManagerHelper = $structure_manager_helper;
  }

  /**
   * Check if given user can have dashboard link on their account layout.
   *
   * @param \Drupal\user\UserInterface $user
   *
   * @return bool
   */
  public function hasDashboardLink(UserInterface $user): bool {
    return array_intersect($user->getRoles(), SasAccountLayoutHelper::getDashboardRoles())
      || $this->structureManagerHelper->isStructureManager($user, StructureConstant::SOS_MEDECIN_USER_FIELD_NAME);
  }

  /**
   * Get role name allowed to have Dashboard link into account layer.
   *
   * @return array
   */
  public static function getDashboardRoles(): array {
    return [
      SasUserConstants::SAS_EFFECTOR_ROLE,
      SasUserConstants::SAS_REGULATOR_OSNP_ROLE,
      SasUserConstants::SAS_SU_IOA_ROLE,
      SasUserConstants::SAS_ACCOUNT_MANAGER_ROLE,
      SasUserConstants::SAS_REFERENT_TERRITORIAL_ROLE,
    ];
  }

}
