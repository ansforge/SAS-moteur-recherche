<?php

namespace Drupal\sas_cities\Plugin\SimpleCron;

use Drupal\sas_cities\CitiesCheckInterface;
use Drupal\sas_core\SasCoreServiceInterface;
use Drupal\simple_cron\Plugin\SimpleCronPluginBase;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Single cron.
 *
 * @SimpleCron(
 *   id = "sas_cities_datanova",
 *   label = @Translation("SAS - Cities Datanova download", context = "Simple cron")
 * )
 */
class SasCitiesDatanova extends SimpleCronPluginBase {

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

    if ($this->sasCoreService->isSasContext()) {
      $this->citiesCheck->updateDatanova();
    }
  }

}
