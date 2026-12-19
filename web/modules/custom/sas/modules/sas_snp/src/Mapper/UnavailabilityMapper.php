<?php

declare(strict_types = 1);

namespace Drupal\sas_snp\Mapper;

use Drupal\sas_snp\Enum\SnpConstant;
use Drupal\sas_snp\Enum\UnavailabilityConstant;
use Drupal\sas_snp\Model\Unavailability;

/**
 * Class UnavailabilityMapper.
 *
 * Mapping Solr documents to Unavailability model instances.
 */
class UnavailabilityMapper {

  /**
   * Convert a Solr document to an Unavailability instance.
   *
   * @param object $doc
   *   Solr document.
   *
   * @return \Drupal\sas_snp\Model\Unavailability
   *   Unavailability instance.
   */
  public static function map(object $doc): Unavailability {

    $dates = self::extractDates($doc);
    $type = self::determineType($doc, $dates);

    $data = [
      'type' => $type,
      'dates' => $dates,
      'title' => $doc->tm_X3b_und_title[0] ?? '',
      'rpps' => $doc->ss_field_identifiant_rpps ?? '',
      'specialities' => isset($doc->tm_X3b_und_field_specialite_name) ? (array) $doc->tm_X3b_und_field_specialite_name : [],
      'location' => $doc->ss_field_address ?? '',
      'territoryLabels' => $doc->sm_sas_territory_labels ?? [],
      'territoryIds' => $doc->sm_sas_territory_ids ?? [],
    ];

    return Unavailability::create($data);
  }

  /**
   * Extract dates from the Solr document.
   *
   * @param object $doc
   *   Solr document.
   *
   * @return array
   *   Array of dates.
   */
  private static function extractDates(object $doc): array {
    $dates = [];
    // Get the current timestamp.
    $currentTime = time();

    for ($i = 0; $i < SnpConstant::SAS_MAX_VACATION_SLOT_NB; $i++) {
      // Construct the field names for the start and end dates.
      $startField = "its_sas_vacation_slot_start_{$i}";
      $endField = "its_sas_vacation_slot_end_{$i}";

      // Check if the start date field is set and is in the future or in progress.
      if (isset($doc->$startField) && $doc->$startField > 0) {
        $start = (new \DateTime())->setTimestamp($doc->$startField)->format(UnavailabilityConstant::UNAVAILABILITY_DATE_FORAMT);
        if ($doc->$startField >= $currentTime) {
          // Future dates.
          $end = isset($doc->$endField) && $doc->$endField > 0
            ? (new \DateTime())->setTimestamp($doc->$endField)->format(UnavailabilityConstant::UNAVAILABILITY_DATE_FORAMT)
            : $start;
          $dates[] = ['start' => $start, 'end' => $end];
        }
        elseif (isset($doc->$endField) && $doc->$endField >= $currentTime) {
          // Current dates.
          $end = (new \DateTime())->setTimestamp($doc->$endField)->format(UnavailabilityConstant::UNAVAILABILITY_DATE_FORAMT);
          $dates[] = ['start' => $start, 'end' => $end];
        }
      }
    }

    return $dates;
  }

  /**
   * Determine the type of unavailability.
   *
   * @param object $doc
   *   Solr document.
   * @param array $dates
   *   Array of dates.
   *
   * @return string
   *   Unavailability type.
   */
  private static function determineType(object $doc, array $dates): string {
    if (isset($doc->bs_sas_vacation) && $doc->bs_sas_vacation === TRUE) {
      return UnavailabilityConstant::INDEFINE_UNAVAILABILITY;
    }

    return !empty($dates) ? UnavailabilityConstant::TEMPORARY_UNAVAILABILITY :
      UnavailabilityConstant::UNKNOWN_UNAVAILABILITY;
  }

  /**
   * Transform a document list Solr in Unavailability instances.
   *
   * @param array $docs
   *   Document solr list.
   *
   * @return \Drupal\sas_snp\Model\Unavailability[]
   *   liste instance unavailability.
   */
  public static function mapAll(array $docs): array {
    return array_map([self::class, 'map'], $docs);
  }

}
