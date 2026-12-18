<?php

namespace Drupal\sas_user\Commands;

use Drupal\sas_core\SasCoreService;
use Drupal\sas_user\Import\TestAccounts;
use Drush\Commands\DrushCommands;

/**
 * Provide command to import test accounts.
 */
class AccountsImport extends DrushCommands {

  private const string ACCOUNTS_FILEPATH = __DIR__ . '/../../assets/accounts.json';

  /**
   * @param \Drupal\sas_core\SasCoreService $sasCoreService
   * @param \Drupal\sas_user\Import\TestAccounts $testAccountsImport
   */
  public function __construct(
    private readonly SasCoreService $sasCoreService,
    private readonly TestAccounts $testAccountsImport,
  ) {
    parent::__construct();
  }

  /**
   * Imports Drupal account from account.json file.
   *
   * @command sas_user:accounts:import
   *
   * @usage sas_user:accounts:import
   *   Import account from accounts.json into Drupal.
   */
  public function importAccounts() {
    if (!$this->sasCoreService->isSasContext()) {
      $this->io()->error('This command must be executed from SAS context.');
      return;
    }

    if (!file_exists(self::ACCOUNTS_FILEPATH)) {
      $this->io()->error('No accounts.json file to import.');
      return;
    }

    $accounts_data = json_decode(file_get_contents(self::ACCOUNTS_FILEPATH));
    if (NULL === $accounts_data) {
      $this->io()->error('Error parsing accounts.json file.');
    }

    if ($this->io()->confirm('/!\ DO NOT EXECUTE ON PRODUCTION /!\ Are you sure you want to import test accounts?', FALSE)) {
      $result = $this->testAccountsImport->importAccounts($accounts_data);

      $this->io()->success(sprintf(
        '%d items processed. Success : %d, ignored : %d, failed : %d',
        $result['total'],
        count($result['success']),
        count($result['ignored']),
        count($result['errors'])
      ));
      $this->io()->error([
        ...['Failed accounts :'],
        ...$result['errors'],
      ]);
      $this->io()->warning([
        ...['Ignored accounts :'],
        ...$result['ignored'],
      ]);
      $this->io()->success([
        ...['Successfully imported accounts :'],
        ...$result['success'],
      ]);
    }
    else {
      $this->io()->warning('Import cancelled.');
    }

  }

}
