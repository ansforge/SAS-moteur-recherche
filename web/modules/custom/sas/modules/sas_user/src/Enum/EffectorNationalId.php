<?php

declare(strict_types=1);

namespace Drupal\sas_user\Enum;

/**
 * Practitioner national id referential.
 */
final class EffectorNationalId {

  const RPPS_PREFIX = 8;

  const RPPS_PATTERN_WITHOUT_PREFIX = '/^[0-9]{11}$/';

  const ADELI_PREFIX = 0;

  const ADELI_PATTERN_WITHOUT_PREFIX = '/^[a-zA-Z0-9]{9}$/';

  public static function getNationalIdRegexAndPrefixes(): array {
    return [
      self::ADELI_PREFIX => self::ADELI_PATTERN_WITHOUT_PREFIX,
      self::RPPS_PREFIX => self::RPPS_PATTERN_WITHOUT_PREFIX,
    ];
  }

}
