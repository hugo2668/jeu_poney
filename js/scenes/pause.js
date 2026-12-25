// Menu pause du village et de la tour
class ScenePause extends Phaser.Scene {
  constructor() {
    super('pause');
  }

  create({ origine = 'monde' }) {
    creerPanneau(this, {
      titre: 'Pause',
      appuiComplet: true,
      boutons: [
        { libelle: 'Reprendre', action: () => {
          this.scene.resume(origine);
          this.scene.stop();
        } },
        { libelle: 'Objectif', action: () => {
          this.scene.start('objectif', { depuisPause: true, origine });
        } },
        { libelle: 'Audio', resterOuvert: true, action: () => ouvrirReglagesAudio(this) },
        { libelle: 'Retour à l’écran d’accueil', action: () => {
          this.scene.get('monde').sauver();
          if (origine !== 'monde') this.scene.stop(origine);
          this.scene.stop('monde');
          this.scene.start('titre');
        } }
      ]
    });
  }
}
