// Motifs en pixels, partagés par le village et le vol en Cessna.
const MOTIFS_DORES = {
  plume: [
    '......#++', '....##++#', '...##+###', '..##+###.', '..#+###..',
    '.#+####..', '.+####...', '.+##.....', '+........'
  ],
  coupe: [
    '.#######.', '##+++####', '#.#+++#.#', '#.#+++#.#', '.##+++##.',
    '...#+#...', '....+....', '...#+#...', '..#####+.'
  ],
  fer: [
    '###...###', '#+#...#+#', '###...###', '#+#...#+#', '###...###',
    '.##...##.', '.###+###.', '..#+#+#..', '...###...'
  ],
  etoile: [
    '....#....', '....+....', '....+....', '...+++...', '#+++++++#',
    '...+++...', '....+....', '....+....', '....#....'
  ]
};

function dessinerMotifDore(ctx, motif, acquis, x = 0, y = 0, taille = 1) {
  const lignes = MOTIFS_DORES[motif];
  const plein = (colonne, ligne) => Boolean(lignes[ligne]?.[colonne] && lignes[ligne][colonne] !== '.');
  lignes.forEach((ligne, j) => [...ligne].forEach((pixel, i) => {
    if (pixel === '.') return;
    const bord = !plein(i - 1, j) || !plein(i + 1, j) || !plein(i, j - 1) || !plein(i, j + 1);
    if (!acquis && !bord) return;
    ctx.fillStyle = acquis ? (bord ? '#a55a24' : pixel === '+' ? '#fff3a2' : '#ffc746') : '#765769';
    ctx.fillRect(x + i * taille, y + j * taille, taille, taille);
  }));
}

function textureMotifDore(scene, motif, acquis = true) {
  const cle = `motif-${motif}-${acquis ? 'or' : 'creux'}`;
  if (!scene.textures.exists(cle)) {
    const texture = scene.textures.createCanvas(cle, 9, 9);
    dessinerMotifDore(texture.getContext(), motif, acquis);
    texture.refresh();
  }
  return cle;
}
