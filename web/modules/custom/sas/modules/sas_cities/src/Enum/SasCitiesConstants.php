<?php

namespace Drupal\sas_cities\Enum;

/**
 * SasCities constants helpers.
 */
final class SasCitiesConstants {

  /**
   * Vocabulaire ID des villes.
   */
  const CITIES_VID = 'cities';

  /**
   * Field_verified options values.
   *
   * @var array
   */
  const FIELD_VERIFIED_VALUES = [
    self::NON_VERIFIE => 'Non vérifié',
    self::ERROR_MISSING_CODE_POSTAL => 'Code postal vide',
    self::ERROR_MISSING_CODE_INSEE => 'Code INSEE vide',
    self::ERROR_INCOHERENT => 'Nom et code postal incohérents',
    self::ERROR_CP_INSEE_REVERSE => 'Code INSEE et Code postal inversés',
    self::ERROR_DOUBLON => 'Doublon',
    self::ERROR_MISSING_DEPT_REGION => 'Département ou Région manquant',
    self::ERROR_MISSING_COORDINATES => 'Coordonnées GPS manquantes',
    self::VALIDE => 'Vérifié',
  ];

  /**
   * Field_verified default value.
   *
   * @var string
   */
  const NON_VERIFIE = '0';

  /**
   * Field_verified default value.
   *
   * @var string
   */
  const VALIDE = '8';

  /**
   * Field_verified missing or malformed code postal value.
   *
   * @var string
   */
  const ERROR_MISSING_CODE_POSTAL = '1';

  /**
   * Field_verified missing or malformed code insee value.
   *
   * @var string
   */
  const ERROR_MISSING_CODE_INSEE = '2';

  /**
   * Field_verified city found twice or more.
   *
   * @var string
   */
  const ERROR_DOUBLON = '5';

  /**
   * Field_verified city incoherent name or CP.
   *
   * @var string
   */
  const ERROR_INCOHERENT = '3';

  /**
   * Field_verified city CP & INSEE reversed.
   *
   * @var string
   */
  const ERROR_CP_INSEE_REVERSE = '4';

  /**
   * Field_verified city missing dept or region tid.
   *
   * @var string
   */
  const ERROR_MISSING_DEPT_REGION = '9';

  /**
   * Field_verified city missing GPS coordinates.
   *
   * @var string
   */
  const ERROR_MISSING_COORDINATES = '10';

  /**
   * SAS Cities directory.
   *
   * @var string
   */
  const SAS_CITIES_DIRECTORY = 'private://sas-cities';

  /**
   * SAS Cities export directory.
   *
   * @var string
   */
  const EXPORT_DIRECTORY = self::SAS_CITIES_DIRECTORY . '/export';

  /**
   * SAS Cities import directory.
   *
   * @var string
   */
  const IMPORT_DIRECTORY = self::SAS_CITIES_DIRECTORY . '/import';

  /**
   * Datanova csv local uri.
   *
   * @var string
   */
  const DATANOVA_LOCAL_URI = self::SAS_CITIES_DIRECTORY . '/datanova.csv';

  /**
   * Datanova csv remote uri.
   *
   * @var string
   */
  const DATANOVA_REMOTE_URI = 'https://datanova.laposte.fr/explore/dataset/laposte_hexasmal/download/'
  . '?format=csv&timezone=Europe/Berlin&lang=fr&use_labels_for_header=true&csv_separator=%3B';

  /**
   * Get a field_verified option label.
   *
   * @param string $value
   *
   * @return string
   *   The label found or 'undefined-[VALUE]' if not found.
   */
  public static function getFieldVerifiedLabel(string $value): string {
    return self::FIELD_VERIFIED_VALUES[$value] ?? 'undefined-' . $value;
  }

  /**
   * Get export select options.
   *
   * @return array
   */
  public static function getFieldVerifiedExportOptions(): array {
    $values = self::FIELD_VERIFIED_VALUES;
    // Remove valide value.
    unset($values[self::VALIDE]);

    return $values;
  }

}
