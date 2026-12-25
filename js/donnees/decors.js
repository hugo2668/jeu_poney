// Arbres du bord : x et y correspondent aux bases des anciens troncs.
const ARBRES_DU_BORD = [
  [18, 118, 'arbre_vert'], [296, 112, 'arbre_vert'], [386, 110, 'arbre_rose'], [112, 124, 'arbre_rose'],
  [14, 246, 'arbre_vert'], [388, 252, 'arbre_violet'],
  [18, 374, 'arbre_rose'], [386, 410, 'arbre_violet'],
  [14, 454, 'arbre_vert'], [388, 476, 'arbre_rose'],
  [30, 494, 'arbre_vert'], [40, 586, 'arbre_violet'], [105, 594, 'arbre_rose'],
  [265, 599, 'arbre_vert'], [355, 594, 'arbre_rose']
].map(([x, y, type]) => ({
  type, x, y, largeur: 28,
  empreinte: { gauche: x - 2, droite: x + 3, haut: y - 12, bas: y }
}));

// Troncs espacés de part et d’autre du Chemin du Kiff.
const PINS_DU_KIFF = [
  [-260, 325, 30], [-289, 381, 43], [-306, 299, 40], [-329, 375, 28],
  [-345, 310, 52], [-373, 391, 49], [-389, 320, 36], [-409, 299, 48],
  [-427, 381, 34], [-448, 323, 49], [-469, 418, 43], [-487, 342, 32],
  [-505, 425, 47], [-530, 356, 42], [-550, 449, 34], [-568, 371, 49],
  [-594, 427, 38], [-614, 367, 27]
].map(([x, y, largeur]) => ({
  type: 'arbre_pin_maritime', x, y, largeur,
  empreinte: { gauche: x - largeur * 0.14, droite: x + largeur * 0.14, haut: y - 9, bas: y }
}));

// Les décors posés dans le village : change ou ajoute des lignes ici
// x, y : milieu du bas de l'élément, en pixels dessinés (comme le village)
// Les rangées de bâtiments et les ruelles sont dans lieux/village.js et batiments_images.js
const DECORS = [
  ...ARBRES_DU_BORD,

  // Place centrale : fontaine, lampadaires et bancs
  { type: 'fontaine', x: 200, y: 344 },
  { type: 'lampadaire', x: 180, y: 298 },
  { type: 'lampadaire', x: 220, y: 298 },
  { type: 'lampadaire', x: 140, y: 352 },
  { type: 'lampadaire', x: 260, y: 352 },
  { type: 'banc', x: 168, y: 362 },
  { type: 'banc', x: 232, y: 362 },

  // Rue principale, vers le pont
  { type: 'lampadaire', x: 180, y: 440 },
  { type: 'lampadaire', x: 220, y: 440 },
  { type: 'lampadaire', x: 180, y: 494 },
  { type: 'lampadaire', x: 220, y: 494 },
  { type: 'panneau', x: 222, y: 388 },

  // Pelouses de part et d'autre de la rue, sous le château
  { type: 'buisson_rose', x: 144, y: 226 },
  { type: 'buisson_violet', x: 256, y: 226 },
  { type: 'fleurs_roses', x: 172, y: 272 },
  { type: 'fleurs_violettes', x: 140, y: 280 },
  { type: 'fleurs_blanches', x: 246, y: 292 },

  // Entre la place et la ruelle du bas
  { type: 'sapin', x: 160, y: 426 },
  { type: 'pommier', x: 242, y: 430 },
  { type: 'buisson_vert', x: 160, y: 396 },
  { type: 'buisson_rose', x: 242, y: 398 },
  { type: 'fleurs_violettes', x: 158, y: 450 },
  { type: 'fleurs_roses', x: 244, y: 454 },
  { type: 'boite', x: 262, y: 456 },

  // Au sud de la ruelle du bas : jardins devant la rivière
  { type: 'cloture', x: 48, y: 490 },
  { type: 'cloture', x: 110, y: 490 },
  { type: 'cloture', x: 292, y: 492 },
  { type: 'cloture', x: 352, y: 492 },
  { type: 'buisson_vert', x: 150, y: 488 },
  { type: 'buisson_rose', x: 252, y: 490 },
  { type: 'fleurs_violettes', x: 78, y: 488 },
  { type: 'fleurs_roses', x: 322, y: 492 },
  { type: 'fleurs_blanches', x: 160, y: 500 },
  { type: 'banc', x: 134, y: 504 },

  // Autour de l'étang
  { type: 'fleurs_blanches', x: 330, y: 346 },
  { type: 'buisson_rose', x: 388, y: 347 },

  // Côté ouest de la ruelle du milieu
  { type: 'buisson_violet', x: 30, y: 355 },
  { type: 'fleurs_roses', x: 44, y: 350 },

  ...PINS_DU_KIFF
];
