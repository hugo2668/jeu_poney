// Écran titre : l'image d'accueil, « Jouer » et « Continuer »

// Centres des cadres violets dans le repère de l’illustration d’accueil.
const CADRE_JOUER = { x: 470, y: 662, largeur: 440, hauteur: 120 };
const CADRE_CONTINUER = { x: 470, y: 790, largeur: 360, hauteur: 90 };

class SceneTitre extends Phaser.Scene {
  constructor() {
    super('titre');
  }

  preload() {
    this.load.image('titre', 'assets/titre-jeu-poney.jpg');
  }

  create() {
    const L = this.scale.width;
    const H = this.scale.height;

    // L'image remplit tout l'écran (les bords peuvent être un peu coupés)
    this.textures.get('titre').setFilter(Phaser.Textures.FilterMode.LINEAR); // image lisse
    const fond = this.add.image(L / 2, H / 2, 'titre');
    const taille = Math.max(L / fond.width, H / fond.height);
    fond.setScale(taille);
    this.add.text(L / 2, H / 2 + (342 - fond.height / 2) * taille, document.title, {
      fontFamily: 'Georgia', fontStyle: 'bold',
      fontSize: Math.round(Math.min(116 * taille, L * 0.145)) + 'px',
      color: '#ffe5a4', stroke: '#38164c', strokeThickness: Math.max(3, 10 * taille)
    }).setOrigin(0.5);

    const sauvegarde = lireSauvegarde();
    let confirme = false; // « Jouer » touché une première fois
    let parti = false;    // évite de lancer deux fois le village

    const demarrer = (continuer) => {
      if (parti) return;
      parti = true;
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete',
        () => this.scene.start('monde', { continuer, introduction: !continuer }));
    };

    // Écrit un texte dans un cadre et renvoie le texte et sa zone tactile
    const bouton = (cadre, mot, corps) => {
      const x = L / 2 + (cadre.x - fond.width / 2) * taille;
      const y = H / 2 + (cadre.y - fond.height / 2) * taille;
      const texte = this.add.text(x, y, mot, {
        fontFamily: 'Georgia', fontSize: Math.round(corps * taille) + 'px', fontStyle: 'bold',
        color: '#ffe3a3', stroke: '#3b0a5e', strokeThickness: 8 * taille
      }).setOrigin(0.5);
      const zone = this.add.zone(x, y, cadre.largeur * taille, cadre.hauteur * taille)
        .setInteractive();
      return { texte, zone };
    };

    // Jouer : nouvelle partie
    const jouer = bouton(CADRE_JOUER, 'Jouer', 70);
    jouer.zone.on('pointerup', () => {
      if (sauvegarde && !confirme) {
        confirme = true;
        jouer.texte.setText('Recommencer ?').setFontSize(Math.round(48 * taille));
        return;
      }
      demarrer(false);
    });

    // Continuer : grisé tant qu'il n'y a pas de sauvegarde
    const continuer = bouton(CADRE_CONTINUER, 'Continuer', 52);
    if (sauvegarde) {
      continuer.zone.on('pointerup', () => demarrer(true));
    } else {
      continuer.texte.setAlpha(0.4);
    }

    // Le bouton conseillé « respire »
    this.tweens.add({
      targets: sauvegarde ? continuer.texte : jouer.texte,
      scale: 1.08, duration: 700, yoyo: true, repeat: -1
    });

    // Si la taille de l'écran change, on redessine l'écran titre
    const redessiner = () => this.scene.restart();
    this.scale.on('resize', redessiner);
    this.events.once('shutdown', () => this.scale.off('resize', redessiner));
  }
}
