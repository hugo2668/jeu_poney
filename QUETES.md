# Quêtes, interactions et récompenses

Cette page contient la soluce. Les textes des quêtes sont dans `js/donnees/quetes.js`. L’objectif de pause liste les éléments de Perpigrand déjà validés.

## Retrouver le cœur volé dans le TrotTrobus

| Étape | Parcours | Champ de sauvegarde |
|---|---|---|
| Zebra | Entrer, prendre les gants, retirer l’antivol dans la cabine, passer les portiques en évitant les vendeuses. Une interpellation ou l’oubli de l’antivol permettent de réessayer. | `gantsRecuperes` |
| SAV du TrotTrobus | Depuis l’aérodrome, choisir Paris. Prendre le ticket au guichet au nord, puis rejoindre la sortie au sud. Une rencontre avec les parents relance le quartier ou ramène à l’aérodrome. La récompense est acquise à la sortie. | `ticketParisRecupere` |
| Boulangerie | Parler à Madame Lemoineau, aller en cuisine et préparer baguette, jambon et fromage. Retirer la salade si elle a été choisie, assembler et servir. | `sandwichPret` |
| Cessna | Choisir le vol à l’aérodrome et survivre jusqu’à la fin des 30 secondes. Le cœur est repéré au bout du tapis rouge. Ramasser la plume en vol si l’on veut aussi compléter la statue. | `porteServiceTrouvee` |
| Gardien | Quand les quatre éléments sont validés, parler au gardien, lui offrir les gants, puis entrer dans le château. | `etapeTour = 1` |
| Père Fouras | Demander l’énigme et saisir `hugo`. La casse, les espaces et la ponctuation courante sont acceptés. Une erreur laisse le formulaire ouvert. Escalier puis couloir. | `etapeTour = 2` |
| Brim | Parler à Brim pour ouvrir le passage. Avancer vers la porte suivante. | `etapeTour = 3` |
| Videur | Choisir une des quatre distractions, emprunter l’ouverture du cordon, récupérer le cœur dans la dernière salle. Le cœur est sauvegardé avant la vidéo. | `videurDistrait`, puis `etapeTour = 4` |
| Générique | Regarder ou laisser se terminer la vidéo, puis revenir au village. La clôture du Chemin du Kiff disparaît après le cœur. Le château reste visitable. | Étape finale conservée |

## Quêtes secondaires et activités

| Activité | Déclencheur et résultat |
|---|---|
| Statue du Prince Fortuné | Réunir le fer gravé au nord-ouest du village, la plume dorée au milieu du vol Cessna et la coupe des pénaltys. Interagir ensuite avec la statue pour débloquer et activer le galop étoilé. La fiche de Blizzard permet de le désactiver et de le réactiver. |
| Pénaltys | Accepter l’invitation de Désiré Doué pendant une rencontre. Alterner tirs et arrêts. Une victoire donne la coupe d’or, une seule fois dans la partie. Le jeu autonome affiche le résultat sur sa propre page. |
| Coffre | Après la fin de la tour, ouvrir le coffre à Grand-Champs. Il donne la kichta et débloque les lunettes cœur, équipables depuis la fiche. |
| Stand de chichis | Acheter avec la kichta du coffre. La kichta est consommée et l’achat est conservé. Sans argent, le stand refuse la transaction. |
| Ponton | Choisir « Observer l’horizon » pour alterner coucher de soleil et lune, ou « Faire du jet-ski » pour la course bonus. Le jetski garde son record local et laisse revenir à la plage. |
| Conversations et faune | Les rencontres aléatoires du village ont leurs répliques propres. Certaines conversations du Chemin du Kiff se déclenchent après avoir marché et se lancent avec « Tendre l’oreille ». Les conversations déjà écoutées sont enregistrées. Les lapins peuvent être approchés via le bouton d’action. |

L’inventaire est modélisé par des indicateurs de progression. L’objectif indique les preuves pour la tour, la statue présente ses trois empreintes et la fiche expose les accessoires débloqués.
