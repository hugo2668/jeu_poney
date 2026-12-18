// Joystick tactile, fixé en bas de l'écran
const RAYON_JOYSTICK = 60;

function margesSures(scene) {
  const style = getComputedStyle(scene.scale.parent);
  const lire = (cote) => parseFloat(style.getPropertyValue('--marge-sure-' + cote)) || 0;
  return { haut: lire('haut'), droite: lire('droite'), bas: lire('bas'), gauche: lire('gauche') };
}

class Joystick {
  constructor(scene, surLeCote = false) {
    this.direction = { x: 0, y: 0 }; // valeurs entre -1 et 1
    this.doigt = null;               // numéro du doigt qui tient le joystick

    this.base = scene.add.circle(0, 0, RAYON_JOYSTICK, 0xffffff, 0.4)
      .setStrokeStyle(4, 0x8e5bd1, 0.9).setScrollFactor(0).setDepth(100);
    this.bouton = scene.add.circle(0, 0, 28, 0xc9a0ff, 0.95)
      .setStrokeStyle(3, 0xffffff).setScrollFactor(0).setDepth(101);

    const placer = (taille) => {
      const marge = margesSures(scene);
      const x = surLeCote ? marge.gauche + 64 : taille.width / 2;
      this.base.setPosition(x, taille.height - Math.max(110, marge.bas + 72));
      this.lacher();
    };
    placer(scene.scale);
    scene.scale.on('resize', placer);

    scene.input.on('pointerdown', (p) => {
      const distance = Phaser.Math.Distance.Between(p.x, p.y, this.base.x, this.base.y);
      const rayon = surLeCote ? RAYON_JOYSTICK : RAYON_JOYSTICK * 1.8;
      if (this.doigt === null && distance <= rayon) {
        this.doigt = p.id;
        this.bouger(p);
      }
    });
    scene.input.on('pointermove', (p) => {
      if (p.id === this.doigt) this.bouger(p);
    });
    const relacher = (p) => {
      if (p.id === this.doigt) this.lacher();
    };
    scene.input.on('pointerup', relacher);
    scene.input.on('pointerupoutside', relacher);

    // Si on quitte Safari, le poney s'arrête
    const arreter = () => this.lacher();
    scene.game.events.on('blur', arreter);

    scene.events.once('shutdown', () => {
      scene.scale.off('resize', placer);
      scene.game.events.off('blur', arreter);
    });
  }

  bouger(p) {
    let dx = p.x - this.base.x;
    let dy = p.y - this.base.y;
    const distance = Math.hypot(dx, dy);

    // Le bouton ne sort pas du cercle
    if (distance > RAYON_JOYSTICK) {
      dx *= RAYON_JOYSTICK / distance;
      dy *= RAYON_JOYSTICK / distance;
    }
    this.bouton.setPosition(this.base.x + dx, this.base.y + dy);

    // Petite zone morte au centre
    const morte = distance < 10;
    this.direction.x = morte ? 0 : dx / RAYON_JOYSTICK;
    this.direction.y = morte ? 0 : dy / RAYON_JOYSTICK;
  }

  lacher() {
    this.doigt = null;
    this.direction.x = 0;
    this.direction.y = 0;
    this.bouton.setPosition(this.base.x, this.base.y);
  }
}
