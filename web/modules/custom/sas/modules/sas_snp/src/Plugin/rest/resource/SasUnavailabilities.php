<?php

declare(strict_types = 1);

namespace Drupal\sas_snp\Plugin\rest\resource;

use Drupal\rest\Plugin\ResourceBase;
use Drupal\sas_snp\Service\SasSolrUnavailabilitiesManager;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a SAS search unavailabilities Resource.
 *
 * @RestResource(
 *   id = "sas_unavailabilities",
 *   label = @Translation("SAS Calendar - Unavalabilities"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/calendar/unavailabilities"
 *   }
 * )
 */
class SasUnavailabilities extends ResourceBase {

  /**
   * Sas Unavailabilities manager.
   *
   * @var \Drupal\sas_snp\Service\SasSolrUnavailabilitiesManager
   */
  protected SasSolrUnavailabilitiesManager $sasUnavailabilitiesManager;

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
    SasSolrUnavailabilitiesManager $sas_unavailabilities_manager,
    RequestStack $request_stack,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->sasUnavailabilitiesManager = $sas_unavailabilities_manager;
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
      $container->get('sas_snp.unavailability_manager'),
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

    // Validate territory_ids is an array.
    if (!is_array($territoryIds)) {
      return new JsonResponse([
        'error_code' => Response::HTTP_BAD_REQUEST,
        'error_message' => 'The territory_ids parameter must be an array.',
      ], Response::HTTP_BAD_REQUEST);
    }

    $data = $this->sasUnavailabilitiesManager->makeUnavailabilitiesQuery($territoryIds);

    return $response->setData($data);
  }

}
