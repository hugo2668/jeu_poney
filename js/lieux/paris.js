// Les jonctions des rues se trouvent au centre des cases libres.
const PARIS = {
  plan: ['...G...', '.##.##.', '.......', '.#.###.', '...#...', '##...##', '...#...', '.#.#.#.', '...S...'],
  taille: 56, haut: 44,
  commerces: [
    { colonne: 1, ligne: 3, action: 'pachamama', libelle: 'Pachamama' },
    { colonne: 3, ligne: 4, action: 'louisVuitton', libelle: 'Louis Vuitton' },
    { colonne: 1, ligne: 7, action: 'beerStation', libelle: 'Beer Station' }
  ],
  parents: [
    { cle: 'tagada-d-amour', nom: 'Tagada d’Amour', vitesse: 83, trajet: [[0, 4], [2, 4], [2, 2], [0, 2]] },
    { cle: 'etalon-sage', nom: 'Étalon Sage', vitesse: 89, trajet: [[4, 6], [6, 6], [6, 8], [4, 8], [4, 4]] }
  ],
  prise: { action: 'prendre', libelle: 'Prendre le ticket' },
  sortie: { action: 'sortir', libelle: 'Retour à l’aérodrome' }
};
PARIS.colonnes = PARIS.plan[0].length;
PARIS.largeur = PARIS.colonnes * PARIS.taille;
PARIS.hauteur = PARIS.haut + PARIS.plan.length * PARIS.taille;

const DIRECTIONS_PARIS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function caseParis(colonne, ligne) {
  if (colonne < 0 || colonne >= PARIS.colonnes || ligne < 0 || ligne >= PARIS.plan.length ||
      PARIS.plan[ligne][colonne] === '#') return -1;
  return ligne * PARIS.colonnes + colonne;
}

function centreParis(caseRue) {
  return {
    x: (caseRue % PARIS.colonnes + 0.5) * PARIS.taille,
    y: PARIS.haut + (Math.floor(caseRue / PARIS.colonnes) + 0.5) * PARIS.taille
  };
}

function voisinParis(caseRue, dx, dy) {
  return caseParis(caseRue % PARIS.colonnes + dx, Math.floor(caseRue / PARIS.colonnes) + dy);
}

function premierPasParis(depart, arrivee) {
  const file = [depart];
  const premier = new Map([[depart, -1]]);
  for (let i = 0; i < file.length; i++) {
    const courant = file[i];
    if (courant === arrivee) return premier.get(courant);
    for (const [dx, dy] of DIRECTIONS_PARIS) {
      const suite = voisinParis(courant, dx, dy);
      if (suite < 0 || premier.has(suite)) continue;
      premier.set(suite, courant === depart ? suite : premier.get(courant));
      file.push(suite);
    }
  }
  return -1;
}

function regardParis(parent, bb) {
  const dx = bb.x - parent.x, dy = bb.y - parent.y;
  const horizontal = Math.abs(dy) < 3 && Math.abs(dx) > 2;
  const vertical = Math.abs(dx) < 3 && Math.abs(dy) > 2;
  if ((!horizontal && !vertical) || Math.abs(dx) + Math.abs(dy) > PARIS.taille * 4.5) return null;
  const x = horizontal ? Math.sign(dx) : 0;
  const y = horizontal ? 0 : Math.sign(dy);
  const c = Math.floor(parent.x / PARIS.taille);
  const l = Math.floor((parent.y - PARIS.haut) / PARIS.taille);
  const cibleC = Math.floor(bb.x / PARIS.taille);
  const cibleL = Math.floor((bb.y - PARIS.haut) / PARIS.taille);
  const distance = horizontal ? Math.abs(cibleC - c) : Math.abs(cibleL - l);
  for (let i = 1; i <= distance; i++) {
    if (caseParis(c + x * i, l + y * i) < 0) return null;
  }
  return [x, y];
}

function mobileParis(caseRue) {
  return { caseRue, cible: -1, dx: 0, dy: 1, ...centreParis(caseRue) };
}

function deplacerParis(mobile, cible, pas, demiTour) {
  if (mobile.cible >= 0 && demiTour && mobile.dx === -demiTour[0] && mobile.dy === -demiTour[1]) {
    [mobile.caseRue, mobile.cible] = [mobile.cible, mobile.caseRue];
  }
  if (mobile.cible < 0) mobile.cible = cible;
  if (mobile.cible < 0) return false;

  const but = centreParis(mobile.cible);
  const dx = but.x - mobile.x, dy = but.y - mobile.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 0.001) {
    mobile.dx = Math.sign(dx);
    mobile.dy = Math.sign(dy);
  }
  if (distance <= pas) {
    mobile.x = but.x;
    mobile.y = but.y;
    mobile.caseRue = mobile.cible;
    mobile.cible = -1;
  } else {
    mobile.x += dx * pas / distance;
    mobile.y += dy * pas / distance;
  }
  return true;
}
