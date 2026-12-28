const DECORS_PREPARES = 'assets/decors-prepares/';
const FICHIERS_VILLAGE = [
  'lieux/decor', 'lieux/batiments', 'lieux/batiments_images', 'lieux/village', 'lieux/riviere',
  'lieux/animations-village', 'lieux/faune', 'lieux/terrain', 'lieux/plage', 'lieux/jetski',
  'donnees/decors', 'lieux/vegetation', 'lieux/motifs-dores', 'lieux/statue',
  'personnages/poney', 'personnages/galop-etoile',
  'commandes/joystick', 'commandes/interface', 'commandes/panneau', 'commandes/enigme',
  'commandes/ambiances-village', 'commandes/sabots', 'commandes/reglages-audio', 'commandes/generique',
  'donnees/personnage', 'donnees/quetes', 'donnees/interactions', 'donnees/rencontres',
  'lieux/rencontres', 'lieux/conversations-plaine', 'scenes/monde', 'scenes/statue', 'scenes/fiche',
  'scenes/pause', 'scenes/objectif', 'scenes/ponton', 'scenes/zebra-dialogue',
  'scenes/paris-dialogue', 'scenes/perpigrand-dialogue'
];

function ajouterScenes(scenes) {
  for (const [cle, classe] of Object.entries(scenes)) {
    if (!ressourcesJeu.jeu.scene.keys[cle]) ressourcesJeu.jeu.scene.add(cle, classe);
  }
}

function chargerDecors(noms) {
  return ressourcesJeu.images(Object.fromEntries(noms.map((nom) => [nom, `${DECORS_PREPARES}${nom}.webp`])));
}

function preparerVillage() {
  return ressourcesJeu.partager('village', async () => {
    const images = chargerDecors(['terrain-village', 'village', 'prince-fortune', 'chateau', 'aerodrome',
      'maison_rose', 'magasin', 'danse', 'maison_fleurie', 'plage-fleurs', 'plage-galet', 'plage-buisson']);
    const poney = ressourcesJeu.texture('galop', SPRITE_BLIZZARD, { frameWidth: 131, frameHeight: 108 });
    await Promise.all([images, poney, ressourcesJeu.scripts(FICHIERS_VILLAGE)]);
    ajouterScenes({ monde: SceneMonde, fiche: SceneFiche, pause: ScenePause, objectif: SceneObjectif,
      statue: SceneStatue, 'chasse-lapin': SceneChasseLapin, 'tresor-plage': SceneTresorPlage,
      chichis: SceneChichis, ponton: ScenePonton, 'zebra-dialogue': SceneDialogueZebra,
      'paris-dialogue': SceneDialogueParis, 'perpigrand-dialogue': SceneDialoguePerpigrand });
    const vegetaux = [...new Set(DECORS.map(({ type }) => type))].filter((nom) => nom !== 'arbre_pin_maritime');
    await Promise.all([chargerDecors(vegetaux.map((nom) => 'decor_' + nom)), ressourcesJeu.images({
      heros: 'assets/blizzard.webp',
      'manuel-neuer': 'assets/personnages/manuel-neuer.webp',
      ...Object.fromEntries(PERSONNAGES_RENCONTRES.map(({ cle, fichier }) => [cle, fichier])),
      ...Object.fromEntries(Object.keys(IMAGES_FAUNE).map((cle) => [cle, `assets/fauna/${cle}.webp`]))
    })]);
  });
}

function preparerAudioVillage() {
  ressourcesJeu.precharger(audioJeu.chargerSabots());
  ressourcesJeu.precharger(audioJeu.chargerBruitages(Object.keys(BRUITAGES_JEU)
    .filter((cle) => !['tirPenalty', 'siffletPenalty'].includes(cle))));
}

function preparerLunettes() {
  return chargerDecors(['plage-lunettesPortrait', 'plage-lunettesProfil']);
}

function preparerPlage() {
  return ressourcesJeu.partager('plage', () => Promise.all([
    chargerDecors(['terrain-ouest', 'cote-grand-champs', 'sol-sous-bois-kiff', 'decor_arbre_pin_maritime',
      ...Object.keys(PIECES_PLAGE).map((nom) => 'plage-' + nom)]),
    ressourcesJeu.images({
      'brim-brim-patapoum': 'assets/personnages/brim-brim-patapoum.webp',
      'paris-ticket-declaration': 'assets/paris/ticket-declaration.png'
    })
  ]));
}

function preparerBoulangerie(cuisine = false) {
  return ressourcesJeu.partager(cuisine ? 'cuisine' : 'boulangerie', async () => {
    await Promise.all([
      ressourcesJeu.scripts(['lieux/cadrage-salle', 'scenes/boulangerie', 'scenes/sandwich']),
      ressourcesJeu.images({
        'madame-lemoineau': 'assets/Madame_Lemoineau.webp',
        ...(cuisine ? { 'cuisine-boulangerie': 'assets/boulangerie-cuisine.webp',
          'jambon-boulangerie': 'assets/jambon.webp' } : { 'interieur-boulangerie': 'assets/boulangerie-interieur.webp' })
      })
    ]);
    ajouterScenes({ boulangerie: SceneBoulangerie, sandwich: SceneSandwich });
  });
}

function preparerZebra() {
  return ressourcesJeu.partager('zebra', async () => {
    ressourcesJeu.precharger(audioJeu.prechargerMusique('zebra'));
    ressourcesJeu.precharger(ressourcesJeu.son('zebra-portiques', 'assets/zebra/zebra-portiques.wav'));
    await ressourcesJeu.scripts(['lieux/cadrage-salle', 'lieux/zebra', 'scenes/zebra']);
    ajouterScenes({ zebra: SceneZebra });
    await ressourcesJeu.images(Object.fromEntries(IMAGES_ZEBRA.map((nom) => [
      `zebra-${nom}`, `assets/zebra/zebra-${nom}.${nom === 'boutique' ? 'webp' : 'png'}`
    ])));
  });
}

function preparerVolParis() {
  return ressourcesJeu.partager('paris-vol', async () => {
    await ressourcesJeu.scripts(['lieux/vol-cessna', 'scenes/paris-vol']);
    ajouterScenes({ 'paris-vol': SceneVolParis });
  });
}

function preparerParis() {
  return ressourcesJeu.partager('paris', async () => {
    ressourcesJeu.precharger(audioJeu.prechargerMusique('paris'));
    await ressourcesJeu.scripts(['lieux/paris', 'scenes/paris']);
    ajouterScenes({ paris: SceneParis });
    const images = Object.fromEntries(['facade-creme', 'facade-rose', 'guichet', 'lampadaire', 'paves', 'ticket-declaration']
      .map((nom) => [`paris-${nom}`, `assets/paris/${nom}.png`]));
    for (const { cle } of PARIS.parents) {
      for (const vue of ['face', 'droite', 'dos']) images[`${cle}-${vue}`] = `assets/personnages/${cle}-${vue}.png`;
    }
    await ressourcesJeu.images(images);
  });
}

function preparerChateau(rang = 0) {
  return ressourcesJeu.partager('chateau:' + rang, async () => {
    if (rang === 0) {
      ressourcesJeu.precharger(audioJeu.prechargerMusique('chateau'));
      ressourcesJeu.precharger(ressourcesJeu.son('fouras-pet', 'assets/personnages/fouras-pet.wav'));
    }
    await ressourcesJeu.scripts(['lieux/chateau', 'scenes/chateau']);
    ajouterScenes({ chateau: SceneChateau });
    const piece = TOUR.ordre[rang];
    const personne = piece === 'hall' ? TOUR.fouras : TOUR[piece];
    if (personne) await ressourcesJeu.texture(personne.image, `assets/personnages/${personne.image}.webp`);
  });
}

function preparerHorizon(astre) {
  return ressourcesJeu.partager('horizon:' + astre, async () => {
    audioJeu.cacheEffets = ressourcesJeu.jeu.cache.audio;
    const cloche = astre === 'moon' ? SONS_HORIZON.cloche : [];
    const sons = [...SONS_HORIZON[astre], ...cloche].map((nom) =>
      ressourcesJeu.son('horizon-' + nom, `assets/Sound/plage_horizon/${nom}.${nom === 'sunset' ? 'm4a' : 'mp3'}`).catch((erreur) => {
        console.warn('Son de l’horizon indisponible', erreur);
      }));
    const [image] = await Promise.all([ressourcesJeu.imageDecodee(`assets/plage/${astre}.webp`), ...sons]);
    return image;
  });
}

const INSTALLER_MINI_JEU = {
  cessna: () => ajouterScenes({ cessna: SceneCessna }),
  jetski: () => ajouterScenes({ jetski: SceneJetski }),
  penalty: () => ajouterScenes({ penalty: ScenePenalty })
};
const FICHIERS_MINI_JEUX = {
  cessna: ['icon.png', '../../js/donnees/quetes.js', '../../js/lieux/motifs-dores.js',
    '../../js/lieux/vol-cessna.js', '../../assets/blizzard_galop.webp'],
  jetski: ['planche.png', '../../assets/blizzard_galop.webp'],
  penalty: ['assets/terrain-tir.jpg', 'assets/terrain-garde.jpg', '../../assets/blizzard.webp',
    '../../assets/desire-doue.webp']
};

function preparerMiniJeu(nom, avecPage = true) {
  if (avecPage) {
    ressourcesJeu.precharger(audioJeu.prechargerMusique(nom === 'jetski' ? MUSIQUE_PLAGE : nom));
    if (nom === 'penalty') ressourcesJeu.precharger(audioJeu.chargerBruitages(['tirPenalty', 'siffletPenalty']));
    ressourcesJeu.precharger(ressourcesJeu.partager('page:' + nom, async () => {
      const base = new URL(`mini-jeux/${nom}/`, document.baseURI);
      await Promise.all(['index.html', 'style.css', 'game.js', ...FICHIERS_MINI_JEUX[nom]].map(async (fichier) => {
        const avecRevision = /\.(?:js|html|css)$/.test(fichier);
        const url = new URL(fichier + (avecRevision ? REVISION_JEU : ''), base);
        const reponse = await fetch(url, { priority: 'low' });
        if (!reponse.ok) throw new Error(`${url} : HTTP ${reponse.status}`);
        await reponse.arrayBuffer();
      }));
    }));
  }
  return ressourcesJeu.partager('mini-jeu:' + nom, async () => {
    await ressourcesJeu.scripts(['scenes/' + nom]);
    INSTALLER_MINI_JEU[nom]();
  });
}
