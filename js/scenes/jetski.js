// Le jetski garde sa propre page, comme le vol en Cessna.
class SceneJetski extends Phaser.Scene {
  constructor() {
    super('jetski');
  }

  create() {
    audioJeu.quitterAmbiancesVillage();
    audioJeu.choisirMusique(MUSIQUE_PLAGE, { sansFondu: true });
    const page = document.createElement('iframe');
    page.className = 'mini-jeu-jetski';
    page.title = 'Jetski à Grand-Champs';
    page.src = 'mini-jeux/jetski/index.html';
    page.volumeBruitages = () => audioJeu.volume('bruitages');
    page.jouerClic = () => audioJeu.jouerClic();
    page.jouerBruitage = (cle) => audioJeu.jouerBruitages(cle);

    const revenir = (event) => {
      if (event.origin !== window.location.origin || event.source !== page.contentWindow) return;
      if (event.data !== 'jetski-retour-plage') return;
      this.scene.stop();
      this.scene.resume('monde');
    };
    window.addEventListener('message', revenir);
    this.events.once('shutdown', () => {
      window.removeEventListener('message', revenir);
      page.remove();
      window.focus();
    });
    // Le clavier doit piloter le jetski sans toucher d'abord la page.
    page.addEventListener('load', () => page.contentWindow?.focus());
    this.scale.parent.append(page);
  }
}
