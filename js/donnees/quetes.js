// Les quêtes du jeu
const QUETE_PRINCIPALE = {
  totalElements: 4,
  introduction: `Blizzard Belliqueux s’est fait voler son cœur dans le TrotTrobus.
Il est retenu tout en haut de la tour du château de Perpigrand.

Pour entrer dans la tour, il te faudra trouver quatre éléments clés.
Ensuite, il faudra braver les épreuves et éviter les pièges qui t’attendent.

Bon courage, et au galop !`
};

const QUETE_ZEBRA = {
  introduction: 'Papa a refusé d’augmenter mon argent de poche… Et le garde donnerait n’importe quoi pour cette écharpe à sequins. Avec ce cadeau, il me laissera peut-être entrer dans la salle du cœur.',
  dejaRecuperee: 'J’ai déjà l’écharpe à sequins. Je la garde pour le garde de la tour.',
  interpellation: 'Hé ! Repose cette écharpe !',
  objectif: 'Écharpe à sequins récupérée'
};

const QUETE_CESSNA = {
  introduction: 'Depuis qu’on lui a volé son cœur, Blizzard Belliqueux se console comme elle peut. Un tour en Cessna, quelques plaisirs coupables… et pendant quelques secondes, plus de château ni de cœur à récupérer.',
  element: 'Porte de service de la tour',
  decouverte: '« Attends… derrière la tour, c’était une porte de service ? Je pourrai peut-être entrer par là ! »'
};

const QUETE_PARIS = {
  objectifs: ['Prends ton ticket au guichet.', 'Rejoins la sortie avec le ticket.'],
  interpellation: 'Blizzard ? Tu aurais pu nous prévenir !',
  dejaRecupere: 'J’ai déjà mon ticket de déclaration de vol. Il prouvera que ce cœur est bien le mien.',
  objectif: 'Ticket de déclaration de vol récupéré'
};

const QUETE_BOULANGERIE = {
  introduction: 'Pour le garde du chateau, il me faut une baguette beurrée, du jambon et du fromage. Prépare-les à leurs postes, assemble le sandwich, puis sers-le au comptoir.',
  commande: ['Baguette', 'Jambon', 'Fromage'],
  validation: 'C’est bien la commande. Tu peux emporter le sandwich pour le garde du chateau.',
  dejaPret: 'Tu as déjà le sandwich pour le garde du chateau.',
  objectif: 'Sandwich prêt à livrer',
  remarques: [
    'Tu mérites rien',
    'Tu es ridicule',
    "J'ai jamais vu une telle pick me",
    'je prefererai manger une tarte aux ongles que ce sandwich'
  ]
};
