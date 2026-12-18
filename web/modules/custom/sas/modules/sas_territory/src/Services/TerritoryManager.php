<?php

namespace Drupal\sas_territory\Services;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_api_client\Plugin\ClientEndpointPluginManager;
use Drupal\taxonomy\TermInterface;

/**
 * Class TerritoryManager.
 *
 * Territory term manager.
 *
 * @package Drupal\sas_territory\Services
 */
class TerritoryManager implements TerritoryManagerInterface {

  const string GUID_PATTERN = 'TERRITORY-%s';

  /**
   * @var \Drupal\sas_api_client\Plugin\ClientEndpointPluginManager
   */
  protected ClientEndpointPluginManager $sasApiClientManager;

  /**
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

  public function __construct(
    ClientEndpointPluginManager $sas_api_client_manager,
    EntityTypeManagerInterface $entity_type_manager,
  ) {
    $this->sasApiClientManager = $sas_api_client_manager;
    $this->entityTypeManager = $entity_type_manager;
  }

  /**
   * {@inheritDoc}
   */
  public function synchronizeWithSasApi(TermInterface $term, string $action): ?int {
    if ($term->bundle() !== 'sas_territoire' || !in_array($action, ['create', 'update', 'delete'])) {
      return NULL;
    }

    if ($term->hasField('field_sas_api_id_territory') && !$term->get('field_sas_api_id_territory')->isEmpty()) {
      $sas_api_id = $term->get('field_sas_api_id_territory')->value;
    }

    $options = [];

    $endpoint = sprintf('%s_territory', $action);
    switch ($action) {
      case 'create':
        $options = [
          'body' => [
            'name' => $term->getName(),
          ],
        ];
        break;

      case 'update':
        if (!empty($sas_api_id)) {
          $options = [
            'tokens' => [
              'id' => $sas_api_id,
            ],
            'body' => [
              'name' => $term->getName(),
            ],
          ];
        }
        break;

      case 'delete':
        if (!empty($sas_api_id)) {
          $options = [
            'tokens' => [
              'id' => $sas_api_id,
            ],
          ];
        }
        break;
    }

    if (!empty($endpoint) && !empty($options)) {
      $result = $this->sasApiClientManager->sas_api($endpoint, $options);
      if (!empty($result['id'])) {
        return $result['id'];
      }
    }

    return NULL;
  }

  public function generateGuid(string $term_name): string {
    $territory_part = substr($term_name, 0, '7');
    $territory_part = preg_replace('/[^A-Za-z0-9\-]/', '', $territory_part);
    return sprintf(self::GUID_PATTERN, $territory_part);
  }

  public function isGuidExists(string $guid, int $excluded_tid = NULL): bool {
    $query = $this->entityTypeManager->getStorage('taxonomy_term')->getQuery()
      ->condition('field_sas_territory_guid', $guid);
    if (!empty($excluded_tid)) {
      $query->condition('tid', $excluded_tid, '<>');
    }
    $existing_territories = $query->accessCheck(FALSE)->execute();

    return !empty($existing_territories);
  }

}
