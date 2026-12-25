class SceneStatue extends Phaser.Scene {
  constructor() {
    super('statue');
  }

  create({ recompense = false }) {
    if (recompense) audioJeu.jouerBruitages('scintillement', 'mission');
    const monde = this.scene.get('monde');
    const { statue } = monde;
    const revenir = () => {
      this.scene.resume('monde');
      this.scene.stop();
    };
    const fermer = { libelle: 'Fermer', action: revenir };
    const indices = QUETE_STATUE.objets.filter(({ cle }) => !monde[cle]).map(({ indice }) => indice);
    const empreintes = QUETE_STATUE.objets.map(({ cle, motif, etiquette }) => {
      const acquis = monde[cle];
      const icone = this.add.image(0, 0, textureMotifDore(this, motif, acquis)).setDepth(1);
      const nom = this.add.text(0, 0, etiquette, {
        fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
        align: 'center', color: acquis ? '#825211' : '#654d62'
      }).setOrigin(0.5, 0).setDepth(1);
      if (acquis) this.tweens.add({
        targets: icone, alpha: { from: 1, to: 0.65 }, duration: 640, yoyo: true, repeat: -1
      });
      return { icone, nom };
    });
    creerPanneau(this, {
      titre: 'Prince Fortuné',
      message: recompense ? QUETE_STATUE.recompense : indices.join('\n'),
      contenu: (x, y, largeur, hauteur) => {
        empreintes.forEach(({ icone, nom }, i) => {
          const centre = x + largeur * (i + 0.5) / QUETE_STATUE.objets.length;
          icone.setPosition(centre, y + hauteur * 0.27).setScale(hauteur > 70 ? 5 : 4);
          nom.setPosition(centre, y + hauteur * 0.55);
        });
      },
      boutons: recompense ? [fermer] : [
        { libelle: 'Se recueillir', action: () => { statue.seRecueillir(); revenir(); } },
        { libelle: 'Poser des fleurs', action: () => { statue.poserFleurs(); revenir(); } },
        fermer
      ],
      appuiComplet: true
    });
  }
}
