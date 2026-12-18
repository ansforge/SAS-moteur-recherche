<?php

namespace Drupal\sas_cities;

use Drupal\Component\Transliteration\TransliterationInterface;
use Drupal\Core\Entity\EntityStorageInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileUrlGeneratorInterface;
use Drupal\Core\Link;
use Drupal\Core\Logger\LoggerChannelTrait;
use Drupal\Core\Messenger\MessengerInterface;
use Drupal\Core\Messenger\MessengerTrait;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\geofield\WktGeneratorInterface;
use Drupal\sas_cities\Enum\SasCitiesConstants;
use Drupal\taxonomy\TermInterface;

/**
 * CitiesCheck class service.
 */
class CitiesCheck implements CitiesCheckInterface {

  use LoggerChannelTrait;
  use MessengerTrait;
  use StringTranslationTrait;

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
   * Current Datanova sqlite database if CSV file is provided or null.
   *
   * @var \PDO|null
   */
  protected $sqlite;

  /**
   * Drupal transliteration service.
   *
   * @var \Drupal\Component\Transliteration\TransliterationInterface
   */
  protected TransliterationInterface $transliteration;

  /**
   * Verified value for the current term.
   *
   * @var string
   */
  protected string $verified = SasCitiesConstants::VALIDE;

  /**
   * File Url generator service.
   *
   * @var \Drupal\Core\File\FileUrlGeneratorInterface
   */
  protected FileUrlGeneratorInterface $fileUrlGenerator;

  /**
   * Constructs a CitiesImporter object.
   *
   * @param \Drupal\Core\Entity\EntityTypeManagerInterface $entity_type_manager
   *   The entity type manager.
   * @param \Drupal\geofield\WktGeneratorInterface $wktGenerator
   *   The WktGenerator service.
   * @param \Drupal\Component\Transliteration\TransliterationInterface $transliteration
   *   Transliteration service.
   *
   * @throws \Drupal\Component\Plugin\Exception\InvalidPluginDefinitionException
   * @throws \Drupal\Component\Plugin\Exception\PluginNotFoundException
   * @throws \Exception
   */
  public function __construct(
    EntityTypeManagerInterface $entity_type_manager,
    WktGeneratorInterface $wktGenerator,
    TransliterationInterface $transliteration,
    FileUrlGeneratorInterface $fileUrlGenerator,
  ) {
    $this->termStorage = $entity_type_manager->getStorage('taxonomy_term');
    $this->wktGenerator = $wktGenerator;
    $this->transliteration = $transliteration;
    $this->fileUrlGenerator = $fileUrlGenerator;
    $this->batchContext = [];
  }

  /**
   * Build a sqlite database with csv data.
   *
   * @throws \Exception
   *
   * @SuppressWarnings(PHPMD.MissingImport)
   */
  public function initSqlite($filename) {
    try {
      $this->sqlite = new \PDO('sqlite::memory:');
      $this->sqlite->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_WARNING);
    }
    catch (\PDOException $e) {
      throw new \Exception('Unable to init sqlite database.', 0, $e);
    }

    $file = new \SplFileObject($filename, 'r');
    $file->setFlags(\SplFileObject::READ_CSV | \SplFileObject::READ_AHEAD | \SplFileObject::SKIP_EMPTY | \SplFileObject::DROP_NEW_LINE);
    $file->setCsvControl(';');

    $this->sqlite->exec('CREATE TABLE cities (insee, label, cp, lieu_dit, libelle, gps)');
    $query = $this->sqlite->prepare('INSERT INTO cities VALUES (?, ?, ?, ?, ?, ?)');

    foreach ($file as $row) {
      $query->execute($row);
    }

    return $this;
  }

  /**
   * Clear sqlite data.
   */
  public function unloadSqlite() {
    unset($this->sqlite);
  }

  /**
   * {@inheritdoc}
   */
  public function checkCity(TermInterface $city, array &$context) {
    $this->batchContext = &$context;
    $this->validateCity($city);
    $city->set('field_verified', $this->verified);
    $this->getLogger('sas_cities.datanova_check')->info(
      $city->getName() . ' updated with status : ' . SasCitiesConstants::getFieldVerifiedLabel($this->verified)
    );
    $city->save();
  }

  /**
   * {@inheritdoc}
   */
  public function validateCity(TermInterface $city) {
    $this->verified = SasCitiesConstants::VALIDE;

    if ($city->get('field_postal_code')->isEmpty()
      || empty(trim($city->get('field_postal_code')->value))) {
      $this->verified = SasCitiesConstants::ERROR_MISSING_CODE_POSTAL;
      return;
    }

    if ($city->get('field_insee')->isEmpty()
      || empty(trim($city->get('field_insee')->value))) {
      $this->verified = SasCitiesConstants::ERROR_MISSING_CODE_INSEE;
      return;
    }

    $normalized_name = strtoupper($this->transliteration->transliterate($city->getName(), 'fr'));
    $normalized_name = str_replace(['-', "'"], ' ', $normalized_name);
    $normalized_name = str_replace('SAINT ', 'ST ', $normalized_name);
    $normalized_name = str_replace('SAINTE ', 'STE ', $normalized_name);
    $normalized_name = str_replace('SAINTE ', 'STE ', $normalized_name);

    $query = $this->sqlite->prepare(
      'SELECT COUNT(*) FROM cities WHERE cp = ? AND (label = ? OR lieu_dit = ?)'
    );

    $query->execute([
      $city->get('field_postal_code')->value,
      $normalized_name,
      $normalized_name,
    ]);

    $count = $query->fetchColumn();

    if ($count == 0) {
      $this->verified = SasCitiesConstants::ERROR_INCOHERENT;
      return;
    }

    $query = $this->sqlite->prepare(
      'SELECT COUNT(*) FROM cities WHERE cp <> insee AND cp = ? AND insee = ? AND (label = ? OR lieu_dit = ?)'
    );
    $query->execute([
      $city->get('field_insee')->value,
      $city->get('field_postal_code')->value,
      $normalized_name,
      $normalized_name,
    ]);
    $count = $query->fetchColumn();

    if ($count == 1) {
      $this->verified = SasCitiesConstants::ERROR_CP_INSEE_REVERSE;
      return;
    }

    $doublons = $this->termStorage->getQuery()->accessCheck()
      ->condition('vid', SasCitiesConstants::CITIES_VID)
      ->condition('tid', $city->id(), '<>')
      ->condition('name', $city->getName())
      ->condition('field_postal_code', $city->get('field_postal_code')->value)
      ->condition('field_insee', $city->get('field_insee')->value)
      ->count()
      ->execute();

    if ($doublons > 0) {
      $this->verified = SasCitiesConstants::ERROR_DOUBLON;
      return;
    }

    if ($city->get('field_coordinates')->isEmpty()) {
      $this->verified = SasCitiesConstants::ERROR_MISSING_COORDINATES;
      return;
    }

    if ($city->get('field_region_term')->isEmpty()
      || empty($city->get('field_region_term')->referencedEntities())
      || $city->get('field_department')->isEmpty()
      || empty($city->get('field_department')->referencedEntities())) {
      $this->verified = SasCitiesConstants::ERROR_MISSING_DEPT_REGION;
    }
  }

  /**
   * Update Datanova repository.
   */
  public function updateDatanova() {
    // @phpstan-ignore-next-line
    $datanova = system_retrieve_file(
      SasCitiesConstants::DATANOVA_REMOTE_URI,
      SasCitiesConstants::DATANOVA_LOCAL_URI,
      FALSE,
      FileExists::Replace
    );

    $message = 'Le téléchargement du référentiel Datanova (La Poste) a echoué.';
    $status = MessengerInterface::TYPE_ERROR;
    if ($datanova) {

      $url = $this->fileUrlGenerator->generate(SasCitiesConstants::DATANOVA_LOCAL_URI)->setOption('attributes', ['target' => '_blank']);

      $message = $this->t('Le @link (La Poste) a été téléchargé.', [
        '@link' => Link::fromTextAndUrl('Référentiel Datanova', $url)->toString(),
      ]);
      $status = MessengerInterface::TYPE_STATUS;
    }
    $this->messenger()->addMessage($message, $status);
  }

}
