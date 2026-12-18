<?php

namespace Drupal\sas_search\Service;

use Drupal\Component\Transliteration\TransliterationInterface;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Logger\LoggerChannelFactoryInterface;
use Drupal\sas_search\Enum\SasSolrQueryConstant;
use Drupal\sas_search\SasSolrQueryBase;
use Drupal\sas_snp\Enum\SnpConstant;
use Drupal\sas_structure\Enum\StructureConstant;
use GuzzleHttp\Client;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\HttpFoundation\Response;

/**
 * Class SasSolrPlacesQueryManager
 * Sas search Places Manager to build and execute query.
 *
 * @package Drupal\sas_search\Service
 */
class SasSolrPlacesQueryManager extends SasSolrQueryBase {

  public const MANDATORY_PARAMS = [
    'id_type',
    'id',
  ];

  /**
   * @var \Symfony\Component\HttpFoundation\Request|null
   */
  protected ?Request $request;

  /**
   * @var array|null
   */
  protected ?array $errors = NULL;

  /**
   * SasSolrPlacesQueryManager constructor.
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

  /**
   * Build solr query parameters.
   *
   * @return array
   *   List of all query parameters to pass to solr.
   */
  public function buildQuery(): array {
    $this->initQuery();
    $this->setFieldList();
    $this->setFilters();

    if ($this->errors !== NULL) {
      return $this->errors;
    }

    return $this->query;
  }

  /**
   * Initialise solr query Places with base elements.
   */
  protected function initQuery(): void {
    $this->setQuery(SasSolrQueryConstant::BASE_QUERY_PARAMETERS);
    $this->setQueryItem(sprintf('fq=index_id:%s', SasSolrQueryConstant::SOLR_INDEX));
    $this->setQueryItem('q=*:*');
    $this->setQueryItem('rows=50');
  }

  /**
   * Set solr query places list field.
   */
  protected function setFieldList(): void {
    $field_list = array_merge(
      SasSolrQueryConstant::FIELD_SAS_LIST,
      SasSolrQueryConstant::FIELD_BASE_LIST
    );
    $this->setQueryItem(sprintf("fl=%s", implode(',', $field_list)));
  }

  /**
   * Set filters to find places by id type and id.
   */
  protected function setFilters(): void {
    $idType = $this->request->get('id_type');
    $id = $this->request->get('id');
    $establishment_type = $this->request->get('establishment_type');

    $term_establishment = match ($establishment_type) {
      StructureConstant::STRUCTURE_TYPE_CDS => implode('" OR "', StructureConstant::STRUCTURE_CDS_TERMS),
      StructureConstant::STRUCTURE_TYPE_MSP => implode('" OR "', StructureConstant::STRUCTURE_MSP_TERMS),
      StructureConstant::STRUCTURE_TYPE_CPTS => implode('" OR "', StructureConstant::STRUCTURE_CPTS_TERM),
      StructureConstant::STRUCTURE_TYPE_SOS_MEDECIN => StructureConstant::SOS_MEDECIN_TERM,
      default => NULL
    };

    if (empty($idType) || empty($id)) {
      $this->errors = $this->getErrorResult(
        Response::HTTP_BAD_REQUEST,
        'id_type and id settings are mandatory.'
      );
      return;
    }

    // Determine the Solr field based on id_type using match.
    $field_name = match ($idType) {
      SnpConstant::RPPS => 'ss_field_identifiant_rpps',
      SnpConstant::ADELI => 'ss_field_personne_adeli_num',
      StructureConstant::ID_TYPE_SIRET => 'ss_field_identif_siret',
      StructureConstant::ID_TYPE_FINESS => 'ss_field_identifiant_finess',
      default => $this->getErrorResult(
        Response::HTTP_BAD_REQUEST,
        sprintf('Invalid id_type: %s', $idType)
      ),
    };

    if (isset($field_name['error_code'])) {
      $this->errors = $field_name;
    }
    else {
      $this->setQueryItem(sprintf('fq=%s:%s', $field_name, $id));
      if ($term_establishment) {
        $this->setQueryItem(sprintf('fq=tm_X3b_und_establishment_type_names:("%s")', $term_establishment));
      }
    }
  }

}
