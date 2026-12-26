// Distances en pixels du village, après application de son échelle.
const REGLAGES_RENCONTRES = { distanceMin: 1000, distanceMax: 1900, distanceNouvelEssai: 48 };

const PERSONNAGES_RENCONTRES = [
  {
    cle: 'boucle-doree', fichier: 'assets/boucle-doree.webp', cadre: [178, 36, 991, 1242], hauteur: 102,
    nom: 'Boucle Dorée', repliques: ["Je rêve de pouvoir fumer avec Tagada d'Amour comme tu le fais"]
  },
  {
    cle: 'the-weeknd', fichier: 'assets/the-weeknd.webp', cadre: [2, 2, 342, 653], hauteur: 110,
    nom: 'The Weeknd', repliques: ["Tu sais moi aussi, la célébrité m'a fait perdre mon coeur, alors force à toi poto"]
  },
  {
    cle: 'droide-slayance', fichier: 'assets/droide-slayance.webp', cadre: [2, 2, 461, 477], hauteur: 94,
    nom: 'Le droïde Star Wars', repliques: ['Que là Slayance soit avec toi']
  },
  // Les cadres des poses de profil suivent la silhouette visible jusqu’aux sabots.
  {
    cle: 'etalon-sage-droite-512', fichier: 'assets/personnages/etalon-sage-droite-512.webp', cadre: [186, 215, 848, 970], hauteur: 98,
    nom: 'Étalon Sage', repliques: ["Non, pas plus d'argent de poche. Je prefere Etoile Insouciante de toute facon", 'c’est cela oui']
  },
  {
    cle: 'tagada-damour-droite-512', fichier: 'assets/personnages/tagada-damour-droite-512.webp', cadre: [140, 238, 924, 910], hauteur: 98,
    nom: 'Tagada d’Amour', repliques: ['Tu me fais trop rire!', 'Dose', 'douuuucement']
  },
  {
    cle: 'bestie', fichier: 'assets/bestie.webp', cadre: [2, 2, 434, 592], hauteur: 102,
    nom: 'Bestie', repliques: ['crève', 'bah voilà on s’est tout dit']
  },
  {
    cle: 'branche-noueuse', fichier: 'assets/branche-noueuse.webp', cadre: [2, 2, 417, 613], hauteur: 102,
    nom: 'Branche Noueuse', repliques: ['à taaaaable']
  },
  {
    cle: 'crapaud-lubrique', fichier: 'assets/crapaud-lubrique.webp', cadre: [2, 2, 431, 609], hauteur: 102,
    nom: 'Crapaud Lubrique', repliques: ['pardon mamoune']
  },
  {
    cle: 'cillian-murphy', fichier: 'assets/cillian-murphy.webp', cadre: [4, 3, 382, 867], hauteur: 105,
    nom: 'Cillian Murphy', repliques: ["tu sais, pour rejoindre les Peakme Blinders, tu n'as pas besoin de coeur."]
  },
  {
    cle: 'desire-doue', fichier: 'assets/desire-doue.webp', cadre: [0, 0, 255, 680], hauteur: 108,
    nom: 'Désiré Doué', repliques: ['Alors Blizzard, on se fait une séance de pénaltys ?'], invitation: 'penalty'
  }
];
