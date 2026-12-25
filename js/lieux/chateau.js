const LIBELLE_PIECE_SUIVANTE = 'Entrer dans la pièce suivante';

const TOUR = {
  largeur: 352, hauteur: 500,
  ordre: ['hall', 'couloir', 'couloir', 'couloir', 'brim', 'videur'],
  entree: { x: 176, y: 427 },
  devantPassage: { x: 176, y: 215 },
  devantPorteVideur: { x: 176, y: 257 },
  sortie: { x: 176, y: 468, rayon: 44, action: 'sortir', libelle: 'Retour au village' },
  fouras: { x: 176, y: 172, image: 'pere-fouras', echelle: 0.49, rayon: 63, action: 'enigme', libelle: 'Parler au Père Fouras' },
  passageSuivant: { x: 176, y: 151, rayon: 65, action: 'suivante', libelle: LIBELLE_PIECE_SUIVANTE },
  retour: { x: 176, y: 468, rayon: 46, action: 'precedente', libelle: 'Revenir à la pièce précédente' },
  brim: { x: 230, y: 279, image: 'brim-brim-patapoum', echelle: 0.43, rayon: 57, action: 'brim', libelle: 'Parler à Brim Brim Patapoum' },
  porteVideur: { x: 176, y: 221, rayon: 54, action: 'suivante', libelle: LIBELLE_PIECE_SUIVANTE },
  videur: { x: 176, y: 218, image: 'videur', echelle: 0.45, rayon: 61, action: 'videur', libelle: 'Parler au Videur du Pachamama' },
  coeur: { x: 176, y: 130, rayon: 48, action: 'coeur', libelle: 'Récupérer ton cœur', appuiComplet: true },
  passage: { gauche: 126, droite: 226, haut: 198, bas: 229 },
  cordon: { haut: 172, bas: 190 }
};

const VISITE_APRES_QUETE = {
  fouras: { ...TOUR.fouras, action: 'visite-fouras' },
  brim: { ...TOUR.brim, rayon: 42, action: 'visite-brim' },
  videur: { ...TOUR.videur, x: TOUR.videur.x - 65, action: 'visite-videur' }
};

function dessinerChateau(g, cadre, { piece, passageOuvert, videurDistrait }) {
  const { gauche, droite, haut, bas } = TOUR.passage;
  const largeur = cadre.droite - cadre.gauche;
  g.clear();

  g.fillStyle(0x977388).fillRect(cadre.gauche, cadre.haut, largeur, 109 - cadre.haut);
  const premiereRangee = 22 + Math.floor((cadre.haut - 22) / 17) * 17;
  for (let y = premiereRangee; y < 104; y += 17) {
    const decalage = Math.abs(y % 2) * 22;
    const premierePierre = decalage + Math.floor((cadre.gauche - decalage) / 45) * 45;
    for (let x = premierePierre; x < cadre.droite; x += 45) {
      g.fillStyle((x + y) % 3 === 0 ? 0xa98391 : 0x88667f).fillRect(x, y, 42, 15);
    }
  }
  g.fillStyle(0xc295a2).fillRect(cadre.gauche, 101, largeur, 8);
  g.fillStyle(0x997d97).fillRect(cadre.gauche, 109, largeur, cadre.bas - 109);
  const premiereDalle = Math.floor((cadre.gauche - 22) / 28);
  for (let ligne = 0; 110 + ligne * 24 < cadre.bas; ligne++) {
    for (let colonne = premiereDalle; 22 + colonne * 28 < cadre.droite; colonne++) {
      const clair = (ligne + colonne) % 2 === 0;
      g.fillStyle(clair ? 0xc7a6b1 : 0xba98a7)
        .fillRect(22 + colonne * 28, 110 + ligne * 24, 27, 23);
    }
  }
  // La bordure marque la limite du couloir, dans le même dallage que les marges.
  g.fillStyle(0x674b72, 0.55)
    .fillRect(cadre.gauche, 109, 20 - cadre.gauche, 359)
    .fillRect(332, 109, cadre.droite - 332, 359)
    .fillRect(cadre.gauche, 468, largeur, cadre.bas - 468);
  g.fillStyle(0x90708a).fillRect(20, 109, 4, 359).fillRect(328, 109, 4, 359)
    .fillRect(20, 464, 110, 4).fillRect(222, 464, 110, 4);

  const debutTapis = piece === 'brim' ? bas : piece === 'videur' ? TOUR.cordon.bas : 141;
  const hauteurTapis = 471 - debutTapis;
  g.fillStyle(0x754669).fillRect(128, debutTapis, 96, hauteurTapis);
  g.fillStyle(piece === 'videur' ? 0xa93e59 : 0xb55976).fillRect(134, debutTapis, 84, hauteurTapis);
  g.fillStyle(0xe2a57d).fillRect(137, debutTapis, 2, hauteurTapis)
    .fillRect(213, debutTapis, 2, hauteurTapis);

  // Vitraux et torches du mur du fond.
  for (const x of [57, 256]) {
    g.fillStyle(0x4f3658).fillRect(x, 39, 39, 55).fillRect(x + 7, 33, 25, 8);
    g.fillStyle(0x83aac4).fillRect(x + 5, 45, 29, 43).fillRect(x + 12, 38, 15, 8);
    g.fillStyle(0xd8c3d5).fillRect(x + 17, 38, 5, 50).fillRect(x + 5, 63, 29, 4);
  }
  for (const x of [34, 318]) {
    g.fillStyle(0xe7a36e, 0.35).fillCircle(x, 83, 14);
    g.fillStyle(0xc88a53).fillRect(x - 3, 86, 6, 13);
    g.fillStyle(0xffa355).fillRect(x - 5, 77, 10, 12);
    g.fillStyle(0xffe6a2).fillRect(x - 2, 74, 4, 12);
  }

  // Les marches visibles en bas mènent à la sortie ou à l'étage inférieur.
  g.fillStyle(0x52394e).fillRect(130, 468, 92, 21);
  for (let y = 468; y < 487; y += 6) {
    g.fillStyle(0xc19295).fillRect(134, y, 84, 3);
  }
  if (piece === 'hall') {
    g.fillStyle(0x4e344c).fillRect(120, 47, 112, 95);
    for (let y = 50; y < 136; y += 10) {
      g.fillStyle(0xa37d87).fillRect(128, y, 96, 7);
      g.fillStyle(0xd8aeb0).fillRect(128, y + 6, 96, 2);
    }
    g.fillStyle(0x6b485f).fillRect(120, 49, 8, 92).fillRect(224, 49, 8, 92);
  } else if (piece === 'couloir') {
    g.fillStyle(0x5f425d).fillRect(122, 78, 108, 72).fillRect(132, 68, 88, 10);
    g.fillStyle(0x3d2b48).fillRect(132, 84, 88, 60).fillRect(140, 75, 72, 9);
    g.fillStyle(0x8c687f).fillRect(132, 133, 88, 11);
    g.fillStyle(0xc89989).fillRect(128, 144, 96, 5);
  } else if (piece === 'brim') {
    g.fillStyle(0x6e4d69).fillRect(14, haut, gauche - 14, bas - haut)
      .fillRect(droite, haut, 338 - droite, bas - haut);
    g.fillStyle(0xb892a3).fillRect(14, haut, gauche - 14, 7)
      .fillRect(droite, haut, 338 - droite, 7);
    g.fillStyle(0x4f354a).fillRect(gauche, haut - 28, droite - gauche, 59)
      .fillRect(gauche + 12, haut - 37, droite - gauche - 24, 10);
    if (!passageOuvert) {
      g.fillStyle(0x995769).fillRect(gauche + 7, haut - 22, 41, 47)
        .fillRect(droite - 48, haut - 22, 41, 47);
      g.fillStyle(0xe8bd78).fillRect(165, haut + 3, 6, 6).fillRect(181, haut + 3, 6, 6);
    } else {
      g.fillStyle(0x6c4b67).fillRect(gauche + 9, haut + 9, droite - gauche - 18, 18);
      g.fillStyle(0xe6b587).fillRect(gauche, bas - 4, droite - gauche, 4);
    }
  } else {
    const cordon = TOUR.cordon;
    g.fillStyle(0x6e4d69).fillRect(14, cordon.haut, gauche - 14, cordon.bas - cordon.haut)
      .fillRect(droite, cordon.haut, 338 - droite, cordon.bas - cordon.haut);
    g.fillStyle(0xb892a3).fillRect(14, cordon.haut, gauche - 14, 4)
      .fillRect(droite, cordon.haut, 338 - droite, 4);
    if (!videurDistrait) {
      g.lineStyle(6, 0x9e365a).beginPath();
      g.moveTo(gauche + 2, cordon.haut + 2).lineTo(gauche + 26, cordon.haut + 11)
        .lineTo(droite - 26, cordon.haut + 11).lineTo(droite - 2, cordon.haut + 2).strokePath();
    }
    for (const x of [gauche, droite]) {
      g.fillStyle(0x99654c).fillRect(x - 3, cordon.haut, 6, 17);
      g.fillStyle(0xf0bc70).fillRect(x - 5, cordon.haut - 3, 10, 6)
        .fillRect(x - 6, cordon.bas - 3, 12, 4);
    }
  }
}

function dessinerCoeurTour(scene) {
  const g = scene.add.graphics().setPosition(TOUR.coeur.x, TOUR.coeur.y).setDepth(TOUR.coeur.y);
  g.fillStyle(0x713951).fillRect(-26, -8, 52, 12);
  g.fillStyle(0xdeb180).fillRect(-23, -11, 46, 7);
  g.fillStyle(0xfee1a3, 0.5).fillCircle(0, -34, 29);
  const coeur = [[-20, -43], [-14, -49], [-6, -49], [0, -44], [6, -49], [14, -49],
    [20, -43], [20, -33], [0, -15], [-20, -33]];
  g.fillStyle(0xd5456c).lineStyle(3, 0x73334f).beginPath();
  g.moveTo(...coeur[0]);
  coeur.slice(1).forEach(([x, y]) => g.lineTo(x, y));
  g.closePath().fillPath().strokePath();
  g.fillStyle(0xffb9be).fillRect(-14, -43, 6, 4).fillRect(-16, -39, 4, 4);
  return g;
}
