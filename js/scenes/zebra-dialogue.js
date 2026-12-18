class SceneDialogueZebra extends Phaser.Scene {
  constructor() {
    super('zebra-dialogue');
  }

  create({ mode }) {
    const auVillage = mode === 'entree' || mode === 'possede';
    const revenir = () => {
      if (!auVillage) this.scene.stop('zebra');
      this.scene.resume('monde');
      this.scene.stop();
    };
    const boutons = [{ libelle: auVillage ? 'Revenir au village' : 'Retour au village', action: revenir }];
    let titre = 'Zebra';
    let message;

    if (mode === 'entree') {
      message = QUETE_ZEBRA.introduction;
      boutons.unshift({ libelle: 'Entrer', action: () => {
        this.scene.start('zebra');
      } });
    } else if (mode === 'possede') {
      message = QUETE_ZEBRA.dejaRecuperee;
    } else if (mode === 'echec') {
      message = QUETE_ZEBRA.interpellation;
      boutons.unshift({ libelle: 'Réessayer', action: () => {
        this.scene.stop('zebra');
        this.scene.start('zebra');
      } });
    } else {
      titre = 'Pause';
      boutons.unshift({ libelle: 'Reprendre', action: () => {
        this.scene.resume('zebra');
        this.scene.stop();
      } });
    }

    creerPanneau(this, { titre, message, boutons, appuiComplet: true });
  }
}
