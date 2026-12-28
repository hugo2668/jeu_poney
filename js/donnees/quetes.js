const LIBELLE_PIECE_SUIVANTE = 'Entrer dans la pièce suivante';

// Les quêtes du jeu
const QUETE_PRINCIPALE = {
  introduction: `Blizzard Belliqueux s’est fait voler son cœur dans le TrotTrobus.
Il est retenu tout en haut de la tour du château de Perpigrand.

Trouve les quatre éléments demandés par le gardien, puis franchis les épreuves du château.

Bon courage, et au galop !`
};

const QUETE_ZEBRA = {
  introduction: 'Étalon Sage a refusé d’augmenter mon argent de poche… Je dois voler ces gants de foot en peau de crocodile chez Zebra. Ils pourraient convaincre le gardien de m’ouvrir la tour.',
  dejaRecuperes: 'J’ai déjà les gants pour le gardien. Je peux rejouer chez Zebra.',
  interpellation: 'Hé ! Repose ces gants !',
  alerte: 'Les vendeuses ont remarqué la disparition des gants !',
  antivolAttache: 'Retire l’antivol des gants dans la cabine.',
  antivolRetire: 'Antivol retiré. Rejoins la sortie.',
  portiques: 'Bip bip ! Les portiques ont détecté l’antivol des gants.',
  objectif: 'Gants de foot en peau de crocodile'
};

const QUETE_CESSNA = {
  introduction: `Depuis qu'on lui a volé son cœur, Blizzard Belliqueux est bien triste… Pour se remonter le moral, elle décide de faire un petit tour en Cessna à la recherche de ses petits plaisirs coupables, ces petites choses qui la remplissent de bonheur !

Aide Blizzard Belliqueux à récupérer les objets suivants :`,
  element: 'Cœur repéré dans la salle au tapis rouge',
  decouverte: `Blizzard Belliqueux a fait le plein de petits plaisirs coupables et se sent déjà beaucoup mieux !

Mais ce petit vol lui a aussi réservé une surprise… En survolant le château, elle a repéré son cœur volé dans la dernière salle de la tour, au bout du tapis rouge !`
};

const QUETE_JETSKI = {
  introduction: `Cœur retrouvé, cheveux au vent ! Pour fêter ça, Blizzard Belliqueux emprunte le jetski du ponton… sans trop demander la permission.

Rejoins l’arrivée avant de boire la tasse !`,
  consignes: 'Glisse ton doigt pour piloter. Un petit tap (ou le bouton) lance le turbo quand la jauge est pleine, et une figure en plein saut.',
  clavier: 'Au clavier : flèches pour piloter, Espace pour l’action.',
  conseils: {
    bouees: 'Passe entre les bouées !',
    tremplin: 'Fonce sur le tremplin !',
    figure: 'Tape pour une figure !',
    turbo: 'Turbo prêt : tape !'
  },
  victoire: 'Arrivée !',
  repliqueVictoire: 'Même pas décoiffée. Le bandana n’a pas bougé d’un poil.',
  defaite: 'À l’eau !',
  repliqueDefaite: 'Blizzard rentre à la nage. Elle boude.'
};

const QUETE_STATUE = {
  objets: [
    { cle: 'plumeDoreeRecuperee', motif: 'plume', etiquette: 'Plume\ndorée', indice: 'Cherche la plume en Cessna.' },
    { cle: 'coupeOrRecuperee', motif: 'coupe', etiquette: "Coupe\nd'or", indice: 'Gagne la coupe aux pénaltys.' },
    { cle: 'ferGraveRecupere', motif: 'fer', etiquette: 'Fer à cheval\ngravé', indice: 'Cherche le fer au nord-ouest du village.' }
  ],
  recompense: "Merci, tu m'as libéré. Pour te récompenser, tu débloques le galop étoilé. Bon vent."
};

const QUETE_PARIS = {
  introduction: 'Blizzard Belliqueux part à Paris pour une petite visite touristique ! Seul problème : elle n’a pas prévenu ses parents… Il ne faut surtout pas les croiser !\n\n' +
    'Profites-en pour récupérer ton ticket au SAV du TrotTrobus. Il pourrait bien te servir pour la suite de ton aventure.',
  objectifs: ['Prends ton ticket au guichet.', 'Rejoins la sortie avec le ticket.'],
  commerces: {
    pachamama: 'C’est fermé.',
    louisVuitton: 'Désolé, tu es trop pauvre',
    beerStation: 'Tu prends quoi ?'
  },
  prendreBoisson: 'Prendre un Long Island',
  passerSonChemin: 'Passer son chemin',
  pompette: 'Blizzard Belliqueux est pompette !',
  interpellations: {
    'tagada-d-amour': 'Blizzard ? Tu aurais pu nous prévenir !',
    'etalon-sage': 'Blizzard Belliqueux ! On ne part pas visiter Paris sans nous demander la permission.'
  },
  dejaRecupere: 'J’ai déjà mon ticket de déclaration de vol. Il prouvera que ce cœur est bien le mien.',
  objectif: 'Ticket de déclaration de vol récupéré'
};

const QUETE_BOULANGERIE = {
  choixAccueil: ['Saluer Madame Lemoineau', 'Hennir de manière agressive'],
  reponseAccueil: 'Tu veux ma photo ?',
  introduction: 'Pour le gardien, il me faut une baguette beurrée, du jambon et du fromage. Prépare-les à leurs postes, assemble le sandwich, puis sers-le au comptoir.',
  commande: ['Baguette', 'Jambon', 'Fromage'],
  validation: 'C’est bien la commande. Tu peux emporter le sandwich pour le gardien.',
  dejaPret: 'Ton sandwich était misérable',
  objectif: 'Sandwich prêt à livrer',
  remarques: [
    'Tu mérites rien',
    'Tu es ridicule',
    "J'ai jamais vu une telle pick me",
    'je prefererai manger une tarte aux ongles que ce sandwich'
  ]
};

const ETAPES_TOUR = Object.freeze({
  entreeFermee: 0,
  autorisation: 1,
  enigmeResolue: 2,
  passageBrimOuvert: 3,
  coeurRecupere: 4
});

const ELEMENTS_TOUR = [
  { cle: 'gantsRecuperes', objectif: QUETE_ZEBRA.objectif, manque: 'Les gants de gardien chez Zebra' },
  { cle: 'ticketParisRecupere', objectif: QUETE_PARIS.objectif, manque: 'Un passage au guichet à Paris' },
  { cle: 'sandwichPret', objectif: QUETE_BOULANGERIE.objectif, manque: 'Le sandwich à la boulangerie' },
  { cle: 'porteServiceTrouvee', objectif: QUETE_CESSNA.element, manque: 'Un vol réussi en Cessna' }
];

const QUETE_TOUR = {
  accueil: 'Halte ! Le château est fermé aux visiteurs.',
  autorisation: 'Ah, ces gants sont pour moi ? Merci pour le sandwich aussi. Et tu as ton ticket ! Vas-y, tu peux entrer.',
  accueilFouras: 'Tu dois trouver cette énigme pour passer à la prochaine pièce',
  enigme: `Son pouce est une clé qui ouvre les routes du monde.

Il bâtit le théâtre, mais laisse à d'autres le soin d'y jouer.

Libre de toute attache, il suit le courant, mais sait aussi le faire naître.

Qui suis-je ?`,
  reponse: 'hugo',
  erreur: 'Raté, mon petit poney. Essaie encore !',
  enigmeResolue: 'Bien joué, Blizzard ! L’escalier est à toi.',
  brim: 'Je suis Brr Brr Patapim',
  apresQuete: {
    fouras: 'Tu veux tirer sur mon doigt ?',
    videur: "Meme d'un carrefour je t'aurai recalé"
  },
  videur: {
    nom: 'Videur du Pachamama',
    refus: 'L’entrée est fermée pour toi. Tu m’as l’air un peu éméchée.\n\nComment détourner son attention ?',
    choix: [
      { libelle: 'Faire un 67', reaction: 'Blizzard fait un 67. Intrigué, le videur se retourne pour refaire le geste.' },
      { libelle: 'Faire un scuba dive', reaction: 'Blizzard mime une plongée sous-marine. Le videur se penche pour voir ce qu’elle a repéré.' },
      { libelle: 'Aboyer', reaction: 'Blizzard aboie. Le videur quitte son poste pour chercher le chien.' },
      { libelle: 'Mettre une perruque', reaction: 'Blizzard enfile une perruque. Le videur regarde autour de lui pour retrouver le poney qu’il vient de refuser.' }
    ],
    passageLibre: 'Le videur est distrait. À toi de passer !',
    objectif: 'Le videur est distrait. Récupère ton cœur !'
  },
  conclusion: 'Blizzard serre son cœur contre elle. Depuis le TrotTrobus, elle attendait cet instant. La lumière revient dans la tour de Perpigrand. Au galop, Blizzard !',
  progression: {
    [ETAPES_TOUR.autorisation]: 'L’entrée de la tour est ouverte.',
    [ETAPES_TOUR.enigmeResolue]: 'L’escalier est ouvert. Poursuis ta montée.',
    [ETAPES_TOUR.passageBrimOuvert]: 'Le passage est ouvert. Poursuis ton exploration.',
    [ETAPES_TOUR.coeurRecupere]: 'Quête terminée. Blizzard Belliqueux a retrouvé son cœur !'
  }
};
