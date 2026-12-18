<?php

namespace Drupal\sas_api_client\Plugin\ClientEndpoint\SasApi;

use Drupal\sas_api_client\Plugin\AbstractSasClientPluginBase;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * @ClientEndpointPlugin(
 *   id ="update_practitioner_settings",
 *   label = @Translation("SAS-API Update practitioner settings endpoint"),
 *   category = "sas_api",
 *   endpoint = "/{version}/practitioner-settings/{id}",
 *   method = "PUT",
 *   api_user = "write",
 *   body = {
 *     "practitioner": {
 *       "proId": null
 *     },
 *     "participationSas": null,
 *     "participationSasVia": null,
 *     "editorSoftware": null,
 *     "editorDisabled": null,
 *     "hoursAvailable": null,
 *     "structureFiness": null,
 *     "structureSiret": null,
 *     "cptsLocations": {},
 *   },
 *   get_exception = TRUE
 * )
 */
class UpdatePractitionerSettings extends AbstractSasClientPluginBase {

  /**
   * Drupal current request.
   *
   * @var \Symfony\Component\HttpFoundation\Request|null
   */
  protected ?Request $currentRequest;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition) {
    $instance = parent::create($container, $configuration, $plugin_id, $plugin_definition);
    $instance->currentRequest = $container->get('request_stack')->getCurrentRequest();

    return $instance;
  }

  public function addHeaders(array &$requestOptions) {
    parent::addHeaders($requestOptions);

    if (!empty($this->requestParams['headers'])) {
      $requestOptions['headers'] += $this->requestParams['headers'];
    }
  }

}
