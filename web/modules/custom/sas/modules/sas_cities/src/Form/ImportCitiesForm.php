<?php

namespace Drupal\sas_cities\Form;

use Drupal\Component\Render\FormattableMarkup;
use Drupal\Core\Datetime\DateFormatter;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\State\State;
use Drupal\file\FileInterface;
use Drupal\sas_cities\Batch\SasCitiesImportBatch;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Provides a SAS Imports form.
 */
class ImportCitiesForm extends FormBase {

  /**
   * Drupal EntityTypeManager service.
   *
   * @var \Drupal\Core\Entity\EntityTypeManagerInterface
   */
  protected EntityTypeManagerInterface $entityTypeManager;

  /**
   * Drupal State service.
   *
   * @var \Drupal\Core\State\State
   */
  protected State $state;

  /**
   * Drupal date formatter service.
   *
   * @var \Drupal\Core\Datetime\DateFormatter
   */
  protected DateFormatter $dateFormatter;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container) {
    $instance = parent::create($container);
    $instance->entityTypeManager = $container->get('entity_type.manager');
    $instance->state = $container->get('state');
    $instance->dateFormatter = $container->get('date.formatter');

    return $instance;
  }

  /**
   * {@inheritdoc}
   */
  public function getFormId() {
    return 'sas_cities_import';
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state) {

    $form['import'] = [
      '#type' => 'fieldset',
      '#title' => $this->t('Import'),
      '#tree' => FALSE,
    ];

    $form['import']['csv'] = [
      '#type' => 'managed_file',
      '#title' => $this->t('Sélectionner un fichier CSV'),
      '#description' => $this->t('Sélectionner un fichier de villes à importer au format CSV.'),
      '#required' => TRUE,
      '#upload_location' => 'private://sas-import/villes',
      '#upload_validators' => ['file_validate_extensions' => ['csv']],
    ];

    $form['import']['row_per_iteration'] = [
      '#type' => 'number',
      '#title' => $this->t('Nb de lignes par itération.'),
      '#description' => $this->t('Sélectionner un nombre de lignes CSV à importer par itération.'),
      '#required' => TRUE,
      '#max' => 1000,
      '#min' => 0,
      '#default_value' => 100,
    ];

    $form['import']['submit'] = [
      '#type' => 'submit',
      '#value' => $this->t('Importer'),
    ];

    $form['report'] = [
      '#type' => 'fieldset',
      '#title' => $this->t('Statut du dernier import'),
      '#open' => TRUE,
    ];

    $report = $this->state->get('sas_cities_import_report', []);
    $prefix = new FormattableMarkup("<p>Aucun import n'a été effectué</p>", []);
    $report_items = [];
    if (!empty($report)) {
      $last_import = $this->dateFormatter->format($report['time'], 'custom', 'd-m-Y H:i:s');
      $prefix = new FormattableMarkup(
        '<p>Dernier import : @last_import</p><p>Résultat du dernier import :</p>',
        ['@last_import' => $last_import]
      );

      $report_items = [
        $this->t('Nombre total de lignes traitées: <strong>:total</strong>', [
          ':total' => $report['results']['total'],
        ]),
        $this->t('Nombre de lignes invalides:: <strong>:invalid</strong>', [
          ':invalid' => $report['results']['invalid'],
        ]),
        $this->t('Nombre de lignes crées: <strong>:created</strong>', [
          ':created' => $report['results']['created'],
        ]),
        $this->t('Nombre de lignes existante : <strong>:existing</strong> (dont <strong>:updated</strong> mise(s) à jour dans Drupal)', [
          ':existing' => $report['results']['existing'],
          ':updated' => $report['results']['updated'],
        ]),
      ];
    }

    $list = [
      '#theme' => 'item_list',
      '#items' => $report_items,
      '#prefix' => $prefix,
    ];

    $form['report']['status'] = $list;

    return $form;
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state) {
    $values = $form_state->cleanValues()->getValues();
    $file = $this->entityTypeManager->getStorage('file')->load($values['csv'][0]);
    if ($file instanceof FileInterface) {
      $batch = SasCitiesImportBatch::getBatch($file->getFileUri(), $values['row_per_iteration']);
      batch_set($batch->toArray());
    }
    else {
      $this->messenger()->addError("Le fichier spécifié n'existe pas.");
    }

  }

}
