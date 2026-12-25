const IMAGES_ZEBRA = ['boutique', 'gants-crocodile', 'portant', 'presentoir',
  ...['rose', 'teal'].flatMap((couleur) => ['face', 'dos', 'droite'].map((vue) => `vendeuse-${couleur}-${vue}`))];
const VITESSE_ZEBRA = 500;

class SceneZebra extends Phaser.Scene {
  constructor() {
    super('zebra');
  }

  preload() {
    for (const image of IMAGES_ZEBRA) {
      const cle = `zebra-${image}`;
      if (!this.textures.exists(cle)) this.load.image(cle, `assets/zebra/${cle}.png`);
    }
    if (!this.cache.audio.exists('zebra-portiques')) {
      this.load.audio('zebra-portiques', 'assets/zebra/zebra-portiques.wav');
    }
  }

  create() {
    audioJeu.quitterAmbiancesVillage();
    audioJeu.choisirMusique('zebra');
    this.cameras.main.setBackgroundColor('#4f304e');
    this.position = { ...ZEBRA.entree };
    this.gantsPris = false;
    this.antivolRetire = false;
    this.alerte = 0;
    this.transition = false;

    this.salle = this.add.container();
    this.decor = this.add.image(0, 0, 'zebra-boutique').setOrigin(0).setDepth(-2);
    this.regards = this.add.graphics().setDepth(-1);
    this.salle.add([this.decor, this.regards]);

    this.obstacles = ZEBRA.portants.map((portant) => {
      this.poserImage(portant, 'portant', 1.07);
      return empriseZebra(portant, 112, 77);
    });
    this.obstacles.push(empriseZebra(ZEBRA.presentoir, 73, 62),
      ...ZEBRA.cabine.cloisons, ...ZEBRA.sortie.portiques);
    dessinerCabineZebra(this, this.salle);
    this.alarmePortiques = dessinerPortiquesZebra(this, this.salle);
    this.coins = [...this.obstacles, ZEBRA.sol].flatMap((o) =>
      [o.gauche, o.droite].flatMap((x) => [o.haut, o.bas].map((y) => ({ x, y }))));
    this.poserImage(ZEBRA.presentoir, 'presentoir', 0.78);
    this.gants = this.add.image(512, 352, 'zebra-gants-crocodile').setScale(4).setDepth(511);
    this.antivol = this.add.graphics().setDepth(512);
    this.antivol.lineStyle(4, 0x5e3c54).lineBetween(543, 365, 549, 379)
      .fillStyle(0x5e3c54).fillRoundedRect(543, 373, 23, 18, 4)
      .fillStyle(0xe1ceda).fillRoundedRect(545, 375, 18, 12, 3);
    this.salle.add([this.gants, this.antivol]);

    this.vendeuses = ZEBRA.patrouilles.map(({ couleur, vitesse, trajet }) => {
      const [x, y] = trajet[0];
      const image = this.poserImage({ x, y }, `vendeuse-${couleur}-face`, 0.67);
      const signe = this.add.text(0, 0, '?', {
        fontFamily: 'Arial', fontSize: '48px', fontStyle: 'bold', color: '#fff5d8',
        stroke: '#552842', strokeThickness: 9
      }).setOrigin(0.5).setDepth(1600).setVisible(false);
      this.salle.add(signe);
      return { couleur, vitesse, trajet, x, y, cible: 1, angle: Math.PI / 2, attente: 0, detection: 0, image, signe };
    });

    this.poney = this.add.sprite(this.position.x, this.position.y, 'galop', 0)
      .setOrigin(0.5, 0.88).setScale(1.64).setDepth(this.position.y);
    this.poney.setFlipX(this.scene.get('monde').poney.flipX);
    ajouterGalopEtoile(this);
    this.salle.add(this.poney);
    ajouterLunettesCoeur(this);
    this.salle.sort('depth');

    this.joystick = new Joystick(this, true);
    this.hud = new InterfaceJeu(this);
    installerSabots(this, VITESSE_ZEBRA, 'interieur', { silencieux: () => this.transition });
    this.statut = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '15px', align: 'center', color: '#fff5df',
      backgroundColor: '#4f304e', padding: { x: 10, y: 5 }
    }).setOrigin(0.5, 0).setDepth(98).setVisible(false);
    this.progression = this.add.graphics().setDepth(99);
    this.pause = this.add.circle(0, 0, 24, 0xc9a0ff).setStrokeStyle(3, 0xffffff)
      .setDepth(100).setInteractive({ useHandCursor: true });
    this.symbolePause = this.add.text(0, 0, 'Ⅱ', {
      fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#ffffff'
    }).setOrigin(0.5).setDepth(101);
    this.pause.on('pointerdown', () => {
      if (!this.transition) audioJeu.jouerClic();
      this.ouvrirDialogue('pause');
    });

    const placer = (taille) => this.placerSalle(taille);
    const reprendre = () => { this.transition = false; };
    const survisibilite = () => {
      if (this.scene.isActive('zebra') && this.gantsPris) this.ouvrirDialogue('pause');
    };
    placer(this.scale);
    this.scale.on('resize', placer);
    this.events.on('resume', reprendre);
    this.game.events.on('hidden', survisibilite);
    this.events.once('shutdown', () => {
      this.scale.off('resize', placer);
      this.events.off('resume', reprendre);
      this.game.events.off('hidden', survisibilite);
    });
  }

  poserImage({ x, y }, cle, echelle) {
    const image = this.add.image(x, y, `zebra-${cle}`).setOrigin(0.5, 0.98).setScale(echelle).setDepth(y);
    this.salle.add(image);
    return image;
  }

  placerSalle({ width, height }) {
    const marge = margesSures(this);
    const largeur = width - marge.gauche - marge.droite;
    const hauteurSure = height - marge.haut - marge.bas;
    const hauteur = Math.max(1, hauteurSure - (hauteurSure < 650 ? 194 : 112));
    const echelle = Math.min((largeur - 12) / this.decor.width, hauteur / this.decor.height);
    const centre = marge.gauche + largeur / 2;
    this.salle.setPosition(centre - this.decor.width * echelle / 2,
      marge.haut + 10 + (hauteur - this.decor.height * echelle) / 2).setScale(echelle);
    this.statut.setPosition(centre, marge.haut + 8).setWordWrapWidth(Math.max(80, largeur - 126));
    this.pause.setPosition(width - marge.droite - 33, marge.haut + 35);
    this.symbolePause.setPosition(this.pause.x, this.pause.y);
    this.afficherStatut();
  }

  interaction() {
    const { x, y } = this.position;
    if (!this.gantsPris && Math.hypot(x - ZEBRA.presentoir.x, y - ZEBRA.presentoir.y) <= 139) {
      return ZEBRA.prise;
    }
    const { gauche, droite, haut, bas } = ZEBRA.cabine.interieur;
    if (this.gantsPris && !this.antivolRetire && x > gauche && x < droite && y > haut && y < bas) {
      return ZEBRA.retrait;
    }
  }

  agir(action) {
    if (this.transition || this.interaction()?.action !== action) return;
    this.hud.actualiser();
    if (action === ZEBRA.retrait.action) {
      this.antivolRetire = true;
      this.afficherStatut();
      return;
    }
    this.gantsPris = true;
    audioJeu.jouerBruitages('objetQuete');
    this.gants.setVisible(false);
    this.antivol.setVisible(false);
    this.alerte = ZEBRA.dureeAlerte;
    for (const v of this.vendeuses) this.placerVendeuse(v, '?');
    this.afficherStatut();
  }

  ouvrirDialogue(mode) {
    if (this.transition) return;
    this.transition = true;
    this.joystick.lacher();
    this.hud.actualiser();
    this.poney.anims.stop();
    this.poney.setFrame(0);
    const afficher = () => {
      this.scene.launch('zebra-dialogue', { mode });
      this.scene.pause();
    };
    if (mode === 'portiques') {
      if (this.cache.audio.exists('zebra-portiques')) this.sound.play('zebra-portiques');
      this.alarmePortiques.setAlpha(1);
      this.tweens.add({
        targets: this.alarmePortiques, alpha: 0.08, duration: 155, yoyo: true, repeat: 1,
        onComplete: afficher
      });
      return;
    }
    afficher();
  }

  sortir() {
    if (this.gantsPris && !this.antivolRetire) {
      this.ouvrirDialogue('portiques');
      return;
    }
    this.transition = true;
    this.joystick.lacher();
    audioJeu.jouerBruitages('porteFerme');
    if (this.gantsPris) this.scene.get('monde').recupererGants();
    this.scene.stop();
    this.scene.resume('monde');
  }

  piedsLibres(x, y) {
    const { gauche, droite, haut, bas } = ZEBRA.sol;
    if (x < gauche + 28 || x > droite - 28 || y < haut + 15 || y > bas - 10) return false;
    const sortie = ZEBRA.sortie;
    if (y >= sortie.seuil && (x < sortie.gauche || x > sortie.droite)) return false;
    return !this.obstacles.some((o) => x + 27 > o.gauche && x - 27 < o.droite &&
      y + 13 > o.haut && y - 13 < o.bas);
  }

  deplacerPoney(delta) {
    const { x, y } = this.joystick.direction;
    const pas = VITESSE_ZEBRA * delta / 1000;
    const nx = this.position.x + x * pas;
    const ny = Math.min(this.position.y + y * pas, ZEBRA.sol.bas - 10);
    if (this.piedsLibres(nx, this.position.y)) this.position.x = nx;
    if (this.piedsLibres(this.position.x, ny)) this.position.y = ny;
    this.poney.setPosition(this.position.x, this.position.y).setDepth(this.position.y);
    if (x || y) this.poney.play('galoper', true);
    else {
      this.poney.anims.stop();
      this.poney.setFrame(0);
    }
    if (Math.abs(x) > 0.1) this.poney.setFlipX(x < 0);
  }

  deplacerVendeuse(v, delta) {
    const [x, y] = v.trajet[v.cible];
    const dx = x - v.x, dy = y - v.y;
    const distance = Math.hypot(dx, dy);
    v.angle = Math.atan2(dy, dx);
    if (v.attente > 0) {
      v.attente -= delta;
      return;
    }
    const pas = v.vitesse * delta / 1000;
    if (distance <= pas) {
      v.x = x;
      v.y = y;
      v.cible = (v.cible + 1) % v.trajet.length;
      v.attente = 410;
    } else {
      v.x += dx * pas / distance;
      v.y += dy * pas / distance;
    }
  }

  placerVendeuse(v, symbole) {
    const horizontal = Math.abs(Math.cos(v.angle)) > 0.5;
    const vue = horizontal ? 'droite' : Math.sin(v.angle) < 0 ? 'dos' : 'face';
    const cle = `zebra-vendeuse-${v.couleur}-${vue}`;
    if (v.image.texture.key !== cle) v.image.setTexture(cle);
    v.image.setPosition(v.x, v.y).setDepth(v.y).setFlipX(horizontal && Math.cos(v.angle) < 0);
    v.signe.setText(symbole).setPosition(v.x, v.y - 215).setVisible(Boolean(symbole));
  }

  voitBlizzard(v) {
    const dx = this.position.x - v.x, dy = this.position.y - v.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) return true;
    if (distance > ZEBRA.portee) return false;
    const angle = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - v.angle);
    return Math.abs(angle) <= ZEBRA.demiAngle &&
      distance <= rayonZebra(v.x, v.y, dx / distance, dy / distance, this.obstacles);
  }

  tracerRegard(v) {
    const demi = ZEBRA.demiAngle;
    const directions = Array.from({ length: 19 }, (_, i) => -demi + 2 * demi * i / 18);
    // Un rayon de chaque côté des coins dessine des ombres nettes derrière les portants.
    for (const { x, y } of this.coins) {
      const angle = Phaser.Math.Angle.Wrap(Math.atan2(y - v.y, x - v.x) - v.angle);
      if (Math.abs(angle) < demi) directions.push(Math.max(-demi, angle - 0.0001), Math.min(demi, angle + 0.0001));
    }
    directions.sort((a, b) => a - b);
    const repere = v.detection > 0;
    this.regards.fillStyle(repere ? 0xf35b68 : 0xffdc75, repere ? 0.56 : 0.42)
      .beginPath().moveTo(v.x, v.y);
    for (const relatif of directions) {
      const angle = v.angle + relatif;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const distance = rayonZebra(v.x, v.y, dx, dy, this.obstacles);
      this.regards.lineTo(v.x + dx * distance, v.y + dy * distance);
    }
    this.regards.closePath().fillPath();
  }

  afficherStatut() {
    this.progression.clear();
    if (!this.gantsPris) return;
    const detection = Math.max(...this.vendeuses.map((v) => v.detection));
    const message = this.antivolRetire ? QUETE_ZEBRA.antivolRetire :
      this.alerte > 0 ? QUETE_ZEBRA.alerte : QUETE_ZEBRA.antivolAttache;
    if (this.statut.text !== message) this.statut.setText(message);
    this.statut.setVisible(true);
    if (detection > 0) {
      const largeur = this.statut.width - 12;
      const x = this.statut.x - largeur / 2;
      const y = this.statut.y + this.statut.height;
      this.progression.fillStyle(0x442541).fillRect(x, y, largeur, 5);
      this.progression.fillStyle(0xff7786).fillRect(x, y, largeur * Math.min(1, detection / ZEBRA.dureeDetection), 5);
    }
  }

  update(temps, delta) {
    if (this.transition) return;
    const pas = Math.min(delta, 50);
    this.deplacerPoney(pas);
    if (this.position.y >= ZEBRA.sortie.seuil) {
      this.sortir();
      return;
    }
    this.hud.actualiser(this.interaction());
    if (this.gantsPris) {
      const enAlerte = this.alerte > 0;
      this.alerte = Math.max(0, this.alerte - pas);
      this.regards.clear();
      for (const v of this.vendeuses) {
        if (!enAlerte) {
          this.deplacerVendeuse(v, pas);
          v.detection = this.voitBlizzard(v) ? v.detection + pas : 0;
          this.tracerRegard(v);
        }
        this.placerVendeuse(v, enAlerte ? '?' : v.detection > 0 ? '!' : '');
      }
      this.afficherStatut();
      if (this.vendeuses.some((v) => v.detection >= ZEBRA.dureeDetection)) this.ouvrirDialogue('echec');
    }
    this.salle.sort('depth');
  }
}
