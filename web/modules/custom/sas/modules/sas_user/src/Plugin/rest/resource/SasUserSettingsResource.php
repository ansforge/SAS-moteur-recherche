<?php

namespace Drupal\sas_user\Plugin\rest\resource;

use Drupal\Component\Plugin\Exception\PluginException;
use Drupal\Core\Entity\EntityStorageException;
use Drupal\Core\Session\AccountProxy;
use Drupal\rest\ModifiedResourceResponse;
use Drupal\sas_api_client\Plugin\ClientEndpointPluginManager;
use Drupal\sas_entity_snp_user\Entity\SasSnpUserData;
use Drupal\sas_entity_snp_user\Enum\SnpUserDataConstant;
use Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsHelper;
use Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper;
use Drupal\sas_keycloak\Service\SasKeycloakUser;
use Drupal\sas_structure\Enum\StructureConstant;
use Drupal\sas_user\EffectorNationalIdTrait;
use Drupal\sas_user\Service\SasEffectorHelperInterface;
use Drupal\sas_user\Service\SasStructureManagerHelper;
use Drupal\user\Entity\User;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides SAS effectors settings.
 *
 * @RestResource(
 *   id = "sas_user_settings_resource",
 *   label = @Translation("SAS User - Effector settings"),
 *   serialization_class = "\Drupal\sas_entity_snp_user\Entity\SasSnpUserData",
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/user/{idNat}/settings",
 *     "create" = "/sas/api/drupal/user/settings"
 *   }
 * )
 */
#[\AllowDynamicProperties]
class SasUserSettingsResource extends SasUserDataResourceBase {

  use EffectorNationalIdTrait;

  /**
   * SAS effector helper.
   *
   * @var \Drupal\sas_user\Service\SasEffectorHelperInterface
   */
  protected SasEffectorHelperInterface $sasEffectorHelper;

  /**
   * Sas snp user data helper.
   *
   * @var \Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper
   */
  protected SasSnpUserDataHelper $sasSnpUserDataHelper;

  /**
   * @var \Drupal\sas_api_client\Plugin\ClientEndpointPluginManager
   */
  protected ClientEndpointPluginManager $sasApiClientService;

  /**
   * @var \Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsHelper
   */
  protected SasPractitionerSettingsHelper $sasPractitionerSettingsHelper;

  /**
   * @var \Drupal\Core\Session\AccountProxy
   */
  private AccountProxy $currentUser;

  /**
   * @var \Drupal\sas_user\Service\SasStructureManagerHelper
   */
  protected SasStructureManagerHelper $sasStructureManager;

  /**
   * Constructs a Drupal\rest\Plugin\ResourceBase object.
   *
   * @param array $configuration
   *   A configuration array containing information about the plugin instance.
   * @param string $plugin_id
   *   The plugin_id for the plugin instance.
   * @param mixed $plugin_definition
   *   The plugin implementation definition.
   * @param array $serializer_formats
   *   The available serialization formats.
   * @param \Psr\Log\LoggerInterface $logger
   *   A logger instance.
   *
   * @SuppressWarnings(PHPMD.ExcessiveParameterList)
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    SasEffectorHelperInterface $sasEffectorHelper,
    SasSnpUserDataHelper $sasSnpUserDataHelper,
    ClientEndpointPluginManager $sasApiClientService,
    SasPractitionerSettingsHelper $sasPractitionerSettingsHelper,
    AccountProxy $current_user,
    SasKeycloakUser $sas_keycloak_user,
    SasStructureManagerHelper $sas_structure_manager_helper,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );

    $this->sasEffectorHelper = $sasEffectorHelper;
    $this->sasSnpUserDataHelper = $sasSnpUserDataHelper;
    $this->sasApiClientService = $sasApiClientService;
    $this->sasPractitionerSettingsHelper = $sasPractitionerSettingsHelper;
    $this->currentUser = $current_user;
    $this->sasKeycloakUser = $sas_keycloak_user;
    $this->sasStructureManagerHelper = $sas_structure_manager_helper;
  }

  public static function create(
    ContainerInterface $container,
    array $configuration,
    $plugin_id,
    $plugin_definition,
  ) {
    return new static(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $container->getParameter('serializer.formats'),
      $container->get('logger.factory')->get('rest'),
      $container->get('sas_user.effector_helper'),
      $container->get('sas_snp_user_data.helper'),
      $container->get('sas_api_client.service'),
      $container->get('sas_practitioner_settings.helper'),
      $container->get('current_user'),
      $container->get('sas_keycloak.user'),
      $container->get('sas_user.structure_manager_helper')
    );
  }

  /**
   * Responds to entity GET requests.
   *
   * @param int $idNat
   *   Effector RPPS or ADELI.
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns user data.
   */
  public function get(int $idNat): Response {
    $idParts = $this->sasEffectorHelper->getEffectorIdParts($idNat);

    $entity = $this->sasSnpUserDataHelper->getSettingsBy(
      ['user_id' => $idParts['id']],
      TRUE,
      FALSE
    );

    if (!empty($entity)) {
      return new ModifiedResourceResponse($entity);
    }

    return new JsonResponse(
      [
        'code' => Response::HTTP_NOT_FOUND,
        'message' => "Resource not found.",
      ],
      Response::HTTP_NOT_FOUND
    );
  }

  /**
   * Responds to entity POST requests.
   *
   * @param \Drupal\sas_entity_snp_user\Entity\SasSnpUserData $entity
   *   SAS effector settings entity.
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns SAS effector settings data.
   */
  public function post(SasSnpUserData $entity): Response {
    return $this->persistEntity(
      $entity,
      $this->getUserEmail($entity),
      $entity->get('participation_sas_via')?->value === SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN
        ? $this->getSosStructureManagerEmails($entity)
        : []
    );
  }

  /**
   * Responds to entity PATCH requests.
   *
   * @param int $idNat
   *   Effector RPPS or ADELI.
   * @param array $data
   *   SAS effector settings data.
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns SAS effector settings data.
   */
  public function patch(int $idNat, array $data): Response {
    $idParts = $this->sasEffectorHelper->getEffectorIdParts($idNat);

    $entity = $this->sasSnpUserDataHelper->getSettingsBy(
      ['user_id' => $idParts['id']],
      TRUE,
      FALSE
    );
    $oldEntity = clone $entity;

    if (!empty($entity)) {
      foreach ($data as $key => $value) {
        $entity->set($key, $value);
      }

      $structureManagerEmails = [];
      if ((int) $oldEntity->get('participation_sas_via')?->value === SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN) {
        $structureManagerEmails['old'] = $this->getSosStructureManagerEmails($oldEntity);
      }
      if ((int) $entity->get('participation_sas_via')?->value === SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN) {
        $structureManagerEmails['new'] = $this->getSosStructureManagerEmails($entity);
      }

      return $this->persistEntity(
        $entity,
        $this->getUserEmail($entity),
        $structureManagerEmails
      );
    }

    return new JsonResponse(
      [
        'code' => Response::HTTP_NOT_FOUND,
        'message' => "Resource not found.",
      ],
      Response::HTTP_NOT_FOUND
    );
  }

  /**
   * Process POST or PATCH request.
   *
   * @param \Drupal\sas_entity_snp_user\Entity\SasSnpUserData $entity
   *   Created or updated entity.
   * @param string|null $userEmail
   * @param array $structureManagerEmails
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns HTTP response.
   */
  private function persistEntity(
    SasSnpUserData $entity,
    string $userEmail = NULL,
    array $structureManagerEmails = ['old' => NULL, 'new' => NULL],
  ): Response {
    $violations = $entity->validate();

    if ($violations->count() > 0) {
      $errors = [];

      foreach ($violations as $violation) {
        $errors['errors'][] = [
          'property' => $violation->getPropertyPath(),
          'message' => $violation->getMessage(),
        ];
      }

      return new JsonResponse($errors, Response::HTTP_BAD_REQUEST);
    }

    $entity->set('settings_updated', time());

    try {
      $this->sasPractitionerSettingsHelper->saveToSasApi($entity, $userEmail, $structureManagerEmails);
      $entity->save();
      return new ModifiedResourceResponse($entity, Response::HTTP_OK);
    }
    catch (PluginException | EntityStorageException $e) {
      return new JsonResponse(
        $e->getMessage(),
        $e instanceof EntityStorageException ? Response::HTTP_FAILED_DEPENDENCY : $e->getCode()
      );
    }
  }

  private function getUserEmail(SasSnpUserData $entity): ?string {
    $userEmail = $this->currentUser->getEmail();
    if (empty($userEmail)) {
      $idNat = $entity->get('user_id')->value;
      $prefixed_nat_id = $this->getNationalIdWithPrefix($idNat);
      $userEmail = $this->sasKeycloakUser->getUserEmailFromKeycloak($prefixed_nat_id);
    }

    return $userEmail;
  }

  private function getSosStructureManagerEmails(SasSnpUserData $entity): array {
    $structureManagerEmails = [];

    $siret = $entity->get('siret')->value;
    if (empty($siret)) {
      return [];
    }
    $users = $this->sasStructureManagerHelper->findStructureManagersByStructureId($siret, StructureConstant::STRUCTURE_TYPE_SOS_MEDECIN);
    if (empty($users)) {
      return [];
    }

    foreach ($users as $user) {
      if (!$user instanceof User) {
        continue;
      }
      $structureManagerEmails[] = $user->getEmail();
    }

    return $structureManagerEmails;
  }

}
