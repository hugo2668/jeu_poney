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
    this.bouton.on('pointerdown', () => this.agir());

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
      const { replique, fermer } = this.aparte;
      if (this.aparte.annonce) {
        this.aparte.annonce = false;
        this.message.setText(replique);
        this.libelle.setText('Fermer');
        this.placerMessage(this.scene.scale);
        return;
      }
      this.aparte = null;
      this.message.setFontSize(16).setLineSpacing(0);
      this.cadre.setFillStyle(0xf8efff).setStrokeStyle(4, 0x8e5bd1);
      this.montrerMessage(false);
      this.placerMessage(this.scene.scale);
      this.afficherAction();
      fermer();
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
    this.cadre.setVisible(oui);
    this.message.setVisible(oui);
  }

  placerMessage({ width, height }) {
    const sure = margesSures(this.scene);
    const largeurUtile = width - sure.gauche - sure.droite;
    const largeur = this.aparte ? Math.min(largeurUtile - 24, 420) : Math.min(largeurUtile - 24, 360);
    this.message.setWordWrapWidth(largeur - (this.aparte ? 32 : 24));
    const hauteur = this.aparte ? Math.max(76, this.message.height + 28) : 90;
    let y = height - 250;
    if (this.aparte) {
      const demi = hauteur / 2;
      const debut = sure.haut + 12 + demi;
      const fin = Math.max(debut, this.libelle.y - 36 - demi);
      const centre = sure.haut + (height - sure.haut - sure.bas) * 0.38;
      const { haut, bas } = this.aparte.emprise();
      const places = [];
      if (haut - 10 - demi >= debut) places.push(Phaser.Math.Clamp(centre, debut, Math.min(fin, haut - 10 - demi)));
      if (bas + 10 + demi <= fin) places.push(Phaser.Math.Clamp(centre, Math.max(debut, bas + 10 + demi), fin));
      y = places.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre))[0] ?? Phaser.Math.Clamp(centre, debut, fin);
    }
    this.cadre.setPosition(sure.gauche + largeurUtile / 2, y).setSize(largeur, hauteur);
    this.message.setPosition(this.cadre.x, y);
  }

  ouvrirAparte(nom, replique, emprise, fermer) {
    this.aparte = { annonce: true, replique, emprise, fermer };
    this.message.setFontSize(20).setLineSpacing(4).setText(`${nom} vient d’apparaître !`);
    this.cadre.setFillStyle(0xfff6e2).setStrokeStyle(5, 0x5a2d82);
    this.placerMessage(this.scene.scale);
    this.griser(false);
    this.libelle.setText('Suivant').setVisible(true);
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
