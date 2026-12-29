class SceneDialogueParis extends Phaser.Scene {
  constructor() {
    super('paris-dialogue');
  }

  create({ mode, parent }) {
    const monde = this.scene.get('monde');
    const partir = () => {
      ressourcesJeu.precharger(preparerParis());
      return changerScene(this, () => {
        if (!monde.introductionParisVue) {
          monde.introductionParisVue = true;
          monde.sauver(true);
        }
        this.scene.start('paris-vol');
      }, { charger: preparerVolParis });
    };
    if (mode === 'introduction') {
      creerPanneau(this, {
        titre: 'Paris',
        message: QUETE_PARIS.introduction,
        boutons: [{ libelle: "C'est parti !", action: partir, resterOuvert: true }],
        appuiComplet: true
      });
      return;
    }

    const revenir = () => {
      if (mode === 'echec') this.scene.stop('paris');
      this.scene.resume('monde');
      this.scene.stop();
    };
    const boutons = [];
    let titre = 'Aérodrome';
    let message;
    if (mode === 'aerodrome') {
      boutons.push({ libelle: 'Faire un tour en Cessna', action: () => lancerMiniJeu(this, 'cessna') }, {
        libelle: 'Aller à Paris', resterOuvert: true,
        action: () => {
          if (monde.introductionParisVue) partir();
          else this.scene.restart({ mode: 'introduction' });
        }
      });
    } else {
      titre = parent.nom;
      message = QUETE_PARIS.interpellations[parent.cle];
      boutons.push({ libelle: 'Réessayer', action: () => {
        return changerScene(this, () => {
          this.scene.stop('paris');
          this.scene.start('paris');
        }, { charger: preparerParis });
      } });
    }
    boutons.push({ libelle: mode === 'echec' ? 'Retour à l’aérodrome' : 'Retour', action: revenir });
    creerPanneau(this, { titre, message, boutons, appuiComplet: true });
  }
}
