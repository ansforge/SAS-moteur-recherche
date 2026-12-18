<?php

namespace Drupal\sas_snp\Model;

/**
 * Represents the Unavailability entity.
 */
class Unavailability implements \JsonSerializable {

  /**
   * @var string
   */
  private string $type;

  /**
   * @var array
   */
  private array $dates = [];

  /**
   * @var string
   */
  private string $title;

  /**
   * @var string
   */
  private string $rpps;

  /**
   * @var array
   */
  private array $specialities = [];

  /**
   * @var string
   */
  private string $location;

  /**
   * @var array
   */
  private array $territoryLabels = [];

  /**
   * @var array
   */
  private array $territoryIds = [];

  /**
   * @param array $data
   * @return Unavailability
   */
  public static function create(array $data): Unavailability {
    $unavailability = new self();
    foreach ($data as $name => $value) {
      $unavailability->$name = $value;
    }
    return $unavailability;
  }

  /**
   * @return string
   */
  public function getType(): string {
    return $this->type;
  }

  /**
   * @return array
   */
  public function getDates(): array {
    return $this->dates;
  }

  /**
   * @return string
   */
  public function getTitle(): string {
    return $this->title;
  }

  /**
   * @return string
   */
  public function getRpps(): string {
    return $this->rpps;
  }

  /**
   * @return array
   */
  public function getspecialities(): array {
    return $this->specialities;
  }

  /**
   * @return string
   */
  public function getlocation(): string {
    return $this->location;
  }

  /**
   * @param string $type
   */
  public function setType(string $type): void {
    $this->type = $type;
  }

  /**
   * @param array $dates
   */
  public function setDates(array $dates): void {
    $this->dates = $dates;
  }

  /**
   * @param string $title
   */
  public function setTitle(string $title): void {
    $this->title = $title;
  }

  /**
   * @param string $rpps
   */
  public function setRpps(string $rpps): void {
    $this->rpps = $rpps;
  }

  /**
   * @param array $specialities
   */
  public function setspecialities(array $specialities): void {
    $this->specialities = $specialities;
  }

  /**
   * @param string $location
   */
  public function setLocation(string $location): void {
    $this->location = $location;
  }

  /**
   * @return array
   */
  public function getTerritoryLabels(): array {
    return $this->territoryLabels;
  }

  /**
   * @param array $territoryLabels
   */
  public function setTerritoryLabels(array $territoryLabels): void {
    $this->territoryLabels = $territoryLabels;
  }

  /**
   * @return array
   */
  public function getTerritoryIds(): array {
    return $this->territoryIds;
  }

  /**
   * @param array $territoryIds
   */
  public function setTerritoryIds(array $territoryIds): void {
    $this->territoryIds = $territoryIds;
  }

  /**
   * Specify data which should be serialized to JSON.
   */
  public function jsonSerialize(): mixed {
    return get_object_vars($this);
  }

}
