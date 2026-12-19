<?php

declare(strict_types=1);

namespace Drupal\sas_user\Plugin\rest\resource;

use Drupal\Core\Entity\EntityStorageException;
use Drupal\Core\Session\AccountProxy;
use Drupal\rest\ModifiedResourceResponse;
use Drupal\sas_entity_snp_user\Entity\SasSnpUserData;
use Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsHelper;
use Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper;
use Drupal\sas_keycloak\Service\SasKeycloakUser;
use Drupal\sas_user\EffectorNationalIdTrait;
use Drupal\sas_user\Service\SasEffectorSettingsResetHelper;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a resource for reset settings Effector.
 *
 * @RestResource(
 *   id = "sas_user_sos_effector_reset_settings",
 *   label = @Translation("SAS User - Sos Effector reset settings"),
 *   uri_paths = {
 *     "canonical" = "/sas/api/drupal/effector/{id_nat}/settings/reset",
 *   }
 * )
 */
#[\AllowDynamicProperties]
class SasUserSosEffectorResetSettings extends SasUserDataResourceBase {

  use EffectorNationalIdTrait;

  private const MANAGED_PROPERTIES = [
    'editor_disabled' => FALSE,
    'participation_sas' => FALSE,
    'has_software' => FALSE,
    'participation_sas_via' => NULL,
    'structure_finess' => NULL,
    'hours_available' => FALSE,
    'siret' => NULL,
    'cpts_locations' => 'a:0:{}',
  ];

  /**
   * Sas user data helper.
   *
   * @var \Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper
   */
  protected SasSnpUserDataHelper $sasSnpUserDataHelper;

  /**
   * @var \Drupal\sas_user\Service\SasEffectorSettingsResetHelper
   */
  protected SasEffectorSettingsResetHelper $sasEffectorSettingsResetHelper;

  /**
   * @var \Drupal\Core\Session\AccountProxy
   */
  private AccountProxy $currentUser;

  /**
   * @var \Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsHelper
   */
  protected SasPractitionerSettingsHelper $sasPractitionersettingsHelper;

  /**
   * Constructs a new SasUserSosDoctorList object.
   *
   * @param array $configuration
   *   A configuration array containing information about the plugin instance.
   * @param string $plugin_id
   *   The plugin_id for the plugin instance.
   * @param mixed $plugin_definition
   *   The plugin implementation definition.
   * @param array $serializer_formats
   *   The available serialization formats.
   *
   * @SuppressWarnings(PHPMD.ExcessiveParameterList)
   */
  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    SasSnpUserDataHelper $sasSnpUserDataHelper,
    SasEffectorSettingsResetHelper $sasEffectorSettingsResetHelper,
    SasPractitionerSettingsHelper $sasPractitionerSettingsHelper,
    AccountProxy $current_user,
    SasKeycloakUser $sas_keycloak_user,
  ) {
    parent::__construct(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $serializer_formats,
      $logger
    );
    $this->sasSnpUserDataHelper = $sasSnpUserDataHelper;
    $this->sasEffectorSettingsResetHelper = $sasEffectorSettingsResetHelper;
    $this->sasPractitionersettingsHelper = $sasPractitionerSettingsHelper;
    $this->currentUser = $current_user;
    $this->sasKeycloakUser = $sas_keycloak_user;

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
      $container->get('sas_snp_user_data.helper'),
      $container->get('sas_user.effector_settings_reset_helper'),
      $container->get('sas_practitioner_settings.helper'),
      $container->get('current_user'),
      $container->get('sas_keycloak.user')

    );
  }

  /**
   * Responds to entity PATCH requests.
   *
   * @param string $id_nat
   *   ID nat.
   *
   * @return \Symfony\Component\HttpFoundation\Response
   *   Returns SAS Effector settings data.
   */
  public function patch(string $id_nat, Request $request): Response {

    /** @var \Drupal\sas_entity_snp_user\Entity\SasSnpUserData $effectors_settings */
    $effectors_settings = $this->sasSnpUserDataHelper->getSettingsEntity(
      $id_nat
    );

    if (!empty($effectors_settings)) {
      if ($effectors_settings->get('siret')->isEmpty()) {
        return new JsonResponse(
          [
            'code' => Response::HTTP_BAD_REQUEST,
            'message' => "Missing siretin effector settings.",
          ],
          Response::HTTP_BAD_REQUEST
        );
      }

      $structure_siret = $effectors_settings->get('siret')->value;
      foreach (self::MANAGED_PROPERTIES as $field => $value) {
        $effectors_settings->set($field, $value);
      }

      return $this->persistEntityEffectorSettings(
        $effectors_settings,
        (bool) $request->query->get('notify_user', FALSE),
        $structure_siret,
        Response::HTTP_OK
      );
    }

    return new JsonResponse(
      [
        'code' => Response::HTTP_NOT_FOUND,
        'message' => "Resource not found.",
      ],
      Response::HTTP_NOT_FOUND
    );
  }

  /**
   * Process PATCH request.
   *
   * @param \Drupal\sas_entity_snp_user\Entity\SasSnpUserData $effectors_settings
   *   Updated entity.
   * @param int $code
   *   HTTP request code.
   *
   * @return \Drupal\rest\ModifiedResourceResponse|\Symfony\Component\HttpFoundation\JsonResponse
   *   HTTP response. Returns HTTP response.
   */
  private function persistEntityEffectorSettings(
    SasSnpUserData $effectors_settings,
    bool $notify_user,
    string $siret,
    int $code,
  ): ModifiedResourceResponse|JsonResponse {
    $errors = $this->validateEntity($effectors_settings);
    if (!empty($errors)) {
      return new JsonResponse($errors, Response::HTTP_BAD_REQUEST);
    }

    $effectors_settings->set('settings_updated', time());

    try {
      // Do not pass email to SAS-API endpoint to not notify user of settings change.
      $this->sasPractitionersettingsHelper->saveToSasApi($effectors_settings);
      $effectors_settings->save();
      if ($notify_user) {
        // Notify user.
        $this->sasEffectorSettingsResetHelper->notifyResetSosDoctorUser(
          $effectors_settings->get('user_id')->value,
          $siret
        );
      }
      return new ModifiedResourceResponse($effectors_settings, $code);
    }
    catch (EntityStorageException $e) {
      return new JsonResponse(
        [
          'code' => Response::HTTP_INTERNAL_SERVER_ERROR,
          'message' => $e->getMessage(),
        ],
        Response::HTTP_INTERNAL_SERVER_ERROR
      );
    }
  }

}
