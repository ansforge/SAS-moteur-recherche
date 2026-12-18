<?php

namespace Drupal\sas_entity_snp_user\Model;

/**
 * Class PractitionerSettings.
 *
 * Model Represents Model to manage item into the PractitionerSettings list.
 *
 * @package Drupal\sas_entity_snp_user\Model
 *
 * @SuppressWarnings(PHPMD)
 */
class PractitionerSettings implements \JsonSerializable {

  /**
   * @var string
   */
  private string $title;

  /**
   * @var string
   */
  private string $fistName;

  /**
   * @var string
   */
  private string $lastName;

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
   * @var bool
   */
  private bool $isInterfaced;

  /**
   * @var bool
   */
  private bool $editorDisabled;

  /**
   * @var int
   */
  private int $participationVia;

  /**
   * @var string
   */
  private string $practitionerStructureId;

  /**
   * @var string
   */
  private string $practitionerSettingsUpdate;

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
   *
   * @return PractitionerSettings
   */
  public static function create(array $data): PractitionerSettings {
    $practitionerSettings = new self();
    foreach ($data as $name => $value) {
      $practitionerSettings->$name = $value;
    }
    return $practitionerSettings;
  }

  /**
   * @return string
   */
  public function getTitle(): string {
    return $this->title;
  }

  /**
   * @param string $title
   *
   * @return void
   */
  public function setTitle(string $title): void {
    $this->title = $title;
  }

  /**
   * @return string
   */
  public function getFistName(): string {
    return $this->fistName;
  }

  /**
   * @param string $fistName
   *
   * @return void
   */
  public function setFistName(string $fistName): void {
    $this->fistName = $fistName;
  }

  /**
   * @return string
   */
  public function getLastName(): string {
    return $this->lastName;
  }

  /**
   * @param string $lastName
   *
   * @return void
   */
  public function setLastName(string $lastName): void {
    $this->lastName = $lastName;
  }

  /**
   * @return string
   */
  public function getRpps(): string {
    return $this->rpps;
  }

  /**
   * @param string $rpps
   *
   * @return void
   */
  public function setRpps(string $rpps): void {
    $this->rpps = $rpps;
  }

  /**
   * @return array
   */
  public function getSpecialities(): array {
    return $this->specialities;
  }

  /**
   * @param array $specialities
   *
   * @return void
   */
  public function setSpecialities(array $specialities): void {
    $this->specialities = $specialities;
  }

  /**
   * @return string
   */
  public function getLocation(): string {
    return $this->location;
  }

  /**
   * @param string $location
   *
   * @return void
   */
  public function setLocation(string $location): void {
    $this->location = $location;
  }

  /**
   * @return bool
   */
  public function getIsInterfaced(): bool {
    return $this->isInterfaced;
  }

  /**
   * @param bool $isInterfaced
   *
   * @return void
   */
  public function setIsInterfaced(bool $isInterfaced): void {
    $this->isInterfaced = $isInterfaced;
  }

  /**
   * @return bool
   */
  public function getEditorDisabled(): bool {
    return $this->editorDisabled;
  }

  /**
   * @param bool $editorDisabled
   *
   * @return void
   */
  public function setEditorDisabled(bool $editorDisabled): void {
    $this->editorDisabled = $editorDisabled;
  }

  /**
   * @return int
   */
  public function getParticipationVia(): int {
    return $this->participationVia;
  }

  /**
   * @param int $participationVia
   *
   * @return void
   */
  public function setParticipationVia(int $participationVia): void {
    $this->participationVia = $participationVia;
  }

  /**
   * @return string
   */
  public function getPractitionerStructureId(): string {
    return $this->practitionerStructureId;
  }

  /**
   * @param string $practitionerStructureId
   *
   * @return void
   */
  public function setPractitionerStructureId(string $practitionerStructureId): void {
    $this->practitionerStructureId = $practitionerStructureId;
  }

  /**
   * @return string
   */
  public function getPractitionerSettingsUpdate(): string {
    return $this->practitionerSettingsUpdate;
  }

  /**
   * @param string $practitionerSettingsUpdate
   *
   * @return void
   */
  public function setPractitionerSettingsUpdate(string $practitionerSettingsUpdate): void {
    $this->practitionerSettingsUpdate = $practitionerSettingsUpdate;
  }

  /**
   * @return array
   */
  public function getTerritoryLabels(): array {
    return $this->territoryLabels;
  }

  /**
   * @param array $territoryLabels
   *
   * @return void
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
   *
   * @return void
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
