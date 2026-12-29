# Débogage et recette

Servir le projet en HTTP. GitHub Pages utilise le sous-chemin `/jeu_poney/`. En local, le stockage dépend de l’origine et du port choisis. Ouvrir les outils de développement et examiner **Console**, **Réseau** et **Application → Stockage local**.

## Recette automatisée

Installer Node.js 22 ou plus récent et disposer de Chrome, Chromium ou Edge. Depuis `jeu_final`, exécuter `node tests/navigateur.mjs`. Définir `CARLALAND_CHROME` avec le chemin du navigateur si la découverte automatique échoue. Pour tester la copie de publication, passer son chemin en dernier argument.

```powershell
$env:CARLALAND_CHROME = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node tests/navigateur.mjs .publication/jeu_poney
```

Le test crée un profil navigateur indépendant sous `.audit/`, sert les fichiers sous `/jeu_poney/`, interdit la résolution des hôtes externes et vérifie les exceptions ainsi que les ressources manquantes. Il couvre la progression et les retours de scène. Pour rendre l’essai reproductible, il place Blizzard près de certains points d’action, accélère la fin du Cessna et du générique, déclenche la fin du jetski et fixe les choix de l’adversaire aux pénaltys. L’équilibrage, les patrouilles en parcours complet, la qualité sonore, les gestes Safari et le rythme des animations se vérifient en jeu.

## Recette manuelle

1. Sur ordinateur, tester avec souris puis clavier. Jouer depuis un profil vierge, refuser une action, enregistrer une récompense, recharger et utiliser Continuer. Tester aussi le message de confirmation de nouvelle partie.
2. Sur iPhone avec Safari, tester les zones sûres en portrait, une rotation aller-retour, le joystick tactile, le changement d’application et le retour. Tester le focus et la validation de l’énigme avec le clavier iOS.
3. Jouer chaque mini-jeu à la main avec un échec et une victoire. Vérifier les retours, la plume, la coupe et l’absence de double récompense après avoir rejoué.
4. Écouter les différentes ambiances. Modifier les trois volumes, tester le mode muet et revenir en jeu. Vérifier le son du générique, ses commandes et le retour au village.
5. Sur le réseau mobile habituel, relever le temps entre navigation et titre, entre **Jouer** et l’objectif, et lors de la première entrée dans un lieu. Refaire avec cache chaud. Pour identifier un ralentissement, relever la durée des requêtes, le nombre d’octets transférés et les images longues dans l’onglet Performance.

## Pannes fréquentes

| Symptôme | Vérification |
|---|---|
| Le titre reste sur le chargement | Vérifier le statut de `vendor/phaser.min.js`, les scripts initiaux et le WebP d’accueil. Utiliser Réessayer. |
| Une transition affiche « Le décor n’a pas pu se charger » | Chercher la première erreur réseau et la casse du chemin. Revenir au panneau puis retenter. Si un script a commencé à s'exécuter et a levé une exception, recharger la page après correction. |
| Une image affiche un cadre vide | Vérifier l’orthographe de la clé de texture et le groupe de préchargement. Comparer les noms exacts avec la copie de publication. |
| Aucun son | Faire un appui dans le jeu pour déverrouiller Web Audio, puis vérifier les réglages et le statut des fichiers. Les pistes AAC concernées retentent en MP3. |
| Continuer est grisé | Vérifier l’origine, le profil et la présence de `jeu_poney-sauvegarde`. Le jeu exige deux coordonnées numériques finies pour charger la sauvegarde. |

## Copier une sauvegarde

Depuis la console de l’onglet qui possède la partie, afficher la valeur suivante et la copier dans un fichier texte.

```js
localStorage.getItem('jeu_poney-sauvegarde')
```

Pour la restaurer, sauvegarder d’abord la valeur actuelle de l’onglet cible. Depuis son écran titre, écrire la chaîne JSON sauvegardée dans `localStorage.setItem('jeu_poney-sauvegarde', texteJSON)`, puis recharger. Les volumes et records se copient séparément si nécessaire avec leurs clés documentées dans l’architecture.

Sur `localhost` et `127.0.0.1`, F8 prévisualise le générique pendant l’exploration et F9 bascule la clôture du Kiff avant la fin. Utiliser un profil de test pour reproduire des états avancés.
