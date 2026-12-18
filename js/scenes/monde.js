// Scène du monde ouvert
const ECHELLE = 3;         // 1 pixel dessiné = 3 pixels à l'écran
const VITESSE_PONEY = 220; // pixels par seconde
const DEPART = { x: 200 * ECHELLE, y: 352 * ECHELLE }; // sur la place, devant la fontaine

class SceneMonde extends Phaser.Scene {
  constructor() {
    super('monde');
  }

  preload() {
    // dans le village : 4 images de 131 x 108 pixels côte à côte
    this.load.spritesheet('galop', 'assets/blizzard_galop.png',
      { frameWidth: 131, frameHeight: 108 });
    this.load.image('heros', 'assets/blizzard.png');       // dans la fiche
    chargerBatiments(this);
    chargerTerrain(this);
    RencontresVillage.charger(this);
  }

  create(options) {
    const largeur = CARTE_L * ECHELLE;
    const hauteur = CARTE_H * ECHELLE;

    // Dessous : herbe et chemins. Dessus : le reste du décor
    creerTerrain(this);
    this.add.image(0, 0, 'terrain').setOrigin(0);

    // La carte est dessinée une seule fois dans une image
    if (!this.textures.exists('village')) {
      const image = this.textures.createCanvas('village', CARTE_L, CARTE_H);
      dessinerVillage(image.getContext(), this.textures.get('planche').getSourceImage());
      image.refresh();
    }
    this.add.image(0, 0, 'village').setOrigin(0).setScale(ECHELLE);
    poserBatiments(this);
    poserDecors(this);

    // Blizzard Belliqueux, au pied de la statue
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
    this.porteServiceTrouvee = sauvegarde?.porteServiceTrouvee === true;
    this.sandwichPret = sauvegarde?.sandwichPret === true;
    this.echarpeRecuperee = sauvegarde?.echarpeRecuperee === true;
    this.ticketParisRecupere = sauvegarde?.ticketParisRecupere === true;
    if (sauvegarde) {
      this.poney.setPosition(sauvegarde.x, sauvegarde.y);
      this.poney.setFlipX(sauvegarde.versDroite === false);
    }
    // Une ancienne sauvegarde peut tomber dans un nouveau bâtiment
    if (estBloque(this.poney.x, this.poney.y)) this.poney.setPosition(DEPART.x, DEPART.y);
    this.actualiserProfondeur();

    // Sauvegarde automatique
    this.aBouge = false;   // vrai s'il reste un déplacement à enregistrer
    this.chrono = 0;
    if (!options.continuer) this.sauver(true);
    const sauver = () => this.sauver();
    this.game.events.on('blur', sauver);
    this.game.events.on('hidden', sauver);
    this.events.once('shutdown', () => {
      this.game.events.off('blur', sauver);
      this.game.events.off('hidden', sauver);
    });

    this.cameras.main.setBounds(0, 0, largeur, hauteur);
    this.cameras.main.startFollow(this.poney, true);

    this.joystick = new Joystick(this);

    this.creerBoutonPause();
    this.hud = new InterfaceJeu(this);
    this.rencontres = new RencontresVillage(this);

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

  // Bouton rond « II », fixé en haut à droite
  creerBoutonPause() {
    const rond = this.add.circle(0, 0, 26, 0xc9a0ff, 0.95)
      .setStrokeStyle(3, 0xffffff).setScrollFactor(0).setDepth(100).setInteractive();
    const signe = this.add.text(0, 0, 'II', {
      fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);

    const placer = (taille) => {
      rond.setPosition(taille.width - 42, 48);
      signe.setPosition(rond.x, rond.y);
    };
    placer(this.scale);
    this.scale.on('resize', placer);
    this.events.once('shutdown', () => this.scale.off('resize', placer));

    rond.on('pointerdown', () => {
      if (this.rencontres.active) return;
      this.joystick.lacher();
      this.sauver();
      this.scene.launch('pause');
      this.scene.pause();
    });
  }

  agir(action) {
    this.joystick.lacher();
    this.poney.anims.stop();
    this.poney.setFrame(0);
    this.sauver();
    if (action === 'aerodrome') {
      this.scene.launch('paris-dialogue', { mode: 'aerodrome' });
      this.scene.pause();
      return;
    }
    if (action === 'zebra') {
      this.scene.launch('zebra-dialogue', { mode: this.echarpeRecuperee ? 'possede' : 'entree' });
      this.scene.pause();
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
  }

  recupererEcharpe() {
    if (this.echarpeRecuperee) return;
    this.echarpeRecuperee = true;
    this.sauver(true);
  }

  recupererTicketParis() {
    if (this.ticketParisRecupere) return;
    this.ticketParisRecupere = true;
    this.sauver(true);
  }

  sauver(forcer = false) {
    if (!forcer && !this.aBouge) return;
    const p = this.poney;
    ecrireSauvegarde({
      x: p.x, y: p.y, versDroite: !p.flipX,
      porteServiceTrouvee: this.porteServiceTrouvee,
      sandwichPret: this.sandwichPret,
      echarpeRecuperee: this.echarpeRecuperee,
      ticketParisRecupere: this.ticketParisRecupere
    });
    this.aBouge = false;
    this.chrono = 0;
  }

  update(temps, delta) {
    if (this.rencontres.active) return;
    this.hud.actualiser(interactionVillage(this.poney));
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
    const nx = Phaser.Math.Clamp(p.x + x * pas, 30, CARTE_L * ECHELLE - 30);
    if (!estBloque(nx, p.y)) p.x = nx;
    const ny = Phaser.Math.Clamp(p.y + y * pas, CIEL * ECHELLE, CARTE_H * ECHELLE - 30);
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
    if (!dialogueOuvert) this.rencontres.avancer(Math.hypot(p.x - ancienX, p.y - ancienY));
  }
}
