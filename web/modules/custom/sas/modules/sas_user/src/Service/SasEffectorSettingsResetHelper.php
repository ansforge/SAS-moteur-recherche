<?php

declare(strict_types=1);

namespace Drupal\sas_user\Service;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Mail\MailManager;
use Drupal\Core\Session\AccountProxy;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\sas_entity_snp_user\Enum\SnpUserDataConstant;
use Drupal\sas_keycloak\Service\SasKeycloakUser;
use Drupal\sas_structure\Service\SosMedecinHelper;
use Drupal\sas_user\EffectorNationalIdTrait;

/**
 * Practitioner setting reset helper.
 */
final class SasEffectorSettingsResetHelper {

  use StringTranslationTrait;
  use EffectorNationalIdTrait;

  /**
   * @var mixed|\Drupal\Core\Entity\EntityTypeManagerInterface
   */
  private mixed $entityTypeManager;

  /**
   * @var \Drupal\Core\Session\AccountProxy
   */
  private AccountProxy $currentUser;

  /**
   * @var \Drupal\Core\Mail\MailManager
   */
  private MailManager $mailManager;

  /**
   * @var mixed|\Drupal\sas_keycloak\Service\SasKeycloakUser
   */
  private mixed $sasKeycloakUser;

  /**
   * @var \Drupal\sas_structure\Service\SosMedecinHelper
   */
  private SosMedecinHelper $sosMedecinHelper;

  public function __construct(
    EntityTypeManagerInterface $entity_type_manager,
    AccountProxy $current_user,
    MailManager $mail_manager,
    SasKeycloakUser $sas_keycloak_user,
    SosMedecinHelper $sos_medecin_helper,
  ) {
    $this->entityTypeManager = $entity_type_manager;
    $this->currentUser = $current_user;
    $this->mailManager = $mail_manager;
    $this->sasKeycloakUser = $sas_keycloak_user;
    $this->sosMedecinHelper = $sos_medecin_helper;
  }

  /**
   * Notify settings reset to user by its national ID.
   *
   * @param string $id_nat
   * @param string $siret
   *
   * @return void
   *
   * @throws \Drupal\Component\Plugin\Exception\InvalidPluginDefinitionException
   * @throws \Drupal\Component\Plugin\Exception\PluginNotFoundException
   */
  public function notifyResetSosDoctorUser(string $id_nat, string $siret): void {

    $user_data = $this->getNotifyUserData($id_nat);
    $structure_name = $this->sosMedecinHelper->getAssociationNameBySiret($siret);

    if (!empty($user_data['email']) && !empty($structure_name)) {
      $params = [
        'body' => sprintf(
          SnpUserDataConstant::SETTINGS_RESET_EMAIL_BODY,
          $user_data['firstname'] ?? '',
          $user_data['lastname'] ?? '',
          $structure_name
        ),
        'subject' => $this->t('[SAS] Mise à jour de votre statut de participation'),
      ];

      $module = 'sas_user';
      $key = 'sas_effector_settings_reset';
      $langCode = $this->currentUser->getPreferredLangcode();
      // Send mail.
      $this->mailManager->mail($module, $key, $user_data['email'], $langCode, $params, NULL, TRUE);
    }
  }

  /**
   * Get needed data of practitioner by its national ID to build email.
   *
   * @param string $id_nat
   *
   * @return array|null[]
   *
   * @throws \Drupal\Component\Plugin\Exception\InvalidPluginDefinitionException
   * @throws \Drupal\Component\Plugin\Exception\PluginNotFoundException
   */
  private function getNotifyUserData(string $id_nat): array {
    $user_data = [
      'email' => NULL,
      'firstname' => NULL,
      'lastname' => NULL,
    ];

    $prefixed_nat_id = $this->getNationalIdWithPrefix($id_nat);

    /** @var object|null $keycloak_user */
    $keycloak_users = $this->sasKeycloakUser->getKeycloakUsersBy([
      'q' => sprintf('psc_subject_name_id:%s', $prefixed_nat_id),
    ]);
    if (!empty($keycloak_users)) {
      $keycloak_user = reset($keycloak_users);
      $user_data = [
        'email' => $keycloak_user->email ?? NULL,
        'firstname' => $keycloak_user->firstName ?? NULL,
        'lastname' => $keycloak_user->lastName ?? NULL,
      ];
    }
    else {
      /** @var \Drupal\user\UserInterface[] $drupal_user */
      $drupal_users = $this->entityTypeManager->getStorage('user')->loadByProperties([
        'field_sas_rpps_adeli' => $prefixed_nat_id,
        'status' => 1,
      ]);
      if (!empty($drupal_users)) {
        /** @var \Drupal\user\UserInterface $drupal_user */
        $drupal_user = reset($drupal_users);
        $user_data['email'] = $drupal_user->getEmail() ?? NULL;
        if ($drupal_user->hasField('field_sas_prenom') && !$drupal_user->get('field_sas_prenom')->isEmpty()) {
          $user_data['firstname'] = $drupal_user->get('field_sas_prenom')->value;
        }
        if ($drupal_user->hasField('field_sas_nom') && !$drupal_user->get('field_sas_nom')->isEmpty()) {
          $user_data['lastname'] = $drupal_user->get('field_sas_nom')->value;
        }
      }
    }

    return $user_data;
  }

}
