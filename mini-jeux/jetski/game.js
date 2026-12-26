'use strict';

/* ===== Réglages (modifie-les pour changer la difficulté) ===== */
const REGLAGES = {
  longueur: 12200,         // distance jusqu'à l'arrivée
  duree: 65 * 2 / 3,      // deux tiers des 65 s de référence de l'ancien parcours
  vies: 3,
  vitesseDepart: 235,      // vitesse de défilement au début
  vitesseFin: 345,         // vitesse juste avant l'arrivée
  facteurTurbo: 1.6,
  dureeTurbo: 2.4,         // secondes
  chichisTurbo: 5,         // chichis nécessaires pour remplir la jauge
  dureeSaut: 1.25,         // secondes en l'air après un tremplin
  hauteurSaut: 135,
  dureeFigure: 0.5,        // secondes pour un tour complet
  invincibilite: 1.7,      // secondes après un choc
  vitesseLaterale: 620,
  sensibilite: 1.3,        // déplacement du jetski par rapport au doigt
  comboMax: 5
};
const POINTS = { chichi: 10, coquillage: 15, porte: 20, figure: 50, vie: 100 };

/* ===== Images ===== */
// Cadres de planche.png, tirée des trois planches de la plage.
const CADRES = {
  chichi: [225, 220, 70, 99], coquillage: [440, 335, 52, 45], etoileMer: [493, 335, 48, 43],
  escargot: [542, 335, 42, 42], rocherFleuri: [388, 220, 149, 92], rocher: [162, 335, 98, 58],
  rocherEtoile: [375, 335, 64, 49], bois: [585, 335, 72, 39],
  palmier: [233, 0, 180, 192], petitPalmier: [132, 220, 92, 103], parasolRose: [0, 220, 131, 114],
  parasolViolet: [494, 0, 124, 115], transat: [296, 220, 91, 97], serviette: [538, 220, 77, 80],
  chateau: [0, 335, 95, 77], glaciere: [96, 335, 65, 69], planche: [414, 0, 79, 138],
  eau: [261, 335, 56, 56], sable: [318, 335, 56, 56], rivage: [0, 413, 84, 16]
};
const planche = new Image();
planche.src = 'planche.png';
const blizzard = new Image();
blizzard.src = '../../assets/blizzard_galop.webp';

// Petits dessins absents des planches, dans le même esprit que le jetski.
function creerDessin(largeur, hauteur, couches) {
  const image = document.createElement('canvas');
  image.width = largeur;
  image.height = hauteur;
  dessinerPolygonesPixel(image.getContext('2d'), couches, { largeur, hauteur });
  return image;
}
const boite = (x, y, l, h) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];

function creerBouee(fonce, clair) {
  return creerDessin(18, 30, [
    ['#8a5a3a', boite(8, 2, 2, 14)],
    [clair, [[10, 2], [17, 5], [10, 9]]],
    [fonce, [[5, 14], [13, 14], [16, 21], [14, 27], [4, 27], [2, 21]]],
    ['#fff5ee', [[3, 19], [15, 19], [16, 23], [2, 23]]],
    [clair, boite(6, 15, 2, 4)]
  ]);
}
const DESSINS = {
  jetski: creerDessin(GRILLE_JETSKI.largeur, GRILLE_JETSKI.hauteur, COUCHES_JETSKI),
  boueeRose: creerBouee('#e0508f', '#ff9cc4'),
  boueeViolette: creerBouee('#8450c4', '#c9a0ff'),
  tremplin: creerDessin(46, 34, [
    ['#74452d', [[2, 30], [41, 18], [41, 31], [2, 32]]],
    ['#8f5836', [[2, 30], [41, 18], [41, 21], [2, 32]]],
    ['#e2a468', [[2, 30], [41, 18], [44, 3], [5, 16]]],
    ...[0, 1, 2, 3, 4].map((i) => ['#b47c4b',
      [[8 + i * 7, 28 - i * 2.15], [9 + i * 7, 27.7 - i * 2.15], [12 + i * 7, 13.7 - i * 2.35], [11 + i * 7, 14 - i * 2.35]]]),
    ...[12, 24].map((x) => ['#ff8fbd', [[x, 25 - x * 0.31], [x + 8, 17.5 - x * 0.31], [x + 2, 14 - x * 0.31],
      [x + 5, 13 - x * 0.31], [x + 12, 16.5 - x * 0.31], [x + 4, 24 - x * 0.31]]])
  ]),
  meduse: creerDessin(26, 28, [
    ...[5, 10, 15, 20].map((x, i) => [i % 2 ? '#c678d8' : '#9d57bd',
      [[x - 1, 14], [x + 2, 14], [x + (i % 2 ? 3 : 1), 20], [x + 1, 26], [x - 1, 26], [x, 20]]]),
    ['#b45fd0', [[2, 15], [3, 8], [8, 3], [17, 3], [23, 8], [24, 15]]],
    ['#e6a8ef', [[5, 10], [8, 5], [14, 4], [10, 8], [7, 12]]],
    ['#2d1c3f', boite(9, 10, 2, 3)], ['#2d1c3f', boite(16, 10, 2, 3)]
  ])
};

// Taille affichée et demi-emprise au ras de l'eau (largeur, profondeur) pour les chocs.
const OBJETS = {
  rocherFleuri: { cadre: 'rocherFleuri', echelle: 0.86, emprise: [50, 13], danger: true },
  rocher: { cadre: 'rocher', echelle: 1, emprise: [38, 12], danger: true },
  rocherEtoile: { cadre: 'rocherEtoile', echelle: 1, emprise: [25, 11], danger: true },
  bois: { cadre: 'bois', echelle: 1, emprise: [28, 9], danger: true },
  meduse: { dessin: 'meduse', echelle: 2, emprise: [18, 11], danger: true },
  chichi: { cadre: 'chichi', echelle: 0.55, emprise: [24, 22], bonus: true },
  coquillage: { cadre: 'coquillage', echelle: 0.75, emprise: [24, 22], bonus: true },
  etoileMer: { cadre: 'etoileMer', echelle: 0.75, emprise: [24, 22], bonus: true },
  escargot: { cadre: 'escargot', echelle: 0.8, emprise: [24, 22], bonus: true },
  tremplin: { dessin: 'tremplin', echelle: 2.5, emprise: [34, 31] },
  bouees: { emprise: [0, 0] },
  arrivee: { emprise: [0, 0] }
};
const EMPRISE_JETSKI = [40, 9];
const TROPHEES_AIR = ['coquillage', 'etoileMer', 'escargot'];

/* ===== Canvas et mise à l'échelle ===== */
const canvas = document.getElementById('jeu');
const ctx = canvas.getContext('2d');
const PIXEL = 3; // comme la carte du village : 1 pixel dessiné = 3 pixels
let L = 440, H = 800, echelle = 1;
let mer = { horizon: 160, haut: 210, bas: 650, rivage: 670 };
let fonds = null;

function redimensionner() {
  const w = window.innerWidth, h = window.innerHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  echelle = Math.min(w / 440, h / 640);
  L = w / echelle;
  H = h / echelle;
  ctx.setTransform(dpr * echelle, 0, 0, dpr * echelle, 0, 0);
  const ancienne = mer;
  const horizon = limiter(H * 0.2, 120, 190);
  const rivage = H - limiter(H * 0.17, 100, 150);
  mer = { horizon, haut: horizon + 56, bas: rivage - 24, rivage };
  // Une rotation garde chaque objet à la même place relative dans la mer.
  const adapter = (y) => mer.haut + (y - ancienne.haut) / (ancienne.bas - ancienne.haut) * (mer.bas - mer.haut);
  if (joueur) {
    joueur.y = adapter(joueur.y);
    joueur.cibleY = adapter(joueur.cibleY);
    objets.forEach((o) => {
      if (o.type !== 'arrivee') o.y = adapter(o.y);
      if (o.type === 'meduse') o.base = o.y;
    });
    passage = adapter(passage);
    traine.length = 0;
    limiterJoueur();
  }
  preparerFonds();
}

// Bandes larges d'un motif de plus que l'écran : un seul dessin par fond, sans raccord visible.
function bandeRepetee(largeurMotif, hauteur, dessinerMotif) {
  const image = document.createElement('canvas');
  image.width = Math.ceil(L / PIXEL) + largeurMotif + 1;
  image.height = Math.max(1, Math.ceil(hauteur));
  const c = image.getContext('2d');
  c.imageSmoothingEnabled = false;
  for (let x = 0; x < image.width; x += largeurMotif) {
    c.save();
    c.translate(x, 0);
    dessinerMotif(c, image.height);
    c.restore();
  }
  return { image, motif: largeurMotif * PIXEL };
}

function preparerFonds() {
  if (!planche.naturalWidth) return;
  const paver = (cadre) => (c, hauteur) => {
    const [sx, sy, l, h] = CADRES[cadre];
    for (let y = 0; y < hauteur; y += h) c.drawImage(planche, sx, sy, l, h, 0, y, l, h);
  };
  const ciel = Math.round(mer.horizon / PIXEL);
  fonds = {
    // Même ciel et mêmes montagnes que dans le village.
    ciel: bandeRepetee(165, ciel, (c) => {
      ['#79bdfa', '#8fcdfd', '#a9dcff', '#c8ebff'].forEach((couleur, i) =>
        rect(c, couleur, 0, Math.round(i * ciel / 4), 165, Math.ceil(ciel / 4) + 1));
      [-55, 0, 55, 110].forEach((x, i) => {
        const sommet = ciel - 26 + (i % 3) * 6;
        forme(c, '#8d9be0', [[x, ciel], [x + 35, sommet], [x + 75, ciel]]);
        forme(c, '#ffffff', [[x + 27, sommet + (ciel - sommet) * 0.22], [x + 35, sommet],
          [x + 44, sommet + (ciel - sommet) * 0.22]]);
      });
    }),
    nuages: bandeRepetee(260, ciel, (c) => {
      nuage(c, 40, 16, 9);
      nuage(c, 150, 26, 7);
      nuage(c, 222, 12, 6);
    }),
    eau: bandeRepetee(CADRES.eau[2], (mer.rivage - mer.horizon) / PIXEL, paver('eau')),
    sable: bandeRepetee(CADRES.sable[2], (H - mer.rivage) / PIXEL, paver('sable')),
    rivage: bandeRepetee(CADRES.rivage[2], CADRES.rivage[3], paver('rivage'))
  };
}

/* ===== État du jeu ===== */
const $ = (id) => document.getElementById(id);
let etat = 'accueil'; // accueil | jeu | arrivee | pause | fin
let joueur = null, objets = [], particules = [], traine = [];
let distance = 0, vitesse, elan, temps = 0, score, vies, combo, jauge, turbo, invincible, secousse, finDans;
let tempsRestant = REGLAGES.duree;
let prochainX, passage, dernierMotif, conseils, bilan;
let record = lireRecord();

function lireRecord() {
  try { return Number(localStorage.getItem('jetski-record')) || 0; } catch (e) { return 0; }
}
function ecrireRecord(v) {
  try { localStorage.setItem('jetski-record', String(v)); } catch (e) { /* stockage indisponible */ }
}

function reinitialiser() {
  tempsRestant = REGLAGES.duree;
  const milieu = (mer.haut + mer.bas) / 2;
  joueur = { x: 92, y: milieu, cibleX: 92, cibleY: milieu, z: 0, saut: 0, figure: 0, faites: 0, inclinaison: 0 };
  objets = [];
  particules = [];
  traine = [];
  distance = 0;
  vitesse = REGLAGES.vitesseDepart;
  elan = 1;
  score = 0;
  vies = REGLAGES.vies;
  combo = 1;
  jauge = 0;
  turbo = 0;
  invincible = 0;
  secousse = 0;
  finDans = 0;
  passage = milieu;
  dernierMotif = '';
  conseils = new Set();
  bilan = { portes: 0, figures: 0, chichis: 0 };
  prochainX = 620;
  objets.push({ type: 'arrivee', x: REGLAGES.longueur, y: mer.haut });
  // Les premiers motifs présentent les règles une par une.
  for (const motif of ['porte', 'chichis', 'porte', 'tremplin']) poserMotif(motif);
  majHud();
}

/* ===== Sons ===== */
let audio = null, sonActif = true, bruitBlanc = null;

function activerAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audio) audio = new AC();
  if (audio.state !== 'running') audio.resume();
}

function volumeSon(volume) {
  return !audio || !sonActif ? 0 : volume * (window.frameElement?.volumeBruitages?.() ?? 1);
}

function bip(frequence, fin, duree, type = 'sine', niveau = 0.16) {
  const volume = volumeSon(niveau);
  if (!volume) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequence, t);
  osc.frequency.exponentialRampToValueAtTime(fin, t + duree);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(Math.min(0.001, volume), t + duree);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duree);
}

// Une gerbe d'eau : du bruit filtré qui s'éteint.
function plouf(duree = 0.35, niveau = 0.2) {
  const volume = volumeSon(niveau);
  if (!volume) return;
  if (!bruitBlanc) {
    bruitBlanc = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const donnees = bruitBlanc.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1;
  }
  const t = audio.currentTime;
  const source = audio.createBufferSource();
  const filtre = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = bruitBlanc;
  filtre.type = 'lowpass';
  filtre.frequency.setValueAtTime(2600, t);
  filtre.frequency.exponentialRampToValueAtTime(350, t + duree);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(Math.min(0.001, volume), t + duree);
  source.connect(filtre).connect(gain).connect(audio.destination);
  source.start(t, 0, duree);
}

function bruitageJeu(cle) {
  if (sonActif) window.frameElement?.jouerBruitage?.(cle);
}

/* ===== Parcours ===== */
function limiter(v, min, max) { return Math.max(min, Math.min(max, v)); }
function auHasard(min, max) { return min + Math.random() * (max - min); }
function choisir(liste) { return liste[Math.floor(Math.random() * liste.length)]; }

// Le passage libre dérive peu d'un motif à l'autre : le parcours reste toujours faisable.
function deplacerPassage(ecart, marge) {
  const min = mer.haut + marge, max = mer.bas - marge;
  const sens = Math.random() < 0.5 ? -1 : 1;
  let y = passage + sens * auHasard(ecart * 0.45, ecart);
  if (y < min || y > max) y = passage - (y - passage);
  passage = limiter(y, min, max);
  return passage;
}

function poserMotif(motif) {
  const x = prochainX;
  const avancee = limiter(x / REGLAGES.longueur, 0, 1);
  const hauteurMer = mer.bas - mer.haut;
  const ajouter = (type, dx, y, options) => objets.push({ type, x: x + dx, y, phase: Math.random() * 6.3, ...options });
  dernierMotif = motif;

  if (motif === 'porte' || motif === 'slalom') {
    const nombre = motif === 'slalom' ? 3 : 1;
    const demi = Math.max(56, 74 - avancee * 18);
    for (let i = 0; i < nombre; i++) {
      ajouter('bouees', i * 285, deplacerPassage(motif === 'slalom' ? 170 : 200, demi + 6), { demi });
      if (i) ajouter('chichi', i * 285 - 140, passage);
    }
    prochainX += (nombre - 1) * 285 + 330;
  } else if (motif === 'chichis') {
    const depart = deplacerPassage(150, 60);
    const amplitude = Math.min(38, hauteurMer * 0.1);
    for (let i = 0; i < 5; i++) ajouter('chichi', i * 62, depart + Math.sin(i * 1.25) * amplitude);
    prochainX += 4 * 62 + 280;
  } else if (motif === 'tremplin') {
    const y = deplacerPassage(170, 50);
    ajouter('tremplin', 0, y + 32);
    // Le tremplin survole un rocher et ouvre l'accès aux trophées suspendus.
    ajouter('rocher', 140, y + 6);
    for (let i = 0; i < 3; i++) {
      ajouter(TROPHEES_AIR[i], 150 + i * 72, y, { z: 105 - Math.abs(i - 1) * 16 });
    }
    prochainX += 640;
  } else if (motif === 'rochers') {
    const libre = deplacerPassage(170, 60);
    const nombre = Math.min(4, Math.round(hauteurMer / 190 + avancee));
    for (let i = 0; i < nombre; i++) {
      const y = mer.haut + 18 + (hauteurMer - 22) * (i + auHasard(0.2, 0.8)) / nombre;
      if (Math.abs(y - libre) < 66) continue;
      ajouter(choisir(['rocher', 'rocherEtoile', 'bois', 'rocherFleuri']), auHasard(-30, 60), y);
    }
    ajouter('chichi', 20, libre);
    prochainX += 370;
  } else if (motif === 'meduses') {
    const libre = deplacerPassage(160, 60);
    for (const cote of [-1, 1]) {
      const y = libre + cote * auHasard(98, 118);
      if (y > mer.haut + 10 && y < mer.bas - 5) ajouter('meduse', auHasard(-20, 90), y, { base: y, derive: 26 });
    }
    ajouter('chichi', 0, libre);
    ajouter('chichi', 75, libre);
    prochainX += 360;
  }

  // Sur un écran haut, un élément de plus anime la mer loin du passage.
  if (hauteurMer > 400 && motif !== 'slalom' && x > 1500) {
    const y = passage < (mer.haut + mer.bas) / 2 ? auHasard(passage + 170, mer.bas) : auHasard(mer.haut + 20, passage - 150);
    const type = choisir(['rocher', 'rocherEtoile', 'bois', ...TROPHEES_AIR]);
    ajouter(type, auHasard(-20, 90), limiter(y, mer.haut + 20, mer.bas));
  }
}

function completerParcours() {
  while (prochainX < distance + L + 500 && prochainX < REGLAGES.longueur - 850) {
    const choix = ['porte', 'slalom', 'chichis', 'tremplin', 'tremplin', 'rochers', 'rochers', 'meduses', 'meduses'];
    poserMotif(choisir(choix.filter((motif) => motif !== dernierMotif)));
  }
}

/* ===== Logique ===== */
function limiterJoueur() {
  joueur.cibleX = limiter(joueur.cibleX, 66, L * 0.42);
  joueur.cibleY = limiter(joueur.cibleY, mer.haut, mer.bas);
  joueur.y = limiter(joueur.y, mer.haut, mer.bas);
}

function annoncer(texte, x, y, couleur = '#ffe066', duree = 0.95) {
  particules.push({ texte, x: limiter(x, 90, L - 90), y, vx: 0, vy: -46, vie: duree, couleur });
}

function eclabousser(x, y, nombre, force = 1) {
  for (let i = 0; i < nombre; i++) {
    particules.push({
      x: x + auHasard(-30, 30), y: y + auHasard(-4, 6),
      vx: auHasard(-120, 60) * force, vy: auHasard(-230, -50) * force, poids: 620,
      vie: auHasard(0.3, 0.6), couleur: choisir(['#ffffff', '#d4f7fb', '#8be3ea']), taille: choisir([3, 3, 6])
    });
  }
}

function conseiller(cle) {
  if (conseils.has(cle)) return;
  conseils.add(cle);
  // Un seul conseil à la fois, fixe et au-dessus de la course.
  particules = particules.filter((p) => !p.conseil);
  particules.push({ conseil: true, texte: QUETE_JETSKI.conseils[cle], x: L / 2, y: mer.horizon + 26,
    vx: 0, vy: 0, vie: 2.2, couleur: '#fff5dc' });
}

function agir() {
  if (etat !== 'jeu') return;
  if (joueur.saut > 0) {
    if (!joueur.figure) {
      joueur.figure = 0.0001;
      bip(330, 880, 0.3, 'triangle', 0.12);
    }
    return;
  }
  if (jauge < REGLAGES.chichisTurbo || turbo > 0) return;
  jauge = 0;
  turbo = REGLAGES.dureeTurbo;
  traine.length = 0;
  bruitageJeu('hennissement');
  bip(160, 620, 0.5, 'sawtooth', 0.07);
  annoncer('Turbo !', joueur.x + 60, joueur.y - 100);
  majHud();
}

function gagner(points, x, y) {
  score += points;
  annoncer(`+${points}`, x, y);
}

function percuter(o) {
  vies--;
  invincible = REGLAGES.invincibilite;
  secousse = 0.35;
  elan = 0.45;
  combo = 1;
  eclabousser(joueur.x, joueur.y, 22, 1.2);
  plouf(0.5, 0.28);
  bip(220, 55, 0.35, 'sawtooth', 0.16);
  if (navigator.vibrate) navigator.vibrate(120); // non pris en charge par iPhone
  o.touche = true;
  majHud();
  if (vies <= 0) terminer(false);
}

function atterrir() {
  const rate = joueur.figure > 0;
  joueur.saut = 0;
  joueur.z = 0;
  joueur.figure = 0;
  joueur.faites = 0;
  eclabousser(joueur.x, joueur.y, rate ? 26 : 14);
  plouf(rate ? 0.5 : 0.3, 0.2);
  if (rate) {
    elan = 0.6;
    combo = 1;
    annoncer('Plat !', joueur.x + 50, joueur.y - 80, '#ffb3cb');
  }
  majHud();
}

function actualiserSaut(dt) {
  if (!joueur.saut) return;
  joueur.saut += dt;
  const t = joueur.saut / REGLAGES.dureeSaut;
  if (joueur.figure > 0) {
    joueur.figure += dt / REGLAGES.dureeFigure;
    if (joueur.figure >= 1) {
      joueur.figure = 0;
      joueur.faites++;
      bilan.figures++;
      // La deuxième figure du même saut vaut le double.
      gagner(POINTS.figure * joueur.faites, joueur.x + 40, joueur.y - joueur.z - 90);
      bip(660, 1320, 0.2, 'triangle');
      majHud();
    }
  }
  if (t >= 1) atterrir();
  else joueur.z = 4 * REGLAGES.hauteurSaut * t * (1 - t);
}

function croiser(o) {
  const { emprise, danger, bonus } = OBJETS[o.type];
  const x = o.x - distance;
  if (o.type === 'bouees') {
    if (o.jugee || x > joueur.x) return;
    o.jugee = true;
    if (Math.abs(joueur.y - o.y) < o.demi) {
      o.reussie = true;
      bilan.portes++;
      gagner(POINTS.porte * combo, joueur.x + 30, joueur.y - joueur.z - 95);
      bip(440 + combo * 70, 880 + combo * 140, 0.16, 'triangle');
      combo = Math.min(REGLAGES.comboMax, combo + 1);
    } else {
      if (combo > 1) annoncer('Combo perdu', joueur.x + 40, joueur.y - 95, '#ffb3cb');
      combo = 1;
    }
    majHud();
    return;
  }
  const [demiL, demiP] = emprise;
  // Les images sont ancrées en bas ; l'emprise est centrée un peu au-dessus.
  const ecartX = Math.abs(x - joueur.x), ecartY = Math.abs(o.y - demiP - (joueur.y - EMPRISE_JETSKI[1]));
  if (ecartX > demiL + EMPRISE_JETSKI[0] || ecartY > demiP + EMPRISE_JETSKI[1]) return;
  if (o.type === 'tremplin') {
    if (joueur.saut || o.utilise || x > joueur.x + 30) return;
    o.utilise = true;
    joueur.saut = 0.0001;
    elan = 1; // même juste après un choc, le saut passe toujours le rocher
    joueur.faites = 0;
    bip(180, 520, 0.35, 'square', 0.07);
    eclabousser(joueur.x - 30, joueur.y, 10);
    conseiller('figure');
    return;
  }
  if (bonus) {
    if (Math.abs((o.z || 0) - joueur.z) > (o.z ? 62 : 40)) return;
    o.pris = true;
    if (o.type === 'chichi') {
      bilan.chichis++;
      if (turbo <= 0) jauge = Math.min(REGLAGES.chichisTurbo, jauge + 1);
      gagner(POINTS.chichi, x, o.y - 50);
      bip(520, 1040, 0.12, 'triangle');
      if (jauge >= REGLAGES.chichisTurbo) conseiller('turbo');
    } else {
      gagner(POINTS.coquillage, x, o.y - (o.z || 0) - 40);
      bip(780, 1560, 0.14, 'sine');
    }
    majHud();
    return;
  }
  if (danger && !o.touche && joueur.z < 34 && invincible <= 0 && turbo <= 0) percuter(o);
}

function avancer(dt) {
  temps += dt;
  if (etat === 'accueil' || etat === 'fin') {
    distance += (etat === 'accueil' ? 70 : 0) * dt;
    avancerParticules(dt);
    return;
  }

  const avancee = limiter(distance / REGLAGES.longueur, 0, 1);
  elan = Math.min(1, elan + dt * 0.8);
  turbo = Math.max(0, turbo - dt);
  vitesse = (REGLAGES.vitesseDepart + (REGLAGES.vitesseFin - REGLAGES.vitesseDepart) * avancee) *
    elan * (turbo > 0 ? REGLAGES.facteurTurbo : 1);
  distance += vitesse * dt;
  // Un court répit après le turbo évite un choc au moment précis où il s'arrête.
  if (turbo > 0) invincible = Math.max(invincible, turbo + 0.45);
  invincible = Math.max(0, invincible - dt);
  secousse = Math.max(0, secousse - dt);

  if (etat === 'jeu') {
    const pas = 430 * dt;
    if (touches.has('ArrowLeft'))  joueur.cibleX -= pas;
    if (touches.has('ArrowRight')) joueur.cibleX += pas;
    if (touches.has('ArrowUp'))    joueur.cibleY -= pas;
    if (touches.has('ArrowDown'))  joueur.cibleY += pas;
    limiterJoueur();
  } else {
    joueur.cibleX = L + 180; // après l'arrivée, Blizzard file vers la droite
  }

  // En l'air, le jetski se dirige moins bien.
  const maximum = REGLAGES.vitesseLaterale * (joueur.saut ? 0.4 : 1) * dt;
  const lissage = 1 - Math.exp(-15 * dt);
  const dy = limiter((joueur.cibleY - joueur.y) * lissage, -maximum, maximum);
  joueur.x += limiter((joueur.cibleX - joueur.x) * lissage, -maximum, maximum);
  joueur.y += dy;
  joueur.inclinaison += (limiter(dy / dt / 420, -1, 1) - joueur.inclinaison) * Math.min(1, 10 * dt);
  actualiserSaut(dt);

  if (!joueur.saut && Math.random() < dt * 34) {
    particules.push({ x: joueur.x - 58, y: joueur.y - 6 + auHasard(-5, 5), vx: -vitesse * 0.75, vy: auHasard(-60, -10),
      poids: 160, vie: auHasard(0.25, 0.5), couleur: choisir(['#ffffff', '#c9f5f8']), taille: 3 });
  }
  traine.push({ x: distance + joueur.x - 52, y: joueur.y - joueur.z - 14, temps });
  while (traine.length && temps - traine[0].temps > 0.5) traine.shift();

  if (etat === 'jeu') completerParcours();
  for (const o of objets) {
    if (o.derive) o.y = limiter(o.base + Math.sin(temps * 1.7 + o.phase) * o.derive, mer.haut, mer.bas);
    if (etat !== 'jeu') continue;
    const x = o.x - distance;
    if (o.type === 'arrivee') {
      if (x <= joueur.x) franchirArrivee();
      continue;
    }
    if (o.type === 'bouees' && x < L - 40) conseiller('bouees');
    if (o.type === 'tremplin' && x < L - 40) conseiller('tremplin');
    croiser(o);
  }
  objets = objets.filter((o) => !o.pris && o.x - distance > -150);
  avancerParticules(dt);

  if (etat === 'jeu') {
    tempsRestant = Math.max(0, tempsRestant - dt);
    if (tempsRestant === 0) {
      majChrono();
      terminer(false, 'Temps écoulé !');
    }
  }

  if (etat === 'arrivee') {
    finDans -= dt;
    if (finDans <= 0) terminer(true);
  }
}

function avancerParticules(dt) {
  for (let i = particules.length - 1; i >= 0; i--) {
    const p = particules[i];
    p.vy += (p.poids || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vie -= dt;
    if (p.vie <= 0) particules.splice(i, 1);
  }
}

function franchirArrivee() {
  etat = 'arrivee';
  doigt = null;
  touches.clear();
  finDans = 1.3;
  gagner(POINTS.vie * vies, L / 2, mer.haut + 110);
  annoncer(QUETE_JETSKI.victoire, L / 2, mer.haut + 75, '#ffffff', 1.3);
  bruitageJeu('mission');
  for (let i = 0; i < 46; i++) {
    particules.push({ x: auHasard(0, L), y: auHasard(mer.horizon - 40, mer.haut + 60), vx: auHasard(-40, 40), vy: auHasard(-120, 60),
      poids: 220, vie: auHasard(0.8, 1.4), couleur: choisir(ARC_EN_CIEL), taille: 6 });
  }
  majHud();
}

/* ===== Dessins ===== */
const ARC_EN_CIEL = ['#f081a8', '#f4ab81', '#ffe6a1', '#a1dfb7', '#9dd8ef', '#bca5ed'];

function poserImage(cadre, x, y, taille = 1) {
  const [sx, sy, l, h] = CADRES[cadre];
  ctx.drawImage(planche, sx, sy, l, h, Math.round(x - l * taille / 2), Math.round(y - h * taille), l * taille, h * taille);
}

function poserDessin(nom, x, y, taille) {
  const image = DESSINS[nom];
  ctx.drawImage(image, Math.round(x - image.width * taille / 2), Math.round(y - image.height * taille),
    image.width * taille, image.height * taille);
}

function defiler(fond, y, vitesseFond) {
  const decalage = (distance * vitesseFond) % fond.motif;
  ctx.drawImage(fond.image, -decalage, y, fond.image.width * PIXEL, fond.image.height * PIXEL);
}

function ombreEau(x, y, demi, opacite = 0.28) {
  ctx.fillStyle = `rgba(16,74,104,${opacite})`;
  ctx.fillRect(Math.round(x - demi), Math.round(y - 5), demi * 2, 6);
  ctx.fillRect(Math.round(x - demi * 0.78), Math.round(y - 8), demi * 1.56, 12);
}

function ecume(x, y, demi, phase) {
  const souffle = Math.round(Math.sin(temps * 3 + phase) * 1.5) * 3;
  ctx.fillStyle = 'rgba(240,253,255,.85)';
  ctx.fillRect(Math.round(x - demi - 3 + souffle), Math.round(y - 3), demi * 0.8, 3);
  ctx.fillRect(Math.round(x + demi * 0.25 - souffle), Math.round(y - 3), demi * 0.8, 3);
  ctx.fillRect(Math.round(x - demi * 0.5), Math.round(y), demi + souffle, 3);
}

function dessinerObjet(o) {
  const x = o.x - distance;
  if (x < -140 || x > L + 160) return;
  const { cadre, dessin, echelle: taille, emprise, bonus } = OBJETS[o.type];
  const flot = Math.round(Math.sin(temps * 2.6 + o.phase) * 2);
  if (o.type === 'tremplin') {
    ombreEau(x, o.y + 2, 54);
    poserDessin(dessin, x, o.y + 4, taille);
    ecume(x, o.y + 4, 50, o.phase);
    return;
  }
  if (bonus) {
    const z = o.z || 0;
    ombreEau(x, o.y, z ? 13 : 16, z ? 0.2 : 0.28);
    // Halo doré = à ramasser
    ctx.fillStyle = 'rgba(255,224,102,.34)';
    ctx.beginPath();
    ctx.arc(x, o.y - z - 26 + flot, 32 + Math.sin(temps * 5 + o.phase) * 2, 0, Math.PI * 2);
    ctx.fill();
    poserImage(cadre, x, o.y - z - (o.type === 'chichi' ? 0 : 10) + flot, taille);
    return;
  }
  ombreEau(x, o.y - 2, emprise[0]);
  if (cadre) poserImage(cadre, x, o.y + (o.type === 'bois' ? flot : 0), taille);
  else poserDessin(dessin, x, o.y + flot, taille);
  ecume(x, o.y - 1, emprise[0], o.phase);
}

function dessinerBouee(o, sens) {
  const x = o.x - distance, y = o.y + sens * (o.demi + 12);
  if (x < -60 || x > L + 60) return;
  ombreEau(x, y, 17);
  poserDessin(sens < 0 ? 'boueeRose' : 'boueeViolette', x, y + 2 + Math.round(Math.sin(temps * 3 + sens) * 2), 2);
  ecume(x, y, 16, sens);
}

// Repères au ras de l'eau : ils montrent le couloir entre les deux bouées.
function dessinerCouloir(o) {
  const x = Math.round(o.x - distance);
  if (x < -40 || x > L + 40) return;
  ctx.fillStyle = o.reussie ? 'rgba(255,224,102,.85)' : o.jugee ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.5)';
  for (let y = o.y - o.demi + 9; y < o.y + o.demi - 6; y += 15) ctx.fillRect(x - 3, Math.round(y), 6, 9);
}

function dessinerArrivee(o) {
  const x = Math.round(o.x - distance);
  if (x > L + 80 || x < -140) return;
  const cote = 15;
  ctx.globalAlpha = 0.86;
  for (let y = mer.haut - 22, ligne = 0; y < mer.rivage - 8; y += cote, ligne++) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = (ligne + i) % 2 ? '#fff5ee' : '#442956';
      ctx.fillRect(x + i * cote, y, cote, Math.min(cote, mer.rivage - 8 - y));
    }
  }
  ctx.globalAlpha = 1;
  const milieu = x + cote * 1.5;
  poserDessin('boueeRose', milieu, mer.haut - 12, 3);
  // Pancarte en bois, comme les plaques du village.
  ctx.fillStyle = '#392b38';
  ctx.fillRect(milieu - 62, mer.haut + 14, 124, 38);
  ctx.fillStyle = '#efbf60';
  ctx.fillRect(milieu - 59, mer.haut + 17, 118, 32);
  ctx.fillStyle = '#653d2d';
  ctx.fillRect(milieu - 56, mer.haut + 20, 112, 26);
  ctx.fillStyle = '#fff4da';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARRIVÉE', milieu, mer.haut + 34);
}

function dessinerJoueur() {
  const { x, y, z, figure, inclinaison } = joueur;
  ombreEau(x, y + 1, 52 - z * 0.12, 0.32 - z * 0.001);
  if (turbo > 0) {
    // Même arc-en-ciel que la traînée du Cessna.
    for (let i = 1; i < traine.length; i++) {
      const p = traine[i], precedent = traine[i - 1];
      ctx.globalAlpha = Math.max(0, 0.85 * (1 - (temps - p.temps) / 0.5));
      ARC_EN_CIEL.forEach((couleur, bande) => {
        ctx.fillStyle = couleur;
        ctx.fillRect(Math.floor(precedent.x - distance), Math.round((p.y - 9 + bande * 4) / 2) * 2, Math.ceil(p.x - precedent.x), 4);
      });
    }
    ctx.globalAlpha = 1;
  }
  // Clignote après un choc, mais reste entière pendant le turbo.
  if (invincible > 0 && turbo <= 0 && Math.floor(invincible * 10) % 2) return;
  const flot = z ? 0 : Math.round(Math.sin(temps * 9) * 1.5);
  const montee = joueur.saut ? limiter((joueur.saut / REGLAGES.dureeSaut - 0.5) * 0.8, -0.4, 0.4) : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - z + flot) - 38);
  ctx.rotate(montee + inclinaison * 0.13 - (turbo > 0 && !z ? 0.1 : 0) - figure * Math.PI * 2);
  // Pose du galop allongé : les sabots avant arrivent sur le guidon.
  if (blizzard.naturalWidth) ctx.drawImage(blizzard, 262, 0, 131, 108, -62, -50, 111, 92);
  const { jetski } = DESSINS;
  ctx.drawImage(jetski, -58, -20, jetski.width * 2, jetski.height * 2);
  ctx.restore();
  if (!z) ecume(x, y + 1, 48, 0);
}

// Le bord de plage défile au premier plan, avec un décor qui se répète.
const DECOR_PLAGE = [
  ['parasolRose', 60, 74, 0.8], ['serviette', 160, 80, 0.8], ['petitPalmier', 262, 60, 1], ['chateau', 372, 70, 0.75],
  ['coquillage', 455, 60, 0.45], ['planche', 540, 88, 0.62], ['transat', 640, 84, 0.72], ['parasolViolet', 735, 72, 0.8],
  ['glaciere', 815, 78, 0.6], ['etoileMer', 900, 54, 0.45], ['palmier', 1040, 92, 0.75], ['escargot', 1140, 56, 0.45],
  ['petitPalmier', 1235, 66, 1]
];
const TOUR_PLAGE = 1320;

function dessinerPlage() {
  defiler(fonds.sable, mer.rivage, 1);
  defiler(fonds.rivage, mer.rivage - 27 + Math.round(Math.sin(temps * 1.6)) * 3, 1);
  const proportion = (H - mer.rivage) / 125;
  for (const [cadre, x, y, taille] of DECOR_PLAGE) {
    const ecran = ((x - distance) % TOUR_PLAGE + TOUR_PLAGE) % TOUR_PLAGE;
    // Le second passage couvre les objets à cheval sur le bord gauche.
    for (const position of [ecran, ecran - TOUR_PLAGE]) {
      if (position > -130 && position < L + 130) poserImage(cadre, position, mer.rivage + y * proportion, taille);
    }
  }
}

function dessiner() {
  if (!fonds) {
    ctx.fillStyle = '#35b8c9';
    ctx.fillRect(0, 0, L, H);
    return;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (secousse > 0) ctx.translate(auHasard(-22, 22) * secousse, auHasard(-22, 22) * secousse);
  defiler(fonds.ciel, 0, 0.05);
  defiler(fonds.nuages, 0, 0.11);
  defiler(fonds.eau, mer.horizon, 1);
  const profondeur = ctx.createLinearGradient(0, mer.horizon, 0, mer.rivage);
  profondeur.addColorStop(0, 'rgba(18,84,160,.5)');
  profondeur.addColorStop(0.5, 'rgba(18,110,170,.12)');
  profondeur.addColorStop(1, 'rgba(170,255,235,.16)');
  ctx.fillStyle = profondeur;
  ctx.fillRect(-20, mer.horizon, L + 40, mer.rivage - mer.horizon);
  ctx.fillStyle = 'rgba(232,251,255,.75)';
  ctx.fillRect(-20, mer.horizon, L + 40, 3);
  dessinerPlage();

  if (etat === 'accueil') {
    ctx.restore();
    return;
  }

  // À plat d'abord, puis tout ce qui dépasse de l'eau du plus loin au plus proche.
  for (const o of objets) {
    if (o.type === 'bouees') dessinerCouloir(o);
    else if (o.type === 'arrivee') dessinerArrivee(o);
  }
  const elements = [{ y: joueur.y + (joueur.z > 20 ? 60 : 0), tracer: dessinerJoueur }];
  for (const o of objets) {
    if (o.type === 'arrivee') continue;
    if (o.type === 'bouees') {
      for (const sens of [-1, 1]) elements.push({ y: o.y + sens * (o.demi + 12), tracer: () => dessinerBouee(o, sens) });
    } else elements.push({ y: o.y - (o.type === 'tremplin' ? 34 : 0), tracer: () => dessinerObjet(o) });
  }
  elements.sort((a, b) => a.y - b.y).forEach(({ tracer }) => tracer());

  for (const p of particules) {
    ctx.globalAlpha = Math.min(1, p.vie * 3);
    if (p.texte) {
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#442956';
      // Un conseil peut être plus large qu'un petit écran.
      ctx.strokeText(p.texte, p.x, p.y, L - 24);
      ctx.fillStyle = p.couleur;
      ctx.fillText(p.texte, p.x, p.y, L - 24);
    } else {
      ctx.fillStyle = p.couleur;
      ctx.fillRect(Math.round(p.x / 3) * 3, Math.round(p.y / 3) * 3, p.taille, p.taille);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/* ===== Interface ===== */
let etatAction = '';

function majHud() {
  $('score').textContent = score;
  $('vies').textContent = '❤️'.repeat(Math.max(0, vies)) + '🖤'.repeat(REGLAGES.vies - Math.max(0, vies));
  $('combo').textContent = combo > 1 ? `Combo ×${combo}` : '';
}

function majJauges() {
  majChrono();
  const part = Math.round(limiter(distance / (REGLAGES.longueur - joueur.x), 0, 1) * 100);
  $('parcours').firstElementChild.style.width = `${part}%`;
  if ($('parcours').getAttribute('aria-valuenow') !== String(part)) $('parcours').setAttribute('aria-valuenow', part);
  const figure = joueur.saut > 0;
  const pret = figure ? !joueur.figure : jauge >= REGLAGES.chichisTurbo && turbo <= 0;
  const niveau = figure ? 100 : turbo > 0 ? turbo / REGLAGES.dureeTurbo * 100 : jauge / REGLAGES.chichisTurbo * 100;
  const cle = `${figure}|${pret}|${Math.round(niveau)}`;
  if (cle === etatAction) return;
  etatAction = cle;
  const bouton = $('btn-action');
  bouton.classList.toggle('pret', pret);
  bouton.firstElementChild.style.height = `${niveau}%`;
  bouton.lastElementChild.textContent = figure ? 'Figure !' : 'Turbo';
  bouton.setAttribute('aria-label', figure ? 'Figure' : 'Turbo');
}

function majChrono() {
  const texte = `${Math.ceil(tempsRestant)} s`;
  if ($('chrono').textContent !== texte) $('chrono').textContent = texte;
}

function montrer(ecran) {
  for (const id of ['ecran-accueil', 'ecran-pause', 'ecran-fin']) $(id).classList.toggle('cache', id !== ecran);
  $('btn-action').classList.toggle('cache', ecran !== null);
}

function demarrer() {
  activerAudio();
  reinitialiser();
  etat = 'jeu';
  majChrono();
  doigt = null;
  touches.clear();
  montrer(null);
  $('hud').classList.remove('cache');
  document.activeElement?.blur?.();
}

let etatAvantPause = 'jeu';
function mettreEnPause() {
  if (etat !== 'jeu' && etat !== 'arrivee') return;
  etatAvantPause = etat;
  etat = 'pause';
  doigt = null;
  touches.clear();
  montrer('ecran-pause');
  $('btn-reprendre').focus({ preventScroll: true });
}

function reprendre() {
  if (etat !== 'pause') return;
  activerAudio();
  etat = etatAvantPause;
  montrer(null);
  document.activeElement?.blur?.();
}

function terminer(reussi, titre = reussi ? QUETE_JETSKI.victoire : QUETE_JETSKI.defaite) {
  etat = 'fin';
  doigt = null;
  touches.clear();
  if (!reussi) bruitageJeu('erreur');
  const nouveau = score > record;
  if (nouveau) { record = score; ecrireRecord(record); }
  $('titre-fin').textContent = titre;
  $('replique-fin').textContent = reussi ? QUETE_JETSKI.repliqueVictoire : QUETE_JETSKI.repliqueDefaite;
  $('score-final').textContent = score;
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  $('detail-final').textContent =
    `${pluriel(bilan.portes, 'porte')} · ${pluriel(bilan.figures, 'figure')} · ${pluriel(bilan.chichis, 'chichi')}`;
  $('record-final').textContent = nouveau ? '🏆 Nouveau record !' : `Record : ${record}`;
  montrer('ecran-fin');
  $('hud').classList.add('cache');
  // Petit délai pour ne pas relancer la partie par accident
  $('btn-rejouer').disabled = true;
  setTimeout(() => {
    $('btn-rejouer').disabled = false;
    if (etat === 'fin') $('btn-rejouer').focus({ preventScroll: true });
  }, 700);
}

/* ===== Commandes ===== */
let doigt = null; // doigt qui pilote : { id, x, y, departX, departY, debut }
const touches = new Set();

// On déplace le jetski du même mouvement que le doigt : le pouce ne le cache pas
canvas.addEventListener('pointerdown', (e) => {
  if (etat !== 'jeu' || doigt) return;
  doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, departX: e.clientX, departY: e.clientY, debut: e.timeStamp };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sans importance */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (etat !== 'jeu' || !doigt || e.pointerId !== doigt.id) return;
  joueur.cibleX += (e.clientX - doigt.x) / echelle * REGLAGES.sensibilite;
  joueur.cibleY += (e.clientY - doigt.y) / echelle * REGLAGES.sensibilite;
  doigt.x = e.clientX;
  doigt.y = e.clientY;
  limiterJoueur();
});
canvas.addEventListener('pointerup', (e) => {
  if (!doigt || e.pointerId !== doigt.id) return;
  // Un appui bref sans glisser vaut le bouton d'action.
  const bref = e.timeStamp - doigt.debut < 220 &&
    Math.hypot(e.clientX - doigt.departX, e.clientY - doigt.departY) < 10;
  doigt = null;
  if (bref) agir();
});
canvas.addEventListener('pointercancel', (e) => { if (doigt?.id === e.pointerId) doigt = null; });
$('btn-action').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  agir();
});

window.addEventListener('keydown', (e) => {
  if (e.key.startsWith('Arrow')) {
    if (etat === 'jeu') touches.add(e.key);
    e.preventDefault();
  }
  if ((e.key === ' ' || e.key === 'Enter') && etat === 'jeu') {
    e.preventDefault();
    if (!e.repeat) agir();
  }
  if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) {
    if (etat === 'pause') reprendre();
    else mettreEnPause();
  }
});
window.addEventListener('keyup', (e) => touches.delete(e.key));
window.addEventListener('blur', () => touches.clear());

$('btn-jouer').addEventListener('click', demarrer);
$('btn-rejouer').addEventListener('click', demarrer);
$('btn-reprendre').addEventListener('click', reprendre);
$('btn-pause').addEventListener('click', mettreEnPause);
$('intro-jetski').textContent = QUETE_JETSKI.introduction;
$('consignes-jetski').textContent = QUETE_JETSKI.consignes;
$('consignes-clavier').textContent = QUETE_JETSKI.clavier;
$('vies-depart').textContent = `${REGLAGES.vies} vies`;
if (window.parent !== window) {
  for (const id of ['btn-retour-intro', 'btn-retour-pause', 'btn-retour']) {
    $(id).classList.remove('cache');
    $(id).addEventListener('click', () =>
      window.parent.postMessage('jetski-retour-plage', window.location.origin));
  }
}
document.addEventListener('click', (evenement) => {
  if (sonActif && evenement.target.closest?.('button')) window.frameElement?.jouerClic?.();
}, true);
$('btn-son').addEventListener('click', () => {
  sonActif = !sonActif;
  $('btn-son').textContent = sonActif ? '🔊' : '🔇';
  $('btn-son').blur();
});

document.addEventListener('visibilitychange', () => { if (document.hidden) mettreEnPause(); });
document.addEventListener('touchmove', (e) => {
  if (etat === 'jeu') e.preventDefault();
}, { passive: false });
window.addEventListener('resize', () => {
  redimensionner();
  if (window.parent !== window && matchMedia('(orientation: landscape) and (pointer: coarse)').matches) {
    mettreEnPause();
  }
});

/* ===== Démarrage ===== */
redimensionner();
reinitialiser();

// Icônes de la légende sur l'écran d'accueil
function dessinerLegende() {
  for (const icone of document.querySelectorAll('canvas[data-objet]')) {
    icone.width = icone.height = 96;
    const c = icone.getContext('2d');
    c.imageSmoothingEnabled = false;
    const nom = icone.dataset.objet;
    if (nom === 'bouees') {
      c.drawImage(DESSINS.boueeRose, 2, 10, 45, 75);
      c.drawImage(DESSINS.boueeViolette, 49, 10, 45, 75);
    } else if (nom === 'chichi') {
      const [x, y, l, h] = CADRES.chichi;
      c.drawImage(planche, x, y, l, h, 15, 1, l * 0.94, h * 0.94);
    } else {
      const image = DESSINS[nom];
      const taille = Math.min(96 / image.width, 96 / image.height);
      c.drawImage(image, (96 - image.width * taille) / 2, (96 - image.height * taille) / 2, image.width * taille, image.height * taille);
    }
  }
}
const planchePrete = () => {
  preparerFonds();
  dessinerLegende();
};
if (planche.complete && planche.naturalWidth) planchePrete();
else planche.addEventListener('load', planchePrete);

let avant = performance.now();
function boucle(maintenant) {
  const dt = limiter((maintenant - avant) / 1000, 0.001, 0.033);
  avant = maintenant;
  if (etat !== 'pause') avancer(dt);
  dessiner();
  if (etat === 'jeu' || etat === 'arrivee') majJauges();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

if (window.parent !== window) {
  Promise.all([planche.decode(), blizzard.decode()]).then(() => {
    requestAnimationFrame(() => requestAnimationFrame(() =>
      window.parent.postMessage({ type: 'mini-jeu-pret' }, location.origin)));
  }, () => window.parent.postMessage({ type: 'mini-jeu-pret', erreur: true }, location.origin));
}
