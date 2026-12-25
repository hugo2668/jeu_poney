// Réglages généraux du jeu
const config = {
  type: Phaser.AUTO,
  parent: 'jeu',
  backgroundColor: '#8fd46a',
  pixelArt: true, // garde les pixels bien nets quand on agrandit
  scale: {
    mode: Phaser.Scale.RESIZE, // le jeu prend toute la taille de la zone
    width: '100%',
    height: '100%'
  },
  callbacks: {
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
  scene: [SceneTitre, SceneMonde, SceneChateau, SceneFiche, ScenePause, SceneObjectif,
    SceneCessna, SceneJetski, ScenePonton, ScenePenalty, SceneBoulangerie, SceneSandwich, SceneZebra, SceneDialogueZebra,
    SceneParis, SceneDialogueParis, SceneVolParis, SceneDialoguePerpigrand, SceneStatue, SceneChasseLapin, SceneTresorPlage,
    SceneChichis] // la 1re démarre
};

new Phaser.Game(config);
