<?php

namespace Drupal\sas_api_client\Plugin\SimpleCron\Aggregator;

use Drupal\sas_api_client\Service\SasOperationCronIsInterfaced;
use Drupal\sas_core\SasCoreService;
use Drupal\simple_cron\Plugin\SimpleCronPluginBase;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

/**
 * Returns latest interfaced PS in last 5 minutes in aggregator to flag them.
 *
 * @SimpleCron(
 *   id = "sas_interfaced_cron",
 *   label = @Translation("SAS - Is Interfaced", context = "Simple cron")
 * )
 */
class InterfacedCron extends SimpleCronPluginBase {

  /**
   * The SAS operation batch isInterfaced service.
   *
   * @var \Drupal\sas_core\SasCoreService
   */
  protected SasCoreService $sasCoreService;

  /**
   * The SAS core service.
   *
   * @var \Drupal\sas_api_client\Service\SasOperationCronIsInterfaced
   */
  protected SasOperationCronIsInterfaced $sasOperationCronIsInterfaced;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition) {
    $instance = parent::create($container, $configuration, $plugin_id, $plugin_definition);
    $instance->sasCoreService = $container->get('sas_core.service');
    $instance->sasOperationCronIsInterfaced = $container->get('sas_api_client.operation_batch.service');

    return $instance;
  }

  /**
   * {@inheritdoc}
   *
   * @SuppressWarnings(PHPMD.MissingImport)
   */
  public function process(array $params = []): void {
    if (!$this->sasCoreService->isSasContext()) {
      throw new AccessDeniedHttpException('Cette commande doit être lancé dans le context SAS.');
    }

    $start_date = $params['start_date'] ?? NULL;
    $end_date = $params['end_date'] ?? NULL;

    if (empty($start_date) || empty($end_date)) {
      try {
        $end_date = new \DateTimeImmutable();
        $start_date = $end_date->modify('-5 minutes')
          ->format(\DateTimeInterface::ATOM);
        $end_date = $end_date->format(\DateTimeInterface::ATOM);
      }
      catch (\Exception $e) {
        return;
      }
    }

    $this->sasOperationCronIsInterfaced->operationBatch($start_date, $end_date);
  }

}
