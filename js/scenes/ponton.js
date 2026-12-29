const REPLIQUES_HORIZON = {
  sunset: [
    'Blizzard… même quand tu doutes de toi, il y a sûrement quelqu’un qui se dit que sa journée est plus belle parce que tu es dedans.',
    'Comme on dit, après la pluie, le beau temps.',
    'Allez, garde un peu de lumière pour toi, d’accord ? Moi, demain, j’en ramène.',
    'Croque cette putain de vie !',
    'Crie-le : je mérite d’être aimée !',
    'Vas-y, fais-le, purée ! C’est maintenant, fonce, putain !'
  ],
  moon: [
    'Arrête de te lamenter et reprends ce qui te revient de droit.',
    'J’étais qu’une pauvre étoile du fond du bloc avant de devenir la Lune.',
    'Si tu ne crois pas en toi, personne d’autre ne le fera.',
    'L’homme qui déplace une montagne commence par déplacer les petites pierres.',
    'Un voyage de 1 000 km commence toujours par un pas.',
    'Vise la Lune, tu atterriras dans les étoiles.',
    'Ne mélange pas le shit et la beuh.',
    'C’est devant le mur qu’on voit mieux le mur.',
    'Regarde au loin, finis la tarte au ouin-ouin.'
  ]
};

const ATTENTE_HORIZON = 7000;
const DUREE_REPLIQUE_HORIZON = 10000;
const FIN_HORIZON = 5000;
const FONDU_HORIZON = 900;

class ScenePonton extends Phaser.Scene {
  constructor() {
    super('ponton');
  }

  create({ illustration } = {}) {
    const monde = this.scene.get('monde');
    const revenir = () => {
      this.scene.stop();
      this.scene.resume('monde');
    };
    if (!illustration) {
      ressourcesJeu.precharger(preparerHorizon(monde.horizonSuivant));
      creerPanneau(this, {
        titre: 'Ponton',
        appuiComplet: true,
        boutons: [
          { libelle: 'Faire du jet-ski', action: () => lancerMiniJeu(this, 'jetski') },
          { libelle: 'Observer l’horizon', action: () => {
            let image;
            return changerScene(this, () => this.scene.restart({ illustration: image }), {
              charger: async () => { image = await preparerHorizon(monde.horizonSuivant); }
            });
          } },
          { libelle: 'Retour', action: revenir }
        ]
      });
      return;
    }

    const astre = monde.horizonSuivant;
    monde.horizonSuivant = astre === 'sunset' ? 'moon' : 'sunset';
    monde.sauver(true);
    this.observer(astre, revenir, illustration);
  }

  observer(astre, revenir, illustration) {
    audioJeu.quitterAmbiancesVillage();
    audioJeu.suspendreMusique(true);
    const sons = audioJeu.jouerSonsHorizon(astre);
    let vagues = audioJeu.jouerVaguesHorizon();

    const ecran = document.createElement('dialog');
    ecran.className = `horizon horizon-${astre}`;
    ecran.setAttribute('aria-label', 'Observer l’horizon');
    const composition = document.createElement('div');
    composition.className = 'horizon-composition';
    ecran.animate({ opacity: [0, 1] }, { duration: animationReduite.matches ? 0 : 210, easing: 'ease-out' });
    illustration.alt = astre === 'sunset' ? 'Blizzard Belliqueux contemple le coucher de soleil depuis le ponton.'
      : 'Blizzard Belliqueux contemple la pleine lune depuis le ponton.';
    const fenetre = document.createElement('p');
    fenetre.className = 'horizon-replique';
    fenetre.setAttribute('aria-live', 'polite');
    composition.append(illustration, fenetre);
    const retour = document.createElement('button');
    retour.type = 'button';
    retour.className = 'horizon-retour';
    retour.textContent = 'Revenir au ponton';
    ecran.append(composition, retour);
    document.body.append(ecran);
    ecran.showModal();
    retour.focus({ preventScroll: true });

    const repliques = REPLIQUES_HORIZON[astre];
    let indice = 0;
    let minuterie;
    let fonduTexte;
    let ferme = false;
    const arreterObservation = () => {
      minuterie?.remove(false);
      fonduTexte?.cancel();
      sons?.arreter();
      vagues?.arreter();
      vagues = null;
    };
    const quitter = () => {
      if (ferme) return;
      ferme = true;
      arreterObservation();
      retour.disabled = true;
      ecran.animate({ opacity: [1, 0] }, { duration: FONDU_HORIZON, fill: 'forwards', easing: 'ease-in-out' });
      minuterie = this.time.delayedCall(FONDU_HORIZON, revenir);
    };
    const afficher = () => {
      if (ferme) return;
      const replique = repliques[indice++];
      if (replique === undefined) {
        fenetre.textContent = '';
        minuterie = this.time.delayedCall(FIN_HORIZON, quitter);
        return;
      }
      fenetre.textContent = replique;
      if (astre === 'moon') sons?.sonner();
      fonduTexte = fenetre.animate([
        { opacity: 0 }, { opacity: 1, offset: .09 }, { opacity: 1, offset: .9 }, { opacity: 0 }
      ], { duration: DUREE_REPLIQUE_HORIZON, easing: 'ease-in-out' });
      minuterie = this.time.delayedCall(DUREE_REPLIQUE_HORIZON, afficher);
    };
    retour.addEventListener('click', quitter);
    ecran.addEventListener('cancel', (event) => {
      event.preventDefault();
      quitter();
    });
    minuterie = this.time.delayedCall(ATTENTE_HORIZON, afficher);

    this.events.once('shutdown', () => {
      arreterObservation();
      ferme = true;
      ecran.remove();
      audioJeu.suspendreMusique(false, { fonduReprise: FONDU_HORIZON / 1000 });
    });
  }
}
