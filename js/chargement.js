const REVISION_JEU = new URL(document.currentScript.src).search;
const SPRITE_BLIZZARD = 'assets/blizzard_galop.webp';
const IMAGE_ACCUEIL = 'assets/accueil-carlaland.webp';
const animationReduite = matchMedia('(prefers-reduced-motion: reduce)');

async function decoderSon(contexte, url, options) {
  const decoder = async (fichier) => {
    const reponse = await fetch(fichier, options);
    if (!reponse.ok) throw new Error(`${fichier} : HTTP ${reponse.status}`);
    return contexte.decodeAudioData(await reponse.arrayBuffer());
  };
  try {
    return await decoder(url);
  } catch (erreur) {
    if (!url.endsWith('.m4a')) throw erreur;
    return decoder(url.slice(0, -4) + '.mp3');
  }
}

const ressourcesJeu = {
  travaux: new Map(),

  partager(cle, charger) {
    if (!this.travaux.has(cle)) {
      this.travaux.set(cle, Promise.resolve().then(charger).catch((erreur) => {
        this.travaux.delete(cle);
        throw erreur;
      }));
    }
    return this.travaux.get(cle);
  },

  imageDecodee(url) {
    return this.partager('image:' + url, async () => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    });
  },

  texture(cle, url, cadre) {
    return this.partager('texture:' + cle, async () => {
      const image = await this.imageDecodee(url);
      if (cadre) return this.jeu.textures.addSpriteSheet(cle, image, cadre);
      return this.jeu.textures.addImage(cle, image);
    });
  },

  images(images) {
    return Promise.all(Object.entries(images).map(([cle, url]) => this.texture(cle, url)));
  },

  son(cle, url) {
    return this.partager('son:' + cle, async () => {
      const contexte = this.jeu.sound.context;
      if (!contexte) return;
      const tampon = await decoderSon(contexte, url);
      this.jeu.cache.audio.add(cle, tampon);
    });
  },

  scripts(fichiers) {
    return Promise.all(fichiers.map((fichier) => this.partager('script:' + fichier, () =>
      new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = false; // téléchargements parallèles, exécution dans l’ordre déclaré
        script.src = 'js/' + fichier + '.js' + REVISION_JEU;
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          reject(new Error(`Script indisponible : ${fichier}`));
        };
        document.head.append(script);
      })
    )));
  },

  precharger(travail) {
    travail.catch((erreur) => console.warn('Préchargement interrompu', erreur));
  },

  apresRendu() {
    return new Promise((resolve) => this.jeu.events.once(Phaser.Core.Events.POST_RENDER, resolve));
  }
};

function finirChargementInitial() {
  const ecran = document.querySelector('#chargement-initial');
  if (!ecran || ecran.dataset.pret) return;
  ecran.dataset.pret = 'oui';
  document.querySelector('#progression-initiale').value = 3;
  return ecran.animate({ opacity: [1, 0] }, {
    duration: animationReduite.matches ? 0 : 210, easing: 'ease-out', fill: 'forwards'
  }).finished.then(() => ecran.remove());
}

let transitionEnCours = false;

async function changerScene(scene, action, { charger, attendre } = {}) {
  if (transitionEnCours) return false;
  transitionEnCours = true;
  const masque = document.querySelector('#transition-jeu');
  const message = masque.querySelector('.transition-erreur');
  const input = scene.input;
  const inputActif = input.enabled;
  input.enabled = false;
  masque.hidden = false;
  const duree = animationReduite.matches ? 0 : 145;
  const fondu = (avant, apres) => masque.animate({ opacity: [avant, apres] }, {
    duration: duree, fill: 'forwards', easing: 'ease-in-out'
  }).finished;
  const animation = setTimeout(() => masque.classList.add('attente'), 420);
  try {
    await Promise.all([fondu(0, 1), Promise.resolve().then(charger)]);
    action();
    await ressourcesJeu.apresRendu();
    if (attendre) await attendre();
    return true;
  } catch (erreur) {
    console.warn('Transition interrompue', erreur);
    clearTimeout(animation);
    masque.classList.remove('attente');
    await fondu(1, 1);
    message.hidden = false;
    const bouton = message.querySelector('button');
    bouton.focus();
    await new Promise((resolve) => bouton.addEventListener('click', resolve, { once: true }));
    message.hidden = true;
    return false;
  } finally {
    clearTimeout(animation);
    masque.classList.remove('attente');
    await fondu(1, 0);
    masque.hidden = true;
    masque.getAnimations().forEach((effet) => effet.cancel());
    input.enabled = inputActif;
    transitionEnCours = false;
  }
}

function attendreMiniJeu(scene, iframe) {
  scene.miniJeuPret = new Promise((resolve, reject) => {
    const minuterie = setTimeout(() => finir(new Error('Le mini-jeu ne répond pas')), 30000);
    const recevoir = (event) => {
      if (event.origin !== location.origin || event.source !== iframe.contentWindow ||
          event.data?.type !== 'mini-jeu-pret') return;
      finir(event.data.erreur ? new Error('Ressource du mini-jeu indisponible') : null);
    };
    const fermer = () => finir(new Error('Le mini-jeu a été fermé'));
    const finir = (erreur) => {
      clearTimeout(minuterie);
      window.removeEventListener('message', recevoir);
      scene.events.off('shutdown', fermer);
      if (erreur) reject(erreur);
      else resolve();
    };
    scene.events.once('shutdown', fermer);
    window.addEventListener('message', recevoir);
  });
  // Le message peut arriver avant le premier rendu Phaser du conteneur.
  scene.miniJeuPret.catch(() => {});
}

function lancerMiniJeu(scene, nom, options) {
  return changerScene(scene, () => {
    if (scene.sys.settings.key === nom) scene.scene.restart(options);
    else scene.scene.start(nom, options);
  }, {
    charger: () => preparerMiniJeu(nom),
    attendre: async () => {
      try {
        const pret = scene.scene.get(nom).miniJeuPret;
        if (!pret) throw new Error('Le mini-jeu n’a pas démarré');
        await pret;
      } catch (erreur) {
        scene.scene.stop(nom);
        scene.scene.resume('monde');
        await ressourcesJeu.apresRendu();
        throw erreur;
      }
    }
  });
}
