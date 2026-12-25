// Même tracé que sur le plan du village, en pixels dessinés.
const TRACE_RIVIERE = [[-CARTE_OUEST, 492], [-570, 504], [-450, 490], [-320, 505], [-160, 492],
  [-100, 495], [-60, 500], [-10, 505], [90, 530], [200, 520], [300, 545], [410, 525]];
const PONT = { x: 175, y: 496, largeur: 50, hauteur: 51, gauche: 183, droite: 217 };

// Ces limites servent à dessiner l'eau et à tester la collision des pieds.
function calculerBergeRiviere(x) {
  const fin = TRACE_RIVIERE.findIndex(([bordX]) => bordX > x);
  const [ax, ay] = TRACE_RIVIERE[fin - 1];
  const [bx, by] = TRACE_RIVIERE[fin];
  const milieu = ay + (by - ay) * (x - ax) / (bx - ax);
  return {
    haut: Math.round(milieu - 15 + 1.5 * Math.sin(x / 11) + Math.sin(x / 4)),
    bas: Math.round(milieu + 15 + 1.5 * Math.sin((x + 15) / 15) + Math.sin(x / 5))
  };
}
const BERGES_RIVIERE = Array.from({ length: CARTE_L }, (_, x) => calculerBergeRiviere(x));
const BERGES_COMPLETES = Array.from({ length: CARTE_OUEST }, (_, x) =>
  calculerBergeRiviere(x - CARTE_OUEST)).concat(BERGES_RIVIERE);
const HAUT_RIVIERE = Math.min(...BERGES_COMPLETES.map(({ haut }) => haut));
const BAS_RIVIERE = Math.max(...BERGES_COMPLETES.map(({ bas }) => bas));

function piedsDansRiviere(px, py) {
  const haut = (py + PIEDS.haut) / ECHELLE;
  const bas = (py + PIEDS.bas) / ECHELLE;
  if (bas <= HAUT_RIVIERE || haut >= BAS_RIVIERE) return false;

  const gauche = Math.max(-CARTE_OUEST, Math.floor((px - PIEDS.demiLargeur) / ECHELLE));
  const droite = Math.min(CARTE_L, Math.ceil((px + PIEDS.demiLargeur) / ECHELLE));
  for (let x = gauche; x < droite; x++) {
    const surTablier = x >= PONT.gauche && x < PONT.droite && haut >= PONT.y && bas <= PONT.y + PONT.hauteur;
    const berge = BERGES_COMPLETES[x + CARTE_OUEST];
    if (!surTablier && bas > berge.haut && haut < berge.bas) return true;
  }
  return false;
}

function dessinerRiviere(ctx, planche) {
  // Texture prise au milieu d'une tuile d'eau, loin de ses bords.
  const eau = document.createElement('canvas');
  eau.width = 24;
  eau.height = 26;
  const source = eau.getContext('2d');
  source.drawImage(planche, 365, 817, 54, 60, 0, 0, eau.width, eau.height);
  const texture = source.getImageData(0, 0, eau.width, eau.height).data;

  const hautDessin = HAUT_RIVIERE - 4;
  const image = ctx.createImageData(BERGES_COMPLETES.length, BAS_RIVIERE - hautDessin + 4);
  const pixels = image.data;
  const bordHerbe = [102, 141, 69];
  const riveClair = [154, 137, 94];
  const riveFonce = [119, 105, 75];

  BERGES_COMPLETES.forEach(({ haut, bas }, index) => {
    const x = index - CARTE_OUEST;
    for (let y = haut - 4; y < bas + 4; y++) {
      const distance = Math.min(y - haut, bas - 1 - y);
      const i = ((y - hautDessin) * image.width + index) * 4;
      const grain = ((x * 19 + y * 13 + x * y) % 17 + 17) % 17;
      if (distance < 0) {
        const rive = distance === -1 ? riveFonce : distance === -2 ? riveClair : bordHerbe;
        pixels[i] = rive[0] + grain - 8;
        pixels[i + 1] = rive[1] + grain - 8;
        pixels[i + 2] = rive[2] + grain - 8;
        pixels[i + 3] = distance === -4 ? 45 + grain * 8 : distance === -3 ? 210 : 255;
      } else {
        // Retourne les bandes de texture l'une sur deux pour fondre leurs raccords.
        const motif = (x % eau.width + eau.width) % eau.width;
        const colonne = Math.floor(x / eau.width) % 2 ? eau.width - 1 - motif : motif;
        const ligne = Math.min(eau.height - 1, y - haut);
        const s = (ligne * eau.width + colonne) * 4;
        const refletBerge = Math.max(0, 3 - distance);
        pixels[i] = texture[s] + refletBerge * 14;
        pixels[i + 1] = texture[s + 1] + refletBerge * 13;
        pixels[i + 2] = texture[s + 2] + refletBerge * 9;
        pixels[i + 3] = 255;
      }
    }
  });

  // Compose sur du transparent pour que la frange herbeuse se fonde avec le terrain.
  const bande = document.createElement('canvas');
  bande.width = image.width;
  bande.height = image.height;
  bande.getContext('2d').putImageData(image, 0, 0);
  ctx.drawImage(bande, -CARTE_OUEST, hautDessin);

  for (let x = 8; x < CARTE_L - 8; x += 13 + x % 11) {
    const y = BERGES_RIVIERE[x].haut + 6 + (x * 7) % 16;
    rect(ctx, 'rgba(175,233,230,0.46)', x, y, 3 + x % 5, 1);
    if (x % 3 === 0) rect(ctx, 'rgba(36,112,154,0.32)', x + 2, y + 2, 3, 1);
  }
}

function dessinerPont(ctx, planche) {
  const bois = document.createElement('canvas');
  bois.width = 166;
  bois.height = 125;
  bois.getContext('2d').drawImage(planche, 913, 766, bois.width, bois.height, 0, 0, bois.width, bois.height);
  nettoyer(bois);
  ctx.drawImage(bois, PONT.x, PONT.y, PONT.largeur, PONT.hauteur);
}
