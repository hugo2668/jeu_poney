class SceneSandwich extends Phaser.Scene {
  constructor() {
    super('sandwich');
  }

  create({ etape = 'dialogue' } = {}) {
    const quete = QUETE_BOULANGERIE;
    const monde = this.scene.get('monde');
    const boutique = this.scene.get('boulangerie');
    const fermer = () => {
      this.scene.resume('boulangerie');
      this.scene.stop();
    };

    if (etape === 'reussi') {
      creerPanneau(this, {
        titre: quete.objectif,
        message: quete.validation,
        boutons: [{ libelle: 'Retour', action: fermer }]
      });
      return;
    }

    if (monde.sandwichPret) {
      boutique.afficherDialogue(quete.dejaPret);
      creerPanneau(this, {
        boutonsEnBas: true,
        appuiComplet: true,
        boutons: [{ libelle: 'Retour', action: fermer }]
      });
      return;
    }

    if (etape !== 'replique' && !monde.accueilLemoineauVu) {
      const repondre = () => {
        monde.accueilLemoineauVu = true;
        monde.sauver(true);
        this.scene.restart({ etape: 'replique' });
      };
      creerPanneau(this, {
        titre: 'Madame Lemoineau',
        boutons: quete.choixAccueil.map((libelle, index) => ({
          libelle,
          action: () => {
            if (index === 1) audioJeu.jouerBruitages('hennissement');
            repondre();
          }
        })),
        appuiComplet: true
      });
      return;
    }

    const annoncerCommande = () => {
      boutique.afficherDialogue(quete.introduction);
      creerPanneau(this, {
        boutonsEnBas: true,
        appuiComplet: true,
        boutons: [
          { libelle: 'Préparer le sandwich', action: () => {
            return changerScene(this, () => {
              boutique.scene.restart({ cuisine: true, retour: { ...boutique.position } });
              this.scene.stop();
            }, { charger: () => preparerBoulangerie(true) });
          } },
          { libelle: 'Plus tard', action: fermer }
        ]
      });
    };
    if (etape === 'replique') {
      this.time.delayedCall(400, () => {
        boutique.afficherDialogue(quete.reponseAccueil);
        this.time.delayedCall(2000, annoncerCommande);
      });
    } else {
      annoncerCommande();
    }
  }
}
