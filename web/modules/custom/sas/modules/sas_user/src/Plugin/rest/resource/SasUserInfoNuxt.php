<?php

declare(strict_types = 1);

namespace Drupal\sas_user\Plugin\rest\resource;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_core\Plugin\SasResourceKeycloakAuthBase;
use Drupal\sas_keycloak\Service\SasKeycloakAuthenticate;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provider SAS user Info for Nuxt.
 *
 * @RestResource (
 *   id = "sas_user_nuxt_drupal_user",
 *   label = @Translation("SAS User - User Info Nuxt"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/nuxt/drupal_user"
 *   }
 * )
 */
class SasUserInfoNuxt extends SasResourceKeycloakAuthBase {

  /**
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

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
   * */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    SasKeycloakAuthenticate $sasKeycloakAuthenticate,
    EntityTypeManagerInterface $entityTypeManager,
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
      $container->get('sas_keycloak_authenticate'),
      $container->get('entity_type.manager')
    );
  }

  public function get(Request $request): JsonResponse {

    $result = $this->getDrupalUserByKeycloakEmail($request);

    if ($result instanceof JsonResponse) {
      return $result;
    }

    return new JsonResponse(['uid' => $result->id()], Response::HTTP_OK);
  }

}
