const LARGEUR_COTE = 160;
const DECALAGE_COTE = LARGEUR_COTE - CARTE_OUEST;
const PONTON_PLAGE = { x: -155 + DECALAGE_COTE, y: 381, largeur: 47, hauteur: 33 };
const COFFRE_GRAND_CHAMPS = { x: DECALAGE_COTE - 116, y: 295, rayon: 23,
  action: 'coffre-plage', libelle: 'Ouvrir le coffre' };
const STAND_CHICHIS = { x: DECALAGE_COTE - 70, y: 417, rayon: 31,
  action: 'stand-chichis', libelle: 'Parler au stand de chichis' };
// Le rayon couvre le ponton et le sable juste devant.
const JETSKI_PLAGE = { x: DECALAGE_COTE - 133, y: 397, rayon: 21,
  action: 'ponton', libelle: 'Ponton', amarre: { x: DECALAGE_COTE - 144, y: 431 } };
const BARRIERE_KIFF = {
  x: -13, y: 319, limite: -3, rayon: 27,
  message: "Le chemin du kiff n'est pas accessible tant que tu n'as pas retrouvé ton cœur."
};

function poserBarriereKiff(scene) {
  const { x, y } = BARRIERE_KIFF;
  const bois = scene.add.graphics().setScale(ECHELLE).setDepth(0.8);
  // La clôture rejoint les limites nord et sud de la carte.
  bois.fillStyle(0x74452d).fillRect(x - 2, CIEL - 8, 5, CARTE_H - CIEL + 8);
  bois.fillStyle(0xb47c4b).fillRect(x - 1, CIEL - 8, 2, CARTE_H - CIEL + 8);
  for (let py = CIEL; py <= CARTE_H; py += 12) {
    bois.fillStyle(0x684028).fillRect(x - 4, py - 7, 8, 9);
    bois.fillStyle(0xd5a36c).fillRect(x - 3, py - 7, 6, 3);
  }
  bois.fillStyle(0x663c29).fillRect(x - 4, y - 13, 9, 25);
  bois.fillStyle(0xcf9258).fillRect(x - 2, y - 11, 5, 20);
  bois.fillStyle(0xffd28a).fillRect(x + 2, y - 2, 3, 3);
  return bois;
}

function bordDeMer(y) {
  return DECALAGE_COTE + Math.round(-128 + Math.sin(y / 31) * 3 + Math.sin(y / 13) * 2);
}

function piedsDansMer(px, py) {
  const x = px / ECHELLE;
  if (x >= DECALAGE_COTE - 119) return false;
  const haut = (py + PIEDS.haut) / ECHELLE;
  const bas = (py + PIEDS.bas) / ECHELLE;
  const pont = PONTON_PLAGE;
  const surPonton = x >= pont.x + 5 && x < pont.x + pont.largeur &&
    haut >= pont.y + 6 && bas <= pont.y + 19;
  if (surPonton) return false;
  for (let y = Math.floor(haut); y <= bas; y++) {
    if (x - 3 < bordDeMer(y)) return true;
  }
  return false;
}

// Cadres relevés dans les deux PNG, sans le fond transparent entre les dessins.
const PIECES_PLAGE = {
  palmier: ['tuiles-plage', [3, 549, 264, 326], 44, [7, 7]],
  rochers: ['decor-plage', [697, 77, 304, 177], 25, [17, 9]],
  galet: ['decor-plage', [906, 297, 92, 68], 10, [6, 5]],
  fleurs: ['decor-plage', [931, 831, 195, 154], 19],
  fougere: ['foret-plage', [877, 190, 187, 122], 16],
  pommePin: ['foret-plage', [1081, 201, 81, 86], 5],
  coffreFerme: ['foret-plage', [740, 400, 195, 157], 21],
  coffreOuvert: ['foret-plage', [953, 341, 207, 216], 23],
  kichta: ['foret-plage', [1184, 365, 115, 111], 16],
  lunettesCoeur: ['foret-plage', [1307, 397, 220, 109], 14],
  lunettesPortrait: ['foret-plage', [1307, 397, 220, 109], 72],
  lunettesProfil: ['foret-plage', [1310, 420, 83, 82], 27],
  standChichis: ['foret-plage', [3, 573, 469, 445], 44],
  portionChichis: ['foret-plage', [478, 618, 147, 205], 12],
  buisson: ['decor-plage', [1141, 849, 204, 138], 21, [12, 6]],
  parasol: ['decor-plage', [298, 410, 255, 235], 31, [5, 5]],
  serviette: ['decor-plage', [794, 470, 156, 163], 16],
  transat: ['decor-plage', [1200, 450, 181, 197], 19, [11, 9]],
  chateauSable: ['decor-plage', [638, 660, 194, 157], 19, [11, 6]],
  coquillage: ['decor-plage', [967, 698, 113, 103], 7],
  etoileMer: ['decor-plage', [847, 699, 104, 95], 8],
  ponton: ['tuiles-plage', [1223, 687, 303, 226], PONTON_PLAGE.largeur]
};

const DECORS_PLAGE = [
  ['palmier', -115, 153], ['rochers', -114, 251],
  ['palmier', -116, 277], ['fleurs', -97, 318], ['galet', -113, 336],
  ['palmier', -82, 473], ['parasol', -104, 427], ['serviette', -91, 438],
  ['transat', -77, 453], ['chateauSable', -110, 454], ['coquillage', -117, 437],
  ['etoileMer', -115, 420], ['coquillage', -120, 365], ['etoileMer', -116, 471],
  ['rochers', -106, 478], ['palmier', -84, 520], ['buisson', -73, 533],
  ['parasol', -103, 550], ['transat', -87, 564], ['coquillage', -116, 559]
].map(([nom, x, y]) => [nom, x + DECALAGE_COTE, y]);

const DECORS_CHEMIN_KIFF = [
  ['fleurs', 4, 337], ['galet', -7, 298], ['buisson', -41, 385],
  ['arbre_vert', -62, 310], ['fleurs', -105, 374], ['arbre_rose', -124, 420],
  ['rochers', -151, 329], ['buisson', -191, 393], ['galet', -213, 315],
  ['arbre_violet', -225, 302], ['fleurs', -251, 381], ['rochers', -288, 311],
  ['arbre_vert', -310, 387], ['buisson', -351, 304], ['fleurs', -384, 365],
  ['palmier', -422, 402], ['galet', -453, 329], ['buisson', -481, 401],
  ['palmier', -509, 342], ['fleurs', -551, 423], ['rochers', -583, 359],
  ['palmier', -605, 445], ['buisson', -633, 370]
];

[...DECORS_PLAGE, ...DECORS_CHEMIN_KIFF].forEach(([nom, x, y]) => {
  const solide = PIECES_PLAGE[nom]?.[3] || (nom.startsWith('arbre_') ? [13, 9] : null);
  if (solide) {
    const [largeur, hauteur] = solide;
    ZONES_SOLIDES.push({ gauche: x - largeur / 2, droite: x + largeur / 2, haut: y - hauteur, bas: y });
  }
});
ZONES_SOLIDES.push({
  gauche: COFFRE_GRAND_CHAMPS.x - 8, droite: COFFRE_GRAND_CHAMPS.x + 8,
  haut: COFFRE_GRAND_CHAMPS.y - 8, bas: COFFRE_GRAND_CHAMPS.y
});
ZONES_SOLIDES.push({
  gauche: STAND_CHICHIS.x - 18, droite: STAND_CHICHIS.x + 18,
  haut: STAND_CHICHIS.y - 16, bas: STAND_CHICHIS.y
});

function chargerPlage(scene) {
  if (scene.textures.exists('cote-grand-champs')) return;
  scene.load.image('tuiles-plage', 'assets/plage/tileset-plage.png');
  scene.load.image('decor-plage', 'assets/plage/decor-plage.png');
  scene.load.image('foret-plage', 'assets/plage/asset-plage-pin-chichi-coffre.png');
}

function echantillonPlage(source, cadre, largeur, hauteur) {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, ...cadre, 0, 0, largeur, hauteur);
  return canvas;
}

function preparerCotePlage(scene) {
  const source = scene.textures.get('tuiles-plage').getSourceImage();
  const lire = (cadre, l, h) => echantillonPlage(source, cadre, l, h).getContext('2d').getImageData(0, 0, l, h).data;
  const eau = lire([24, 395, 130, 133], 28, 28);
  const sable = lire([1091, 451, 153, 99], 28, 28);
  const ecume = lire([555, 498, 100, 43], 28, 9);
  const texture = scene.textures.createCanvas('cote-grand-champs', LARGEUR_COTE, CARTE_H - CIEL);
  const ctx = texture.getContext();
  const image = ctx.createImageData(LARGEUR_COTE, CARTE_H - CIEL);
  const miroir = (n) => n % 56 < 28 ? n % 56 : 55 - n % 56;
  for (let y = CIEL; y < CARTE_H; y++) {
    const rive = bordDeMer(y);
    const finSable = DECALAGE_COTE - 105 + 44 * Math.exp(-(((y - 421) / 61) ** 2)) +
      26 * Math.exp(-(((y - 565) / 40) ** 2)) + 4 * Math.sin(y / 16);
    for (let colonne = 0; colonne < LARGEUR_COTE; colonne++) {
      const x = colonne - CARTE_OUEST;
      if (x > finSable) break;
      const distance = x - rive;
      const berge = BERGES_COMPLETES[colonne];
      const embouchure = y >= berge.haut - 1 && y < berge.bas + 1;
      if (embouchure && distance >= 0) continue;
      const i = ((y - CIEL) * LARGEUR_COTE + colonne) * 4;
      const echantillon = distance < -4 || embouchure ? eau : distance <= 4 ? ecume : sable;
      const s = echantillon === ecume ? ((distance + 4) * 28 + miroir(y)) * 4
        : (miroir(y) * 28 + miroir(colonne)) * 4;
      image.data[i] = echantillon[s];
      image.data[i + 1] = echantillon[s + 1];
      image.data[i + 2] = echantillon[s + 2];
      image.data[i + 3] = Math.round(255 * Math.min(1, (finSable - x) / 7));
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();
}

const SOUS_BOIS_KIFF = { x: -632, y: 245, largeur: 363, hauteur: 225 };

function preparerSolSousBois(scene) {
  const { x, y, largeur, hauteur } = SOUS_BOIS_KIFF;
  const source = scene.textures.get('tuiles-plage').getSourceImage();
  const sable = echantillonPlage(source, [1091, 451, 153, 99], 28, 28)
    .getContext('2d').getImageData(0, 0, 28, 28).data;
  const texture = scene.textures.createCanvas('sol-sous-bois-kiff', largeur, hauteur);
  const ctx = texture.getContext();
  const image = ctx.createImageData(largeur, hauteur);
  for (let col = 0; col < largeur; col++) {
    const px = x + col;
    const fin = CHEMIN_DU_KIFF.findIndex(([cx]) => cx < px);
    const [ax, ay] = CHEMIN_DU_KIFF[fin - 1];
    const [bx, by] = CHEMIN_DU_KIFF[fin];
    const cheminY = ay + (by - ay) * (px - ax) / (bx - ax);
    const cote = 1 - col / largeur;
    for (let ligne = 0; ligne < hauteur; ligne++) {
      // Les taches gagnent en densité vers la côte, puis se fondent dans l'herbe.
      const distance = Math.abs(y + ligne - cheminY);
      const bord = Math.max(0, Math.min(1, col / 20, (hauteur - ligne) / 24, ligne / 24,
        (distance - 13) / 12, (75 - distance) / 22));
      const tache = Math.sin(col / 15 + ligne / 18) * Math.cos(ligne / 12 - col / 21);
      const alpha = Math.max(0, tache + cote * 0.95 - 0.33) * bord * cote;
      const i = (ligne * largeur + col) * 4;
      const grain = ((ligne % 28) * 28 + col % 28) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = sable[grain + c];
      image.data[i + 3] = Math.min(185, Math.round(alpha * 190));
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();
}

function poserSousBoisKiff(scene) {
  const { x, y } = SOUS_BOIS_KIFF;
  scene.add.image(x * ECHELLE, y * ECHELLE, 'sol-sous-bois-kiff').setOrigin(0).setScale(ECHELLE).setDepth(0.12);
  const fougeres = [[-281, 373], [-315, 316], [-361, 371], [-402, 321], [-445, 386],
    [-475, 330], [-513, 416], [-555, 372], [-599, 433]];
  const pommes = [[-306, 308], [-349, 322], [-373, 397], [-446, 335], [-487, 350],
    [-530, 364], [-568, 379], [-595, 436]];
  fougeres.forEach(([px, py], i) => scene.add.image(px * ECHELLE, py * ECHELLE, 'plage-fougere')
    .setOrigin(0.5, 1).setFlipX(i % 2 === 1).setDepth(profondeurAuSol(py * ECHELLE)));
  pommes.forEach(([px, py]) => scene.add.image(px * ECHELLE, py * ECHELLE, 'plage-pommePin')
    .setOrigin(0.5, 1).setDepth(0.45));
}

function poserPlage(scene) {
  if (!scene.textures.exists('cote-grand-champs')) {
    preparerCotePlage(scene);
    preparerSolSousBois(scene);
    for (const [nom, [cle, cadre, largeur]] of Object.entries(PIECES_PLAGE)) {
      const l = Math.round(largeur * ECHELLE);
      const h = Math.round(l * cadre[3] / cadre[2]);
      const source = scene.textures.get(cle).getSourceImage();
      const morceau = echantillonPlage(source, cadre, cadre[2], cadre[3]);
      nettoyer(morceau, true);
      const texture = scene.textures.createCanvas('plage-' + nom, l, h);
      const ctx = texture.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(morceau, 0, 0, l, h);
      texture.refresh();
    }
    scene.textures.remove('tuiles-plage');
    scene.textures.remove('decor-plage');
    scene.textures.remove('foret-plage');
  }
  poserSousBoisKiff(scene);
  const coffre = COFFRE_GRAND_CHAMPS;
  scene.coffrePlage = scene.add.image(coffre.x * ECHELLE, coffre.y * ECHELLE,
    scene.coffrePlageOuvert ? 'plage-coffreOuvert' : 'plage-coffreFerme')
    .setOrigin(0.5, 1).setDepth(profondeurAuSol(coffre.y * ECHELLE));
  const stand = STAND_CHICHIS;
  scene.add.image(stand.x * ECHELLE, stand.y * ECHELLE, 'plage-standChichis')
    .setOrigin(0.5, 1).setDepth(profondeurAuSol(stand.y * ECHELLE));
  scene.add.image(-CARTE_OUEST * ECHELLE, CIEL * ECHELLE, 'cote-grand-champs')
    .setOrigin(0).setScale(ECHELLE).setDepth(0.15);
  scene.add.image(PONTON_PLAGE.x * ECHELLE, PONTON_PLAGE.y * ECHELLE, 'plage-ponton')
    .setOrigin(0).setDisplaySize(PONTON_PLAGE.largeur * ECHELLE, PONTON_PLAGE.hauteur * ECHELLE).setDepth(0.4);
  poserJetski(scene);
  for (const [nom, x, y] of [...DECORS_PLAGE, ...DECORS_CHEMIN_KIFF]) {
    const arbre = nom.startsWith('arbre_');
    const image = scene.add.image(x * ECHELLE, y * ECHELLE, (arbre ? 'decor_' : 'plage-') + nom)
      .setOrigin(0.5, 1).setDepth(profondeurAuSol(y * ECHELLE));
    if (arbre) image.setScale(0.72);
  }
  for (const [x, y, nom] of [[9, 302, 'Chemin du Kiff'], [DECALAGE_COTE - 102, 390, 'Plage de Grand-Champs']]) {
    const profondeur = profondeurAuSol(y * ECHELLE);
    scene.add.image(x * ECHELLE, y * ECHELLE, 'decor_panneau').setOrigin(0.5, 1).setDepth(profondeur);
    scene.add.text(x * ECHELLE, y * ECHELLE - 38, nom, {
      fontFamily: 'Georgia', fontSize: '12px', fontStyle: 'bold', color: '#fff1cf',
      backgroundColor: '#634333', padding: { x: 5, y: 3 }
    }).setOrigin(0.5, 1).setDepth(profondeur + 0.000001);
  }
}

function animerDegustationChichis(scene) {
  const bb = scene.poney;
  const effet = scene.add.container(bb.x, bb.y).setDepth(4);
  const portion = scene.add.image(29, -13, 'plage-portionChichis').setScale(0.7);
  const bulle = scene.add.text(0, -61, 'Très méchant ces chichis', {
    fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#492a57',
    backgroundColor: '#fff1db', padding: { x: 7, y: 5 }
  }).setOrigin(0.5, 1).setVisible(false);
  effet.add([portion, bulle]);
  const suivre = () => {
    effet.setPosition(bb.x, bb.y);
    portion.x = bb.flipX ? -29 : 29;
  };
  const arreter = () => scene.events.off('postupdate', suivre);
  suivre();
  scene.events.on('postupdate', suivre);
  scene.events.once('shutdown', arreter);
  scene.faune.animerCoeurs();
  scene.tweens.add({ targets: portion, y: -22, duration: 175, yoyo: true, repeat: 2,
    onComplete: () => {
      portion.setVisible(false);
      bulle.setVisible(true);
      scene.time.delayedCall(2400, () => {
        arreter();
        scene.events.off('shutdown', arreter);
        effet.destroy();
      });
    } });
}

class SceneChichis extends Phaser.Scene {
  constructor() {
    super('chichis');
  }

  create({ refus = false }) {
    const monde = this.scene.get('monde');
    const partir = () => {
      this.scene.resume('monde');
      this.scene.stop();
    };
    const quitter = { libelle: 'Partir', action: partir };
    creerPanneau(this, {
      titre: 'CHICHIS',
      message: refus ? "Désolé, tu n'as pas assez de kichta." : 'Une portion de chichis pour 1 Kichta !',
      boutons: refus ? [quitter] : [
        { libelle: 'Acheter des chichis', action: () => {
          if (!monde.acheterChichis()) {
            this.scene.restart({ refus: true });
            return;
          }
          audioJeu.jouerBruitages('objet');
          animerDegustationChichis(monde);
          partir();
        } },
        quitter
      ],
      appuiComplet: true
    });
  }
}

class SceneTresorPlage extends Phaser.Scene {
  constructor() {
    super('tresor-plage');
  }

  create() {
    creerPanneau(this, {
      titre: 'Trésor de Grand-Champs',
      message: 'Tu as trouvé deux trésors !',
      contenu: (x, y, largeur, hauteur) => {
        [['kichta', 'Kichta'], ['lunettesCoeur', 'Lunettes cœur']].forEach(([cle, nom], i) => {
          const centre = x + largeur * (i ? 0.75 : 0.25);
          this.add.image(centre, y + hauteur * 0.34, 'plage-' + cle).setDepth(1);
          this.add.text(centre, y + hauteur * 0.8, nom, {
            font: 'bold 13px Arial', color: '#684263'
          }).setOrigin(0.5).setDepth(1);
        });
      },
      boutons: [{ libelle: 'Continuer', action: () => {
        this.scene.resume('monde');
        this.scene.stop();
      } }],
      appuiComplet: true
    });
  }
}
