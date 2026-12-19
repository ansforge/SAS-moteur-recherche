<?php

declare(strict_types = 1);

namespace Drupal\sas_snp\Service;

use Drupal\sas_snp\Mapper\UnavailabilityMapper;
use Symfony\Component\HttpFoundation\Response;

/**
 * Solr Unavailability Manager.
 */
final class SasSolrUnavailabilitiesManager {

  public const UNAVAILABILITIES_NO_RESULT_MESSAGE = 'No unavailabilities found for the given territories.';

  /**
   * @var \Drupal\sas_snp\Service\SasSolrUnavailabilitiesQueryManager
   */
  private SasSolrUnavailabilitiesQueryManager $solrUnavailabilitiesQuery;

  /**
   * @var \Drupal\sas_snp\Mapper\UnavailabilityMapper
   */
  private UnavailabilityMapper $unavailabilityMapper;

  /**
   * @param \Drupal\sas_snp\Service\SasSolrUnavailabilitiesQueryManager $solr_unavailabilities_query
   * @param \Drupal\sas_snp\Mapper\UnavailabilityMapper $unavailability_mapper
   */
  public function __construct(
    SasSolrUnavailabilitiesQueryManager $solr_unavailabilities_query,
    UnavailabilityMapper $unavailability_mapper,
  ) {
    $this->solrUnavailabilitiesQuery = $solr_unavailabilities_query;
    $this->unavailabilityMapper = $unavailability_mapper;
  }

  /**
   * Query unavailabilities search.
   *
   * @return array
   *   List of unavailabilities OR error message.
   */
  public function makeUnavailabilitiesQuery(array $territoryIds = []): array {
    $result = [];
    $error = $this->solrUnavailabilitiesQuery->checkQueryParameters();
    if (!empty($error)) {
      return $error;
    }

    // Build the Solr query.
    $query = $this->solrUnavailabilitiesQuery->buildQuery($territoryIds);
    if (isset($query['error_code'])) {
      return $query;
    }

    $response = $this->solrUnavailabilitiesQuery->executeQuery();
    // Decode the JSON response from Solr.
    $search_unavailabilities_results = json_decode($response);

    // Check if there are any results. If not, return error message.
    // Otherwise, map the Solr documents to Unavailability instances and return them.
    if (empty($search_unavailabilities_results->response->docs)) {
      $result = $this->solrUnavailabilitiesQuery->getErrorResult(
        Response::HTTP_NOT_FOUND,
        self::UNAVAILABILITIES_NO_RESULT_MESSAGE
      );
    }
    else {
      // Mapping Solr documents to Unavailability instances.
      $mappedResults = $this->unavailabilityMapper::mapAll($search_unavailabilities_results->response->docs);
      // Prepare the result array.
      $result['unavailabilities'] = $mappedResults;

      // Get pagination information.
      $pagination = $this->solrUnavailabilitiesQuery->getPagination();
      $result['infos']['start'] = $pagination['offset'] + 1;
      $result['infos']['page'] = $pagination['page'];
      $result['infos']['length'] = isset($search_unavailabilities_results->response->docs)
        ? count($search_unavailabilities_results->response->docs)
        : 0;
      $result['infos']['end'] = $pagination['offset'] + $result['infos']['length'];
      $result['infos']['total'] = $search_unavailabilities_results->response->numFound ?? 0;

    }
    return $result;

  }

}
