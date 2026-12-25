// Coordonnées prises dans l’image de la boutique (1024 × 1536).
const ZEBRA = {
  sol: { gauche: 43, droite: 981, haut: 365, bas: 1500 },
  entree: { x: 512, y: 1420 },
  sortie: {
    gauche: 380, droite: 644, seuil: 1468,
    portiques: [
      { gauche: 306, droite: 350, haut: 1470, bas: 1490 },
      { gauche: 674, droite: 718, haut: 1470, bas: 1490 }
    ]
  },
  prise: { action: 'prendre', libelle: 'Voler les gants' },
  retrait: { action: 'enlever-antivol', libelle: 'Enlever l’antivol' },
  cabine: {
    interieur: { gauche: 777, droite: 945, haut: 1320, bas: 1412 },
    cloisons: [
      { gauche: 753, droite: 981, haut: 1296, bas: 1320 },
      { gauche: 753, droite: 777, haut: 1320, bas: 1412 },
      { gauche: 945, droite: 981, haut: 1320, bas: 1412 }
    ]
  },
  presentoir: { x: 512, y: 510 },
  portants: [{ x: 310, y: 790 }, { x: 714, y: 790 }, { x: 310, y: 1110 }, { x: 714, y: 1110 }],
  patrouilles: [
    { couleur: 'rose', vitesse: 248, trajet: [[118, 574], [118, 1300], [462, 1300], [462, 886], [118, 886]] },
    { couleur: 'teal', vitesse: 221, trajet: [[906, 1260], [906, 571], [562, 571], [562, 896], [906, 896]] }
  ],
  portee: 350,
  demiAngle: Math.PI / 5,
  dureeAlerte: 1250,
  dureeDetection: 1050
};

function dessinerCabineZebra(scene, salle) {
  const { interieur, cloisons: [fond, gauche, droite] } = ZEBRA.cabine;
  const sol = scene.add.graphics().setDepth(-1.5);
  sol.fillStyle(0x683953, 0.24)
    .fillRect(fond.gauche - 8, fond.haut, fond.droite - fond.gauche + 8, interieur.bas - fond.haut + 5);
  sol.fillStyle(0x7c4569)
    .fillRect(interieur.gauche, interieur.haut, interieur.droite - interieur.gauche, interieur.bas - interieur.haut);
  sol.lineStyle(4, 0xe9ac93)
    .strokeRect(interieur.gauche + 6, interieur.haut + 4, interieur.droite - interieur.gauche - 12, interieur.bas - interieur.haut - 10);
  salle.add(sol);

  const dossier = scene.add.graphics().setDepth(fond.bas);
  const largeur = fond.droite - fond.gauche;
  dossier.fillStyle(0x5d344e).fillRect(fond.gauche, fond.haut - 66, largeur, fond.bas - fond.haut + 66)
    .fillStyle(0xd18ab0).fillRect(fond.gauche + 8, fond.haut - 58, largeur - 16, 64)
    .fillStyle(0xf4c083).fillRect(fond.gauche + 4, fond.haut - 65, largeur - 8, 7)
    .fillStyle(0x9b5b83).fillRect(fond.gauche + 8, fond.haut - 3, largeur - 16, 13);
  const enseigne = scene.add.text((fond.gauche + fond.droite) / 2, fond.haut - 31, 'Cabine', {
    fontFamily: 'Georgia', fontSize: '34px', fontStyle: 'bold', color: '#fff1cd',
    stroke: '#663b57', strokeThickness: 6
  }).setOrigin(0.5).setDepth(fond.bas);

  // Les côtés du rideau sont noués pour garder le passage dégagé.
  const rideau = scene.add.graphics().setDepth(interieur.bas);
  const tringle = interieur.bas - 62;
  rideau.fillStyle(0x653945).fillRect(gauche.gauche, tringle, droite.droite - gauche.gauche, 9)
    .fillStyle(0xf8ca82).fillRect(gauche.gauche, tringle, droite.droite - gauche.gauche, 5);
  for (const [mur, sens] of [[gauche, 1], [droite, -1]]) {
    const bord = sens === 1 ? mur.droite : mur.gauche;
    rideau.fillStyle(0x60374e).fillRect(mur.gauche, mur.haut, mur.droite - mur.gauche, mur.bas - mur.haut)
      .fillStyle(0xb8799e).fillRect(mur.gauche + 5, mur.haut + 4, mur.droite - mur.gauche - 10, mur.bas - mur.haut - 10)
      .fillStyle(0xf3c08f).fillCircle(bord, tringle + 4, 7)
      .fillStyle(0xa74573).fillTriangle(bord - sens * 18, tringle + 8, bord + sens * 45, tringle + 8, bord + sens * 6, mur.bas - 17)
      .fillStyle(0xe692b0).fillTriangle(bord - sens * 12, tringle + 8, bord + sens * 26, tringle + 8, bord, mur.bas - 10)
      .fillStyle(0xa74573).fillTriangle(bord + sens * 4, mur.bas - 25, bord - sens * 21, mur.bas, bord + sens * 13, mur.bas)
      .fillStyle(0xf8ca82).fillCircle(bord + sens * 4, mur.bas - 23, 6);
  }
  salle.add([dossier, enseigne, rideau]);
}

function dessinerPortiquesZebra(scene, salle) {
  const alarme = scene.add.graphics().setDepth(1501).setAlpha(0);
  for (const { gauche, droite, haut, bas } of ZEBRA.sortie.portiques) {
    const x = (gauche + droite) / 2;
    const sommet = haut - 66;
    const montant = scene.add.graphics().setDepth(bas);
    montant.fillStyle(0x69425c).fillRect(gauche, bas - 10, droite - gauche, 10)
      .fillStyle(0x65415c).fillRoundedRect(gauche + 4, sommet, droite - gauche - 8, bas - sommet - 8, 7)
      .fillStyle(0xcba6bb).fillRoundedRect(gauche + 8, sommet + 3, droite - gauche - 19, bas - sommet - 15, 5)
      .fillStyle(0xf1bd85).fillRect(gauche + 5, sommet + 9, droite - gauche - 10, 6)
      .fillStyle(0x573950).fillRoundedRect(x - 8, sommet + 24, 16, 45, 4)
      .fillStyle(0xa6e0c5).fillRect(x - 3, sommet + 29, 6, 35);
    alarme.fillStyle(0xff344d, 0.45).fillCircle(x, sommet + 18, 31)
      .fillStyle(0xff334f).fillRoundedRect(x - 8, sommet + 24, 16, 45, 4)
      .fillStyle(0xffd0c4).fillRect(x - 3, sommet + 28, 6, 36);
    salle.add(montant);
  }
  salle.add(alarme);
  return alarme;
}

function empriseZebra({ x, y }, demiLargeur, profondeur) {
  return { gauche: x - demiLargeur, droite: x + demiLargeur, haut: y - profondeur, bas: y + 4 };
}

// Distance à la première face du rectangle rencontrée par le rayon.
function impactZebra(x, y, dx, dy, obstacle) {
  const vertical = Math.abs(dx) < 1e-8;
  const horizontal = Math.abs(dy) < 1e-8;
  if (vertical && (x < obstacle.gauche || x > obstacle.droite)) return Infinity;
  if (horizontal && (y < obstacle.haut || y > obstacle.bas)) return Infinity;
  const x1 = (obstacle.gauche - x) / dx, x2 = (obstacle.droite - x) / dx;
  const y1 = (obstacle.haut - y) / dy, y2 = (obstacle.bas - y) / dy;
  const entree = Math.max(0, vertical ? -Infinity : Math.min(x1, x2), horizontal ? -Infinity : Math.min(y1, y2));
  const sortie = Math.min(vertical ? Infinity : Math.max(x1, x2), horizontal ? Infinity : Math.max(y1, y2));
  return sortie < entree ? Infinity : entree;
}

function rayonZebra(x, y, dx, dy, obstacles) {
  const { gauche, droite, haut, bas } = ZEBRA.sol;
  const bordX = dx === 0 ? Infinity : ((dx > 0 ? droite : gauche) - x) / dx;
  const bordY = dy === 0 ? Infinity : ((dy > 0 ? bas : haut) - y) / dy;
  let distance = Math.min(ZEBRA.portee, bordX, bordY);
  for (const obstacle of obstacles) distance = Math.min(distance, impactZebra(x, y, dx, dy, obstacle));
  return distance;
}
