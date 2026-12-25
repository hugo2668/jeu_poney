function ouvrirReglagesAudio(scene) {
  const commandesActives = scene.input.enabled;
  scene.input.enabled = false;
  const cadre = document.createElement('div');
  cadre.className = 'enigme reglages-audio';
  // Les gestes du panneau HTML ne doivent pas atteindre les commandes Phaser.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) {
    cadre.addEventListener(type, (evenement) => evenement.stopPropagation());
  }
  const categories = [
    ['musique', 'Musique'],
    ['ambiance', 'Ambiances'],
    ['bruitages', 'Bruitages']
  ];
  cadre.innerHTML = `
    <section class="enigme-panneau" role="dialog" aria-modal="true" aria-labelledby="titre-audio">
      <h2 id="titre-audio">Audio</h2>
      ${categories.map(([categorie, libelle]) => `
        <label class="volume-audio">
          ${libelle}
          <output for="volume-${categorie}"></output>
          <input type="range" id="volume-${categorie}" name="${categorie}" min="0" max="100">
        </label>`).join('')}
      <label class="coupure-audio"><input type="checkbox"> Couper tous les sons</label>
      <div class="enigme-boutons"><button type="button">Retour</button></div>
    </section>`;

  for (const curseur of cadre.querySelectorAll('input[type="range"]')) {
    const valeur = curseur.parentElement.querySelector('output');
    curseur.value = audioJeu.reglages[curseur.name];
    valeur.value = `${curseur.value} %`;
    curseur.addEventListener('input', () => {
      valeur.value = `${curseur.value} %`;
      audioJeu.regler(curseur.name, curseur.valueAsNumber);
    });
  }
  const muet = cadre.querySelector('input[type="checkbox"]');
  muet.checked = audioJeu.reglages.muet;
  muet.addEventListener('change', () => audioJeu.regler('muet', muet.checked));

  const fermer = () => {
    scene.input.enabled = commandesActives;
    scene.events.off('shutdown', fermer);
    cadre.remove();
  };
  const retour = cadre.querySelector('button');
  retour.addEventListener('click', () => {
    audioJeu.jouerClic();
    fermer();
  });
  cadre.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Escape') fermer();
  });
  scene.events.once('shutdown', fermer);
  scene.scale.parent.append(cadre);
  retour.focus({ preventScroll: true });
}
