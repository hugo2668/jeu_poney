// Aucun personnage sur le Chemin du Kiff ni à la plage : ils restent à l'est de cette limite.
const LIMITE_OUEST_RENCONTRES = 0;

class RencontresVillage {
  constructor(scene) {
    this.scene = scene;
    this.active = null;
    this.dernier = null;
    this.file = [];
    this.prochainesRepliques = new Map();
    this.decors = scene.children.list.filter((objet) => objet !== scene.poney &&
      objet.depth >= 1 && objet.depth < 2).map((objet) => objet.getBounds());
    this.tirerDistance();
    const replacer = () => {
      if (!this.active) return;
      const { personnage, image } = this.active;
      const point = this.trouverPlace(personnage);
      image.setVisible(Boolean(point));
      if (point) image.setPosition(point.x, point.y);
      scene.hud.placerMessage(scene.scale);
    };
    scene.scale.on('resize', replacer);
    scene.events.once('shutdown', () => scene.scale.off('resize', replacer));
  }

  tirerDistance() {
    const { distanceMin, distanceMax } = REGLAGES_RENCONTRES;
    this.distanceRestante = Phaser.Math.Between(distanceMin, distanceMax);
  }

  avancer(distance) {
    if (this.active || distance <= 0 || this.scene.hud.message.visible) return;
    if (this.scene.poney.x < LIMITE_OUEST_RENCONTRES) return;
    this.distanceRestante -= distance;
    if (this.distanceRestante > 0) return;

    if (!this.file.length) {
      this.file = Phaser.Utils.Array.Shuffle([...PERSONNAGES_RENCONTRES]);
      if (this.file[0] === this.dernier) this.file.push(this.file.shift());
    }
    const personnage = this.file[0];
    const point = this.trouverPlace(personnage);
    if (!point) {
      this.distanceRestante = REGLAGES_RENCONTRES.distanceNouvelEssai;
      return;
    }
    this.ouvrir(personnage, point);
    this.dernier = this.file.shift();
  }

  trouverPlace(personnage) {
    const { poney, hud, scale } = this.scene;
    const sure = margesSures(this.scene);
    // Le cadrage suivi par la caméra au prochain rendu, avec Blizzard à l’arrêt.
    if (poney.x < LIMITE_OUEST_RENCONTRES) return null;
    const scrollX = Phaser.Math.Clamp(poney.x - scale.width / 2, -CARTE_OUEST * ECHELLE, CARTE_L * ECHELLE - scale.width);
    const scrollY = Phaser.Math.Clamp(poney.y - scale.height / 2, 0, Math.max(0, CARTE_H * ECHELLE - scale.height));
    const gauche = Math.max(LIMITE_OUEST_RENCONTRES, scrollX + sure.gauche + 8);
    const droite = scrollX + scale.width - sure.droite - 8;
    const haut = scrollY + sure.haut + 128;
    const bas = scrollY + hud.bouton.y - 42;
    const bb = poney.getBounds();
    const { cadre, hauteur } = personnage;
    const demiLargeur = hauteur * cadre[2] / cadre[3] / 2;
    // La pose à l’arrêt laisse quelques pixels transparents de chaque côté.
    const ecartX = bb.width / 2 - 5 + demiLargeur + 6;
    const devant = poney.flipX ? -1 : 1;
    const pied = poney.y + PIEDS.bas;
    // En paysage, le bord de la zone visible peut être juste au-dessus des pieds de Blizzard.
    const decalageLateral = Phaser.Math.Clamp(pied, haut + hauteur, bas) - pied;
    const places = [
      [devant * ecartX, decalageLateral], [-devant * ecartX, decalageLateral],
      [devant * ecartX, -52], [-devant * ecartX, -52],
      [devant * 58, -bb.height], [-devant * 58, -bb.height], [0, -bb.height],
      [devant * ecartX, 48], [-devant * ecartX, 48], [0, hauteur + 12],
      [devant * ecartX, -90], [-devant * ecartX, -90]
    ];
    for (const [dx, dy] of places) {
      const x = poney.x + dx, y = pied + dy;
      if (x - demiLargeur < gauche || x + demiLargeur > droite || y - hauteur < haut || y > bas) continue;
      if (y < CIEL * ECHELLE + PIEDS.bas || y > CARTE_H * ECHELLE - 12 || estBloque(x, y - PIEDS.bas)) continue;
      // Les pieds restent sur le sol visible, même près d’un toit ou d’un feuillage.
      if (this.decors.some((decor) => x > decor.left + 5 && x < decor.right - 5 &&
        y > decor.top + 5 && y < decor.bottom)) continue;
      return { x, y };
    }
    return null;
  }

  ouvrir(personnage, { x, y }) {
    const { scene } = this;
    const { cle, cadre, hauteur, nom, repliques } = personnage;
    const texture = scene.textures.get(cle);
    if (!texture.has('rencontre')) texture.add('rencontre', 0, ...cadre);
    const image = scene.add.image(x, y, cle, 'rencontre').setOrigin(0.5, 1)
      .setScale(hauteur / cadre[3]).setDepth(90);
    this.active = { personnage, image };
    scene.joystick.lacher();
    scene.poney.anims.stop();
    scene.poney.setFrame(0);
    const emprise = () => {
      const { poney, scale } = scene;
      const scroll = Phaser.Math.Clamp(poney.y - scale.height / 2, 0, Math.max(0, CARTE_H * ECHELLE - scale.height));
      const bb = poney.getBounds();
      const pn = image.visible ? image.getBounds() : bb;
      return { haut: Math.min(bb.top, pn.top) - scroll, bas: Math.max(bb.bottom, pn.bottom) - scroll };
    };
    const indice = this.prochainesRepliques.get(cle) ?? 0;
    if (personnage.invitation) ressourcesJeu.precharger(preparerMiniJeu(personnage.invitation));
    const ouvrirDialogue = personnage.invitation ? () => {
      changerScene(scene, () => {
        scene.scene.launch(personnage.invitation, { nom, message: repliques[indice] });
        scene.scene.pause();
      }, { charger: () => preparerMiniJeu(personnage.invitation, false) });
    } : undefined;
    scene.hud.ouvrirAparte(nom, repliques[indice], emprise, () => {
      image.destroy();
      this.active = null;
      scene.joystick.lacher();
      this.tirerDistance();
    }, ouvrirDialogue);
    this.prochainesRepliques.set(cle, (indice + 1) % repliques.length);
  }
}
