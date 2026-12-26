// Fiche du héros, affichée par-dessus le village
class SceneFiche extends Phaser.Scene {
  constructor() {
    super('fiche');
  }

  create() {
    const L = this.scale.width;
    const H = this.scale.height;
    const monde = this.scene.get('monde');
    const sure = margesSures(this);
    const largeur = Math.min(L - sure.gauche - sure.droite - 30, 360);
    const lignes = this.add.text(-largeur / 2 + 20, 215, FICHE_HEROS.lignes, {
      fontFamily: 'Arial', fontSize: '15px', color: '#2b3a6b', lineSpacing: 6,
      wordWrap: { width: largeur - 40 }
    });
    // Le panneau s'agrandit si les boutons débloqués prennent la place du texte.
    const boutonsDebloques = [monde.galopEtoileDebloque, monde.coffrePlageOuvert].filter(Boolean).length;
    const hauteurDisponible = H - sure.haut - sure.bas - 22;
    const hauteurInitiale = Math.max(500, lignes.y + lignes.height + 14 + 55 * boutonsDebloques + 69);
    // Sur les écrans courts, récupérer de la place sur le portrait avant de réduire le texte.
    const reductionPortrait = Phaser.Math.Clamp(hauteurInitiale - hauteurDisponible, 0, 68);
    lignes.y -= reductionPortrait;
    const hauteur = hauteurInitiale - reductionPortrait;
    const echelle = Math.min(1, hauteurDisponible / hauteur);
    const panneau = this.add.container((L + sure.gauche - sure.droite) / 2,
      (H + sure.haut - sure.bas - hauteur * echelle) / 2).setScale(echelle);

    // Fond assombri et panneau
    this.add.rectangle(0, 0, L, H, 0x1b1b3a, 0.7).setOrigin(0).setDepth(-1);
    panneau.add(this.add.rectangle(0, hauteur / 2, largeur, hauteur, 0xf8efff)
      .setStrokeStyle(5, 0x8e5bd1));

    // Le poney grossit (effet de zoom)
    this.textures.get('heros').setFilter(Phaser.Textures.FilterMode.LINEAR); // image lisse
    const heros = this.add.image(0, 90 - reductionPortrait / 2, 'heros');
    panneau.add(heros);
    const taille = (150 - reductionPortrait) / heros.height;
    heros.setScale(taille * 0.4);
    this.tweens.add({ targets: heros, scale: taille, duration: 350, ease: 'Back.easeOut' });
    if (monde.coffrePlageOuvert) ajouterLunettesCoeur(this, heros);

    panneau.add(this.add.text(0, 185 - reductionPortrait, FICHE_HEROS.nom, {
      fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#6b3f9a'
    }).setOrigin(0.5));

    panneau.add(lignes);

    const bouton = (y, largeurBouton, libelle, action) => {
      const fond = this.add.rectangle(0, y, largeurBouton, 46, 0x7242b0).setInteractive();
      const texte = this.add.text(0, y, libelle, {
        fontFamily: 'Arial', fontSize: '18px', color: '#ffffff'
      }).setOrigin(0.5);
      panneau.add([fond, texte]);
      let doigt;
      fond.on('pointerdown', (p) => { doigt = p.id; });
      fond.on('pointerout', () => { doigt = undefined; });
      fond.on('pointerup', (p) => {
        if (p.id !== doigt) return;
        doigt = undefined;
        audioJeu.jouerClic();
        action(texte);
      });
    };
    if (monde.galopEtoileDebloque) {
      const libelle = () => `Galop étoilé — ${monde.galopEtoileActif ? 'activé' : 'désactivé'}`;
      bouton(hauteur - 94, largeur - 40, libelle(), (texte) => {
        monde.reglerGalopEtoile(!monde.galopEtoileActif);
        texte.setText(libelle());
      });
    }
    if (monde.coffrePlageOuvert) {
      const libelle = () => monde.lunettesCoeurEquipees ? 'Retirer les lunettes' : 'Équiper les lunettes';
      bouton(hauteur - (monde.galopEtoileDebloque ? 149 : 94), largeur - 40, libelle(), (texte) => {
        monde.reglerLunettesCoeur(!monde.lunettesCoeurEquipees);
        texte.setText(libelle());
      });
    }
    bouton(hauteur - 38, 150, 'Fermer', () => {
      this.scene.resume('monde');
      this.scene.stop();
    });

    // Si la taille de l'écran change, on redessine la fiche
    const redessiner = () => this.scene.restart();
    this.scale.on('resize', redessiner);
    this.events.once('shutdown', () => this.scale.off('resize', redessiner));
  }
}
