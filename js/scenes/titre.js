// Écran titre : l'image d'accueil, « Jouer » et « Continuer »

class SceneTitre extends Phaser.Scene {
  constructor() {
    super('titre');
  }

  preload() {
    audioJeu.chargerBruitages(this);
    this.load.image('titre', 'assets/accueil-carlaland.png');
  }

  create() {
    audioJeu.choisirMusique(null);
    const L = this.scale.width;
    const H = this.scale.height;

    // L'illustration tient en entier dans l'écran, avec ses proportions d'origine.
    this.cameras.main.setBackgroundColor('#2b1b4a');
    this.textures.get('titre').setFilter(Phaser.Textures.FilterMode.LINEAR);
    const fond = this.add.image(L / 2, H / 2, 'titre');
    const taille = Math.min(L / fond.width, H / fond.height);
    fond.setScale(taille);
    const largeur = Math.floor(Math.min(198, fond.displayWidth * 0.58));
    const hauteur = Math.floor(Math.min(48, fond.displayHeight * 0.079));
    const corps = Math.floor(Math.min(19, hauteur * 0.44, largeur / 8.8));

    const sauvegarde = lireSauvegarde();
    let confirme = false; // « Jouer » touché une première fois
    let parti = false;    // évite de lancer deux fois le village

    const demarrer = (continuer) => {
      if (parti) return;
      parti = true;
      audioJeu.demarrer(this.sound);
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete',
        () => this.scene.start('monde', { continuer, introduction: !continuer }));
    };

    const bouton = (fractionHauteur, mot, action) => {
      const x = fond.x;
      const y = fond.y + (fractionHauteur - 0.5) * fond.displayHeight;
      const gauche = Math.round(x - largeur / 2);
      const haut = Math.round(y - hauteur / 2);
      const cadre = this.add.graphics().setAlpha(action ? 1 : 0.4);
      cadre.fillStyle(0x2b1745)
        .fillRect(gauche + 3, haut, largeur - 6, hauteur)
        .fillRect(gauche, haut + 3, largeur, hauteur - 6);
      cadre.fillStyle(0x604182).fillRect(gauche + 3, haut + 3, largeur - 6, hauteur - 7);
      cadre.fillStyle(0x9571b7).fillRect(gauche + 5, haut + 4, largeur - 10, 2);
      const texte = this.add.text(x, y, mot, {
        fontFamily: 'Arial', fontSize: `${corps}px`, fontStyle: 'bold', color: '#fff3e4'
      }).setOrigin(0.5);
      if (!action) {
        texte.setAlpha(0.4);
        return;
      }
      const zone = this.add.zone(x, y, largeur, hauteur).setInteractive();
      let doigt;
      const relacher = () => {
        doigt = undefined;
        texte.setScale(1);
      };
      zone.on('pointerdown', (p) => {
        doigt = p.id;
        texte.setScale(0.96);
      });
      zone.on('pointerout', (p) => { if (p.id === doigt) relacher(); });
      zone.on('pointerup', (p) => {
        if (p.id !== doigt) return;
        relacher();
        audioJeu.jouerClic();
        action(texte);
      });
      this.game.canvas.addEventListener('touchcancel', relacher, true);
      this.events.once('shutdown', () => this.game.canvas.removeEventListener('touchcancel', relacher, true));
    };

    // Jouer : nouvelle partie
    bouton(0.265, 'Jouer', (texte) => {
      if (sauvegarde && !confirme) {
        confirme = true;
        texte.setText('Recommencer ?');
        return;
      }
      demarrer(false);
    });

    // Continuer : grisé tant qu'il n'y a pas de sauvegarde
    bouton(0.35, 'Continuer', sauvegarde ? () => demarrer(true) : null);

    // Si la taille de l'écran change, on redessine l'écran titre
    const redessiner = () => this.scene.restart();
    this.scale.on('resize', redessiner);
    this.events.once('shutdown', () => this.scale.off('resize', redessiner));
  }
}
