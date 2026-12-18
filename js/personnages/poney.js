// Blizzard Belliqueux en pixel art (il regarde à droite)
// . vide  O contour  B robe  C crinière  M mèche  Y oeil
const DESSIN_PONEY = [
  '...........O..O.....',
  '..........OBOOBO....',
  '.........CCCBBBO....',
  '........CCMCBBBBO...',
  '.......CCMCBBYBBBO..',
  '.......CMCBBBYBBBBO.',
  '......CCMCBBBBBBBBO.',
  '......CMCOBBBBOOOO..',
  '..CC..CCOBBBBO......',
  '.CMCCOOOBBBBBO......',
  'CCMCOBBBBBBBBO......',
  'CMCCOBBBBBBBBO......',
  'CMC.OBBBBBBBBO......',
  'CC..OBBOOOOBBO......',
  'C...OBBO..OBBO......',
  '....OCCO..OCCO......',
  '....OOOO..OOOO......'
];

function creerTexturePoney(scene) {
  const couleurs = { O: '#2b3a6b', B: '#bfe6ff', C: '#3f5fc4', M: '#e8f7ff', Y: '#1b1b3a' };
  const image = scene.textures.createCanvas('poney', 20, DESSIN_PONEY.length);
  const ctx = image.getContext();

  DESSIN_PONEY.forEach((ligne, y) => {
    [...ligne].forEach((lettre, x) => {
      if (lettre === '.') return;
      ctx.fillStyle = couleurs[lettre];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  image.refresh();
}
