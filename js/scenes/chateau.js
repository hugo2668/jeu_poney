const VITESSE_CHATEAU = 183;
const ESPACE_BULLE_FOURAS = 120;

class SceneChateau extends Phaser.Scene {
  constructor() {
    super('chateau');
  }

  create({ rang = 0, retour = false }) {
    audioJeu.quitterAmbiancesVillage();
    audioJeu.choisirMusique('chateau');
    this.monde = this.scene.get('monde');
    const piece = TOUR.ordre[rang];
    this.rang = rang;
    this.piece = piece;
    if (piece === 'videur' && this.monde.etapeTour < ETAPES_TOUR.coeurRecupere) prechargerGenerique();
    if (rang + 1 < TOUR.ordre.length) ressourcesJeu.precharger(preparerChateau(rang + 1));
    this.cameras.main.setBackgroundColor('#30223e');
    this.salle = this.add.container();
    this.decor = this.add.graphics();
    this.salle.add(this.decor);
    for (const x of [76, 276]) {
      const fleurs = this.add.image(x, 109, 'decor_buisson_rose')
        .setOrigin(0.5, 1).setDisplaySize(39, 33).setDepth(109);
      this.salle.add(fleurs);
    }

    const lieu = piece === 'hall' ? TOUR.fouras : TOUR[piece];
    this.personnage = null;
    if (lieu) {
      this.personnage = this.add.image(lieu.x, lieu.y, lieu.image).setOrigin(0.5, 1)
        .setScale(lieu.echelle).setDepth(lieu.y);
      this.salle.add(this.personnage);
    }
    this.coeur = null;
    if (piece === 'videur' && this.monde.etapeTour < ETAPES_TOUR.coeurRecupere) {
      this.coeur = dessinerCoeurTour(this);
      this.salle.add(this.coeur);
    }

    const retourVers = piece === 'brim' ? TOUR.devantPorteVideur : TOUR.devantPassage;
    const { x, y } = retour ? retourVers : TOUR.entree;
    this.poney = this.add.sprite(x, y, 'galop', 0).setOrigin(0.5, 0.93).setScale(0.68).setDepth(y);
    ajouterGalopEtoile(this);
    this.salle.add(this.poney);
    ajouterLunettesCoeur(this);
    this.joystick = new Joystick(this, true);
    this.hud = new InterfaceJeu(this);
    installerSabots(this, VITESSE_CHATEAU, 'interieur');
    creerBoutonPauseJeu(this, () => {
      if (this.hud.aparte) return;
      audioJeu.jouerClic();
      this.arreter();
      this.scene.launch('pause', { origine: 'chateau' });
      this.scene.pause();
    });

    const placer = ({ width, height }) => {
      const marge = margesSures(this);
      const largeur = width - marge.gauche - marge.droite;
      const hauteur = height - marge.haut - marge.bas;
      const hautFouras = piece === 'hall' ? TOUR.fouras.y - this.personnage.displayHeight : 0;
      const echelleDialogue = piece === 'hall' ? (hauteur - ESPACE_BULLE_FOURAS) / (TOUR.hauteur + 48 - hautFouras) : 1.25;
      const echelle = Math.max(0.1, Math.min(largeur / TOUR.largeur, hauteur / (TOUR.hauteur + 48), echelleDialogue, 1.25));
      const x = marge.gauche + (largeur - TOUR.largeur * echelle) / 2;
      const espaceDialogue = piece === 'hall' ? ESPACE_BULLE_FOURAS - hautFouras * echelle : 0;
      const y = marge.haut + Math.max(espaceDialogue, 0, (hauteur - (TOUR.hauteur + 120) * echelle) / 2);
      this.salle.setPosition(x, y).setScale(echelle);
      // Prolonge le mur et le sol dans les marges visibles autour de la salle.
      this.cadrage = {
        gauche: Math.floor(-x / echelle),
        droite: Math.ceil((width - x) / echelle),
        haut: Math.floor(-y / echelle),
        bas: Math.ceil((height - y) / echelle)
      };
      this.redessinerDecor();
    };
    placer(this.scale);
    if (piece === 'videur') this.placerVideur();
    this.scale.on('resize', placer);
    this.events.once('shutdown', () => this.scale.off('resize', placer));
  }

  passageBrimOuvert() {
    return this.monde.etapeTour >= ETAPES_TOUR.passageBrimOuvert;
  }

  redessinerDecor() {
    dessinerChateau(this.decor, this.cadrage, {
      piece: this.piece, passageOuvert: this.passageBrimOuvert(), videurDistrait: this.monde.videurDistrait
    });
  }

  placerVideur() {
    this.personnage.setX(this.monde.videurDistrait ? VISITE_APRES_QUETE.videur.x : TOUR.videur.x);
    this.coeur?.setVisible(this.monde.videurDistrait);
  }

  libererCordon() {
    this.redessinerDecor();
    this.placerVideur();
  }

  zonesInteractives() {
    if (this.monde.etapeTour === ETAPES_TOUR.coeurRecupere) {
      if (this.piece === 'hall') return [TOUR.sortie, TOUR.passageSuivant, VISITE_APRES_QUETE.fouras];
      if (this.piece === 'brim') return [TOUR.retour, TOUR.porteVideur, VISITE_APRES_QUETE.brim];
      if (this.piece === 'videur') return [TOUR.retour, VISITE_APRES_QUETE.videur];
    }
    if (this.piece === 'hall') {
      const escalierOuvert = this.monde.etapeTour >= ETAPES_TOUR.enigmeResolue;
      return [TOUR.sortie, escalierOuvert ? TOUR.passageSuivant : TOUR.fouras];
    }
    if (this.piece === 'couloir') return [TOUR.retour, TOUR.passageSuivant];
    if (this.piece === 'brim') {
      return [TOUR.retour, this.passageBrimOuvert() ? TOUR.porteVideur : TOUR.brim];
    }
    if (!this.monde.videurDistrait) return [TOUR.retour, TOUR.videur];
    const coeurAPortee = this.coeur && this.poney.y < TOUR.cordon.haut;
    return [TOUR.retour, coeurAPortee && TOUR.coeur];
  }

  interaction() {
    let proche;
    let distanceMin = Infinity;
    for (const zone of this.zonesInteractives()) {
      if (!zone) continue;
      const distance = Math.hypot(this.poney.x - zone.x, this.poney.y - zone.y);
      if (distance <= zone.rayon && distance < distanceMin) {
        proche = zone;
        distanceMin = distance;
      }
    }
    return proche;
  }

  arreter() {
    this.joystick.lacher();
    this.poney.anims.stop();
    this.poney.setFrame(0);
  }

  agir(action) {
    if (this.interaction()?.action !== action) return;
    this.hud.actualiser();
    this.arreter();
    switch (action) {
      case 'sortir':
        audioJeu.jouerBruitages('porteFerme');
        changerScene(this, () => {
          this.scene.stop();
          this.scene.resume('monde');
        });
        break;
      case 'suivante':
        changerScene(this, () => this.scene.restart({ rang: this.rang + 1 }),
          { charger: () => preparerChateau(this.rang + 1) });
        break;
      case 'precedente':
        changerScene(this, () => this.scene.restart({ rang: this.rang - 1, retour: true }),
          { charger: () => preparerChateau(this.rang - 1) });
        break;
      case 'enigme':
        this.ouvrirBulle(QUETE_TOUR.accueilFouras, [
          { libelle: 'Voir l’énigme', action: () => this.ouvrirDialogue('enigme') },
          { libelle: 'Retour' }
        ], true);
        break;
      case 'brim':
        if (!this.monde.avancerTour(ETAPES_TOUR.passageBrimOuvert)) break;
        this.redessinerDecor();
        this.ouvrirBulle(QUETE_TOUR.brim);
        break;
      case 'videur':
        this.ouvrirDialogue('videur');
        break;
      case 'visite-fouras':
      case 'visite-brim':
      case 'visite-videur':
        this.ouvrirBulleVisite(action.slice('visite-'.length));
        break;
      case 'coeur':
        if (!this.monde.avancerTour(ETAPES_TOUR.coeurRecupere)) break;
        this.coeur.destroy();
        this.coeur = null;
        jouerGenerique(this);
        ressourcesJeu.precharger(preparerPlage());
        break;
    }
  }

  ouvrirDialogue(mode) {
    this.scene.launch('perpigrand-dialogue', { mode });
    this.scene.pause();
  }

  ouvrirBulleVisite(personnage) {
    const choix = personnage === 'fouras' ? [
      { libelle: 'Tirer sur son doigt', action: () => {
        if (!audioJeu.jouerBruitages('pet') && this.cache.audio.exists('fouras-pet')) {
          this.sound.play('fouras-pet', { loop: false });
        }
      } },
      { libelle: 'Refuser' }
    ] : [];
    const replique = personnage === 'brim' ? QUETE_TOUR.brim : QUETE_TOUR.apresQuete[personnage];
    this.ouvrirBulle(replique, choix, personnage === 'fouras');
  }

  ouvrirBulle(replique, choix, auDessus = false) {
    const emprise = () => {
      const { top, bottom } = this.personnage.getBounds();
      return { haut: top, bas: bottom, voix: top };
    };
    this.hud.ouvrirAparte(null, replique, emprise,
      () => this.joystick.lacher(), undefined, choix, auDessus);
  }

  piedsLibres(x, y) {
    if (x < 33 || x > 319 || y > 473) return false;
    if (this.piece === 'hall' || this.piece === 'couloir') return y >= 149;
    const { gauche, droite } = TOUR.passage;
    const barriere = this.piece === 'brim' ? TOUR.passage : TOUR.cordon;
    const libre = this.piece === 'brim' ? this.passageBrimOuvert() : this.monde.videurDistrait;
    if (y < (this.piece === 'brim' ? barriere.haut : 114)) return false;
    if (y < barriere.haut || y > barriere.bas) return true;
    return libre && x >= gauche + 16 && x <= droite - 16;
  }

  update(temps, delta) {
    if (this.hud.aparte) return;
    const { x, y } = this.joystick.direction;
    const p = this.poney;
    if (x || y) {
      const pas = VITESSE_CHATEAU * Math.min(delta, 50) / 1000;
      if (this.piedsLibres(p.x + x * pas, p.y)) p.x += x * pas;
      if (this.piedsLibres(p.x, p.y + y * pas)) p.y += y * pas;
      if (Math.abs(x) > 0.1) p.setFlipX(x < 0);
      p.setDepth(p.y).play('galoper', true);
      this.salle.sort('depth');
    } else {
      p.anims.stop();
      p.setFrame(0);
    }
    this.hud.actualiser(this.interaction());
  }
}
