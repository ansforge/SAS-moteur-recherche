<?php

declare(strict_types = 1);

namespace Drupal\sas_entity_snp_user\Mapper;

use Drupal\sas_entity_snp_user\Model\PractitionerSettings;
use Drupal\sas_structure\Enum\StructureConstant;

/**
 * Class PractitionerSettingsMapper.
 *
 * Mapping Solr documents to PractitionerSettings model instances.
 */
class PractitionerSettingsMapper {

  /**
   * Convert a Solr document to an PractitionerSettings instance.
   *
   * @param object $doc
   *   Solr document.
   *
   * @return \Drupal\sas_entity_snp_user\Model\PractitionerSettings
   *   PractitionerSettings instance.
   */
  public static function map(object $doc): PractitionerSettings {

    $isSosMedecins = !empty($doc->tm_X3b_und_establishment_type_names)
      && in_array(StructureConstant::SOS_MEDECIN_TERM, $doc->tm_X3b_und_establishment_type_names);

    $idNat = $doc->ss_field_identifiant_rpps ?? ($isSosMedecins ? $doc->ss_field_identif_siret : $doc->ss_field_identifiant_finess);

    $data = [
      'title' => $doc->tm_X3b_und_title[0] ?? '',
      'healthOffer' => [
        'idNat' => $idNat ?? '',
        'label' => !empty($doc->ss_field_identifiant_rpps)
          ? trim(($doc->tm_X3b_und_field_prenom[0] ?? '') . ' ' . ($doc->tm_X3b_und_field_nom[0] ?? ''))
          : ($doc->tm_X3b_und_title[0] ?? ''),
      ],
      'location' => $doc->ss_field_address ?? '',
      'specialities' => !empty($doc->tm_X3b_und_field_specialite_name) ? (array) $doc->tm_X3b_und_field_specialite_name : [],
      'isInterfaced' => $doc->ss_field_identifiant_rpps ? !$doc->bs_sas_editor_disabled : $doc->bs_sas_is_interfaced,
      'participationModality' => [
        'participationVia' => $doc->its_sas_participation_via ?? '',
        'structureName' => $doc->ss_sas_cpts_label ?? '',
      ],
      'practitionerStructureId' => $doc->ss_sas_practitioner_structure_id ?? '',
      'practitionerSettingsUpdate' => $doc->its_sas_settings_update ?? '',
      'territoryLabels' => $doc->sm_sas_territory_labels ?? [],
      'territoryIds' => $doc->sm_sas_territory_ids ?? [],
    ];

    return PractitionerSettings::create($data);
  }

  /**
   * Transform a document list Solr in PractitionerSettings instances.
   *
   * @param array $docs
   *   Document solr list.
   *
   * @return \Drupal\sas_entity_snp_user\Model\PractitionerSettings[]
   *   liste instance PractitionerSettings.
   */
  public static function mapAll(array $docs): array {
    return array_map([self::class, 'map'], $docs);
  }

}
