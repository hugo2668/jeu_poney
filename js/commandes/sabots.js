// Mesurer uniquement le déplacement effectué pendant l'update de la scène.
function installerSabots(scene, vitesseMax, surface, {
  position = scene.poney, silencieux = () => false, reglagesParSol
} = {}) {
  let x, y;
  let cadence = 0.5;
  let enBoucle = false;
  const avant = () => {
    x = position.x;
    y = position.y;
  };
  const arreter = () => {
    cadence = 0.5;
    enBoucle = false;
    audioJeu.arreterSabots();
  };
  const apres = () => {
    const { x: piedX, y: piedY } = position;
    const distance = Math.hypot(piedX - x, piedY - y);
    const animation = scene.poney.anims;
    if (distance < 0.01 || silencieux() || !animation.isPlaying ||
        animation.currentAnim?.key !== 'galoper') {
      arreter();
      return;
    }
    const sol = typeof surface === 'function' ? surface(piedX, piedY) : surface;
    const reglages = reglagesParSol?.[sol];
    const boucle = reglages?.enBoucle?.(piedX, piedY) ?? false;
    if (enBoucle !== boucle) {
      audioJeu.arreterSabots();
      enBoucle = boucle;
    }
    if (enBoucle) audioJeu.jouerSabotsTerre();

    const imagesParAppui = reglages?.imagesParAppui ?? 2;
    // La distance réellement parcourue espace les appuis quand BB ralentit.
    cadence += distance / vitesseMax * animation.currentAnim.frameRate / imagesParAppui;
    if (cadence < 1) return;
    cadence %= 1;
    if (!enBoucle) audioJeu.jouerSabot(sol, reglagesParSol);
  };

  scene.events.on('preupdate', avant);
  scene.events.on('postupdate', apres);
  scene.events.on('pause', arreter);
  scene.events.on('sleep', arreter);
  scene.game.events.on('blur', arreter);
  scene.game.events.on('hidden', arreter);
  scene.events.once('shutdown', () => {
    arreter();
    scene.events.off('preupdate', avant);
    scene.events.off('postupdate', apres);
    scene.events.off('pause', arreter);
    scene.events.off('sleep', arreter);
    scene.game.events.off('blur', arreter);
    scene.game.events.off('hidden', arreter);
  });
}
