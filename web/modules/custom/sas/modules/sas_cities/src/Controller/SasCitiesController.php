<?php

namespace Drupal\sas_cities\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\sas_cities\CitiesCheckInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Class SasCities controller.
 */
class SasCitiesController extends ControllerBase {

  /**
   * SasCities Check service.
   *
   * @var \Drupal\sas_cities\CitiesCheckInterface
   */
  protected CitiesCheckInterface $citiesCheck;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container) {
    $instance = parent::create($container);
    $instance->citiesCheck = $container->get('sas_cities.check');

    return $instance;
  }

  public function updateDatanova() {
    $this->citiesCheck->updateDatanova();
    return $this->redirect('sas_cities.export_cities_malformed');
  }

}
