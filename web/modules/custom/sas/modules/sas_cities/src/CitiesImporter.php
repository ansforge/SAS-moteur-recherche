<?php

namespace Drupal\sas_cities;

use Drupal\Core\Entity\EntityStorageException;
use Drupal\Core\Entity\EntityStorageInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\geofield\WktGeneratorInterface;
use Drupal\sas_cities\Enum\SasCitiesConstants;
use Drupal\sas_territory\Services\SasGetTermCodeCitiesInterface;
use Drupal\taxonomy\Entity\Term;
use Drupal\taxonomy\TermInterface;

/**
 * CitiesImporter class service.
 */
class CitiesImporter implements CitiesImporterInterface {

  /**
   * CSV cols count max.
   */
  protected const COLS_MAX_COUNT = 11;

  /**
   * Vocabulaire ID des villes.
   */
  protected const CITIES_VID = 'cities';

  /**
   * CSV fields mapping.
   */
  protected const CSV_MAPPING = [
    'field_insee' => 0,
    'field_postal_code' => 2,
    'field_coordinates' => 5,
    'name' => 6,
  ];

  /**
   * The term.territory service.
   */
  protected SasGetTermCodeCitiesInterface $termTerritory;

  /**
   * The current batch context array or object.
   *
   * @var array
   */
  protected $batchContext;

  /**
   * Taxonomy term storage service.
   *
   * @var \Drupal\Core\Entity\EntityStorageInterface
   */
  protected EntityStorageInterface $termStorage;

  /**
   * The WktGenerator service.
   *
   * @var \Drupal\geofield\WktGeneratorInterface
   */
  protected WktGeneratorInterface $wktGenerator;

  /**
   * Constructs a CitiesImporter object.
   *
   * @param \Drupal\Core\Entity\EntityTypeManagerInterface $entity_type_manager
   *   The entity type manager.
   * @param \Drupal\sas_territory\Services\SasGetTermCodeCitiesInterface $term_territory
   *   The term.territory service.
   * @param \Drupal\geofield\WktGeneratorInterface $wktGenerator
   *   The WktGenerator service.
   *
   * @throws \Drupal\Component\Plugin\Exception\InvalidPluginDefinitionException
   * @throws \Drupal\Component\Plugin\Exception\PluginNotFoundException
   */
  public function __construct(
    EntityTypeManagerInterface $entity_type_manager,
    SasGetTermCodeCitiesInterface $term_territory,
    WktGeneratorInterface $wktGenerator,
  ) {
    $this->termStorage = $entity_type_manager->getStorage('taxonomy_term');
    $this->termTerritory = $term_territory;
    $this->wktGenerator = $wktGenerator;
    $this->batchContext = [];
  }

  /**
   * {@inheritdoc}
   */
  public function importRow(array $row, array &$context) {
    $this->batchContext = &$context;

    if (!$this->isValideLine($row)) {
      $this->batchContext['import']['invalid']++;
      return;
    }

    $row['postal_code_pad'] = str_pad(
      $row[static::CSV_MAPPING['field_postal_code']],
      5,
      '0',
      STR_PAD_LEFT
    );

    $row['insee_code_pad'] = str_pad(
      $row[static::CSV_MAPPING['field_insee']],
      5,
      '0',
      STR_PAD_LEFT
    );

    $row['region'] = $this->termTerritory
      ->sasGetRegionTidByCityInseeCode($row[static::CSV_MAPPING['field_insee']]);

    $row['dept'] = $this->termTerritory
      ->getDeptByCityInseeCode($row[static::CSV_MAPPING['field_insee']]);

    $term = $this->getTerms($row);

    if (!empty($term)) {
      $this->batchContext['import']['existing']++;
      $this->updateCity($term, $row);
      return;
    }

    $this->createCity($row);
  }

  /**
   * Check if the current line is valid.
   *
   * @param array $row
   *   The current csv row array.
   *
   * @return bool
   *   TRUE if line is valid.
   */
  protected function isValideLine(array $row): bool {
    // CSV line must have height data.
    return count($row) === static::COLS_MAX_COUNT
      // Check if INSEE code and city name exists.
      && !empty($row[static::CSV_MAPPING['field_insee']]) && !empty($row[1])
      // Check if postal code exist and is numeric.
      && !empty($row[2]) && intval($row[2]);
  }

  /**
   * Get cities terms matching row data.
   *
   * @param array $row
   *   The current csv row array.
   *
   * @return \Drupal\taxonomy\TermInterface|null
   *   The retrieved term or null.
   */
  protected function getTerms(array $row) {
    $terms = [];
    $tids = $this->termStorage->getQuery()->accessCheck()
      ->condition('vid', static::CITIES_VID)
      ->condition('field_insee', $row['insee_code_pad'])
      ->condition('field_postal_code', [
        $row['postal_code_pad'],
        $row[static::CSV_MAPPING['field_postal_code']],
      ], 'IN')
      ->range(0, 1)
      ->execute();

    if (!empty($tids)) {
      $terms = $this->termStorage->loadMultiple($tids);
    }

    return current($terms);
  }

  /**
   * Create city term data with row data.
   *
   * @param array $row
   *   The current csv row array.
   */
  protected function createCity(array $row) {
    $region = $this->termTerritory->sasGetRegionTidByCityInseeCode($row[static::CSV_MAPPING['field_insee']]);
    $department = $this->termTerritory->getDeptByCityInseeCode($row[static::CSV_MAPPING['field_insee']]);
    if (empty($region) || empty($department)) {
      $this->batchContext['import']['invalid']++;
      return;
    }

    $point = NULL;

    // Check if GPS coordinates has the right pattern.
    if (!empty(preg_match('/^([\d+\.,]+)$/', $row[static::CSV_MAPPING['field_coordinates']]))) {
      $point = $this->wktGenerator->wktBuildPoint(
        explode(',', $row[static::CSV_MAPPING['field_coordinates']])
      );
    }

    $term = Term::create([
      'vid' => static::CITIES_VID,
      'name' => $row[static::CSV_MAPPING['name']],
      'field_insee' => $row['insee_code_pad'],
      'field_postal_code' => $row['postal_code_pad'],
      'field_region' => $region,
      'field_department' => $department,
      'field_coordinates' => $point,
      'field_verified' => SasCitiesConstants::NON_VERIFIE,
    ]);

    try {
      $term->save();
      $this->batchContext['import']['created']++;
    }
    catch (EntityStorageException $e) {
      $this->batchContext['import']['error']++;
    }
  }

  /**
   * Update a city term with row data.
   *
   * @param \Drupal\taxonomy\TermInterface $term
   *   The current city term.
   * @param array $row
   *   The current csv row array.
   */
  protected function updateCity(TermInterface $term, array $row) {

    if ($term->getName() != $row[static::CSV_MAPPING['name']]
      || $term->get('field_postal_code')->value != $row['postal_code_pad']) {
      $term->setName($row[static::CSV_MAPPING['name']]);
      $term->set('field_postal_code', $row['postal_code_pad']);
      $term->set('field_verified', SasCitiesConstants::NON_VERIFIE);
      try {
        $term->save();
        $this->batchContext['import']['updated']++;
      }
      catch (EntityStorageException $e) {
        $this->batchContext['import']['error']++;
      }
    }
  }

}
