// Même panneau à l'arrivée au village et depuis le menu pause.
class SceneObjectif extends Phaser.Scene {
  constructor() {
    super('objectif');
  }

  create({ depuisPause, origine }) {
    let message = QUETE_PRINCIPALE.introduction;
    if (depuisPause) {
      const monde = this.scene.get('monde');
      const elements = ELEMENTS_TOUR.filter(({ cle }) => monde[cle]).map(({ cle, objectif }) =>
        cle === 'sandwichPret' && monde.etapeTour >= ETAPES_TOUR.autorisation
          ? 'Sandwich remis au gardien' : objectif);
      message = 'Retrouve ton cœur, volé dans le TrotTrobus, au sommet de la tour de Perpigrand.';
      message += `\n\nÉléments trouvés : ${elements.length}/${ELEMENTS_TOUR.length}`;
      if (elements.length) message += `\n${elements.join('\n')}`;
      if (monde.etapeTour > ETAPES_TOUR.entreeFermee) {
        const progression = monde.etapeTour === ETAPES_TOUR.passageBrimOuvert && monde.videurDistrait
          ? QUETE_TOUR.videur.objectif : QUETE_TOUR.progression[monde.etapeTour];
        message += `\n\n${progression}`;
      }
    }

    creerPanneau(this, {
      titre: 'Objectif',
      message,
      boutons: [{
        libelle: depuisPause ? 'Retour' : 'Au galop !',
        action: () => {
          if (depuisPause) {
            this.scene.start('pause', { origine });
            return;
          }
          this.scene.resume('monde');
          this.scene.stop();
        }
      }]
    });
  }
}
