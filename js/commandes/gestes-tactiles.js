(() => {
  const delaiTap = 350;
  const rayonTap = 24;
  let debut;
  let dernierTap;

  const effacer = () => { debut = dernierTap = undefined; };

  document.addEventListener('touchstart', ({ touches }) => {
    if (touches.length !== 1) {
      effacer();
      return;
    }
    const { clientX, clientY } = touches[0];
    debut = { x: clientX, y: clientY, temps: performance.now() };
  }, { capture: true, passive: true });

  document.addEventListener('touchcancel', effacer, { passive: true });

  const finir = (evenement, canvas) => {
    const origine = debut;
    debut = undefined;
    if (!origine || evenement.touches.length || evenement.changedTouches.length !== 1) return;
    const cible = evenement.target;
    if (cible.closest('input, select, textarea, label, a[href], [contenteditable]')) {
      dernierTap = undefined;
      return;
    }

    // Le canvas a déjà reçu le toucher. Évite le clic de souris synthétique.
    if (canvas) {
      dernierTap = undefined;
      if (evenement.cancelable) evenement.preventDefault();
      return;
    }

    // Certaines versions de WebKit reconnaissent le double-tap malgré « manipulation ».
    const bouton = cible.closest('button');
    const { clientX: x, clientY: y } = evenement.changedTouches[0];
    const temps = performance.now();
    const distance = (point) => Math.hypot(x - point.x, y - point.y);
    if (temps - origine.temps > delaiTap || distance(origine) > rayonTap) {
      dernierTap = undefined;
      return;
    }
    if (dernierTap && dernierTap.bouton === bouton && temps - dernierTap.temps <= delaiTap &&
        distance(dernierTap) <= rayonTap && evenement.cancelable) {
      evenement.preventDefault();
      dernierTap = undefined;
      // Un bouton reste activable au second appui, même si le toucher natif est annulé.
      if (bouton?.isConnected) bouton.click();
      return;
    }
    dernierTap = { x, y, temps, bouton };
  };

  document.addEventListener('touchend', (evenement) => {
    if (!evenement.target.closest('canvas')) finir(evenement, false);
  }, { capture: true, passive: false });
  document.addEventListener('touchend', (evenement) => {
    if (evenement.target.closest('canvas')) finir(evenement, true);
  }, { passive: false });
})();
