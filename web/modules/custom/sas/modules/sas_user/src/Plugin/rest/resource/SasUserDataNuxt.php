<?php

declare(strict_types=1);

namespace Drupal\sas_user\Plugin\rest\resource;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_core\Plugin\SasResourceKeycloakAuthBase;
use Drupal\sas_keycloak\Service\SasKeycloakAuthenticate;
use Drupal\sas_user\Enum\SasUserConstants;
use Drupal\sas_user\Service\SasStructureManagerHelper;
use Drupal\sas_user\Service\SasUserHelper;
use Drupal\sas_user\Service\SasUserHelperInterface;
use Drupal\user\UserInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provider SAS user Info for Nuxt.
 *
 * @RestResource (
 *   id = "sas_user_nuxt_drupal_user_data",
 *   label = @Translation("SAS User - User Data Nuxt"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/nuxt/user"
 *   }
 * )
 */
class SasUserDataNuxt extends SasResourceKeycloakAuthBase {

  /**
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

  /**
   * DashboardUser service.
   *
   * @var \Drupal\sas_user\Service\SasUserHelperInterface
   */
  protected SasUserHelperInterface $userHelper;

  /**
   * @var \Drupal\sas_user\Service\SasStructureManagerHelper
   */
  protected SasStructureManagerHelper $structureManagerHelper;

  /**
   * Constructs a new SasUserInfoNuxt object.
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
   * @param \Drupal\Core\Entity\EntityTypeManagerInterface $entityTypeManager
   * @param \Drupal\sas_keycloak\Service\SasKeycloakAuthenticate $sasKeycloakAuthenticate
   * @param \Drupal\sas_user\Service\SasUserHelper $userHelper
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    EntityTypeManagerInterface $entityTypeManager,
    SasKeycloakAuthenticate $sasKeycloakAuthenticate,
    SasUserHelper $userHelper,
    SasStructureManagerHelper $structureManagerHelper,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger,
      $sasKeycloakAuthenticate,
      $entityTypeManager
    );
    $this->entityTypeManager = $entityTypeManager;
    $this->userHelper = $userHelper;
    $this->structureManagerHelper = $structureManagerHelper;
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
      $container->get('entity_type.manager'),
      $container->get('sas_keycloak_authenticate'),
      $container->get('sas_user.helper'),
      $container->get('sas_user.structure_manager_helper')
    );
  }

  public function get(Request $request): JsonResponse {

    $user_result = $this->getDrupalUserByKeycloakEmail($request);

    if (!$user_result instanceof UserInterface) {
      return $user_result;
    }

    $delegates = array_intersect([SasUserConstants::SAS_EFFECTOR_ROLE, SasUserConstants::SAS_STRUCT_MANAGER_ROLE], $user_result->getRoles())
      ? $this->userHelper->getDelegates($user_result)
      : [];

    return new JsonResponse(
      [
        'delegataires' => $delegates,
        'structureTypes' => $this->structureManagerHelper->getStructureManagerStructureTypes($user_result),
      ],
      Response::HTTP_OK
    );

  }

}
