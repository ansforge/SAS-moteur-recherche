<?php

declare(strict_types = 1);

namespace Drupal\sas_snp\Plugin\rest\resource;

use Drupal\Core\Logger\LoggerChannelTrait;
use Drupal\rest\ModifiedResourceResponse;
use Drupal\sas_core\Plugin\SasResourceBase;
use Drupal\sas_search_index\Service\SasSearchIndexHelperInterface;
use Drupal\sas_snp\Service\PdmInterfacedHelper;
use Drupal\sas_user\Service\SasEffectorHelperInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides Sas PDM interfaced.
 *
 * @RestResource(
 *   id = "sas_pdm_interfaced",
 *   label = @Translation("SAS Snp - Sas Pdm interfaced"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/market-place/interfaced"
 *   }
 * )
 */
class SasPdmInterfaced extends SasResourceBase {

  use LoggerChannelTrait;

  /**
   * The PDM interfaced helper service.
   *
   * @var \Drupal\sas_snp\Service\PdmInterfacedHelper
   */
  protected $pdmInterfacedHelper;

  /**
   * Sas user helper.
   *
   * @var \Drupal\sas_user\Service\SasEffectorHelperInterface
   */
  protected SasEffectorHelperInterface $sasEffectorHelper;

  /**
   * @var \Drupal\sas_search_index\Service\SasSearchIndexHelperInterface
   */
  protected SasSearchIndexHelperInterface $sasSearchIndexHelper;

  /**
   * Constructs a new SasPdmInterfaced object.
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
   * @param \Drupal\sas_snp\Service\PdmInterfacedHelper $pdmInterfacedHelper
   *   The PDM interfaced helper service.
   * @param \Drupal\sas_user\Service\SasEffectorHelperInterface $sasEffectorHelper
   *   The Sas Effector helper service.
   * @param \Drupal\sas_search_index\Service\SasSearchIndexHelperInterface $sasSearchIndexHelper
   *   Interface SasSearchIndexHelperInterface.
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    PdmInterfacedHelper $pdmInterfacedHelper,
    SasEffectorHelperInterface $sasEffectorHelper,
    SasSearchIndexHelperInterface $sasSearchIndexHelper,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->pdmInterfacedHelper = $pdmInterfacedHelper;
    $this->sasEffectorHelper = $sasEffectorHelper;
    $this->sasSearchIndexHelper = $sasSearchIndexHelper;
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
      $container->get('sas_snp.pdm_interfaced_helper'),
      $container->get('sas_user.effector_helper'),
      $container->get('sas_search_index.helper')
    );
  }

  /**
   * Responds to PUT requests.
   *
   * @param \Symfony\Component\HttpFoundation\Request $request
   *   The request object.
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns SAS effector settings data.
   */
  public function put(Request $request) {
    // Decode the JSON payload from the request body.
    $data = json_decode($request->getContent(), TRUE);

    // Validate data input.
    $validationResponse = $this->validateData($data);
    if ($validationResponse !== NULL) {
      return $validationResponse;
    }

    try {
      // Save or update the interfaced data.
      $this->pdmInterfacedHelper->save($data['id_nat'], $data['id_pdm']);
      // Get updated interfaced data after the save or update operation.
      $updated_data = $this->pdmInterfacedHelper->getByIdNat($data['id_nat']);

      // Trait indexation.
      $this->processIndexing($data);

      return new ModifiedResourceResponse($updated_data, Response::HTTP_CREATED);

    }
    catch (\Exception $e) {
      $this->getLogger('sas_snp.pdm-interfaced')->error($e->getMessage());
      return new JsonResponse(
        ['message' => 'Internal Server Error'],
        Response::HTTP_INTERNAL_SERVER_ERROR
      );
    }
  }

  private function processIndexing(array $data): void {
    // Get the RPPS/ADELI ID for indexing data.
    $user_id = $this->sasEffectorHelper->getEffectorIdParts((string) $data['id_nat']);
    $nid_rpps = isset($user_id['id']) && isset($user_id['prefix'])
      ? $this->sasEffectorHelper->getContentByRppsAdeli($user_id['id'], $user_id['prefix'])
      : NULL;

    if (!empty($nid_rpps)) {

      // Index nid found for the given nat_id.
      foreach ($nid_rpps as $nid) {
        $this->sasSearchIndexHelper->indexSpecificItem((int) $nid);
      }
    }
    else {

      $this->getLogger('sas_snp.pdm-interfaced')
        ->warning('No content found for the provided RPPS/ADELI ID for indexing.');
    }
  }

  private function validateData(array $data): ?JsonResponse {
    if (empty($data['id_pdm']) || !is_numeric($data['id_pdm']) || $data['id_pdm'] < 0) {
      return new JsonResponse(
        ['message' => 'The PDM editor ID is not valid'],
        Response::HTTP_BAD_REQUEST
      );
    }

    if (empty($data['id_nat']) || !$this->sasEffectorHelper->isValidIdNat($data['id_nat'])) {
      return new JsonResponse(
        ['message' => 'The national ID (RPPS/ADELI) is not valid'],
        Response::HTTP_BAD_REQUEST
      );
    }

    return NULL;
  }

}
