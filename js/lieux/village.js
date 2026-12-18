// Plan du village de départ (taille en pixels dessinés)
//
//   Le village est organisé en "rangées", comme dans les anciens Pokémon :
//   - une rue principale au milieu (du château au pont)
//   - une ruelle devant chaque rangée de bâtiments : chaque porte donne dessus
//   - une petite place centrale avec une fontaine, au croisement
const CARTE_L = 400;
const CARTE_H = 600;
const CIEL = 80; // hauteur du ciel, en haut de la carte

// Tracé des chemins [x, y] (voir terrain.js)
const CHEMINS = [
  // Rue principale : du château à la place, puis jusqu'au pont et au-delà
  [[200, 176], [200, 324], [200, 470], [200, 572], [150, 610]],
  // Ruelle du haut : château et aérodrome
  [[62, 150], [62, 196], [130, 199], [200, 197], [272, 199], [344, 195], [344, 188]],
  // Ruelle du milieu : maison rose, place, magasin
  [[58, 326], [120, 323], [200, 324], [280, 323], [322, 326]],
  // Ruelle du bas : salle de danse, maison fleurie
  [[60, 468], [130, 466], [200, 466], [270, 466], [330, 469]]
];
const PLACE = [200, 324, 62, 38]; // [x, y, rayon x, rayon y]

// La statue reste dans le décor.
const STATUE = { x: 156, y: 256 };

function dessinerVillage(ctx, planche) {
  dessinerCiel(ctx);
  ctx.clearRect(0, CIEL, CARTE_L, CARTE_H - CIEL); // coupe l'arc-en-ciel à l'horizon

  dessinerRiviere(ctx, planche);

  // Étang, au bout de la ruelle du milieu
  ovale(ctx, '#b9a5c9', 362, 334, 31, 15);
  ovale(ctx, '#4fc3f0', 362, 334, 27, 12);
  ovale(ctx, '#a5e6ff', 354, 331, 9, 2);

  // Statue du poney ailé, sur la pelouse à gauche de la rue
  statue(ctx, STATUE.x, STATUE.y);

  dessinerPont(ctx, planche);
}

function dessinerCiel(ctx) {
  ['#79bdfa', '#8fcdfd', '#a9dcff', '#c8ebff'].forEach((c, i) => rect(ctx, c, 0, i * 20, CARTE_L, 20));

  // Arc-en-ciel
  ['#ff8fa8', '#ffc078', '#fff08a', '#9ee89a', '#8fc8ff', '#c3a0ff'].forEach((couleur, i) => {
    ctx.strokeStyle = couleur;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(285, 100, 82 - i * 3, Math.PI, Math.PI * 2);
    ctx.stroke();
  });

  // Montagnes
  for (let x = -20; x < CARTE_L; x += 55) {
    const sommet = 38 + ((x + 20) % 3) * 8;
    forme(ctx, '#8d9be0', [[x, CIEL], [x + 35, sommet], [x + 75, CIEL]]);
    forme(ctx, '#ffffff', [[x + 27, sommet + (CIEL - sommet) * 0.22], [x + 35, sommet],
      [x + 44, sommet + (CIEL - sommet) * 0.22]]);
  }

  nuage(ctx, 40, 22, 11);
  nuage(ctx, 130, 38, 8);
  nuage(ctx, 372, 20, 10);
}
