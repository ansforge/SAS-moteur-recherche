<?php

declare(strict_types = 1);

namespace Drupal\sas_snp\Service;

use Drupal\Component\Transliteration\TransliterationInterface;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Logger\LoggerChannelFactoryInterface;
use Drupal\sas_search\Enum\SasSolrQueryConstant;
use Drupal\sas_search\SasSolrQueryBase;
use Drupal\sas_snp\Enum\SasSolrUnavailabilitiesQueryConstant;
use GuzzleHttp\Client;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Class SasSolrUnavailabilitiesQueryManager
 * Sas snp Unavailabilities Manager to build and execute query.
 */
class SasSolrUnavailabilitiesQueryManager extends SasSolrQueryBase {

  public const MANDATORY_PARAMS = [
    'territory_ids',
  ];

  /**
   * @var \Symfony\Component\HttpFoundation\Request|null
   */
  protected ?Request $request;

  /**
   * SasSolrUnavailabilitiesQueryManager constructor.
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
   * @param \Drupal\Component\Transliteration\TransliterationInterface $transliteration
   *   Transliteration service.
   */
  public function __construct(
    Client $http_client,
    ConfigFactoryInterface $config_factory,
    CacheBackendInterface $cache,
    LoggerChannelFactoryInterface $logger_factory,
    RequestStack $request_stack,
    TransliterationInterface $transliteration,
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

  public function buildQuery(array $territoryIds = []): array {
    $this->initQuery();
    $this->setFieldList();
    $this->setFilters($territoryIds);

    return $this->query;
  }

  /**
   * Initialise Solr query for unavailabilities elements.
   */
  protected function initQuery(): void {
    $this->setQuery(SasSolrQueryConstant::BASE_QUERY_PARAMETERS);
    $this->setQueryItem(sprintf('fq=index_id:%s', SasSolrQueryConstant::SOLR_INDEX));
    $this->setQueryItem('q=*:*');

    $pagination = $this->getPagination();
    $this->setQueryItem(sprintf('start=%d', $pagination['offset']));
    $this->setQueryItem(sprintf('rows=%d', $pagination['item_per_page']));
  }

  /**
   * Set solr query places list field.
   */
  protected function setFieldList(): void {
    $field_list = SasSolrUnavailabilitiesQueryConstant::FIELD_SAS_LIST;
    $this->setQueryItem(sprintf("fl=%s", implode(',', $field_list)));
  }

  /**
   * Set filters to find unavailabilites.
   */
  protected function setFilters(array $territoryIds): void {

    if (!empty($territoryIds)) {
      $territoryFilter = implode(' ', $territoryIds);
      $this->setQueryItem(sprintf('fq=sm_sas_territory_ids:(IN %s)', $territoryFilter));
    }

    $currentTimestamp = time();

    $this->setQueryItem(sprintf(
      'fq=(
            bs_sas_vacation:true OR
            (
                its_sas_vacation_slot_start_0:[* TO %d] AND its_sas_vacation_slot_end_0:[%d TO *]
            ) OR (
                its_sas_vacation_slot_start_1:[* TO %d] AND its_sas_vacation_slot_end_1:[%d TO *]
            ) OR (
                its_sas_vacation_slot_start_2:[* TO %d] AND its_sas_vacation_slot_end_2:[%d TO *]
            ) OR
            its_sas_vacation_slot_start_0:[%d TO *] OR
            its_sas_vacation_slot_start_1:[%d TO *] OR
            its_sas_vacation_slot_start_2:[%d TO *]
        )',
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp,
      $currentTimestamp
    ));
  }

}
