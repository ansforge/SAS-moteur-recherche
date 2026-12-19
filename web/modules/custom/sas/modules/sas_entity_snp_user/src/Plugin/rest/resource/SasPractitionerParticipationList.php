<?php

declare(strict_types = 1);

namespace Drupal\sas_entity_snp_user\Plugin\rest\resource;

use Drupal\rest\Plugin\ResourceBase;
use Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsSearchManager;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a SAS practitioner_participation list Resource.
 *
 * @RestResource(
 *   id = "sas_practitioner_participation_list",
 *   label = @Translation("SAS - Practitioner settings participation list"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/practitioner/participation/list"
 *   }
 * )
 */
class SasPractitionerParticipationList extends ResourceBase {

  /**
   * Sas PractitionerSettings manager.
   *
   * @var \Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsSearchManager
   */
  protected SasPractitionerSettingsSearchManager $sasPractitionerSettingsSearchManager;

  /**
   * The request stack.
   *
   * @var \Symfony\Component\HttpFoundation\RequestStack
   */
  protected RequestStack $requestStack;

  /**
   * @param array $configuration
   * @param $plugin_id
   * @param $plugin_definition
   * @param array $serializer_formats
   * @param \Psr\Log\LoggerInterface $logger
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    SasPractitionerSettingsSearchManager $sas_practitioner_settings_Search_manager,
    RequestStack $request_stack,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->sasPractitionerSettingsSearchManager = $sas_practitioner_settings_Search_manager;
    $this->requestStack = $request_stack;
  }

  /**
   * {@inheritdoc}
   */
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
      $container->get('sas_snp_user_data.sas_practitioner_settings_manager'),
      $container->get('request_stack')
    );
  }

  /**
   * Responds to entity GET requests.
   *
   * @return \Symfony\Component\HttpFoundation\JsonResponse
   */
  public function get(): JsonResponse {
    $response = new JsonResponse();
    $request = $this->requestStack->getCurrentRequest();
    $territoryIds = $request->get('territory_ids', []);

    if (!is_array($territoryIds)) {
      return new JsonResponse([
        'error_code' => Response::HTTP_BAD_REQUEST,
        'error_message' => 'The territory_ids parameter must be an array.',
      ], Response::HTTP_BAD_REQUEST);
    }

    $data = $this->sasPractitionerSettingsSearchManager->makePractitionerSettingsQuery($territoryIds);

    return $response->setData($data);
  }

}
