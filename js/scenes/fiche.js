// Fiche du héros, affichée par-dessus le village
class SceneFiche extends Phaser.Scene {
  constructor() {
    super('fiche');
  }

  create() {
    const L = this.scale.width;
    const H = this.scale.height;
    const largeur = Math.min(L - 30, 360);
    const hauteur = Math.min(H - 30, 500);
    const haut = (H - hauteur) / 2;

    // Fond assombri et panneau
    this.add.rectangle(0, 0, L, H, 0x1b1b3a, 0.7).setOrigin(0);
    this.add.rectangle(L / 2, H / 2, largeur, hauteur, 0xf8efff)
      .setStrokeStyle(5, 0x8e5bd1);

    // Le poney grossit (effet de zoom)
    this.textures.get('heros').setFilter(Phaser.Textures.FilterMode.LINEAR); // image lisse
    const heros = this.add.image(L / 2, haut + 90, 'heros');
    const taille = 150 / heros.height; // 150 pixels de haut à l'écran
    heros.setScale(taille * 0.4);
    this.tweens.add({ targets: heros, scale: taille, duration: 350, ease: 'Back.easeOut' });

    this.add.text(L / 2, haut + 185, FICHE_HEROS.nom, {
      fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#6b3f9a'
    }).setOrigin(0.5);

    this.add.text(L / 2 - largeur / 2 + 20, haut + 215, FICHE_HEROS.lignes, {
      fontFamily: 'Arial', fontSize: '15px', color: '#2b3a6b', lineSpacing: 6,
      wordWrap: { width: largeur - 40 }
    });

    // Bouton Fermer
    const bouton = this.add.rectangle(L / 2, haut + hauteur - 38, 150, 46, 0x8e5bd1)
      .setInteractive();
    this.add.text(bouton.x, bouton.y, 'Fermer', {
      fontFamily: 'Arial', fontSize: '18px', color: '#ffffff'
    }).setOrigin(0.5);
    bouton.on('pointerdown', () => {
      this.scene.resume('monde');
      this.scene.stop();
    });

    // Si la taille de l'écran change, on redessine la fiche
    const redessiner = () => this.scene.restart();
    this.scale.on('resize', redessiner);
    this.events.once('shutdown', () => this.scale.off('resize', redessiner));
  }
}