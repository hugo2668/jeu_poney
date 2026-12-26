'use strict';

(() => {
  const $ = id => document.getElementById(id);
  if (window.parent !== window) {
    for (const bouton of document.querySelectorAll('.retour-village')) {
      bouton.hidden = false;
      bouton.addEventListener('click', () => {
        window.frameElement?.jouerClic?.();
        window.parent.postMessage({ type: 'penalty-retour-village' }, window.location.origin);
      });
    }
  }
  if (!window.Phaser) {
    $('annonce').textContent = 'Phaser n’a pas chargé. Vérifie ta connexion et recharge la page.';
    window.parent.postMessage({ type: 'mini-jeu-pret', erreur: true }, location.origin);
    return;
  }

  // Coordonnées des illustrations, ramenées à 400 px de large.
  const LARGEUR = 400;
  const HAUTEUR = 400 * 1672 / 941;
  const MILIEU = LARGEUR / 2;
  const TIRS = 6;
  const TERRAIN_TIR = { fond: 'vue-tir', ligne: 393, poteauGauche: 46, poteauDroit: 354, depart: 552 };
  const TERRAIN_GARDE = { fond: 'vue-garde', ligne: 582, poteauGauche: 27, poteauDroit: 373, depart: 363 };
  const BB_TIR = { x: 264, pieds: 568, hauteur: 117 };
  const BB_GARDE = { hauteur: 109, portee: 32 };

  // Durées en millisecondes, réglables pour l’essai sur iPhone.
  const TEMPS = {
    attenteDD: 700, tirBB: 640, tirDD: 870, reactionDD: 160, saut: 230, resultat: 950, recentrage: 200
  };
  const { Clamp, Linear, Between } = Phaser.Math;
  const tailleZone = but => (but.poteauDroit - but.poteauGauche) / 3;
  const placeGardien = (but, zone) => MILIEU + zone * tailleZone(but);

  class Penalty extends Phaser.Scene {
    preload() {
      this.load.image('vue-tir', 'assets/terrain-tir.jpg');
      this.load.image('vue-garde', 'assets/terrain-garde.jpg');
      this.load.image('blizzard', '../../assets/blizzard.webp');
      this.load.image('desire', '../../assets/desire-doue.webp');
      this.load.on('loaderror', () => { this.chargementEchoue = true; });
    }

    create() {
      if (this.chargementEchoue) {
        $('annonce').textContent = 'Le terrain ou un sprite n’a pas chargé. Recharge la page.';
        window.parent.postMessage({ type: 'mini-jeu-pret', erreur: true }, location.origin);
        return;
      }
      this.vue = this.add.container(0, 0);
      this.fond = this.add.image(0, 0, 'vue-tir').setOrigin(0).setDisplaySize(LARGEUR, HAUTEUR);
      this.bb = this.add.image(0, 0, 'blizzard').setOrigin(0.5, 1);
      this.dd = this.add.image(0, 0, 'desire').setOrigin(0.5, 1);
      this.ombre = this.add.ellipse(0, 0, 2, 2, 0x24202f, 0.45);
      this.ballon = this.creerBallon();
      this.visee = this.add.graphics();
      this.vue.add([this.fond, this.dd, this.bb, this.ombre, this.ballon, this.visee]);

      this.rejouer();
      this.brancherCommandes();
      this.scale.on(Phaser.Scale.Events.RESIZE, this.cadrer, this);
      this.observation = new ResizeObserver(() => {
        const { width: largeur, height: hauteur } = $('terrain').getBoundingClientRect();
        const delta = Math.max(Math.abs(this.scale.width - largeur), Math.abs(this.scale.height - hauteur));
        if (largeur && hauteur && delta >= 1) {
          this.scale.resize(largeur, hauteur);
        }
      });
      this.observation.observe($('terrain'));
      if (window.parent !== window) this.game.events.once(Phaser.Core.Events.POST_RENDER, () =>
        window.parent.postMessage({ type: 'mini-jeu-pret' }, location.origin));
    }

    creerBallon() {
      const dessin = this.add.graphics();
      dessin.fillStyle(0xffedc9).fillCircle(0, 0, 14);
      dessin.lineStyle(1.8, 0x352334).strokeCircle(0, 0, 14);
      const pentagone = [0, 1, 2, 3, 4].map(i => {
        const angle = i * 2 * Math.PI / 5 - Math.PI / 2;
        return new Phaser.Math.Vector2(6 * Math.cos(angle), 6 * Math.sin(angle));
      });
      dessin.fillStyle(0x53314e).fillPoints(pentagone, true);
      for (const p of pentagone) {
        const x = p.x * 1.85;
        const y = p.y * 1.85;
        dessin.lineStyle(1.1, 0x956d76).lineBetween(p.x, p.y, x, y);
        dessin.fillStyle(0x53314e).fillCircle(x, y, 2.7);
      }
      dessin.fillStyle(0xffffff, 0.7).fillCircle(-6, -7, 2);
      return dessin;
    }

    cadrer() {
      const { width, height } = this.scale;
      const echelle = Math.min(width / LARGEUR, height / 520);
      // En vue de tir, garder le haut de la tribune dans les cadrages courts.
      const centreY = this.bbTire ? Math.min(HAUTEUR / 2, 68 + height / (2 * echelle)) : HAUTEUR / 2;
      const x = (width - LARGEUR * echelle) / 2;
      const y = height / 2 - centreY * echelle;
      // Phaser peut signaler un resize pour un simple arrondi de pixel.
      const delta = Math.max(Math.abs(x - this.vue.x), Math.abs(y - this.vue.y), LARGEUR * Math.abs(echelle - this.vue.scaleX));
      if (delta < 1) return;
      this.annulerGeste();
      this.vue.setScale(echelle).setPosition(x, y);
    }

    changePhase(phase) {
      if (phase === 'vol' && this.phase !== 'vol') window.frameElement?.jouerTir?.();
      this.phase = phase;
      this.ecoule = 0;
      this.majCommandes();
    }

    rejouer() {
      window.frameElement?.jouerSifflet?.();
      this.tentatives = 0;
      this.butsBB = 0;
      this.butsDD = 0;
      $('fin').hidden = true;
      $('recompense').hidden = true;
      this.majScore();
      this.nouveauTour();
    }

    nouveauTour() {
      this.annulerGeste();
      this.bbTire = this.tentatives % 2 === 0;
      this.but = this.bbTire ? TERRAIN_TIR : TERRAIN_GARDE;
      this.cibleX = MILIEU;
      this.zoneDD = 0;
      this.saut = null;
      this.fond.setTexture(this.but.fond).setDisplaySize(LARGEUR, HAUTEUR);
      const hauteurBB = this.bbTire ? BB_TIR.hauteur : BB_GARDE.hauteur;
      this.bb.setPosition(this.bbTire ? BB_TIR.x : MILIEU, this.bbTire ? BB_TIR.pieds : this.but.ligne)
        .setScale(hauteurBB / this.bb.height).setAngle(0).setFlipX(false);
      this.dd.setPosition(this.bbTire ? MILIEU : 215, this.bbTire ? this.but.ligne : 353)
        .setScale(this.bbTire ? 0.16 : 0.12).setAngle(0);
      // Depuis le but, Blizzard est au premier plan devant le ballon et son ombre.
      this.vue.bringToTop(this.bbTire ? this.ballon : this.bb);
      this.vue.bringToTop(this.visee);
      this.placerBallon(MILIEU, this.but.depart, this.bbTire ? 1 : 0.66, 0, 0);
      this.cadrer();

      $('annonce').hidden = true;
      $('tentative').textContent = `Tir ${this.tentatives + 1} sur ${TIRS}`;
      $('role').textContent = this.bbTire ? 'BB tire' : 'BB garde';
      $('aide-tir').hidden = !this.bbTire;
      $('aide-garde').hidden = this.bbTire;
      $('aide-tir').textContent = 'Glisse du ballon vers le but, puis relâche.';
      this.changePhase(this.bbTire ? 'visee' : 'attente');
    }

    brancherCommandes() {
      const terrain = $('terrain');
      terrain.addEventListener('pointerdown', evenement => {
        if (this.phase !== 'visee' || this.geste || evenement.button !== 0) return;
        const depart = this.coordonnees(evenement);
        if (Phaser.Math.Distance.Between(depart.x, depart.y, this.ballon.x, this.ballon.y) > 42) return;
        this.geste = { id: evenement.pointerId, ...depart };
        if (evenement.pointerType !== 'mouse') terrain.setPointerCapture(evenement.pointerId);
        $('aide-tir').textContent = 'Glisse du ballon vers le but, puis relâche.';
      });

      window.addEventListener('pointermove', evenement => {
        if (evenement.pointerId !== this.geste?.id) return;
        if (evenement.pointerType === 'mouse' && !(evenement.buttons & 1)) this.annulerGeste();
        else this.afficherVisee(this.calculerVisee(evenement));
      });
      window.addEventListener('pointerup', evenement => {
        if (evenement.pointerId !== this.geste?.id) return;
        const cible = this.calculerVisee(evenement);
        this.annulerGeste();
        if (cible === null) {
          $('aide-tir').textContent = 'Glisse un peu plus loin vers le but.';
          return;
        }
        this.cibleX = cible;
        this.zoneDD = Between(-1, 1);
        this.changePhase('vol');
      });
      window.addEventListener('pointercancel', evenement => {
        if (evenement.pointerId === this.geste?.id) this.annulerGeste();
      });
      terrain.addEventListener('lostpointercapture', evenement => {
        if (evenement.target === terrain && evenement.pointerId === this.geste?.id) this.annulerGeste();
      });
      window.addEventListener('pointerout', evenement => {
        if (evenement.pointerId === this.geste?.id && evenement.pointerType === 'mouse' && !evenement.relatedTarget) {
          this.annulerGeste();
        }
      });
      window.addEventListener('blur', () => this.annulerGeste());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.annulerGeste();
      });

      for (const [id, cote] of [['gauche', -1], ['droite', 1]]) {
        $(id).addEventListener('pointerdown', evenement => {
          if (evenement.button === 0) this.sauter(cote);
        });
        $(id).addEventListener('click', evenement => {
          if (evenement.detail === 0) this.sauter(cote);
        });
      }
      $('rejouer').addEventListener('click', () => {
        window.frameElement?.jouerClic?.();
        if (this.phase === 'fin') this.rejouer();
      });
    }

    coordonnees(evenement) {
      const cadre = $('terrain').getBoundingClientRect();
      return {
        x: (evenement.clientX - cadre.left - this.vue.x) / this.vue.scaleX,
        y: (evenement.clientY - cadre.top - this.vue.y) / this.vue.scaleY
      };
    }

    calculerVisee(evenement) {
      const point = this.coordonnees(evenement);
      const dx = point.x - this.geste.x;
      const dy = this.geste.y - point.y;
      if (dy < 27) return null;
      const distance = this.ballon.y - (this.but.ligne - 24);
      return Clamp(MILIEU + dx / dy * distance, -25, LARGEUR + 25);
    }

    afficherVisee(cible) {
      this.visee.clear();
      if (cible === null) return;
      const x = Clamp(cible, 10, LARGEUR - 10);
      const y = this.but.ligne - 24;
      const teinte = this.dansLeBut(cible) ? 0xffedbc : 0xffa3ae;
      this.visee.lineStyle(5, 0x3a233d, 0.8).lineBetween(this.ballon.x, this.ballon.y, x, y);
      this.visee.lineStyle(2, teinte).lineBetween(this.ballon.x, this.ballon.y, x, y);
      this.visee.fillStyle(0x3a233d).fillCircle(x, y, 10);
      this.visee.lineStyle(2, teinte).strokeCircle(x, y, 8);
      this.visee.fillStyle(teinte).fillCircle(x, y, 2);
    }

    annulerGeste() {
      if (this.geste) {
        const id = this.geste.id;
        this.geste = null;
        if ($('terrain').hasPointerCapture(id)) $('terrain').releasePointerCapture(id);
      }
      this.visee.clear();
    }

    sauter(cote) {
      if (this.bbTire || this.phase !== 'vol' || this.saut) return;
      this.saut = { cote, debut: this.ecoule };
      this.majCommandes();
    }

    majCommandes() {
      const disponible = !this.bbTire && this.phase === 'vol' && !this.saut;
      $('gauche').disabled = $('droite').disabled = !disponible;
    }

    placerBallon(x, y, echelle, hauteur, angle) {
      this.ombre.setPosition(x, y).setScale(11 * echelle, 4 * echelle);
      this.ballon.setPosition(x, y - 14 * echelle - hauteur).setScale(echelle).setAngle(angle);
    }

    animerGardien(sprite, cote, temps, ligne) {
      const avancee = Clamp(temps / TEMPS.saut, 0, 1);
      const hauteur = Math.sin(Math.PI * avancee) * 23;
      sprite.setPosition(Linear(MILIEU, placeGardien(this.but, cote), avancee), ligne - hauteur);
      sprite.setAngle(cote * hauteur * 0.65);
    }

    animerTir(progression) {
      const arc = Math.sin(Math.PI * progression);
      const echelle = this.bbTire ? Linear(1, 0.72, progression) : Linear(0.66, 1.2, progression);
      const hauteur = 23 * arc + 14 * progression;
      this.placerBallon(Linear(MILIEU, this.cibleX, progression),
        Linear(this.but.depart, this.but.ligne, progression), echelle, hauteur, progression * 450);

      if (this.bbTire) {
        const pas = Math.sin(Math.PI * Math.min(this.ecoule / 250, 1));
        this.bb.setX(BB_TIR.x - 25 * pas);
        this.animerGardien(this.dd, this.zoneDD, this.ecoule - TEMPS.reactionDD, this.but.ligne);
      } else {
        const pas = Math.sin(Math.PI * Math.min(this.ecoule / 280, 1));
        this.dd.setX(215 - 13 * pas);
        if (this.saut) this.animerGardien(this.bb, this.saut.cote, this.ecoule - this.saut.debut, this.but.ligne);
      }
    }

    dansLeBut(x) {
      return x >= this.but.poteauGauche && x <= this.but.poteauDroit;
    }

    jugerTir() {
      const gardien = this.bbTire ? this.dd : this.bb;
      const portee = this.bbTire ? tailleZone(this.but) / 2 : BB_GARDE.portee;
      const arrete = Math.abs(gardien.x - this.cibleX) <= portee;
      let message = 'Hors cadre !';
      if (this.dansLeBut(this.cibleX)) {
        message = arrete ? 'Arrêt !' : 'But !';
        if (!arrete) {
          if (this.bbTire) this.butsBB++;
          else this.butsDD++;
        }
      }
      this.tentatives++;
      this.majScore();
      this.positionFinBB = { x: this.bb.x, y: this.bb.y, angle: this.bb.angle };
      this.changePhase('resultat');
      $('annonce').textContent = message;
      $('annonce').hidden = false;
    }

    majScore() {
      $('score').textContent = `${this.butsBB} – ${this.butsDD}`;
    }

    terminer() {
      if (this.phase !== 'fin') window.frameElement?.jouerSifflet?.();
      this.changePhase('fin');
      $('annonce').hidden = true;
      const victoireBB = this.butsBB > this.butsDD;
      $('recompense').hidden = !victoireBB;
      $('resultat-final').textContent = this.butsBB === this.butsDD ? 'Égalité !' : `Victoire de ${victoireBB ? 'Blizzard' : 'Désiré'} !`;
      $('score-final').textContent = $('score').textContent;
      $('role').textContent = 'Séance terminée';
      $('fin').hidden = false;
      $('rejouer').focus({ preventScroll: true });

      // L’intégration pourra écouter « message » et vérifier l’origine et la fenêtre de l’iframe.
      if (window.parent !== window) {
        window.parent.postMessage({
          type: 'penalty-resultat',
          butsBB: this.butsBB,
          butsDD: this.butsDD,
          recompense: victoireBB ? 'coupe-or' : null
        }, window.location.origin);
      }
    }

    update(_temps, delta) {
      if (document.hidden || !this.but || this.phase === 'visee' || this.phase === 'fin') return;
      this.ecoule += delta;
      if (this.phase === 'attente' && this.ecoule >= TEMPS.attenteDD) {
        this.cibleX = placeGardien(this.but, Between(-1, 1));
        this.changePhase('vol');
      } else if (this.phase === 'vol') {
        const duree = this.bbTire ? TEMPS.tirBB : TEMPS.tirDD;
        this.animerTir(Math.min(this.ecoule / duree, 1));
        if (this.ecoule >= duree) this.jugerTir();
      } else if (this.phase === 'resultat') {
        if (!this.bbTire && this.ecoule >= TEMPS.resultat - TEMPS.recentrage) {
          const retour = Math.min(1, (this.ecoule - TEMPS.resultat + TEMPS.recentrage) / TEMPS.recentrage);
          const { x, y, angle } = this.positionFinBB;
          this.bb.setPosition(Linear(x, MILIEU, retour), Linear(y, this.but.ligne, retour)).setAngle(Linear(angle, 0, retour));
        }
        if (this.ecoule >= TEMPS.resultat) {
          if (this.tentatives === TIRS) this.terminer();
          else this.nouveauTour();
        }
      }
    }
  }

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'terrain',
    width: $('terrain').clientWidth,
    height: $('terrain').clientHeight,
    backgroundColor: '#413347',
    scale: { mode: Phaser.Scale.RESIZE, expandParent: false },
    input: { mouse: false, touch: false, keyboard: false, gamepad: false },
    scene: Penalty
  });
})();
