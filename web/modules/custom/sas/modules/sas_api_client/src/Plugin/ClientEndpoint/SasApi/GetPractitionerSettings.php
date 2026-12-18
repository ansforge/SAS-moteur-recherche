<?php

namespace Drupal\sas_api_client\Plugin\ClientEndpoint\SasApi;

use Drupal\sas_api_client\Plugin\AbstractSasClientPluginBase;

/**
 * @ClientEndpointPlugin(
 *   id ="get_practitioner_settings",
 *   label = @Translation("SAS-API Get practitioner settings endpoint"),
 *   category = "sas_api",
 *   endpoint = "/{version}/practitioner-settings/{id}",
 *   method = "GET",
 *   get_exception = TRUE
 * )
 */
class GetPractitionerSettings extends AbstractSasClientPluginBase {

}
