// Le vol garde sa propre page et son propre moteur de jeu.
class SceneCessna extends Phaser.Scene {
  constructor() {
    super('cessna');
  }

  create() {
    const vol = document.createElement('iframe');
    vol.className = 'vol-cessna';
    vol.title = 'Cessna Party';
    vol.src = 'mini-jeux/cessna/index.html';
    // Le résultat du vol peut afficher la découverte dès qu'elle est enregistrée.
    vol.enregistrerDecouverte = () => this.scene.get('monde').decouvrirPorteService();

    const revenir = (event) => {
      if (event.origin !== window.location.origin || event.source !== vol.contentWindow) return;
      if (event.data !== 'cessna-retour-aerodrome') return;
      this.scene.stop();
      this.scene.resume('monde');
    };

    window.addEventListener('message', revenir);
    this.events.once('shutdown', () => {
      window.removeEventListener('message', revenir);
      vol.remove();
    });
    this.scale.parent.append(vol);
  }
}
