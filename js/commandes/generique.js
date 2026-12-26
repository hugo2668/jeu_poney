const VIDEO_GENERIQUE = 'assets/videos/generique-fin-mobile.mp4';
let videoGenerique;

function prechargerGenerique() {
  if (videoGenerique) return;
  videoGenerique = document.createElement('video');
  videoGenerique.playsInline = true;
  videoGenerique.preload = 'auto';
  videoGenerique.src = VIDEO_GENERIQUE;
}

function jouerGenerique(scene, { apercuLocal = false } = {}) {
  audioJeu.jouerBruitages('scintillement', 'mission');
  audioJeu.quitterAmbiancesVillage();
  audioJeu.suspendreMusique(true);
  scene.scene.pause();
  const sons = scene.sound.getAllPlaying();
  sons.forEach((son) => son.pause());

  const ecran = document.createElement('section');
  ecran.className = 'generique';
  ecran.setAttribute('role', 'dialog');
  ecran.setAttribute('aria-modal', 'true');
  ecran.setAttribute('aria-label', 'Générique de fin');

  prechargerGenerique();
  const video = videoGenerique;
  videoGenerique = null;
  const volume = audioJeu.volume('musique') * 0.5;
  video.muted = volume === 0;
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-label', 'Cinématique de fin de Jeu Poney');

  const contexte = audioJeu.contexte;
  let sourceVideo, gainVideo;
  if (volume > 0) {
    if (contexte?.createMediaElementSource) {
      // Le gain Web Audio évite de dépendre de video.volume sur iPhone.
      gainVideo = contexte.createGain();
      gainVideo.gain.value = volume;
      sourceVideo = contexte.createMediaElementSource(video);
      sourceVideo.connect(gainVideo).connect(contexte.destination);
    } else {
      video.volume = volume;
    }
  }

  const commandes = document.createElement('div');
  commandes.className = 'generique-commandes';
  commandes.hidden = true;
  const message = document.createElement('p');
  message.hidden = true;
  message.setAttribute('role', 'status');
  const bouton = document.createElement('button');
  bouton.type = 'button';
  commandes.append(message, bouton);
  ecran.append(video, commandes);
  document.body.append(ecran);

  let fin = false;
  let attente;
  const proposerRetour = (erreur = false) => {
    if (fin) return;
    fin = true;
    clearTimeout(attente);
    if (erreur) {
      video.pause();
      video.hidden = true;
      message.textContent = `Le générique n’a pas pu se charger. ${QUETE_TOUR.conclusion}`;
      message.hidden = false;
    }
    commandes.hidden = false;
    bouton.textContent = 'Retour au village';
    bouton.onclick = () => {
      audioJeu.jouerClic();
      audioJeu.choisirMusique(MUSIQUE_VILLAGE);
      if (!apercuLocal) scene.scene.stop();
      scene.scene.resume('monde');
    };
  };

  const attendreLecture = () => {
    clearTimeout(attente);
    if (!fin) attente = setTimeout(() => proposerRetour(true), 25000);
  };

  const lire = () => {
    commandes.hidden = true;
    attendreLecture();
    if (sourceVideo) audioJeu.reprendreContexte();
    video.play().catch((erreur) => {
      if (fin) return;
      clearTimeout(attente);
      if (erreur.name !== 'NotAllowedError') {
        proposerRetour(true);
        return;
      }
      commandes.hidden = false;
      bouton.textContent = 'Lancer le générique';
      bouton.onclick = () => {
        audioJeu.jouerClic();
        lire();
      };
    });
  };

  video.addEventListener('playing', () => clearTimeout(attente));
  video.addEventListener('waiting', attendreLecture);
  video.addEventListener('ended', () => {
    proposerRetour();
    // Le titre est lisible à 20,5 s, juste avant le fondu final.
    if (video.duration > 20.5) video.currentTime = 20.5;
  }, { once: true });
  video.addEventListener('error', () => proposerRetour(true), { once: true });
  const nettoyer = () => {
    scene.events.off('shutdown', nettoyer);
    scene.events.off('resume', nettoyer);
    fin = true;
    clearTimeout(attente);
    video.pause();
    sourceVideo?.disconnect();
    gainVideo?.disconnect();
    video.removeAttribute('src');
    video.load();
    ecran.remove();
    audioJeu.suspendreMusique(false);
    sons.forEach((son) => { if (son.isPaused) son.resume(); });
    if (apercuLocal) scene.apercuGeneriqueLocal = false;
  };
  scene.events.once('shutdown', nettoyer);
  if (apercuLocal) scene.events.once('resume', nettoyer);

  // Garder cet appel dans la pile de l'événement natif « touchend » pour le son sur Safari.
  lire();
}
