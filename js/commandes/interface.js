function creerBoutonPauseJeu(scene, action) {
  const rond = scene.add.circle(0, 0, 26, 0xc9a0ff, 0.95)
    .setStrokeStyle(3, 0xffffff).setScrollFactor(0).setDepth(100).setInteractive();
  const signe = scene.add.text(0, 0, 'Ⅱ', {
    fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#ffffff'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(101);

  const placer = ({ width }) => {
    const marge = margesSures(scene);
    rond.setPosition(width - marge.droite - 42, Math.max(48, marge.haut + 30));
    signe.setPosition(rond.x, rond.y);
  };
  placer(scene.scale);
  scene.scale.on('resize', placer);
  scene.events.once('shutdown', () => scene.scale.off('resize', placer));
  rond.on('pointerdown', action);
}

// Interface en jeu : bouton d'action et message
class InterfaceJeu {
  constructor(scene, afficherLibelle = true) {
    this.scene = scene;
    this.afficherLibelle = afficherLibelle;
    this.proche = null; // interaction à portée du poney

    const fixer = (objet, profondeur) => objet.setScrollFactor(0).setDepth(profondeur);

    // Bouton d'action, en bas à droite
    this.bouton = fixer(scene.add.circle(0, 0, 34, 0xffc94d)
      .setStrokeStyle(3, 0xffffff).setInteractive(), 100);
    this.signe = fixer(scene.add.text(0, 0, '!', {
      fontFamily: 'Georgia', fontSize: '34px', fontStyle: 'bold', color: '#5a2d82'
    }).setOrigin(0.5), 101);
    let doigt;
    this.bouton.on('pointerdown', (p) => {
      if (this.proche?.appuiComplet) doigt = p.id;
      else this.agir();
    });
    this.bouton.on('pointerout', (p) => {
      if (p.id === doigt) doigt = undefined;
    });
    this.bouton.on('pointerup', (p) => {
      if (p.id !== doigt) return;
      doigt = undefined;
      if (this.proche?.appuiComplet) this.agir();
    });

    // Espace ou Entrée : même effet que le bouton
    const actionner = (evenement) => {
      if (evenement.code !== 'Space' && evenement.code !== 'Enter') return;
      if (!clavierDisponible(scene, evenement)) return;
      evenement.preventDefault();
      this.agir();
    };
    window.addEventListener('keydown', actionner);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', actionner));

    this.libelle = fixer(scene.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '16px', color: '#2b3a6b',
      backgroundColor: '#f8efff', padding: { x: 10, y: 6 }
    }).setOrigin(1, 1).setVisible(false), 101);

    // Message affiché après une action (caché au départ)
    this.cadre = fixer(scene.add.rectangle(0, 0, 10, 10, 0xf8efff)
      .setStrokeStyle(4, 0x8e5bd1), 102).setVisible(false);
    this.message = fixer(scene.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '16px', color: '#2b3a6b', align: 'center'
    }).setOrigin(0.5), 103).setVisible(false);

    // Permet de toucher le bouton pendant qu'on tient le joystick
    if (scene.input.manager.pointers.length < 3) scene.input.addPointer(1);

    const placer = (taille) => {
      const marge = margesSures(scene);
      this.bouton.setPosition(taille.width - marge.droite - 48, taille.height - Math.max(110, marge.bas + 72));
      this.signe.setPosition(this.bouton.x, this.bouton.y);
      this.libelle.setPosition(taille.width - marge.droite - 14, this.bouton.y - 42);
      this.placerMessage(taille);
    };
    placer(scene.scale);
    scene.scale.on('resize', placer);
    scene.events.once('shutdown', () => scene.scale.off('resize', placer));

    this.griser(true);
  }

  griser(oui) {
    this.bouton.setAlpha(oui ? 0.35 : 1);
    this.signe.setAlpha(oui ? 0.35 : 1);
  }

  // Lance l'action de la porte ou affiche son message.
  agir() {
    if (this.aparte) {
      const { replique, fermer, ouvrirDialogue, boutons } = this.aparte;
      if (this.aparte.annonce && !ouvrirDialogue) {
        this.aparte.annonce = false;
        this.message.setText(replique);
        this.libelle.setText('Fermer');
        this.placerMessage(this.scene.scale);
        return;
      }
      this.aparte = null;
      boutons.forEach((bouton) => bouton.destroy());
      this.message.setFontSize(16).setLineSpacing(0);
      this.cadre.setFillStyle(0xf8efff).setStrokeStyle(4, 0x8e5bd1);
      this.montrerMessage(false);
      this.placerMessage(this.scene.scale);
      this.afficherAction();
      fermer();
      ouvrirDialogue?.();
      return;
    }
    if (!this.proche) return;
    if (this.proche.action) {
      this.scene.agir(this.proche.action);
      return;
    }
    this.message.setText(this.proche.message);
    this.montrerMessage(!this.message.visible);
  }

  montrerMessage(oui) {
    if (oui && !this.message.visible) audioJeu.jouerBruitages('bulle');
    this.cadre.setVisible(oui);
    this.message.setVisible(oui);
  }

  placerMessage({ width, height }) {
    if (this.voixAncree) {
      this.placerRepliqueAncree();
      return;
    }
    const sure = margesSures(this.scene);
    const largeurUtile = width - sure.gauche - sure.droite;
    const largeur = this.aparte ? Math.min(largeurUtile - 24, 420) : Math.min(largeurUtile - 24, 360);
    this.message.setWordWrapWidth(largeur - (this.aparte ? 32 : 24));
    const boutons = this.aparte?.boutons ?? [];
    const auDessus = this.aparte?.auDessus;
    const espaceChoix = auDessus ? 0 : boutons.length * 42;
    const hauteur = this.aparte ? Math.max(76, this.message.height + 28) + espaceChoix : 90;
    let y = height - 250;
    if (this.aparte) {
      const demi = hauteur / 2;
      const debut = sure.haut + 12 + demi;
      const fin = Math.max(debut, this.libelle.y - 36 - demi);
      const { haut, bas, voix } = this.aparte.emprise();
      if (auDessus) {
        const x = sure.gauche + largeurUtile / 2;
        y = Math.max(debut, haut - 8 - demi);
        this.cadre.setPosition(x, y).setSize(largeur, hauteur);
        this.message.setPosition(x, y);
        boutons.forEach((bouton, i) => bouton.setPosition(x, bas + 25 + i * 42));
        return;
      }
      const centre = voix ?? (sure.haut + (height - sure.haut - sure.bas) * 0.38);
      const places = [];
      if (haut - 10 - demi >= debut) places.push(Phaser.Math.Clamp(centre, debut, Math.min(fin, haut - 10 - demi)));
      if (bas + 10 + demi <= fin) places.push(Phaser.Math.Clamp(centre, Math.max(debut, bas + 10 + demi), fin));
      y = places.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre))[0] ?? Phaser.Math.Clamp(centre, debut, fin);
    }
    this.cadre.setPosition(sure.gauche + largeurUtile / 2, y).setSize(largeur, hauteur);
    this.message.setPosition(this.cadre.x, y - espaceChoix / 2);
    boutons.forEach((bouton, i) => bouton.setPosition(this.cadre.x, y + hauteur / 2 - espaceChoix + 42 * i + 11));
  }

  afficherRepliqueAncree(texte, voix) {
    this.voixAncree = voix;
    this.message.setFontSize(20).setLineSpacing(4).setText(texte);
    this.cadre.setFillStyle(0xfff6e2).setStrokeStyle(5, 0x5a2d82);
    this.montrerMessage(true);
    this.placerRepliqueAncree();
  }

  placerRepliqueAncree() {
    if (!this.voixAncree) return;
    const { width } = this.scene.scale;
    const marge = margesSures(this.scene);
    const camera = this.scene.cameras.main;
    const largeur = Math.min(290, width - marge.gauche - marge.droite - 24);
    if (this.message.style.wordWrapWidth !== largeur - 28) this.message.setWordWrapWidth(largeur - 28);
    const hauteur = this.message.height + 24;
    const x = Phaser.Math.Clamp((this.voixAncree.x - camera.worldView.x) * camera.zoom,
      marge.gauche + largeur / 2 + 8, width - marge.droite - largeur / 2 - 8);
    const y = Math.max(marge.haut + hauteur / 2 + 8,
      (this.voixAncree.getTopCenter().y - camera.worldView.y) * camera.zoom - hauteur / 2 - 8);
    const point = camera.getWorldPoint(x, y);
    this.cadre.setScrollFactor(1).setScale(1 / camera.zoom).setPosition(point.x, point.y).setSize(largeur, hauteur);
    this.message.setScrollFactor(1).setScale(1 / camera.zoom).setPosition(point.x, point.y);
  }

  masquerRepliqueAncree() {
    if (!this.voixAncree) return;
    this.voixAncree = null;
    this.cadre.setScrollFactor(0).setScale(1);
    this.message.setScrollFactor(0).setScale(1);
    this.message.setFontSize(16).setLineSpacing(0);
    this.cadre.setFillStyle(0xf8efff).setStrokeStyle(4, 0x8e5bd1);
    this.montrerMessage(false);
    this.placerMessage(this.scene.scale);
  }

  ouvrirAparte(nom, replique, emprise, fermer, ouvrirDialogue, choix = [], auDessus = false) {
    const annonce = Boolean(nom);
    const boutons = choix.map(({ libelle, action }) => this.scene.add.text(0, 0, libelle, {
      fontFamily: 'Arial', fontSize: '16px', color: '#442956', backgroundColor: '#f0dff3',
      padding: { x: 12, y: 11 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(104).setInteractive({ useHandCursor: true })
      .on('pointerup', () => {
        audioJeu.jouerClic();
        this.agir();
        action?.();
      }));
    this.aparte = { annonce, replique, emprise, fermer, ouvrirDialogue, boutons, auDessus };
    this.message.setFontSize(20).setLineSpacing(4).setText(annonce ? `${nom} vient d’apparaître !` : replique);
    this.cadre.setFillStyle(0xfff6e2).setStrokeStyle(5, 0x5a2d82);
    this.placerMessage(this.scene.scale);
    this.griser(false);
    this.libelle.setText(annonce ? 'Suivant' : 'Fermer').setVisible(true);
    this.montrerMessage(true);
  }

  // La scène indique quelle interaction est à portée.
  actualiser(proche = null) {
    if (proche === this.proche) return;
    this.proche = proche;
    this.afficherAction();
    this.montrerMessage(false); // on s'éloigne : le message se ferme
  }

  afficherAction() {
    this.griser(!this.proche);
    const libelle = this.proche?.consigne || this.proche?.libelle;
    this.libelle.setText(libelle || '').setVisible(this.afficherLibelle && Boolean(libelle));
  }
}
