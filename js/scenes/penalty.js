class ScenePenalty extends Phaser.Scene {
  constructor() {
    super('penalty');
  }

  create({ nom, message, jouer }) {
    const monde = this.scene.get('monde');
    const revenir = () => {
      monde.joystick.lacher();
      changerScene(this, () => {
        this.scene.stop();
        this.scene.resume('monde');
      });
    };

    if (!jouer) {
      creerPanneau(this, {
        titre: nom,
        message,
        boutons: [
          { libelle: 'Jouer', action: () => lancerMiniJeu(this, 'penalty', { jouer: true }) },
          { libelle: 'Plus tard', action: revenir }
        ],
        appuiComplet: true
      });
      return;
    }

    audioJeu.quitterAmbiancesVillage();
    audioJeu.choisirMusique('penalty');
    const page = document.createElement('iframe');
    page.className = 'mini-jeu-penalty';
    page.title = 'Pénaltys';
    page.src = 'mini-jeux/penalty/index.html' + REVISION_JEU;
    page.jouerClic = () => audioJeu.jouerClic();
    page.jouerTir = () => audioJeu.jouerBruitages('tirPenalty');
    page.jouerSifflet = () => audioJeu.jouerBruitages('siffletPenalty');
    const recevoir = (event) => {
      if (event.origin !== window.location.origin || event.source !== page.contentWindow) return;
      const resultat = event.data;
      if (resultat?.type === 'penalty-retour-village') revenir();
      if (resultat?.type === 'penalty-resultat' && resultat.recompense === 'coupe-or' &&
          resultat.butsBB > resultat.butsDD) monde.recupererCoupeOr();
    };
    window.addEventListener('message', recevoir);
    this.events.once('shutdown', () => {
      window.removeEventListener('message', recevoir);
      page.remove();
    });
    attendreMiniJeu(this, page);
    this.scale.parent.append(page);
  }
}
