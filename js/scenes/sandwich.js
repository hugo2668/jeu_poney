class SceneSandwich extends Phaser.Scene {
  constructor() {
    super('sandwich');
  }

  create({ etape = 'dialogue' } = {}) {
    const quete = QUETE_BOULANGERIE;
    const monde = this.scene.get('monde');
    const fermer = () => {
      this.scene.resume('boulangerie');
      this.scene.stop();
    };

    if (etape === 'reussi' || monde.sandwichPret) {
      creerPanneau(this, {
        titre: etape === 'reussi' ? quete.objectif : 'Madame Lemoineau',
        message: etape === 'reussi' ? quete.validation : quete.dejaPret,
        boutons: [{ libelle: 'Retour', action: fermer }]
      });
      return;
    }

    creerPanneau(this, {
      titre: 'Madame Lemoineau',
      message: quete.introduction,
      boutons: [
        { libelle: 'Préparer le sandwich', action: () => {
          const boutique = this.scene.get('boulangerie');
          boutique.scene.restart({ cuisine: true, retour: { ...boutique.position } });
          this.scene.stop();
        } },
        { libelle: 'Plus tard', action: fermer }
      ]
    });
  }
}
