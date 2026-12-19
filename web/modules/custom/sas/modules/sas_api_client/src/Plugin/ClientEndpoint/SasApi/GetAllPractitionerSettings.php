<?php

namespace Drupal\sas_api_client\Plugin\ClientEndpoint\SasApi;

use Drupal\sas_api_client\Plugin\AbstractSasClientPluginBase;

/**
 * @ClientEndpointPlugin(
 *   id ="get_all_practitioner_settings",
 *   label = @Translation("SAS-API Get all practitioner settings endpoint"),
 *   category = "sas_api",
 *   endpoint = "/{version}/practitioner-settings",
 *   method = "GET",
 *   get_exception = TRUE
 * )
 */
class GetAllPractitionerSettings extends AbstractSasClientPluginBase {

}
