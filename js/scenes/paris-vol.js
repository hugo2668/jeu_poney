const CADRE_VOL_PARIS = { largeur: 280, hauteur: 148, centreX: 216, echelle: 1.35 };

class SceneVolParis extends Phaser.Scene {
  constructor() {
    super('paris-vol');
  }

  create() {
    audioJeu.quitterAmbiancesVillage();
    this.cameras.main.setBackgroundColor('#92cafa');
    this.nuages = Array.from({ length: 7 }, () => {
      const nuage = this.add.graphics().fillStyle(0xfff8ed, 0.88);
      nuage.fillEllipse(0, 0, 116, 39).fillCircle(12, -16, 25).fillCircle(-20, -10, 19);
      return nuage;
    });
    const cle = 'cessna-vol-paris';
    const { largeur, hauteur, centreX } = CADRE_VOL_PARIS;
    this.imageVol = this.textures.createCanvas(cle, largeur, hauteur);
    this.vol = this.add.image(0, 0, cle).setOrigin(centreX / largeur, 0.5);
    this.blizzard = this.textures.get('galop').getSourceImage();
    this.trainee = new TraineeCessna(true);
    this.events.once('shutdown', () => this.textures.remove(cle));
    this.titre = this.add.text(0, 0, 'En route pour Paris', {
      fontFamily: 'Georgia', fontSize: '25px', color: '#463260', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.duree = 0;
    this.placerVol(0);
    const arriver = () => {
      changerScene(this, () => this.scene.start('paris'), { charger: preparerParis }).then(() => {
        if (this.scene.isActive()) {
          creerPanneau(this, {
            titre: 'Paris',
            appuiComplet: true,
            boutons: [
              { libelle: 'Réessayer', action: arriver },
              { libelle: 'Retour à l’aérodrome', action: () => {
                this.scene.resume('monde');
                this.scene.stop();
              } }
            ]
          });
        }
      });
    };
    this.time.delayedCall(2000, arriver);
  }

  placerVol(delta) {
    const { width, height } = this.scale;
    const marge = margesSures(this);
    const parcours = this.duree / 2000;
    this.vol.setPosition(width * (0.32 + 0.35 * parcours), height * 0.52 + 12 * Math.sin(7 * parcours));
    if (width !== this.largeurVol || height !== this.hauteurVol) {
      this.trainee.effacer();
      this.largeurVol = width;
      this.hauteurVol = height;
    }
    this.dessinerVol(delta);
    this.titre.setPosition(width / 2, Math.max(marge.haut + 30, height * 0.24));
    this.nuages.forEach((nuage, i) => {
      const boucle = width + 210;
      const position = (i * boucle / 6 + boucle * 2 - this.duree * (0.16 + i * 0.024)) % boucle;
      nuage.setPosition(position - 105, height * (0.19 + (i % 5) * 0.15)).setScale(0.6 + (i % 3) * 0.36);
    });
  }

  dessinerVol(delta) {
    const c = this.imageVol.getContext();
    const { x, y } = this.vol;
    const { largeur, hauteur, centreX, echelle } = CADRE_VOL_PARIS;
    this.trainee.avancer(delta / 1000, x - 43 * echelle, y, 140);
    c.clearRect(0, 0, largeur, hauteur);
    c.save();
    c.translate(centreX - x, hauteur / 2 - y);
    this.trainee.dessiner(c);
    c.translate(x, y);
    c.rotate(Math.PI / 2);
    c.scale(echelle, echelle);
    dessinerCessna(c, this.duree * 0.045, 0, this.blizzard);
    c.restore();
    this.imageVol.refresh();
  }

  update(temps, delta) {
    this.duree = Math.min(2000, this.duree + delta);
    this.placerVol(delta);
  }
}
