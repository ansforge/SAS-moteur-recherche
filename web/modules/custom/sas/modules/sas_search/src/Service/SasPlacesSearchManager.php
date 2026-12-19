<?php

declare(strict_types = 1);

namespace Drupal\sas_search\Service;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Search manager specific to consultation places.
 */
final class SasPlacesSearchManager {

  const PLACES_NO_RESULT_MESSAGE = 'Places cannot be found.';

  /**
   * @var \Symfony\Component\HttpFoundation\Request
   */
  private Request $request;

  /**
   * @var \Drupal\sas_search\Service\SasSolrPlacesQueryManager
   */
  private SasSolrPlacesQueryManager $solrPlacesQuery;

  public function __construct(
    RequestStack $request_stack,
    SasSolrPlacesQueryManager $solr_places_query,
  ) {
    $this->request = $request_stack->getCurrentRequest();
    $this->solrPlacesQuery = $solr_places_query;
  }

  /**
   * Query Places search.
   *
   * @return array
   *   List of places OR error message.
   */
  public function makePlacesQuery(): array {
    $error = $this->solrPlacesQuery->checkQueryParameters();
    if (!empty($error)) {
      return $error;
    }

    $this->solrPlacesQuery->buildQuery();
    $query = $this->solrPlacesQuery->buildQuery();
    if (isset($query['error_code'])) {
      return $query;
    }
    $search_places_results = json_decode($this->solrPlacesQuery->executeQuery());

    // Check if result is found.
    return empty($search_places_results->response->docs)
      ? $this->solrPlacesQuery->getErrorResult(
        Response::HTTP_NOT_FOUND,
        self::PLACES_NO_RESULT_MESSAGE
      )
      : $search_places_results->response->docs;

  }

}
