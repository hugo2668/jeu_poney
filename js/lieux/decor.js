// Petites formes et éléments de décor (dessin sur un canvas)
function rect(ctx, couleur, x, y, l, h) {
  ctx.fillStyle = couleur;
  ctx.fillRect(Math.round(x), Math.round(y), l, h);
}

function ovale(ctx, couleur, x, y, rx, ry) {
  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function forme(ctx, couleur, points) {
  ctx.fillStyle = couleur;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
}

// Chemin ou rivière : une ligne épaisse et arrondie
function ruban(ctx, couleur, largeur, points) {
  ctx.strokeStyle = couleur;
  ctx.lineWidth = largeur;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function fleur(ctx, x, y, couleur) {
  rect(ctx, couleur, x - 1, y, 3, 1);
  rect(ctx, couleur, x, y - 1, 1, 3);
  rect(ctx, '#fff6a0', x, y, 1, 1);
}

function lampadaire(ctx, x, y) {
  rect(ctx, '#3b3157', x, y - 14, 2, 16);
  rect(ctx, '#3b3157', x - 2, y - 19, 6, 6);
  rect(ctx, '#ffe98a', x - 1, y - 18, 4, 4);
}

function nuage(ctx, x, y, r) {
  ovale(ctx, '#e3eaff', x, y + 2, r * 1.6, r * 0.8);
  ovale(ctx, '#ffffff', x - r * 0.6, y, r * 0.8, r * 0.7);
  ovale(ctx, '#ffffff', x + r * 0.4, y - r * 0.3, r, r * 0.8);
}
