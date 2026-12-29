// Cadre et boutons communs à la pause et à l'objectif.
function creerPanneau(scene, { titre, message, boutons, contenu, colonnes = 1, appuiComplet = false, boutonsEnBas = false }) {
  const ombre = !boutonsEnBas && scene.add.rectangle(0, 0, 1, 1, 0x291b3e, 0.48).setOrigin(0);
  const cadre = scene.add.graphics();
  const fleur = !boutonsEnBas && scene.add.image(0, 0, 'decor_buisson_rose').setDisplaySize(32, 28);
  const entete = !boutonsEnBas && scene.add.text(0, 0, titre, {
    fontFamily: 'Georgia', fontSize: '28px', fontStyle: 'bold', color: '#442956'
  }).setOrigin(0, 0.5);
  const texte = message && scene.add.text(0, 0, message, {
    fontFamily: 'Arial', color: '#34273f'
  });

  let fermeture = false;
  const commandes = boutons.map(({ libelle, action, resterOuvert }) => {
    const zone = scene.add.zone(0, 0, 1, 1).setInteractive({ useHandCursor: true });
    const fond = scene.add.rectangle(0, 0, 1, 1, 0xf0dff3).setOrigin(0);
    const etiquette = scene.add.text(0, 0, libelle, {
      fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#34273f'
    }).setOrigin(0.5);
    let doigt;
    const relacher = () => {
      doigt = undefined;
      fond.setFillStyle(0xf0dff3);
    };
    zone.on('pointerdown', (p) => {
      if (fermeture || doigt !== undefined) return;
      doigt = p.id;
      fond.setFillStyle(0xe1c7eb);
    });
    zone.on('pointerout', (p) => { if (doigt === p.id) relacher(); });
    zone.on('pointerup', (p) => {
      const valider = !fermeture && (!appuiComplet || doigt === p.id);
      if (doigt === p.id) relacher();
      if (!valider) return;
      fermeture = !resterOuvert;
      audioJeu.jouerClic();
      const resultat = action();
      // Une transition dont le chargement a échoué a laissé ce panneau ouvert.
      if (resultat?.then) resultat.then((reussi) => {
        if (reussi === false) fermeture = false;
      });
    });
    return { zone, fond, etiquette, relacher };
  });
  const relacherTout = () => commandes.forEach(({ relacher }) => relacher());
  const canvas = scene.sys.game.canvas;
  scene.input.on('pointerupoutside', relacherTout);
  scene.input.on('gameout', relacherTout);
  canvas.addEventListener('touchcancel', relacherTout, true);
  canvas.addEventListener('pointercancel', relacherTout, true);

  const placer = ({ width, height }) => {
    const sure = margesSures(scene);
    const hauteurUtile = height - sure.haut - sure.bas;
    const largeurUtile = width - sure.gauche - sure.droite;
    const largeur = Math.min(largeurUtile - 26, 364);
    const x = sure.gauche + Math.floor((largeurUtile - largeur) / 2);
    const compact = hauteurUtile < 460;
    const marge = compact ? 16 : 22;
    const hauteurEntete = compact ? 42 : 51;
    const hauteurBouton = compact ? 46 : 52;
    const espace = compact ? 8 : 10;
    const largeurInterieure = largeur - 2 * marge;
    const lignes = Math.ceil(commandes.length / colonnes);
    const hauteurCommandes = lignes * (hauteurBouton + espace) - espace;
    const largeurBouton = (largeurInterieure - (colonnes - 1) * espace) / colonnes;
    const hauteurContenu = contenu ? (compact ? 70 : 100) : 0;
    const hauteurSansTexte = 2 * marge + hauteurEntete + hauteurCommandes + hauteurContenu;
    let hauteur = hauteurSansTexte;
    if (texte) {
      let police = 17;
      texte.setWordWrapWidth(largeurInterieure).setLineSpacing(compact ? 2 : 5);
      texte.setFontSize(police);
      while (police > 14 && hauteurSansTexte + texte.height + marge > hauteurUtile - 24) {
        texte.setFontSize(--police);
      }
      hauteur += texte.height + marge;
    }
    const y = sure.haut + Math.max(8, Math.floor((hauteurUtile - hauteur) / 2));
    const gauche = x + marge;
    const ligneTitre = y + marge + 16;
    const debutContenu = y + marge + hauteurEntete;

    cadre.clear();
    if (boutonsEnBas) {
      placerBoutons(height - sure.bas - 12 - hauteurCommandes);
      return;
    }

    ombre.setSize(width, height);
    cadre.fillStyle(0x241632, 0.55).fillRect(x + 5, y + 7, largeur - 2, hauteur - 2);
    // Deux rectangles croisés découpent les coins en marches de quatre pixels.
    cadre.fillStyle(0x442956).fillRect(x + 4, y, largeur - 8, hauteur)
      .fillRect(x, y + 4, largeur, hauteur - 8);
    cadre.fillStyle(0xcfabdc).fillRect(x + 4, y + 4, largeur - 8, hauteur - 8);
    cadre.fillStyle(0xfff5dc).fillRect(x + 8, y + 8, largeur - 16, hauteur - 16);
    cadre.fillStyle(0xdeac80).fillRect(gauche, debutContenu - 10, largeurInterieure, 2);
    fleur.setPosition(gauche + 16, ligneTitre);
    entete.setFontSize(28);
    if (entete.width > largeurInterieure - 42) {
      entete.setFontSize(Math.floor(28 * (largeurInterieure - 42) / entete.width));
    }
    entete.setPosition(gauche + 42, ligneTitre);
    if (texte) texte.setPosition(gauche, debutContenu + hauteurContenu);
    contenu?.(gauche, debutContenu, largeurInterieure, hauteurContenu);

    placerBoutons(y + hauteur - marge - hauteurCommandes);

    function placerBoutons(premierBouton) {
      commandes.forEach(({ zone, fond, etiquette }, i) => {
        const haut = premierBouton + Math.floor(i / colonnes) * (hauteurBouton + espace);
        const bord = gauche + (i % colonnes) * (largeurBouton + espace);
        cadre.fillStyle(0x442956).fillRect(bord, haut, largeurBouton, hauteurBouton);
        fond.setPosition(bord + 3, haut + 3).setSize(largeurBouton - 6, hauteurBouton - 8);
        zone.setSize(largeurBouton, hauteurBouton)
          .setPosition(bord + largeurBouton / 2, haut + hauteurBouton / 2);
        etiquette.setPosition(zone.x, zone.y - 1);
      });
    }
  };

  placer(scene.scale);
  scene.scale.on('resize', placer);
  scene.events.once('shutdown', () => {
    scene.scale.off('resize', placer);
    scene.input.off('pointerupoutside', relacherTout);
    scene.input.off('gameout', relacherTout);
    canvas.removeEventListener('touchcancel', relacherTout, true);
    canvas.removeEventListener('pointercancel', relacherTout, true);
  });

  return (nouveauMessage, libelles) => {
    texte.setText(nouveauMessage);
    libelles.forEach((libelle, i) => commandes[i].etiquette.setText(libelle));
    placer(scene.scale);
  };
}
