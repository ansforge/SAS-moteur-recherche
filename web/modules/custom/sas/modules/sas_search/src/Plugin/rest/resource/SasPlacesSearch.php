<?php

namespace Drupal\sas_search\Plugin\rest\resource;

use Drupal\Core\Cache\CacheableJsonResponse;
use Drupal\Core\Cache\CacheableMetadata;
use Drupal\rest\Plugin\ResourceBase;
use Drupal\sas_search\Service\SasPlacesSearchManager;
use Drupal\sas_snp\Enum\SnpConstant;
use Drupal\sas_structure\Enum\StructureConstant;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a SAS search places Resource.
 *
 * @RestResource(
 *   id = "sas_search_places",
 *   label = @Translation("SAS search - Places"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/search/places"
 *   }
 * )
 */
class SasPlacesSearch extends ResourceBase {

  /**
   * Sas Search manager.
   *
   * @var \Drupal\sas_search\Service\SasPlacesSearchManager
   */
  protected SasPlacesSearchManager $sasPlacesSearchManager;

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
    SasPlacesSearchManager $sas_places_search_manager,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->sasPlacesSearchManager = $sas_places_search_manager;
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
      $container->get('sas_search.places.manager')
    );
  }

  /**
   * Responds to entity GET requests.
   *
   * @param \Symfony\Component\HttpFoundation\Request $request
   *
   * @return \Symfony\Component\HttpFoundation\JsonResponse
   */
  public function get(Request $request): JsonResponse {
    $id_type = $request->get('id_type');
    $establishment_type = $request->get('establishment_type');

    if (($id_type == SnpConstant::RPPS || $id_type == SnpConstant::ADELI)
      && $establishment_type == StructureConstant::STRUCTURE_TYPE_SOS_MEDECIN) {
      return new JsonResponse(
        [
          'code' => Response::HTTP_BAD_REQUEST,
          'message' => 'the id_type or establishment_type is not valid',
        ],
        Response::HTTP_BAD_REQUEST
      );
    }

    $response = new CacheableJsonResponse();
    $cacheableMetadata = new CacheableMetadata();
    $cacheableMetadata->addCacheContexts(
      cache_contexts: ['url.query_args:id_type', 'url.query_args:id', 'url.query_args:establishment_type']
    );
    $cacheableMetadata->setCacheMaxAge(max_age: 1300);
    $response->setData($this->sasPlacesSearchManager->makePlacesQuery());
    $response->addCacheableDependency($cacheableMetadata);
    return $response;
  }

}
