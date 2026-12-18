class SceneVolParis extends Phaser.Scene {
  constructor() {
    super('paris-vol');
  }

  create() {
    this.cameras.main.setBackgroundColor('#92cafa');
    this.nuages = Array.from({ length: 7 }, () => {
      const nuage = this.add.graphics().fillStyle(0xfff8ed, 0.88);
      nuage.fillEllipse(0, 0, 116, 39).fillCircle(12, -16, 25).fillCircle(-20, -10, 19);
      return nuage;
    });
    const avion = this.add.graphics();
    avion.fillStyle(0x6857a8).fillRoundedRect(-80, -8, 162, 26, 13).fillTriangle(-60, 9, -88, -27, -35, 8);
    avion.fillStyle(0xffffe9).fillEllipse(0, 2, 136, 22).fillTriangle(22, 8, -37, 42, -14, 9);
    avion.fillStyle(0xc8e5fa).fillRoundedRect(25, -17, 36, 17, 6);
    const bb = this.add.image(3, -5, 'galop', 0).setOrigin(0.5, 0.83).setScale(0.64);
    this.vol = this.add.container(0, 0, [avion, bb]);
    this.titre = this.add.text(0, 0, 'En route pour Paris', {
      fontFamily: 'Georgia', fontSize: '25px', color: '#463260', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.duree = 0;
    this.placerVol();
    this.time.delayedCall(2000, () => this.scene.start('paris'));
  }

  placerVol() {
    const { width, height } = this.scale;
    const marge = margesSures(this);
    const parcours = this.duree / 2000;
    this.vol.setPosition(width * (0.32 + 0.35 * parcours), height * 0.52 + 12 * Math.sin(7 * parcours));
    this.titre.setPosition(width / 2, Math.max(marge.haut + 30, height * 0.24));
    this.nuages.forEach((nuage, i) => {
      const boucle = width + 210;
      const position = (i * boucle / 6 + boucle * 2 - this.duree * (0.16 + i * 0.024)) % boucle;
      nuage.setPosition(position - 105, height * (0.19 + (i % 5) * 0.15)).setScale(0.6 + (i % 3) * 0.36);
    });
  }

  update(temps, delta) {
    this.duree = Math.min(2000, this.duree + delta);
    this.placerVol();
  }
}
