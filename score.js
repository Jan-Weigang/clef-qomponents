// QLEF.auswahl(p) legt eine Auswahlbox über die ganze Seite, damit kein Rahmen um die Aufgabe sie abschneidet (popover des Browsers).
// .zeige(feld) öffnet sie unter dem Feld, am Ende der Seite darüber. .weg() schließt, .lege() rückt sie nach. Schließen beim Tippen daneben regelt die Aufgabe
QLEF.auswahl = function (p) {
  var feld = null,
    D = document.documentElement;
  p.popover = 'manual';
  p.classList.add('auswahl');
  function lege() {
    if (!feld || !feld.isConnected) return;
    var f = feld.getBoundingClientRect(),
      W = D.clientWidth,
      b = feld.getRootNode().host.offsetWidth;
    p.classList.toggle('eng', W < 480);
    p.style.maxWidth = Math.min(W - 16, Math.max(b, 460)) + 'px';
    p.style.left = p.style.top = '0';
    var h = p.offsetHeight,
      oben = f.top + scrollY - h - 6,
      unten = f.bottom + scrollY + 6;
    p.style.top = (unten + h > Math.max(D.scrollHeight, D.clientHeight) && oben >= 0 ? oben : unten) + 'px';
    p.style.left =
      scrollX + Math.max(8, Math.min(W - p.offsetWidth - 8, f.left + f.width / 2 - p.offsetWidth / 2)) + 'px';
  }
  return {
    lege: lege,
    zeige: function (f) {
      if (!feld) {
        p.showPopover();
        document.addEventListener('scroll', lege, true);
        addEventListener('resize', lege);
      }
      feld = f;
      lege();
      p.scrollIntoView({ block: 'nearest' });
    },
    weg: function () {
      if (!feld) return;
      feld = null;
      if (p.matches(':popover-open')) p.hidePopover();
      document.removeEventListener('scroll', lege, true);
      removeEventListener('resize', lege);
    },
  };
};
QLEF.auswahl.stil =
  '.auswahl{position:absolute;inset:auto;margin:0;overflow:visible;color:var(--tinte);box-sizing:border-box;width:max-content;padding:12px 14px 14px;background:var(--papier);border:2px solid var(--akzent);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}@media print{.auswahl{display:none!important}}';
// Grundklasse aller Notenbeispiele aus MusicXML, <qlef-notenblatt> selbst steht in types/sheet.js: zeichnen (OSMD), auslesen, abspielen, hochladen, Lösung vorschlagen.
//   <qlef-notenblatt src="stueck.musicxml" tempo="90"></qlef-notenblatt>          braucht einen Server
//   <qlef-notenblatt><script type="application/xml">…</script></qlef-notenblatt>  läuft auch per Doppelklick
// Antippen: auf einen Notenkopf = nur dieser Ton, daneben oder darüber = alles, was in diesem Moment klingt. Ziehen spielt Moment für Moment.
// Attribute: abspielen (Play-Knopf rechts über den Noten), tempo (Viertel pro Minute, sonst aus der Datei, sonst 90), zoom (sonst 1), hochladen (Knopf für eigene Stücke),
//   klaviatur (Kurzform für eine eigene Klaviatur ohne Einstellungen), tonnamen (Namen unter den Noten),
//   tonvorrat (die Klaviatur markiert die Töne des Beispiels; ohne das Attribut leuchten nur die klingenden), loesung (Lösung zum Aufklappen, loesung="…" mit eigenem Text),
//   info, title, composer (Text in der Zeile über den Noten: links, mittig, rechts neben den Knöpfen), am Element oder am <script> mit dem MusicXML,
//   gesucht="…" (das wird gecheckt, ersetzt den Vorschlag der Engine). Zu sehen ist es nur mit loesung. Beide Texte gelten nicht für hochgeladene Stücke.
// Eigene Klaviatur mit Einstellungen: <qlef-klaviatur …> in die Aufgabe schreiben, sie steht dann darüber. Die übrigen Klaviaturen der Seite zeigen diese Aufgabe nicht.
//
// Drucken: Vor dem Druck zeichnet die Engine alle sichtbaren Noten in Papierbreite neu (--qlef-druckbreite, sonst 680px), danach wieder wie vorher. Knöpfe fehlen auf dem Papier.
//
// Neuer Aufgabentyp: von QLEF.Aufgabe erben und überschreiben, was gebraucht wird. Anleitung in der README.
//   aufbau()       einmal am Anfang: Knöpfe anlegen mit this.knopf(text,tu), „Checken“ und „Hilfestellung“ in der Leiste unten mit this.fussknopf(art,text,tu), Play-Knöpfe mit this.playknopf(name,tu), Zurücksetzen mit this.zurueckknopf(name,tu)
//   gezeichnet()   nach jedem Zeichnen: this.toene ist neu, Markierungen wieder anbringen
//   getippt(ton)   ein Notenkopf wurde angetippt
//   moment(toene)  neben den Köpfen getippt: alle Töne, die dort klingen
//   vorschlag()    Lösung aus this.toene als Text
//
// this.toene: ein Eintrag pro Notenkopf oder Pause, nach Einsatz geordnet:
//   m Tonhöhe (MIDI, klingend), name (H, B♭), oktave, t Einsatz und d Dauer in ganzen Noten, takt (ab 0), system (Notenzeile im Takt, ab 0),
//   stimme, kopf (SVG des Notenkopfs), schild (mit tonnamen: SVG des Namens darunter), el (SVG der ganzen Note), pause, schlag (ohne Tonhöhe), vorschlagsnote, haelt (Fortsetzung eines Haltebogens)
(function () {
  // ---------- Leiste unten in jeder Aufgabe ----------
  // Links Hilfestellung und Lösung, rechts Checken. Rückmeldung und Lösung stehen darunter, damit sich die Knöpfe nie verschieben. Ohne Knöpfe bleibt nur die Rückmeldung, ohne Leiste.
  // QLEF.fussleiste() gibt das Element zurück: .meldung ist die Zeile, .knopf(art,text,tu) legt einen Knopf an. art: hilfe, loesung oder checken
  var ZEICHEN = {
    hilfe:
      'M9 21h6v-1.6H9zM12 2.5a7 7 0 0 0-4 12.7v2.4h8v-2.4a7 7 0 0 0-4-12.7zm2.2 11.4-.2.2v1.6h-4v-1.6l-.2-.2a5 5 0 1 1 4.4 0z',
    loesung:
      'M12 5C6.800 5 3 9.300 1.800 12 3 14.700 6.800 19 12 19s9-4.300 10.200-7C21 9.300 17.200 5 12 5zm0 12c-3.900 0-6.800-2.900-8-5 1.200-2.100 4.100-5 8-5s6.800 2.900 8 5c-1.200 2.100-4.100 5-8 5zm0-8.200a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400z',
    checken: 'M9.300 18.600 3 12.300l1.900-1.900 4.400 4.400L19.100 5 21 6.900z',
    letzter: 'M9 4 3.500 9.500 9 15v-3.800h5a3.400 3.400 0 0 1 0 6.800H8v2h6a5.400 5.400 0 0 0 0-10.800H9z',
  };
  function zeichen(art) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ZEICHEN[art] + '"/></svg>';
  }
  QLEF.fussleiste = function () {
    var f = document.createElement('div');
    f.className = 'fuss';
    f.innerHTML = '<div class="hilfen"></div><p class="meldung" role="status"></p>';
    f.meldung = f.lastChild;
    f.knopf = function (art, text, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fk ' + art;
      b.innerHTML = zeichen(art) + '<span></span>';
      b.lastChild.textContent = text;
      b.addEventListener('click', tu);
      if (art === 'checken') f.meldung.before(b);
      else f.firstChild.appendChild(b);
      return b;
    };
    return f;
  };
  // Reicht bis an den Rand der Aufgabe, deshalb die 12px aus :host
  QLEF.fussleiste.stil =
    '.fuss{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:14px -12px -12px;padding:9px 12px;background:color-mix(in srgb,var(--akzent) 15%,var(--papier));border-radius:0 0 var(--qlef-ecken,8px) var(--qlef-ecken,8px)}' +
    '.fuss:not(:has(.fk:not([hidden]))){margin:0;padding:0;background:none}.fuss .meldung{flex:1 0 100%;margin:0}.fuss:not(:has(.fk:not([hidden]))) .meldung{margin-top:8px}.fuss .meldung:empty{display:none}.fuss:has(.checken:not([hidden])) .meldung{text-align:right}.hilfen{display:flex;gap:6px}' +
    '.fuss .fk{display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;min-height:44px;margin:0;padding:6px 14px 6px 10px;font:inherit;color:inherit;cursor:pointer;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:var(--qlef-knopf-ecken,8px);background:var(--papier)}' +
    '.fuss svg{flex:none;width:22px;height:22px;fill:var(--akzent)}.fuss .fk:hover{background:color-mix(in srgb,var(--akzent) 12%,var(--papier))}' +
    '.fuss .fk:is([aria-pressed=true],[aria-expanded=true]){color:inherit;background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent);box-shadow:inset 0 0 0 1px var(--akzent)}' +
    '.fuss .checken{margin-left:auto;padding-right:18px;font-weight:700;color:var(--papier);background:var(--akzent);border-color:var(--akzent)}.fuss .checken svg{fill:currentColor}.fuss .checken:hover{background:var(--akzent);filter:brightness(1.12)}' +
    '.fuss .fk:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
    '@media(max-width:430px){.fuss{gap:6px}.hilfen{gap:5px}.fuss .fk,.fuss .checken{padding:6px 7px 6px 5px;gap:3px;font-size:16px}.fuss svg{width:18px;height:18px}}' +
    '@media print{.fuss{margin:0;padding:0;background:none}.fuss .fk{display:none}}';

  var STIL =
    QLEF.farben +
    ':host{display:block;color:var(--tinte);background:var(--papier);font:17px/1.45 var(--qlef-schrift,system-ui,sans-serif);padding:12px;border-radius:var(--qlef-ecken,8px)}' +
    ':host([hidden]),[hidden]{display:none!important}.noten{position:relative;overflow-x:auto;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none}.noten svg{display:block}.vf-beam{fill:var(--tinte)}' +
    '.eigene,::slotted(qlef-klaviatur){padding:0;margin-bottom:12px}' +
    '.klingt,.klingt path{fill:var(--klang)!important;stroke:var(--klang)!important}' +
    '.name-ton{font-weight:700;stroke:none!important}.kopf{display:flex;align-items:flex-end;gap:0 12px}.neben{flex:1;min-width:0}.rechts{display:flex;align-items:flex-end;justify-content:flex-end;gap:12px;min-width:0;max-width:65%}' +
    // Mit title sind linke und rechte Spalte gleich breit, damit er in der Mitte steht. In schmalen Beispielen bekommt er eine eigene Zeile darüber.
    '.angabe{margin:0;min-width:0;line-height:1.25;overflow-wrap:break-word;padding-bottom:calc(14px - .3em)}.q-info{font-weight:700}.q-title{max-width:44%;text-align:center;text-wrap:balance;font-size:22px;font-weight:700;font-family:var(--qlef-titelschrift,inherit)}.q-composer{text-align:right}' +
    '.mittig{flex-wrap:wrap;container-type:inline-size}.mittig>:is(.neben,.rechts){flex:1 1 0;max-width:none}@container (max-width:620px){.mittig>.q-title{order:-1;width:100%;max-width:none;padding:0}.mittig>.rechts{flex-grow:2}}' +
    '.play,.zurueck{flex:none;display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;min-width:44px;height:40px;padding:0;border:1px solid color-mix(in srgb,currentColor 35%,transparent)}:is(.play,.zurueck):hover{background:rgba(127,127,127,.14)}:is(.play,.zurueck) svg{width:22px;height:22px;fill:var(--akzent)}' +
    '.zurueck+.play{margin-left:-6px}.zurueck{position:relative;overflow:hidden;width:44px}.zurueck>*{position:relative}.zurueck .uhr{display:none}' +
    '.zurueck.scharf{--rot:var(--falsch-2);gap:1px;border-color:var(--rot);box-shadow:0 0 0 1px var(--rot),0 0 14px 4px color-mix(in srgb,var(--rot) 60%,transparent);background:none;color:var(--falsch-2);font-size:20px;line-height:1}.zurueck.scharf svg{fill:currentColor}' +
    '.zurueck.scharf .uhr{display:block;position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:color-mix(in srgb,var(--rot) 32%,transparent);stroke-width:32;animation:uhr 2s linear both}@keyframes uhr{from{stroke-dasharray:0 0 100 100}to{stroke-dasharray:0 100 0 100}}' +
    '.wisch{position:absolute;z-index:4;pointer-events:none}.wisch>:first-child{margin:0!important;width:100%;height:100%;overflow:hidden;background:var(--papier)}.wisch>i{position:absolute;top:0;bottom:0;left:100%;width:3px;border-radius:2px;background:#8a8a8a;box-shadow:0 0 14px 4px rgba(138,138,138,.55)}.zurueck span:empty{display:none}' +
    '.play:not(.an) .halt,.play.an .los{display:none}' +
    '.zeitstrich{position:absolute;left:0;top:0;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--qlef-zeiger,var(--klang));opacity:.7;pointer-events:none;z-index:2}' +
    '.leiste{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.leiste:empty{display:none}' +
    QLEF.fussleiste.stil +
    '.letzter{flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:44px;height:40px;padding:0;border:1px solid color-mix(in srgb,currentColor 35%,transparent)}.letzter+.zurueck{margin-left:-6px}.letzter:hover{background:rgba(127,127,127,.14)}.letzter svg{width:22px;height:22px;fill:var(--akzent)}' +
    'button,.datei{font:inherit;font-weight:700;padding:8px 14px;border:2px solid var(--akzent);border-radius:var(--qlef-knopf-ecken,8px);background:none;color:inherit;cursor:pointer}' +
    'button:focus-visible,.datei:focus-within,summary:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
    '.datei input{position:absolute;opacity:0;width:1px;height:1px}.fuss>.loesung{flex:1 0 100%;min-width:0}.loesung p{margin:2px 0 0}summary{cursor:pointer;margin-top:10px;font-weight:700}' +
    '@media print{.leiste,.play,.zurueck,.letzter,.zeitstrich,.wisch{display:none!important}.noten{overflow:visible}}';
  // Eigene Schrift zuerst laden, weil OSMD die Breite der Liedtexte misst
  function osmd(schrift) {
    return Promise.all([
      QLEF.skript('lib/opensheetmusicdisplay.min.js'),
      schrift &&
        Promise.all(
          ['', 'bold '].map(function (f) {
            return document.fonts.load(f + '16px ' + schrift);
          }),
        ).catch(function () {}),
    ]);
  }

  // Fehlt </qlef-klaviatur>, steckt der Browser alles Folgende in die Klaviatur hinein. Es gehört dahinter.
  QLEF.auspacken = function (k) {
    while (k.lastChild) k.after(k.lastChild);
  };

  QLEF.Aufgabe = class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      this.toene = [];
      this.hochgeladen = false;
      this.vorzeichen = 0;
      var w = this.attachShadow({ mode: 'open' });
      w.innerHTML =
        '<style>' +
        STIL +
        '</style><slot name="klaviatur"></slot><div class="noten"></div><div class="leiste"></div>' +
        '<div class="loesung" hidden><b></b><p></p></div>';
      w.appendChild((this.fuss = QLEF.fussleiste()));
      // Zeile direkt über den Noten: rechts die Knöpfe, links daneben Platz für Angaben und Legenden
      this.feld = w.querySelector('.noten');
      this.kopf = this.kopfzeile();
      this.neben = this.kopf.firstChild;
      this.feld.before(this.kopf);
      this.leiste = w.querySelector('.leiste');
      this.beruehren();
      if (this.hasAttribute('hochladen')) this.dateiknopf();
      if (this.hasAttribute('abspielen')) this.spielknopf();
      this.aufbau();
      if (this.hasAttribute('loesung')) {
        this.loesungsknopf = this.fuss.knopf('loesung', 'Lösung', () => this.oeffneLoesung(!this.loesungOffen));
        this.loesungsknopf.hidden = true;
        this.oeffneLoesung(false);
      }
      this.fuss.append(w.querySelector('div.loesung'));
      w.append(this.fuss); // auch unter allem, was aufbau() angehängt hat
      // Erst zeichnen, wenn Breite da ist, und neu bei geänderter Breite (iPad gedreht, Hilfe aufgeklappt)
      var breit = 0;
      new ResizeObserver(() => {
        var b = this.feld.clientWidth;
        if (b && Math.abs(b - breit) > 1) {
          breit = b;
          this.zeichne();
        }
      }).observe(this.feld);
      // XML und Klaviaturen im Element sind erst da, wenn die Seite fertig gelesen ist
      var los = () => {
        this.ordneKlaviaturen();
        this.leseAngaben();
        this.hole();
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los);
      else los();
    }
    disconnectedCallback() {
      this.stoppe();
    }
    // ---------- Eigene Klaviaturen ----------
    get geschriebene() {
      return [].slice.call(this.querySelectorAll(':scope>qlef-klaviatur'));
    }
    get eigeneKlaviatur() {
      return this.klaviaturen !== undefined
        ? !!this.klaviaturen
        : this.hasAttribute('klaviatur') || this.geschriebene.length > 0;
    }
    // this.klaviaturen: alle, die dieses Beispiel zeigen. Jede kennt umgekehrt ihre beispiele, das erste davon zeigt sie am Anfang.
    ordneKlaviaturen() {
      this.querySelectorAll('qlef-klaviatur').forEach(QLEF.auspacken);
      var K = this.geschriebene;
      if (!K.length && this.hasAttribute('klaviatur')) {
        if (this.getAttribute('klaviatur'))
          console.warn('klaviatur hat keinen Wert mehr. Einstellungen gehören an ein <qlef-klaviatur> in der Aufgabe.');
        var k = document.createElement('qlef-klaviatur');
        k.className = 'eigene';
        this.shadowRoot.querySelector('slot[name=klaviatur]').after(k);
        K = [k];
      }
      if (!K.length) {
        if (!this.klaviaturen) this.klaviaturen = null;
        return;
      }
      K.forEach(k => {
        k.slot = 'klaviatur';
        k.beispiele = [this];
      });
      this.klaviaturen = K;
    }

    // ---------- zum Überschreiben ----------
    aufbau() {}
    gezeichnet() {}
    getippt(x) {
      this.schlageAn([x]);
    }
    moment(l) {
      this.schlageAn(l);
    }
    vorschlag() {
      var K = QLEF.analyse.tonarten(this.toene, this.vorzeichen),
        k = K[0];
      if (!k) return '';
      var gleich = K.slice(1)
        .filter(x => x.leiter.slice().sort().join() === k.leiter.slice().sort().join())
        .map(x => x.name);
      return (
        k.name +
        ': ' +
        k.leiter.join(' ') +
        (gleich.length ? ', gleiche Töne wie ' + gleich.join(' und ') : '') +
        (k.fremd.length ? ', leiterfremd: ' + k.fremd.join(' ') : '')
      );
    }

    // ---------- Angaben über den Noten: info links, title mittig, composer rechts neben den Knöpfen ----------
    kopfzeile() {
      var z = document.createElement('div');
      z.className = 'kopf';
      z.innerHTML = '<div class="neben"></div><div class="rechts"></div>';
      return z;
    }
    get angabenzeile() {
      return this.kopf;
    } // zum Überschreiben: In welcher Zeile stehen sie?
    // Was am <script> steht, gilt vor dem, was am Element steht
    leseAngaben() {
      var s = this.querySelector('script[type="application/xml"]');
      this.angaben = {};
      ['info', 'title', 'composer'].forEach(n => {
        this.angaben[n] = ((s && s.getAttribute(n)) || this.getAttribute(n) || '').trim();
      });
      this.removeAttribute('title'); // sonst zeigt der Browser ihn überall im Beispiel als Tooltip
      this.zeigeAngaben();
    }
    // Zu einem hochgeladenen Stück passen sie nicht
    zeigeAngaben() {
      var z = this.angabenzeile,
        a = this.angaben,
        p = n => {
          var e = document.createElement('p');
          e.className = 'angabe q-' + n;
          e.textContent = a[n];
          return e;
        };
      z.querySelectorAll('.angabe').forEach(e => e.remove());
      z.classList.toggle('mittig', !!a.title && !this.hochgeladen);
      if (this.hochgeladen) return;
      if (a.info) z.querySelector('.neben').prepend(p('info'));
      if (a.title) z.querySelector('.neben').after(p('title'));
      if (a.composer) z.querySelector('.rechts').prepend(p('composer'));
    }

    // ---------- Stück laden ----------
    hole() {
      var s = this.querySelector('script[type="application/xml"]'),
        src = this.getAttribute('src');
      if (s) return this.lade(s.textContent.trim());
      if (!src) {
        if (!this.hasAttribute('hochladen')) this.melde('Hier fehlt das MusicXML.');
        return;
      }
      if (location.protocol === 'file:')
        return this.melde(
          '„' +
            src +
            '“ lässt sich nur über einen Webserver laden. Ohne Server gehört das MusicXML direkt in die Seite.',
        );
      return fetch(src)
        .then(r => {
          if (!r.ok) throw 0;
          return r.blob();
        })
        .then(
          b => this.lade(b),
          () => this.melde('„' + src + '“ wurde nicht gefunden.'),
        );
    }
    // Text oder Datei (.musicxml, .xml, .mxl). Verspricht true, wenn das Stück lesbar ist.
    lade(xml, hochgeladen) {
      var nr = (this.nr = (this.nr || 0) + 1);
      this.stoppe();
      var schrift = getComputedStyle(this).getPropertyValue('--qlef-schrift').trim();
      return osmd(schrift)
        .then(() => {
          var neu = document.createElement('div'),
            o = new opensheetmusicdisplay.OpenSheetMusicDisplay(neu, {
              autoResize: false,
              backend: 'svg',
              drawTitle: false,
              drawSubtitle: false,
              drawComposer: false,
              drawLyricist: false,
              drawCredits: false,
              drawPartNames: false,
              drawPartAbbreviations: false,
              drawMetronomeMarks: false,
              defaultColorMusic: 'currentColor',
            });
          // Ränder wie im Text statt wie auf Papier
          var R = o.EngravingRules;
          R.PageTopMargin = R.PageBottomMargin = 1;
          R.PageLeftMargin = R.PageRightMargin = 0.5;
          if (schrift) R.DefaultFontFamily = schrift;
          // OSMD misst Liedtext in normaler Schrift. Die Tonnamen sind fett und brauchen mehr Platz, sonst stoßen Akkorde aneinander.
          var M = R.TextMeasurer,
            messen = M.computeTextWidthToHeightRatio;
          M.computeTextWidthToHeightRatio = function (t) {
            return o.namen && o.namen.has(t)
              ? M.computeTextWidthInCssFont(t, 'bold 20px ' + R.DefaultFontFamily) / 20
              : messen.apply(M, arguments);
          };
          var text = '';
          o.OnXMLRead = t => {
            text = t;
            return this.vorLaden(t, o);
          }; // auch bei .mxl der entpackte Text
          return o.load(xml).then(() => {
            if (nr !== this.nr) return false; // inzwischen wurde ein anderes Stück geladen
            this.feld.replaceChildren(neu);
            this.osmd = o;
            this.hochgeladen = !!hochgeladen;
            this.zeigeAngaben();
            this.melde('');
            this.zeichne();
            this.dispatchEvent(
              new CustomEvent('qlef-geladen', {
                bubbles: true,
                composed: true,
                detail: { xml: text, hochgeladen: this.hochgeladen },
              }),
            );
            return true;
          });
        })
        .catch(e => {
          console.error('Noten:', e);
          if (nr === this.nr) this.melde('Diese Datei lässt sich nicht als MusicXML lesen.');
          return false;
        });
    }
    // Zum Überschreiben: MusicXML ändern, bevor OSMD es liest. Was in o.namen steht, misst OSMD als fetten Text
    vorLaden(text, o) {
      return this.hasAttribute('tonnamen') ? this.mitNamen(text, (o.namen = new Set())) : text;
    }
    // Tonnamen als Liedtext in die Datei schreiben, dann schafft OSMD von selbst Platz. Vorhandener Text bleibt darüber stehen.
    // texte sammelt, was unter den Noten steht
    mitNamen(text, texte) {
      var d = new DOMParser().parseFromString(text.trim(), 'application/xml'),
        erste = 0;
      if (d.querySelector('parsererror')) return text;
      var liste = (e, q) => [].slice.call(e.querySelectorAll(q)),
        wert = (n, q) => (n.querySelector(q) || {}).textContent,
        nr =
          Math.max.apply(
            null,
            liste(d, 'lyric')
              .map(l => parseInt(l.getAttribute('number')) || 1)
              .concat(0),
          ) + 1;
      this.namenvers = String(nr);
      liste(d, 'part').forEach(p => {
        var klang = [],
          zeilen = Math.max.apply(
            null,
            liste(p, 'staves')
              .map(s => +s.textContent)
              .concat(1),
          ),
          fertig = () => {
            if (!klang.length) return;
            var l = d.createElementNS(klang[0].n.namespaceURI, 'lyric'),
              e = (t, x) => {
                l.appendChild(d.createElementNS(l.namespaceURI, t)).textContent = x;
              };
            l.setAttribute('number', nr);
            var namen = klang
              .sort((a, b) => a.h - b.h)
              .map(x => x.name)
              .join(' ');
            e('syllabic', 'single');
            e('text', namen);
            texte.add(namen);
            klang[0].n.appendChild(l);
            klang = [];
          };
        liste(p, 'note').forEach(n => {
          if (!n.querySelector('chord')) fertig();
          var s = wert(n, 'pitch>step');
          if (!s || n.querySelector('grace,tie[type=stop]') || !this.benannt(erste + (+wert(n, 'staff') || 1) - 1, n))
            return;
          var v = Math.round(+wert(n, 'pitch>alter') || 0);
          klang.push({
            n: n,
            name: QLEF.analyse.name(s === 'B' ? 'H' : s, v),
            h: 7 * wert(n, 'pitch>octave') + 'CDEFGAB'.indexOf(s),
          });
        });
        fertig();
        erste += zeilen;
      });
      return new XMLSerializer().serializeToString(d);
    }
    benannt() {
      return true;
    } // zum Überschreiben: Bekommt diese Note einen Namen? system ab 0, note aus der Datei
    dateiknopf() {
      var l = document.createElement('label');
      l.className = 'datei';
      l.textContent = 'Eigenes Stück öffnen';
      var f = l.appendChild(document.createElement('input'));
      f.type = 'file'; // ohne accept: Safari auf dem iPad graut .musicxml sonst aus
      f.addEventListener('change', () => {
        if (f.files[0]) this.lade(f.files[0], true);
        f.value = '';
      });
      this.leiste.appendChild(l);
    }

    // ---------- Zeichnen und Auslesen ----------
    zeichne() {
      if (!this.osmd || !this.feld.clientWidth) return;
      this.stoppe();
      this.osmd.zoom = +this.getAttribute('zoom') || 1;
      this.osmd.render();
      this.lies();
      this.gezeichnet();
      this.zeigeLoesung();
      // Die Klaviatur zeigt zuerst die Töne des obersten Beispiels, danach die des zuletzt berührten
      if (this.eigeneKlaviatur) {
        if ((this.klaviaturen || []).some(k => k.beispiele[0] === this)) this.markiere();
      } else if (
        this.getRootNode() === document &&
        (!QLEF.erstes || QLEF.erstes === this || this.compareDocumentPosition(QLEF.erstes) & 4)
      ) {
        QLEF.erstes = this;
        this.markiere();
      }
      this.dispatchEvent(new CustomEvent('qlef-bereit', { bubbles: true, composed: true }));
    }
    lies() {
      var toene = [],
        o = this.osmd;
      o.GraphicSheet.MeasureList.forEach((zeilen, takt) =>
        zeilen.forEach((mass, system) => {
          if (!mass) return;
          mass.staffEntries.forEach(s =>
            s.graphicalVoiceEntries.forEach(v =>
              v.notes.forEach(g => {
                var n = g.sourceNote,
                  p = n.Pitch,
                  pause = n.isRest(),
                  band = n.NoteTie,
                  x = {
                    takt: takt,
                    system: system,
                    stimme: n.ParentVoiceEntry.ParentVoice.VoiceId,
                    t: n.getAbsoluteTimestamp().RealValue,
                    d: n.Length.RealValue,
                    pause: pause,
                    schlag: !pause && !p,
                    vorschlagsnote: !!n.IsGraceNote,
                    haelt: !!band && band.StartNote !== n,
                    el: g.getSVGGElement(),
                  };
                if (n.PrintObject === false || !x.el) return;
                var koepfe = g.getNoteheadSVGs() || [];
                x.kopf = koepfe[g.vfnoteIndex] || koepfe[0] || x.el;
                x.note = n;
                if (p && !pause) {
                  var i = 'CDEFGAH'[[0, 2, 4, 5, 7, 9, 11].indexOf(p.FundamentalNote)];
                  x.m = n.halfTone + 12 + (n.ParentStaff.ParentInstrument.PlaybackTranspose || 0);
                  x.name = QLEF.analyse.name(i, p.AccidentalHalfTones);
                  x.oktave = p.Octave + 3;
                }
                toene.push(x);
              }),
            ),
          );
        }),
      );
      this.toene = toene.sort((a, b) => a.t - b.t || a.system - b.system || (a.m || 0) - (b.m || 0));
      if (this.hasAttribute('tonnamen')) this.beschildere();
      var tonart = ((o.Sheet.SourceMeasures[0] || {}).FirstInstructionsStaffEntries || [])
        .map(e => e && e.Instructions.filter(i => i instanceof opensheetmusicdisplay.KeyInstruction)[0])
        .filter(Boolean)[0];
      this.vorzeichen = tonart ? tonart.Key : 0;
    }
    // Tonnamen unter den Noten: aus dem Liedtext von OSMD ein eigenes Stück Text pro Ton machen, damit sich jeder Name mit seinem Notenkopf färben kann
    beschildere() {
      this.osmd.GraphicSheet.MeasureList.forEach(z =>
        z.forEach(m => {
          if (m)
            m.staffEntries.forEach(s =>
              s.LyricsEntries.forEach(g => {
                var l = g.LyricsEntry,
                  text = l.VerseNumber === this.namenvers && g.GraphicalLabel.SVGNode;
                text = text && (text.localName === 'text' ? text : text.querySelector('text'));
                if (!text) return;
                var frei = this.toene.filter(x => x.name && !x.haelt && x.note.ParentVoiceEntry === l.Parent);
                var namen = text.textContent.split(' ');
                text.textContent = '';
                namen.forEach((n, i) => {
                  if (i) text.append(' ');
                  var t = text.appendChild(document.createElementNS(text.namespaceURI, 'tspan')),
                    k = frei.findIndex(x => x.name === n);
                  t.textContent = n;
                  t.setAttribute('class', 'name-ton');
                  if (k >= 0) frei.splice(k, 1)[0].schild = t;
                });
              }),
            );
        }),
      );
      // Übergebundene Noten haben keinen eigenen Namen, es gilt der vom Anfang des Bogens
      this.toene.forEach(x => {
        if (x.haelt) {
          var a = this.toene.find(y => y.note === x.note.NoteTie.StartNote);
          if (a) x.schild = a.schild;
        }
      });
    }
    // Klingende Töne im Moment t, auch liegende
    imMoment(t) {
      return this.toene.filter(x => !x.pause && !x.vorschlagsnote && x.t <= t + 1e-6 && t < x.t + x.d - 1e-6);
    }
    // Was liegt an dieser Stelle? {kopf} direkt getroffen, {t} nächster Moment in derselben Notenzeile, sonst null
    stelle(e) {
      var kopf = null,
        b = 1e9,
        reihe = null,
        r0 = 1e9,
        x,
        y = e.clientY,
        t = null;
      this.toene.forEach(n => {
        var r = n.kopf.getBoundingClientRect(),
          dx = Math.abs(r.left + r.width / 2 - e.clientX),
          dy = Math.abs(r.top + r.height / 2 - y),
          f = e.pointerType === 'mouse' ? 1 : 1.6;
        if (!n.pause && dx < r.width * 0.7 * f && dy < Math.max(r.height * 0.7, 5) * f && dx + dy < b) {
          b = dx + dy;
          kopf = n;
        }
        // Systeme untereinander nicht verwechseln: erst die senkrecht nächste Notenzeile, darin die nächste Note
        if (dy < r0) {
          r0 = dy;
          reihe = n;
        }
      });
      if (!reihe || r0 > 90) return null;
      var z = this.zeile(reihe),
        rand = this.zeilenrand(z);
      b = 1e9;
      if (!kopf && (e.clientX < rand.links - 10 || e.clientX > rand.rechts + 10)) return null; // neben einer kurzen Zeile steht nichts
      this.toene.forEach(n => {
        if (n.pause || this.zeile(n) !== z) return;
        x = n.kopf.getBoundingClientRect();
        var d = Math.abs(x.left + x.width / 2 - e.clientX);
        if (d < b) {
          b = d;
          t = n.t;
        }
      });
      return t === null && !kopf ? null : { kopf: kopf, t: t };
    }
    // Nummer der Druckzeile, in der eine Note steht
    zeile(n) {
      return this.osmd.GraphicSheet.MeasureList[n.takt][n.system].ParentMusicSystem.Id;
    }
    // Mitte, Breite und Höhe eines Notenkopfs in den Koordinaten der Noten
    kopfort(svg, x) {
      // getBBox statt getBoundingClientRect: Firefox rechnet dort die Randlinie klingender Noten mit
      var k = x.kopf,
        r = k.getBBox(),
        m = svg.getScreenCTM().inverse().multiply(k.getScreenCTM()),
        p = new DOMPoint(r.x + r.width / 2, r.y + r.height / 2).matrixTransform(m);
      return { x: p.x, y: p.y, b: r.width * m.a, h: r.height * m.d };
    }
    // Linkes und rechtes Ende einer Druckzeile auf dem Bildschirm
    zeilenrand(z) {
      var svg = this.feld.querySelector('svg'),
        r = svg.getBoundingClientRect(),
        f = (10 * r.width) / (svg.viewBox.baseVal.width || r.width),
        l = 1e9,
        e = -1e9;
      this.osmd.GraphicSheet.MeasureList.forEach(m =>
        m.forEach(x => {
          if (!x || x.ParentMusicSystem.Id !== z) return;
          var p = x.PositionAndShape,
            a = p.AbsolutePosition.x;
          l = Math.min(l, a);
          e = Math.max(e, a + p.Size.width);
        }),
      );
      return { links: r.left + l * f, rechts: r.left + e * f };
    }
    beruehren() {
      var f = this.feld,
        start = null,
        zieht = false,
        zuletzt = null;
      f.addEventListener('pointerdown', e => {
        if (!e.button) {
          start = e.clientX;
          zieht = false;
          zuletzt = null;
        }
      });
      f.addEventListener('pointermove', e => {
        var s;
        if (start === null) {
          // Maus darüber: nur zeigen, nicht spielen
          if (e.pointerType !== 'mouse' || this.halt) return;
          s = this.stelle(e);
          clearTimeout(this.uhr);
          this.markiere();
          return this.klingt(!s ? [] : s.kopf ? [s.kopf] : this.imMoment(s.t));
        }
        if (!zieht && Math.abs(e.clientX - start) < 8) return;
        zieht = true;
        s = this.stelle(e);
        if (s && s.t !== zuletzt) {
          zuletzt = s.t;
          this.moment(this.imMoment(s.t));
        }
      });
      f.addEventListener('pointerleave', e => {
        start = null;
        if (e.pointerType === 'mouse' && !this.halt) this.klingt([]);
      });
      f.addEventListener('pointercancel', () => {
        start = null;
      });
      f.addEventListener('pointerup', () => {
        start = null;
      });
      f.addEventListener('click', e => {
        if (zieht) {
          zieht = false;
          return;
        }
        var s = this.stelle(e);
        if (!s) return;
        this.markiere();
        if (s.kopf) this.getippt(s.kopf);
        else this.moment(this.imMoment(s.t));
      });
    }

    // ---------- Abspielen ----------
    get tempo() {
      return (
        +this.getAttribute('tempo') ||
        (this.osmd && this.osmd.Sheet.HasBPMInfo && this.osmd.Sheet.DefaultStartTempoInBpm) ||
        90
      );
    }
    // Klingende Töne in ms; gebundene Noten werden ein langer Ton. Wiederholungen und Vorschlagsnoten klingen nicht.
    klangfolge(liste) {
      var ganze = 240000 / this.tempo,
        offen = {},
        aus = [];
      (liste || this.toene).forEach(x => {
        if (x.pause || x.vorschlagsnote) return;
        var k = x.system + '/' + x.m,
          v = offen[k];
        if (x.haelt && v && Math.abs(v.t + v.d - x.t * ganze) < 2) {
          v.d += x.d * ganze;
          v.noten.push(x);
          return;
        }
        aus.push((offen[k] = { m: x.m, t: x.t * ganze, d: x.d * ganze, schlag: x.schlag, noten: [x] }));
      });
      var ab = Math.min.apply(
        null,
        aus.map(x => x.t),
      );
      aus.forEach(x => {
        x.t -= ab;
      });
      return aus;
    }
    // Ganzes Beispiel oder nur einige Einträge aus this.toene; fertig() kommt am Ende und beim Anhalten.
    // feld nur, wenn die Töne nicht in this.feld stehen, sondern in einer eigenen Notenzeile (Linien: svg>.linie)
    spiele(liste, fertig, feld) {
      var f = this.klangfolge(liste);
      if (!f.length) return;
      clearTimeout(this.uhr);
      var z = this.zeitstrich(f, feld && liste, feld || this.feld);
      this.halt = QLEF.klang.folge(f, {
        zeig: l =>
          this.klingt(
            [].concat.apply(
              [],
              l.map(x => x.noten),
            ),
          ),
        lauf: z.lauf,
        ende: () => {
          this.halt = null;
          z.weg();
          if (fertig) fertig();
        },
      });
    }
    stoppe() {
      if (this.halt) this.halt();
    }
    spielknopf() {
      var k = this.playknopf('Abspielen', () => {
        if (this.halt) return this.stoppe();
        this.markiere();
        this.spiele(null, () => k.zeige(false));
        k.zeige(!!this.halt);
      });
    }
    // Senkrechter Strich, der beim Abspielen gleichmäßig von Note zu Note läuft. Wer Bewegung abgeschaltet hat, sieht ihn springen.
    // folge aus klangfolge(). eigene: Töne einer eigenen Notenzeile, sonst gelten alle Noten und Pausen aus this.toene.
    zeitstrich(folge, eigene, feld) {
      var ganze = 240000 / this.tempo,
        ab = folge.reduce((a, x) => (x.t < a.t ? x : a)).noten[0].t,
        schluss = Math.max.apply(
          null,
          folge.map(x => x.t + x.d),
        ),
        rand = feld.getBoundingClientRect(),
        dx = feld.scrollLeft - feld.clientLeft - rand.left,
        dy = feld.scrollTop - feld.clientTop - rand.top,
        zeilen = {},
        masse = new Set(),
        koepfe = [],
        P = [],
        ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches,
        strich = null;
      // Höhe und rechtes Ende jeder Druckzeile. Aus getBBox, weil getBoundingClientRect in Firefox den Strich großzügig mitrechnet
      var linien = (z, l) => {
        var q = (zeilen[z] = zeilen[z] || { o: 1e9, u: -1e9, r: 0 });
        [].forEach.call(l, p => {
          var b = p.getBBox(),
            M = p.getScreenCTM();
          if (b.width > 5 && b.height < 1) {
            var y = M.f + M.d * b.y;
            q.o = Math.min(q.o, y);
            q.u = Math.max(q.u, y);
            q.r = Math.max(q.r, M.e + M.a * (b.x + b.width));
          }
        });
        return q;
      };
      if (eigene) linien(0, feld.querySelectorAll('svg>.linie'));
      (eigene || this.toene).forEach(x => {
        if (x.vorschlagsnote) return;
        var r = x.kopf.getBoundingClientRect(),
          z = eigene ? 0 : this.zeile(x),
          mitte = r.left + r.width / 2;
        if (!eigene) {
          var m = x.el.closest('.vf-measure');
          if (m && !masse.has(m)) {
            masse.add(m);
            linien(z, m.querySelectorAll('.vf-stave path'));
          }
          if (!x.pause) koepfe.push({ z: z, o: r.top, u: r.bottom });
          // Eine Ganztaktpause steht in der Taktmitte, gemeint ist der Taktanfang
          if (x.pause && m && x.d >= this.osmd.Sheet.SourceMeasures[x.takt].Duration.RealValue - 1e-6)
            mitte = m.querySelector('.vf-stave').getBoundingClientRect().left + 20;
        }
        P.push({ t: (x.t - ab) * ganze, x: mitte, z: z, pause: x.pause });
      });
      // Der Strich ragt in jeder Zeile gleich weit über die Notenlinien, so weit wie die höchste und die tiefste Note es brauchen
      var oben = 10,
        unten = 10;
      koepfe.forEach(k => {
        oben = Math.max(oben, zeilen[k.z].o - k.o + 4);
        unten = Math.max(unten, k.u - zeilen[k.z].u + 4);
      });
      // Ein Punkt pro Moment, Noten vor Pausen
      P.sort((a, b) => a.t - b.t || !!a.pause - !!b.pause);
      P = P.filter((p, i) => p.t > -1 && (!i || p.t - P[i - 1].t > 1));
      var n = P.findIndex(p => p.t >= schluss - 1),
        danach = n < 0 ? null : P[n];
      if (n >= 0) P.length = n;
      var i = 0;
      return {
        lauf: ms => {
          while (P[i + 1] && P[i + 1].t <= ms) i++;
          var p = P[i],
            q = P[i + 1] || danach || { t: schluss, x: eigene ? p.x : zeilen[p.z].r, z: p.z },
            z = zeilen[p.z],
            x =
              p.x +
              (ruhig ? 0 : ((q.z === p.z ? q.x : z.r) - p.x) * Math.max(0, Math.min(1, (ms - p.t) / (q.t - p.t))));
          if (!strich) {
            strich = document.createElement('div');
            strich.className = 'zeitstrich';
            strich.setAttribute('aria-hidden', 'true');
            feld.appendChild(strich);
          }
          strich.style.height = z.u - z.o + oben + unten + 'px';
          strich.style.transform = 'translate(' + (x + dx) + 'px,' + (z.o - oben + dy) + 'px)';
        },
        weg: () => {
          if (strich) strich.remove();
        },
      };
    }
    // Kurz anschlagen und zeigen
    schlageAn(l) {
      l = l.filter(x => !x.pause && !x.schlag);
      if (!l.length) return;
      this.stoppe();
      QLEF.klang.stopp(); // auch der zuletzt angetippte Akkord verstummt
      this.klingt(l);
      QLEF.klang.ton(l.map(x => x.m).filter((m, i, a) => a.indexOf(m) === i));
      clearTimeout(this.uhr);
      this.uhr = setTimeout(() => this.klingt([]), 700);
    }
    // Der Klaviatur sagen, welche Töne in diesem Beispiel vorkommen. Markiert werden sie nur mit dem Attribut tonvorrat, Platz haben sie immer.
    get zeigtTonvorrat() {
      return this.hasAttribute('tonvorrat');
    }
    markiere() {
      var l = [],
        da = {};
      this.toene.forEach(x => {
        if (x.m !== undefined && !da[x.m]) {
          da[x.m] = 1;
          l.push({ m: x.m, name: x.name });
        }
      });
      this.dispatchEvent(
        new CustomEvent('qlef-markiert', {
          bubbles: true,
          composed: true,
          detail: { toene: this.zeigtTonvorrat ? l : [], umfang: l.map(x => x.m) },
        }),
      );
    }
    // Notenköpfe leuchten lassen und der Klaviatur Bescheid geben
    klingt(liste) {
      this.feld.querySelectorAll('.klingt').forEach(k => k.classList.remove('klingt'));
      liste.forEach(x => {
        x.kopf.classList.add('klingt');
        if (x.schild) x.schild.classList.add('klingt');
      });
      this.dispatchEvent(
        new CustomEvent('qlef-klingt', {
          bubbles: true,
          composed: true,
          detail: {
            toene: liste.filter(x => x.m !== undefined).map(x => x.m),
            namen: Object.fromEntries(liste.filter(x => x.name).map(x => [x.m, x.name])),
          },
        }),
      );
    }

    // ---------- Lösung ----------
    // gesucht: Dagegen wird gecheckt. art: lehrkraft (Attribut gesucht), vorschlag (hinterlegtes Stück) oder moeglich (hochgeladenes Stück)
    get gesucht() {
      var l = this.getAttribute('gesucht');
      if (l !== null && !this.hochgeladen) return { text: l, art: 'lehrkraft', titel: 'Lösung' };
      return this.hochgeladen
        ? { text: this.vorschlag(), art: 'moeglich', titel: 'Mögliche typische Lösung' }
        : { text: this.vorschlag(), art: 'vorschlag', titel: 'Lösungsvorschlag' };
    }
    // loesung: Das steht zum Aufklappen da, ohne eigenen Text dasselbe wie gesucht
    get loesung() {
      var l = this.getAttribute('loesung');
      return l && !this.hochgeladen ? { text: l, art: 'lehrkraft', titel: 'Lösung' } : this.gesucht;
    }
    zeigeLoesung() {
      if (!this.hasAttribute('loesung')) return;
      var d = this.shadowRoot.querySelector('div.loesung'),
        l = this.loesung;
      this.loesungsknopf.hidden = !l.text;
      d.hidden = !l.text || !this.loesungOffen;
      d.querySelector('b').textContent = l.titel;
      d.querySelector('p').textContent =
        l.text + (l.art === 'moeglich' ? '. Automatisch bestimmt, andere Deutungen sind möglich.' : '');
    }

    oeffneLoesung(auf) {
      this.loesungOffen = auf;
      this.loesungsknopf.setAttribute('aria-expanded', auf);
      this.shadowRoot.querySelector('div.loesung').hidden = !auf || this.loesungsknopf.hidden;
    }

    // ---------- Helfer ----------
    // Knopf in der Leiste unten: art checken (rechts) oder hilfe (links)
    fussknopf(art, text, tu) {
      return this.fuss.knopf(art, text, tu);
    }
    knopf(text, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', tu);
      return this.leiste.appendChild(b);
    }
    // Play-Symbol, rechts über den Noten oder in einer anderen Zeile. knopf.zeige(true) macht daraus Stopp.
    playknopf(name, tu, zeile) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="los" d="M7 4.5v15l12.5-7.5z"/><path class="halt" d="M6 6h12v12H6z"/></svg>';
      b.zeige = an => {
        b.className = an ? 'play an' : 'play';
        b.title = an ? 'Stopp' : name;
        b.setAttribute('aria-label', b.title);
      };
      b.zeige(false);
      b.addEventListener('click', tu);
      return (zeile || this.kopf).querySelector('.rechts').appendChild(b);
    }
    // Zurücksetzen mit Refresh-Symbol, links neben dem Play-Knopf. Der erste Druck zeigt nur ein rotes Fragezeichen, erst der zweite löscht.
    // Dafür bleiben 2 Sekunden, so lange läuft im Knopf die Uhr leer (Dauer auch im Stil .uhr). Tippen woandershin bricht ab.
    zurueckknopf(name, tu, zeile) {
      var b = document.createElement('button'),
        uhr = 0;
      b.type = 'button';
      b.innerHTML =
        '<svg class="uhr" viewBox="-22 -20 44 40" aria-hidden="true"><circle r="16" pathLength="100" transform="rotate(-90)"/></svg><svg class="kreis" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"/></svg><span></span>';
      var scharf = an => {
        clearTimeout(uhr);
        document.removeEventListener('pointerdown', daneben, true);
        b.className = an ? 'zurueck scharf' : 'zurueck';
        b.lastChild.textContent = an ? '?' : '';
        b.title = an ? 'Nochmal drücken: ' + name : name;
        b.setAttribute('aria-label', b.title);
        if (an) {
          uhr = setTimeout(() => scharf(), 2000);
          document.addEventListener('pointerdown', daneben, true);
        }
      };
      var daneben = e => {
        if (e.composedPath().indexOf(b) < 0) scharf();
      };
      scharf();
      b.addEventListener('click', () => {
        if (!b.classList.contains('scharf')) return scharf(true);
        scharf();
        this.stoppe();
        this.wische(b, tu);
      });
      var r = (zeile || this.kopf).querySelector('.rechts');
      r.insertBefore(b, r.querySelector('.play'));
      return b;
    }
    // Nimmt nur den letzten Eintrag zurück, links neben dem Knopf zum Zurücksetzen
    letzterknopf(name, tu, zurueck) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'letzter';
      b.innerHTML = zeichen('letzter');
      b.title = name;
      b.setAttribute('aria-label', name);
      b.addEventListener('click', tu);
      zurueck.before(b);
      return b;
    }
    // Zurücksetzen sichtbar machen: Ein Bild des alten Stands liegt kurz über dem neuen und wird vom Knopf aus weggewischt
    wische(b, tu) {
      var alt = b.closest('.kopf').nextElementSibling,
        r = alt.getBoundingClientRect(),
        w = document.createElement('div'),
        ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches,
        zeit = { duration: ruhig ? 250 : 650, easing: 'ease-in-out', fill: 'both' };
      this.shadowRoot.querySelectorAll('.wisch').forEach(x => x.remove());
      w.className = 'wisch';
      w.setAttribute('aria-hidden', 'true');
      w.inert = true;
      w.append(alt.cloneNode(true), document.createElement('i'));
      tu();
      w.style.cssText = 'left:0;top:0;width:' + r.width + 'px;height:' + r.height + 'px';
      this.shadowRoot.append(w);
      var q = w.getBoundingClientRect(),
        n = alt.getBoundingClientRect();
      w.style.left = n.left - q.left + 'px';
      w.style.top = n.top - q.top + 'px';
      if (ruhig) {
        w.lastChild.remove();
        w.animate([{ opacity: 1 }, { opacity: 0 }], zeit).onfinish = () => w.remove();
        return;
      }
      b.querySelector('.kreis').animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], zeit);
      w.lastChild.animate([{ left: '100%' }, { left: '0%' }], zeit);
      w.firstChild.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }], zeit).onfinish = () =>
        w.remove();
    }
    melde(text) {
      this.fuss.meldung.textContent = text;
    }
  };

  // ---------- Drucken ----------
  // Auf dem Papier gilt eine andere Breite als am Bildschirm. Zuerst sollen die Skripte der Seite ausgeblendete Teile zeigen, deshalb meldet sich dieser Schritt erst an, wenn die Seite fertig geladen ist.
  var gedruckt = [];
  function vorDruck() {
    gedruckt = QLEF.alle().filter(a => a.osmd && a.feld.clientWidth);
    gedruckt.forEach(a => {
      a.feld.style.width = getComputedStyle(a).getPropertyValue('--qlef-druckbreite').trim() || '680px';
    });
    gedruckt.forEach(a => a.zeichne());
  }
  function bereit() {
    window.addEventListener('beforeprint', vorDruck);
  }
  if (document.readyState === 'complete') bereit();
  else window.addEventListener('load', bereit);
  window.addEventListener('afterprint', () => {
    var l = gedruckt;
    gedruckt = [];
    l.forEach(a => {
      a.feld.style.width = '';
    });
    l.forEach(a => a.zeichne());
  });
  // Alle Beispiele der Seite, auch die Fassungen im Inneren von <qlef-notenblatt>
  QLEF.alle = function (wurzel) {
    var aus = [];
    (wurzel || document).querySelectorAll('*').forEach(e => {
      if (e instanceof QLEF.Aufgabe) {
        aus.push(e);
        if (e.shadowRoot) aus = aus.concat(QLEF.alle(e.shadowRoot));
      }
    });
    return aus;
  };

  // Aufgabentyp anmelden: Tag, Titel für die Werkstatt und Klasse
  // felder: Einstellungen in der Werkstatt als [Attribut, Beschriftung, Auswahl]. Ohne Auswahl ein Haken, 'text' ein Textfeld,
  //   sonst eine Liste [[Wert, Beschriftung], …]; der Wert null lässt das Attribut weg.
  QLEF.typ = function (tag, titel, klasse, felder) {
    QLEF.typen[tag] = { titel: titel, felder: felder || [] };
    customElements.define(tag, klasse);
  };
})();
