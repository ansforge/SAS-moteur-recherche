<?php

declare(strict_types=1);

namespace Drupal\sas_entity_snp_user\Service;

use Drupal\sas_entity_snp_user\Mapper\PractitionerSettingsMapper;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Search manager specific to PractitionerSettings.
 */
final class SasPractitionerSettingsSearchManager {

  const PRACTITIONER_NO_RESULT_MESSAGE = 'Practitioner cannot be found.';

  /**
   * @var \Symfony\Component\HttpFoundation\Request
   */
  private Request $request;

  /**
   * @var \Drupal\sas_entity_snp_user\Service\SasPractitionerSettingsQueryManager
   */
  private SasPractitionerSettingsQueryManager $solrPractitionerSettingsQuery;

  /**
   * @var \Drupal\sas_entity_snp_user\Mapper\PractitionerSettingsMapper
   */
  private PractitionerSettingsMapper $practitionerSettingsMapper;

  public function __construct(
    RequestStack $request_stack,
    SasPractitionerSettingsQueryManager $solr_practitioner_settings_query,
    PractitionerSettingsMapper $practitioner_settings_mapper,
  ) {
    $this->request = $request_stack->getCurrentRequest();
    $this->solrPractitionerSettingsQuery = $solr_practitioner_settings_query;
    $this->practitionerSettingsMapper = $practitioner_settings_mapper;
  }

  /**
   * Query PractitionerSettings list.
   *
   * @return array
   *   List of Practitioner Settings OR error message.
   */
  public function makePractitionerSettingsQuery($territoryIds): array {
    $error = $this->solrPractitionerSettingsQuery->checkQueryParameters();
    if (!empty($error)) {
      return $error;
    }

    $this->solrPractitionerSettingsQuery->buildQuery($territoryIds);
    $search_practitioner_settings_list = json_decode($this->solrPractitionerSettingsQuery->executeQuery());

    if (empty($search_practitioner_settings_list->response->docs)) {
      return $this->solrPractitionerSettingsQuery->getErrorResult(
        Response::HTTP_NOT_FOUND,
        self::PRACTITIONER_NO_RESULT_MESSAGE
      );
    }

    $result['data'] = $this->practitionerSettingsMapper::mapAll($search_practitioner_settings_list->response->docs);

    $pagination = $this->solrPractitionerSettingsQuery->getPagination();
    $result['infos']['start'] = $pagination['offset'] + 1;
    $result['infos']['page'] = $pagination['page'];
    $result['infos']['length'] = isset($result['data']) ? count($result['data']) : 0;
    $result['infos']['end'] = $pagination['offset'] + $result['infos']['length'];
    $result['infos']['total'] = $search_practitioner_settings_list->response->numFound ?? 0;

    return $result;
  }

}
