# Carlaland · Jeu Poney

Blizzard Belliqueux a perdu son cœur dans le TrotTrobus. Explore le village, réunis les quatre éléments demandés par le gardien de Perpigrand et monte jusqu’à la dernière salle de la tour.

Le QR code ouvre l’adresse historique du jeu. [Jouer à Carlaland](https://hugo2668.github.io/jeu_poney/)

## Lancer le jeu en local

Ouvrir `jeu_final` dans un éditeur et le servir en HTTP avec Live Server, ou utiliser Python 3 depuis ce dossier.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Ouvrir `http://127.0.0.1:8000/`. Pour essayer le jeu sur un iPhone du même réseau, démarrer le serveur avec `--bind 0.0.0.0` puis ouvrir `http://ADRESSE_IP_DU_PC:8000/` sur le téléphone. Garder le téléphone en portrait.

Une fois le dossier récupéré, un navigateur et un serveur statique suffisent, même sur un ordinateur déconnecté d’Internet. Phaser 3.90.0 est inclus. Le jeu utilise le stockage du navigateur et des fichiers locaux. Le serveur GitHub Pages sert la version publique.

## Commandes et sauvegarde

- Sur téléphone, glisser le joystick. Sur ordinateur, utiliser le joystick à la souris ou les flèches du clavier. Le bouton `!` affiche l’action disponible et peut aussi être activé au clavier avec Entrée ou Espace.
- Toucher Blizzard ouvre sa fiche. Le bouton de pause donne accès à l’objectif et aux réglages de volume.
- Le jeu enregistre automatiquement la position extérieure, les objets acquis et les étapes validées. **Continuer** reprend sur la carte, à l’entrée du lieu si la session s’est arrêtée pendant une épreuve intérieure.
- Pour conserver une partie, revenir à la même adresse dans le même profil. **Recommencer ?** demande un deuxième appui avant de remplacer la partie.

## Reprendre le développement

| Fichier | Contenu |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Scènes, chargement, données et cycle de vie |
| [QUETES.md](QUETES.md) | Soluce, conditions, récompenses et cas d’échec |
| [DEBUG.md](DEBUG.md) | Recette, dépannage, sauvegardes et mesures |
| [PUBLICATION.md](PUBLICATION.md) | Procédure GitHub Pages et version de référence |
| [MODIFICATIONS.md](MODIFICATIONS.md) | Journal de version et résultat de la recette |
| [ASSETS.md](ASSETS.md) | Ressources, formats et préparation des décors |
