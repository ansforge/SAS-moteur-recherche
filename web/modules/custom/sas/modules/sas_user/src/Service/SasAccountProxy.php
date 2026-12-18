<?php

declare(strict_types=1);

namespace Drupal\sas_user\Service;

use Drupal\Core\Session\AccountProxy;
use Drupal\Core\Url;
use Drupal\sas_core\SasCoreServiceInterface;
use Drupal\sas_keycloak\Service\SasKeycloakAuthenticate;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Contracts\EventDispatcher\EventDispatcherInterface;

/**
 * SAS AccountProxy override.
 */
class SasAccountProxy extends AccountProxy {

  /**
   * SAS Core service.
   *
   * @var \Drupal\sas_core\SasCoreServiceInterface
   */
  protected SasCoreServiceInterface $sasCoreService;

  /**
   * The Keycloak authentication service.
   *
   * @var \Drupal\sas_keycloak\Service\SasKeycloakAuthenticate
   */
  protected SasKeycloakAuthenticate $keycloakAuth;

  /**
   * The request stack.
   *
   * @var \Symfony\Component\HttpFoundation\RequestStack
   */
  protected RequestStack $requestStack;

  /**
   * SasAccountProxy constructor.
   *
   * @param \Symfony\Contracts\EventDispatcher\EventDispatcherInterface $eventDispatcher
   *   The event dispatcher service.
   * @param \Drupal\sas_core\SasCoreServiceInterface $sasCoreService
   *   SAS Core service.
   */
  public function __construct(
    EventDispatcherInterface $eventDispatcher,
    SasCoreServiceInterface $sasCoreService,
    SasKeycloakAuthenticate $keycloakAuth,
    RequestStack $request_stack,
  ) {
    parent::__construct($eventDispatcher);

    $this->sasCoreService = $sasCoreService;
    $this->keycloakAuth = $keycloakAuth;
    $this->requestStack = $request_stack;
  }

  /**
   * {@inheritDoc}
   */
  public function isAuthenticated(): bool {
    if (!$this->sasCoreService->isSasContext() || in_array('sas_drupal_api', $this->getAccount()->getRoles())) {
      return parent::isAuthenticated();
    }

    $isAuthenticated = $this->keycloakAuth->isUserAuthenticate($this->requestStack->getCurrentRequest());
    $this->synchronizeDrupalAuthentication($isAuthenticated);

    return $isAuthenticated;
  }

  private function synchronizeDrupalAuthentication(bool $isAuthenticated): void {
    $user_info = $this->keycloakAuth->getUserInfoFromToken($this->requestStack->getCurrentRequest());
    $account = $this->keycloakAuth->getDrupalAccount($this->requestStack->getCurrentRequest());

    /** @var \Drupal\sas_keycloak\Service\SasKeycloakPscSessionInterface $sas_keycloak_psc_user */
    $sas_keycloak_psc_user = \Drupal::service('sas_keycloak.psc_user');

    if ($isAuthenticated) {
      if (empty($account)) {
        if (!$sas_keycloak_psc_user->isValid()) {
          $sas_keycloak_psc_user->initUser([
            'sub' => $user_info['sub'] ?? '',
            'id' => substr($user_info['psc_subject_name_id'], 1),
            'id_type' => substr($user_info['psc_subject_name_id'], 0, 1),
            'firstname' => $user_info['given_name'] ?? '',
            'lastname' => $user_info['family_name'] ?? '',
            'email' => $user_info['email'] ?? '',
            'name' => !empty($user_info['given_name']) && !empty($user_info['family_name'])
              ? $user_info['given_name'] . ' ' . $user_info['family_name']
              : '',
            'reload' => FALSE,
          ]);
        }
        return;
      }
      // Drupal operation requires double verification.
      if (!parent::isAuthenticated() && parent::isAnonymous()) {
        user_login_finalize($account);
      }
    }
    else {
      if (parent::isAuthenticated()) {
        user_logout();
        $redirect = Url::fromRoute('<front>')->toString();
        $response = new RedirectResponse($redirect);
        $response->send();
      }
      if ($sas_keycloak_psc_user->isValid()) {
        $sas_keycloak_psc_user->logout();
        $redirect = Url::fromRoute('<front>')->toString();
        $response = new RedirectResponse($redirect);
        $response->send();
      }
    }

  }

}
