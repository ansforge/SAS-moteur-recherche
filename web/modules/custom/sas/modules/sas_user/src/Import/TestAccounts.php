<?php

namespace Drupal\sas_user\Import;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_structure\Service\FinessStructureHelper;
use Drupal\sas_structure\Service\SosMedecinHelper;
use Drupal\sas_structure\Service\StructureHelper;
use Drupal\sas_territory\Services\SasGetTermCodeCities;
use Drupal\sas_user\Enum\SasUserConstants;
use Drupal\sas_user\Service\SasEffectorHelper;
use Drupal\user\Entity\User;

/**
 * Test account import service.
 */
class TestAccounts {

  private const string STRUCTURE_TYPE_CPTS = 'CPTS';
  private const string STRUCTURE_TYPE_CDS = 'Centre de santé';
  private const string STRUCTURE_TYPE_SOS_DOCTOR = 'Association SOS Médecins';

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly FinessStructureHelper $finessStructureHelper,
    private readonly StructureHelper $structureHelper,
    private readonly SasEffectorHelper $sasEffectorHelper,
    private readonly SasGetTermCodeCities $territoryHelper,
    private readonly SosMedecinHelper $sosMedecinHelper,
  ) {
  }

  public function importAccounts(array $accounts): array {
    $result = [
      'errors' => [],
      'success' => [],
      'ignored' => [],
    ];

    foreach ($accounts as $key => $account) {
      $index = $key + 1;

      if (empty($account->login)) {
        $result['errors'][] = sprintf(
          'Unable to import account %d - %s. Missing login property.',
          $index,
          $account->userAlias
        );
        continue;
      }

      $drupal_account = $this->entityTypeManager->getStorage('user')->loadByProperties([
        'mail' => $account->login,
      ]);
      $drupal_account = empty($drupal_account) ? User::create() : reset($drupal_account);

      $drupal_account->setUsername($account->login);
      $drupal_account->setEmail($account->login);
      if (!empty($account->drupal_roles)) {
        foreach ($account->drupal_roles as $role) {
          $drupal_account->addRole($role);
        }
      }
      $drupal_account->set('field_sas_prenom', $account->firstName ?? NULL);
      $drupal_account->set('field_sas_nom', $account->lastName ?? NULL);
      $drupal_account->set('field_lab_profession', $account->job ?? NULL);
      $drupal_account->set('field_sas_user_sas', TRUE);
      $drupal_account->set('field_sas_first_login', TRUE);
      $drupal_account->set('status', TRUE);

      $drupal_account->set('field_sas_territoire', []);

      if (array_intersect(
        $account->drupal_roles,
        [
          SasUserConstants::SAS_REGULATOR_OSNP_ROLE,
          SasUserConstants::SAS_SU_IOA_ROLE,
        ]
      ) && isset($account->loginType) && $account->loginType === 'PSC') {
        if (empty($account->cpxNumber)) {
          $result['errors'][] = sprintf(
            'Unable to import account %d - %s. Missing CPX number property for regulator account with PSC login type.',
            $index,
            $account->userAlias
          );
          continue;
        }
        $drupal_account->set('field_sas_territoire', $account->cpxNumber);
      }

      if (in_array(SasUserConstants::SAS_EFFECTOR_ROLE, $account->drupal_roles)) {
        if (count($account->drupal_roles) === 1 && isset($account->loginType) && $account->loginType === 'PSC') {
          $result['ignored'][] = sprintf('Account %d - %s ignored. ProSanteConnect account', $index, $account->userAlias);
          continue;
        }

        if (empty($account->rpps)) {
          $result['errors'][] = sprintf(
            'Unable to import account %d - %s. Missing RPPS for effector account.',
            $index,
            $account->userAlias
          );
          continue;
        }

        $rpps = preg_match('/^8(\d{11})$/', $account->rpps, $matches) ? $matches[1] : $account->rpps;
        $drupal_account->set('field_sas_rpps_adeli', SasUserConstants::PREFIX_ID_RPPS . $rpps);
        $node_ids = $this->sasEffectorHelper->getContentByRppsAdeli($rpps, SasUserConstants::PREFIX_ID_RPPS);
        if (!empty($node_ids)) {
          $drupal_account->set('field_sas_fiche_professionnel', $node_ids);
          /** @var \Drupal\node\NodeInterface $effector_contents */
          $effector_contents = $this->entityTypeManager->getStorage('node')->loadMultiple($node_ids);
          foreach ($effector_contents as $content) {
            $territories = $this->territoryHelper->sasGetTerritoriesFromNode($content);
            if (!empty($territories)) {
              $values = $drupal_account->get('field_sas_territoire')->getValue();
              $values += $territories;
              $drupal_account->set('field_sas_territoire', $values);
            }
          }
        }
      }

      if (in_array(SasUserConstants::SAS_STRUCT_MANAGER_ROLE, $account->drupal_roles)) {
        if (empty($account->locations)) {
          $result['errors'][] = sprintf(
            'Unable to import account %d - %s. Missing locations for structure manager account.',
            $index,
            $account->userAlias
          );
          continue;
        }

        $drupal_account->set('field_sas_cpts', []);
        $drupal_account->set('field_sas_sos_medecin_assos', []);
        $drupal_account->set('field_sas_attach_structures', []);

        foreach ($account->locations as $location) {
          switch ($location->type) {
            case self::STRUCTURE_TYPE_CPTS:
              if (empty($location->finess)) {
                $result['errors'][] = sprintf(
                  'Unable to import account %d - %s. Missing FINESS property in a CPTS location.',
                  $index,
                  $account->userAlias
                );
                continue 3;
              }
              $values = $drupal_account->get('field_sas_cpts')->getValue();
              $values[] = $location->finess;
              $drupal_account->set('field_sas_cpts', $values);
              $cpts_content = $this->finessStructureHelper->getStructureByFiness($location->finess);
              if (!empty($cpts_content)) {
                $territories = $this->territoryHelper->sasGetTerritoriesFromNode($cpts_content);
                if (!empty($territories)) {
                  $values = $drupal_account->get('field_sas_territoire')->getValue();
                  $values += $territories;
                  $drupal_account->set('field_sas_territoire', $values);
                }
              }
              break;

            case self::STRUCTURE_TYPE_SOS_DOCTOR:
              if (empty($location->siret)) {
                $result['errors'][] = sprintf(
                  'Unable to import account %d - %s. Missing SIRET property in a "SOS Médecin" location.',
                  $index,
                  $account->userAlias
                );
                continue 3;
              }
              $values = $drupal_account->get('field_sas_sos_medecin_assos')->getValue();
              $values[] = $location->siret;
              $drupal_account->set('field_sas_sos_medecin_assos', $values);
              $sos_places = $this->sosMedecinHelper->getAssociationPfg($location->siret);
              if (!empty($sos_places)) {
                foreach ($sos_places as $sos_place) {
                  $territories = $this->territoryHelper->sasGetTerritoriesFromNode($sos_place);
                  if (!empty($territories)) {
                    $values = $drupal_account->get('field_sas_territoire')->getValue();
                    $values += $territories;
                    $drupal_account->set('field_sas_territoire', $values);
                  }
                }
              }
              break;

            case self::STRUCTURE_TYPE_CDS:
              if (empty($location->finess)) {
                $result['errors'][] = sprintf(
                  'Unable to import account %d - %s. Missing FINESS property in a "Centre de santé" location.',
                  $index,
                  $account->userAlias
                );
                continue 3;
              }
              $values = $drupal_account->get('field_sas_attach_structures')->getValue();
              $cds = $this->finessStructureHelper->getStructureByFiness($location->finess);
              if (!$cds || !$this->structureHelper->isCds($cds)) {
                $result['errors'][] = sprintf(
                  'Unable to import account %d - %s. "Centre de santé" location FINESS not corresponding to Drupal content.',
                  $index,
                  $account->userAlias
                );
                continue 3;
              }
              $values[] = $cds->id();
              $drupal_account->set('field_sas_attach_structures', $values);
              $territories = $this->territoryHelper->sasGetTerritoriesFromNode($cds);
              if (!empty($territories)) {
                $values = $drupal_account->get('field_sas_territoire')->getValue();
                $values += $territories;
                $drupal_account->set('field_sas_territoire', $values);
              }
              break;

            default:
              $result['errors'][] = sprintf(
                'Unable to import account %d - %s. Bad location type.',
                $index,
                $account->userAlias
              );
              continue 3;
          }
        }
      }

      if (in_array(SasUserConstants::SAS_DELEGATE_ROLE, $account->drupal_roles)) {
        if (empty($account->professionalRelated) || !is_array($account->professionalRelated)) {
          $result['errors'][] = sprintf(
            'Unable to import account %d - %s. Missing professionalRelated for delegate account.',
            $index,
            $account->userAlias
          );
          continue;
        }

        $attached_effectors = [];
        foreach ($account->professionalRelated as $professionalRelated) {
          /** @var \Drupal\user\UserInterface[] $effector_account */
          $effector_account = $this->entityTypeManager->getStorage('user')
            ->loadByProperties([
              'mail' => $professionalRelated,
            ]);
          if (!empty($effector_account)) {
            $effector_account = reset($effector_account);
            $attached_effectors = $effector_account->id();
            $territories = $effector_account->get('field_sas_territoire')->getValue();
            if (!empty($territories)) {
              $values = $drupal_account->get('field_sas_territoire')->getValue();
              $values += $territories;
              $drupal_account->set('field_sas_territoire', $values);
            }
          }
        }
        $drupal_account->set('field_sas_related_pro', $attached_effectors);
      }

      if (array_intersect(
        $account->drupal_roles,
        [
          SasUserConstants::SAS_REGULATOR_OSNP_ROLE,
          SasUserConstants::SAS_SU_IOA_ROLE,
          SasUserConstants::SAS_ACCOUNT_MANAGER_ROLE,
        ]
      )) {
        if (empty($account->territories)) {
          $result['errors'][] = sprintf(
            'Unable to import account %d - %s. Missing territories property.',
            $index,
            $account->userAlias
          );
          continue;
        }

        foreach ($account->territories as $territory) {
          /** @var \Drupal\taxonomy\Entity\Term[] $territory_terms */
          $territory_terms = $this->entityTypeManager->getStorage('taxonomy_term')->loadByProperties([
            'vid' => 'sas_territoire',
            'name' => $territory,
          ]);

          if (empty($territory_terms)) {
            $result['errors'][] = sprintf(
              'Unable to import account %d - %s. Territory term not found for %s.',
              $index,
              $account->userAlias,
              $territory
            );
            continue 2;
          }

          $values = $drupal_account->get('field_sas_territoire')->getValue();
          $values[] = reset($territory_terms)->id();
          $drupal_account->set('field_sas_territoire', $values);
        }

      }

      $status = $drupal_account->save();
      $result['success'][] = sprintf(
        ' Account %d - %s %s',
        $index,
        $account->userAlias,
        $status === SAVED_NEW ? 'created' : 'updated'
      );
    }

    $result['total'] = count($accounts);
    return $result;
  }

}
