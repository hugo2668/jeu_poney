class SceneDialogueParis extends Phaser.Scene {
  constructor() {
    super('paris-dialogue');
  }

  create({ mode, parent }) {
    const revenir = () => {
      if (mode === 'echec') this.scene.stop('paris');
      this.scene.resume('monde');
      this.scene.stop();
    };
    const boutons = [];
    let titre = 'Aérodrome';
    let message;
    if (mode === 'aerodrome') {
      boutons.push({ libelle: 'Faire un tour en Cessna', action: () => this.scene.start('cessna') }, {
        libelle: 'Aller à Paris', action: () => this.scene.start('paris-vol')
      });
    } else {
      titre = parent;
      message = QUETE_PARIS.interpellation;
      boutons.push({ libelle: 'Réessayer', action: () => {
        this.scene.stop('paris');
        this.scene.start('paris');
      } });
    }
    boutons.push({ libelle: mode === 'echec' ? 'Retour à l’aérodrome' : 'Retour', action: revenir });
    creerPanneau(this, { titre, message, boutons, appuiComplet: true });
  }
}
