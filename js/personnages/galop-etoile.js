function ajouterGalopEtoile(scene, decor) {
  const monde = scene.scene.get('monde');
  const poney = scene.poney;
  const etoiles = [];
  let x = poney.x, y = poney.y;
  let delai = 0;

  const actualiser = (temps, delta) => {
    const dx = poney.x - x, dy = poney.y - y;
    x = poney.x;
    y = poney.y;
    for (let i = etoiles.length - 1; i >= 0; i--) {
      const etoile = etoiles[i];
      etoile.reste -= delta;
      if (!monde.galopEtoileActif || etoile.reste <= 0) {
        etoile.image.destroy();
        etoiles.splice(i, 1);
      } else {
        etoile.image.y -= delta * 0.018;
        etoile.image.setAlpha(etoile.reste / 430);
      }
    }

    delai -= delta;
    const distance = Math.hypot(dx, dy);
    if (!monde.galopEtoileActif || delai > 0 || !poney.anims.isPlaying ||
        poney.anims.currentAnim?.key !== 'galoper' || distance < 0.01) return;

    const recul = poney.displayWidth * 0.46;
    const pieds = y + poney.displayHeight * (0.92 - poney.originY);
    const image = scene.add.image(x - dx / distance * recul, pieds - dy / distance * recul,
      textureMotifDore(scene, 'etoile')).setDepth(poney.depth - 0.001)
      .setScale(Phaser.Math.FloatBetween(0.95, 1.65));
    if (decor) decor.addAt(image, decor.getIndex(poney));
    etoiles.push({ image, reste: 430 });
    delai = 85;
  };
  scene.events.on('postupdate', actualiser);
  scene.events.once('shutdown', () => scene.events.off('postupdate', actualiser));
}
