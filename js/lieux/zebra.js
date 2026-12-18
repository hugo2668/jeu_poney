// Coordonnées prises dans l’image de la boutique (1024 × 1536).
const ZEBRA = {
  sol: { gauche: 43, droite: 981, haut: 365, bas: 1500 },
  entree: { x: 512, y: 1420 },
  sortie: { action: 'sortir', libelle: 'Sortir de Zebra' },
  prise: { action: 'prendre', libelle: 'Prendre l’écharpe' },
  presentoir: { x: 512, y: 510 },
  portants: [{ x: 310, y: 790 }, { x: 714, y: 790 }, { x: 310, y: 1110 }, { x: 714, y: 1110 }],
  patrouilles: [
    { couleur: 'rose', vitesse: 248, trajet: [[118, 574], [118, 1300], [462, 1300], [462, 886], [118, 886]] },
    { couleur: 'teal', vitesse: 221, trajet: [[906, 1260], [906, 571], [562, 571], [562, 896], [906, 896]] }
  ],
  portee: 350,
  demiAngle: Math.PI / 5,
  dureeAlerte: 1250,
  dureeDetection: 1050
};

function empriseZebra({ x, y }, demiLargeur, profondeur) {
  return { gauche: x - demiLargeur, droite: x + demiLargeur, haut: y - profondeur, bas: y + 4 };
}

// Distance à la première face du rectangle rencontrée par le rayon.
function impactZebra(x, y, dx, dy, obstacle) {
  const vertical = Math.abs(dx) < 1e-8;
  const horizontal = Math.abs(dy) < 1e-8;
  if (vertical && (x < obstacle.gauche || x > obstacle.droite)) return Infinity;
  if (horizontal && (y < obstacle.haut || y > obstacle.bas)) return Infinity;
  const x1 = (obstacle.gauche - x) / dx, x2 = (obstacle.droite - x) / dx;
  const y1 = (obstacle.haut - y) / dy, y2 = (obstacle.bas - y) / dy;
  const entree = Math.max(0, vertical ? -Infinity : Math.min(x1, x2), horizontal ? -Infinity : Math.min(y1, y2));
  const sortie = Math.min(vertical ? Infinity : Math.max(x1, x2), horizontal ? Infinity : Math.max(y1, y2));
  return sortie < entree ? Infinity : entree;
}

function rayonZebra(x, y, dx, dy, obstacles) {
  const { gauche, droite, haut, bas } = ZEBRA.sol;
  const bordX = dx === 0 ? Infinity : ((dx > 0 ? droite : gauche) - x) / dx;
  const bordY = dy === 0 ? Infinity : ((dy > 0 ? bas : haut) - y) / dy;
  let distance = Math.min(ZEBRA.portee, bordX, bordY);
  for (const obstacle of obstacles) distance = Math.min(distance, impactZebra(x, y, dx, dy, obstacle));
  return distance;
}
