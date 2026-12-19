<?php

declare(strict_types=1);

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
 * Provider SAS user update mail for Nuxt.
 *
 * @RestResource (
 *   id = "sas_user_nuxt_drupal_update_email",
 *   label = @Translation("SAS User - Update Email Nuxt"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/nuxt/drupal_user/email"
 *   }
 * )
 */
class SasUserNuxtUpdateEmail extends SasResourceKeycloakAuthBase {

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
   * @param \Drupal\Core\Entity\EntityTypeManagerInterface $entityTypeManager
   * @param \Drupal\sas_keycloak\Service\SasKeycloakAuthenticate $sasKeycloakAuthenticate
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    EntityTypeManagerInterface $entityTypeManager,
    SasKeycloakAuthenticate $sasKeycloakAuthenticate,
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
      $container->get('entity_type.manager'),
      $container->get('sas_keycloak_authenticate')
    );
  }

  /**
   * Update email users.
   *
   * @param \Symfony\Component\HttpFoundation\Request $request
   *   The current request.
   *
   * @return \Symfony\Component\HttpFoundation\JsonResponse
   *   Return JsonResponse.
   */
  public function put(Request $request): JsonResponse {
    if (!$this->checkKeycloakAuthentication($request)) {
      return new JsonResponse(
        ['message' => 'User not authenticated.'],
        Response::HTTP_BAD_REQUEST
      );
    }

    $content = json_decode($request->getContent(), TRUE);
    $user_info = $this->keycloakAuth->getUserInfoFromToken($request);

    if (empty($content['old']) || empty($content['new']) || ($content['old'] != $user_info['email'])) {
      return new JsonResponse(
        ['message' => 'The Email is not valid'],
        Response::HTTP_BAD_REQUEST
      );
    }

    $user = $this->getDrupalUserByKeycloakEmail($request);
    $user->setEmail($content['new']);
    $user->save();

    return new JsonResponse(['new Email' => $content['new']], Response::HTTP_OK);
  }

}
