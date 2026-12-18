<?php

declare(strict_types=1);

namespace Drupal\sas_api_client\Service;

use Drupal\Component\Plugin\Exception\PluginException;
use Drupal\Core\Url;
use Drupal\sas_api_client\Plugin\ClientEndpointPluginManager;
use Drupal\sas_snp\Service\InterfacedHelper;

/**
 * Interface SasOperationCronIsInterfaced.
 *
 * Service sas operation batch isInterfaced.
 *
 * @package Drupal\sas_api_client\Service
 */
class SasOperationCronIsInterfaced {

  /**
   * The SAS API client manager.
   *
   * @var \Drupal\sas_api_client\Plugin\ClientEndpointPluginManager
   */
  protected ClientEndpointPluginManager $sasApiClient;

  /**
   * The SAS Interfaced Service.
   *
   * @var \Drupal\sas_snp\Service\InterfacedHelper
   */
  private InterfacedHelper $interfacedHelper;

  /**
   * BATCH COUNT.
   */
  const BATCH_ITEM_COUNT = '100';

  /**
   * {@inheritdoc}
   */
  public function __construct(
    ClientEndpointPluginManager $sasApiClient,
    InterfacedHelper $interfacedHelper,
  ) {
    $this->sasApiClient = $sasApiClient;
    $this->interfacedHelper = $interfacedHelper;
  }

  /**
   * {@inheritdoc}
   */
  public function operationBatch($start_date, $end_date) {

    try {
      $response = $this->sasApiClient->aggregator('interfaced', [
        'query' => [
          'start' => $start_date,
          'end' => $end_date,
        ],
      ]);
    }
    catch (PluginException $e) {
      return;
    }

    $batch = [];
    $adeli_ids = $response['adeli'] ?? [];
    $rpps_ids = $response['rpps'] ?? [];
    $nat_ids = array_merge($adeli_ids, $rpps_ids);

    if (empty($nat_ids)) {
      return;
    }

    // Get the list of RPPS from the is_interfaced table.
    $existing_rpps_list = $this->interfacedHelper->getAllRpps();

    // Generate a list of new RPPS IDs that are not already present in the existing list.
    $new_rpps_list = array_diff($nat_ids, $existing_rpps_list);

    // Save the new RPPS IDs using the batch process.
    if (!empty($new_rpps_list)) {

      $max_items = self::BATCH_ITEM_COUNT;
      $operations = array_chunk($new_rpps_list, (int) $max_items);
      $batch = [
        'title' => 'Mise à jour des professionnels de santé interfacés',
        'operations' => [],
        'finished' => 'Drupal\sas_api_client\Batch\UpdateInterfacedBatch::finished',
      ];

      foreach ($operations as $operation) {
        $batch['operations'][] = [
          'Drupal\sas_api_client\Batch\UpdateInterfacedBatch::updateInterfaced',
          [$operation],
        ];
      }
    }

    batch_set($batch);
    if (PHP_SAPI !== 'cli') {
      $redirectResponse = batch_process(Url::fromRoute('entity.simple_cron_job.collection'));
      return $redirectResponse->send();
    }
    else {
      return drush_backend_batch_process();
    }
  }

}
