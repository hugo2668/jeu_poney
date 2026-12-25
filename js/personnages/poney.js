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
function ajouterLunettesCoeur(scene) {
  const monde = scene.scene.get('monde');
  const poney = scene.poney;
  const lunettes = scene.add.image(0, 0, 'plage-lunettesCoeur').setVisible(false);
  const decor = poney.parentContainer;
  if (decor) decor.add(lunettes);

  const actualiser = () => {
    const equipees = monde.lunettesCoeurEquipees && poney.visible;
    lunettes.setVisible(equipees);
    if (!equipees) return;
    const orientation = poney.flipX ? -1 : 1;
    lunettes.setPosition(
      poney.x + orientation * (103 - poney.width * poney.originX) * poney.scaleX,
      poney.y + (33 - poney.height * poney.originY) * poney.scaleY
    ).setDisplaySize(30 * poney.scaleX, 15 * poney.scaleY).setFlipX(poney.flipX);
    if (lunettes.depth !== poney.depth + 0.00001) lunettes.setDepth(poney.depth + 0.00001);
    if (decor && decor.getIndex(lunettes) !== decor.getIndex(poney) + 1) decor.moveAbove(lunettes, poney);
  };
  actualiser();
  scene.events.on('postupdate', actualiser);
  scene.events.once('shutdown', () => scene.events.off('postupdate', actualiser));
}
