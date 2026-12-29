# Journal des modifications

## v1.0.0

- Intégration de Phaser 3.90.0 et de sa licence MIT dans le jeu et dans les pénaltys.
- Après un échec de chargement, les panneaux réactivent leurs choix. Le vol vers Paris conserve un seul panneau de reprise quelle que soit la quantité de tentatives.
- Le jetski et les pénaltys annoncent qu’ils sont prêts dès que leur scène est prête, sans attendre la cadence de rendu d’une iframe recouverte par la transition.
- Depuis la pause du Cessna, retour possible à l’aérodrome. La touche de pause tenue enfoncée évite la répétition et les flèches ne s’accumulent plus pendant la pause.
- Si une piste AAC est indisponible ou échoue au décodage, le lecteur retente avec la variante MP3 locale.
- Les positions de sauvegarde devenues impraticables sont ramenées au départ et corrigées dans la sauvegarde. Les éléments acquis, les réglages, les records et l’ancienne migration des gants sont conservés.
- Ajout de la documentation et d’une recette Chromium reproductible sur le sous-chemin historique. Le clone de publication est désormais préparé à l’intérieur de `jeu_final`.

### Résultat de la recette

La recette a réussi sous Edge/Chromium sur Windows, sur les sources puis sur les fichiers préparés pour GitHub Pages. Elle a validé les quatre éléments de la quête, la tour jusqu’au cœur, le décodage du générique, la reprise de partie, les récompenses secondaires, les trois mini-jeux et une séance de pénaltys complète (3–0). Les pannes de Zebra et d’une piste AAC ont été injectées pour tester la reprise et le repli audio.

Sur la copie de publication locale, le titre est apparu en 1,50 s, le premier clic sur Jouer a atteint l’objectif en 1,09 s et la reprise à l’ouest après rechargement a pris 0,80 s. Il s’agit d’un relevé ponctuel en local. La recette a observé 223 réponses et aucune requête de jeu hors origine.

Le tactile a été testé en émulation Chromium à 390 × 844, avec joystick et rotation. Restent à vérifier manuellement Safari sur iPhone, la qualité sonore à l’écoute, la fluidité sur appareil et réseau mobiles ainsi que les parcours complets joués sans raccourcis d’automatisation.
