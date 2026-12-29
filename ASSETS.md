# Ressources de Carlaland

| Emplacement | Usage |
|---|---|
| `assets/accueil-carlaland.webp`, `assets/blizzard_galop.webp` | Illustration du titre et planche de galop (quatre cadres de 131 × 108) |
| `assets/decors-prepares/` | WebP de terrain, bâtiments, végétation et accessoires utilisés à l’exécution |
| `assets/decor/`, `assets/batiments/`, `assets/plage/` | Planches et images sources, plus les illustrations de l’horizon |
| `assets/personnages/`, `assets/fauna/` | Sprites des PNJ, silhouettes et planches de faune |
| `assets/paris/`, `assets/zebra/` | Décors et objets dédiés à Paris et Zebra |
| `assets/Sound/` | Musiques, ambiances et bruitages regroupés par usage |
| `assets/videos/` | Vidéo du générique et encodage allégé utilisé en jeu |
| `mini-jeux/` | Icône du Cessna, planche du jetski, terrains et coupe des pénaltys |
| `vendor/` | Distribution Phaser 3.90.0 et texte de licence MIT |

## Modifier et exporter

- Respecter exactement la casse des chemins, notamment `assets/Sound/`, `Madame_Lemoineau.webp` et les noms avec espaces. Sous Windows, un chemin mal capitalisé peut fonctionner puis échouer sur GitHub Pages.
- Les dimensions des planches sont des données de jeu. Mettre à jour le découpage dans `js/ressources.js`, `js/lieux/` ou le `game.js` du mini-jeu si les cadres changent.
- Le village et l’ouest se raccordent à `x = -120` en pixels de carte. `terrain-village.webp` et `terrain-ouest.webp` s’affichent à leur taille finale. Les décors individuels s’alignent sur leur point d’ancrage et leur emprise au sol. Le code de composition existant est dans `terrain.js`, `batiments_images.js`, `vegetation.js` et `plage.js`. Aucun exporteur complet de ces WebP n’est fourni dans le dossier. Conserver les sorties déjà préparées et vérifier le raccord en jeu après un réexport.
- Les PNG de travail et les pistes d’origine restent dans le ZIP complet. La liste de publication conserve les WebP et les seuls éléments utilisés, dont les MP3 de secours de l’AAC et `blizzard.png` pour l’icône iOS. Tester les variantes dans la copie destinée à Pages.
- Les sources et attributions des illustrations, enregistrements et vidéos existants ne sont pas renseignées dans `jeu_final`. Conserver les fichiers d’origine et renseigner l’auteur, la provenance et la licence lors des prochains ajouts. La licence Phaser s’applique au moteur.

La version du moteur est celle du projet d’origine. [Distribution officielle de Phaser 3.90.0](https://phaser.io/download/release/v3.90.0)
