class SceneDialoguePerpigrand extends Phaser.Scene {
  constructor() {
    super('perpigrand-dialogue');
  }

  create({ mode, reaction }) {
    const monde = this.scene.get('monde');
    if (mode === 'manuel') {
      const manquants = ELEMENTS_TOUR.filter(({ cle }) => !monde[cle]);
      const revenir = () => this.fermer('monde');
      if (manquants.length) {
        audioJeu.jouerBruitages('erreur');
        creerPanneau(this, {
          titre: 'Le gardien',
          message: `${QUETE_TOUR.accueil}\n\nIl te manque :\n${manquants.map(({ manque }) => manque).join('\n')}`,
          boutons: [{ libelle: 'Retour au village', action: revenir }],
          appuiComplet: true
        });
        return;
      }
      creerPanneau(this, {
        titre: 'Le gardien',
        message: QUETE_TOUR.accueil,
        boutons: [
          { libelle: 'Offrir les gants', action: () => {
            if (monde.avancerTour(ETAPES_TOUR.autorisation)) {
              this.scene.restart({ mode: 'manuel-autorise' });
            }
          } },
          { libelle: 'Retour au village', action: revenir }
        ],
        appuiComplet: true
      });
      return;
    }

    if (mode === 'manuel-autorise') {
      creerPanneau(this, {
        titre: 'Le gardien',
        message: QUETE_TOUR.autorisation,
        boutons: [{ libelle: LIBELLE_PIECE_SUIVANTE, action: () => {
          audioJeu.jouerBruitages('porteOuvre');
          return changerScene(this, () => this.scene.start('chateau', {}), { charger: () => preparerChateau() });
        } }],
        appuiComplet: true
      });
      return;
    }

    if (mode === 'enigme') {
      creerFormulaireEnigme(this, () => this.fermer('chateau'), () => {
        monde.avancerTour(ETAPES_TOUR.enigmeResolue);
        this.scene.restart({ mode: 'enigme-resolue' });
      });
      return;
    }

    if (mode === 'videur') {
      audioJeu.jouerBruitages('erreur');
      const { nom, refus, choix } = QUETE_TOUR.videur;
      const boutons = choix.map(({ libelle, reaction }) => ({
        libelle,
        action: () => {
          if (monde.distraireVideur()) {
            this.scene.get('chateau').libererCordon();
            this.scene.restart({ mode: 'videur-distrait', reaction });
          }
        }
      }));
      boutons.push({ libelle: 'Retour', action: () => this.fermer('chateau') });
      creerPanneau(this, { titre: nom, message: refus, boutons, appuiComplet: true });
      return;
    }

    const dialogues = {
      'enigme-resolue': ['Père Fouras', QUETE_TOUR.enigmeResolue],
      'videur-distrait': [QUETE_TOUR.videur.nom, `${reaction}\n\n${QUETE_TOUR.videur.passageLibre}`]
    };
    const [titre, message] = dialogues[mode];
    const boutons = [{ libelle: 'Continuer', action: () => this.fermer('chateau') }];
    creerPanneau(this, { titre, message, boutons, appuiComplet: true });
  }

  fermer(scene) {
    this.scene.resume(scene);
    this.scene.stop();
  }
}
