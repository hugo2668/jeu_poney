const CLE_REGLAGES_AUDIO = 'carlaland-audio';
const VOLUMES_AUDIO = { musique: 25, ambiance: 35, bruitages: 50 };
const DOSSIER_MUSIQUES = 'assets/Sound/music/';
const MUSIQUES_AAC = new Set(['plage', 'paris', 'chateau', 'penalty']);
const MUSIQUE_VILLAGE = 'main-map';
const MUSIQUE_PLAGE = 'plage';
const DUREE_FONDU_MUSIQUE = 1;
const SONS_HORIZON = {
  sunset: ['sunset'],
  moon: ['wearwolf1', 'wearwolf2', 'wearwolf3'],
  cloche: ['Big_Cloche']
};
const NIVEAU_LOUPS_HORIZON = 1.2;
const NIVEAU_CLOCHE_HORIZON = 0.336;
const NIVEAU_BOUCLE_SABOTS_TERRE = 0.19;
const EXTRAITS_SABOTS = {
  herbe: { cle: 'sabots-herbe', fichier: 'grass', debut: 0.411, duree: 0.127 },
  terre: { cle: 'sabots-terre', fichier: 'dirt', debut: 0.458, duree: 0.084 },
  paves: { cle: 'sabots-paves', fichier: 'cobblestone', debut: 0.481, duree: 0.080 }
};
const REPLIS_SABOTS = {
  herbe: ['herbe', 'terre', 'paves'],
  terre: ['terre', 'herbe', 'paves'],
  paves: ['paves', 'terre', 'herbe'],
  interieur: ['paves', 'terre', 'herbe']
};
const BRUITAGES_JEU = {
  porteOuvre: ['Wooden door open.mp3', 0.25, 'porte'],
  porteFerme: ['Wooden door close.mp3', 0.25, 'porte'],
  clic: ['Cute game UI click.mp3', 0.14],
  bulle: ['Retro RPG text blip.mp3', 0.18],
  erreur: ['Cartoon error sound.mp3', 0.29],
  objet: ['item-pickup.mp3', 0.32],
  objetQuete: ['item-pickup2.mp3', 0.32],
  tirPenalty: ['Soccer ball kick.mp3', 0.50, 'seancePenalty'],
  siffletPenalty: ['Referee whistle.mp3', 0.09, 'seancePenalty'],
  mission: ['Game quest complete jingle.mp3', 0.39, 'recompense'],
  scintillement: ['Magical sparkle chime.mp3', 0.38, 'recompense'],
  hennissement: ['Funny horse neigh.mp3', 0.30],
  pet: ['Funny cartoon fart.mp3', 0.33]
};

function lireReglagesAudio() {
  const reglages = { ...VOLUMES_AUDIO, muet: false };
  try {
    const sauvegarde = JSON.parse(localStorage.getItem(CLE_REGLAGES_AUDIO));
    for (const categorie of Object.keys(VOLUMES_AUDIO)) {
      const volume = sauvegarde?.[categorie];
      if (Number.isFinite(volume)) reglages[categorie] = Math.max(0, Math.min(100, volume));
    }
    reglages.muet = sauvegarde?.muet === true;
  } catch {
    // Les réglages restent utilisables si le stockage est indisponible.
  }
  return reglages;
}

class GestionnaireAudio {
  constructor() {
    this.reglages = lireReglagesAudio();
    this.positionVillage = 0;
    this.positionPlage = 0;
    this.geste = () => this.reprendreContexte();
    this.effetsActifs = new Map();
    this.musiques = new Map();
    this.chargementsMusique = new Map();
  }

  volume(categorie) {
    return this.reglages.muet ? 0 : this.reglages[categorie] / 100;
  }

  regler(categorie, valeur) {
    this.reglages[categorie] = valeur;
    try {
      localStorage.setItem(CLE_REGLAGES_AUDIO, JSON.stringify(this.reglages));
    } catch {
      // Le changement s'applique aussi sans sauvegarde.
    }
    this.actualiserVolumes();
  }

  actualiserVolumes() {
    if (this.gainMusique) this.gainMusique.gain.value = this.volume('musique');
    // Le moteur audio de Phaser joue les bruitages existants du village et des lieux.
    const volume = this.volume('bruitages');
    if (this.bruitagesPhaser) this.bruitagesPhaser.volume = volume;
    if (this.gainEffets) this.gainEffets.gain.value = volume;
    if (this.gainAmbiances) this.actualiserGainAmbiances();
    if (this.gainBoucleSabotsTerre) this.gainBoucleSabotsTerre.gain.value = NIVEAU_BOUCLE_SABOTS_TERRE * volume;
    if (!volume) this.arreterSabots();
  }

  actualiserGainAmbiances() {
    const niveau = this.ambiancesVillageActives ? this.volume('ambiance') : 0;
    this.gainAmbiances.gain.setTargetAtTime(niveau, this.contexte.currentTime, 0.10);
  }

  activerAmbiancesVillage() {
    if (this.ambiancesVillageActives || !this.contexte) return;
    this.ambiancesVillageActives = true;
    clearTimeout(this.finAmbiances);
    if (!this.gainAmbiances) {
      this.gainAmbiances = this.contexte.createGain();
      this.gainAmbiances.gain.value = 0;
      this.gainAmbiances.connect(this.contexte.destination);
      this.bouclesAmbiances = new Map();
      this.tamponsAmbiances = new Map();
      this.chargerAmbiancesVillage();
    }
    this.actualiserGainAmbiances();
  }

  async chargerAmbiancesVillage() {
    for (const piste of ['birds', 'wind', 'river', 'fountain']) {
      try {
        const reponse = await fetch(`assets/Sound/ambience/${piste}.${piste === 'river' ? 'm4a' : 'mp3'}`);
        if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
        const tampon = await this.contexte.decodeAudioData(await reponse.arrayBuffer());
        this.tamponsAmbiances.set(piste, tampon);
      } catch (erreur) {
        console.warn(`Ambiance indisponible (${piste})`, erreur);
      }
    }
  }

  reglerAmbianceVillage(piste, niveau) {
    if (!this.ambiancesVillageActives) return;
    let boucle = this.bouclesAmbiances.get(piste);
    if (!boucle) {
      const tampon = this.tamponsAmbiances.get(piste);
      if (!tampon || niveau === 0) return;
      const source = this.contexte.createBufferSource();
      const gain = this.contexte.createGain();
      gain.gain.value = 0;
      source.buffer = tampon;
      source.loop = true;
      source.connect(gain).connect(this.gainAmbiances);
      source.start();
      boucle = { source, gain };
      this.bouclesAmbiances.set(piste, boucle);
    }
    boucle.gain.gain.setTargetAtTime(niveau, this.contexte.currentTime, 0.16);
  }

  jouerOiseaux(niveau) {
    if (!this.ambiancesVillageActives || this.oiseauxActifs || !this.volume('ambiance')) return true;
    const tampon = this.tamponsAmbiances.get('birds');
    if (!tampon) return false;
    const source = this.contexte.createBufferSource();
    const gain = this.contexte.createGain();
    const duree = Math.min(5, tampon.duration);
    const debut = this.contexte.currentTime;
    // Un court passage varie d'une écoute à l'autre même si le fichier est long.
    const position = Math.random() * Math.max(0, tampon.duration - duree);
    source.buffer = tampon;
    source.connect(gain).connect(this.gainAmbiances);
    gain.gain.setValueAtTime(0, debut);
    gain.gain.linearRampToValueAtTime(niveau, debut + Math.min(0.35, duree / 3));
    gain.gain.setValueAtTime(niveau, debut + duree - Math.min(0.45, duree / 3));
    gain.gain.linearRampToValueAtTime(0, debut + duree);
    this.oiseauxActifs = source;
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (this.oiseauxActifs === source) this.oiseauxActifs = null;
    };
    source.start(debut, position, duree);
    return true;
  }

  quitterAmbiancesVillage() {
    if (!this.ambiancesVillageActives) return;
    this.ambiancesVillageActives = false;
    this.actualiserGainAmbiances();
    this.finAmbiances = setTimeout(() => {
      for (const { source, gain } of this.bouclesAmbiances.values()) {
        source.stop();
        source.disconnect();
        gain.disconnect();
      }
      this.bouclesAmbiances.clear();
      this.oiseauxActifs?.stop();
      this.oiseauxActifs = null;
    }, 650);
  }

  chargerBruitages(cles) {
    this.cacheEffets = ressourcesJeu.jeu.cache.audio;
    return Promise.all(cles.map((cle) => ressourcesJeu.son(cle, `assets/Sound/sfx/${BRUITAGES_JEU[cle][0]}`)));
  }

  jouerClic() {
    this.initialiserContexte();
    const reprise = this.reprendreContexte();
    if (reprise) reprise.then(() => this.jouerBruitages('clic'));
    else this.jouerBruitages('clic');
  }

  jouerBruitages(...cles) {
    const extraits = cles.map((cle) => ({
      tampon: this.cacheEffets?.get(cle), niveau: BRUITAGES_JEU[cle][1]
    })).filter(({ tampon }) => tampon?.getChannelData);
    if (!extraits.length) return false;
    if (!this.volume('bruitages')) return true;
    if (this.contexte?.state !== 'running') return false;

    const groupe = BRUITAGES_JEU[cles[0]][2] ?? cles[0];
    const actif = this.effetsActifs.get(groupe);
    const remplacer = groupe === 'clic' || groupe === 'bulle' || groupe === 'erreur' || groupe === 'seancePenalty' ||
      (groupe === 'porte' && actif?.cle !== cles[0]);
    if (actif && !remplacer) return true;
    actif?.sources.forEach((source) => source.stop());
    if (!this.gainEffets) {
      this.gainEffets = this.contexte.createGain();
      this.gainEffets.gain.value = this.volume('bruitages');
      this.gainEffets.connect(this.contexte.destination);
    }
    const effet = { cle: cles[0], sources: new Set() };
    this.effetsActifs.set(groupe, effet);
    let instant = this.contexte.currentTime;
    extraits.forEach(({ tampon, niveau }, index) => {
      const source = this.contexte.createBufferSource();
      const gain = this.contexte.createGain();
      source.buffer = tampon;
      gain.gain.value = niveau;
      source.connect(gain).connect(this.gainEffets);
      effet.sources.add(source);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        effet.sources.delete(source);
        if (index === extraits.length - 1 && this.effetsActifs.get(groupe) === effet) {
          this.effetsActifs.delete(groupe);
        }
      };
      source.start(instant);
      instant += tampon.duration;
    });
    return true;
  }

  chargerSabots() {
    this.cacheSabots = ressourcesJeu.jeu.cache.audio;
    return Promise.all(Object.values(EXTRAITS_SABOTS).map(({ cle, fichier }) =>
      ressourcesJeu.son(cle, `assets/Sound/sfx/Horse hoof steps ${fichier}.mp3`)));
  }

  jouerSabot(surface, reglagesParSol) {
    const volume = this.volume('bruitages');
    if (!volume || this.contexte?.state !== 'running' || !this.cacheSabots) return;
    const sol = REPLIS_SABOTS[surface].find((repli) => this.cacheSabots.get(EXTRAITS_SABOTS[repli].cle)?.getChannelData);
    if (!sol) return;
    const extrait = reglagesParSol?.[sol] ?? EXTRAITS_SABOTS[sol];

    this.arreterSabots();
    const source = this.contexte.createBufferSource();
    const gain = this.contexte.createGain();
    const interieur = surface === 'interieur';
    const instant = this.contexte.currentTime;
    const vitesse = (interieur ? 0.92 : 1) * (0.97 + Math.random() * 0.06);
    const niveauSol = sol === surface ? extrait.niveau : reglagesParSol?.[surface]?.niveauRepli;
    const niveau = (niveauSol ?? (interieur ? 0.13 : 0.19)) * volume * (0.92 + Math.random() * 0.16);
    const fin = instant + extrait.duree / vitesse;
    source.buffer = this.cacheSabots.get(EXTRAITS_SABOTS[sol].cle);
    source.playbackRate.value = vitesse;
    source.connect(gain).connect(this.contexte.destination);
    // Un extrait par appui, avec des bords adoucis pour éviter les clics.
    gain.gain.setValueAtTime(0, instant);
    gain.gain.linearRampToValueAtTime(niveau, instant + 0.004);
    gain.gain.setValueAtTime(niveau, fin - 0.014);
    gain.gain.linearRampToValueAtTime(0, fin);
    this.sabotActif = source;
    source.onended = () => {
      if (this.sabotActif === source) this.sabotActif = null;
      source.disconnect();
      gain.disconnect();
    };
    source.start(instant, extrait.debut, extrait.duree);
  }

  jouerSabotsTerre() {
    const volume = this.volume('bruitages');
    if (!volume || this.contexte?.state !== 'running' || this.sabotActif?.loop) return;

    const tampon = this.cacheSabots?.get(EXTRAITS_SABOTS.terre.cle);
    if (!tampon?.getChannelData) return;

    this.arreterSabots();
    const source = this.contexte.createBufferSource();
    const gain = this.contexte.createGain();
    source.buffer = tampon;
    source.loop = true;
    gain.gain.value = NIVEAU_BOUCLE_SABOTS_TERRE * volume;
    source.connect(gain).connect(this.contexte.destination);
    this.sabotActif = source;
    this.gainBoucleSabotsTerre = gain;
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }

  arreterSabots() {
    if (!this.sabotActif) return;
    this.sabotActif.stop();
    this.sabotActif = null;
    this.gainBoucleSabotsTerre = null;
  }

  demarrer(bruitagesPhaser) {
    this.bruitagesPhaser = bruitagesPhaser;
    this.initialiserContexte();
    this.actualiserVolumes();
    this.reprendreContexte();
  }

  initialiserContexte() {
    const ContexteAudio = window.AudioContext || window.webkitAudioContext;
    if (!this.contexte && ContexteAudio) {
      try {
        this.contexte = new ContexteAudio();
        this.gainMusique = this.contexte.createGain();
        this.gainMusique.connect(this.contexte.destination);
        // La musique ne continue pas quand on change d'onglet ou d'application.
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) this.contexte.suspend().catch(() => {});
          else this.reprendreContexte();
        });
        // Safari peut suspendre le contexte après une interruption système.
        for (const evenement of ['pointerup', 'touchend', 'click', 'keydown']) {
          window.addEventListener(evenement, this.geste, { capture: true, passive: true });
        }
      } catch (erreur) {
        this.contexte = null;
        this.gainMusique = null;
        console.warn('Musique indisponible', erreur);
      }
    }
  }

  reprendreContexte() {
    if (this.contexte && this.contexte.state !== 'running') {
      return this.contexte.resume().catch(() => {});
    }
  }

  choisirMusique(piste, { sansFondu = false } = {}) {
    if (sansFondu && (this.sortante || this.actuelle?.piste !== piste)) this.arreterMusiques();
    else if (piste === this.piste) return;
    this.piste = piste;
    this.echec = null;
    if (!piste) {
      this.arreterMusiques();
      this.positionVillage = 0;
      this.positionPlage = 0;
    }
    this.actualiserMusique();
  }

  suspendreMusique(suspendue, { fonduReprise = 0 } = {}) {
    this.suspendue = suspendue;
    this.fonduReprise = fonduReprise;
    if (suspendue) this.arreterMusiques();
    else this.actualiserMusique();
  }

  jouerSonsHorizon(astre) {
    const contexte = this.contexte;
    if (!contexte) return;
    this.reprendreContexte();
    const sources = new Set();
    let arrete = false;
    const jouer = (fichiers, categorie, niveau, plafondCrete) => {
      const volume = this.volume(categorie) * niveau;
      if (arrete || !volume) return;
      let debut = contexte.currentTime;
      for (const fichier of fichiers) {
        const tampon = this.cacheEffets?.get(`horizon-${fichier}`);
        if (!tampon?.getChannelData) continue;
        const source = contexte.createBufferSource();
        const gain = contexte.createGain();
        source.buffer = tampon;
        gain.gain.value = volume;
        if (plafondCrete !== undefined) {
          let crete = 0;
          for (let canal = 0; canal < tampon.numberOfChannels; canal++) {
            for (const echantillon of tampon.getChannelData(canal)) {
              crete = Math.max(crete, Math.abs(echantillon));
            }
          }
          // Réserve une marge pour le chevauchement de la cloche et des vagues.
          if (crete * volume > plafondCrete) gain.gain.value = plafondCrete / crete;
        }
        source.connect(gain).connect(contexte.destination);
        const liberer = () => {
          source.disconnect();
          gain.disconnect();
          sources.delete(source);
        };
        source.onended = liberer;
        sources.add(source);
        source.start(debut);
        debut += tampon.duration;
      }
    };
    if (astre === 'moon') jouer(SONS_HORIZON.moon, 'ambiance', NIVEAU_LOUPS_HORIZON, 0.48);
    else jouer(SONS_HORIZON[astre], 'ambiance', 1);
    return {
      sonner: () => jouer(SONS_HORIZON.cloche, 'bruitages', NIVEAU_CLOCHE_HORIZON, 0.30),
      arreter: () => {
        arrete = true;
        for (const source of sources) {
          const liberer = source.onended;
          source.onended = null;
          source.stop();
          liberer();
        }
      }
    };
  }

  jouerVaguesHorizon() {
    const contexte = this.contexte;
    if (!contexte || !this.volume('ambiance')) return;
    this.reprendreContexte();
    // Deux rythmes de houle modulent un bruit filtré. L’enveloppe se raccorde à chaque boucle.
    const duree = 24;
    const tampon = contexte.createBuffer(1, duree * contexte.sampleRate, contexte.sampleRate);
    const echantillons = tampon.getChannelData(0);
    let grondement = 0;
    for (let i = 0; i < echantillons.length; i++) {
      const phase = i / echantillons.length * 2 * Math.PI;
      const ecume = Math.random() * 2 - 1;
      grondement = 0.985 * grondement + 0.015 * ecume;
      const houle = Math.pow(.5 + .5 * Math.sin(phase * 4 + .45 * Math.sin(phase)), 2);
      const raccord = Math.min(1, i / 512, (echantillons.length - 1 - i) / 512);
      echantillons[i] = (grondement * 2.4 + ecume * .26) * (.22 + .78 * houle) * raccord;
    }
    const source = contexte.createBufferSource();
    source.buffer = tampon;
    source.loop = true;
    const filtre = contexte.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 1050;
    const gain = contexte.createGain();
    source.connect(filtre).connect(gain).connect(contexte.destination);
    const debut = contexte.currentTime;
    gain.gain.setValueAtTime(0, debut);
    gain.gain.linearRampToValueAtTime(this.volume('ambiance') * .85, debut + .9);
    source.start();
    return {
      arreter: () => {
        source.stop();
        source.disconnect();
        filtre.disconnect();
        gain.disconnect();
      }
    };
  }

  prechargerMusique(piste) {
    if (!this.contexte) return Promise.resolve();
    if (this.musiques.has(piste)) return Promise.resolve(this.musiques.get(piste));
    if (!this.chargementsMusique.has(piste)) {
      const charger = async () => {
        const fichier = DOSSIER_MUSIQUES + piste + (MUSIQUES_AAC.has(piste) ? '.m4a' : '.mp3');
        const reponse = await fetch(fichier, { priority: piste === this.piste ? 'auto' : 'low' });
        if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
        const tampon = await this.contexte.decodeAudioData(await reponse.arrayBuffer());
        this.musiques.set(piste, tampon);
        // Garde au plus trois pistes décodées, indépendamment des téléchargements en cours.
        if (this.musiques.size > 3) {
          const ancienne = [...this.musiques.keys()].find((cle) =>
            ![piste, this.piste, MUSIQUE_VILLAGE].includes(cle));
          this.musiques.delete(ancienne);
        }
        return tampon;
      };
      this.chargementsMusique.set(piste, charger().finally(() => this.chargementsMusique.delete(piste)));
    }
    return this.chargementsMusique.get(piste);
  }

  async actualiserMusique() {
    const piste = this.piste;
    if (!this.contexte || this.suspendue || !piste || this.chargement ||
        this.sortante || this.actuelle?.piste === piste || this.echec === piste) return;

    this.chargement = true;
    try {
      const tampon = await this.prechargerMusique(piste);
      if (this.piste === piste && !this.suspendue) this.jouerMusique(piste, tampon);
    } catch (erreur) {
      if (this.piste === piste) this.echec = piste;
      console.warn(`Musique indisponible (${piste})`, erreur);
    } finally {
      this.chargement = false;
      // Si le lieu a changé pendant le chargement, seule la dernière demande compte.
      if (this.piste !== piste) this.actualiserMusique();
    }
  }

  jouerMusique(piste, tampon) {
    const debut = this.contexte.currentTime;
    const niveau = piste === 'penalty' ? 0.43 : piste === MUSIQUE_PLAGE ? 0.9 : 1;
    const sortante = this.actuelle;
    const fonduReprise = this.fonduReprise;
    this.fonduReprise = 0;
    const entreVillageEtPlage = sortante && sortante.piste !== piste &&
      [sortante.piste, piste].every((cle) => cle === MUSIQUE_VILLAGE || cle === MUSIQUE_PLAGE);
    const fin = debut + (entreVillageEtPlage ? 3 : DUREE_FONDU_MUSIQUE);
    const source = this.contexte.createBufferSource();
    const gain = this.contexte.createGain();
    const position = (piste === MUSIQUE_VILLAGE ? this.positionVillage
      : piste === MUSIQUE_PLAGE ? this.positionPlage : 0) % tampon.duration;
    source.buffer = tampon;
    source.loop = true;
    source.connect(gain).connect(this.gainMusique);
    gain.gain.setValueAtTime(sortante || fonduReprise ? 0 : niveau, debut);
    if (!sortante && fonduReprise) {
      gain.gain.linearRampToValueAtTime(niveau, debut + fonduReprise);
    }
    source.start(debut, position);
    this.actuelle = { piste, source, gain, debut, position, niveau };

    if (!sortante) return;
    this.sortante = sortante;
    sortante.fin = fin;
    gain.gain.linearRampToValueAtTime(niveau, fin);
    sortante.gain.gain.setValueAtTime(sortante.niveau, debut);
    sortante.gain.gain.linearRampToValueAtTime(0, fin);
    sortante.source.onended = () => {
      this.libererMusique(sortante, fin);
      this.sortante = null;
      this.actualiserMusique();
    };
    sortante.source.stop(fin);
  }

  libererMusique(voix, instant) {
    if (voix.piste === MUSIQUE_VILLAGE) {
      this.positionVillage = (voix.position + instant - voix.debut) % voix.source.buffer.duration;
    }
    if (voix.piste === MUSIQUE_PLAGE) {
      this.positionPlage = (voix.position + instant - voix.debut) % voix.source.buffer.duration;
    }
    voix.source.disconnect();
    voix.gain.disconnect();
  }

  arreterMusiques() {
    for (const voix of [this.actuelle, this.sortante]) {
      if (!voix) continue;
      const maintenant = this.contexte.currentTime;
      const fin = Math.min(maintenant, voix.fin ?? maintenant);
      voix.source.onended = null;
      voix.source.stop();
      this.libererMusique(voix, fin);
    }
    this.actuelle = null;
    this.sortante = null;
  }
}

const audioJeu = new GestionnaireAudio();
