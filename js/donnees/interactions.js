// Les endroits où le bouton d'action sert à quelque chose
// x et y : position sur la carte, en pixels dessinés (comme dans le village)
// Une zone devant la porte de chaque bâtiment en image
const INTERACTIONS = [...BATIMENTS.map(zonePorte), INTERACTION_STATUE, INTERACTION_FER_GRAVE];

function interactionVillage(poney, ferGraveRecupere) {
  return INTERACTIONS.find((i) => (!ferGraveRecupere || i !== INTERACTION_FER_GRAVE) && Phaser.Math.Distance.Between(
    poney.x, poney.y, i.x * ECHELLE, i.y * ECHELLE) <= i.rayon * ECHELLE);
}
