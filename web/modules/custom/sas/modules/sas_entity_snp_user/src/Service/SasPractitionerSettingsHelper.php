<?php

declare(strict_types=1);

namespace Drupal\sas_entity_snp_user\Service;

use Drupal\sas_api_client\Plugin\ClientEndpointPluginManager;
use Drupal\sas_entity_snp_user\Entity\SasSnpUserData;

/**
 * Class SasPractitionerSettingsHelper.
 *
 * Provide helpers to save in sas api the practitioner settings.
 */
class SasPractitionerSettingsHelper {

  /**
   * The SAS API client service.
   *
   * @var \Drupal\sas_api_client\Plugin\ClientEndpointPluginManager
   */
  protected ClientEndpointPluginManager $sasApiClientService;

  public function __construct(
    ClientEndpointPluginManager $sasApiClientService,
  ) {
    $this->sasApiClientService = $sasApiClientService;
  }

  public function saveToSasApi(SasSnpUserData $entity, ?string $userEmail = NULL, array $structureManagerEmails = []): void {

    $practitionerSettings = $this->sasApiClientService->sas_api('get_all_practitioner_settings',
      [
        'query' => [
          'nationalId' => $entity->user_id->value,
        ],
      ]);
    $body = [
      'practitioner' => [
        'proId' => $entity->user_id->value,
      ],
      'participationSas' => $entity->participation_sas->value,
      'participationSasVia' => $entity->participation_sas_via->value,
      'editorDisabled' => $entity->editor_disabled->value,
      'editorSoftware' => $entity->has_software->value,
      'hoursAvailable' => $entity->hours_available->value,
      'structureFiness' => $entity->structure_finess->value,
      'structureSiret' => $entity->siret->value,
      'cptsLocations' => unserialize($entity->cpts_locations->value, ['allowed_classes' => FALSE]),
    ];

    $headers = [];
    if (!empty($userEmail)) {
      $headers['User-Email'] = $userEmail;
    }
    if (!empty($structureManagerEmails['new'])) {
      $headers['Structure-Manager-Emails'] = implode(',', $structureManagerEmails['new']);
    }
    if (!empty($structureManagerEmails['old'])) {
      $headers['Old-Structure-Manager-Emails'] = implode(',', $structureManagerEmails['old']);
    }

    if (!empty($practitionerSettings)) {
      $practitionerSettings = reset($practitionerSettings);
      $body['id'] = $practitionerSettings['id'];
      $body['practitioner']['id'] = $practitionerSettings['practitioner']['id'];
      $this->sasApiClientService->sas_api('update_practitioner_settings', [
        'tokens' => [
          'id' => $practitionerSettings['id'],
        ],
        'body' => $body,
        'headers' => $headers,
      ]);
    }
    else {
      $this->sasApiClientService->sas_api('create_practitioner_settings', [
        'body' => $body,
        'headers' => $headers,
      ]);
    }
  }

}
