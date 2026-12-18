<?php

namespace Drupal\sas_structure\Service;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_directory_pages\Entity\ProfessionnelDeSanteSas;
use Drupal\sas_entity_snp_user\Enum\SnpUserDataConstant;
use Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper;
use Drupal\sas_user\Enum\SasUserConstants;
use Drupal\sas_user\Service\SasEffectorHelperInterface;

/**
 * Service class for handling the retrieval of medical practitioners' data
 * associated with SOS Médecin.
 */
class SosDoctorsPractionnersHelper {

  /**
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

  /**
   * @var \Drupal\sas_structure\Service\SosMedecinHelperInterface
   */
  protected SosMedecinHelperInterface $sosMedecinHelper;

  /**
   * Sas snp user data helper.
   *
   * @var \Drupal\sas_entity_snp_user\Service\SasSnpUserDataHelper
   */
  protected SasSnpUserDataHelper $sasSnpUserDataHelper;

  /**
   * Sas user helper.
   *
   * @var \Drupal\sas_user\Service\SasEffectorHelperInterface
   */
  protected SasEffectorHelperInterface $sasEffectorHelper;

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    SosMedecinHelperInterface $sosMedecinHelper,
    SasSnpUserDataHelper $sasSnpUserDataHelper,
    SasEffectorHelperInterface $sasEffectorHelper,
  ) {
    $this->entityTypeManager = $entityTypeManager;
    $this->sosMedecinHelper = $sosMedecinHelper;
    $this->sasSnpUserDataHelper = $sasSnpUserDataHelper;
    $this->sasEffectorHelper = $sasEffectorHelper;
  }

  /**
   * Get a list of doctors practitioners associated with a given SIRET number.
   *
   * @param string $siret
   *   The SIRET number associated with the SOS médecin association.
   *
   * @return array An associative array containing the SIRET and an array of associated practitioners' details.
   */
  public function getEffectorByAssociation(string $siret): array {

    // Get the RPPS for the given SIRET number from sas_snp_user_data Table.
    $usersData = $this->getUserDataForSosMedecin($siret);

    $effectorsList = !empty($usersData) ? $this->getSosMedecinPsFromData($usersData) : [];

    return [
      'siret' => $siret,
      'effectors' => $effectorsList,
    ];

  }

  /**
   * Get the user data for PS associated with the Get SOS médecin association.
   *
   * @param string $siret
   *   Siret number of the SOS médecin association.
   *
   * @return array User data for PS associated with SOS médecin association.
   */
  public function getUserDataForSosMedecin(string $siret): array {
    return $this->sasSnpUserDataHelper->getSettingsBy(
      [
        'siret' => $siret,
        'participation_sas_via' => SnpUserDataConstant::SAS_PARTICIPATION_MY_SOS_MEDECIN,
        'participation_sas' => 1,
      ],
      FALSE,
      TRUE
    );
  }

  /**
   * Builds detailed information for each PS associated with SOS Médecin from user data.
   *
   * @param array $usersData
   *   The user data.
   *
   * @return array An array of detailed information for each professional.
   */
  public function getSosMedecinPsFromData(array $usersData): array {
    $detailsList = [];
    $processedUserIds = [];

    foreach ($usersData as $userData) {
      $userId = $userData['user_id'][0]['value'];

      if (in_array($userId, $processedUserIds)) {
        continue;
      }
      $processedUserIds[] = $userId;

      $updateDate = $userData['settings_updated'][0]['value'] ?? 'N/A';
      $updateDate = is_numeric($updateDate) ? date('d/m/Y', $updateDate) : $updateDate;

      $nids = $this->sasEffectorHelper->GetContentByRppsAdeli($userId, SasUserConstants::PREFIX_ID_RPPS);
      $firstNid = reset($nids) ?: NULL;
      $node = $firstNid ? $this->entityTypeManager->getStorage('node')->load($firstNid) : NULL;

      if ($node && $node instanceof ProfessionnelDeSanteSas) {
        $detailsList[] = [
          'rpps' => $userId,
          'settings_updated' => $updateDate,
          'title' => $node->getTitle(),
          'speciality' => $node->get('field_specialite')->entity->getName(),
        ];
      }
    }

    return $detailsList;
  }

}
