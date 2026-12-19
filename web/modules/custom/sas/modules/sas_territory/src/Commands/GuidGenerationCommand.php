<?php

namespace Drupal\sas_territory\Commands;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\sas_core\SasCoreService;
use Drupal\sas_territory\Services\TerritoryManagerInterface;
use Drush\Commands\DrushCommands;

/**
 * Class GuidGenerationCommand.
 *
 * Provide a Drush command to generate new GUID for territories.
 *
 * @package Drupal\sas_territory\Commands
 */
class GuidGenerationCommand extends DrushCommands {

  public function __construct(
    private readonly SasCoreService $sasCoreService,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly TerritoryManagerInterface $territoryManager,
  ) {
    parent::__construct();
  }

  /**
   * Drush command to generate GUID for each territory.
   *
   * @command sas_territory:generate-guid
   * @usage sas_territory:generate-guid
   */
  public function generateGuids() {
    if (!$this->sasCoreService->isSasContext()) {
      $this->io()->error('This command must be executed from SAS context.');
      return;
    }

    /** @var \Drupal\taxonomy\TermInterface[] $terms */
    $terms = $this->entityTypeManager->getStorage('taxonomy_term')->loadByProperties(['vid' => 'sas_territoire']);
    if (!empty($terms)) {
      $countTerm = count($terms);
      $counter = $new = $error = 0;
      foreach ($terms as $term) {
        if ($term->get('field_sas_territory_guid')->isEmpty()) {
          $guid = $this->territoryManager->generateGuid($term->getName());
          if ($this->territoryManager->isGuidExists($guid)) {
            $this->io()->error(sprintf('Guid "%s" already exists.', $guid));
            $error++;
            continue;
          }
          $term->set('field_sas_territory_guid', $guid);
          $term->save();
          $new++;
        }
        $counter++;
        $this->io()->writeln('Territoires traités : ' . $counter . '/' . $countTerm);
      }
      if ($error === 0) {
        $this->io()->success(sprintf(
          'Guids generated successfully. Total : %d, New GUID : %d, Existing GUID : %d',
          $counter,
          $new,
          $counter - $new
        ));
      }
      else {
        $this->io()->error(sprintf(
          'Guids generated successfully. Total : %d, New GUID : %d, Existing GUID : %d, Errors : %d',
          $counter,
          $new,
          $counter - ($new + $error),
          $error
        ));
      }
    }
    else {
      $this->io->info('Aucun territoire à synchroniser.');
    }
  }

}
