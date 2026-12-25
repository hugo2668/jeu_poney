// Les positions suivent les pixels du décor, indépendamment de la taille de l’écran.
const VITESSE_BOULANGERIE = 490;
const BOUTIQUE = {
  entree: { x: 543, y: 1386 },
  piedComptoir: 910,
  cadre: { gauche: 42, droite: 1065, haut: 55, bas: 1438 },
  mur: [465, 260, 150, 148], sol: [420, 1000, 165, 148],
  parler: { action: 'parler', libelle: 'Parler à Madame Lemoineau', zone: [400, 634, 274, 255] },
  sortir: { action: 'sortir', libelle: 'Sortir de la boulangerie', zone: [374, 1334, 338, 108] }
};

const CUISINE = {
  entree: { x: 543, y: 1386 },
  cadre: { gauche: 33, droite: 1053, haut: 210, bas: 1438 },
  mur: [360, 40, 174, 142], sol: [423, 1020, 120, 176],
  postes: [
    { action: 'ingredient', libelle: 'Salade', consigne: 'Couper la salade', zone: [108, 373, 220, 241], approche: [355, 493] },
    { action: 'ingredient', libelle: 'Fromage', consigne: 'Trancher le fromage', zone: [755, 373, 231, 241], approche: [731, 493] },
    { action: 'ingredient', libelle: 'Baguette', consigne: 'Beurrer la baguette', zone: [108, 769, 220, 249], approche: [355, 893] },
    { action: 'ingredient', libelle: 'Jambon', consigne: 'Prendre le jambon', zone: [755, 769, 231, 249], approche: [731, 893] },
    { action: 'assembler', libelle: 'Assembler', consigne: 'Assembler le sandwich', zone: [367, 219, 143, 152], approche: [435, 406] },
    { action: 'servir', libelle: 'Servir', consigne: 'Servir le sandwich', zone: [510, 219, 209, 152], approche: [609, 406] },
    { action: 'boutique', libelle: 'Retour boutique', zone: [422, 1252, 241, 186], approche: [543, 1370] }
  ]
};

class SceneBoulangerie extends Phaser.Scene {
  constructor() {
    super('boulangerie');
  }

  preload() {
    if (!this.textures.exists('interieur-boulangerie')) {
      this.load.image('interieur-boulangerie', 'assets/boulangerie-interieur.png');
    }
    if (!this.textures.exists('cuisine-boulangerie')) {
      this.load.image('cuisine-boulangerie', 'assets/boulangerie-cuisine.png');
    }
    if (!this.textures.exists('madame-lemoineau')) {
      this.load.image('madame-lemoineau', 'assets/Madame_Lemoineau.png');
    }
    if (!this.textures.exists('jambon-boulangerie')) {
      this.load.image('jambon-boulangerie', 'assets/jambon.png');
    }
  }

  create({ cuisine = false, retour } = {}) {
    this.enCuisine = cuisine;
    this.retourBoutique = retour;
    const salle = cuisine ? CUISINE : BOUTIQUE;
    this.position = { ...(!cuisine && retour ? retour : salle.entree) };
    this.actionEnCours = false;
    if (!cuisine && !retour) {
      this.selection = new Set();
      this.assemble = false;
    }
    this.decor = this.add.image(0, 0, cuisine ? 'cuisine-boulangerie' : 'interieur-boulangerie').setOrigin(0);
    this.mur = creerMargeSalle(this, this.decor, 'mur', salle.mur);
    this.sol = creerMargeSalle(this, this.decor, 'sol', salle.sol).setDepth(-1);
    this.poney = this.add.sprite(0, 0, 'galop', 0).setOrigin(0.5, 0.88).setDepth(3);
    this.poney.setFlipX(this.scene.get('monde').poney.flipX);
    ajouterGalopEtoile(this);
    ajouterLunettesCoeur(this);
    const style = { fontFamily: 'Arial', color: '#442956', align: 'center', backgroundColor: '#fff5dc' };
    this.lemoineau = this.add.image(0, 0, 'madame-lemoineau').setOrigin(0.5, cuisine ? 1 : 0).setDepth(1);
    this.bulle = this.add.text(0, 0, '', {
      ...style, fontSize: cuisine ? '19px' : '16px', padding: cuisine ? { x: 12, y: 8 } : { x: 10, y: 7 }
    }).setOrigin(0.5).setDepth(6).setVisible(false);
    if (cuisine) {
      this.preparationTerminee = false;
      this.minuterieApparition = null;
      this.finApparition = null;
      this.repliquesRestantes = [];
      this.derniereReplique = null;
      this.coinApparition = Phaser.Math.Between(0, 1);
      this.lemoineau.setVisible(false).setDepth(5);
      this.bulle.setOrigin(0.5, 1);
      this.jambon = this.add.image(0, 0, 'jambon-boulangerie').setDepth(1);
      this.avis = this.add.text(0, 0, '', {
        ...style, fontSize: '16px', padding: { x: 10, y: 7 }
      }).setOrigin(0.5, 1).setDepth(102).setVisible(false);
      this.finAvis = null;
      this.programmerApparition(2200);
    } else {
      this.comptoir = this.add.image(0, 0, 'interieur-boulangerie').setOrigin(0)
        .setCrop(0, 635, this.decor.width, 257).setDepth(2);
      this.pointeDialogue = this.add.graphics().setDepth(5).setVisible(false);
    }

    const appuis = new Map();
    const postes = cuisine ? CUISINE.postes : [BOUTIQUE.parler, BOUTIQUE.sortir];
    this.postes = postes.map((poste) => {
      const zone = this.add.zone(0, 0, 1, 1).setOrigin(0).setDepth(5)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', (p, localX, localY, event) => {
        if (!cuisine || poste === this.posteProche()) {
          appuis.set(p.id, poste);
          event.stopPropagation();
        }
      });
      zone.on('pointerup', (p) => {
        if (appuis.get(p.id) !== poste) return;
        appuis.delete(p.id);
        this.agir(poste.action, poste);
      });
      const label = cuisine && this.add.text(0, 0, poste.libelle, {
        ...style, fontSize: '14px', fontStyle: 'bold', padding: { x: 6, y: 4 }
      }).setOrigin(0.5).setDepth(2);
      return { poste, zone, label };
    });
    if (cuisine) this.actualiserPostes();

    this.joystick = new Joystick(this, true);
    this.hud = new InterfaceJeu(this);
    installerSabots(this, VITESSE_BOULANGERIE, 'interieur', {
      position: this.position, silencieux: () => this.actionEnCours
    });

    const placer = ({ width, height }) => {
      const { x, y, echelle } = cadrerSalle(this.decor, { width, height }, salle.cadre);
      this.echelle = echelle;
      this.mur.setSize(width, height).setTileScale(echelle);
      const basDecor = y + this.decor.displayHeight;
      this.sol.setVisible(basDecor < height).setPosition(0, basDecor)
        .setSize(width, Math.max(1, height - basDecor)).setTileScale(echelle);
      if (!cuisine) {
        this.comptoir.setPosition(x, y).setScale(echelle);
        this.lemoineau.setPosition(x + 519 * echelle, y + 249 * echelle).setScale(0.37 * echelle);
      } else {
        this.jambon.setPosition(x + 907 * echelle, y + 842 * echelle).setScale(0.16 * echelle);
        const marge = margesSures(this);
        this.avis.setPosition(width / 2, this.hud.libelle.y - 34)
          .setWordWrapWidth(width - marge.gauche - marge.droite - 48);
        this.placerApparition();
      }
      this.poney.setScale(2.04 * 1.15 * echelle);
      this.bornerPosition(width);
      this.placerPoney();
      if (!cuisine && this.pointeDialogue.visible) this.placerDialogue();
      this.postes.forEach(({ poste, zone, label }) => {
        const [px, py, l, h] = poste.zone;
        zone.setPosition(x + px * echelle, y + py * echelle).setSize(l * echelle, h * echelle);
        label && label.setPosition(x + (px + l / 2) * echelle, y + (py + h * 0.74) * echelle);
      });
    };

    placer(this.scale);
    const relacher = (p) => appuis.delete(p.id);
    this.input.on('pointerup', relacher);
    this.input.on('pointerupoutside', relacher);
    this.scale.on('resize', placer);
    const reprendre = () => {
      this.actionEnCours = false;
      if (cuisine) this.actualiserPostes();
      else if (this.pointeDialogue.visible) {
        this.pointeDialogue.setVisible(false);
        this.bulle.setVisible(false);
      }
    };
    this.events.on('resume', reprendre);
    this.events.once('shutdown', () => {
      this.input.off('pointerup', relacher);
      this.input.off('pointerupoutside', relacher);
      this.scale.off('resize', placer);
      this.events.off('resume', reprendre);
    });
  }

  actualiserPostes() {
    for (const { poste, label } of this.postes) {
      const faite = poste.action === 'assembler' ? this.assemble : this.selection.has(poste.libelle);
      label.setText(faite ? `✓ ${poste.libelle}` : poste.libelle);
    }
  }

  placerPoney() {
    this.poney.setPosition(this.decor.x + this.position.x * this.echelle,
      this.decor.y + this.position.y * this.echelle);
  }

  afficherDialogue(message) {
    audioJeu.jouerBruitages('bulle');
    this.bulle.setText(message).setVisible(true);
    this.pointeDialogue.setVisible(true);
    this.placerDialogue();
  }

  placerDialogue() {
    const marge = margesSures(this);
    const gauche = marge.gauche + 8;
    const droite = this.scale.width - marge.droite - 8;
    const haut = marge.haut + 8;
    const { x, y, displayWidth, displayHeight } = this.lemoineau;
    const tete = y + displayHeight * 0.05;
    const bulle = this.bulle.setFontSize(18).setWordWrapWidth(Math.min(292, droite - gauche - 20));
    const demi = bulle.width / 2;
    const pointe = this.pointeDialogue.clear().fillStyle(0xfff5dc);
    if (tete - 12 - bulle.height >= haut) {
      const bas = tete - 12;
      bulle.setPosition(Phaser.Math.Clamp(x, gauche + demi, droite - demi), bas - bulle.height / 2);
      pointe.fillTriangle(x - 8, bas - 1, x + 8, bas - 1, x, tete);
      return;
    }

    // Si la place manque au-dessus, placer la bulle du côté opposé à Blizzard.
    const coteDroit = this.poney.x <= x;
    const visage = x + displayWidth * (coteDroit ? 0.20 : -0.24);
    const bord = visage + (coteDroit ? 12 : -12);
    bulle.setWordWrapWidth((coteDroit ? droite - bord : bord - gauche) - 20);
    const voix = y + displayHeight * 0.25;
    const bas = Math.min(this.poney.y, this.scale.height - marge.bas - 132);
    for (let taille = 18; taille > 14 && bulle.height > bas - haut; ) bulle.setFontSize(--taille);
    const centreY = Phaser.Math.Clamp(voix, haut + bulle.height / 2, Math.max(haut + bulle.height / 2, bas - bulle.height / 2));
    const attache = Phaser.Math.Clamp(voix, centreY - bulle.height / 2 + 8, centreY + bulle.height / 2 - 8);
    bulle.setPosition(bord + (coteDroit ? 1 : -1) * bulle.width / 2, centreY);
    pointe.fillTriangle(bord, attache - 7, bord, attache + 7, visage, voix);
  }

  placerApparition() {
    const marge = margesSures(this);
    const compact = this.scale.height - marge.haut - marge.bas < 550;
    const coin = compact ? 148 : 180;
    const x = this.decor.x + (this.coinApparition ? this.decor.width - coin : coin) * this.echelle;
    const y = this.decor.y + (compact ? 388 : 353) * this.echelle;
    this.bulle.setWordWrapWidth(Math.min(282, this.scale.width - marge.gauche - marge.droite - 44));
    const hauteurDisponible = Math.max(1, y - marge.haut - this.bulle.height - 8);
    const taille = Math.min(0.18 * this.echelle, hauteurDisponible / this.lemoineau.height);
    this.lemoineau.setPosition(x, y).setScale(taille);
    const demi = this.bulle.width / 2 + 8;
    const centre = Phaser.Math.Clamp(x, marge.gauche + demi, this.scale.width - marge.droite - demi);
    const hautSprite = y - this.lemoineau.displayHeight;
    this.bulle.setPosition(centre, Math.max(hautSprite - 4, marge.haut + this.bulle.height + 4));
  }

  programmerApparition(delai) {
    this.minuterieApparition = this.time.delayedCall(delai, () => {
      this.minuterieApparition = null;
      if (!this.repliquesRestantes.length) {
        this.repliquesRestantes = Phaser.Utils.Array.Shuffle([...QUETE_BOULANGERIE.remarques]);
        if (this.repliquesRestantes[0] === this.derniereReplique) {
          this.repliquesRestantes.push(this.repliquesRestantes.shift());
        }
      }
      this.derniereReplique = this.repliquesRestantes.shift();
      this.coinApparition = 1 - this.coinApparition;
      this.bulle.setText(this.derniereReplique);
      this.placerApparition();
      this.lemoineau.setVisible(true);
      this.bulle.setVisible(true);
      audioJeu.jouerBruitages('bulle');
      const duree = this.derniereReplique.length > 40 ? 5100 : 3500;
      this.finApparition = this.time.delayedCall(duree, () => {
        this.finApparition = null;
        this.lemoineau.setVisible(false);
        this.bulle.setVisible(false);
        this.programmerApparition(Phaser.Math.Between(3200, 6200));
      });
    });
  }

  arreterApparitions() {
    this.minuterieApparition?.remove(false);
    this.finApparition?.remove(false);
    this.minuterieApparition = null;
    this.finApparition = null;
    this.lemoineau.setVisible(false);
    this.bulle.setVisible(false);
  }

  afficherAvis(texte) {
    this.finAvis?.remove(false);
    this.avis.setText(texte).setVisible(true);
    this.finAvis = this.time.delayedCall(3000, () => this.avis.setVisible(false));
  }

  ingredientsManquants() {
    return QUETE_BOULANGERIE.commande.filter((ingredient) => !this.selection.has(ingredient));
  }

  agir(action, poste = this.hud.proche) {
    if (this.actionEnCours) return;
    if (this.enCuisine && (!poste || poste !== this.posteProche())) return;
    if (action === 'ingredient') {
      const enlever = this.selection.has(poste.libelle);
      if (enlever) this.selection.delete(poste.libelle);
      else {
        this.selection.add(poste.libelle);
        audioJeu.jouerBruitages('objet');
      }
      this.assemble = false;
      this.actualiserPostes();
      this.afficherAvis(`${enlever ? 'Retiré' : 'Préparé'} : ${poste.libelle}.`);
      return;
    }
    if (action === 'assembler') {
      const manque = this.ingredientsManquants();
      const salade = this.selection.has('Salade');
      if (manque.length || salade) {
        audioJeu.jouerBruitages('erreur');
        const aFaire = manque.length ? `À préparer : ${manque.join(', ')}. ` : '';
        this.afficherAvis(aFaire + (salade ? 'Retire la salade de cette commande.' : ''));
        return;
      }
      this.assemble = true;
      this.actualiserPostes();
      this.afficherAvis('Sandwich assemblé. Tu peux le servir.');
      return;
    }
    if (action === 'servir' && !this.assemble) {
      audioJeu.jouerBruitages('erreur');
      const manque = this.ingredientsManquants();
      const aFaire = manque.length ? `À préparer : ${manque.join(', ')}. ` : '';
      const salade = this.selection.has('Salade') ? 'Retire la salade. ' : '';
      this.afficherAvis(aFaire + salade + 'Assemble le sandwich avant de le servir.');
      return;
    }

    this.actionEnCours = true;
    this.joystick.lacher();
    this.poney.anims.stop();
    this.poney.setFrame(0);
    if (!this.enCuisine) this.bulle.setVisible(false);

    if (action === 'sortir') {
      audioJeu.jouerBruitages('porteFerme');
      this.scene.stop();
      this.scene.wake('monde');
      return;
    }
    if (action === 'boutique') {
      this.arreterApparitions();
      this.scene.restart({ retour: this.retourBoutique });
      return;
    }
    if (action === 'servir') {
      this.preparationTerminee = true;
      this.arreterApparitions();
      this.avis.setVisible(false);
      this.scene.get('monde').recevoirSandwich();
    }
    this.scene.launch('sandwich', { etape: action === 'servir' ? 'reussi' : 'dialogue' });
    this.scene.pause();
  }

  posteProche() {
    let proche;
    let minimum = 108;
    const { x, y } = this.position;
    for (const poste of CUISINE.postes) {
      if (this.preparationTerminee && poste.action !== 'boutique') continue;
      const [ax, ay] = poste.approche;
      let distance = Math.hypot(x - ax, y - ay);
      if (poste.action === 'ingredient') {
        const [gauche, haut, largeur, hauteur] = poste.zone;
        const bordX = Phaser.Math.Clamp(x, Math.min(gauche, ax), Math.max(gauche + largeur, ax));
        const bordY = Phaser.Math.Clamp(y, haut, haut + hauteur);
        const distanceTable = Math.hypot(x - bordX, y - bordY);
        // Deux marges de 75 px laissent un espace libre entre les rangées (155 px).
        if (distanceTable < 75) distance = Math.min(distance, distanceTable);
      }
      if (distance < minimum) {
        minimum = distance;
        proche = poste;
      }
    }
    return proche;
  }

  bornerPosition(largeur = this.scale.width) {
    const passage = Phaser.Math.Clamp((this.position.y - 1220) / 160, 0, 1);
    const bord = Phaser.Math.Linear(85, 390, passage);
    const gauche = Math.max(bord, -this.decor.x / this.echelle + 60);
    const droite = Math.min(this.decor.width - bord, (largeur - this.decor.x) / this.echelle - 60);
    this.position.x = Phaser.Math.Clamp(this.position.x, gauche, droite);
  }

  bloqueCuisine(x, y) {
    if (y < 375 && x >= 348 && x <= 738) return true;
    return (x <= 347 || x >= 739) && ((y >= 360 && y <= 630) || (y >= 752 && y <= 1035));
  }

  update(temps, delta) {
    const { x, y } = this.joystick.direction;
    if (x || y) {
      const pas = VITESSE_BOULANGERIE * delta / 1000;
      const limiteHaute = this.enCuisine ? 287 : BOUTIQUE.piedComptoir;
      const py = Phaser.Math.Clamp(this.position.y + y * pas, limiteHaute, 1405);
      const px = this.position.x + x * pas;
      if (!this.enCuisine || !this.bloqueCuisine(px, this.position.y)) this.position.x = px;
      if (!this.enCuisine || !this.bloqueCuisine(this.position.x, py)) this.position.y = py;
      this.bornerPosition();
      this.placerPoney();
      this.poney.play('galoper', true);
      if (Math.abs(x) > 0.1) this.poney.setFlipX(x < 0);
    } else {
      this.poney.anims.stop();
      this.poney.setFrame(0);
    }

    const { x: piedX, y: piedY } = this.position;
    if (this.enCuisine) {
      this.hud.actualiser(this.posteProche());
      return;
    }
    let proche;
    if (piedY >= 1330 && Math.abs(piedX - BOUTIQUE.entree.x) <= 153) proche = BOUTIQUE.sortir;
    if (piedY <= 1015 && Math.abs(piedX - BOUTIQUE.entree.x) <= 195) proche = BOUTIQUE.parler;
    this.hud.actualiser(proche);
  }
}
