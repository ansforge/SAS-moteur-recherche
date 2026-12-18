<?php

namespace Drupal\sas_cities\Batch;

use Drupal\Core\Batch\BatchBuilder;
use Drupal\Core\Messenger\MessengerInterface;

/**
 * Class SasCitiesBatch manages batch operations.
 */
class SasCitiesImportBatch {

  /**
   * Get a batch operations set to import cities from csv file.
   *
   * @param string $filename
   *   The csv filename to import.
   *
   * @return \Drupal\Core\Batch\BatchBuilder
   *   The built batch object.
   */
  public static function getBatch(string $filename, int $row_per_iteration): BatchBuilder {
    $batch = new BatchBuilder();
    $batch->setTitle(t('Import des villes'))
      ->setInitMessage(t("Démarrage de l'import des villes, attachez vos ceintures !"))
      ->setErrorMessage(t("Erreur lors de l'import des villes. Call 911..."))
      ->setProgressMessage(t('Processed @current out of @total.<br>Temps écoulé : @elapsed<br>Estimation du temps restant : @estimate'))
      ->setFinishCallback(static::class . '::importCitiesFinished')
      ->addOperation(static::class . '::importCities', [$filename, $row_per_iteration]);

    return $batch;
  }

  /**
   * Import ville terms from CSV file.
   *
   * @param string $filename
   *   The filename uri.
   * @param string $row_per_iteration
   *   The nb of rows per batch iteration.
   * @param array $context
   *   Batch context array.
   *
   * @SuppressWarnings(PHPMD.MissingImport)
   */
  public static function importCities(string $filename, int $row_per_iteration, array &$context) {
    $fp = new \SplFileObject($filename, 'r');
    $fp->setFlags(\SplFileObject::READ_CSV | \SplFileObject::READ_AHEAD | \SplFileObject::SKIP_EMPTY | \SplFileObject::DROP_NEW_LINE);
    $fp->setCsvControl(';');
    if (!isset($context['sandbox']['progress'])) {
      $context['results'] = [];
      $context['results']['filename'] = $filename;
      $context['sandbox']['progress'] = 0;
      $context['results']['import'] = [
        'total' => 0,
        'created' => 0,
        'existing' => 0,
        'updated' => 0,
        'invalid' => 0,
        'error' => 0,
      ];
      $context['sandbox']['max'] = iterator_count($fp) - 1;
      if ($context['sandbox']['max'] < 0) {
        $context['sandbox']['max'] = 0;
      }
      $fp->seek(0);
    }
    else {
      $fp->seek($context['sandbox']['progress']);
    }

    $i = 0;

    while (!$fp->eof() && $i < $row_per_iteration) {
      $context['results']['import']['total']++;
      $context['sandbox']['progress']++;
      $i++;
      $row = $fp->fgetcsv(';');
      \Drupal::service('sas_cities.importer')->importRow($row, $context['results']);
    }

    unset($fp);

    $context['finished'] = 1;

    if ($context['sandbox']['progress'] != $context['sandbox']['max']) {
      $context['message'] = t(
        '@count/@max lignes importées.', [
          '@count' => $context['sandbox']['progress'],
          '@max' => $context['sandbox']['max'],
        ]
      );
      $context['finished'] = $context['sandbox']['progress'] / $context['sandbox']['max'];
    }
  }

  /**
   * Import cities finished batch process.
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
  public static function importCitiesFinished($success, $results, $operations, string $elapsed) {
    $message = "L'import des villes est terminé.";
    $type = MessengerInterface::TYPE_STATUS;
    if (!$success) {
      $message = "L'import des villes a échoué.";
      $type = MessengerInterface::TYPE_ERROR;
    }

    if (!empty($results['filename'])) {
      $files = \Drupal::entityTypeManager()
        ->getStorage('file')
        ->loadByProperties([
          'uri' => $results['filename'],
        ]);

      foreach ($files as $file) {
        $file->delete();
      }
    }

    $report = [
      'time' => \Drupal::time()->getRequestTime(),
      'results' => $results['import'],
    ];
    // Save import reporting.
    \Drupal::state()->set('sas_cities_import_report', $report);

    \Drupal::messenger()->addMessage($message, $type);
  }

}
