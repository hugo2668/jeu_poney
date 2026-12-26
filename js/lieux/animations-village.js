// Les positions désignent l'ouverture de la cheminée dans chaque PNG d'origine.
const CHEMINEES_VILLAGE = {
  maison_rose: [828, 252], magasin: [912, 161], maison_fleurie: [960, 117]
};

// Deux variantes précalculées par image. Le bas et le centre des cimes restent fixes.
function preparerBrise(textures, { cle, fleur, arbre }, sens) {
  const variante = `${cle}_brise_${sens}`;
  if (textures.exists(variante)) return variante;
  const source = textures.get(cle).getSourceImage();
  const { width: l, height: h } = source;
  const texture = textures.createCanvas(variante, l, h);
  const ctx = texture.getContext();
  ctx.drawImage(source, 0, 0);
  const origine = ctx.getImageData(0, 0, l, h);
  const resultat = ctx.getImageData(0, 0, l, h);
  const hauteur = Math.floor(h * (fleur ? 0.52 : 0.4));
  for (let y = 0; y < hauteur; y++) {
    for (let x = 2; x < l - 2; x++) {
      const horizontal = x / (l - 1);
      const zone = arbre ? Math.abs(horizontal - 0.5) * 2 : 1;
      const force = Math.sin(horizontal * Math.PI) * zone * (1 - y / hauteur);
      const pas = Math.round(force * (arbre ? 3 : 2));
      if (!pas) continue;
      const destination = (y * l + x) * 4;
      const depart = destination - sens * pas * 4;
      for (let c = 0; c < 4; c++) resultat.data[destination + c] = origine.data[depart + c];
    }
  }
  ctx.putImageData(resultat, 0, 0);
  texture.refresh();
  return variante;
}

class AnimationsVillage {
  constructor(scene, plantes) {
    this.textures = scene.textures;
    this.eau = scene.add.graphics().setScale(ECHELLE).setDepth(0.25);
    this.fumee = scene.add.graphics().setScale(ECHELLE).setDepth(3);
    const fontaine = DECORS.find(({ type }) => type === 'fontaine');
    const taille = TYPES_DECOR.fontaine;
    this.fontaine = scene.add.graphics().setScale(ECHELLE)
      .setPosition((fontaine.x - taille.largeur / 2) * ECHELLE,
        fontaine.y * ECHELLE - Math.round(hauteurDecor(taille) * ECHELLE))
      .setDepth(profondeurAuSol(fontaine.y * ECHELLE) + 0.000001);
    this.imageFontaine = -1;
    this.plantes = [];
    this.nombrePlantes = 0;
    this.ajouterPlantes(plantes);
    this.cheminées = BATIMENTS.filter(({ cle }) => CHEMINEES_VILLAGE[cle]).map((b) => {
      const [x, y] = CHEMINEES_VILLAGE[b.cle];
      const echelle = b.largeur / b.cadre[2];
      return [b.x - b.largeur / 2 + (x - b.cadre[0]) * echelle,
        b.y - hauteurBatiment(b) + (y - b.cadre[1]) * echelle];
    });
    this.reflets = [];
    for (let x = 8; x + 12 < CARTE_L; x += 13 + x % 7) {
      if (x < PONT.x + PONT.largeur && x + 12 >= PONT.x) continue;
      const berges = BERGES_RIVIERE.slice(x, x + 12);
      const haut = Math.max(...berges.map((berge) => berge.haut)) + 3;
      const bas = Math.min(...berges.map((berge) => berge.bas)) - 4;
      if (bas >= haut) this.reflets.push([x, haut + (x * 7) % (bas - haut + 1)]);
    }
    this.temps = 0;
    this.image = -1;
    this.actualiser(0);
  }

  ajouterPlantes(plantes) {
    plantes.forEach((plante) => {
      if (this.nombrePlantes++ % 3 === 1) return;
      const i = this.plantes.length;
      this.plantes.push({
        image: plante.image,
        poses: [plante.cle, preparerBrise(this.textures, plante, 1), preparerBrise(this.textures, plante, -1)],
        cycle: 48 + i % 7 * 5,
        depart: i * 17
      });
    });
  }

  actualiser(delta) {
    this.temps += delta;
    const imageFontaine = Math.floor(this.temps / 60);
    if (imageFontaine !== this.imageFontaine) {
      this.imageFontaine = imageFontaine;
      this.animerFontaine(imageFontaine);
    }
    const image = Math.floor(this.temps / 100);
    if (image === this.image) return;
    this.image = image;

    this.eau.clear();
    this.reflets.forEach(([x, y], i) => {
      const phase = (image + i * 13) % 26 / 26;
      const derive = Math.floor(phase * 6);
      const alpha = Math.sin(phase * Math.PI);
      this.eau.fillStyle(0xc3f3e9, alpha * 0.38).fillRect(x + derive, y, 3 + i % 3, 1);
      this.eau.fillStyle(0x257ba0, alpha * 0.22).fillRect(x + derive + 1, y + 1, 3, 1);
    });

    this.fumee.clear();
    this.cheminées.forEach(([x, y], i) => {
      for (let j = 3; j >= 0; j--) {
        const age = (image + i * 17 + j * 18) % 72 / 72;
        const gauche = Math.round(x + age * 8 + Math.sin(age * 6) * 2);
        const haut = Math.round(y - 2 - age * 21);
        const taille = Math.round((2 + Math.floor(age * 4)) * 1.3);
        const alpha = Math.sin(age * Math.PI) * 0.65;
        this.fumee.fillStyle(0xb8acc5, alpha).fillRect(gauche - 1, haut, taille + 2, 3);
        this.fumee.fillStyle(0xf9eef0, alpha).fillRect(gauche, haut - 1, taille, 2);
      }
    });

    this.plantes.forEach(({ image: plante, poses, cycle, depart }) => {
      const age = (image + depart) % cycle;
      const pose = age < 7 ? poses[1] : age >= 11 && age < 17 ? poses[2] : poses[0];
      if (plante.texture.key !== pose) plante.setTexture(pose);
    });
  }

  animerFontaine(image) {
    const eau = this.fontaine.clear();
    // Positions des trois chutes dans le sprite de 58 × 39 pixels dessinés.
    const jets = [[19, 12, 22], [28, 13, 24], [37, 13, 22]];
    jets.forEach(([x, haut, bas], i) => {
      const longueur = bas - haut;
      for (let j = 0; j < 3; j++) {
        const y = haut + (image + j * 4 + i * 3) % longueur;
        eau.fillStyle(0xe5faff, j === 1 ? 0.58 : 0.36).fillRect(x + j % 2, y, 1, 1);
      }
      const impact = (image + i * 7) % 18;
      if (impact < 10) {
        const rayon = 1 + Math.floor(impact / 3);
        eau.fillStyle(0xc9f7ff, (10 - impact) * 0.045)
          .fillRect(x - rayon, bas, 1, 1)
          .fillRect(x + rayon, bas, 1, 1)
          .fillRect(x - rayon + 1, bas + 1, rayon * 2 - 1, 1);
        if (impact < 5) {
          const hauteur = Math.round(Math.sin(impact / 5 * Math.PI) * 2);
          eau.fillStyle(0xf0fcff, 0.48).fillRect(x + (i === 2 ? -2 : 2), bas - hauteur, 1, 1);
        }
      }
    });
    [[15, 23], [24, 25], [33, 25], [42, 23]].forEach(([x, y], i) => {
      const phase = (image + i * 9) % 39;
      if (phase < 7) eau.fillStyle(0xe5faff, Math.sin(phase / 7 * Math.PI) * 0.56).fillRect(x, y, 2, 1);
    });
  }
}
