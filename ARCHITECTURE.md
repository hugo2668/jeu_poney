# Architecture de Carlaland

Le jeu est un site statique en HTML, CSS et JavaScript. Le moteur Phaser et sa licence MIT sont dans `vendor/`. La branche de publication sert les chemins relatifs sous `/jeu_poney/`. Trois sous-pages embarquées partagent la même origine et fonctionnent également en accès direct, avec une progression principale accessible depuis le jeu parent.

| Emplacement | Responsabilité |
|---|---|
| `index.html`, `style.css`, `js/main.js` | Conteneur, chargement initial, mise à l’échelle et entrée Phaser |
| `js/chargement.js` | Mise en cache des chargements, décodage, transitions et signal de disponibilité des mini-jeux |
| `js/ressources.js` | Dépendances et installation des scènes, textures et préchargements par lieu |
| `js/scenes/` | Titre, village, lieux intérieurs, dialogues et écrans de jeu |
| `js/lieux/` | Géométrie, collisions, rendu ou animation des lieux et rencontres |
| `js/donnees/` | Textes, interactions, personnages, décors et accès à la sauvegarde |
| `js/commandes/` | Joystick et clavier, interface, panneaux, sons, formulaire et vidéo |
| `js/personnages/` | Affichage du poney, lunettes et galop étoilé |
| `mini-jeux/` | Cessna et jetski en Canvas 2D, pénaltys avec leur propre instance Phaser |

## Déroulement des scènes

1. Le titre charge sa texture et laisse le village se préparer en arrière-plan. Les scripts sont des scripts classiques chargés dans l’ordre défini par `FICHIERS_VILLAGE`. Les déclarations au niveau global peuvent dépendre de cet ordre.
2. `SceneMonde` initialise les indicateurs, place le poney et affiche la carte. Les panneaux superposés mettent la scène de fond en pause et la réactivent à la fermeture. La boulangerie utilise la mise en sommeil du village.
3. `changerScene` bloque les entrées pendant le fondu, attend les ressources et le premier rendu, puis rétablit les entrées. En cas d’échec, la boîte de retour se ferme avant de rendre la main au panneau d’origine. Renvoyer la promesse de la transition au panneau permet à celui-ci de réactiver ses boutons après l’échec.
4. Les mini-jeux sont créés dans une iframe. Ils signalent que leurs ressources sont prêtes avec `mini-jeu-pret`. Le jeu parent vérifie la fenêtre et l’origine du message. Les retours et le résultat des pénaltys passent par `postMessage`. Le Cessna transmet son résultat et sa plume par les fonctions exposées sur l’iframe.
5. Pour ajouter une scène, déclarer son script et ses ressources dans `ressources.js`, puis ajouter le point d’entrée et le retour. Nettoyer sur `shutdown` les événements installés sur `window`, les observateurs DOM et les éléments HTML ajoutés.

## Persistance

La clé `jeu_poney-sauvegarde` contient du JSON. `x` et `y` sont des coordonnées de la carte à l’échelle du jeu. Les champs absents reprennent leurs valeurs initiales. `SceneMonde` migre `echarpeRecuperee` vers `gantsRecuperes` si la nouvelle clé est absente. Une position hors carte, dans un obstacle ou derrière la clôture avant la fin est ramenée au départ, avec les récompenses déjà acquises.

Les méthodes de `SceneMonde` valident et enregistrent les récompenses. L’intérieur d’un lieu, une tentative ou un dialogue en cours vit en mémoire. Les volumes utilisent `carlaland-audio` et les records distincts utilisent `cessna-record` et `jetski-record`. Ajouter de préférence des champs facultatifs et tester une ancienne sauvegarde avant publication.

## Rendu, entrée et audio

L’écran s’adapte à la zone visible et aux marges sûres. Les panneaux, les joysticks et le formulaire du Père Fouras utilisent le redimensionnement de Phaser ou `visualViewport`. Le jeu gère les contrôles tactiles et clavier selon la scène. Les mini-jeux ont leurs propres commandes.

La carte ouest et les intérieurs sont chargés à l’approche d’une zone. Les décors précomposés évitent de recalculer la carte au démarrage. Web Audio gère les fondus, les ambiances et les effets. Plusieurs pistes utilisent AAC en premier et MP3 en secours. La vidéo du générique est un média local doté d’une sortie de secours si la lecture échoue.
