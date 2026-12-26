// Le vol garde sa propre page et son propre moteur de jeu.
class SceneCessna extends Phaser.Scene {
  constructor() {
    super('cessna');
  }

  create() {
    audioJeu.quitterAmbiancesVillage();
    audioJeu.choisirMusique('cessna');
    const monde = this.scene.get('monde');
    const vol = document.createElement('iframe');
    vol.className = 'vol-cessna';
    vol.title = 'Vol en Cessna';
    vol.src = 'mini-jeux/cessna/index.html' + REVISION_JEU;
    vol.volumeBruitages = () => audioJeu.volume('bruitages');
    vol.jouerClic = () => audioJeu.jouerClic();
    // Le résultat du vol peut afficher la découverte dès qu'elle est enregistrée.
    vol.enregistrerDecouverte = (sonActif) => {
      const decouverte = monde.decouvrirPorteService();
      if (decouverte && sonActif) audioJeu.jouerBruitages('mission');
      return decouverte;
    };
    vol.plumeDisponible = () => !monde.plumeDoreeRecuperee;
    vol.enregistrerPlume = () => monde.recupererObjetStatue('plumeDoreeRecuperee');

    const revenir = (event) => {
      if (event.origin !== window.location.origin || event.source !== vol.contentWindow) return;
      if (event.data !== 'cessna-retour-aerodrome') return;
      changerScene(this, () => {
        this.scene.stop();
        this.scene.resume('monde');
      });
    };

    window.addEventListener('message', revenir);
    this.events.once('shutdown', () => {
      window.removeEventListener('message', revenir);
      vol.remove();
    });
    attendreMiniJeu(this, vol);
    this.scale.parent.append(vol);
  }
}
