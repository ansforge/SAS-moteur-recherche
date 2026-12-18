<?php

namespace Drupal\sas_entity_snp_user\Service;

use Drupal\Component\Transliteration\TransliterationInterface;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Logger\LoggerChannelFactoryInterface;
use Drupal\sas_entity_snp_user\Enum\SasSolrPractitionerSettingsQueryConstant;
use Drupal\sas_search\Enum\SasSolrQueryConstant;
use Drupal\sas_search\SasSolrQueryBase;
use Drupal\sas_structure\Enum\StructureConstant;
use GuzzleHttp\Client;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Class SasPractitionerSettingsQueryManager
 * Sas PractitionerSetting Manager to build and execute query.
 *
 * @package Drupal\sas_entity_snp_user\Service
 *
 * @SuppressWarnings("CPD-START")
 */
class SasPractitionerSettingsQueryManager extends SasSolrQueryBase {

  public const MANDATORY_PARAMS = [
    'territory_ids',
  ];

  /**
   * @var \Symfony\Component\HttpFoundation\Request|null
   */
  protected ?Request $request;

  /**
   * SasPractitionerSettingsQueryManager constructor.
   *
   * @param \GuzzleHttp\Client $http_client
   *   Http Client service.
   * @param \Drupal\Core\Config\ConfigFactoryInterface $config_factory
   *   Config factory service.
   * @param \Drupal\Core\Cache\CacheBackendInterface $cache
   *   Caches service.
   * @param \Drupal\Core\Logger\LoggerChannelFactoryInterface $logger_factory
   *   Logger factory service.
   * @param \Symfony\Component\HttpFoundation\RequestStack $request_stack
   *   Request stack service.
   */
  public function __construct(
    Client $http_client,
    ConfigFactoryInterface $config_factory,
    CacheBackendInterface $cache,
    LoggerChannelFactoryInterface $logger_factory,
    TransliterationInterface $transliteration,
    RequestStack $request_stack,
  ) {
    parent::__construct(
      http_client: $http_client,
      config_factory: $config_factory,
      cache: $cache,
      logger_factory: $logger_factory,
      transliteration: $transliteration,
      request_stack: $request_stack
    );
  }

  /**
   * {@inheritDoc}
   */
  public function buildQuery(array $territoryIds = []): array {
    $this->initQuery();
    $this->setFilters($territoryIds);
    $this->setFieldList();

    return $this->query;
  }

  /**
   * Initialise solr query Practitioner settings with base elements.
   */
  protected function initQuery(): void {
    $this->setQuery(SasSolrQueryConstant::BASE_QUERY_PARAMETERS);
    $this->setQueryItem(sprintf('fq=index_id:%s', SasSolrQueryConstant::SOLR_INDEX));
    $this->setQueryItem('q=*:*');
    $this->setQueryItem('sort=its_sas_settings_update desc');

    $pagination = $this->getPagination();
    $this->setQueryItem(sprintf('start=%d', $pagination['offset']));
    $this->setQueryItem(sprintf('rows=%d', $pagination['item_per_page']));
  }

  /**
   * Set filters to find Practitioner sas participation code by territory id.
   */
  protected function setFilters(array $territory): void {
    $territoryIds = implode(' ', $territory);

    $this->setQueryItem(sprintf('fq=sm_sas_territory_ids:(IN %s)', $territoryIds));
    $this->setQueryItem(sprintf('fq=(bs_sas_participation:%b)', TRUE));
    $this->setQueryItem('fq=-its_sas_participation_via:4');
    $this->setQueryItem(sprintf('fq=-tm_X3b_und_establishment_type_names:("%s")', implode('" OR "', StructureConstant::STRUCTURE_MSP_TERMS)));
  }

  /**
   * Set solr query Practitioner settings list field.
   */
  protected function setFieldList(): void {
    $field_list = SasSolrPractitionerSettingsQueryConstant::FIELD_SAS_LIST;
    $this->setQueryItem(sprintf("fl=%s", implode(',', $field_list)));
  }

}
