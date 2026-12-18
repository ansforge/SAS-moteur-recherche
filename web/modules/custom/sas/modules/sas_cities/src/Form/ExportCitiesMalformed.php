<?php

namespace Drupal\sas_cities\Form;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Component\Render\FormattableMarkup;
use Drupal\Core\Datetime\DateFormatter;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileUrlGeneratorInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Link;
use Drupal\Core\State\State;
use Drupal\sas_cities\Batch\SasCitiesExportBatch;
use Drupal\sas_cities\Enum\SasCitiesConstants;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Provides a SAS Citites export form.
 */
class ExportCitiesMalformed extends FormBase {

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
   * Drupal File Url generator service.
   *
   * @var \Drupal\Core\File\FileUrlGeneratorInterface
   */
  protected FileUrlGeneratorInterface $fileUrlGenerator;

  /**
   * Drupal time service.
   *
   * @var \Drupal\Component\Datetime\TimeInterface
   */
  protected TimeInterface $time;

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container) {
    $instance = parent::create($container);
    $instance->entityTypeManager = $container->get('entity_type.manager');
    $instance->state = $container->get('state');
    $instance->dateFormatter = $container->get('date.formatter');
    $instance->fileUrlGenerator = $container->get('file_url_generator');
    $instance->time = $container->get('datetime.time');

    return $instance;
  }

  /**
   * {@inheritdoc}
   */
  public function getFormId() {
    return 'sas_cities_export_cities_malformed';
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state) {

    $form['export'] = [
      '#type' => 'fieldset',
      '#title' => $this->t('Export'),
      '#tree' => FALSE,
    ];

    $field_verified_options = SasCitiesConstants::getFieldVerifiedExportOptions();
    $form['export']['field_verified'] = [
      '#type' => 'select',
      '#title' => $this->t('Sélectionner un type de villes à exporter'),
      '#description' => $this->t('Sélectionner un type de villes à exporter au format CSV.'),
      '#required' => TRUE,
      '#options' => $field_verified_options,
    ];

    $form['export']['submit'] = [
      '#type' => 'submit',
      '#value' => $this->t('Exporter'),
    ];

    $report = $this->state->get('sas_cities_export_report', [
      'time' => $this->time->getRequestTime(),
      'files' => [],
    ]);
    $report_title = new FormattableMarkup("<p>Aucun export n'a été effectué</p>", []);
    $export_files = [];
    if (!empty($report)) {
      $last_export = $this->dateFormatter->format($report['time'] ?? time(), 'custom', 'd-m-Y H:i:s');
      $report_title = new FormattableMarkup(
        '<p>Dernier export : @last_export</p>',
        ['@last_export' => $last_export]
      );

      foreach ($report['files'] ?? [] as $id => $file) {
        if (!isset($file['filename'])) {
          continue;
        }

        $file_uri = SasCitiesConstants::EXPORT_DIRECTORY . '/' . $file['filename'];

        $url = $this->fileUrlGenerator->generate($file_uri)->setOption('attributes', ['target' => '_blank']);
        $export_files[] = $this->t('@link : @date', [
          '@date' => $this->dateFormatter->format($file['time'], 'custom', 'd F Y - H:i:s'),
          '@link' => Link::fromTextAndUrl(SasCitiesConstants::getFieldVerifiedLabel($id), $url)->toString(),
        ]);
      }
    }

    $list = [
      '#theme' => 'item_list',
      '#items' => $export_files,
    ];

    $form['report'] = [
      '#type' => 'fieldset',
      '#title' => $report_title,
      'status' => $list,
    ];

    return $form;
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state) {
    $values = $form_state->cleanValues()->getValues();
    $batch = SasCitiesExportBatch::getBatch($values['field_verified']);
    batch_set($batch->toArray());
  }

}
