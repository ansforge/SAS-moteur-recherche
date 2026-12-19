<?php

declare(strict_types=1);

namespace Drupal\sas_user;

use Drupal\sas_user\Enum\EffectorNationalId;

/**
 * Practitioners National ID helpers.
 */
trait EffectorNationalIdTrait {

  /**
   * Discover National ID prefix.
   *
   * @param string $nationalId
   *   National ID without prefix.
   *
   * @return int|null
   *   Prefix corresponding to given national ID. Null if not found.
   */
  public function discoverNationalIdPrefix(string $nationalId): ?int {
    foreach (EffectorNationalId::getNationalIdRegexAndPrefixes() as $prefix => $regexp) {
      if (preg_match(pattern: $regexp, subject: $nationalId)) {
        return $prefix;
      }
    }

    return NULL;

  }

  /**
   * Try to get national ID with its corresponding prefix.
   *
   * @param string $nationalId
   *   National ID without prefix.
   *
   * @return string|null
   *   National ID with the prefix. NULL if prefix not discovered.
   */
  public function getNationalIdWithPrefix(string $nationalId): ?string {
    $nationalIdPrefix = $this->discoverNationalIdPrefix($nationalId);

    if (NULL === $nationalIdPrefix) {
      return NULL;
    }

    return sprintf('%s%s', $nationalIdPrefix, $nationalId);
  }

}
