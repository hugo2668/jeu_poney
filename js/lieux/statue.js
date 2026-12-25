// La pelouse se prolonge sous le cadrage du recueillement, sans agrandir la carte jouable.
const MARGE_STATUE_SUD = 120;
const PRINCE = { x: 247, y: 577, hauteur: 188 };
const INTERACTION_STATUE = {
  x: PRINCE.x - 27, y: PRINCE.y - 13, rayon: 23, action: 'statue', libelle: 'Prince Fortuné'
};
const INTERACTION_FER_GRAVE = {
  x: 42, y: 88, rayon: 19, action: 'ferGrave', libelle: 'Ramasser le fer à cheval'
};
const DUREE_RECUEILLEMENT = 60_000;

ZONES_SOLIDES.push({
  gauche: PRINCE.x - 17, droite: PRINCE.x + 17, haut: PRINCE.y - 11, bas: PRINCE.y
});

// Deux petits motifs raster à la résolution du pixel art.
function preparerMotifStatue(scene, cle, lignes, couleurs) {
  if (scene.textures.exists(cle)) return;
  const image = scene.textures.createCanvas(cle, lignes[0].length, lignes.length);
  const ctx = image.getContext();
  lignes.forEach((ligne, y) => [...ligne].forEach((pixel, x) => {
    if (pixel !== '.') rect(ctx, couleurs[pixel], x, y, 1, 1);
  }));
  image.refresh();
}

class StatuePrince {
  static charger(scene) {
    if (!scene.textures.exists('prince-fortune')) {
      scene.load.image('prince-fortune-source', 'assets/statue_crush.png');
    }
  }

  constructor(scene) {
    this.scene = scene;
    this.finRecueillement = 0;
    if (!scene.textures.exists('prince-fortune')) {
      const source = scene.textures.get('prince-fortune-source').getSourceImage();
      const image = scene.textures.createCanvas('prince-fortune', 112, PRINCE.hauteur);
      const ctx = image.getContext();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 203, 10, 617, 1514, 18, 0, 76, PRINCE.hauteur);
      dessinerPlaqueVillage(ctx, 56, PRINCE.hauteur - 13, {
        texte: 'Prince Fortuné', bois: '#653d2d', liseret: '#efbf60'
      }, 14);
      image.refresh();
      scene.textures.remove('prince-fortune-source');
    }
    this.image = scene.add.image(PRINCE.x * ECHELLE, PRINCE.y * ECHELLE, 'prince-fortune')
      .setOrigin(0.5, 1).setScale(1.2).setDepth(profondeurAuSol(PRINCE.y * ECHELLE));
    this.empreintes = QUETE_STATUE.objets.map(({ motif }, i) =>
      scene.add.image(this.image.x + (i - 1) * 17, this.image.y - 28, textureMotifDore(scene, motif, false))
        .setScale(1.5).setDepth(this.image.depth + 0.001));

    scene.events.once('shutdown', () => {
      if (this.finRecueillement) scene.input.enabled = true;
    });
  }

  actualiserEmpreintes() {
    QUETE_STATUE.objets.forEach(({ cle, motif }, i) => {
      this.empreintes[i].setTexture(textureMotifDore(this.scene, motif, this.scene[cle]));
    });
  }

  animerLiberation(terminer) {
    const { scene, image } = this;
    const scintillements = [[-29, -90], [29, -116], [-19, -146], [22, -189]].map(([x, y]) =>
      scene.add.image(image.x + x, image.y + y, textureMotifDore(scene, 'etoile'))
        .setAlpha(0).setDepth(image.depth + 0.002));
    scene.tweens.add({
      targets: image, scale: 1.27, duration: 360, ease: 'Sine.easeInOut', yoyo: true,
      onComplete: () => {
        scintillements.forEach((etoile) => etoile.destroy());
        terminer();
      }
    });
    scene.tweens.add({
      targets: scintillements, y: '-=22', alpha: 1, scale: 2.4, duration: 285,
      delay: scene.tweens.stagger(36), yoyo: true
    });
  }

  poserFleurs() {
    if (this.bouquet) return;
    preparerMotifStatue(this.scene, 'bouquet-du-prince', [
      '....rrr.......', '...rprrr..vv..', 'rr.rrprr.vlvv.', 'rpr.rr.gg.vv..',
      'rrrg.ggyyygg..', '.rgggyycyyy...', '..ggggyyygl...', '...kkgkgkk....',
      '....kkkkk.....', '.....bwb......', '....wwbw......', '.....kk.......'
    ], {
      r: '#d74779', p: '#ffb3cb', v: '#8751ad', l: '#e3baff', g: '#4c7946',
      y: '#f0a64c', c: '#fff2af', k: '#f3cd94', b: '#a15386', w: '#ffe4b9'
    });
    const y = this.image.y + 35;
    this.bouquet = this.scene.add.image(this.image.x - 8, y, 'bouquet-du-prince')
      .setOrigin(0.5, 1).setScale(3).setDepth(profondeurAuSol(y));
  }

  seRecueillir() {
    const { scene, image } = this;
    const { poney, joystick, hud, input } = scene;
    joystick.lacher();
    input.enabled = false;
    hud.actualiser();
    poney.setPosition((INTERACTION_STATUE.x - 10) * ECHELLE, INTERACTION_STATUE.y * ECHELLE)
      .setFlipX(false).setFrame(0);
    scene.actualiserProfondeur();

    const x = (poney.x + image.x) / 2;
    const y = (image.y - image.displayHeight + poney.y + PIEDS.bas) / 2;
    scene.cameras.main.setBounds(-CARTE_OUEST * ECHELLE, 0, (CARTE_L + CARTE_OUEST) * ECHELLE, (CARTE_H + MARGE_STATUE_SUD) * ECHELLE)
      .startFollow({ x, y }, true);

    preparerMotifStatue(scene, 'coeur-recueillement', [
      '.oo.oo.', 'opporro', 'oprrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'
    ], { o: '#751f4c', p: '#ffadc5', r: '#f65082' });
    // Le sprite de profil n'a qu'un œil visible.
    this.oeil = scene.add.image(poney.x + 35, poney.y - 17, 'coeur-recueillement')
      .setScale(3).setDepth(poney.depth + 0.001);
    this.coeurs = [-26, 18].map((dx, i) => {
      const coeur = scene.add.image(poney.x + dx, poney.y - 55, 'coeur-recueillement')
        .setScale(2).setAlpha(0).setDepth(poney.depth + 0.002);
      scene.tweens.add({
        targets: coeur, y: coeur.y - 39, alpha: { from: 0.85, to: 0 },
        duration: 1550, delay: i * 650, repeatDelay: 650, repeat: -1
      });
      return coeur;
    });
    this.finRecueillement = performance.now() + DUREE_RECUEILLEMENT;
  }

  actualiser() {
    if (!this.finRecueillement) return false;
    if (performance.now() < this.finRecueillement) return true;

    const { scene } = this;
    this.finRecueillement = 0;
    this.oeil.destroy();
    this.coeurs.forEach((coeur) => {
      scene.tweens.killTweensOf(coeur);
      coeur.destroy();
    });
    scene.cameras.main.setBounds(-CARTE_OUEST * ECHELLE, 0, (CARTE_L + CARTE_OUEST) * ECHELLE, CARTE_H * ECHELLE)
      .startFollow(scene.poney, true);
    scene.joystick.lacher();
    scene.input.enabled = true;
    return false;
  }
}

class FerGrave {
  constructor(scene) {
    const { x, y } = INTERACTION_FER_GRAVE;
    const sol = y * ECHELLE + PIEDS.bas;
    this.image = scene.add.image(x * ECHELLE, sol - 5, textureMotifDore(scene, 'fer'))
      .setScale(2.5).setDepth(profondeurAuSol(sol));
    this.etoile = scene.add.image(this.image.x + 12, this.image.y - 12, textureMotifDore(scene, 'etoile'))
      .setScale(1.5).setDepth(this.image.depth + 0.001).setVisible(false);
  }

  actualiser(poney, temps) {
    const proche = Math.hypot(poney.x - this.image.x, poney.y - INTERACTION_FER_GRAVE.y * ECHELLE) < 120;
    this.etoile.setVisible(proche).setAlpha(0.55 + 0.45 * Math.cos(temps / 140));
  }

  detruire() {
    this.image.destroy();
    this.etoile.destroy();
  }
}
