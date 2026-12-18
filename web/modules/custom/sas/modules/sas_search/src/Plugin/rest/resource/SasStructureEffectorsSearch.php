<?php

declare(strict_types = 1);

namespace Drupal\sas_search\Plugin\rest\resource;

use Drupal\rest\Plugin\ResourceBase;
use Drupal\sas_search\Service\SasStructureEffectorsSearchManager;
use Drupal\sas_structure\Enum\StructureConstant;
use Drupal\sas_structure\Service\FinessStructureHelper;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a SAS search cpts Resource.
 *
 * @RestResource(
 *   id = "sas_search_structure_effectors",
 *   label = @Translation("SAS search - Structure Effectors"),
 *   description = @Translation("Get effectors for a structure identify by its FINESS"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/search/{structure_type}/effectors"
 *   }
 * )
 */
class SasStructureEffectorsSearch extends ResourceBase {

  /**
   * @var \Symfony\Component\HttpFoundation\Request|null
   */
  protected ?Request $request;

  /**
   * @var \Drupal\sas_structure\Service\FinessStructureHelper
   */
  protected FinessStructureHelper $finessStructureHelper;

  /**
   * Sas Search manager.
   *
   * @var \Drupal\sas_search\Service\SasStructureEffectorsSearchManager
   */
  protected SasStructureEffectorsSearchManager $sasStructureEffectorsSearchManager;

  /**
   * @param array $configuration
   * @param $plugin_id
   * @param $plugin_definition
   * @param array $serializer_formats
   * @param \Psr\Log\LoggerInterface $logger
   * @param \Symfony\Component\HttpFoundation\RequestStack $request_stack
   * @param \Drupal\sas_structure\Service\FinessStructureHelper $finess_structure_helper
   * @param \Drupal\sas_search\Service\SasStructureEffectorsSearchManager $sas_structure_effectors_search_manager
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    RequestStack $request_stack,
    FinessStructureHelper $finess_structure_helper,
    SasStructureEffectorsSearchManager $sas_structure_effectors_search_manager,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->request = $request_stack->getCurrentRequest();
    $this->finessStructureHelper = $finess_structure_helper;
    $this->sasStructureEffectorsSearchManager = $sas_structure_effectors_search_manager;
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
      $container->get('request_stack'),
      $container->get('sas_structure.finess_structure_helper'),
      $container->get('sas_search.structure.effectors.manager')
    );
  }

  /**
   * Responds GET requests.
   *
   * Get CPTS effector's list.
   *
   * @param string $structure_type
   *
   * @return \Symfony\Component\HttpFoundation\JsonResponse
   */
  public function get(string $structure_type): JsonResponse {
    if (!in_array($structure_type, StructureConstant::getStructureTypes())) {
      return new JsonResponse(
        'Structure type passed in url is not allowed.',
        Response::HTTP_BAD_REQUEST
      );
    }
    if (
      $this->request->query->has('finess')
      && !$this->finessStructureHelper->isValidStructureType(
        $this->request->query->get('finess'),
        $structure_type
      )
    ) {
      return new JsonResponse(
        'Finess ID does not match structure type.',
        Response::HTTP_BAD_REQUEST
      );
    }

    return new JsonResponse(
      $this->sasStructureEffectorsSearchManager->makeEffectorsQuery($structure_type)
    );
  }

}
