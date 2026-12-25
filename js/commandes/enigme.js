// Un formulaire natif ouvre le clavier de Safari au toucher du champ.
function creerFormulaireEnigme(scene, fermer, reussir) {
  const cadre = document.createElement('div');
  cadre.className = 'enigme';
  cadre.innerHTML = `
    <form class="enigme-panneau" role="dialog" aria-modal="true" aria-labelledby="titre-enigme">
      <h2 id="titre-enigme">Père Fouras</h2>
      <p class="enigme-texte"></p>
      <label for="reponse-fouras">Ta réponse</label>
      <input id="reponse-fouras" name="reponse" type="text" autocomplete="off"
        autocapitalize="words" enterkeyhint="done" spellcheck="false" aria-describedby="erreur-enigme">
      <p id="erreur-enigme" role="status"></p>
      <div class="enigme-boutons">
        <button type="submit">Valider</button>
        <button type="button">Retour</button>
      </div>
    </form>`;
  const formulaire = cadre.querySelector('form');
  const champ = formulaire.elements.reponse;
  const erreur = cadre.querySelector('#erreur-enigme');
  cadre.querySelector('.enigme-texte').textContent = QUETE_TOUR.enigme;
  cadre.querySelector('button[type="button"]').addEventListener('click', () => {
    audioJeu.jouerClic();
    fermer();
  });
  formulaire.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    audioJeu.jouerClic();
    // Le clavier du téléphone peut ajouter un espace ou un point.
    const reponse = champ.value.toLowerCase().replace(/[\s.,;:!?]+/g, '');
    if (reponse === QUETE_TOUR.reponse) {
      champ.blur();
      reussir();
      return;
    }
    audioJeu.jouerBruitages('erreur');
    champ.setAttribute('aria-invalid', 'true');
    erreur.textContent = QUETE_TOUR.erreur;
    champ.focus();
    champ.select();
  });
  champ.addEventListener('input', () => {
    champ.removeAttribute('aria-invalid');
    erreur.textContent = '';
  });

  // Le clavier réduit la zone visible sans forcément redimensionner le canevas.
  const viewport = window.visualViewport;
  const placer = () => {
    if (!viewport) return;
    cadre.style.top = `${viewport.offsetTop}px`;
    cadre.style.height = `${viewport.height}px`;
    if (document.activeElement === champ) {
      const basPanneau = formulaire.getBoundingClientRect().bottom;
      const basVisible = cadre.getBoundingClientRect().bottom;
      cadre.scrollTop += Math.max(0, basPanneau + 12 - basVisible);
    }
  };
  document.body.append(cadre);
  placer();
  viewport?.addEventListener('resize', placer);
  viewport?.addEventListener('scroll', placer);
  scene.events.once('shutdown', () => {
    viewport?.removeEventListener('resize', placer);
    viewport?.removeEventListener('scroll', placer);
    cadre.remove();
  });
}
