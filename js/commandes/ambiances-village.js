function distanceRiviereVillage(x, y) {
  let distance = Infinity;
  for (let i = 1; i < TRACE_RIVIERE.length; i++) {
    const [ax, ay] = TRACE_RIVIERE[i - 1];
    const [bx, by] = TRACE_RIVIERE[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return Math.max(0, distance - 15);
}

function installerAmbiancesVillage(scene) {
  const fontaine = DECORS.find(({ type }) => type === 'fontaine');
  const hauteurBassin = hauteurDecor(TYPES_DECOR.fontaine) / 3;
  const proximite = (distance, rayon) => Math.max(0, 1 - distance / rayon) ** 2;
  const delaiOiseaux = () => 15000 + Math.random() * 25000;
  let attente;
  let mesure = 0;

  const demarrer = () => {
    if (audioJeu.ambiancesVillageActives) return;
    audioJeu.activerAmbiancesVillage();
    mesure = 0;
    attente = 5000 + Math.random() * 5000;
  };
  const actualiser = (_temps, delta) => {
    if (!audioJeu.ambiancesVillageActives) return;
    attente -= delta;
    if (attente <= 0 && audioJeu.jouerOiseaux(0.40)) attente = delaiOiseaux();
    mesure -= delta;
    if (mesure > 0) return;
    mesure = 80;

    const x = scene.poney.x / ECHELLE;
    const y = (scene.poney.y + PIEDS.bas) / ECHELLE;
    const distanceFontaine = Math.hypot(x - fontaine.x, y - (fontaine.y - hauteurBassin));
    audioJeu.reglerAmbianceVillage('river', 0.32 * proximite(distanceRiviereVillage(x, y), 110));
    audioJeu.reglerAmbianceVillage('fountain', 0.312 * proximite(distanceFontaine, 75));
    audioJeu.reglerAmbianceVillage('wind', 0.09);

  };
  const quitter = () => audioJeu.quitterAmbiancesVillage();

  demarrer();
  scene.events.on('postupdate', actualiser);
  scene.events.on('resume', demarrer);
  scene.events.on('wake', demarrer);
  scene.events.on('sleep', quitter);
  scene.events.once('shutdown', () => {
    quitter();
    scene.events.off('postupdate', actualiser);
    scene.events.off('resume', demarrer);
    scene.events.off('wake', demarrer);
    scene.events.off('sleep', quitter);
  });
}
