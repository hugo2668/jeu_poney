// Les endroits où le bouton d'action sert à quelque chose
// x et y : position sur la carte, en pixels dessinés (comme dans le village)
// Une zone devant la porte de chaque bâtiment en image
const INTERACTIONS = BATIMENTS.map(zonePorte);

function interactionVillage(poney) {
  return INTERACTIONS.find((i) => Phaser.Math.Distance.Between(
    poney.x, poney.y, i.x * ECHELLE, i.y * ECHELLE) <= i.rayon * ECHELLE);
}
