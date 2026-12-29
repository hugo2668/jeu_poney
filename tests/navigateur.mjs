import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { setTimeout as patienter } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const projet = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = process.argv[2] ? resolve(process.argv[2]) : projet;
const travail = join(projet, '.audit');
const fichiersServis = new Set([
  'index.html', 'style.css',
  ...(await Promise.all(['assets', 'js', 'mini-jeux', 'vendor'].map(async (dossier) =>
    (await readdir(join(site, dossier), { recursive: true }))
      .map((nom) => dossier + '/' + nom.replaceAll('\\', '/'))))).flat()
]);
const navigateur = process.env.CARLALAND_CHROME ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(existsSync);
assert(navigateur, 'Définir CARLALAND_CHROME avec le chemin de Chrome, Chromium ou Edge.');

const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.mp4': 'video/mp4'
};
const panne = new Set();
const requetes = [];
const serveur = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/jeu_poney/')) {
    res.writeHead(404).end();
    return;
  }
  const nom = decodeURIComponent(url.pathname.slice('/jeu_poney/'.length)) || 'index.html';
  const fichier = resolve(site, nom);
  if (relative(site, fichier).startsWith('..') || nom.startsWith('.')) {
    res.writeHead(403).end();
    return;
  }
  let taille;
  try {
    if (panne.has(nom) || !fichiersServis.has(nom)) throw new Error('Fichier indisponible');
    const info = await stat(fichier);
    if (!info.isFile()) throw new Error('Fichier absent');
    taille = info.size;
  } catch {
    requetes.push({ nom, status: 404, simulee: panne.has(nom) });
    res.writeHead(404).end();
    return;
  }
  const entetes = { 'Content-Type': mime[extname(nom)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=3600' };
  const plage = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const debut = plage ? Number(plage[1]) : 0;
  const fin = Math.min(taille - 1, plage?.[2] ? Number(plage[2]) : taille - 1);
  const status = plage ? 206 : 200;
  if (plage) entetes['Content-Range'] = `bytes ${debut}-${fin}/${taille}`;
  entetes['Content-Length'] = fin - debut + 1;
  requetes.push({ nom, status, taille: entetes['Content-Length'] });
  res.writeHead(status, entetes);
  const flux = createReadStream(fichier, { start: debut, end: fin });
  res.on('close', () => flux.destroy());
  flux.pipe(res);
});

async function attendre(verifier, libelle, delai = 14000) {
  const fin = Date.now() + delai;
  while (Date.now() < fin) {
    const resultat = await verifier();
    if (resultat) return resultat;
    await patienter(75);
  }
  throw new Error('Attente dépassée — ' + libelle);
}

await mkdir(travail, { recursive: true });
const profil = await mkdtemp(join(travail, 'chrome-'));
await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${serveur.address().port}/jeu_poney/`;
const enfant = spawn(navigateur, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`,
  '--no-first-run', '--disable-background-networking', '--disable-component-update',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--window-size=1280,920',
  '--enable-unsafe-swiftshader', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
let socket;
let erreurNavigateur;
let journalNavigateur = '';
enfant.on('error', (erreur) => { erreurNavigateur = erreur; });
enfant.stderr.on('data', (donnees) => { journalNavigateur = (journalNavigateur + donnees).slice(-1800); });
const erreurs = [];
const externes = new Set();
const mesures = [];
let derniereEtape;

try {
  const port = await attendre(async () => {
    if (erreurNavigateur) throw erreurNavigateur;
    return readFile(join(profil, 'DevToolsActivePort'), 'utf8').then((s) => s.split('\n')[0]).catch(() => null);
  }, 'ouverture du navigateur');
  const onglets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(onglets.find(({ type }) => type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, echec) => {
    socket.addEventListener('open', ok, { once: true });
    socket.addEventListener('error', echec, { once: true });
  });
  let compteur = 0;
  const demandes = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { ok, echec } = demandes.get(message.id) ?? {};
      demandes.delete(message.id);
      if (message.error) echec?.(new Error(message.error.message));
      else ok?.(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const detail = message.params.exceptionDetails;
      erreurs.push(detail.exception?.description ?? detail.text);
    }
    if (message.method === 'Network.requestWillBeSent') {
      const adresse = message.params.request.url;
      if (/^https?:/.test(adresse) && !adresse.startsWith(url)) externes.add(adresse);
    }
  });
  const cdp = (method, params = {}) => new Promise((ok, echec) => {
    const id = ++compteur;
    demandes.set(id, { ok, echec });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const js = async (expression) => {
    const reponse = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (reponse.exceptionDetails) throw new Error(reponse.exceptionDetails.exception?.description ?? expression);
    return reponse.result.value;
  };
  const voir = (code, nom = code, delai) => attendre(() => js(code), nom, delai);
  const signaler = (nom) => {
    derniereEtape = nom;
    console.log('• ' + nom);
  };
  const actif = (nom) => voir(`s(${JSON.stringify(nom)})?.sys.isActive() && !document.querySelector('#transition-jeu')?.offsetWidth`, nom);
  const charger = async () => {
    await cdp('Page.navigate', { url });
    await voir("typeof Phaser !== 'undefined' && !document.querySelector('#chargement-initial')", 'écran titre');
    await js("window.s = (nom) => ressourcesJeu.jeu.scene.keys[nom]; window.sauve = () => lireSauvegarde()");
  };
  const clic = async ({ x, y }) => {
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };
  const libelle = async (scene, texte) => {
    const cible = await voir(`(() => {
      const obj = s(${JSON.stringify(scene)})?.children.list.find(o => o.text === ${JSON.stringify(texte)} && o.visible);
      if (!obj) return null;
      const r = document.querySelector('#jeu canvas').getBoundingClientRect();
      return { x: r.left + obj.x, y: r.top + obj.y };
    })()`, texte);
    await clic(cible);
  };
  const mondeAgir = (action) => js(`s('monde').agir(${JSON.stringify(action)})`);
  const contenu = (code) => js(`document.querySelector('#jeu iframe').contentWindow.eval(${JSON.stringify(code)})`);
  const boutonIframe = (id) => contenu(`document.getElementById(${JSON.stringify(id)}).click(); true`);
  const attendreIframe = (nom) => voir(`document.querySelector('#jeu iframe[src*="/${nom}/"]') && document.querySelector('#transition-jeu').hidden`, nom, 16000);
  const auVillage = () => actif('monde');

  for (const domaine of ['Page', 'Runtime', 'Network']) await cdp(domaine + '.enable');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  panne.add('assets/zebra/zebra-boutique.webp');
  signaler('Démarrage à froid et chargement du village sur ordinateur');
  await charger();
  mesures.push(['titre froid (ms)', await js('Math.round(performance.now())')]);
  const debutVillage = performance.now();
  await libelle('titre', 'Jouer');
  await actif('objectif');
  mesures.push(['Jouer → objectif (ms)', Math.round(performance.now() - debutVillage)]);
  await libelle('objectif', 'Au galop !');
  await auVillage();
  assert.equal(await js('sauve().etapeTour'), 0);

  signaler('Pause, objectif et mémorisation des réglages audio');
  await js("s('monde').scene.launch('pause', { origine: 'monde' }); void s('monde').scene.pause()");
  await libelle('pause', 'Objectif');
  await libelle('objectif', 'Retour');
  await libelle('pause', 'Audio');
  await js(`(() => {
    const muet = document.querySelector('.reglages-audio input[type=checkbox]');
    muet.click();
    if (JSON.parse(localStorage.getItem('carlaland-audio')).muet !== true || audioJeu.volume('musique') !== 0) {
      throw new Error('Mode muet non appliqué ou non sauvegardé');
    }
    muet.click();
    document.querySelector('.reglages-audio button').click();
  })()`);
  await libelle('pause', 'Reprendre');
  await auVillage();

  signaler('Déplacement clavier, sauvegarde et refus du gardien');
  const x = await js("s('monde').poney.x");
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' });
  await patienter(350);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' });
  await voir(`sauve().x > ${x}`, 'déplacement sauvegardé');
  await mondeAgir('chateau');
  await libelle('perpigrand-dialogue', 'Retour au village');
  await auVillage();

  signaler('Zebra, chargement en panne, relance et retrait de l’antivol');
  await mondeAgir('zebra');
  await libelle('zebra-dialogue', 'Entrer');
  await voir("!document.querySelector('.transition-erreur').hidden", 'panne de Zebra');
  panne.clear();
  await js("document.querySelector('.transition-erreur button').click()");
  await actif('zebra-dialogue');
  await libelle('zebra-dialogue', 'Entrer');
  await actif('zebra');
  await js(`(() => {
    const z = s('zebra');
    z.position = { x: ZEBRA.presentoir.x, y: ZEBRA.presentoir.y };
    z.agir(ZEBRA.prise.action);
    const c = ZEBRA.cabine.interieur;
    z.position = { x: (c.gauche + c.droite) / 2, y: (c.haut + c.bas) / 2 };
    z.agir(ZEBRA.retrait.action); z.sortir();
  })()`);
  await auVillage();
  assert.equal(await js('sauve().gantsRecuperes'), true);

  signaler('Cessna, pause, sortie, victoire et plume dorée');
  await mondeAgir('aerodrome');
  await libelle('paris-dialogue', 'Faire un tour en Cessna');
  await attendreIframe('cessna');
  await boutonIframe('btn-jouer');
  await boutonIframe('btn-pause');
  await boutonIframe('btn-retour-pause');
  await auVillage();
  assert.equal(await js('sauve().porteServiceTrouvee'), false);
  await mondeAgir('aerodrome');
  await libelle('paris-dialogue', 'Faire un tour en Cessna');
  await attendreIframe('cessna');
  await boutonIframe('btn-jouer');
  await contenu("collecter({ type: 'plume' }); temps = REGLAGES.dureeVol");
  await voir("sauve().porteServiceTrouvee && sauve().plumeDoreeRecuperee", 'récompenses du Cessna');
  await boutonIframe('btn-retour');
  await auVillage();

  signaler('Paris, vol, guichet et sortie avec le ticket');
  await mondeAgir('aerodrome');
  await libelle('paris-dialogue', 'Aller à Paris');
  await libelle('paris-dialogue', "C'est parti !");
  await actif('paris');
  await js(`(() => { const p = s('paris'); p.bb = mobileParis(p.caseGuichet); p.agir('prendre');
    if (!p.ticketPris) throw new Error('Ticket non pris');
    p.bb = mobileParis(p.caseSortie); p.update(0, 0); })()`);
  await auVillage();
  assert.equal(await js('sauve().ticketParisRecupere'), true);

  signaler('Boulangerie, commande, mauvais ingrédient, assemblage et service');
  await mondeAgir('boulangerie');
  await actif('boulangerie');
  await js("s('boulangerie').agir('parler')");
  await libelle('sandwich', 'Saluer Madame Lemoineau');
  await libelle('sandwich', 'Préparer le sandwich');
  await voir("s('boulangerie').enCuisine && document.querySelector('#transition-jeu').hidden", 'entrée en cuisine');
  await js(`(() => {
    const b = s('boulangerie');
    const poste = (nom) => { const p = CUISINE.postes.find(o => o.libelle === nom);
      [b.position.x, b.position.y] = p.approche; b.agir(p.action, p); };
    poste('Servir');
    if (sauve().sandwichPret) throw new Error('Service incomplet accepté');
    ['Baguette', 'Jambon', 'Fromage', 'Salade', 'Assembler'].forEach(poste);
    if (b.assemble) throw new Error('Salade acceptée');
    ['Salade', 'Assembler', 'Servir'].forEach(poste);
  })()`);
  await libelle('sandwich', 'Retour');
  await actif('boulangerie');
  assert.equal(await js('sauve().sandwichPret'), true);
  await js("s('boulangerie').position = { x: 543, y: 1370 }; s('boulangerie').agir('boutique', CUISINE.postes.at(-1))");
  await voir("!s('boulangerie').enCuisine && document.querySelector('#transition-jeu').hidden", 'retour au comptoir');
  await js("s('boulangerie').agir('sortir')");
  await auVillage();

  signaler('Désiré Doué, pénaltys, coupe d’or et statue');
  await js(`s('monde').rencontres.ouvrir(PERSONNAGES_RENCONTRES.find(p => p.invitation === 'penalty'),
    { x: s('monde').poney.x + 120, y: s('monde').poney.y }); s('monde').hud.agir()`);
  await libelle('penalty', 'Jouer');
  await attendreIframe('penalty');
  await contenu(`window.parent.postMessage({ type: 'penalty-resultat', recompense: 'coupe-or', butsBB: 1, butsDD: 2 }, location.origin)`);
  await patienter(150);
  assert.equal(await js('sauve().coupeOrRecuperee'), false);
  // Le gardien et le tireur choisissent l’axe central. BB vise le côté gauche.
  await contenu('Math.random = () => 0.5');
  for (const tir of [1, 3, 5]) {
    await attendre(() => contenu(`document.getElementById('tentative').textContent.startsWith('Tir ${tir} sur')`), `tir ${tir}`);
    await contenu(`(() => {
      const terrain = document.getElementById('terrain');
      const r = terrain.querySelector('canvas').getBoundingClientRect();
      const echelle = Math.min(r.width / 400, r.height / 520);
      const centreY = Math.min(400 * 1672 / 941 / 2, 68 + r.height / (2 * echelle));
      const gauche = r.left + r.width / 2;
      const bas = r.top + r.height / 2 + (538 - centreY) * echelle;
      terrain.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 7, pointerType: 'mouse', button: 0, clientX: gauche, clientY: bas
      }));
      dispatchEvent(new PointerEvent('pointerup', {
        pointerId: 7, pointerType: 'mouse', button: 0,
        clientX: gauche - 48 * echelle, clientY: bas - 85 * echelle
      }));
    })()`);
  }
  await attendre(() => contenu("!document.getElementById('fin').hidden"), 'fin des pénaltys');
  assert.equal(await contenu("document.getElementById('score-final').textContent"), '3 – 0');
  await voir('sauve().coupeOrRecuperee', 'coupe enregistrée');
  await contenu("document.querySelector('.retour-village').click()");
  await auVillage();
  await mondeAgir('ferGrave');
  await mondeAgir('statue');
  await libelle('statue', 'Fermer');
  await auVillage();
  assert.equal(await js('sauve().galopEtoileActif'), true);

  signaler('Tour, énigme invalide puis valide, Brim, videur, cœur et générique');
  await mondeAgir('chateau');
  await libelle('perpigrand-dialogue', 'Offrir les gants');
  await libelle('perpigrand-dialogue', 'Entrer dans la pièce suivante');
  await actif('chateau');
  const tour = (zone) => js(`(() => {
    const ch = s('chateau'), z = TOUR[${JSON.stringify(zone)}];
    ch.poney.setPosition(z.x, z.y); ch.agir(z.action);
  })()`);
  await tour('fouras');
  await js("s('chateau').ouvrirDialogue('enigme')");
  await voir("document.querySelector('#reponse-fouras')?.form");
  await js("document.querySelector('#reponse-fouras').value = 'raté'; document.querySelector('.enigme form').requestSubmit()");
  assert.equal(await js("document.querySelector('#reponse-fouras').getAttribute('aria-invalid')"), 'true');
  await js("document.querySelector('#reponse-fouras').value = ' HUGO ! '; document.querySelector('.enigme form').requestSubmit()");
  await libelle('perpigrand-dialogue', 'Continuer');
  await actif('chateau');
  await tour('passageSuivant');
  await voir("s('chateau').rang === 1 && document.querySelector('#transition-jeu').hidden", 'couloir');
  await tour('passageSuivant');
  await voir("s('chateau').rang === 2 && document.querySelector('#transition-jeu').hidden", 'deuxième couloir');
  await tour('passageSuivant');
  await voir("s('chateau').rang === 3 && document.querySelector('#transition-jeu').hidden", 'troisième couloir');
  await tour('passageSuivant');
  await voir("s('chateau').rang === 4 && document.querySelector('#transition-jeu').hidden", 'Brim');
  await tour('brim');
  await js("s('chateau').hud.agir()");
  await tour('porteVideur');
  await voir("s('chateau').rang === 5 && document.querySelector('#transition-jeu').hidden", 'videur');
  await tour('videur');
  await libelle('perpigrand-dialogue', 'Aboyer');
  await libelle('perpigrand-dialogue', 'Continuer');
  await actif('chateau');
  await tour('coeur');
  await voir("sauve().etapeTour === 4 && !!document.querySelector('.generique video')", 'cœur enregistré et vidéo présente');
  if (await js("document.querySelector('.generique button').textContent === 'Lancer le générique'")) {
    await js("document.querySelector('.generique button').click()");
  }
  await voir("document.querySelector('.generique video')?.currentTime > 0", 'décodage et début de lecture de la vidéo');
  await js("document.querySelector('.generique video').currentTime = document.querySelector('.generique video').duration - 0.15");
  await voir("document.querySelector('.generique button')?.textContent === 'Retour au village'", 'fin de vidéo');
  await js("document.querySelector('.generique button').click()");
  await auVillage();
  assert.equal(await js("s('monde').barriereKiff === null"), true);

  signaler('Grand-Champs, coffre, inventaire, chichis, horizon puis jetski');
  await js("s('monde').preparerOuest().then(() => { s('monde').poserOuest(); })");
  const placerPlage = (objet) => js(`s('monde').poney.setPosition(${objet}.x * ECHELLE, ${objet}.y * ECHELLE - PIEDS.bas); true`);
  await placerPlage('COFFRE_GRAND_CHAMPS');
  await mondeAgir('coffre-plage');
  await libelle('tresor-plage', 'Continuer');
  await auVillage();
  await placerPlage('STAND_CHICHIS');
  await mondeAgir('stand-chichis');
  await libelle('chichis', 'Acheter des chichis');
  await auVillage();
  assert.equal(await js('sauve().chichisAchetes && !sauve().kichta'), true);
  await placerPlage('JETSKI_PLAGE');
  await mondeAgir('ponton');
  await libelle('ponton', 'Observer l’horizon');
  await voir("document.querySelector('.horizon[open]') && document.querySelector('#transition-jeu').hidden", 'horizon');
  await js("document.querySelector('.horizon button').click()");
  await auVillage();
  assert.equal(await js('sauve().horizonSuivant'), 'moon');
  await mondeAgir('ponton');
  await libelle('ponton', 'Faire du jet-ski');
  await attendreIframe('jetski');
  await boutonIframe('btn-jouer');
  await boutonIframe('btn-pause');
  await boutonIframe('btn-reprendre');
  await contenu('terminer(true)');
  await boutonIframe('btn-retour');
  await auVillage();

  signaler('Reprise de la partie, ancienne sauvegarde et émulation tactile portrait/paysage');
  const sauvegarde = await js('sauve()');
  const debutReprise = performance.now();
  await charger();
  await libelle('titre', 'Continuer');
  await auVillage();
  mesures.push(['rechargement et reprise ouest (ms)', Math.round(performance.now() - debutReprise)]);
  assert.equal(await js("sauve().etapeTour === 4 && s('monde').plagePosee && sauve().chichisAchetes"), true);
  await js(`ecrireSauvegarde({ x: -150000, y: 1800, echarpeRecuperee: true, coupeOrRecuperee: true })`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await charger();
  const point = await js("(() => { const o = s('titre').children.list.find(o => o.text === 'Continuer'); return {x:o.x,y:o.y}; })()");
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await auVillage();
  assert.equal(await js('sauve().gantsRecuperes && sauve().coupeOrRecuperee && sauve().x === DEPART.x'), true);
  const base = await js("s('monde').joystick.base.getCenter()");
  const xDebut = await js("s('monde').poney.x");
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: base.x + 42, y: base.y }] });
  await patienter(300);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await voir(`sauve().x > ${xDebut}`, 'joystick tactile');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
  await voir("getComputedStyle(document.querySelector('#tourner')).display === 'flex'", 'message paysage');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await voir("getComputedStyle(document.querySelector('#tourner')).display === 'none'", 'retour portrait');
  await js(`ecrireSauvegarde(${JSON.stringify(sauvegarde)})`);

  signaler('Repli audio AAC vers MP3 et contrôle des requêtes');
  panne.add('assets/Sound/music/paris.m4a');
  await cdp('Network.clearBrowserCache');
  assert(await js("decoderSon(new AudioContext(), 'assets/Sound/music/paris.m4a').then(tampon => tampon.duration > 0)"));
  panne.clear();
  assert.deepEqual(erreurs, [], 'Exceptions JavaScript non gérées');
  assert.deepEqual([...externes], [], 'Requêtes externes');
  assert.deepEqual(requetes.filter(({ status, simulee }) => status >= 400 && !simulee), [], 'Ressources locales absentes');
  for (const dossier of ['js', 'mini-jeux']) {
    const fichiers = await readdir(join(site, dossier), { recursive: true });
    for (const nom of fichiers.filter((fichier) => fichier.endsWith('.js'))) {
      new vm.Script(await readFile(join(site, dossier, nom), 'utf8'), { filename: nom });
    }
  }
  console.log('Réussite ·', mesures.map(([nom, ms]) => `${nom} ${ms}`).join(' · '));
  console.log(`Chromium ${basename(navigateur)} · ${requetes.length} réponses · aucune requête externe`);
} catch (erreur) {
  console.error('Échec pendant', derniereEtape, erreur);
  console.error({ erreurs, externes: [...externes], requetes: requetes.slice(-12), journalNavigateur });
  process.exitCode = 1;
} finally {
  socket?.close();
  serveur.closeAllConnections();
  serveur.close();
  if (enfant.exitCode === null) enfant.kill();
  // Le profil a été créé sous .audit par mkdtemp pour ce seul essai.
  if (dirname(profil) === travail && basename(profil).startsWith('chrome-')) {
    await rm(profil, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }).catch(() => {});
  }
}
