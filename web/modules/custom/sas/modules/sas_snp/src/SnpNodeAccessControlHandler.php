<?php

namespace Drupal\sas_snp;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\node\Entity\Node;
use Drupal\node\NodeAccessControlHandler;
use Drupal\node\NodeInterface;
use Drupal\sas_core\Enum\SasContent;
use Drupal\sas_directory_pages\Entity\ProfessionnelDeSanteSas;
use Drupal\sas_entity_snp_user\Enum\SnpUserDataConstant;
use Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelperInterface;
use Drupal\sas_keycloak\Service\SasKeycloakPscUserInterface;
use Drupal\sas_snp\Enum\SnpConstant;
use Drupal\sas_snp\Service\SnpContentHelperInterface;
use Drupal\sas_structure\Enum\StructureConstant;
use Drupal\sas_structure\Service\SosDoctorsIsInterfacedHelper;
use Drupal\sas_structure\Service\SosMedecinHelper;
use Drupal\sas_structure\Service\StructureHelper;
use Drupal\sas_user\Enum\SasUserConstants;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Class CustomVocabularyAccessControlHandler.
 *
 * @SuppressWarnings(PHPMD)
 */
class SnpNodeAccessControlHandler extends NodeAccessControlHandler {

  /**
   * The route match.
   *
   * @var \Drupal\sas_snp\SnpService
   */
  protected SnpService $sasSnpManager;

  /**
   * ProSanteConnect user manager.
   *
   * @var \Drupal\sas_keycloak\Service\SasKeycloakPscUserInterface
   */
  protected SasKeycloakPscUserInterface $pscUser;

  /**
   * If content type allowed for SNP.
   *
   * @var \Drupal\sas_snp\Service\SnpContentHelperInterface
   */
  protected SnpContentHelperInterface $snpContentHelper;

  /**
   * Sas SNP user data Helper.
   *
   * @var \Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelperInterface
   */
  protected SasSnpUserDataHelperInterface $sasSnpUserDataHelper;

  /**
   * @var \Drupal\sas_structure\Service\SosMedecinHelper
   */
  protected SosMedecinHelper $sosDoctorHelper;

  /**
   * @var \Drupal\sas_structure\Service\SosDoctorsIsInterfacedHelper
   */
  protected SosDoctorsIsInterfacedHelper $sosDoctorInterfacedHelper;

  /**
   * @var \Drupal\sas_structure\Service\StructureHelper
   */
  protected StructureHelper $structureHelper;

  /**
   * {@inheritdoc}
   */
  public static function createInstance(ContainerInterface $container, EntityTypeInterface $entity_type) {
    $instance = parent::createInstance($container, $entity_type);
    $instance->sasSnpManager = $container->get('sas_snp.manager');
    $instance->pscUser = $container->get('sas_keycloak.psc_user');
    $instance->snpContentHelper = $container->get('sas_snp.content_helper');
    $instance->sasSnpUserDataHelper = $container->get('sas_snp_user_data.helper');
    $instance->sosDoctorHelper = $container->get('sas_structure.sos_medecin');
    $instance->sosDoctorInterfacedHelper = $container->get('sas_structure.sos_doctors_interfaced_helper');
    $instance->structureHelper = $container->get('sas_structure.helper');
    return $instance;
  }

  /**
   * {@inheritdoc}
   */
  public function access(EntityInterface $entity, $operation, AccountInterface $account = NULL, $return_as_object = FALSE) {
    $result = parent::access($entity, $operation, $account, TRUE)->cachePerPermissions();
    $account = $this->prepareUser($account);

    if (
      $entity instanceof Node
      && $entity->bundle() == SnpConstant::SAS_TIME_SLOTS
      && $operation === 'view'
    ) {
      /** @var \Drupal\node\NodeInterface $node_ps */
      $node_ps = $this->snpContentHelper->getParent($entity);

      if (empty($node_ps) || !$node_ps->isPublished()) {
        $result = AccessResult::forbidden();
      }
      else {

        // Admin as access to all calendar page.
        if (array_intersect(SasUserConstants::SAS_ADMIN_ROLES, $account->getRoles())) {
          return AccessResult::allowed()->cachePerPermissions();
        }

        $result = $this->checkUserAnonymousAccess($account, $result);

        $result = match ($node_ps->bundle()) {
          SasContent::CT_PRO_SHEET => $this->pscUser->isValid()
            ? $this->hasPscAccess($node_ps)
            : $this->hasEffectorAccess($entity, $node_ps, $account),
          SasContent::CT_EG => $this->hasSiretStructureAccess($node_ps),
          SasContent::CT_FINESS_INSTITUTION,
          SasContent::CT_HEALTH_INSTITUTION,
          SasContent::CT_HEALTH_SERVICE => $this->hasSnpAccess($entity, $account),
          default => $result,
        };

      }
    }

    return $return_as_object ? $result : $result->isAllowed();
  }

  /**
   * Check access based anonymous user roles.
   */
  protected function checkUserAnonymousAccess(AccountInterface $account, AccessResult $result): AccessResult {

    if (in_array(SasUserConstants::ANONYMOUS, $account->getRoles())) {
      $result = AccessResult::forbidden();
    }

    return $result;
  }

  /**
   * {@inheritdoc}
   */
  protected function hasPscAccess(NodeInterface $node_ps): AccessResult {
    if ($this->pscUser->get('id') != $node_ps->get('field_identifiant_rpps')->value
      && $this->pscUser->get('id') != $node_ps->get('field_personne_adeli_num')->value
    ) {
      return AccessResult::forbidden();
    }

    $access = AccessResult::forbidden();
    if ($this->sasSnpUserDataHelper->hasEditorSlotDisabled($this->pscUser->get('id'))
      && !$this->sasSnpUserDataHelper->hasParticipationVia($this->pscUser->get('id'), SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN)
    ) {
      $access = AccessResult::allowed();
    }

    return $access;
  }

  /**
   * {@inheritdoc}
   */
  protected function hasEffectorAccess(
    NodeInterface $entity,
    ProfessionnelDeSanteSas $parent_node,
    AccountInterface $account,
  ): AccessResult {

    $access = $this->hasSnpAccess($entity, $account);

    $id_nat_parts = $parent_node->getNationalId();
    $id_nat = $id_nat_parts['id'];
    if (!empty($id_nat) && $this->isEffectorWithoutCalendar($id_nat)) {
      $access = AccessResult::forbidden()->cachePerUser();
    }

    return $access;
  }

  /**
   * Check if effector must not have access to calendar.
   *
   * @param $rpps_adeli
   *   RPPS§/ADELI of user to check.
   *
   * @return bool
   *   TRUE if user does not have a calendar. FALSE else.
   */
  protected function isEffectorWithoutCalendar($rpps_adeli): bool {
    return !$this->sasSnpUserDataHelper->hasEditorSlotDisabled($rpps_adeli) ||
      $this->sasSnpUserDataHelper->hasParticipationVia($rpps_adeli, SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN);
  }

  /**
   * Check SIRET Structure (SOS Médecin) access to calendar page.
   *
   * SOS médecin association interfaced with editor does not have access.
   *
   * @param \Drupal\node\NodeInterface $node
   *
   * @return \Drupal\Core\Access\AccessResult
   */
  protected function hasSiretStructureAccess(NodeInterface $node): AccessResult {
    if (
      !$node->hasField(StructureConstant::SIRET_FIELD_NAME)
      || $node->get(StructureConstant::SIRET_FIELD_NAME)->isEmpty()
    ) {
      return AccessResult::forbidden()->cachePerUser();
    }

    $siret = $node->get(StructureConstant::SIRET_FIELD_NAME)->value;
    if (
      $this->sosDoctorHelper->isSosMedecinAssociation($siret)
      && $this->sosDoctorInterfacedHelper->isSosDoctorsInterfaced($siret)) {
      return AccessResult::forbidden()->cachePerUser();
    }
    return AccessResult::allowed()->cachePerUser();
  }

  protected function hasSnpAccess(NodeInterface $entity, AccountInterface $account): AccessResult {

    $node_ids = $this->sasSnpManager->getSnpNodesIds($account);
    $node_ids_by_time_slot = array_column($entity->get('field_sas_time_slot_ref')->getValue(), 'target_id');
    $node_id_by_time_slot = !empty($node_ids_by_time_slot) ? reset($node_ids_by_time_slot) : '';

    if (!empty($node_id_by_time_slot) && !empty($node_ids) && in_array($node_id_by_time_slot, $node_ids)) {
      return AccessResult::allowed()->cachePerUser();
    }

    return AccessResult::forbidden()->cachePerUser();
  }

}
