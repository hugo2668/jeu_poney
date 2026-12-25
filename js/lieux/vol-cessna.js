function rectRond(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function remplir(c, couleur) { c.fillStyle = couleur; c.fill(); }

// Cessna vu de dessus : aile haute droite, hélice à l'avant, nez vers le haut
function dessinerCessna(c, helice, inclinaison, blizzard) {
  const k = 1 - Math.abs(inclinaison) * 0.14;
  c.lineWidth = 1.5;
  c.strokeStyle = '#34495e';

  // Empennage horizontal
  c.save();
  c.scale(k, 1);
  rectRond(c, -24, 27, 48, 12, 5);
  remplir(c, '#f4f6f8'); c.stroke();
  c.fillStyle = '#d63031';
  c.fillRect(-23, 29, 6, 8);
  c.fillRect(17, 29, 6, 8);
  c.restore();

  // Fuselage
  c.beginPath();
  c.moveTo(0, -40);
  c.bezierCurveTo(10, -40, 12, -28, 12, -14);
  c.bezierCurveTo(12, 4, 6, 28, 3, 44);
  c.lineTo(-3, 44);
  c.bezierCurveTo(-6, 28, -12, 4, -12, -14);
  c.bezierCurveTo(-12, -28, -10, -40, 0, -40);
  c.closePath();
  remplir(c, '#ffffff'); c.stroke();

  // Dérive
  rectRond(c, -2, 26, 4, 20, 2);
  remplir(c, '#d63031');

  // Capot moteur
  c.beginPath();
  c.moveTo(-9, -32);
  c.quadraticCurveTo(0, -46, 9, -32);
  c.closePath();
  remplir(c, '#d63031');

  // Grande aile haute
  c.save();
  c.scale(k, 1);
  rectRond(c, -52, -17, 104, 20, 7);
  remplir(c, '#f4f6f8'); c.stroke();
  c.fillStyle = '#d63031';
  c.fillRect(-50, -15, 10, 16);
  c.fillRect(40, -15, 10, 16);
  c.fillStyle = '#2e6fd0';
  c.fillRect(-38, -3, 76, 3);
  c.restore();

  // Le rebord du cockpit masque le corps : seule la tête du sprite dépasse.
  rectRond(c, -11, -29, 22, 25, 4);
  remplir(c, '#c8e5fa');
  c.save();
  c.clip();
  if (blizzard.naturalWidth > 0) {
    c.translate(inclinaison * 1.5, -16);
    c.rotate(-Math.PI / 3 + inclinaison * 0.12);
    c.imageSmoothingEnabled = false;
    c.drawImage(blizzard, 62, 0, 57, 60, -11, -12, 22, 24);
  }
  c.restore();
  c.strokeStyle = '#2d4a63';
  c.stroke();
  c.fillStyle = '#2d4a63';
  c.fillRect(-8, -7, 16, 3);

  // Hélice qui tourne
  const envergure = Math.abs(Math.cos(helice)) * 20 + 3;
  c.beginPath();
  c.ellipse(0, -42, envergure, 2.5, 0, 0, Math.PI * 2);
  remplir(c, 'rgba(45,52,54,.75)');
  c.beginPath();
  c.arc(0, -41, 3.5, 0, Math.PI * 2);
  remplir(c, '#2d3436');
}
class TraineeCessna {
  constructor(versLaDroite = false) {
    this.versLaDroite = versLaDroite;
    this.pixels = document.createElement('canvas');
    this.pixels.width = 6;
    this.pixels.height = 1;
    const c = this.pixels.getContext('2d');
    ['#f081a8', '#f4ab81', '#ffe6a1', '#a1dfb7', '#9dd8ef', '#bca5ed'].forEach((couleur, i) => {
      c.fillStyle = couleur;
      c.fillRect(i, 0, 1, 1);
    });
    this.points = Array.from({ length: 24 }, () => ({ x: 0, y: 0, temps: 0 }));
    this.effacer();
  }

  effacer() {
    this.temps = 0;
    this.defilement = 0;
    this.dernier = 0;
    this.nombre = 0;
  }

  avancer(dt, x, y, vitesse) {
    // En vol vers Paris, l’axe de la traînée est tourné d’un quart de tour.
    this.x = this.versLaDroite ? y : x;
    this.y = this.versLaDroite ? -x : y;
    this.temps += dt;
    this.defilement += vitesse * dt;
    if (this.nombre && this.temps - this.points[this.dernier].temps < 0.03) return;

    this.dernier = (this.dernier + 1) % this.points.length;
    this.nombre = Math.min(this.nombre + 1, this.points.length);
    const point = this.points[this.dernier];
    point.x = this.x;
    point.y = this.y - this.defilement;
    point.temps = this.temps;
  }

  dessiner(c) {
    if (this.nombre < 2) return;
    c.save();
    if (this.versLaDroite) c.rotate(Math.PI / 2);
    c.imageSmoothingEnabled = false;
    const pixel = 3;
    let x = this.x;
    let y = this.y;
    let age = 0;
    let ligne = Math.floor(y / pixel) * pixel;
    const longueurMax = 150;
    const fin = ligne + longueurMax;
    for (let i = 0; i < this.nombre && ligne < fin; i++) {
      const point = this.points[(this.dernier - i + this.points.length) % this.points.length];
      const yPoint = point.y + this.defilement;
      // En descente rapide, les anciens points dépassés restent hors du sillage visible.
      if (yPoint <= y) continue;

      const agePoint = this.temps - point.temps;
      while (ligne < yPoint && ligne < fin) {
        const part = Math.max(0, (ligne - y) / (yPoint - y));
        const usure = Math.max((age + (agePoint - age) * part) / 0.64, (ligne - this.y) / longueurMax);
        if (usure >= 1) break;
        const largeur = usure < 0.54 ? 18 : usure < 0.8 ? 12 : 6;
        const centre = Math.round((x + (point.x - x) * part) / pixel) * pixel;
        c.globalAlpha = usure < 0.3 ? 0.82 : usure < 0.54 ? 0.64 : usure < 0.8 ? 0.42 : 0.23;
        c.drawImage(this.pixels, centre - largeur / 2, ligne, largeur, pixel);
        ligne += pixel;
      }
      if (ligne < yPoint) break;
      x = point.x;
      y = yPoint;
      age = agePoint;
    }
    c.restore();
  }
}

