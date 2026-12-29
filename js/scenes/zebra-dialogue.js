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

    if (auVillage) {
      message = mode === 'entree' ? QUETE_ZEBRA.introduction : QUETE_ZEBRA.dejaRecuperes;
      boutons.unshift({ libelle: mode === 'entree' ? 'Entrer' : 'Rejouer', action: () => {
        audioJeu.jouerBruitages('porteOuvre');
        return changerScene(this, () => this.scene.start('zebra'), { charger: preparerZebra });
      } });
    } else if (mode === 'echec' || mode === 'portiques') {
      if (mode === 'portiques') audioJeu.jouerBruitages('erreur');
      message = mode === 'portiques' ? QUETE_ZEBRA.portiques : QUETE_ZEBRA.interpellation;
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
