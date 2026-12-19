# Etape 2 - Exécution de la recherche

- [{Accès à la route de recherche}](../web/modules/custom/sas/modules/sas_search/sas_search.routing.yml#L1)  
>**[Routing] sas_search.search_page** = identifie le controller associé à la route
```yaml
sas_search.search_page:
  path: '/sas/recherche'
  defaults:
    _title: 'Page de recherche SAS'
    _controller: '\Drupal\sas_search\Controller\SasSearchController::build'
  requirements:
    _permission: 'access search'
```

- [{Requête soumise au moteur de recherche}](../web/modules/custom/sas/modules/sas_search/src/Controller/SasSearchController.php#L75)  
>**[Controller] SasSearchController** = traite les paramètres transmis à la requête  
```php
  public function build(Request $request) {
    $parameters = $request->query->all();

    $address = $parameters['loc'] ?? '';
    $suggestedSearch = $this->sasSearchHelper->getSuggestedSearch($parameters['text'] ?? '');
    $showOrphanCpts = !empty($suggestedSearch) && !empty($suggestedSearch['cpts']);

    // If origin parameter provided, it's LRM search.
    if (array_key_exists('origin', $parameters)) {
...
      $address = $this->sasSearchHelper->newLocation($request);
...
    }

    $location = !empty($address) ? $this->geolocationHelper->getPlaceLocation($address) : NULL;

    return [
      'content' => [
        '#type' => 'html_tag',
        '#tag' => 'div',
        '#attributes' => [
          'id' => 'sas-search-wrapper',
        ],
        '#cache' => [
          'max-age' => 0,
        ],
        '#attached' => [
          'library' => [
            'sas_vuejs/search-page',
          ],
          'drupalSettings' => [
            'sas_vuejs' => [
              'parameters' => [
                'location' => $location ? $location->getObject() : NULL,
                'location_status' => !empty($location),
                'location_input' => $address ?? '',
                'maptiler_settings' => $this->entityTypeManager()->getStorage('geocoder_provider')->load('maptiler')->get('configuration'),
                'showOrphanCpts' => $showOrphanCpts,
              ],
            ],
            'sas_environment' => $this->settings->get('sas_environment'),
          ],
        ],
      ],
    ];
  }
```  

Points d'attention :
- La page de résultats n'est plus mise en cache (`max-age` à 0).
- Le contrôleur détermine si la spécialité saisie correspond à une recherche suggérée associée aux CPTS (`showOrphanCpts`). Dans ce cas, les CPTS du territoire sont affichées en fin de liste même si aucun de leurs membres n'a été trouvé (voir [étape 3c](step-3c.md)).
- Pour une recherche émise par un logiciel de régulation médicale (LRM, paramètre `origin`), l'origine (logiciel et SAMU) est journalisée. Si l'adresse transmise est absente ou invalide, l'utilisateur n'est plus redirigé vers la page d'accueil : la page de recherche s'affiche avec un message d'absence de résultat.

La requête de recherche interroge dans un premier temps le service de géolocalisation (basé prioritairement sur [adresse.data.gouv.fr](https://adresse.data.gouv.fr/) et à défaut de réponse sur le service [Mapbox](https://www.mapbox.com/)).  

<img src="./img/step-2.png" height="50%" width="50%" title="Géolocalisation du lieu renseigné" />

- [{Requête de géolocalisation}](../web/modules/custom/sas/modules/sas_geolocation/src/Service/SasGeolocationHelper.php#L39)  
>**[Service] SasGeolocationHelper.getPlaceLocation()** = récupération des coordonnées du lieu saisi  
```php
  public function getPlaceLocation(string $place): ?SasLocation {

    $geoloc_result = $this->apiManager->sas_api(
      'address_localize',
      [
        'query' => [
          'searchValue' => $place,
        ],
      ]
    );

    if (empty($geoloc_result)) {
      return NULL;
    }
    try {
      // Create and return SasLocation object.
      return SasLocation::create($geoloc_result);
    }
    catch (\Exception $exception) {
      return NULL;
    }
  }
```

L'API de géolocalisation retourne un tableau clé-valeur `$geoloc_result` contenant le détail de l'adresse, sa géolocalisation et le rayon de recherche associé (dépendant notamment du département, sa population et du nombre de professionnels de santé par habitant), qui alimente un objet de classe `SasLocation`.<br><br>
Le rayon de recherche a été établi en se basant sur le rapport de l'[Observatoire des Territoires - Densité de l'offre de santé par professionnel](https://www.observatoire-des-territoires.gouv.fr/densite-de-loffre-de-sante-par-professionnel) (base permanente des équipements de 2020 et recensement de population de 2018).  
Les données exploitées sont acessibles via le fichier ci-joint : [ANCT_Densite_Medecins_generalistes_liberaux_2020.ods](./data/ANCT_Densite_Medecins_generalistes_liberaux_2020.ods)<br><br>
A partir de ces données, le rayon minimal permettant d'assurer la présence d'un professionnel de santé dans la zone de recherche correspondante a été calculé. Enfin, une approximation a été réalisée pour déterminer le rayon finalement applicable par département avec pour objectif d'assurer la présence d'au moins 5 professionnels de santé qui in fine disposeraient de créneaux disponibles. Cette valeur constitue le rayon par défaut applicable à un territoire/département, qui reste personnalisable selon les contraintes locales et retours terrain.  
Le fichier correspondant aux zones de recherche applicables en 2025 est accessible via le fichier ci-joint : [SAS_Rayons_zones_de_recherche_2025.ods](./data/SAS_Rayons_zones_de_recherche_2025.ods)<br><br>
A noter enfin que si la zone de recherche est un département, la géolocalisation ne peut aboutir car elle a besoin d'un objet plus précis. Dans ce cas, le barycentre du département est considéré comme le centre de la zone de recherche et le rayon a été déterminé pour inclure tout le département lui-même.  

Le rayon par défaut n'est plus figé une fois la recherche lancée : l'utilisateur peut l'ajuster sur la page de résultats (curseur de 1 à 100 km) ou relancer la recherche sur la zone affichée par la carte. Dans les deux cas, la recherche repart de zéro avec le nouveau centre et le nouveau rayon (voir [étape 3](step-3.md)).  
- [{Objet adresse géolocalisée}](../web/modules/custom/sas/modules/sas_geolocation/src/Model/SasLocation.php#L10)  
>**[Model] SasLocation.create()** = chargement du détail du lieu de recherche géolocalisé dans un objet  
```php
final class SasLocation {
...
  private float $latitude;

  private float $longitude;

  private float $defaultRadius;
...
  private string $type;

  private ?string $inseeCode;
...
  public static function create(array $data): SasLocation {
    $location = new self();
    foreach ($data as $name => $value) {
      $location->$name = $value;
    }
    return $location;
  }
...
}
```  

Le code INSEE `inseeCode` est désormais porté par l'objet géolocalisé : il sert à récupérer les CPTS couvrant la commune recherchée (voir [étape 3](step-3.md)).

La requête de recherche fournit l'ensemble du contexte à l'application VueJS `sas_vuejs/search-page` en charge d'interroger les services permettant de déterminer les prochaines disponibilités des professionnels de santé.  
- [{Application de chargement progressif du résultat}](../web/modules/custom/sas/modules/sas_vuejs/vue-core/src/modules/search-module)  
>**[Module] main.js** = instanciation de l'application VueJS  
>**[Module] App.vue** = template de l'application VueJS, qui monte la page de recherche `pages/search/Search.page.vue`  

```vue
<template>
  <SearchPage />
</template>

<script>
import SearchPage from '@/pages/search/Search.page.vue';

export default {
  name: 'App',
  components: {
    SearchPage,
  },
};
</script>
```

> L'ancienne page `pages/chargement-progressif/Search.page.vue` est toujours présente dans le dépôt, mais elle n'est plus montée par l'application de recherche.

# 
| [Retour à l'accueil](../README.md) | [Page précédente](step-1.md) | [Page suivante](step-3.md) |
