# Publier Carlaland

Le QR code cible `https://hugo2668.github.io/jeu_poney/`. La version de jeu est servie par GitHub Pages depuis `main` à la racine du dépôt `hugo2668/jeu_poney`. Garder la branche, la racine et cette adresse. Pour la reprise des joueurs, garder aussi la clé `jeu_poney-sauvegarde` et le traitement des anciens champs.

## Préparer puis publier

Exécuter les commandes depuis `jeu_final` dans PowerShell. Le compte Git doit avoir accès en écriture au dépôt. Le script synchronise les fichiers du jeu et la documentation dans un clone de publication isolé sous `.publication/jeu_poney`. Le ZIP complet est une sauvegarde locale distincte.

```powershell
if (Test-Path .publication/jeu_poney/.git) {
  git -C .publication/jeu_poney pull --ff-only origin main
  if ($LASTEXITCODE -ne 0) { throw 'Échec de la mise à jour de main' }
}
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\Preparer-publication.ps1
if ($LASTEXITCODE -ne 0) { throw 'Échec de la préparation' }
$copie = (Resolve-Path .publication/jeu_poney).Path
git -C $copie add -A
git -C $copie diff --cached --stat
git -C $copie diff --cached --name-status
git -C $copie diff --cached --check
node tests/navigateur.mjs $copie
```

Lire les changements et vérifier les résultats de la recette avant le commit. Le script applique la liste accessible avec `-Lister`. Adapter cette liste si un nouveau répertoire ou format est nécessaire. Le script retire de la copie publiée les anciens fichiers suivis de `assets`, `js` et `mini-jeux` qui ne figurent plus dans cette liste.

```powershell
git -C $copie commit -m 'Publier Carlaland v1.0.0'
if ($LASTEXITCODE -ne 0) { throw 'Échec du commit' }
git -C $copie tag -a v1.0.0 -m 'Carlaland v1.0.0'
if ($LASTEXITCODE -ne 0) { throw 'Vérifier le tag local et distant avant de continuer' }
git -C $copie push --atomic origin main refs/tags/v1.0.0
if ($LASTEXITCODE -ne 0) { throw 'Échec de la publication' }
```

Pour une mise à jour ultérieure, choisir une nouvelle version dans ces trois commandes. Un tag existant identifie la version de référence. Attendre la fin du déploiement de Pages, puis comparer le contenu de la page à la révision publiée. Tester **Jouer** et **Continuer** sur la même adresse dans deux profils de navigateur distincts. [Jeu public](https://hugo2668.github.io/jeu_poney/) · [Historique des déploiements](https://github.com/hugo2668/jeu_poney/actions)

## Cache et retour arrière

`v=1.0.0` accompagne les scripts et feuilles de style du jeu dans les quatre `index.html`. Le chargeur reprend cette révision pour les scripts chargés à la demande. Changer cette valeur dans les quatre fichiers lors d’une publication qui modifie les scripts ou le CSS. Pour un média remplacé, un nouveau nom évite de réutiliser son ancienne copie en cache. Phaser a sa propre révision.

En cas de régression publiée, faire un commit Git de revert et le pousser sur `main` pour republier à la même adresse. Garder les migrations de sauvegarde compatibles avec les champs de la version précédente. [Configuration de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Restaurer depuis le ZIP

Extraire la sauvegarde dans un dossier de travail. Elle contient les fichiers jouables, les sources et variantes d’assets, les sept guides, le moteur et la recette. Servir le dossier en HTTP et passer la recette avant de recopier la version vers le clone de publication.
