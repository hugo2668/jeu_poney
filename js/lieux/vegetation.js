// Arbres, buissons, fleurs et mobilier découpés dans la planche
// zone    : [x, y, largeur, hauteur] dans tileset_village.png
// largeur : largeur dans le village, en pixels dessinés
// solide  : [part de la largeur, profondeur] ; rien = on peut traverser
const TYPES_DECOR = {
  arbre_rose: { zone: [17, 460, 199, 176], largeur: 64, solide: [0.3, 12] },
  arbre_violet: { zone: [228, 458, 195, 176], largeur: 64, solide: [0.3, 12] },
  arbre_vert: { zone: [443, 458, 192, 177], largeur: 64, solide: [0.3, 12] },
  arbre_fleuri: { zone: [655, 458, 188, 174], largeur: 62, solide: [0.3, 12] },
  pommier: { zone: [863, 456, 174, 176], largeur: 58, solide: [0.3, 12] },
  sapin: { zone: [1051, 452, 154, 181], largeur: 46, solide: [0.3, 10] },
  arbre_pin_maritime: { zone: [374, 4, 317, 307], largeur: 52, source: 'foret-plage' },
  buisson_vert: { zone: [966, 343, 97, 83], largeur: 24, solide: [0.8, 8] },
  buisson_rose: { zone: [1081, 338, 104, 90], largeur: 26, solide: [0.8, 8] },
  buisson_violet: { zone: [1200, 338, 108, 91], largeur: 26, solide: [0.8, 8] },
  cloture: { zone: [19, 668, 190, 73], largeur: 44, solide: [1, 7] },
  banc: { zone: [324, 940, 208, 130], largeur: 38, solide: [0.85, 8] },
  panneau: { zone: [151, 914, 107, 159], largeur: 22, solide: [0.4, 7] },
  boite: { zone: [1045, 930, 95, 140], largeur: 18, solide: [0.4, 7] },
  // La fontaine de la place : on ne marche pas sur le bassin, mais on passe derrière le jet
  fontaine: { zone: [739, 909, 244, 164], largeur: 58, solide: [0.85, 20] },
  lampadaire: { zone: [601, 898, 75, 175], largeur: 14, solide: [0.5, 5] },
  // Les fleurs : on prend l'intérieur de la tuile, aux bords fondus
  fleurs_roses: { zone: [38, 346, 88, 80], largeur: 24, fleur: true },
  fleurs_violettes: { zone: [178, 346, 84, 80], largeur: 24, fleur: true },
  fleurs_blanches: { zone: [316, 346, 84, 79], largeur: 24, fleur: true }
};

function hauteurDecor(type) {
  return type.largeur * type.zone[3] / type.zone[2];
}

// Les parties solides s'ajoutent à celles des bâtiments
DECORS.forEach((d) => {
  if (d.empreinte) {
    ZONES_SOLIDES.push(d.empreinte);
    return;
  }
  const type = TYPES_DECOR[d.type];
  if (!type.solide) return;
  const demi = type.largeur * type.solide[0] / 2;
  ZONES_SOLIDES.push({
    gauche: d.x - demi, droite: d.x + demi,
    haut: d.y - 2 - type.solide[1], bas: d.y - 2
  });
});

// Efface le fond à demi transparent de la planche et les petites taches
// sansVoisins : efface aussi les morceaux des dessins voisins pris au bord du cadre
function nettoyer(canvas, sansVoisins = false) {
  const ctx = canvas.getContext('2d');
  const { width: l, height: h } = canvas;
  const image = ctx.getImageData(0, 0, l, h);
  const px = image.data;
  for (let i = 0; i < l * h; i++) px[i * 4 + 3] = px[i * 4 + 3] >= 200 ? 255 : 0;

  const vu = new Uint8Array(l * h);
  const auBord = [];
  let plusGrande = 0;
  for (let depart = 0; depart < l * h; depart++) {
    if (vu[depart] || !px[depart * 4 + 3]) continue;
    const tache = [depart];
    vu[depart] = 1;
    for (let n = 0; n < tache.length; n++) {
      const i = tache[n];
      const x = i % l;
      [x > 0 ? i - 1 : -1, x < l - 1 ? i + 1 : -1, i - l, i + l].forEach((v) => {
        if (v >= 0 && v < l * h && !vu[v] && px[v * 4 + 3]) {
          vu[v] = 1;
          tache.push(v);
        }
      });
    }
    if (tache.length < 60) tache.forEach((i) => { px[i * 4 + 3] = 0; });
    else if (sansVoisins) {
      plusGrande = Math.max(plusGrande, tache.length);
      if (tache.some((i) => i % l === 0 || i % l === l - 1)) auBord.push(tache);
    }
  }
  auBord.forEach((tache) => {
    if (tache.length < plusGrande) tache.forEach((i) => { px[i * 4 + 3] = 0; });
  });
  ctx.putImageData(image, 0, 0);
}

// Crée l'image d'un type de décor à sa taille dans le jeu
function preparerDecor(scene, nom) {
  const cle = 'decor_' + nom;
  if (scene.textures.exists(cle)) return cle;
  const type = TYPES_DECOR[nom];
  const planche = scene.textures.get(type.source || 'planche').getSourceImage();
  const [x, y, l, h] = type.zone;

  let morceau;
  if (type.fleur) {
    morceau = pastille(planche, type.zone, 14);
  } else {
    morceau = document.createElement('canvas');
    morceau.width = l;
    morceau.height = h;
    morceau.getContext('2d').drawImage(planche, x, y, l, h, 0, 0, l, h);
    if (nom === 'arbre_pin_maritime') {
      // Écarte les fragments des deux pins voisins sous la cime.
      const ctx = morceau.getContext('2d');
      ctx.clearRect(0, 150, 23, h - 150);
      ctx.clearRect(l - 17, 105, 17, h - 105);
      ctx.clearRect(269, 200, l - 269, h - 200);
    }
    nettoyer(morceau);
  }

  const largeur = Math.round(type.largeur * ECHELLE);
  const hauteur = Math.round(hauteurDecor(type) * ECHELLE);
  const image = scene.textures.createCanvas(cle, largeur, hauteur);
  image.getContext().imageSmoothingQuality = 'high';
  image.getContext().drawImage(morceau, 0, 0, largeur, hauteur);
  image.refresh();
  return cle;
}

// Pose les décors à la profondeur de leur base et laisse les fleurs au sol.
function poserDecors(scene) {
  const plantes = [];
  DECORS.forEach((d) => {
    const type = TYPES_DECOR[d.type];
    const cle = preparerDecor(scene, d.type);
    const image = scene.add.image(d.x * ECHELLE, d.y * ECHELLE, cle).setOrigin(0.5, 1);
    if (d.largeur) image.setScale(d.largeur / type.largeur);
    image.setDepth(type.fleur ? 0.5 : profondeurAuSol(image.y));
    const feuillage = /^(arbre_|buisson_)|^pommier$/.test(d.type);
    if (type.fleur || feuillage) {
      const arbre = d.type.startsWith('arbre_') || d.type === 'pommier';
      plantes.push({ image, cle, fleur: type.fleur, arbre });
    }
  });
  if (scene.textures.exists('planche')) scene.textures.remove('planche');
  return plantes;
}
