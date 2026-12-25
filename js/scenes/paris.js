const VITESSE_PARIS = 174;

class SceneParis extends Phaser.Scene {
  constructor() {
    super('paris');
  }

  preload() {
    for (const image of ['facade-creme', 'facade-rose', 'guichet', 'lampadaire', 'paves', 'ticket-declaration']) {
      const cle = `paris-${image}`;
      if (!this.textures.exists(cle)) this.load.image(cle, `assets/paris/${image}.png`);
    }
    for (const parent of PARIS.parents) {
      for (const vue of ['face', 'droite', 'dos']) {
        const cle = `${parent.cle}-${vue}`;
        if (!this.textures.exists(cle)) this.load.image(cle, `assets/personnages/${cle}.png`);
      }
    }
  }

  create() {
    audioJeu.choisirMusique('paris');
    this.cameraQuartier = this.cameras.main;
    this.cameraQuartier.setBounds(0, 0, PARIS.largeur, PARIS.hauteur);
    this.transition = false;
    this.ticketPris = false;
    this.pompetteJusqua = 0;
    this.bullePompette = null;
    this.caseSortie = caseParis(PARIS.plan.at(-1).indexOf('S'), PARIS.plan.length - 1);
    this.caseGuichet = caseParis(PARIS.plan[0].indexOf('G'), 0);
    this.bb = mobileParis(this.caseSortie);
    this.quartier = this.add.container();
    this.dessinerQuartier();
    this.poney = this.add.sprite(this.bb.x, this.bb.y, 'galop', 0).setOrigin(0.5, 0.88).setScale(0.45);
    this.quartier.add(this.poney);
    ajouterGalopEtoile(this, this.quartier);
    ajouterLunettesCoeur(this);
    this.parents = PARIS.parents.map((parent) => {
      const trajet = parent.trajet.map(([x, y]) => caseParis(x, y));
      const position = mobileParis(trajet[0]);
      const image = this.add.image(position.x, position.y, `${parent.cle}-face`).setOrigin(0.5, 0.92).setScale(0.92);
      const alerte = this.add.text(0, 0, '!', {
        fontFamily: 'Arial', fontSize: '22px', color: '#ffe7a5', stroke: '#8f3349', strokeThickness: 4,
        fontStyle: 'bold'
      }).setOrigin(0.5).setVisible(false);
      this.quartier.add([image, alerte]);
      return { ...parent, ...position, trajet, etape: 1, image, alerte, poursuit: false };
    });
    this.joystick = new Joystick(this, true);
    this.hud = new InterfaceJeu(this);
    installerSabots(this, VITESSE_PARIS, 'paves', { silencieux: () => this.transition });
    this.statut = this.add.text(0, 0, QUETE_PARIS.objectifs[0], {
      fontFamily: 'Arial', fontSize: '15px', color: '#fff4df', align: 'center', fontStyle: 'bold'
    }).setOrigin(0.5, 0);
    const fond = this.add.graphics().setDepth(-1);
    // Le fond encadre la carte. Une caméra sans zoom affiche les commandes et les bulles.
    const commandes = this.children.list.filter((objet) => objet !== this.quartier);
    const cameraInterface = this.cameras.add();
    this.quartier.cameraFilter = cameraInterface.id;
    this.interface = this.add.layer(commandes);
    this.interface.cameraFilter = this.cameraQuartier.id;
    this.cameraQuartier.inputEnabled = false;

    const placer = ({ width, height }) => {
      const marge = margesSures(this);
      const largeur = width - marge.gauche - marge.droite;
      const centre = marge.gauche + largeur / 2;
      const debut = marge.haut + 34;
      const fin = this.joystick.base.y - RAYON_JOYSTICK - 14;
      const hauteur = Math.max(1, fin - debut);
      const zoom = Math.min(1.45, largeur / (PARIS.taille * 5.2), hauteur / (PARIS.taille * 4.2));
      const vueLargeur = Math.floor(Math.min(largeur, PARIS.largeur * zoom));
      const vueHauteur = Math.floor(Math.min(hauteur, PARIS.hauteur * zoom));
      const gauche = Math.round(centre - vueLargeur / 2);
      const haut = Math.round(debut + (hauteur - vueHauteur) / 2);
      this.cameraQuartier.setViewport(gauche, haut, vueLargeur, vueHauteur).setZoom(zoom).startFollow(this.poney);
      fond.clear().fillStyle(0x40334e).fillRect(0, 0, width, haut)
        .fillRect(0, haut + vueHauteur, width, height - haut - vueHauteur)
        .fillRect(0, haut, gauche, vueHauteur)
        .fillRect(gauche + vueLargeur, haut, width - gauche - vueLargeur, vueHauteur);
      cameraInterface.setSize(width, height);
      this.statut.setPosition(centre, marge.haut + 7).setWordWrapWidth(largeur - 20);
      if (this.hud.aparte) {
        this.cameraQuartier.preRender();
        this.hud.placerMessage(this.scale);
      }
    };
    placer(this.scale);
    this.scale.on('resize', placer);
    this.events.once('shutdown', () => this.scale.off('resize', placer));
  }

  dessinerQuartier() {
    const { largeur, hauteur, haut, taille, plan } = PARIS;
    this.quartier.add(this.add.tileSprite(0, 0, largeur, hauteur, 'paris-paves').setOrigin(0).setTileScale(0.64));
    const surfaces = this.add.graphics();
    this.quartier.add(surfaces);
    surfaces.fillStyle(0x69586a).fillRect(0, 0, largeur, haut - 3);
    for (const [ligne, rue] of plan.entries()) {
      const y = haut + ligne * taille;
      for (const bloc of rue.matchAll(/#+/g)) {
        const x = bloc.index * taille;
        const largeurBloc = bloc[0].length * taille;
        surfaces.fillStyle(0x61515e).fillRoundedRect(x + 1, y + 1, largeurBloc - 2, taille - 2, 5);
        surfaces.fillStyle(0xd0a49c).fillRoundedRect(x + 4, y + 3, largeurBloc - 8, taille - 7, 4);
        const facade = this.add.image(x + largeurBloc / 2, y + taille - 4,
          (ligne + bloc.index) % 2 ? 'paris-facade-creme' : 'paris-facade-rose').setOrigin(0.5, 1);
        facade.setScale(Math.min((largeurBloc - 10) / facade.width, (taille - 6) / facade.height));
        this.quartier.add(facade);
        const commerce = PARIS.commerces.find(({ colonne, ligne: rang }) => rang === ligne && colonne === bloc.index);
        if (commerce) {
          const plaque = this.add.text(facade.x, facade.y - facade.displayHeight + 4, commerce.libelle, {
            fontFamily: 'Arial', fontSize: '12px', color: '#ffe4a6', fontStyle: 'bold',
            backgroundColor: '#47334e', padding: { x: 4, y: 2 }
          }).setOrigin(0.5, 0);
          this.quartier.add(plaque);
        }
        if (largeurBloc > taille) {
          const lampe = this.add.image(x + largeurBloc - 12, y + taille - 5, 'paris-lampadaire')
            .setOrigin(0.5, 1).setScale(0.53);
          this.quartier.add(lampe);
        }
      }
    }
    const sortie = centreParis(this.caseSortie);
    surfaces.fillStyle(0x304e45).fillRoundedRect(sortie.x - 23, sortie.y - 12, 46, 35, 5);
    const etiquette = this.add.text(sortie.x, sortie.y + 16, '↓ Sortie', {
      fontFamily: 'Arial', fontSize: '12px', color: '#fff0cf', fontStyle: 'bold'
    }).setOrigin(0.5);
    const guichet = centreParis(this.caseGuichet);
    const image = this.add.image(guichet.x, guichet.y + 7, 'paris-guichet').setOrigin(0.5, 1).setScale(0.72);
    const enseigne = this.add.text(guichet.x, guichet.y - 34, 'Déclarations de vol', {
      fontFamily: 'Arial', fontSize: '14px', color: '#ffe4a6', fontStyle: 'bold',
      backgroundColor: '#314d43', padding: { x: 5, y: 2 }
    }).setOrigin(0.5);
    this.ticket = this.add.image(guichet.x, guichet.y + 14, 'paris-ticket-declaration').setScale(0.88);
    this.quartier.add([etiquette, image, enseigne, this.ticket]);
  }

  interaction() {
    const proche = (caseRue, rayon) => {
      const p = centreParis(caseRue);
      return Math.hypot(this.bb.x - p.x, this.bb.y - p.y) <= rayon;
    };
    if (!this.ticketPris && proche(this.caseGuichet, 23)) return PARIS.prise;
    if (!this.ticketPris && proche(this.caseSortie, 21)) return PARIS.sortie;
    return PARIS.commerces.find(({ colonne, ligne }) => proche(caseParis(colonne, ligne + 1), 18));
  }

  agir(action) {
    if (this.transition || this.interaction()?.action !== action) return;
    if (action === 'sortir') {
      this.revenir();
      return;
    }
    if (action === 'beerStation') {
      this.ouvrirBulle(QUETE_PARIS.commerces.beerStation, [
        { libelle: QUETE_PARIS.prendreBoisson, action: () => this.boire() },
        { libelle: QUETE_PARIS.passerSonChemin }
      ]);
      return;
    }
    if (action !== 'prendre') {
      audioJeu.jouerBruitages('erreur');
      this.ouvrirBulle(QUETE_PARIS.commerces[action]);
      return;
    }
    this.ticketPris = true;
    audioJeu.jouerBruitages('objetQuete');
    this.ticket.setVisible(false);
    this.statut.setText(QUETE_PARIS.objectifs[1]);
    this.hud.actualiser();
  }

  ouvrirBulle(message, choix) {
    const emprise = () => {
      const camera = this.cameraQuartier;
      const bas = camera.y + (this.bb.y - camera.worldView.y) * camera.zoom;
      const haut = bas - this.poney.displayHeight * camera.zoom;
      return { haut, bas, voix: haut - 50 };
    };
    this.hud.ouvrirAparte(null, message, emprise, () => this.hud.actualiser(this.interaction()), null, choix);
    this.interface.add(this.hud.aparte.boutons);
  }

  boire() {
    this.pompetteJusqua = this.time.now + 10000;
    this.ouvrirBulle(QUETE_PARIS.pompette);
    const bulle = this.hud.aparte;
    this.bullePompette = bulle;
    this.time.delayedCall(1600, () => {
      if (this.hud.aparte === bulle) this.hud.agir();
    });
  }

  revenir() {
    this.transition = true;
    this.pompetteJusqua = 0;
    this.joystick.lacher();
    if (this.ticketPris) this.scene.get('monde').recupererTicketParis();
    this.scene.stop();
    this.scene.resume('monde');
  }

  deplacerBB(dt) {
    const { x, y } = this.joystick.direction;
    const desirees = [[x, Math.sign(x), 0], [y, 0, Math.sign(y)]]
      .filter(([intensite]) => Math.abs(intensite) > 0.18)
      .sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
    let cible = -1;
    if (this.bb.cible < 0) {
      for (const [, dx, dy] of desirees) {
        cible = voisinParis(this.bb.caseRue, dx, dy);
        if (cible >= 0) break;
      }
    }
    const sens = desirees[0]?.slice(1);
    const vitesse = VITESSE_PARIS * (this.time.now < this.pompetteJusqua ? 0.5 : 1);
    if (deplacerParis(this.bb, cible, vitesse * dt, sens)) this.poney.play('galoper', true);
    else {
      this.poney.anims.stop();
      this.poney.setFrame(0);
    }
    this.poney.setPosition(this.bb.x, this.bb.y);
    if (this.bb.dx) this.poney.setFlipX(this.bb.dx < 0);
  }

  deplacerParent(parent, dt) {
    const regard = regardParis(parent, this.bb);
    parent.poursuit = Boolean(regard);
    let cible = -1;
    if (parent.cible < 0) {
      if (regard) cible = voisinParis(parent.caseRue, ...regard);
      if (cible < 0) {
        if (parent.caseRue === parent.trajet[parent.etape]) parent.etape = (parent.etape + 1) % parent.trajet.length;
        cible = premierPasParis(parent.caseRue, parent.trajet[parent.etape]);
      }
    }
    deplacerParis(parent, cible, (parent.vitesse + (regard ? 27 : 0)) * dt, regard);
    const vue = parent.dx ? 'droite' : parent.dy < 0 ? 'dos' : 'face';
    const cle = `${parent.cle}-${vue}`;
    if (parent.image.texture.key !== cle) parent.image.setTexture(cle);
    parent.image.setPosition(parent.x, parent.y).setFlipX(parent.dx < 0);
    parent.alerte.setPosition(parent.x, parent.y - 51).setVisible(parent.poursuit);
  }

  update(temps, delta) {
    if (this.transition) return;
    const dt = Math.min(delta, 45) / 1000;
    if (!this.hud.aparte || this.hud.aparte === this.bullePompette) this.deplacerBB(dt);
    else {
      this.poney.anims.stop();
      this.poney.setFrame(0);
    }
    for (const parent of this.parents) this.deplacerParent(parent, dt);
    const attrape = this.parents.find((parent) => Math.hypot(parent.x - this.bb.x, parent.y - this.bb.y) <= 14);
    if (attrape) {
      this.transition = true;
      this.pompetteJusqua = 0;
      if (this.hud.aparte) this.hud.agir();
      this.joystick.lacher();
      this.poney.anims.stop();
      this.poney.setFrame(0);
      this.scene.launch('paris-dialogue', { mode: 'echec', parent: attrape.nom });
      this.scene.pause();
      return;
    }
    const sortie = centreParis(this.caseSortie);
    if (this.ticketPris && Math.hypot(this.bb.x - sortie.x, this.bb.y - sortie.y) <= 12) this.revenir();
    else if (!this.hud.aparte) this.hud.actualiser(this.interaction());
  }
}
