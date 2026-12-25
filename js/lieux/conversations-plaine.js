// Les coordonnées sont celles du terrain, avant application de son échelle.
const CONVERSATIONS_PLAINE = [
  {
    id: 'tagada-branche', x: -180, y: 273, personnages: ['tagada-damour-droite-512', 'branche-noueuse'],
    repliques: [[0, 'Prends la main de ma fille']]
  },
  {
    id: 'etalon-boucle', x: -319, y: 409, personnages: ['etalon-sage-droite-512', 'boucle-doree'],
    repliques: [
      [0, 'Foot foot foot.'], [1, 'Mbappé.'], [0, 'TFC.'], [1, 'Mbappé ?'],
      [null, '', 650], [0, 'TFC.'],
      [0, 'Foot foot foot'], [1, 'Foot foot foot rubgy']
    ]
  },
  {
    id: 'patapim-weeknd', x: -475, y: 269, personnages: ['brim-brim-patapoum', 'the-weeknd'],
    repliques: [
      [0, 'Ça te dit de faire un feat sur mon prochain son ?'],
      [1, 'Tu chantes ?'],
      [0, 'Je joue très bien de la flûte.'],
      [1, 'Et ça parle de quoi ?'],
      [0, 'De mon meilleur ami, Crocodillo Bombardino.'],
      [1, 'Il fait quoi dans le morceau ?'],
      [0, 'Il écoute. Enfin, j’espère.']
    ]
  },
  {
    id: 'gardien-lapin', x: -132, y: 355, personnages: ['manuel-neuer', 'rabbit'],
    repliques: [
      [0, 'Votre ticket, s’il vous plaît.'],
      ['ticket', '', 1850],
      [null, '', 700],
      [0, 'Vous venez de manger votre justificatif.']
    ]
  }
];

const TENDRE_OREILLE = { action: 'tendre-oreille', libelle: 'Tendre l’oreille' };
const DISTANCE_ENTRE_DUOS = 270;

class ConversationsPlaine {
  constructor(scene) {
    this.scene = scene;
    this.distance = 0;
    this.recentrer = () => {
      if (!this.active) return;
      this.cadrer(this.active.voix === 'ticket');
      scene.hud.placerRepliqueAncree();
    };
    scene.scale.on('resize', this.recentrer);
    scene.events.once('shutdown', () => scene.scale.off('resize', this.recentrer));
  }

  creerDuo({ id, x, y, personnages, repliques }) {
    const duo = { id, x: x * ECHELLE, y: y * ECHELLE, repliques };
    duo.sprites = personnages.map((cle) => {
      if (cle === 'rabbit') {
        duo.lapin = this.scene.faune.creer(this.scene, cle, x, y, .22);
        duo.lapin.age = 0;
        duo.lapin.sprite.setFlipX(false);
        return duo.lapin.sprite;
      }
      const donnees = PERSONNAGES_RENCONTRES.find((personnage) => personnage.cle === cle);
      const texture = this.scene.textures.get(cle);
      if (donnees && !texture.has('rencontre')) texture.add('rencontre', 0, ...donnees.cadre);
      const sprite = this.scene.add.image(duo.x, duo.y, cle, donnees ? 'rencontre' : undefined)
        .setOrigin(.5, 1).setDepth(profondeurAuSol(duo.y));
      sprite.setScale((donnees?.hauteur ?? 94) / sprite.height);
      return sprite;
    });
    const [gauche, droite] = duo.sprites;
    gauche.x -= (droite.displayWidth + 32) / 2;
    droite.x += (gauche.displayWidth + 32) / 2;
    return duo;
  }

  avancer(distance) {
    const { barriereKiff, poney, cameras, conversationsPlaineVues } = this.scene;
    if (barriereKiff || poney.x >= -35 * ECHELLE || poney.x <= DECALAGE_COTE * ECHELLE) {
      this.distance = 0;
      return;
    }
    if (this.duo || distance <= 0) return;
    this.distance = Math.min(DISTANCE_ENTRE_DUOS, this.distance + distance);
    if (this.distance < DISTANCE_ENTRE_DUOS) return;
    const vue = cameras.main.worldView;
    const disponible = CONVERSATIONS_PLAINE.find(({ id, x, y }) =>
      !conversationsPlaineVues.has(id) && !Phaser.Geom.Intersects.RectangleToRectangle(vue,
        new Phaser.Geom.Rectangle(x * ECHELLE - 145, y * ECHELLE - 150, 290, 190)));
    if (disponible) this.duo = this.creerDuo(disponible);
  }

  proche() {
    if (!this.duo || this.scene.barriereKiff || this.active) return;
    const { poney } = this.scene;
    return Math.hypot(poney.x - this.duo.x, poney.y + PIEDS.bas - this.duo.y) < 125;
  }

  ecouter() {
    if (!this.proche()) return;
    const { poney, faune, hud, joystick, input, cameras, children } = this.scene;
    const camera = cameras.main;
    const animaux = [...faune.lapins, ...faune.oiseaux, ...faune.papillons].map(({ sprite }) => sprite);
    const commandes = children.list.filter(({ depth, scrollFactorX }) => depth >= 100 && scrollFactorX === 0);
    const caches = [...new Set([poney, ...animaux, ...commandes])]
      .filter((objet) => objet.visible && objet !== hud.cadre && objet !== hud.message);
    caches.forEach((objet) => objet.setVisible(false));
    joystick.lacher();
    poney.anims.stop();
    poney.setFrame(0);
    this.active = { indice: -1, caches, zoom: camera.zoom, commandesActives: input.enabled };
    this.duo.sprites.forEach((sprite) => sprite.setDepth(90));
    input.enabled = false;
    camera.stopFollow();
    this.suivante();
  }

  cadrer(grosPlan) {
    const { scale, cameras } = this.scene;
    const { width, height } = scale;
    const { sprites: [gauche, droite], y } = this.duo;
    const camera = cameras.main;
    const largeur = droite.getBounds().right - gauche.getBounds().left;
    const hauteur = Math.max(gauche.displayHeight, droite.displayHeight);
    const zoom = grosPlan ? Math.min(5, width / 145, height / 108)
      : Math.min(2.65, (width - 28) / largeur, height * .37 / hauteur);
    const centreX = grosPlan ? droite.x + 12 : (gauche.getBounds().left + droite.getBounds().right) / 2;
    camera.setZoom(zoom);
    camera.centerOn(centreX, y - height * (grosPlan ? .15 : .23) / zoom);
    camera.preRender();
  }

  suivante() {
    const { hud } = this.scene;
    const conversation = this.active;
    const replique = this.duo.repliques[++conversation.indice];
    hud.masquerRepliqueAncree();
    conversation.ticket?.destroy();
    conversation.ticket = null;
    if (!replique) {
      this.terminer();
      return;
    }
    const [voix, texte, duree = Math.max(1450, 1150 + texte.length * 44)] = replique;
    const grosPlan = voix === 'ticket';
    this.duo.sprites[0].setVisible(!grosPlan);
    conversation.voix = voix;
    conversation.reste = duree;
    this.cadrer(grosPlan);
    if (grosPlan) {
      conversation.ticket = this.scene.add.image(0, 0, 'paris-ticket-declaration').setDepth(91).setAngle(19);
      this.placerTicket();
    } else if (voix !== null) {
      hud.afficherRepliqueAncree(texte, this.duo.sprites[voix]);
    }
  }

  placerTicket() {
    const { ticket, reste } = this.active;
    const { sprite } = this.duo.lapin;
    const taille = Phaser.Math.Clamp((reste - 290) / 460, 0, 1);
    ticket.setPosition(sprite.x + sprite.displayWidth * (.35 + taille * .12),
      sprite.y - sprite.displayHeight * .24);
    ticket.setScale(24 / ticket.width * taille).setVisible(taille > 0);
  }

  retirerDuo() {
    this.duo?.sprites.forEach((sprite) => sprite.destroy());
    this.duo = null;
    this.distance = 0;
  }

  terminer() {
    const { poney, input, cameras, conversationsPlaineVues } = this.scene;
    const { caches, zoom, commandesActives } = this.active;
    conversationsPlaineVues.add(this.duo.id);
    this.retirerDuo();
    this.active = null;
    caches.forEach((objet) => { if (objet.active) objet.setVisible(true); });
    cameras.main.setZoom(zoom).startFollow(poney, true);
    cameras.main.preRender();
    input.enabled = commandesActives;
    this.scene.sauver(true);
  }

  actualiser(delta) {
    if (this.scene.barriereKiff && this.duo) this.retirerDuo();
    if (!this.duo) return;
    const { lapin } = this.duo;
    if (lapin) {
      const { sprite } = lapin;
      lapin.age += delta / 1000;
      const cadre = this.active?.voix === 'ticket' ? cadreMastication(lapin.age) : Math.floor(lapin.age * 2) % 2;
      this.scene.faune.afficher(lapin, cadre, sprite.x, sprite.y, this.active ? 90 : sprite.depth, 0);
    }
    if (!this.active) return;
    this.active.reste -= delta;
    if (this.active.ticket) this.placerTicket();
    if (this.active.reste <= 0) this.suivante();
  }
}
