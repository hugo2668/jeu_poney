// Cadres relevés sur les planches, dans l'ordre de lecture.
const IMAGES_FAUNE = {
  butterfly_pink: [[162,230,402,324], [835,277,498,285], [1621,226,385,329]],
  butterfly_violet: [[183,218,408,292], [902,218,366,279], [1580,218,411,292]],
  butterfly_yellow: [[184,233,397,270], [914,226,351,278], [1633,243,338,277]],
  bird: [[63,293,228,178], [337,327,239,155], [620,292,218,179], [1009,235,216,216],
    [1284,284,226,167], [1557,306,250,175], [1880,241,229,218]],
  rabbit: [[304,21,198,208], [610,21,196,208], [306,274,220,187], [629,261,222,170],
    [942,261,237,180], [1293,272,211,189], [299,524,251,168], [617,525,252,167], [935,516,244,176]]
};
const COULEURS_PAPILLONS = ['butterfly_pink', 'butterfly_violet', 'butterfly_yellow'];
const ORIGINES_FAUNE = {
  butterfly_pink: [[.50,.65], [.51,.58], [.50,.65]],
  butterfly_violet: [[.50,.61], [.50,.61], [.50,.61]],
  butterfly_yellow: [[.50,.61], [.50,.61], [.50,.52]],
  bird: [[.58,1], [.45,.92], [.58,1], [.56,.76], [.55,.73], [.58,.64], [.56,.76]],
  rabbit: [[.55,1], [.55,1], [.50,1], [.50,1], [.50,1], [.50,1], [.43,1], [.43,1], [.43,1]]
};
const POSOIRS_FAUNE = [[55,205], [248,205], [168,286], [272,360], [118,399], [215,465], [100,564], [320,572]];
const ATTRAPER_LAPIN = { action: 'attraper-lapin', libelle: 'Attraper le lapin' };

function cadreMastication(age) {
  return 6 + Math.floor(age * 4) % 3;
}

function solFauneLibre(x, y) {
  if (x < 30 || x > CARTE_L * ECHELLE - 30 || y < (CIEL + 8) * ECHELLE || y > CARTE_H * ECHELLE - 20) return false;
  const etang = Math.hypot((x / ECHELLE - 362) / 34, (y / ECHELLE - 334) / 17);
  return etang >= 1 && !estBloque(x, y - (PIEDS.haut + PIEDS.bas) / 2);
}

function herbeFaune(x, y) {
  if (!solFauneLibre(x, y)) return false;
  const px = x / ECHELLE, py = y / ECHELLE;
  if (px >= PONT.x && px <= PONT.x + PONT.largeur && py >= PONT.y && py <= PONT.y + PONT.hauteur) return false;
  const berge = BERGES_RIVIERE[Math.floor(px)];
  if (py >= berge.haut - 4 && py <= berge.bas + 4) return false;
  // Inclut la bordure fondue utilisée par dessinerTerrain et la place centrale.
  const marge = 13 + 4;
  const [cx, cy, rx, ry] = PLACE;
  if (Math.hypot((px - cx) / (rx + marge / ECHELLE), (py - cy) / (ry + marge / ECHELLE)) <= 1) return false;
  return CHEMINS.every((chemin) => chemin.slice(1).every(([bx, by], i) => {
    const [ax, ay] = chemin[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy) * ECHELLE > DEMI_CHEMIN + marge;
  }));
}

class FauneVillage {
  static charger(scene) {
    for (const cle of Object.keys(IMAGES_FAUNE)) {
      if (!scene.textures.exists(cle)) scene.load.image(cle, 'assets/fauna/' + cle + '.png');
    }
  }

  constructor(scene) {
    this.scene = scene;
    for (const [cle, cadres] of Object.entries(IMAGES_FAUNE)) {
      const texture = scene.textures.get(cle);
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      cadres.forEach(([x, y, l, h], i) => {
        if (!texture.has(String(i))) texture.add(String(i), 0, x, y, l, h);
      });
    }
    const fleurs = DECORS.filter(({ type }) => type.startsWith('fleurs_'));
    this.papillons = [0, 2, 6, 8].map((indice, i) => {
      const { x, y } = fleurs[indice];
      return {
        ...this.creer(scene, COULEURS_PAPILLONS[i % 3], x, y, .032),
        centreX: x * ECHELLE, centreY: y * ECHELLE - 14, rythme: 0.65 + Math.random() * .35
      };
    });
    this.posoirs = POSOIRS_FAUNE.map(([x, y]) => [x * ECHELLE, y * ECHELLE]).filter(([x, y]) => solFauneLibre(x, y));
    this.oiseaux = [0, 3, 6].map((indice) => this.posoirs[indice]).map(([x, y], i) =>
      this.creer(scene, 'bird', x / ECHELLE, y / ECHELLE, .10, i));
    this.lapins = [[42,245], [260,266], [116,375], [290,570]].map(([x, y], i) =>
      this.creer(scene, 'rabbit', x, y, .14, i));
  }

  creer(scene, cle, x, y, echelle, i = 0) {
    const sprite = scene.add.sprite(x * ECHELLE, y * ECHELLE, cle, '0').setScale(echelle);
    sprite.setOrigin(...ORIGINES_FAUNE[cle][0]).setDepth(profondeurAuSol(sprite.y));
    return { sprite, cle, age: Math.random() * 7, etat: 'repos', attente: 1.4 + i * .8 + Math.random() * 2 };
  }

  afficher(animal, frame, x, y, profondeur, dx) {
    const { sprite, cle } = animal;
    if (sprite.frame.name !== String(frame)) {
      sprite.setFrame(String(frame)).setOrigin(...ORIGINES_FAUNE[cle][frame]);
    }
    if (Math.abs(dx) > 0.05) sprite.setFlipX(dx < 0);
    sprite.setPosition(x, y);
    if (sprite.depth !== profondeur) sprite.setDepth(profondeur);
  }

  actualiser(delta, bb) {
    const dt = Math.min(delta, 50) / 1000;
    for (const p of this.papillons) {
      p.age += dt;
      const t = p.age * p.rythme;
      const x = p.centreX + Math.sin(t * 1.6) * 23 + Math.sin(t * 2.7 + p.rythme) * 8;
      const y = p.centreY + Math.sin(t * 1.2 + 2) * 15 + Math.cos(t * 2.1) * 6;
      this.afficher(p, Math.floor(p.age * 12) % 3, x, y, profondeurAuSol(p.centreY + 33), x - p.sprite.x);
    }
    this.oiseaux.forEach((oiseau) => this.actualiserOiseau(oiseau, dt, bb));
    const maintenant = performance.now();
    this.lapins.forEach((lapin) => {
      if (lapin.sprite.visible) this.actualiserLapin(lapin, dt, bb);
      else if (maintenant >= lapin.retour) this.replacerLapin(lapin, bb, maintenant);
    });
    for (const [i, coeur] of (this.coeurs || []).entries()) {
      if (coeur.active) coeur.setPosition(bb.x + (i - 1) * 17, bb.y - 52 - coeur.hauteur);
    }
  }

  lapinAPortee(bb) {
    const maintenant = performance.now();
    return this.lapins.find(({ sprite, protege }) => sprite.visible && !(protege > maintenant) &&
      Math.hypot(sprite.x - bb.x, sprite.y - bb.y - PIEDS.bas) <= 55);
  }

  epargner(lapin) {
    lapin.protege = performance.now() + 3000;
    lapin.etat = 'fuite';
    lapin.age = 0;
  }

  manger(lapin) {
    const { sprite } = lapin;
    if (!sprite.visible) return;
    sprite.setVisible(false);
    lapin.retour = performance.now() + 90000;
    const scene = this.scene;
    const fumee = scene.add.graphics().setPosition(sprite.x, sprite.y - 12).setDepth(3);
    fumee.fillStyle(0xe8dcec).fillRect(-12, -3, 24, 8).fillRect(-8, -8, 15, 17)
      .fillStyle(0xfcf1ef).fillRect(-5, -5, 12, 9);
    scene.tweens.add({ targets: fumee, y: fumee.y - 13, alpha: 0, duration: 450, onComplete: () => fumee.destroy() });
    this.animerCoeurs();
  }

  animerCoeurs() {
    const scene = this.scene;
    preparerMotifStatue(scene, 'coeur-recueillement', [
      '.oo.oo.', 'opporro', 'oprrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'
    ], { o: '#751f4c', p: '#ffadc5', r: '#f65082' });
    for (const coeur of this.coeurs || []) {
      if (!coeur.active) continue;
      scene.tweens.killTweensOf(coeur);
      coeur.destroy();
    }
    const bb = scene.poney;
    this.coeurs = Array.from({ length: 3 }, (_, i) => {
      const coeur = scene.add.image(bb.x + (i - 1) * 17, bb.y - 52, 'coeur-recueillement').setScale(2).setDepth(3);
      coeur.hauteur = i % 2 * 11;
      scene.tweens.add({ targets: coeur, hauteur: coeur.hauteur + 25, alpha: 0,
        duration: 2000, onComplete: () => coeur.destroy() });
      return coeur;
    });
  }

  replacerLapin(lapin, bb, maintenant) {
    for (let essai = 0; essai < 40; essai++) {
      const x = Math.round((15 + Math.random() * (CARTE_L - 30)) * ECHELLE);
      const y = Math.round((CIEL + 15 + Math.random() * (CARTE_H - CIEL - 30)) * ECHELLE);
      if (Math.hypot(x - bb.x, y - bb.y - PIEDS.bas) < 230 || !herbeFaune(x, y)) continue;
      if (this.lapins.some(({ sprite }) => sprite.visible && Math.hypot(x - sprite.x, y - sprite.y) < 45)) continue;
      this.afficher(lapin, 0, x, y, profondeurAuSol(y), 0);
      lapin.sprite.setVisible(true);
      lapin.etat = 'repos';
      lapin.age = 0;
      return;
    }
    lapin.retour = maintenant + 1000;
  }

  actualiserOiseau(oiseau, dt, bb) {
    const { sprite } = oiseau;
    oiseau.age += dt;
    if (oiseau.etat === 'vol') {
      const t = Math.min(1, oiseau.age / oiseau.duree);
      const x = oiseau.depart[0] + (oiseau.arrivee[0] - oiseau.depart[0]) * t;
      const sol = oiseau.depart[1] + (oiseau.arrivee[1] - oiseau.depart[1]) * t;
      const y = sol - Math.sin(t * Math.PI) * (oiseau.duree > 2.1 ? 90 : 45);
      this.afficher(oiseau, t === 1 ? 0 : 3 + Math.floor(oiseau.age * 10) % 4,
        x, y, t === 1 ? profondeurAuSol(sol) : 2, x - sprite.x);
      if (t === 1) {
        oiseau.etat = 'repos';
        oiseau.age = 0;
        oiseau.attente = 2 + Math.random() * 5;
      }
      return;
    }
    const proche = Math.hypot(sprite.x - bb.x, sprite.y - bb.y - PIEDS.bas) < 88;
    if (proche || oiseau.age > oiseau.attente) {
      const destinations = this.posoirs.filter(([x, y]) =>
        Math.hypot(x - sprite.x, y - sprite.y) > 90 &&
        (!proche || Math.hypot(x - bb.x, y - bb.y - PIEDS.bas) > 140));
      if (destinations.length) {
        oiseau.depart = [sprite.x, sprite.y];
        oiseau.arrivee = destinations[Math.floor(Math.random() * destinations.length)];
        oiseau.duree = Math.max(.65, Math.hypot(oiseau.arrivee[0] - sprite.x, oiseau.arrivee[1] - sprite.y) / 220);
        oiseau.etat = 'vol';
        oiseau.age = 0;
        return;
      }
    }
    const phase = oiseau.age % 2.4;
    const frame = phase < 1.25 ? 0 : [1, 2, 1, 2][Math.floor((phase - 1.25) * 4) % 4];
    this.afficher(oiseau, frame, sprite.x, sprite.y, profondeurAuSol(sprite.y), 0);
  }

  actualiserLapin(lapin, dt, bb) {
    const { sprite } = lapin;
    lapin.age += dt;
    const dx = sprite.x - bb.x;
    const dy = sprite.y - (bb.y + PIEDS.bas);
    const fuit = Math.hypot(dx, dy) < 100;
    if (fuit && lapin.etat !== 'fuite') {
      lapin.etat = 'fuite';
      lapin.age = 0;
    } else if (!fuit && !(lapin.protege > performance.now()) && lapin.age > lapin.attente) {
      lapin.etat = lapin.etat === 'repos' && herbeFaune(sprite.x, sprite.y) ? 'broute'
        : lapin.etat === 'repos' || lapin.etat === 'broute' ? 'bondit' : 'repos';
      lapin.age = 0;
      lapin.attente = lapin.etat === 'bondit' ? .55 + Math.random() * .5 : 1.5 + Math.random() * 2.5;
      if (lapin.etat === 'bondit') lapin.direction = Math.random() * Math.PI * 2;
    }
    let x = sprite.x, y = sprite.y;
    const court = lapin.etat === 'bondit' || lapin.etat === 'fuite';
    if (court) {
      const direction = lapin.etat === 'fuite' ? Math.atan2(dy, dx) : lapin.direction;
      const pas = (lapin.etat === 'fuite' ? VITESSE_PONEY * .84 : 75) * dt;
      for (const angle of [direction, direction + Math.PI / 4, direction - Math.PI / 4, direction + Math.PI / 2, direction - Math.PI / 2]) {
        const nx = x + Math.cos(angle) * pas;
        const ny = y + Math.sin(angle) * pas;
        if (!solFauneLibre(nx, ny)) continue;
        x = nx;
        y = ny;
        break;
      }
    }
    const cadre = court && (x !== sprite.x || y !== sprite.y) ? 2 + Math.floor(lapin.age * 11) % 4
      : lapin.etat === 'broute' ? cadreMastication(lapin.age) : Math.floor(lapin.age * 2) % 2;
    this.afficher(lapin, cadre, x, y, profondeurAuSol(y), x - sprite.x);
  }
}

class SceneChasseLapin extends Phaser.Scene {
  constructor() {
    super('chasse-lapin');
  }

  create({ lapin }) {
    const faune = this.scene.get('monde').faune;
    const choisir = (action) => {
      action.call(faune, lapin);
      this.scene.resume('monde');
      this.scene.stop();
    };
    creerPanneau(this, {
      titre: 'Un lapin !',
      message: 'Que fait Blizzard ?',
      boutons: [
        { libelle: 'Manger le lapin', action: () => choisir(faune.manger) },
        { libelle: 'Épargner le lapin', action: () => choisir(faune.epargner) }
      ],
      appuiComplet: true
    });
  }
}
