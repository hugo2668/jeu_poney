// Herbe et chemins, composés à partir de assets/decor/tileset_village.png
// Les zones sont [x, y, largeur, hauteur] en pixels dans la planche.
// On prend seulement l'intérieur des tuiles : leur bord foncé se verrait.
const HERBES = [
  [41, 44, 92, 92], [199, 44, 94, 92], [361, 44, 92, 92], [518, 44, 92, 92], [678, 44, 92, 92]
];
const CHOIX_HERBE = [1, 1, 1, 0, 0, 2, 3, 4]; // les herbes unies reviennent plus souvent
const TERRE = [515, 232, 100, 32];            // milieu du chemin horizontal
const BORDURE = [515, 206, 100, 30];          // herbe qui déborde sur la terre
const BORD_TERRE = 14;                        // ligne de la limite dans BORDURE
const DEMI_CHEMIN = 28;                       // demi-largeur d'un chemin (pixels du jeu)

function chargerTerrain(scene) {
  if (!scene.textures.exists('terrain')) {
    scene.load.image('planche', 'assets/decor/tileset_village.png');
  }
}

// Prépare l'image du terrain, une seule fois
function creerTerrain(scene) {
  if (scene.textures.exists('terrain')) return;
  const image = scene.textures.createCanvas('terrain', (CARTE_L + CARTE_OUEST) * ECHELLE, (CARTE_H + MARGE_STATUE_SUD) * ECHELLE);
  dessinerTerrain(image.getContext(), scene.textures.get('planche').getSourceImage());
  image.refresh();
}

// Un morceau de la planche aux bords fondus, pour éviter les raccords
function pastille(planche, [x, y, l, h], fondu) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(planche, x, y, l, h, 0, 0, l, h);
  const image = ctx.getImageData(0, 0, l, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < l; i++) {
      const ax = Math.min(1, Math.min(i + 0.5, l - i - 0.5) / fondu);
      const ay = Math.min(1, Math.min(j + 0.5, h - j - 0.5) / fondu);
      image.data[(j * l + i) * 4 + 3] = 255 * ax * ay;
    }
  }
  ctx.putImageData(image, 0, 0);
  return c;
}

// Texture de terre qui se répète sans couture
function textureTerre(planche, taille) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5be8f';
  ctx.fillRect(0, 0, taille, taille);
  const morceau = pastille(planche, TERRE, 10);
  let graine = 5; // décalages au hasard, pour casser la répétition
  const hasard = (max) => {
    graine = (graine * 16807) % 2147483647;
    return graine % max;
  };
  for (let y = 0; y < taille; y += 16) {
    for (let x = hasard(64); x < taille + 64; x += 56 + hasard(24)) {
      const yy = y + hasard(8) - 4;
      // Dessiné aussi de l'autre côté pour que les bords se rejoignent
      [-taille, 0, taille].forEach((dx) => [-taille, 0, taille].forEach((dy) => {
        ctx.drawImage(morceau, x + dx, yy + dy);
      }));
    }
  }
  return ctx.getImageData(0, 0, taille, taille).data;
}

// Bande de bordure dont la fin rejoint le début
function bandeBordure(planche) {
  const [x, y, l, h] = BORDURE;
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(planche, x, y, l, h, 0, 0, l, h);
  const source = ctx.getImageData(0, 0, l, h).data;
  const fondu = 16;
  const largeur = l - fondu;
  const pixels = new Float32Array(largeur * h * 3);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < largeur; i++) {
      const t = i < fondu ? i / fondu : 1;
      for (let k = 0; k < 3; k++) {
        const debut = source[(j * l + i) * 4 + k];
        const fin = i < fondu ? source[(j * l + i + largeur) * 4 + k] : 0;
        pixels[(j * largeur + i) * 3 + k] = debut * t + fin * (1 - t);
      }
    }
  }
  return { pixels, largeur, hauteur: h };
}

// Pour chaque pixel : distance au bord du chemin le plus proche (négative = dedans)
function mesurerChemins(L, H) {
  const dist = new Float32Array(L * H).fill(1000);
  const long = new Float32Array(L * H); // avancée le long du bord
  const marge = DEMI_CHEMIN + 16;

  CHEMINS.forEach((points) => {
    let parcouru = 0;
    for (let n = 1; n < points.length; n++) {
      const [ax, ay] = [(points[n - 1][0] + CARTE_OUEST) * ECHELLE, points[n - 1][1] * ECHELLE];
      const [bx, by] = [(points[n][0] + CARTE_OUEST) * ECHELLE, points[n][1] * ECHELLE];
      const longueur = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / longueur;
      const uy = (by - ay) / longueur;
      const x1 = Math.max(0, Math.floor(Math.min(ax, bx) - marge));
      const x2 = Math.min(L, Math.ceil(Math.max(ax, bx) + marge));
      const y1 = Math.max(0, Math.floor(Math.min(ay, by) - marge));
      const y2 = Math.min(H, Math.ceil(Math.max(ay, by) + marge));
      for (let y = y1; y < y2; y++) {
        for (let x = x1; x < x2; x++) {
          const t = (x - ax) * ux + (y - ay) * uy;
          const c = Math.max(0, Math.min(longueur, t));
          const d = Math.hypot(x - ax - ux * c, y - ay - uy * c) - DEMI_CHEMIN;
          const i = y * L + x;
          if (d >= dist[i]) continue;
          dist[i] = d;
          // Aux extrémités arrondies, la bordure tourne avec le chemin
          const tour = t === c ? 0 : Math.atan2((x - ax) * uy - (y - ay) * ux, Math.abs(t - c));
          long[i] = parcouru + c + tour * DEMI_CHEMIN;
        }
      }
      parcouru += longueur;
    }
  });

  // La place centrale (une ellipse)
  const [cx, cy, rx, ry] = PLACE.map((v, i) => (v + (i === 0 ? CARTE_OUEST : 0)) * ECHELLE);
  for (let y = Math.floor(cy - ry - 16); y < cy + ry + 16; y++) {
    for (let x = Math.floor(cx - rx - 16); x < cx + rx + 16; x++) {
      const k = Math.hypot((x - cx) / rx, (y - cy) / ry);
      const d = k > 0 ? (k - 1) * Math.hypot(x - cx, y - cy) / k : -ry;
      const i = y * L + x;
      if (d >= dist[i]) continue;
      dist[i] = d;
      long[i] = (Math.atan2(y - cy, x - cx) / (Math.PI * 2) + 1) * 84 * 12;
    }
  }
  return { dist, long };
}

function piedsSurPlaceVillage(piedX, piedY) {
  const [cx, cy, rx, ry] = PLACE;
  return Math.hypot((piedX / ECHELLE - cx) / rx, ((piedY + PIEDS.bas) / ECHELLE - cy) / ry) <= 1;
}

function surfaceSabotsVillage(piedX, piedY) {
  const x = piedX / ECHELLE;
  const y = (piedY + PIEDS.bas) / ECHELLE;
  if (x >= PONT.gauche && x < PONT.droite && y >= PONT.y && y < PONT.y + PONT.hauteur) {
    return 'interieur'; // Repli pour le tablier en bois.
  }
  if (piedsSurPlaceVillage(piedX, piedY)) return 'terre';

  for (const chemin of CHEMINS) {
    for (let i = 1; i < chemin.length; i++) {
      const [ax, ay] = chemin[i - 1];
      const [bx, by] = chemin[i];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= DEMI_CHEMIN / ECHELLE) return 'terre';
    }
  }
  return 'herbe';
}

function dessinerTerrain(ctx, planche) {
  const L = ctx.canvas.width;
  const ouest = CARTE_OUEST * ECHELLE;
  // L'herbe se prolonge sous le cadrage de la statue, au-delà de la zone jouable.
  const H = ctx.canvas.height;

  // 1. L'herbe : des morceaux fondus les uns dans les autres
  ctx.fillStyle = '#94bb51';
  ctx.fillRect(0, 0, L, H);
  const herbes = HERBES.map((zone) => pastille(planche, zone, 20));
  let graine = 11; // hasard "fixe" : le même terrain à chaque partie
  const hasard = (max) => {
    graine = (graine * 16807) % 2147483647;
    return graine % max;
  };
  const parsemerHerbe = (gauche, droite) => {
    for (let y = CIEL * ECHELLE - 30; y < H; y += 60) {
      for (let x = gauche; x < droite; x += 60) {
        const morceau = herbes[CHOIX_HERBE[hasard(CHOIX_HERBE.length)]];
        ctx.save();
        ctx.translate(x + hasard(24) - 12 + morceau.width / 2, y + hasard(24) - 12);
        if (hasard(2)) ctx.scale(-1, 1); // un sur deux en miroir
        ctx.drawImage(morceau, -morceau.width / 2, 0);
        ctx.restore();
      }
    }
  };
  parsemerHerbe(ouest - Math.ceil(ouest / 60) * 60 - 30, ouest - 30);
  graine = 11;
  parsemerHerbe(ouest - 30, L);

  // 2. Les chemins et la place, pixel par pixel
  const T = 512;
  const terre = textureTerre(planche, T);
  const bande = bandeBordure(planche);
  const { dist, long } = mesurerChemins(L, H);
  const image = ctx.getImageData(0, 0, L, H);
  const px = image.data;
  const [cx, cy, rx, ry] = PLACE.map((v, i) => (v + (i === 0 ? CARTE_OUEST : 0)) * ECHELLE);
  const entre0et1 = (v) => Math.max(0, Math.min(1, v));

  for (let i = 0; i < L * H; i++) {
    const d = dist[i];
    if (d >= 13) continue; // loin des chemins : on garde l'herbe
    const x = i % L;
    const y = (i - x) / L;

    const ligne = Math.max(0, Math.min(bande.hauteur - 1, Math.round(BORD_TERRE - d)));
    const colonne = Math.floor(((long[i] % bande.largeur) + bande.largeur) % bande.largeur);
    const b = (ligne * bande.largeur + colonne) * 3;
    const s = ((y % T) * T + ((x - ouest) % T + T) % T) * 4;
    const surHerbe = entre0et1((13 - d) / 5);   // fondu côté herbe
    const dansTerre = entre0et1((-10 - d) / 6); // fondu côté terre

    // Assombrit le bord de la place centrale.
    const k = Math.hypot((x - cx) / rx, (y - cy) / ry);
    const ombre = k > 0.64 && k < 0.7 ? 0.95 : 1;

    for (let c = 0; c < 3; c++) {
      const bord = bande.pixels[b + c] * (1 - dansTerre) + terre[s + c] * ombre * dansTerre;
      px[i * 4 + c] = px[i * 4 + c] * (1 - surHerbe) + bord * surHerbe;
    }
  }
  ctx.putImageData(image, 0, 0);
}
