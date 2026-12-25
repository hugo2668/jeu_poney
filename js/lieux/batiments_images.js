// Bâtiments en images : emplacement, taille, porte et collisions
// Ils sont rangés en 3 rangées, chacune avec sa ruelle devant les portes (voir village.js) :
//   haut : aérodrome (et château)  |  milieu : maison rose, magasin  |  bas : danse, maison fleurie
// x, y    : milieu du bas du bâtiment, en pixels dessinés (comme village.js)
// largeur : largeur du bâtiment sur la carte (la hauteur suit les proportions)
// cadre   : partie utile du PNG, sans le vide autour [x, y, largeur, hauteur]
// porte   : place de la porte dans la largeur (0 = à gauche, 1 = à droite)
const BATIMENTS = [
  {
    cle: 'chateau', fichier: 'assets/batiments/chateau.png',
    x: 200, y: 188, largeur: 156, cadre: [102, 10, 1052, 1236], porte: 0.5,
    profondeurSolide: 27, decalagePorte: 0, rayonPorte: 18,
    action: 'chateau', libelle: 'Parler au gardien'
  },
  {
    cle: 'aerodrome', fichier: 'assets/aerodrome.png',
    x: 344, y: 188, largeur: 112, cadre: [35, 180, 1186, 880], porte: 0.5,
    enseigne: { texte: 'Aérodrome', x: 0.5, y: 0.64, bois: '#285454', liseret: '#a9d2b3' },
    action: 'aerodrome', libelle: 'Voir les départs'
  },
  {
    cle: 'maison_rose', fichier: 'assets/batiments/maison_rose.png',
    x: 82, y: 315, largeur: 100, cadre: [192, 225, 869, 851], porte: 0.5,
    enseigne: { texte: 'Lemoineau Boulangerie', x: 0.5, y: 0.51, bois: '#704854', liseret: '#e6ad83' },
    action: 'boulangerie', libelle: 'Entrer dans la boulangerie'
  },
  {
    cle: 'magasin', fichier: 'assets/batiments/magasin_vetements.png',
    x: 318, y: 315, largeur: 108, cadre: [52, 70, 1150, 1118], porte: 0.27,
    enseigne: { texte: 'Zebra', x: 0.66, y: 0.58, bois: '#643950', liseret: '#e6a4c0' },
    action: 'zebra', libelle: 'Entrer chez Zebra'
  },
  {
    // L'image avec les notes de musique sert de salle de danse
    cle: 'danse', fichier: 'assets/batiments/maison_violette.png',
    x: 82, y: 458, largeur: 120, cadre: [28, 33, 1198, 1153], porte: 0.5,
    message: 'La salle de danse. La musique arrive bientôt !'
  },
  {
    cle: 'maison_fleurie', fichier: 'assets/batiments/salle_danse.png',
    x: 318, y: 458, largeur: 108, cadre: [44, 41, 1166, 1160], porte: 0.5,
    message: 'Une maison fleurie. Tout est calme.'
  }
];

// Les pieds de Blizzard, mesurés depuis son centre (pixels à l'écran)
const PIEDS = { demiLargeur: 28, haut: 32, bas: 50 };

// La profondeur de la carte reste entre celle du sol et celle de l'interface.
function profondeurAuSol(y) {
  return 1 + y / 10000;
}

function hauteurBatiment(b) {
  return b.largeur * b.cadre[3] / b.cadre[2];
}

// Partie solide : le bas du bâtiment (on peut passer derrière le toit)
function zoneSolide(b) {
  return {
    gauche: b.x - b.largeur * 0.43,
    droite: b.x + b.largeur * 0.43,
    haut: b.y - (b.profondeurSolide ?? hauteurBatiment(b) * 0.45),
    bas: b.y - 2
  };
}

// Zone du bouton d'action, juste devant la porte
function zonePorte(b) {
  return {
    x: b.x - b.largeur / 2 + b.largeur * b.porte,
    y: b.y + (b.decalagePorte ?? -12),
    rayon: b.rayonPorte ?? 24,
    message: b.message,
    action: b.action,
    libelle: b.libelle
  };
}

// Tout ce qui arrête Blizzard (les décors s'ajoutent dans vegetation.js)
const ZONES_SOLIDES = BATIMENTS.map(zoneSolide);

// Vrai si Blizzard, placé en (px, py), aurait les pieds dans un obstacle
function estBloque(px, py) {
  return piedsDansMer(px, py) || piedsDansRiviere(px, py) || ZONES_SOLIDES.some((z) => {
    return px + PIEDS.demiLargeur > z.gauche * ECHELLE &&
      px - PIEDS.demiLargeur < z.droite * ECHELLE &&
      py + PIEDS.bas > z.haut * ECHELLE &&
      py + PIEDS.haut < z.bas * ECHELLE;
  });
}

// À appeler dans preload() : charge les PNG pas encore préparés
function chargerBatiments(scene) {
  BATIMENTS.forEach((b) => {
    if (!scene.textures.exists(b.cle)) scene.load.image(b.cle + '_source', b.fichier);
  });
}

function dessinerPlaqueVillage(ctx, cx, cy, { texte, bois, liseret }, taille = 17) {
  ctx.font = `bold ${taille}px Arial`;
  const largeur = Math.ceil(ctx.measureText(texte).width) + 20;
  const hauteur = taille + 10;
  const x = Math.round(cx - largeur / 2), y = Math.round(cy - hauteur / 2);
  rect(ctx, '#392b38', x + 2, y + 2, largeur - 4, hauteur + 2);
  rect(ctx, '#392b38', x, y + 2, largeur, hauteur - 4);
  rect(ctx, liseret, x + 2, y, largeur - 4, hauteur - 2);
  rect(ctx, bois, x + 4, y + 2, largeur - 8, hauteur - 6);
  ctx.fillStyle = '#fff4da';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, Math.round(cx), Math.round(cy - 1));
}

// Découpe le vide et réduit l'image à sa taille exacte dans le jeu
function preparerImage(scene, b) {
  if (scene.textures.exists(b.cle)) return;
  const source = scene.textures.get(b.cle + '_source').getSourceImage();
  const [x, y, l, h] = b.cadre;

  // Réduction en deux fois, pour une image plus propre
  const moitie = document.createElement('canvas');
  moitie.width = Math.round(l / 2);
  moitie.height = Math.round(h / 2);
  moitie.getContext('2d').drawImage(source, x, y, l, h, 0, 0, moitie.width, moitie.height);

  const largeur = Math.round(b.largeur * ECHELLE);
  const hauteur = Math.round(hauteurBatiment(b) * ECHELLE);
  const image = scene.textures.createCanvas(b.cle, largeur, hauteur);
  const ctx = image.getContext();
  ctx.drawImage(moitie, 0, 0, largeur, hauteur);
  if (b.enseigne) dessinerPlaqueVillage(ctx, b.enseigne.x * largeur, b.enseigne.y * hauteur, b.enseigne);
  image.refresh();
  scene.textures.remove(b.cle + '_source'); // libère de la mémoire
}

// L'origine de chaque image est au milieu de sa base.
function poserBatiments(scene) {
  BATIMENTS.forEach((b) => {
    preparerImage(scene, b);
    const image = scene.add.image(b.x * ECHELLE, b.y * ECHELLE, b.cle).setOrigin(0.5, 1);
    image.setDepth(profondeurAuSol(image.y));
  });
}
