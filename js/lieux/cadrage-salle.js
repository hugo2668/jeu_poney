// Le décor et ses objets utilisent les coordonnées de l’image d’origine.
function cadrerSalle(decor, { width, height }, { gauche, droite, haut, bas }) {
  const couvrir = Math.max(width / decor.width, height / decor.height);
  const echelle = Math.min(couvrir, width / (droite - gauche), height / (bas - haut));

  const placer = (taille, image, debut, fin, ancrage) => {
    if (image <= taille) return (taille - image) * ancrage;
    return Phaser.Math.Clamp((taille - image) / 2,
      Math.max(taille - image, -debut * echelle), Math.min(0, taille - fin * echelle));
  };

  const x = placer(width, decor.width * echelle, gauche, droite, 0.5);
  const y = placer(height, decor.height * echelle, haut, bas, 0.2);
  decor.setPosition(x, y).setScale(echelle);
  return { x, y, echelle };
}

// Prolonge les marges avec des échantillons du mur et du sol du même décor.
function creerMargeSalle(scene, decor, nom, [x, y, l, h]) {
  const cle = `${decor.texture.key}-${nom}`;
  if (!scene.textures.exists(cle)) {
    const texture = scene.textures.createCanvas(cle, l * 2, h * 2);
    const ctx = texture.getContext();
    const source = decor.texture.getSourceImage();
    for (const dx of [0, 1]) {
      for (const dy of [0, 1]) {
        ctx.setTransform(dx ? -1 : 1, 0, 0, dy ? -1 : 1, dx * l * 2, dy * h * 2);
        ctx.drawImage(source, x, y, l, h, 0, 0, l, h);
      }
    }
    texture.refresh();
  }
  return scene.add.tileSprite(0, 0, 1, 1, cle).setOrigin(0).setDepth(-2);
}
