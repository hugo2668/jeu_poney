// Sans le moteur, le bouton Réessayer de la page reste disponible.
if (typeof Phaser !== 'undefined') {
  const config = {
    type: Phaser.AUTO,
    parent: 'jeu',
    backgroundColor: '#2b1b4a',
    pixelArt: true,
    input: { touch: { capture: false } }, // Laisse le navigateur traiter le pincement à deux doigts.
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%'
    },
    callbacks: {
      preBoot(jeu) {
        ressourcesJeu.jeu = jeu;
      },
      postBoot(jeu) {
        // Une rotation peut changer la taille du conteneur après le calcul de Phaser.
        const observateur = new ResizeObserver(() => {
          const { width, height } = jeu.scale.parent.getBoundingClientRect();
          if (width === jeu.scale.width && height === jeu.scale.height) return;
          jeu.scale.getParentBounds();
          jeu.scale.refresh();
        });
        observateur.observe(jeu.scale.parent);
        jeu.events.once('destroy', () => observateur.disconnect());
      }
    },
    scene: [SceneTitre]
  };
  new Phaser.Game(config);
}
