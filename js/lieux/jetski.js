// Jetski en pixel art, partagé par le ponton de la plage et le mini-jeu.
// Chaque couche est [couleur, points] dans une grille de 58 × 31 pixels, nez vers la droite.
const GRILLE_JETSKI = { largeur: 58, hauteur: 31 };
const COUCHES_JETSKI = [
  ['#4a2b78', [[3, 20], [55, 17], [51, 25], [45, 29], [8, 29], [3, 25]]],
  ['#6b3fa8', [[3, 20], [55, 17], [53, 21], [4, 24]]],
  ['#fff0f6', [[2, 16], [30, 17], [56, 13], [55, 17], [3, 21]]],
  ['#c9a0ff', [[2, 19], [55, 16], [55, 17], [3, 21]]],
  ['#3b2450', [[8, 16], [10, 11], [25, 11], [30, 14], [30, 17], [8, 17]]],
  ['#6a4a86', [[10, 11], [25, 11], [27, 13], [10, 13]]],
  ['#e0508f', [[31, 17], [36, 9], [43, 8], [56, 13], [50, 16]]],
  ['#ff8fbd', [[35, 11], [37, 9], [43, 8], [52, 12], [44, 11]]],
  ['#9fe6f5', [[37, 9], [39, 3], [42, 3], [44, 8]]],
  ['#e8fbff', [[38, 8], [40, 3], [41, 3], [40, 8]]],
  ['#ffe066', [[45, 12], [48, 12], [48, 14], [45, 14]]]
];

// Remplit des polygones sans lissage, puis cerne la silhouette d'un pixel foncé.
function dessinerPolygonesPixel(ctx, couches, { largeur, hauteur }, contour = '#2d1c3f') {
  const plein = new Set();
  const dedans = (points, x, y) => {
    let interieur = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) interieur = !interieur;
    }
    return interieur;
  };
  for (const [couleur, points] of couches) {
    ctx.fillStyle = couleur;
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur; x++) {
        if (!dedans(points, x + 0.5, y + 0.5)) continue;
        ctx.fillRect(x, y, 1, 1);
        plein.add(y * largeur + x);
      }
    }
  }
  ctx.fillStyle = contour;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      if (plein.has(y * largeur + x)) continue;
      const touche = (x > 0 && plein.has(y * largeur + x - 1)) ||
        (x < largeur - 1 && plein.has(y * largeur + x + 1)) ||
        plein.has((y - 1) * largeur + x) || plein.has((y + 1) * largeur + x);
      if (touche) ctx.fillRect(x, y, 1, 1);
    }
  }
}

function dessinerJetski(ctx) {
  dessinerPolygonesPixel(ctx, COUCHES_JETSKI, GRILLE_JETSKI);
}

// Le jetski flotte au bout du ponton, côté large.
function poserJetski(scene) {
  const cle = 'jetski-ponton';
  if (!scene.textures.exists(cle)) {
    const texture = scene.textures.createCanvas(cle, GRILLE_JETSKI.largeur, GRILLE_JETSKI.hauteur);
    dessinerJetski(texture.getContext());
    texture.refresh();
  }
  const { x, y } = JETSKI_PLAGE.amarre;
  const ecume = scene.add.graphics().setDepth(0.41);
  ecume.fillStyle(0xe5faff, 0.75).fillRect(x * ECHELLE - 42, y * ECHELLE - 6, 84, 6)
    .fillStyle(0x257ba0, 0.35).fillRect(x * ECHELLE - 36, y * ECHELLE, 72, 6);
  const image = scene.add.image(x * ECHELLE, y * ECHELLE, cle).setOrigin(0.5, 1)
    .setScale(1.5).setFlipX(true).setDepth(0.42);
  scene.tweens.add({ targets: image, y: image.y - 4, duration: 1100, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
}
