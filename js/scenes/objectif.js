// Même panneau à l'arrivée au village et depuis le menu pause.
class SceneObjectif extends Phaser.Scene {
  constructor() {
    super('objectif');
  }

  create({ depuisPause }) {
    let message = QUETE_PRINCIPALE.introduction;
    if (depuisPause) {
      const { porteServiceTrouvee, sandwichPret, echarpeRecuperee, ticketParisRecupere } = this.scene.get('monde');
      const elements = [];
      if (echarpeRecuperee) elements.push(QUETE_ZEBRA.objectif);
      if (porteServiceTrouvee) elements.push(QUETE_CESSNA.element);
      if (ticketParisRecupere) elements.push(QUETE_PARIS.objectif);
      message += `\n\nÉléments trouvés : ${elements.length}/${QUETE_PRINCIPALE.totalElements}`;
      if (elements.length) message += `\n${elements.join('\n')}`;
      if (sandwichPret) message += `\n${QUETE_BOULANGERIE.objectif}`;
    }

    creerPanneau(this, {
      titre: 'Objectif',
      message,
      boutons: [{
        libelle: depuisPause ? 'Retour' : 'Au galop !',
        action: () => {
          if (depuisPause) {
            this.scene.start('pause');
            return;
          }
          this.scene.resume('monde');
          this.scene.stop();
        }
      }]
    });
  }
}
