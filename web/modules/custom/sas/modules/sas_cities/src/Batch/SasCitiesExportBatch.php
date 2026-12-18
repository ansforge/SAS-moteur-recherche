<?php

namespace Drupal\sas_cities\Batch;

use Drupal\Core\Batch\BatchBuilder;
use Drupal\Core\Link;
use Drupal\Core\Messenger\MessengerInterface;
use Drupal\sas_cities\Enum\SasCitiesConstants;
use Drupal\taxonomy\Entity\Term;

/**
 * Class SasCitiesExportBatch manages batch operations.
 */
class SasCitiesExportBatch {

  /**
   * Get a batch operations set to export cities malformed.
   *
   * @param string $field_verified
   *   The field_verified type value.
   *
   * @return \Drupal\Core\Batch\BatchBuilder
   *   The built batch object.
   */
  public static function getBatch(string $field_verified): BatchBuilder {
    $batch = new BatchBuilder();
    $batch->setTitle(t('Export des villes mal-formées'))
      ->setInitMessage(t("Démarrage de l'export des villes mal-formées, attachez vos ceintures !"))
      ->setErrorMessage(t("Erreur lors de l'export des villes mal-formées. Call 911..."))
      ->setProgressMessage(t('Processed @current out of @total.<br>Temps écoulé : @elapsed<br>Estimation du temps restant : @estimate'))
      ->setFinishCallback(static::class . '::exportCitiesFinished')
      ->addOperation(static::class . '::exportCities', [$field_verified]);

    return $batch;
  }

  /**
   * Import ville terms from CSV file.
   *
   * @param string $field_verified
   *   The field_verified type value.
   * @param array $context
   *   Batch context array.
   *
   * @SuppressWarnings(PHPMD.MissingImport)
   */
  public static function exportCities(string $field_verified, array &$context) {
    $alias_cleaner = \Drupal::service('pathauto.alias_cleaner');
    $filename = t('export-cities-malformed-@type.csv', [
      '@type' => $alias_cleaner->cleanString(SasCitiesConstants::getFieldVerifiedLabel($field_verified)),
    ])->__toString();

    $mode = 'a+';
    if (!isset($context['sandbox']['progress'])) {
      $mode = 'w';
      $context['results'] = [];
      $context['results']['verified_type'] = $field_verified;
      $context['results']['filename'] = $filename;
      $context['sandbox']['progress'] = 0;
      $context['sandbox']['max'] = static::getCitiesMalformedTids($field_verified, TRUE);
    }
    $fp = fopen(SasCitiesConstants::EXPORT_DIRECTORY . '/' . $filename, $mode);
    $cities = array_values(static::getCitiesMalformedTids($field_verified, FALSE, $context['sandbox']['progress'], 100));
    $cities = Term::loadMultiple($cities);
    foreach ($cities as $city) {
      $context['sandbox']['progress']++;
      fputcsv($fp,
        [
          $city->id(),
          $city->getName(),
        ],
        ';'
      );
    }

    fclose($fp);

    $context['finished'] = 1;

    if ($context['sandbox']['progress'] != $context['sandbox']['max']) {
      $context['message'] = t(
        '@count/@max lignes exportées.', [
          '@count' => $context['sandbox']['progress'],
          '@max' => $context['sandbox']['max'],
        ]
      );
      $context['finished'] = $context['sandbox']['progress'] / $context['sandbox']['max'];
    }
  }

  /**
   * Export cities finished batch process.
   *
   * Callback for batch_set().
   *
   * This callback may be specified in a batch to perform clean-up operations, or
   * to analyze the results of the batch operations.
   *
   * @param $success
   *   A boolean indicating whether the batch has completed successfully.
   * @param $results
   *   The value set in $context['results'] by callback_batch_operation().
   * @param $operations
   *   If $success is FALSE, contains the operations that remained unprocessed.
   * @param string $elapsed
   *   A string representing the elapsed time for the batch process, e.g.,
   *   '1 min 30 secs'.
   *
   * @SuppressWarnings(PHPMD.UnusedFormalParameter)
   */
  public static function exportCitiesFinished($success, $results, $operations, string $elapsed) {
    $message = "L'export des villes a échoué.";
    $type = MessengerInterface::TYPE_ERROR;
    if ($success && $results['filename']) {
      $report = \Drupal::state()->get('sas_cities_export_report', [
        'time' => \Drupal::time()->getRequestTime(),
        'files' => [],
      ]);

      $report['time'] = \Drupal::time()->getRequestTime();
      $report['files'][$results['verified_type']] = [
        'time' => \Drupal::time()->getRequestTime(),
        'filename' => $results['filename'],
      ];
      \Drupal::state()->set('sas_cities_export_report', $report);
      /** @var \Drupal\Core\File\FileUrlGeneratorInterface $fileUrlGenerator */
      $fileUrlGenerator = \Drupal::service('file_url_generator');
      $file_uri = SasCitiesConstants::EXPORT_DIRECTORY . '/' . $results['filename'];
      $url = $fileUrlGenerator->generate($file_uri)->setOption('attributes', ['target' => '_blank']);
      $message = t("L'export des villes est terminé. Le fichier d'export @file_link a été généré.", [
        '@file_link' => Link::fromTextAndUrl($results['filename'], $url)->toString(),
      ]);
      $type = MessengerInterface::TYPE_STATUS;
    }

    \Drupal::messenger()->addMessage($message, $type);
  }

  /**
   * Get all cities terms with filtered by field_verified value.
   *
   * @param string $field_verified
   *   The verified type value.
   * @param bool $countQuery
   *   Flag a count query.
   * @param int $offset
   *   The query offset.
   * @param int $limit
   *   The query limit.
   *
   * @return array|int
   *   Tids array or tids count if count query is TRUE.
   */
  protected static function getCitiesMalformedTids(string $field_verified, bool $countQuery = FALSE, int $offset = 0, int $limit = 100) {
    $query = \Drupal::entityQuery('taxonomy_term')->accessCheck()
      ->condition('vid', 'cities')
      ->condition('field_verified', $field_verified);

    if ($countQuery) {
      $query->count();
    }
    else {
      $query->range($offset, $limit);
    }

    return $query->execute();
  }

}
