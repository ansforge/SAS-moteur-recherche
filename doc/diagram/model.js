/*
 * Modèle du logigramme de l'algorithme de recherche SAS.
 *
 * Coordonnées : centre (x, y) et dimensions (w, h) de chaque bloc, en pixels.
 * Texte : "\n" force un retour à la ligne ; [[...]] marque un passage surligné dans les vignettes.
 * Types : start | end (arrondi), box (rectangle), dia (losange), small (petit losange OUI/NON), note (encadré pointillé).
 *
 * Régénération : node doc/diagram/build.js
 */
(function (root) {
  const nodes = [
    // Etape 1 - Saisie
    { id: 'S0', type: 'start', x: 560, y: 40, w: 200, h: 60, text: 'Utilisateur lance une recherche SAS' },
    { id: 'D1', type: 'dia', x: 560, y: 190, w: 230, h: 130, text: "L'utilisateur a renseigné les champs [spécialité] ET [localisation] ?" },
    { id: 'oui1', type: 'small', x: 560, y: 310, w: 64, h: 50, text: 'OUI' },
    { id: 'non1', type: 'small', x: 790, y: 310, w: 64, h: 50, text: 'NON' },
    { id: 'ASK', type: 'box', x: 1000, y: 190, w: 220, h: 90, text: "La recherche ne se lance pas.\nL'utilisateur est invité à renseigner les champs [spécialité] ET [localisation]" },

    // Etape 2 - Géolocalisation
    { id: 'B_ADR', type: 'box', x: 560, y: 420, w: 260, h: 70, text: "La [localisation] est soumise à l'API adresse.data.gouv.fr pour géolocalisation" },
    { id: 'D_ADR', type: 'dia', x: 560, y: 560, w: 240, h: 130, text: "L'API adresse.data.gouv.fr géolocalise la [localisation] ?" },
    { id: 'oui_adr', type: 'small', x: 560, y: 690, w: 64, h: 50, text: 'OUI' },
    { id: 'non_adr', type: 'small', x: 760, y: 560, w: 64, h: 50, text: 'NON' },
    { id: 'B_MB', type: 'box', x: 980, y: 560, w: 220, h: 70, text: "La [localisation] est soumise à l'API Mapbox pour géolocalisation" },
    { id: 'D_MB', type: 'dia', x: 980, y: 700, w: 220, h: 120, text: "L'API Mapbox géolocalise la [localisation] ?" },
    { id: 'oui_mb', type: 'small', x: 870, y: 830, w: 64, h: 50, text: 'OUI' },
    { id: 'non_mb', type: 'small', x: 1090, y: 830, w: 64, h: 50, text: 'NON' },
    { id: 'FAIL', type: 'end', x: 1090, y: 960, w: 220, h: 110, text: "[[La page de recherche affiche un message]] indiquant qu'aucun résultat ne correspond à la [localisation] renseignée (aucune géolocalisation identifiable)" },

    // Etape 3 - Initialisation
    { id: 'INIT', type: 'box', x: 560, y: 1020, w: 300, h: 90, text: "[[Initialisation de la page de recherche]] : configuration, jeton d'accès à l'agrégateur, [[liste des CPTS couvrant la commune recherchée]] (code INSEE)" },
    { id: 'D_LRM', type: 'dia', x: 560, y: 1170, w: 240, h: 130, text: 'Recherche émise par un LRM avec médecin traitant ?' },
    { id: 'oui_lrm', type: 'small', x: 780, y: 1170, w: 64, h: 50, text: 'OUI' },
    { id: 'PD', type: 'box', x: 990, y: 1170, w: 240, h: 100, text: 'Le médecin traitant et ses créneaux sont récupérés en premier : il est [[affiché en tête des résultats]], même hors du périmètre' },
    { id: 'non_lrm', type: 'small', x: 560, y: 1300, w: 64, h: 50, text: 'NON' },

    // Etape 3a - Offre de soins
    { id: 'NOTE', type: 'note', x: 200, y: 1420, w: 240, h: 110, text: "L'utilisateur modifie le [[rayon (1 à 100 km)]] ou relance la recherche sur la zone affichée par la carte : la recherche repart de cette étape" },
    { id: 'PERIM', type: 'box', x: 560, y: 1420, w: 300, h: 100, text: "L'index Solr est interrogé [[par pages de 100 résultats]] avec la [spécialité] et le périmètre de recherche (point central et rayon), qui dépend du département du point géolocalisé" },
    { id: 'D_DEP', type: 'dia', x: 560, y: 1570, w: 240, h: 120, text: "L'objet géolocalisé est un département ?" },
    { id: 'non_dep', type: 'small', x: 450, y: 1680, w: 64, h: 50, text: 'NON' },
    { id: 'oui_dep', type: 'small', x: 670, y: 1680, w: 64, h: 50, text: 'OUI' },
    { id: 'DENS', type: 'box', x: 300, y: 1800, w: 260, h: 90, text: 'Le rayon de la zone de recherche est défini selon la densité de médecins par km² du département rattaché. Plus la densité est faible, plus le rayon est élevé' },
    { id: 'DEP', type: 'box', x: 820, y: 1800, w: 260, h: 90, text: "Le centre de la zone de recherche est le barycentre du département. Le rayon est défini pour inclure l'ensemble du département" },
    { id: 'D_ADDR', type: 'dia', x: 300, y: 1950, w: 220, h: 120, text: "L'objet géolocalisé est une adresse ?" },
    { id: 'non_addr', type: 'small', x: 480, y: 1950, w: 64, h: 50, text: 'NON' },
    { id: 'oui_addr', type: 'small', x: 300, y: 2070, w: 64, h: 50, text: 'OUI' },
    { id: 'SORT_D', type: 'box', x: 300, y: 2175, w: 300, h: 120, text: "L'offre de soins correspondant à la zone de recherche ET à la [spécialité] est renvoyée, ordonnée :\n1. par offre de soins participant au SAS en priorité\n[[2. par distance croissante]] depuis le point central" },
    { id: 'SORT_R', type: 'box', x: 820, y: 2175, w: 300, h: 120, text: "L'offre de soins correspondant à la zone de recherche ET à la [spécialité] est renvoyée, ordonnée :\n- par offre de soins participant au SAS en priorité\n- [[dans un ordre aléatoire]]" },
    { id: 'SPLIT', type: 'box', x: 560, y: 2350, w: 300, h: 70, text: 'Chaque page de 100 offres de soins est séparée en [[4 sous-listes de 25 éléments]]' },
    { id: 'LOOP', type: 'box', x: 560, y: 2470, w: 280, h: 60, text: 'Pour chaque sous-liste n (25 éléments)' },

    // Etape 3b - Disponibilités
    { id: 'APIS', type: 'box', x: 560, y: 2610, w: 340, h: 110, text: "Les créneaux disponibles (J, J+1, J+2) sont demandés [[en parallèle]] :\n- à l'agenda SAS (solution de prise de rendez-vous désactivée ou non interfacée)\n- à l'agrégateur, par identifiant national\n- à l'agrégateur SOS Médecins, par SIRET" },
    { id: 'MATCH', type: 'box', x: 560, y: 2760, w: 340, h: 90, text: "Les créneaux sont rapprochés des offres de soins. Un lieu de consultation de l'agrégateur absent de l'index donne une [[nouvelle carte]]" },
    { id: 'SORTLOT', type: 'box', x: 560, y: 2915, w: 340, h: 120, text: "[[Les cartes de la sous-liste sont ordonnées]] :\n1. avec créneaux, participant au SAS\n2. avec créneaux, non participant\n3. sans créneau, participant au SAS\n4. sans créneau, non participant\npuis par distance si la [localisation] est une adresse" },

    // Etape 3c - Filtrage et affichage
    { id: 'EXCL', type: 'box', x: 560, y: 3075, w: 340, h: 80, text: '[[Sont exclues]] les cartes situées hors du rayon de recherche (sauf médecin traitant) et les MSP ne participant pas au SAS' },
    { id: 'CPTS', type: 'box', x: 560, y: 3200, w: 340, h: 70, text: "La carte d'une CPTS du territoire est [[insérée avant la première carte]] de l'un de ses membres" },
    { id: 'ADD', type: 'box', x: 560, y: 3320, w: 340, h: 70, text: 'Les cartes sont ajoutées aux résultats, [[y compris celles sans créneau disponible]]' },
    { id: 'D_LVL', type: 'dia', x: 560, y: 3470, w: 230, h: 120, text: 'Niveau de recherche sélectionné ?' },
    { id: 'lvl1', type: 'small', x: 330, y: 3585, w: 96, h: 50, text: 'Niveau 1' },
    { id: 'lvl2', type: 'small', x: 790, y: 3585, w: 96, h: 50, text: 'Niveau 2' },
    { id: 'L1', type: 'box', x: 330, y: 3720, w: 300, h: 100, text: 'Sont affichées les offres de soins [[disposant de créneaux disponibles]], le médecin traitant et les cartes CPTS / MSP' },
    { id: 'L2', type: 'box', x: 790, y: 3720, w: 300, h: 100, text: 'Sont affichées les offres de soins [[acceptant des patients en sus de leurs disponibilités]] ou disposant d\'une place de marché, et les cartes CPTS / MSP' },
    { id: 'D_10', type: 'dia', x: 560, y: 3930, w: 290, h: 140, text: '[[Au moins 10 offres de soins]] affichables (page courante et page suivante) ?' },
    { id: 'oui10', type: 'small', x: 360, y: 4055, w: 64, h: 50, text: 'OUI' },
    { id: 'non10', type: 'small', x: 760, y: 4055, w: 64, h: 50, text: 'NON' },
    { id: 'END1', type: 'end', x: 360, y: 4200, w: 300, h: 110, text: "La liste est affichée par pages de 5 cartes, dans l'ordre des sous-listes.\nLa recherche est [[suspendue]] ; elle reprend au changement de page, de niveau ou de filtre" },
    { id: 'D_MORE', type: 'dia', x: 760, y: 4200, w: 260, h: 130, text: "Reste-t-il des sous-listes ou des pages de l'index à traiter ?" },
    { id: 'oui_more', type: 'small', x: 950, y: 4200, w: 64, h: 50, text: 'OUI' },
    { id: 'NEXT', type: 'box', x: 1100, y: 4200, w: 200, h: 100, text: "La recherche de disponibilité reprend pour la sous-liste [[n + 1]] (ou la page suivante de l'index)" },
    { id: 'non_more', type: 'small', x: 760, y: 4310, w: 64, h: 50, text: 'NON' },
    { id: 'END2', type: 'end', x: 760, y: 4440, w: 320, h: 110, text: "[[Fin de la recherche]] : les résultats affichables sont présentés. En niveau 1, l'utilisateur est invité à consulter le niveau 2. Sans résultat, un message l'indique" },
  ];

  // Flèches : liste de points ; arrow:false pour un segment de jonction ; dashed pour une interaction utilisateur
  const edges = [
    { pts: [[560, 70], [560, 125]] },
    { pts: [[560, 255], [560, 285]] },
    { pts: [[560, 270], [790, 270], [790, 285]] },
    { pts: [[822, 310], [1000, 310], [1000, 235]] },
    { pts: [[890, 190], [675, 190]] },
    { pts: [[560, 335], [560, 385]] },
    { pts: [[560, 455], [560, 495]] },
    { pts: [[560, 625], [560, 665]] },
    { pts: [[680, 560], [728, 560]] },
    { pts: [[792, 560], [870, 560]] },
    { pts: [[980, 595], [980, 640]] },
    { pts: [[980, 760], [980, 790], [870, 790], [870, 805]] },
    { pts: [[980, 790], [1090, 790], [1090, 805]], arrow: true },
    { pts: [[1090, 855], [1090, 905]] },
    { pts: [[870, 855], [870, 1020], [710, 1020]] },
    { pts: [[560, 715], [560, 975]] },
    { pts: [[560, 1065], [560, 1105]] },
    { pts: [[680, 1170], [748, 1170]] },
    { pts: [[812, 1170], [870, 1170]] },
    { pts: [[560, 1235], [560, 1275]] },
    { pts: [[560, 1325], [560, 1370]] },
    { pts: [[990, 1220], [990, 1420], [710, 1420]] },
    { pts: [[320, 1420], [410, 1420]], dashed: true },
    { pts: [[560, 1470], [560, 1510]] },
    { pts: [[560, 1630], [560, 1650], [450, 1650], [450, 1655]] },
    { pts: [[560, 1650], [670, 1650], [670, 1655]] },
    { pts: [[450, 1705], [450, 1730], [300, 1730], [300, 1755]] },
    { pts: [[670, 1705], [670, 1730], [820, 1730], [820, 1755]] },
    { pts: [[300, 1845], [300, 1890]] },
    { pts: [[410, 1950], [448, 1950]] },
    { pts: [[512, 1950], [820, 1950]], arrow: false },
    { pts: [[820, 1845], [820, 2115]] },
    { pts: [[300, 2010], [300, 2045]] },
    { pts: [[300, 2095], [300, 2115]] },
    { pts: [[300, 2235], [300, 2270], [820, 2270]], arrow: false },
    { pts: [[820, 2235], [820, 2270]], arrow: false },
    { pts: [[560, 2270], [560, 2315]] },
    { pts: [[560, 2385], [560, 2440]] },
    { pts: [[560, 2500], [560, 2555]] },
    { pts: [[560, 2665], [560, 2715]] },
    { pts: [[560, 2805], [560, 2855]] },
    { pts: [[560, 2975], [560, 3035]] },
    { pts: [[560, 3115], [560, 3165]] },
    { pts: [[560, 3235], [560, 3285]] },
    { pts: [[560, 3355], [560, 3410]] },
    { pts: [[560, 3530], [560, 3550], [330, 3550], [330, 3560]] },
    { pts: [[560, 3550], [790, 3550], [790, 3560]] },
    { pts: [[330, 3610], [330, 3670]] },
    { pts: [[790, 3610], [790, 3670]] },
    { pts: [[330, 3770], [330, 3810], [790, 3810]], arrow: false },
    { pts: [[790, 3770], [790, 3810]], arrow: false },
    { pts: [[560, 3810], [560, 3860]] },
    { pts: [[560, 4000], [560, 4025], [360, 4025], [360, 4030]] },
    { pts: [[560, 4025], [760, 4025], [760, 4030]] },
    { pts: [[360, 4080], [360, 4145]] },
    { pts: [[760, 4080], [760, 4135]] },
    { pts: [[890, 4200], [918, 4200]] },
    { pts: [[982, 4200], [1000, 4200]] },
    { pts: [[1100, 4150], [1100, 2470], [700, 2470]] },
    { pts: [[760, 4265], [760, 4285]] },
    { pts: [[760, 4335], [760, 4385]] },
  ];

  /*
   * Vignettes de la documentation :
   *   zone (x, y, w, h), blocs surlignés (hl),
   *   loupes : centre (cx, cy), diamètre du verre (cd), rotation en degrés (rot, 0 par défaut : manche vers le bas
   *   à gauche). La loupe est dessinée sous le texte, qui reste lisible.
   */
  const crops = [
    { name: 'step-1', x: 300, y: 0, w: 860, h: 440, hl: [], loupes: [{ cx: 560, cy: 190, cd: 260 }] },
    { name: 'step-2', x: 420, y: 380, w: 800, h: 800, hl: ['FAIL'], loupes: [{ cx: 1090, cy: 960, cd: 300 }] },
    { name: 'step-3', x: 210, y: 860, w: 700, h: 470, hl: ['INIT'], loupes: [{ cx: 560, cy: 1020, cd: 380 }] },
    { name: 'step-3a-1', x: 60, y: 1100, w: 1100, h: 620, hl: ['PD', 'PERIM', 'NOTE'], loupes: [{ cx: 560, cy: 1420, cd: 380 }] },
    { name: 'step-3a-2', x: 100, y: 2010, w: 920, h: 460, hl: ['SORT_D', 'SORT_R'], loupes: [{ cx: 300, cy: 2175, cd: 370 }, { cx: 820, cy: 2175, cd: 370 }] },
    { name: 'step-3a-3', x: 230, y: 2220, w: 700, h: 420, hl: ['SPLIT'], loupes: [{ cx: 560, cy: 2350, cd: 370 }] },
    { name: 'step-3b-1', x: 180, y: 2420, w: 760, h: 610, hl: ['APIS', 'MATCH'], loupes: [{ cx: 560, cy: 2685, cd: 480 }] },
    { name: 'step-3b-2', x: 190, y: 2780, w: 740, h: 450, hl: ['SORTLOT'], loupes: [{ cx: 560, cy: 2915, cd: 420 }] },
    { name: 'step-3c-1', x: 180, y: 2960, w: 760, h: 580, hl: ['EXCL', 'CPTS', 'ADD'], loupes: [{ cx: 560, cy: 3200, cd: 480 }] },
    { name: 'step-3c-2', x: 100, y: 3400, w: 940, h: 600, hl: ['L1', 'L2'], loupes: [{ cx: 330, cy: 3720, cd: 370 }, { cx: 790, cy: 3720, cd: 370 }] },
    { name: 'step-3c-3', x: 180, y: 3780, w: 1040, h: 740, hl: ['D_10', 'END1', 'NEXT', 'END2'], loupes: [{ cx: 560, cy: 3930, cd: 300, rot: 90 }] },
  ];

  const MODEL = { width: 1220, height: 4520, nodes, edges, crops };
  if (typeof module !== 'undefined' && module.exports) module.exports = MODEL;
  else root.MODEL = MODEL;
})(this);
