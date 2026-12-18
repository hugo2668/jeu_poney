// Menu pause, affiché par-dessus le village
class ScenePause extends Phaser.Scene {
  constructor() {
    super('pause');
  }

  create() {
    creerPanneau(this, {
      titre: 'Pause',
      boutons: [
        { libelle: 'Reprendre', action: () => {
          this.scene.resume('monde');
          this.scene.stop();
        } },
        { libelle: 'Objectif', action: () => {
          this.scene.start('objectif', { depuisPause: true });
        } },
        { libelle: 'Retour à l’écran d’accueil', action: () => {
          this.scene.get('monde').sauver();
          this.scene.stop('monde');
          this.scene.start('titre');
        } }
      ]
    });
  }
}
