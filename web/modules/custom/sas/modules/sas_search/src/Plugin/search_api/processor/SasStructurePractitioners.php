<?php

namespace Drupal\sas_search\Plugin\search_api\processor;

use Drupal\sas_directory_pages\Entity\HealthInstitutionSas;
use Drupal\sas_structure\Service\CptsHelper;
use Drupal\sas_structure\Service\StructureHelper;
use Drupal\search_api\Datasource\DatasourceInterface;
use Drupal\search_api\Item\ItemInterface;
use Drupal\search_api\Processor\ProcessorProperty;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Sas structure practitioners processor.
 *
 * @SearchApiProcessor(
 *   id = "sas_structure_practitioners",
 *   label = @Translation("SAS structure practitioner processor."),
 *   description = @Translation("Manage indexation of structure practitioners data."),
 *   stages = {
 *     "add_properties" = 0,
 *   },
 *   locked = true,
 *   hidden = true,
 * )
 */
class SasStructurePractitioners extends SasProcessorBase {

  /**
   * @var \Drupal\sas_structure\Service\StructureHelper|null
   */
  private ?StructureHelper $structureHelper;

  /**
   * @var \Drupal\sas_structure\Service\CptsHelper|null
   */
  private ?CptsHelper $cptsHelper;

  public static function create(
    ContainerInterface $container,
    array $configuration,
    $plugin_id,
    $plugin_definition,
  ) {
    /** @var static $processor */
    $processor = parent::create($container, $configuration, $plugin_id, $plugin_definition);
    $processor->structureHelper = $container->get('sas_structure.helper');
    $processor->cptsHelper = $container->get('sas_structure.cpts_helper');

    return $processor;
  }

  /**
   * {@inheritdoc}
   */
  public function getPropertyDefinitions(DatasourceInterface $datasource = NULL) {
    $properties = [];

    if (!$datasource) {
      $properties['sas_structure_practitioner_count'] = new ProcessorProperty([
        'label' => $this->t('SAS - Structure practitioner count (CPTS)'),
        'description' => $this->t('Property to store practitioner count linked to the structure (CPTS).'),
        'type' => 'integer',
        'is_list' => FALSE,
        'processor_id' => $this->getPluginId(),
      ]);
    }

    return $properties;
  }

  /**
   * {@inheritdoc}
   */
  public function addFieldValues(ItemInterface $item) {
    $entity = $item->getOriginalObject()->getEntity();

    // Only for node CPTS of type Health_institution.
    if (!$entity instanceof HealthInstitutionSas || !$this->structureHelper->isCpts($entity)) {
      return;
    }

    if (!$entity->hasField('field_identifiant_finess') && $entity->get('field_identifiant_finess')->isEmpty()) {
      return;
    }

    $finess = $entity->get('field_identifiant_finess')->value;
    if (empty($finess)) {
      return;
    }
    $practitioners = $this->cptsHelper->getUserDataForCpts($finess);

    $fields = $item->getFields();
    $practitioner_count_field = $this->getFieldsHelper()->filterForPropertyPath(
      $fields,
      NULL,
      'sas_structure_practitioner_count'
    );
    $practitioner_count_field = reset($practitioner_count_field);
    $practitioner_count_field->addValue(count($practitioners));
  }

}
