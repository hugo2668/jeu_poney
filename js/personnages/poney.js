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
// Centre de l’œil visible dans chacune des quatre images de profil.
const YEUX_GALOP = [[102, 36], [101, 35], [103, 34], [102, 36]];

function ajouterLunettesCoeur(scene, poney = scene.poney) {
  const monde = scene.scene.get('monde');
  const portrait = poney.texture.key === 'heros';
  const cle = portrait ? 'plage-lunettesPortrait' : 'plage-lunettesProfil';
  const decor = poney.parentContainer;
  let lunettes;

  const actualiser = () => {
    const oeil = portrait ? [64, 86] : poney.texture.key === 'galop' ? YEUX_GALOP[poney.frame.name] : null;
    const equipees = monde.coffrePlageOuvert && monde.lunettesCoeurEquipees && poney.visible && Boolean(oeil);
    if (!equipees) {
      lunettes?.setVisible(false);
      return;
    }
    if (!lunettes) {
      if (!scene.textures.exists(cle)) return;
      lunettes = scene.add.image(0, 0, cle).setOrigin(portrait ? .41 : .51, portrait ? .53 : .49);
      if (decor) decor.add(lunettes);
    }
    lunettes.setVisible(true);
    const orientation = poney.flipX ? -1 : 1;
    const [x, y] = oeil;
    lunettes.setPosition(
      poney.x + (orientation * (x - poney.width / 2) + (0.5 - poney.originX) * poney.width) * poney.scaleX,
      poney.y + (y - poney.height * poney.originY) * poney.scaleY
    ).setDisplaySize((portrait ? 116 : 19) * poney.scaleX, (portrait ? 47 : 18) * poney.scaleY)
      .setFlipX(poney.flipX);
    if (lunettes.depth !== poney.depth + 0.00001) lunettes.setDepth(poney.depth + 0.00001);
    if (decor && decor.getIndex(lunettes) !== decor.getIndex(poney) + 1) decor.moveAbove(lunettes, poney);
  };
  actualiser();
  scene.events.on('postupdate', actualiser);
  scene.events.once('shutdown', () => scene.events.off('postupdate', actualiser));
}
