<?php

declare(strict_types = 1);

namespace Drupal\sas_structure\Plugin\rest\resource;

use Drupal\sas_structure\Service\SosDoctorsPractionnersHelper;
use Drupal\sas_user\Plugin\rest\resource\SasUserDataResourceBase;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Provides a resource for SOS Doctors Practitioners.
 *
 * @RestResource(
 *   id = "sos_doctors_practitioners",
 *   label = @Translation("SAS Structure SOS Doctors - Practitioners List"),
 *   uri_paths = {
 *     "canonical" = "sas/api/drupal/sos-doctors/effectors"
 *   }
 * )
 */
class SosDoctorsPractitioners extends SasUserDataResourceBase {

  /**
   * @var \Drupal\sas_structure\Service\SosDoctorsPractionnersHelper
   */
  private SosDoctorsPractionnersHelper $sosDoctorsPractionnersHelper;

  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    array $serializer_formats,
    LoggerInterface $logger,
    SosDoctorsPractionnersHelper $sosDoctorsPractionnersHelper,
  ) {
    parent::__construct($configuration, $plugin_id, $plugin_definition,
      $serializer_formats, $logger);
    $this->sosDoctorsPractionnersHelper = $sosDoctorsPractionnersHelper;
  }

  public static function create(
    ContainerInterface $container,
    array $configuration,
    $plugin_id,
    $plugin_definition,
  ) {
    return new static(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $container->getParameter('serializer.formats'),
      $container->get('logger.factory')->get('rest'),
      $container->get('sas_structure.sos_doctors_practionners_helper')
    );
  }

  /**
   * Responds to entity GET requests.
   *
   * @param \Symfony\Component\HttpFoundation\Request $request
   *   Current request.
   *
   * @return \Symfony\Component\HttpFoundation\JsonResponse
   *   Returns user data.
   */
  public function get(Request $request): JsonResponse {
    $siret = $request->get('siret');
    if (empty($siret)) {
      return new JsonResponse(['error' => 'No SIRET number provided.'], Response::HTTP_BAD_REQUEST);
    }

    $data = $this->sosDoctorsPractionnersHelper->getEffectorByAssociation($siret);

    $statusCode = Response::HTTP_OK;
    $responseContent = $data;

    return new JsonResponse($responseContent, $statusCode);
  }

}
