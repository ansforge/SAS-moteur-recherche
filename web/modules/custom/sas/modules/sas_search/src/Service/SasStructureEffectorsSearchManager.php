<?php

declare(strict_types=1);

namespace Drupal\sas_search\Service;

use Symfony\Component\HttpFoundation\Response;

/**
 * Search manager for stucture practitioners.
 */
class SasStructureEffectorsSearchManager {

  const NO_RESULT_MESSAGE = 'Effectors cannot be found.';

  /**
   * @var \Drupal\sas_search\Service\SasSolrStructureEffectorsQueryManager
   */
  private SasSolrStructureEffectorsQueryManager $solrStructureEffectorQuery;

  public function __construct(
    SasSolrStructureEffectorsQueryManager $solr_structure_effector_query,
  ) {
    $this->solrStructureEffectorQuery = $solr_structure_effector_query;
  }

  /**
   * Query Cpts search.
   *
   * @return array
   *   List of places for Cpts OR error message.
   */
  public function makeEffectorsQuery(string $structure_type): array {
    $this->solrStructureEffectorQuery->setStructureType($structure_type);

    // Check query parameters.
    $error = $this->solrStructureEffectorQuery->checkQueryParameters();
    if (!empty($error)) {
      return $error;
    }

    $this->solrStructureEffectorQuery->buildQuery();
    $effectors_results = json_decode($this->solrStructureEffectorQuery->executeQuery());

    if (empty($effectors_results->response->docs)) {
      return $this->solrStructureEffectorQuery->getErrorResult(
        Response::HTTP_NOT_FOUND,
        self::NO_RESULT_MESSAGE
      );
    }

    $result['data'] = $effectors_results->response->docs;
    $pagination = $this->solrStructureEffectorQuery->getPagination();
    $result['infos']['start'] = $pagination['offset'] + 1;
    $result['infos']['page'] = $pagination['page'];
    $result['infos']['length'] = $effectors_results->response->numFound ?? 0;
    $result['infos']['end'] = $pagination['offset'] + $result['infos']['length'];

    return $result;
  }

}
