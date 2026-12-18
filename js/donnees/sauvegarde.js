// Sauvegarde dans la mémoire de Safari
const CLE_SAUVEGARDE = 'jeu_poney-sauvegarde';

function ecrireSauvegarde(donnees) {
  try {
    localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(donnees));
  } catch (e) {
    // Mémoire indisponible : le jeu continue sans sauvegarder
  }
}

// Renvoie la sauvegarde, ou null s'il n'y en a pas
function lireSauvegarde() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE));
    return d && Number.isFinite(d.x) && Number.isFinite(d.y) ? d : null;
  } catch (e) {
    return null;
  }
}
