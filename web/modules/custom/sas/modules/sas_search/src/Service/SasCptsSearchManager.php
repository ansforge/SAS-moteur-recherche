<?php

declare(strict_types = 1);

namespace Drupal\sas_search\Service;

use Symfony\Component\HttpFoundation\Response;

/**
 * Search manager specific to CPTS.
 */
final class SasCptsSearchManager {

  const CPTS_NO_RESULT_MESSAGE = 'CPTS cannot be found.';

  /**
   * @var \Drupal\sas_search\Service\SasSolrCptsQueryManager
   */
  private SasSolrCptsQueryManager $solrCptsQuery;

  public function __construct(
    SasSolrCptsQueryManager $solr_cpts_query,
  ) {
    $this->solrCptsQuery = $solr_cpts_query;
  }

  /**
   * Query Cpts search.
   *
   * @return array
   *   List of places for Cpts OR error message.
   */
  public function makeCptsQuery(): array {
    $error = $this->solrCptsQuery->checkQueryParameters();
    if (!empty($error)) {
      return $error;
    }

    $this->solrCptsQuery->buildQuery();
    $search_cpts_results = json_decode($this->solrCptsQuery->executeQuery());

    if (empty($search_cpts_results->response->docs)) {
      return $this->solrCptsQuery->getErrorResult(
        Response::HTTP_NOT_FOUND,
        self::CPTS_NO_RESULT_MESSAGE
      );
    }
    return $search_cpts_results->response->docs;
  }

}
