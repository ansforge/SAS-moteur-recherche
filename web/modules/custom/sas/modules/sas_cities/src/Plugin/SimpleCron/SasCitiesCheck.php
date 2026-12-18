<?php

namespace Drupal\sas_cities\Plugin\SimpleCron;

use Drupal\Component\Plugin\Exception\PluginException;
use Drupal\Core\Messenger\MessengerTrait;
use Drupal\Core\Url;
use Drupal\sas_cities\Batch\SasCitiesCheckBatch;
use Drupal\sas_cities\CitiesCheckInterface;
use Drupal\sas_core\SasCoreServiceInterface;
use Drupal\simple_cron\Plugin\SimpleCronPluginBase;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Single cron.
 *
 * @SimpleCron(
 *   id = "sas_cities_check",
 *   label = @Translation("SAS - Cities Datanova check", context = "Simple cron")
 * )
 */
class SasCitiesCheck extends SimpleCronPluginBase {

  use MessengerTrait;

  /**
   * SAS core service.
   *
   * @var \Drupal\sas_core\SasCoreServiceInterface
   */
  protected SasCoreServiceInterface $sasCoreService;

  /**
   * Cities Verification service.
   *
   * @var \Drupal\sas_cities\CitiesCheckInterface
   */
  protected CitiesCheckInterface $citiesCheck;

  /**
   * Batch context array.
   *
   * @var array
   */
  protected $batchContext = [];

  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition) {
    $instance = parent::create($container, $configuration, $plugin_id, $plugin_definition);
    $instance->sasCoreService = $container->get('sas_core.service');
    $instance->citiesCheck = $container->get('sas_cities.check');

    return $instance;
  }

  /**
   * {@inheritdoc}
   */
  public function process(): void {
    if (!$this->sasCoreService->isSasContext()) {
      throw new PluginException('Cette commande doit être lancé dans le context SAS.');
    }

    $batch = SasCitiesCheckBatch::getBatch()->toArray();
    batch_set($batch);
    $batch =& batch_get();
    if (PHP_SAPI === 'cli') {

      $batch['progressive'] = FALSE;

      // Execution du batch.
      drush_backend_batch_process();
    }
    else {
      $redirectResponse = batch_process(Url::fromRoute('entity.simple_cron_job.collection'));
      $redirectResponse->send();
    }
  }

}
