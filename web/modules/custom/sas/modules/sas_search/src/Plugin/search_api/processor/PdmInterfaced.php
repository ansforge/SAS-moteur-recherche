<?php

namespace Drupal\sas_search\Plugin\search_api\processor;

use Drupal\sas_directory_pages\Entity\ProfessionnelDeSanteSas;
use Drupal\search_api\Datasource\DatasourceInterface;
use Drupal\search_api\Item\ItemInterface;
use Drupal\search_api\Processor\ProcessorProperty;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Add custom properties for the PS interfaced with pdm.
 *
 * @SearchApiProcessor(
 *   id = "pdm_interfaced",
 *   label = @Translation("PDM Interfaced Processor"),
 *   description = @Translation("Add information about the PDM interface."),
 *   stages = {
 *     "add_properties" = 0,
 *   },
 *   locked = true,
 *   hidden = true,
 * )
 */
class PdmInterfaced extends SasProcessorBase {

  /**
   * @var \Drupal\sas_snp\Service\PdmInterfacedHelper
   */
  protected $pdmInterfacedHelper;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition) {
    /** @var static $processor */
    $processor = parent::create($container, $configuration, $plugin_id, $plugin_definition);
    $processor->pdmInterfacedHelper = $container->get('sas_snp.pdm_interfaced_helper');
    return $processor;
  }

  /**
   * {@inheritdoc}
   */
  public function getPropertyDefinitions(DatasourceInterface $datasource = NULL): array {
    $properties = [];

    if (!$datasource) {
      $properties['sas_is_pdm_interfaced'] = new ProcessorProperty([
        'label' => $this->t('SAS - is interfaced PDM'),
        'description' => $this->t('ps is interfaced pdm'),
        'type' => 'boolean',
        'is_list' => FALSE,
        'processor_id' => $this->getPluginId(),
      ]);
      $properties['sas_pdm_list'] = new ProcessorProperty([
        'label' => $this->t('SAS - PDM list'),
        'description' => $this->t('Lists the PDM editor identifiers to the PS'),
        'type' => 'integer',
        'is_list' => TRUE,
        'sanitized' => TRUE,
        'processor_id' => $this->getPluginId(),
      ]);
    }
    return $properties;
  }

  public function addFieldValues(ItemInterface $item) {

    $entity = $item->getOriginalObject()->getEntity();

    if ($entity instanceof ProfessionnelDeSanteSas &&
      $this->snpContentHelper->isSupportSasSnpEntity($entity)) {

      $id_nat = $entity->getNationalIdAsString();
      $pdm_info = $this->pdmInterfacedHelper->getByIdNat($id_nat);

      $bs_sas_is_pdm_interfaced = !empty($pdm_info);
      $fields = $item->getFields();
      $fields_bs_sas_is_pdm_interfaced = $this->getFieldsHelper()->filterForPropertyPath($fields, NULL, 'sas_is_pdm_interfaced');
      if (!empty($fields_bs_sas_is_pdm_interfaced)) {
        $field_bs_sas_is_pdm_interfaced = reset($fields_bs_sas_is_pdm_interfaced);
        $field_bs_sas_is_pdm_interfaced->addValue($bs_sas_is_pdm_interfaced);
      }

      if ($pdm_info) {
        $fields_im_sas_pdm_list = $this->getFieldsHelper()->filterForPropertyPath($fields, NULL, 'sas_pdm_list');
        if (!empty($fields_im_sas_pdm_list)) {
          $field_im_sas_pdm_list = reset($fields_im_sas_pdm_list);
          foreach ($pdm_info as $identifiant) {
            $field_im_sas_pdm_list->addValue($identifiant);
          }
        }
      }
    }
  }

}
