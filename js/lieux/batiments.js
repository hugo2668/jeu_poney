// Maisons, tour et statue
function fenetre(ctx, x, y) {
  rect(ctx, '#6b3f7a', x - 3, y - 4, 7, 9);
  rect(ctx, '#ffe58a', x - 2, y - 3, 5, 7);
  rect(ctx, '#6b3f7a', x, y - 3, 1, 7);
}

function porte(ctx, x, y, couleur) {
  ovale(ctx, couleur, x, y - 12, 7, 7);
  rect(ctx, couleur, x - 7, y - 12, 14, 12);
  rect(ctx, '#ffd95a', x + 3, y - 7, 2, 2);
}

// x, y = milieu du bas de la maison
function maison(ctx, x, y, toit, ombre) {
  ovale(ctx, 'rgba(60,60,90,0.2)', x, y, 36, 6);
  rect(ctx, '#8a5a6a', x + 14, y - 62, 8, 16);
  rect(ctx, '#7a4a5a', x - 27, y - 31, 54, 31);
  rect(ctx, '#fff0d8', x - 26, y - 30, 52, 29);
  [-26, -10, 8, 24].forEach((dx) => rect(ctx, '#b5655f', x + dx, y - 30, 2, 29));
  forme(ctx, ombre, [[x - 36, y - 27], [x - 16, y - 58], [x + 16, y - 58], [x + 36, y - 27]]);
  forme(ctx, toit, [[x - 33, y - 31], [x - 15, y - 58], [x + 15, y - 58], [x + 33, y - 31]]);
  forme(ctx, ombre, [[x - 10, y - 32], [x, y - 49], [x + 10, y - 32]]);
  fenetre(ctx, x, y - 38);
  fenetre(ctx, x - 18, y - 16);
  fenetre(ctx, x + 17, y - 16);
  porte(ctx, x, y, '#9a4f8a');
}

function tourelle(ctx, x, y, hauteur, largeur) {
  const g = x - largeur / 2;
  rect(ctx, '#f1e6ff', g, y - hauteur, largeur, hauteur);
  rect(ctx, '#cbb5ee', x + largeur / 2 - 3, y - hauteur, 3, hauteur);
  forme(ctx, '#7f5bd0', [[g - 3, y - hauteur], [x, y - hauteur - largeur * 1.8], [g + largeur + 3, y - hauteur]]);
  rect(ctx, '#ffd95a', x, y - hauteur - largeur * 1.8 - 5, 1, 6);
  rect(ctx, '#f06bb0', x + 1, y - hauteur - largeur * 1.8 - 5, 5, 3);
  fenetre(ctx, x, y - hauteur + 9);
}

function tour(ctx, x, y) {
  ovale(ctx, '#d9c8ee', x, y, 34, 10);
  tourelle(ctx, x - 20, y - 3, 22, 10);
  tourelle(ctx, x + 20, y - 3, 22, 10);
  rect(ctx, '#f1e6ff', x - 13, y - 48, 26, 46);
  rect(ctx, '#ffd95a', x - 17, y - 52, 34, 5);
  ovale(ctx, '#6f7be8', x, y - 62, 15, 13);
  ovale(ctx, '#b9c4ff', x - 5, y - 67, 4, 4);
  rect(ctx, '#ffd95a', x - 1, y - 86, 2, 12);
  ovale(ctx, '#ffd95a', x, y - 86, 4, 4);
  fenetre(ctx, x, y - 34);
  porte(ctx, x, y - 2, '#6b3f9a');
}

// Statue d'un poney ailé sur son socle fleuri
function statue(ctx, x, y) {
  ovale(ctx, '#4cb866', x, y, 26, 12);
  for (let a = 0; a < 6.28; a += 0.5) {
    fleur(ctx, Math.round(x + Math.cos(a) * 21), Math.round(y + Math.sin(a) * 9), '#ff7fbf');
  }
  rect(ctx, '#b8aed0', x - 10, y - 12, 20, 13);
  rect(ctx, '#e6e0f4', x - 12, y - 15, 24, 4);
  forme(ctx, '#dcd6f0', [[x - 2, y - 28], [x - 19, y - 44], [x - 12, y - 31], [x - 16, y - 29], [x - 4, y - 21]]);
  ovale(ctx, '#ffffff', x, y - 24, 9, 6);
  rect(ctx, '#ffffff', x - 7, y - 22, 3, 8);
  rect(ctx, '#ffffff', x + 3, y - 22, 3, 8);
  forme(ctx, '#ffffff', [[x + 3, y - 26], [x + 7, y - 40], [x + 15, y - 34], [x + 9, y - 31], [x + 9, y - 23]]);
}
