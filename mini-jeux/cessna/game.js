'use strict';

/* ===== Réglages (modifie-les pour changer la difficulté) ===== */
const REGLAGES = {
  dureeVol: 30,           // secondes à tenir pour réussir le vol
  tempsPlume: 20,          // secondes de vol effectif avant l'apparition de la plume
  vies: 3,
  vitesseDepart: 180,      // vitesse de défilement au début
  vitesseMax: 430,
  acceleration: 3.5,       // gain de vitesse par seconde
  delaiDepart: 0.85,       // secondes entre deux objets au début
  delaiMin: 0.40,
  partSaladeDepart: 0.35,  // proportion de salades au début
  partSaladeMax: 0.55,
  invincibilite: 1.6,      // secondes après un choc
  sensibilite: 1.25        // déplacement de l'avion par rapport au doigt
};

const OBJETS = {
  cigarette: { points: 10, rayon: 22 },
  vape:      { points: 20, rayon: 22 },
  biere:     { points: 30, rayon: 24 },
  salade:    { points: 0,  rayon: 20 },
  plume:     { rayon: 21 }
};

/* ===== Canvas et mise à l'échelle ===== */
const canvas = document.getElementById('jeu');
const ctx = canvas.getContext('2d');
const blizzard = new Image();
blizzard.src = '../../assets/blizzard_galop.webp';
const trainee = new TraineeCessna();
let L = 400, H = 800, echelle = 1; // dimensions "logiques" du jeu

function redimensionner() {
  const w = window.innerWidth, h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  echelle = Math.min(w / 400, h / 700);
  L = w / echelle;
  H = h / echelle;
  ctx.setTransform(dpr * echelle, 0, 0, dpr * echelle, 0, 0);
  if (avion) limiterAvion();
  trainee.effacer();
  objets?.forEach((o) => { if (o.type === 'plume') o.x = L / 2; });
}

/* ===== État du jeu ===== */
const $ = id => document.getElementById(id);
const compteurTemps = $('temps-restant');
let etat = 'accueil'; // accueil | jeu | pause | fin
let avion, objets, particules, nuages;
let score, vies, vitesse, temps, prochainObjet, invincible, secousse, recolte, dernierX, plumeAPlacer;
let record = lireRecord();

function lireRecord() {
  try { return Number(localStorage.getItem('cessna-record')) || 0; } catch (e) { return 0; }
}
function ecrireRecord(v) {
  try { localStorage.setItem('cessna-record', String(v)); } catch (e) { /* stockage indisponible */ }
}

function reinitialiser() {
  avion = { x: L / 2, y: H * 0.78, cibleX: L / 2, cibleY: H * 0.78, inclinaison: 0, helice: 0 };
  trainee.effacer();
  objets = [];
  particules = [];
  score = 0;
  vies = REGLAGES.vies;
  vitesse = REGLAGES.vitesseDepart;
  temps = 0;
  prochainObjet = 0.6;
  plumeAPlacer = window.frameElement?.plumeDisponible?.() === true;
  invincible = 0;
  secousse = 0;
  dernierX = -999;
  recolte = { cigarette: 0, vape: 0, biere: 0 };
  majHud();
  afficherTemps(REGLAGES.dureeVol);
}

function creerNuages() {
  nuages = Array.from({ length: 9 }, () => ({
    x: Math.random() * L,
    y: Math.random() * H,
    t: 0.5 + Math.random() * 0.9
  }));
}

/* ===== Sons (générés, aucun fichier nécessaire) ===== */
let audio = null, sonActif = true;

function activerAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audio) audio = new AC();
  if (audio.state !== 'running') audio.resume();
}

function bip(frequence, fin, duree, type = 'sine', volume = 0.18) {
  if (!audio || !sonActif) return;
  volume *= window.frameElement?.volumeBruitages?.() ?? 1;
  if (volume === 0) return;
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

/* ===== Logique ===== */
function limiter(v, min, max) { return Math.max(min, Math.min(max, v)); }

function limiterAvion() {
  avion.cibleX = limiter(avion.cibleX, 46, L - 46);
  avion.cibleY = limiter(avion.cibleY, 130, H - 70);
  avion.x = limiter(avion.x, 46, L - 46);
  avion.y = limiter(avion.y, 130, H - 70);
}

function apparition() {
  const partSalade = Math.min(REGLAGES.partSaladeMax, REGLAGES.partSaladeDepart + temps * 0.004);
  let type = 'salade';
  if (Math.random() > partSalade) {
    const r = Math.random();
    type = r < 0.45 ? 'cigarette' : r < 0.78 ? 'vape' : 'biere';
  }
  // Évite que deux objets successifs se superposent
  let x, essais = 0;
  do {
    x = 32 + Math.random() * (L - 64);
    essais++;
  } while (Math.abs(x - dernierX) < 80 && essais < 12);
  dernierX = x;
  objets.push({ type, x, y: -50, phase: Math.random() * Math.PI * 2 });
}

// L'avion est approché par des cercles : [décalage x, décalage y, rayon]
const CORPS = [[0, -26, 11], [0, -6, 13], [0, 16, 9], [0, 32, 8]];
const AILES = [[-24, -8, 10], [24, -8, 10], [-40, -8, 9], [40, -8, 9]];

function touche(objet, cercles, marge) {
  const r = OBJETS[objet.type].rayon + marge;
  return cercles.some(([dx, dy, rc]) =>
    Math.hypot(objet.x - (avion.x + dx), objet.y - (avion.y + dy)) < r + rc);
}

function eclats(x, y, couleur, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 150;
    particules.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 0.55, couleur });
  }
}

function collecter(o) {
  if (o.type === 'plume') {
    if (window.frameElement?.enregistrerPlume?.()) {
      eclats(o.x, o.y, '#ffe066', 15);
      particules.push({ x: limiter(o.x, 76, L - 76), y: o.y, vx: 0, vy: -45,
        vie: 1.4, texte: 'Plume dorée' });
      bip(520, 1040, 0.22, 'triangle');
    }
    return;
  }
  const pts = OBJETS[o.type].points;
  score += pts;
  recolte[o.type]++;
  eclats(o.x, o.y, '#ffe066', 10);
  particules.push({ x: o.x, y: o.y, vx: 0, vy: -60, vie: 0.8, texte: '+' + pts });
  bip(520, 1040, 0.14, 'triangle');
  majHud();
}

function percuter(o) {
  vies--;
  invincible = REGLAGES.invincibilite;
  secousse = 0.35;
  eclats(o.x, o.y, '#6fcf4b', 18);
  bip(220, 55, 0.35, 'sawtooth', 0.22);
  if (navigator.vibrate) navigator.vibrate(120); // non pris en charge par iPhone
  majHud();
  if (vies <= 0) terminer(false);
}

function avancer(dt) {
  // Le décor continue de défiler même sur l'écran d'accueil
  const v = etat === 'jeu' ? vitesse : 90;
  for (const n of nuages) {
    n.y += v * 0.35 * n.t * dt;
    if (n.y - 60 * n.t > H) { n.y = -60 * n.t; n.x = Math.random() * L; }
  }
  avion.helice += dt * 45;
  if (etat !== 'jeu') return;

  temps += dt;
  const restant = Math.max(0, REGLAGES.dureeVol - temps);
  afficherTemps(restant);
  if (restant === 0) {
    terminer(true);
    return;
  }

  vitesse = Math.min(REGLAGES.vitesseMax, vitesse + REGLAGES.acceleration * dt);
  invincible = Math.max(0, invincible - dt);
  secousse = Math.max(0, secousse - dt);

  // Clavier (pour tester sur ordinateur)
  const pas = 360 * dt;
  if (touches.has('ArrowLeft'))  avion.cibleX -= pas;
  if (touches.has('ArrowRight')) avion.cibleX += pas;
  if (touches.has('ArrowUp'))    avion.cibleY -= pas;
  if (touches.has('ArrowDown'))  avion.cibleY += pas;
  limiterAvion();

  const ancienX = avion.x;
  const lissage = 1 - Math.exp(-18 * dt);
  avion.x += (avion.cibleX - avion.x) * lissage;
  avion.y += (avion.cibleY - avion.y) * lissage;
  const cibleInclinaison = limiter((avion.x - ancienX) / Math.max(dt, 0.001) / 500, -1, 1);
  avion.inclinaison += (cibleInclinaison - avion.inclinaison) * Math.min(1, 10 * dt);
  trainee.avancer(dt, avion.x, avion.y + 43, vitesse);

  prochainObjet -= dt;
  if (prochainObjet <= 0) {
    apparition();
    const delai = Math.max(REGLAGES.delaiMin, REGLAGES.delaiDepart - temps * 0.006);
    // Écran large (paysage) : davantage d'objets
    prochainObjet = delai * limiter(400 / L, 0.55, 1);
  }

  // Déjà visible à 20 s, la plume descend au milieu du couloir de pilotage.
  if (plumeAPlacer && temps >= REGLAGES.tempsPlume) {
    plumeAPlacer = false;
    objets.push({ type: 'plume', x: L / 2, y: 130, phase: 0 });
  }

  for (let i = objets.length - 1; i >= 0; i--) {
    const o = objets[i];
    o.y += vitesse * dt;
    o.phase += dt * 3;
    if (o.type === 'salade') {
      // Les salades ne touchent qu'avec une zone un peu réduite (plus juste pour le joueur)
      if (invincible <= 0 && (touche(o, CORPS, -3) || touche(o, AILES, -5))) {
        objets.splice(i, 1);
        percuter(o);
        if (etat !== 'jeu') return;
        continue;
      }
    } else if (touche(o, CORPS, 2) || touche(o, AILES, 2)) {
      objets.splice(i, 1);
      collecter(o);
      continue;
    }
    if (o.y > H + 60) objets.splice(i, 1);
  }

  for (let i = particules.length - 1; i >= 0; i--) {
    const p = particules[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vie -= dt;
    if (p.vie <= 0) particules.splice(i, 1);
  }
}

/* ===== Dessins ===== */
function dessinerCigarette(c) {
  c.save();
  c.rotate(-0.6);
  rectRond(c, -26, -5, 52, 10, 3);
  remplir(c, '#fdfdfd');
  c.fillStyle = '#e09a45';
  c.fillRect(9, -5, 17, 10);
  c.fillStyle = '#b8732b';
  c.fillRect(9, -5, 2, 10);
  c.fillStyle = '#8a8f94';
  c.fillRect(-28, -5, 5, 10);
  c.fillStyle = '#ff5b2e';
  c.fillRect(-24, -5, 3, 10);
  c.lineWidth = 1;
  c.strokeStyle = '#6b6f73';
  c.strokeRect(-28, -5, 54, 10);
  c.restore();
  // Fumée
  c.strokeStyle = 'rgba(255,255,255,.85)';
  c.lineWidth = 2.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-22, 8);
  c.bezierCurveTo(-30, -2, -14, -8, -22, -22);
  c.stroke();
}

function dessinerVape(c) {
  c.save();
  c.rotate(0.35);
  rectRond(c, -6, -30, 12, 12, 4);
  remplir(c, '#2d3436');
  const g = c.createLinearGradient(-12, -20, 12, 28);
  g.addColorStop(0, '#ff5fa2');
  g.addColorStop(0.5, '#8e5cf7');
  g.addColorStop(1, '#22c1e0');
  rectRond(c, -12, -21, 24, 49, 6);
  remplir(c, g);
  c.lineWidth = 1.5;
  c.strokeStyle = '#2b1b4a';
  c.stroke();
  c.save();
  c.translate(0, 3);
  c.rotate(-Math.PI / 2);
  c.fillStyle = '#fff';
  c.font = '900 15px -apple-system, Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('JNR', 0, 0);
  c.restore();
  c.restore();
}

function dessinerBiere(c) {
  // Goulot et corps de la bouteille
  c.beginPath();
  c.moveTo(-5, -27);
  c.lineTo(5, -27);
  c.lineTo(5, -15);
  c.bezierCurveTo(6, -8, 13, -8, 13, 1);
  c.lineTo(13, 26);
  c.quadraticCurveTo(13, 31, 8, 31);
  c.lineTo(-8, 31);
  c.quadraticCurveTo(-13, 31, -13, 26);
  c.lineTo(-13, 1);
  c.bezierCurveTo(-13, -8, -6, -8, -5, -15);
  c.closePath();
  remplir(c, '#8a4b12');
  c.lineWidth = 1.5;
  c.strokeStyle = '#4a2605';
  c.stroke();
  // Capsule
  rectRond(c, -7, -31, 14, 6, 2);
  remplir(c, '#f2c94c');
  // Étiquette
  rectRond(c, -13, 4, 26, 17, 2);
  remplir(c, '#fff3d0');
  c.fillStyle = '#7a1f12';
  c.font = '900 9px -apple-system, Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('BIÈRE', 0, 13);
  // Reflet
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(-9, -2, 3, 5);
  c.fillRect(-9, 22, 3, 6);
}

function dessinerSalade(c) {
  c.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2;
    const am = (i - 0.5) / n * Math.PI * 2;
    const x = Math.cos(a) * 21, y = Math.sin(a) * 25;
    if (i === 0) c.moveTo(x, y);
    else c.quadraticCurveTo(Math.cos(am) * 30, Math.sin(am) * 34, x, y);
  }
  c.closePath();
  remplir(c, '#63c23c');
  c.lineWidth = 2;
  c.strokeStyle = '#2e7d1f';
  c.stroke();
  // Nervures
  c.strokeStyle = '#d4f5b5';
  c.lineCap = 'round';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 30);
  c.quadraticCurveTo(-3, 2, 1, -18);
  c.stroke();
  c.lineWidth = 1.8;
  c.beginPath();
  for (const [y, dx] of [[12, 15], [0, 14], [-11, 9]]) {
    c.moveTo(-1, y); c.quadraticCurveTo(-8, y - 3, -dx, y - 10);
    c.moveTo(-1, y); c.quadraticCurveTo(7, y - 3, dx, y - 10);
  }
  c.stroke();
}

const DESSINS = {
  cigarette: dessinerCigarette,
  vape: dessinerVape,
  biere: dessinerBiere,
  salade: dessinerSalade,
  plume: (c) => dessinerMotifDore(c, 'plume', true, -22, -22, 5)
};

function dessinerNuage(n) {
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.scale(n.t, n.t);
  ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + n.t * 0.2) + ')';
  ctx.beginPath();
  for (const [x, y, r] of [[-30, 6, 18], [-8, -4, 28], [22, 2, 22], [42, 10, 13]]) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function dessiner() {
  const ciel = ctx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, '#2f8fdc');
  ciel.addColorStop(1, '#8fd0f5');
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, L, H);
  nuages.forEach(dessinerNuage);

  if (etat === 'accueil') return;

  ctx.save();
  if (secousse > 0) {
    ctx.translate((Math.random() - 0.5) * 22 * secousse, (Math.random() - 0.5) * 22 * secousse);
  }

  if (etat !== 'fin') trainee.dessiner(ctx);
  for (const o of objets) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.type !== 'salade') {
      // Halo doré = à ramasser
      ctx.beginPath();
      ctx.arc(0, 0, 33 + Math.sin(o.phase * 2) * 2, 0, Math.PI * 2);
      remplir(ctx, 'rgba(255,224,102,.38)');
      ctx.rotate(Math.sin(o.phase) * 0.15);
    } else {
      ctx.rotate(Math.sin(o.phase * 0.7) * 0.7);
    }
    DESSINS[o.type](ctx);
    ctx.restore();
  }

  // L'avion clignote pendant l'invincibilité
  if (invincible <= 0 || Math.floor(invincible * 10) % 2 === 0) {
    ctx.save();
    ctx.translate(avion.x, avion.y);
    dessinerCessna(ctx, avion.helice, avion.inclinaison, blizzard);
    ctx.restore();
  }

  for (const p of particules) {
    ctx.globalAlpha = Math.min(1, p.vie * 2);
    if (p.texte) {
      ctx.font = '900 22px -apple-system, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#7a4b00';
      ctx.strokeText(p.texte, p.x, p.y);
      ctx.fillStyle = '#ffe066';
      ctx.fillText(p.texte, p.x, p.y);
    } else {
      ctx.fillStyle = p.couleur;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/* ===== Interface ===== */
function afficherTemps(secondes) {
  const texte = `Temps restant : ${Math.ceil(secondes)} s`;
  if (compteurTemps.textContent !== texte) compteurTemps.textContent = texte;
}

function majHud() {
  $('score').textContent = score;
  $('vies').textContent = '❤️'.repeat(Math.max(0, vies)) + '🖤'.repeat(REGLAGES.vies - Math.max(0, vies));
  $('compteurs').textContent =
    `Clopes ${recolte.cigarette} · Vapes ${recolte.vape} · Bières ${recolte.biere}`;
}

function montrer(ecran) {
  for (const id of ['ecran-accueil', 'ecran-pause', 'ecran-fin']) {
    $(id).classList.toggle('cache', id !== ecran);
  }
}

function demarrer() {
  activerAudio();
  reinitialiser();
  etat = 'jeu';
  doigt = null;
  montrer(null);
  $('hud').classList.remove('cache');
}

function mettreEnPause() {
  if (etat !== 'jeu') return;
  etat = 'pause';
  doigt = null;
  touches.clear();
  montrer('ecran-pause');
}

function reprendre() {
  activerAudio();
  etat = 'jeu';
  montrer(null);
}

function terminer(reussi) {
  etat = 'fin';
  doigt = null;
  touches.clear();
  const nouveau = score > record;
  if (nouveau) { record = score; ecrireRecord(record); }
  const decouverte = reussi && window.frameElement?.enregistrerDecouverte?.(sonActif);
  $('nouvel-indice').classList.toggle('cache', !decouverte);
  $('decouverte').classList.toggle('cache', !reussi);
  $('titre-fin').textContent = reussi ? 'Vol réussi !' : 'Crash !';
  $('score-final').textContent = score;
  $('detail-final').textContent =
    `Cigarettes : ${recolte.cigarette} · Vapes : ${recolte.vape} · Bières : ${recolte.biere}`;
  $('record-final').textContent = nouveau ? '🏆 Nouveau record !' : `Record : ${record}`;
  montrer('ecran-fin');
  $('hud').classList.add('cache');
  // Petit délai pour ne pas relancer la partie par accident
  $('btn-rejouer').disabled = true;
  setTimeout(() => { $('btn-rejouer').disabled = false; }, 700);
}

/* ===== Commandes ===== */
let doigt = null; // doigt qui pilote : { id, x, y }
const touches = new Set();

// On déplace l'avion du même mouvement que le doigt : le pouce ne cache pas l'avion
canvas.addEventListener('pointerdown', e => {
  if (etat !== 'jeu') return;
  doigt = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sans importance */ }
});
canvas.addEventListener('pointermove', e => {
  if (etat !== 'jeu' || !doigt || e.pointerId !== doigt.id) return;
  avion.cibleX += (e.clientX - doigt.x) / echelle * REGLAGES.sensibilite;
  avion.cibleY += (e.clientY - doigt.y) / echelle * REGLAGES.sensibilite;
  doigt.x = e.clientX;
  doigt.y = e.clientY;
  limiterAvion();
});
const lacher = e => { if (doigt && e.pointerId === doigt.id) doigt = null; };
canvas.addEventListener('pointerup', lacher);
canvas.addEventListener('pointercancel', lacher);

window.addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow')) { touches.add(e.key); e.preventDefault(); }
  if (e.key === 'Escape' || e.key === 'p') etat === 'pause' ? reprendre() : mettreEnPause();
});
window.addEventListener('keyup', e => touches.delete(e.key));
window.addEventListener('blur', () => touches.clear());

$('btn-jouer').addEventListener('click', demarrer);
$('btn-rejouer').addEventListener('click', demarrer);
$('intro-cessna').textContent = QUETE_CESSNA.introduction;
$('duree-vol').textContent = `${REGLAGES.dureeVol} secondes`;
$('vies-depart').textContent = `${REGLAGES.vies} vies`;
$('element-trouve').textContent = QUETE_CESSNA.element;
$('replique-decouverte').textContent = QUETE_CESSNA.decouverte;
if (window.parent !== window) {
  const revenir = () => {
    window.parent.postMessage('cessna-retour-aerodrome', window.location.origin);
  };
  for (const id of ['btn-retour-intro', 'btn-retour']) {
    $(id).classList.remove('cache');
    $(id).addEventListener('click', revenir);
  }
}
$('btn-reprendre').addEventListener('click', reprendre);
$('btn-pause').addEventListener('click', mettreEnPause);
document.addEventListener('click', (evenement) => {
  if (sonActif && evenement.target.closest?.('button')) window.frameElement?.jouerClic?.();
}, true);
$('btn-son').addEventListener('click', () => {
  sonActif = !sonActif;
  $('btn-son').textContent = sonActif ? '🔊' : '🔇';
});

document.addEventListener('visibilitychange', () => { if (document.hidden) mettreEnPause(); });
document.addEventListener('touchmove', e => {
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
creerNuages();

// Icônes de la légende sur l'écran d'accueil
for (const el of document.querySelectorAll('canvas[data-objet]')) {
  el.width = el.height = 192;
  const c = el.getContext('2d');
  c.scale(3, 3);
  c.translate(32, 32);
  c.scale(0.9, 0.9);
  DESSINS[el.dataset.objet](c);
}

let avant = performance.now();
function boucle(maintenant) {
  const dt = limiter((maintenant - avant) / 1000, 0, 0.033);
  avant = maintenant;
  if (etat !== 'pause') avancer(dt);
  dessiner();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

if (window.parent !== window) {
  // Le parent attend ce signal pour lever le masque. Il ne faut pas attendre un rafraîchissement de l’iframe masquée.
  blizzard.decode().then(() => {
    dessiner();
    window.parent.postMessage({ type: 'mini-jeu-pret' }, location.origin);
  }).catch(() => window.parent.postMessage({ type: 'mini-jeu-pret', erreur: true }, location.origin));
}
