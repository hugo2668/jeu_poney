// Scène du monde ouvert
const ECHELLE = 3;         // 1 pixel dessiné = 3 pixels à l'écran
const VITESSE_PONEY = 220; // pixels par seconde
const BORD_CARTE = { x: 66, bas: 54 }; // Blizzard reste entière à l'écran (demi-largeur, pieds)
const DEPART = { x: 200 * ECHELLE, y: 352 * ECHELLE }; // sur la place, devant la fontaine
const SABOTS_VILLAGE = {
  herbe: { debut: 1.713, duree: 0.117, niveau: 0.85, niveauRepli: 0.15, imagesParAppui: 4 },
  terre: {
    debut: 0.731, duree: 0.136, imagesParAppui: 4,
    enBoucle: (x, y) => !piedsSurPlaceVillage(x, y)
  }
};

class SceneMonde extends Phaser.Scene {
  constructor() {
    super('monde');
  }

  create(options) {
    this.musiquePlage = false;
    const reprendreMusique = () => this.actualiserMusiqueVillage();
    this.events.on('resume', reprendreMusique);
    this.events.on('wake', reprendreMusique);
    this.events.once('shutdown', () => {
      this.events.off('resume', reprendreMusique);
      this.events.off('wake', reprendreMusique);
    });

    const gauche = -CARTE_OUEST * ECHELLE;
    const largeur = (CARTE_L + CARTE_OUEST) * ECHELLE;
    const hauteur = CARTE_H * ECHELLE;

    this.plagePosee = false;
    this.preparationOuest = null;
    this.prochainPrechargement = 0;
    this.add.image(LIMITE_DECOR_OUEST * ECHELLE, 0, 'terrain-village').setOrigin(0).setDepth(-1);
    this.add.image(gauche, 0, 'village').setOrigin(0).setScale(ECHELLE);
    poserBatiments(this);
    const plantes = poserDecors(this);
    this.statue = new StatuePrince(this);
    const porteChateau = INTERACTIONS.find(({ action }) => action === 'chateau');
    const manuel = this.add.image(porteChateau.x * ECHELLE + 39, (porteChateau.y + 4) * ECHELLE,
      'manuel-neuer').setOrigin(0.5, 1).setScale(0.46);
    manuel.setDepth(profondeurAuSol(manuel.y));

    // Blizzard Belliqueux, devant la fontaine
    this.poney = this.add.sprite(DEPART.x, DEPART.y, 'galop', 0);

    // Animation du galop (créée une seule fois)
    if (!this.anims.exists('galoper')) {
      this.anims.create({
        key: 'galoper',
        frames: this.anims.generateFrameNumbers('galop', { start: 0, end: 3 }),
        frameRate: 9, // images par seconde
        repeat: -1    // en boucle
      });
    }

    // « Continuer » : on replace le poney là où il était
    const sauvegarde = options.continuer ? lireSauvegarde() : null;
    this.conversationsPlaineVues = new Set(Array.isArray(sauvegarde?.conversationsPlaineVues)
      ? sauvegarde.conversationsPlaineVues : []);
    this.porteServiceTrouvee = sauvegarde?.porteServiceTrouvee === true;
    this.sandwichPret = sauvegarde?.sandwichPret === true;
    this.accueilLemoineauVu = sauvegarde?.accueilLemoineauVu === true;
    const migrationGants = sauvegarde?.gantsRecuperes === undefined && sauvegarde?.echarpeRecuperee === true;
    this.gantsRecuperes = sauvegarde?.gantsRecuperes === true || migrationGants;
    this.ticketParisRecupere = sauvegarde?.ticketParisRecupere === true;
    this.introductionParisVue = sauvegarde?.introductionParisVue === true || this.ticketParisRecupere;
    this.coupeOrRecuperee = sauvegarde?.coupeOrRecuperee === true;
    this.plumeDoreeRecuperee = sauvegarde?.plumeDoreeRecuperee === true;
    this.ferGraveRecupere = sauvegarde?.ferGraveRecupere === true;
    this.coffrePlageOuvert = sauvegarde?.coffrePlageOuvert === true;
    this.horizonSuivant = sauvegarde?.horizonSuivant === 'moon' ? 'moon' : 'sunset';
    this.chichisAchetes = sauvegarde?.chichisAchetes === true;
    this.kichta = this.coffrePlageOuvert && !this.chichisAchetes && sauvegarde?.kichta === true;
    this.lunettesCoeurEquipees = this.coffrePlageOuvert && sauvegarde?.lunettesCoeurEquipees === true;
    this.galopEtoileDebloque = sauvegarde?.galopEtoileDebloque === true;
    this.galopEtoileActif = this.galopEtoileDebloque && sauvegarde?.galopEtoileActif !== false;
    this.statue.actualiserEmpreintes();
    this.ferGrave = this.ferGraveRecupere ? null : new FerGrave(this);
    this.liberationStatue = false;
    ajouterGalopEtoile(this);
    this.etapeTour = Object.values(ETAPES_TOUR).includes(sauvegarde?.etapeTour)
      ? sauvegarde.etapeTour : ETAPES_TOUR.entreeFermee;
    this.videurDistrait = this.etapeTour === ETAPES_TOUR.coeurRecupere ||
      (this.etapeTour === ETAPES_TOUR.passageBrimOuvert && sauvegarde?.videurDistrait === true);
    if (this.etapeTour >= ETAPES_TOUR.autorisation) porteChateau.libelle = LIBELLE_PIECE_SUIVANTE;
    else porteChateau.libelle = 'Parler au gardien';
    if (sauvegarde) {
      this.poney.setPosition(sauvegarde.x, sauvegarde.y);
      this.poney.setFlipX(sauvegarde.versDroite === false);
    }
    // Une sauvegarde antérieure peut déjà se trouver de l'autre côté de la clôture.
    const retourAvantBarriere = this.etapeTour < ETAPES_TOUR.coeurRecupere &&
      this.poney.x < BARRIERE_KIFF.limite * ECHELLE;
    const horsCarte = this.poney.x < gauche + BORD_CARTE.x || this.poney.x > CARTE_L * ECHELLE - BORD_CARTE.x ||
      this.poney.y < CIEL * ECHELLE || this.poney.y > hauteur - BORD_CARTE.bas;
    const repositionner = retourAvantBarriere || horsCarte || estBloque(this.poney.x, this.poney.y);
    if (repositionner) this.poney.setPosition(DEPART.x, DEPART.y);
    this.actualiserProfondeur();

    // Sauvegarde automatique
    this.aBouge = false;   // vrai s'il reste un déplacement à enregistrer
    this.chrono = 0;
    if (!options.continuer || migrationGants || repositionner) this.sauver(true);
    const sauver = () => this.sauver();
    this.game.events.on('blur', sauver);
    this.game.events.on('hidden', sauver);
    this.events.once('shutdown', () => {
      this.game.events.off('blur', sauver);
      this.game.events.off('hidden', sauver);
    });

    this.cameras.main.setBounds(gauche, 0, largeur, hauteur);
    this.cameras.main.startFollow(this.poney, true);

    this.joystick = new Joystick(this);

    this.creerBoutonPause();
    this.hud = new InterfaceJeu(this);
    this.rencontres = new RencontresVillage(this);
    this.animationsVillage = new AnimationsVillage(this, plantes);
    poserPlage(this, true);
    if (this.poney.x < LIMITE_ATTENTE_KIFF) this.poserOuest();
    ajouterLunettesCoeur(this);
    this.barriereKiff = this.etapeTour < ETAPES_TOUR.coeurRecupere ? poserBarriereKiff(this) : null;
    this.faune = new FauneVillage(this);
    this.conversationsPlaine = new ConversationsPlaine(this);
    installerAmbiancesVillage(this);
    preparerAudioVillage();
    reprendreMusique();
    installerSabots(this, VITESSE_PONEY, surfaceSabotsVillage, {
      reglagesParSol: SABOTS_VILLAGE,
      silencieux: () => this.hud.message.visible || this.rencontres.active || this.liberationStatue
    });

    // Raccourcis réservés aux essais locaux.
    if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      const raccourciLocal = (evenement) => {
        if (evenement.repeat || !this.scene.isActive() || this.conversationsPlaine.active) return;
        if (evenement.key === 'F9') {
          evenement.preventDefault();
          if (this.etapeTour >= ETAPES_TOUR.coeurRecupere) return;
          if (this.barriereKiff) {
            this.barriereKiff.destroy();
            this.barriereKiff = null;
            return;
          }
          this.barriereKiff = poserBarriereKiff(this);
          if (this.poney.x < BARRIERE_KIFF.limite * ECHELLE) {
            this.joystick.lacher();
            this.poney.setPosition(DEPART.x, DEPART.y);
            this.actualiserProfondeur();
          }
          return;
        }
        if (evenement.key !== 'F8' || this.apercuGeneriqueLocal) return;
        evenement.preventDefault();
        this.apercuGeneriqueLocal = true;
        this.joystick.lacher();
        this.aBouge = false;
        jouerGenerique(this, { apercuLocal: true });
      };
      window.addEventListener('keydown', raccourciLocal);
      this.events.once('shutdown', () => window.removeEventListener('keydown', raccourciLocal));
    }

    // Toucher le poney ouvre sa fiche
    this.poney.setInteractive();
    this.poney.on('pointerdown', (p) => this.ouvrirFiche(p));

    if (options.introduction) {
      // Cette demande du titre est consommée, même si le village est relancé.
      options.introduction = false;
      this.scene.launch('objectif', { depuisPause: false });
      this.scene.pause();
    }
  }

  creerBoutonPause() {
    creerBoutonPauseJeu(this, () => {
      if (this.rencontres.active) return;
      audioJeu.jouerClic();
      this.joystick.lacher();
      this.sauver();
      this.scene.launch('pause', { origine: 'monde' });
      this.scene.pause();
    });
  }

  agir(action) {
    if (action === 'tendre-oreille') {
      this.conversationsPlaine.ecouter();
      return;
    }
    this.joystick.lacher();
    this.poney.anims.stop();
    this.poney.setFrame(0);
    this.sauver();
    if (action === 'stand-chichis') {
      if (this.standChichisAPortee()) {
        this.scene.launch('chichis', { refus: false });
        this.scene.pause();
      }
      return;
    }
    if (action === 'ponton') {
      if (this.jetskiAPortee()) {
        this.scene.launch('ponton', { observer: false });
        this.scene.pause();
      }
      return;
    }
    if (action === 'coffre-plage') {
      if (!this.coffrePlageAPortee()) return;
      this.coffrePlageOuvert = true;
      this.kichta = true;
      this.coffrePlage.setTexture('plage-coffreOuvert');
      this.hud.actualiser();
      this.sauver(true);
      audioJeu.jouerBruitages('objet');
      this.scene.launch('tresor-plage');
      this.scene.pause();
      return;
    }
    if (action === 'attraper-lapin') {
      const lapin = this.faune.lapinAPortee(this.poney);
      if (lapin) {
        this.scene.launch('chasse-lapin', { lapin });
        this.scene.pause();
      }
      return;
    }
    if (action === 'statue') {
      const recompense = this.debloquerGalopEtoile();
      const ouvrirStatue = () => {
        this.scene.launch('statue', { recompense });
        this.scene.pause();
      };
      if (recompense) {
        this.liberationStatue = true;
        this.input.enabled = false;
        this.statue.animerLiberation(() => {
          this.liberationStatue = false;
          this.input.enabled = true;
          ouvrirStatue();
        });
      } else ouvrirStatue();
      return;
    }
    if (action === 'ferGrave') {
      if (this.recupererObjetStatue('ferGraveRecupere')) {
        audioJeu.jouerBruitages('objetQuete');
        this.ferGrave.detruire();
        this.ferGrave = null;
        this.hud.actualiser();
      }
      return;
    }
    if (action === 'aerodrome') {
      this.scene.launch('paris-dialogue', { mode: 'aerodrome' });
      this.scene.pause();
      return;
    }
    if (action === 'zebra') {
      this.scene.launch('zebra-dialogue', { mode: this.gantsRecuperes ? 'possede' : 'entree' });
      this.scene.pause();
      return;
    }
    if (action === 'chateau') {
      if (this.etapeTour >= ETAPES_TOUR.autorisation) {
        audioJeu.jouerBruitages('porteOuvre');
        changerScene(this, () => {
          this.scene.launch('chateau', {});
          this.scene.pause();
        }, { charger: () => preparerChateau() });
        return;
      } else this.scene.launch('perpigrand-dialogue', { mode: 'manuel' });
      this.scene.pause();
      return;
    }
    if (action === 'boulangerie') {
      audioJeu.jouerBruitages('porteOuvre');
      changerScene(this, () => this.scene.switch(action, {}), { charger: () => preparerBoulangerie() });
      return;
    }
    this.scene.switch(action, {});
  }

  ouvrirFiche(p) {
    if (this.rencontres.active) return;
    // Près du joystick, le toucher sert seulement à se déplacer
    const base = this.joystick.base;
    const distance = Phaser.Math.Distance.Between(p.x, p.y, base.x, base.y);
    if (distance <= RAYON_JOYSTICK * 1.8) return;

    this.joystick.lacher();
    this.scene.launch('fiche');
    this.scene.pause();
  }

  actualiserProfondeur() {
    // À la même hauteur visible que le décor, Blizzard passe devant.
    const pieds = Math.floor(this.poney.y + PIEDS.bas) + 0.5;
    const profondeur = profondeurAuSol(pieds);
    if (this.poney.depth !== profondeur) this.poney.setDepth(profondeur);
  }

  decouvrirPorteService() {
    if (this.porteServiceTrouvee) return false;
    this.porteServiceTrouvee = true;
    this.sauver(true);
    return true;
  }

  recevoirSandwich() {
    if (this.sandwichPret) return;
    this.sandwichPret = true;
    this.sauver(true);
    audioJeu.jouerBruitages('mission');
  }

  recupererGants() {
    if (this.gantsRecuperes) return;
    this.gantsRecuperes = true;
    this.sauver(true);
    audioJeu.jouerBruitages('mission');
  }

  recupererTicketParis() {
    if (this.ticketParisRecupere) return;
    this.ticketParisRecupere = true;
    this.sauver(true);
    audioJeu.jouerBruitages('mission');
  }

  recupererCoupeOr() {
    if (this.recupererObjetStatue('coupeOrRecuperee')) audioJeu.jouerBruitages('objetQuete');
  }

  recupererObjetStatue(cle) {
    if (this[cle]) return false;
    this[cle] = true;
    this.sauver(true);
    this.statue.actualiserEmpreintes();
    return true;
  }

  debloquerGalopEtoile() {
    if (this.galopEtoileDebloque || !QUETE_STATUE.objets.every(({ cle }) => this[cle])) return false;
    this.galopEtoileDebloque = true;
    this.reglerGalopEtoile(true);
    return true;
  }

  reglerGalopEtoile(actif) {
    if (!this.galopEtoileDebloque) return;
    this.galopEtoileActif = actif;
    this.sauver(true);
  }

  reglerLunettesCoeur(equipees) {
    if (!this.coffrePlageOuvert) return;
    this.lunettesCoeurEquipees = equipees;
    this.sauver(true);
  }

  coffrePlageAPortee() {
    const { x, y, rayon } = COFFRE_GRAND_CHAMPS;
    return !this.coffrePlageOuvert && !this.barriereKiff &&
      Math.hypot(x - this.poney.x / ECHELLE, y - (this.poney.y + PIEDS.bas) / ECHELLE) <= rayon;
  }

  standChichisAPortee() {
    const { x, y, rayon } = STAND_CHICHIS;
    return !this.barriereKiff &&
      Math.hypot(x - this.poney.x / ECHELLE, y - (this.poney.y + PIEDS.bas) / ECHELLE) <= rayon;
  }

  jetskiAPortee() {
    const { x, y, rayon } = JETSKI_PLAGE;
    return !this.barriereKiff &&
      Math.hypot(x - this.poney.x / ECHELLE, y - (this.poney.y + PIEDS.bas) / ECHELLE) <= rayon;
  }

  acheterChichis() {
    if (!this.kichta || this.chichisAchetes) return false;
    this.kichta = false;
    this.chichisAchetes = true;
    this.sauver(true);
    return true;
  }

  avancerTour(etape) {
    if (etape !== this.etapeTour + 1) return false;
    if (etape === ETAPES_TOUR.coeurRecupere && !this.videurDistrait) return false;
    this.etapeTour = etape;
    if (etape === ETAPES_TOUR.coeurRecupere && this.barriereKiff) {
      this.barriereKiff.destroy();
      this.barriereKiff = null;
    }
    if (etape === ETAPES_TOUR.autorisation) {
      INTERACTIONS.find(({ action }) => action === 'chateau').libelle = LIBELLE_PIECE_SUIVANTE;
      this.hud.afficherAction();
    }
    this.sauver(true);
    return true;
  }

  distraireVideur() {
    if (this.etapeTour !== ETAPES_TOUR.passageBrimOuvert || this.videurDistrait) return false;
    this.videurDistrait = true;
    this.sauver(true);
    return true;
  }

  sauver(forcer = false) {
    if (this.apercuGeneriqueLocal) return;
    if (!forcer && !this.aBouge) return;
    const p = this.poney;
    ecrireSauvegarde({
      x: p.x, y: p.y, versDroite: !p.flipX,
      porteServiceTrouvee: this.porteServiceTrouvee,
      sandwichPret: this.sandwichPret,
      accueilLemoineauVu: this.accueilLemoineauVu,
      gantsRecuperes: this.gantsRecuperes,
      ticketParisRecupere: this.ticketParisRecupere,
      introductionParisVue: this.introductionParisVue,
      coupeOrRecuperee: this.coupeOrRecuperee,
      plumeDoreeRecuperee: this.plumeDoreeRecuperee,
      ferGraveRecupere: this.ferGraveRecupere,
      coffrePlageOuvert: this.coffrePlageOuvert,
      horizonSuivant: this.horizonSuivant,
      kichta: this.kichta,
      chichisAchetes: this.chichisAchetes,
      lunettesCoeurEquipees: this.lunettesCoeurEquipees,
      galopEtoileDebloque: this.galopEtoileDebloque,
      galopEtoileActif: this.galopEtoileActif,
      etapeTour: this.etapeTour,
      conversationsPlaineVues: [...this.conversationsPlaineVues],
      videurDistrait: this.videurDistrait
    });
    this.aBouge = false;
    this.chrono = 0;
  }

  poserOuest() {
    if (this.plagePosee) return;
    this.add.image(-CARTE_OUEST * ECHELLE, 0, 'terrain-ouest').setOrigin(0).setDepth(-1);
    this.animationsVillage.ajouterPlantes(poserDecors(this, true));
    poserPlage(this, false);
    this.plagePosee = true;
  }

  preparerOuest() {
    if (!this.preparationOuest) {
      this.preparationOuest = preparerPlage().catch((erreur) => {
        this.preparationOuest = null;
        throw erreur;
      });
    }
    return this.preparationOuest;
  }

  prechargerPresDesEntrees(temps) {
    if (temps < this.prochainPrechargement) return;
    this.prochainPrechargement = temps + 400;
    const { x, y } = this.poney;
    const portes = {
      boulangerie: () => preparerBoulangerie(),
      zebra: preparerZebra,
      aerodrome: () => Promise.all([preparerVolParis(), preparerParis(), preparerMiniJeu('cessna')]),
      chateau: this.etapeTour >= ETAPES_TOUR.autorisation ? () => preparerChateau() : null
    };
    const proche = INTERACTIONS.filter(({ action }) => portes[action])
      .map((porte) => [porte.action, Math.hypot(x - porte.x * ECHELLE, y - porte.y * ECHELLE)])
      .sort((a, b) => a[1] - b[1])[0];
    if (proche && proche[1] < 305) ressourcesJeu.precharger(portes[proche[0]]());
    if (!this.barriereKiff && x < 340 && !this.plagePosee && !this.preparationOuest) {
      const preparation = this.preparerOuest();
      ressourcesJeu.precharger(preparation.then(() => {
        if (this.preparationOuest === preparation && (this.scene.isVisible() || this.scene.isSleeping())) {
          this.poserOuest();
        }
      }));
    }
    if (this.plagePosee && x / ECHELLE < DECALAGE_COTE + 210) {
      ressourcesJeu.precharger(audioJeu.prechargerMusique(MUSIQUE_PLAGE));
      ressourcesJeu.precharger(preparerHorizon(this.horizonSuivant));
      if (Math.hypot(x / ECHELLE - JETSKI_PLAGE.x, y / ECHELLE - JETSKI_PLAGE.y) < 125) {
        ressourcesJeu.precharger(preparerMiniJeu('jetski'));
      }
    }
  }

  actualiserMusiqueVillage() {
    const x = this.poney.x / ECHELLE - DECALAGE_COTE;
    // Deux seuils espacés évitent de relancer un fondu à chaque passage de la frontière.
    this.musiquePlage = x <= (this.musiquePlage ? -10 : -40);
    audioJeu.choisirMusique(this.musiquePlage ? MUSIQUE_PLAGE : MUSIQUE_VILLAGE);
  }

  update(temps, delta) {
    if (this.conversationsPlaine.active) {
      this.conversationsPlaine.actualiser(Math.min(delta, 50));
      return;
    }
    this.prechargerPresDesEntrees(temps);
    this.actualiserMusiqueVillage();
    this.animationsVillage.actualiser(delta);
    this.faune.actualiser(delta, this.poney);
    if (this.liberationStatue || this.statue.actualiser()) return;
    if (this.rencontres.active) return;
    this.ferGrave?.actualiser(this.poney, temps);
    this.conversationsPlaine.actualiser(Math.min(delta, 50));
    const barriere = this.barriereKiff && Math.hypot(
      this.poney.x / ECHELLE - BARRIERE_KIFF.x,
      (this.poney.y + PIEDS.bas) / ECHELLE - BARRIERE_KIFF.y
    ) <= BARRIERE_KIFF.rayon ? BARRIERE_KIFF : null;
    const interaction = interactionVillage(this.poney, this.ferGraveRecupere) || barriere ||
      (this.coffrePlageAPortee() ? COFFRE_GRAND_CHAMPS : null) ||
      (this.standChichisAPortee() ? STAND_CHICHIS : null) ||
      (this.jetskiAPortee() ? JETSKI_PLAGE : null) ||
      (this.conversationsPlaine.proche() ? TENDRE_OREILLE : null);
    this.hud.actualiser(interaction || (this.faune.lapinAPortee(this.poney) ? ATTRAPER_LAPIN : null));
    const dialogueOuvert = this.hud.message.visible;

    const { x, y } = this.joystick.direction;
    if (x === 0 && y === 0) {
      this.poney.anims.stop();
      this.poney.setFrame(0); // pose à l'arrêt
      this.sauver(); // à chaque arrêt
      return;
    }

    const pas = VITESSE_PONEY * delta / 1000;
    const p = this.poney;
    const ancienX = p.x, ancienY = p.y;

    // Le poney reste dans la carte et ne monte pas dans le ciel
    // Les deux directions sont testées à part : on glisse le long des murs
    const limiteOuest = this.barriereKiff ? BARRIERE_KIFF.limite * ECHELLE : BORD_CARTE.x - CARTE_OUEST * ECHELLE;
    const nx = Phaser.Math.Clamp(p.x + x * pas, limiteOuest, CARTE_L * ECHELLE - BORD_CARTE.x);
    if (!this.barriereKiff && !this.plagePosee && nx < LIMITE_ATTENTE_KIFF) {
      this.joystick.lacher();
      p.anims.stop();
      p.setFrame(0);
      changerScene(this, () => this.poserOuest(), { charger: () => this.preparerOuest() });
      return;
    }
    if (!estBloque(nx, p.y)) p.x = nx;
    const ny = Phaser.Math.Clamp(p.y + y * pas, CIEL * ECHELLE, CARTE_H * ECHELLE - BORD_CARTE.bas);
    if (!estBloque(p.x, ny)) p.y = ny;
    this.actualiserProfondeur();

    p.play('galoper', true); // true : ne pas recommencer à chaque fois

    // Il regarde à gauche ou à droite
    if (x < -0.1) p.setFlipX(true); // les images regardent à droite
    if (x > 0.1) p.setFlipX(false);

    // Pendant la marche, on enregistre une fois par seconde
    this.aBouge = true;
    this.chrono += delta;
    if (this.chrono >= 1000) this.sauver();
    const distance = Math.hypot(p.x - ancienX, p.y - ancienY);
    this.conversationsPlaine.avancer(distance);
    if (!dialogueOuvert) this.rencontres.avancer(distance);
  }
}
