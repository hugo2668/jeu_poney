// Joystick tactile, fixé en bas de l'écran
const RAYON_JOYSTICK = 60;

// Sur ordinateur : flèches ou ZQSD (WASD sur un clavier anglais, même place).
const TOUCHES_DIRECTION = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1]
};

// Les touches ne comptent que dans la scène au premier plan, jamais pendant une saisie.
function clavierDisponible(scene, evenement) {
  return scene.scene.isActive() && scene.input.enabled && !evenement.repeat &&
    !evenement.ctrlKey && !evenement.metaKey && !evenement.altKey &&
    !evenement.target.closest?.('input, button, .enigme, .generique');
}

function margesSures(scene) {
  const style = getComputedStyle(scene.scale.parent);
  const lire = (cote) => parseFloat(style.getPropertyValue('--marge-sure-' + cote)) || 0;
  return { haut: lire('haut'), droite: lire('droite'), bas: lire('bas'), gauche: lire('gauche') };
}

class Joystick {
  constructor(scene, surLeCote = false) {
    this.direction = { x: 0, y: 0 }; // valeurs entre -1 et 1
    this.doigt = null;               // numéro du doigt qui tient le joystick
    this.touches = new Set();        // touches de direction enfoncées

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

    const enfoncer = (evenement) => {
      if (!TOUCHES_DIRECTION[evenement.code]) return;
      if (!clavierDisponible(scene, evenement)) return;
      evenement.preventDefault();
      this.touches.add(evenement.code);
      this.dirigerAuClavier();
    };
    const relever = (evenement) => {
      if (this.touches.delete(evenement.code)) this.dirigerAuClavier();
    };
    window.addEventListener('keydown', enfoncer);
    window.addEventListener('keyup', relever);

    // Si on quitte Safari, le poney s'arrête
    const arreter = () => this.lacher();
    const canvas = scene.game.canvas;
    canvas.addEventListener('touchcancel', arreter);
    scene.game.events.on('blur', arreter);

    scene.events.once('shutdown', () => {
      scene.scale.off('resize', placer);
      canvas.removeEventListener('touchcancel', arreter);
      scene.game.events.off('blur', arreter);
      window.removeEventListener('keydown', enfoncer);
      window.removeEventListener('keyup', relever);
    });
  }

  dirigerAuClavier() {
    if (this.doigt !== null) return;
    let x = 0, y = 0;
    for (const code of this.touches) {
      x += TOUCHES_DIRECTION[code][0];
      y += TOUCHES_DIRECTION[code][1];
    }
    const longueur = Math.hypot(Math.sign(x), Math.sign(y)) || 1;
    this.direction.x = Math.sign(x) / longueur;
    this.direction.y = Math.sign(y) / longueur;
    this.bouton.setPosition(this.base.x + this.direction.x * RAYON_JOYSTICK,
      this.base.y + this.direction.y * RAYON_JOYSTICK);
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
    this.touches.clear();
    this.direction.x = 0;
    this.direction.y = 0;
    this.bouton.setPosition(this.base.x, this.base.y);
  }
}
