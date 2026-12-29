param([switch]$Lister)

$ErrorActionPreference = 'Stop'
$source = $PSScriptRoot
$publication = Join-Path $source '.publication/jeu_poney'
$depot = 'https://github.com/hugo2668/jeu_poney.git'

$fichiers = @(
  '.nojekyll', 'index.html', 'style.css', 'vendor/phaser.min.js', 'vendor/phaser-LICENSE.md',
  'README.md', 'ARCHITECTURE.md', 'QUETES.md', 'PUBLICATION.md', 'DEBUG.md', 'MODIFICATIONS.md',
  'ASSETS.md', 'Preparer-publication.ps1', 'tests/navigateur.mjs'
)
$extensions = @{
  assets = @('.png', '.jpg', '.jpeg', '.webp', '.mp3', '.m4a', '.wav', '.mp4')
  js = @('.js')
  'mini-jeux' = @('.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.mp3', '.wav')
}
$exclus = @(
  'assets/titre-jeu-poney.jpg',
  'assets/decor/tileset_village.png',
  'assets/plage/asset-plage-pin-chichi-coffre.png',
  'assets/plage/decor-plage.png',
  'assets/plage/tileset-plage.png',
  'assets/batiments/chateau.png',
  'assets/batiments/magasin_vetements.png',
  'assets/batiments/maison_rose.png',
  'assets/batiments/maison_violette.png',
  'assets/batiments/salle_danse.png',
  'assets/aerodrome.png',
  'assets/statue_crush.png',
  'assets/videos/generique-fin.mp4'
)
foreach ($dossier in $extensions.Keys) {
  foreach ($fichier in Get-ChildItem -LiteralPath (Join-Path $source $dossier) -Recurse -File) {
    $relatif = $fichier.FullName.Substring($source.Length + 1).Replace('\', '/')
    # Les PNG avec variante WebP servent de sources locales. Le portrait reste une icône iOS.
    if ($dossier -eq 'assets' -and $fichier.Extension -eq '.png' -and $relatif -ne 'assets/blizzard.png' -and
        (Test-Path -LiteralPath ([IO.Path]::ChangeExtension($fichier.FullName, '.webp')) -PathType Leaf)) { continue }
    if ($fichier.Extension -in $extensions[$dossier] -and $relatif -notmatch '(^|/)\.' -and $relatif -notin $exclus) {
      $fichiers += $relatif
    }
  }
}
foreach ($fichier in $fichiers) {
  if (!(Test-Path -LiteralPath (Join-Path $source $fichier) -PathType Leaf)) {
    throw "Fichier manquant : $fichier"
  }
}
if ($Lister) {
  $fichiers | Sort-Object
  return
}

if (!(Test-Path -LiteralPath (Join-Path $publication '.git'))) {
  git clone --branch main $depot $publication
  if ($LASTEXITCODE -ne 0) { throw 'Clonage impossible.' }
}
$origine = git -C $publication remote get-url origin
$branche = git -C $publication branch --show-current
if ($origine -ne $depot -or $branche -ne 'main') {
  throw 'La copie de publication doit pointer vers hugo2668/jeu_poney sur main.'
}
$changements = git -C $publication status --porcelain
if ($LASTEXITCODE -ne 0 -or $changements) {
  throw 'La copie de publication doit etre propre avant la synchronisation.'
}

foreach ($fichier in $fichiers) {
  $entree = Join-Path $source $fichier
  $sortie = Join-Path $publication $fichier
  if ((Test-Path -LiteralPath $sortie -PathType Leaf) -and
      (Get-FileHash -LiteralPath $entree).Hash -eq (Get-FileHash -LiteralPath $sortie).Hash) { continue }
  New-Item -ItemType Directory -Path (Split-Path -Parent $sortie) -Force | Out-Null
  Copy-Item -LiteralPath $entree -Destination $sortie -Force
}
$suivis = git -C $publication -c core.quotepath=false ls-files -- assets js mini-jeux
if ($LASTEXITCODE -ne 0) { throw 'Impossible de lister les fichiers suivis.' }
foreach ($fichier in $suivis) {
  if ($fichier -notin $fichiers) {
    $sortie = Join-Path $publication $fichier
    if (Test-Path -LiteralPath $sortie -PathType Leaf) { Remove-Item -LiteralPath $sortie -Force }
  }
}
git -C $publication status --short
