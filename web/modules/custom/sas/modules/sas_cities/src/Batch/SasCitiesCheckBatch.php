<?php

namespace Drupal\sas_cities\Batch;

use Drupal\Core\Batch\BatchBuilder;
use Drupal\Core\Messenger\MessengerInterface;
use Drupal\sas_cities\Enum\SasCitiesConstants;
use Drupal\taxonomy\Entity\Term;

/**
 * Class SasCitiesCheckBatch manages batch operations.
 */
class SasCitiesCheckBatch {

  /**
   * Get a batch operations set to check cities malformed.
   *
   * @return \Drupal\Core\Batch\BatchBuilder
   *   The built batch object.
   */
  public static function getBatch(): BatchBuilder {
    $batch = new BatchBuilder();
    $batch->setTitle(t('Vérification des villes mal-formées'))
      ->setInitMessage(t('Démarrage de la vérification des villes mal-formées, attachez vos ceintures !'))
      ->setErrorMessage(t('Erreur lors de la vérification des villes mal-formées. Call 911...'))
      ->setProgressMessage(t('Processed @current out of @total.<br>Temps écoulé : @elapsed<br>Estimation du temps restant : @estimate'))
      ->setFinishCallback(static::class . '::checkCitiesFinished')
      ->addOperation(static::class . '::checkCities');

    return $batch;
  }

  /**
   * Check cities terms from Datanova repository.
   *
   * @param array $context
   *   Batch context array.
   *
   * @throws \Exception
   */
  public static function checkCities(array &$context) {
    if (!file_exists(SasCitiesConstants::DATANOVA_LOCAL_URI)) {
      \Drupal::messenger()->addWarning("Le fichier référentiel Datanova n'existe pas");
      $context['finished'] = 1;
      return;
    }

    /** @var \Drupal\sas_cities\CitiesCheckInterface $citiesCheckService */
    $citiesCheckService = \Drupal::service('sas_cities.check');
    if (!isset($context['sandbox']['progress'])) {
      $context['results'] = [];
      $context['sandbox']['progress'] = 0;
      $context['sandbox']['max'] = static::getCitiesMalformedTids(TRUE);
      $context['sandbox']['cities'] = static::getCitiesMalformedTids();
    }

    $citiesCheckService->initSqlite(SasCitiesConstants::DATANOVA_LOCAL_URI);
    $cities = array_slice($context['sandbox']['cities'], $context['sandbox']['progress'], 200);
    $cities = Term::loadMultiple($cities);
    foreach ($cities as $city) {
      $citiesCheckService->checkCity($city, $context);
      $context['sandbox']['progress']++;
    }

    $citiesCheckService->unloadSqlite();

    $context['finished'] = 1;

    if ($context['sandbox']['progress'] != $context['sandbox']['max']) {
      $context['message'] = t(
        '@count/@max lignes vérifiées.', [
          '@count' => $context['sandbox']['progress'],
          '@max' => $context['sandbox']['max'],
        ]
      );
      $context['finished'] = $context['sandbox']['progress'] / $context['sandbox']['max'];
    }
  }

  /**
   * Check cities finished batch process.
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
  public static function checkCitiesFinished($success, $results, $operations, string $elapsed) {
    $message = "La vérification des villes a échoué.";
    $type = MessengerInterface::TYPE_ERROR;
    if ($success) {
      $message = "La vérification des villes est terminée.";
      $type = MessengerInterface::TYPE_STATUS;
    }

    \Drupal::messenger()->addMessage($message, $type);
  }

  /**
   * Get all cities terms with filtered by field_verified value.
   *
   * @param bool $countQuery
   *   Flag a count query.
   *
   * @return array|int
   *   Tids array or tids count if count query is TRUE.
   */
  protected static function getCitiesMalformedTids(bool $countQuery = FALSE) {
    $query = \Drupal::entityQuery('taxonomy_term')->accessCheck()
      ->condition('vid', 'cities')
      ->condition('field_verified', SasCitiesConstants::VALIDE, '<>');

    if ($countQuery) {
      $query->count();
    }

    return $query->execute();
  }

}
