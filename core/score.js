// Grundklasse aller Notenbeispiele aus MusicXML, <qlef-notenblatt> selbst steht in elements/sheet.js: zeichnen (OSMD), auslesen, abspielen, hochladen, Lösung vorschlagen.
//   <qlef-notenblatt src="stueck.musicxml" tempo="90"></qlef-notenblatt>          braucht einen Server
//   <qlef-notenblatt><script type="application/xml">…</script></qlef-notenblatt>  läuft auch per Doppelklick
// Antippen: auf einen Notenkopf = nur dieser Ton, daneben oder darüber = alles, was in diesem Moment klingt. Ziehen spielt Moment für Moment.
// Schalter gehen ohne Wert, mit "true" und "false", siehe ist() in component.js. Von selbst an sind abspielen beim Notenblatt, checken und fehler-markieren in den Aufgaben, die prüfen.
// Attribute: abspielen (Play-Knopf rechts über den Noten), tempo (Viertel pro Minute, sonst aus der Datei, sonst 90), zoom (sonst 1), hochladen (Knopf für eigene Stücke),
//   klaviatur (Kurzform für eine eigene Klaviatur ohne Einstellungen), tonnamen (Namen unter den Noten),
//   tonvorrat (die Klaviatur markiert die Töne des Beispiels; ohne das Attribut leuchten nur die klingenden), loesung (Lösung zum Aufklappen, loesung="…" mit eigenem Text), loesung-name="Original" (heißt dann auf dem Knopf und darunter so statt „Lösung“),
//   vorzeichen-hilfe (klingt eine Note mit einem Vorzeichen vom Zeilenanfang, steht es grau vor ihr und leuchtet am Zeilenanfang rot, siehe key-hint.js),
//   info, title, composer (Text in der Zeile über den Noten: links, mittig, rechts neben den Knöpfen), am Element oder am <script> mit dem MusicXML,
//   gesucht="…" (das wird gecheckt, ersetzt den Vorschlag der Engine). Ein Name darin steht als „Gesucht: E-Moll“ links über den Noten, Akkorde stehen beim Eintragen über ihrem Platz.
//   kontext="leisten" (für Tests, sonst gilt "lernen": „Absenden“ statt „Checken“, keine Rückmeldung, keine Lösung, siehe check.js),
//   gesucht-verdeckt (zeigt ihn nicht, etwa für Höraufgaben). Tonlisten verraten die Lösung und sind nur mit loesung zu sehen. Beide Texte gelten nicht für hochgeladene Stücke.
// Eigene Klaviatur mit Einstellungen: <qlef-klaviatur …> in die Aufgabe schreiben, sie steht dann darüber. Die übrigen Klaviaturen der Seite zeigen diese Aufgabe nicht.
//
// Drucken: Vor dem Druck zeichnet die Engine alle sichtbaren Noten in Papierbreite neu (--qlef-druckbreite, sonst 680px), danach wieder wie vorher. Knöpfe fehlen auf dem Papier.
//
// Neuer Aufgabentyp: von QLEF.Aufgabe erben und überschreiben, was gebraucht wird. Anleitung in der README.
//   aufbau()       einmal am Anfang: Knöpfe anlegen mit this.knopf(text,tu), „Checken“ und „Hilfe“ in der Leiste unten mit this.fussknopf(art,text,tu), Play-Knöpfe mit this.playknopf(name,tu), Zurücksetzen mit this.zurueckknopf(name,tu)
//   gezeichnet()   nach jedem Zeichnen: this.toene ist neu, Markierungen wieder anbringen
//   gibFrei()      nach dem ersten Zeichnen: Die Knöpfe aus aufbau() sind bis dahin gesperrt
//   getippt(ton)   ein Notenkopf wurde angetippt
//   moment(toene)  neben den Köpfen getippt: alle Töne, die dort klingen
//   vorschlag()    Lösung aus this.toene als Text
//   auftrag        Name des Gesuchten für „Gesucht: …“ über den Noten, leer, wenn er schon die Lösung wäre
//   sicherung und stelleHer(s)  Eingabe merken und wiederherstellen, siehe remember.js
//
// this.toene: ein Eintrag pro Notenkopf oder Pause, nach Einsatz geordnet:
//   m Tonhöhe (MIDI, klingend), name (H, B♭), oktave, t Einsatz und d Dauer in ganzen Noten, takt (ab 0), system (Notenzeile im Takt, ab 0),
//   stimme, kopf (SVG des Notenkopfs), schild (mit tonnamen: SVG des Namens darunter), el (SVG der ganzen Note), pause, schlag (ohne Tonhöhe), vorschlagsnote, haelt (Fortsetzung eines Haltebogens), versetzt (vor der Note steht ein Versetzungszeichen)
(function () {
  var STIL =
    ':host{font:17px/1.45 var(--schrift);padding:12px;border-radius:var(--qlef-ecken,8px)}' +
    '.noten{position:relative;overflow-x:auto;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none}.noten svg{display:block}.vf-beam{fill:var(--tinte)}' +
    '.eigene,::slotted(qlef-klaviatur){padding:0;margin-bottom:12px}' +
    // Was klingt, wird orange und leuchtet leicht. Hat jeder Ton seine eigene Farbe (--tonfarbe), behält er sie, denn ein F ist dann schon fast orange
    '.klingt,.klingt path{fill:var(--tonfarbe,var(--klang))!important;stroke:var(--tonfarbe,var(--klang))!important}.klingt:not(text,tspan){filter:drop-shadow(0 0 3px var(--aktiv))}' +
    '.name-ton{font-weight:700;stroke:none!important}.kopf{display:flex;align-items:flex-end;gap:0 12px}.neben{flex:1;min-width:0}.rechts{display:flex;align-items:flex-end;justify-content:flex-end;gap:12px;min-width:0;max-width:65%}' +
    // Mit title sind linke und rechte Spalte gleich breit, damit er in der Mitte steht. In schmalen Beispielen bekommt er eine eigene Zeile darüber.
    '.angabe{margin:0;min-width:0;line-height:1.25;overflow-wrap:break-word;padding-bottom:calc(14px - .3em)}.q-info,.q-gesucht b{font-weight:700}.q-title{max-width:44%;text-align:center;text-wrap:balance;font-size:22px;font-weight:700;font-family:var(--titelschrift)}.q-composer{text-align:right}' +
    '.mittig{flex-wrap:wrap;container-type:inline-size}.mittig>:is(.neben,.rechts){flex:1 1 0;max-width:none}@container (max-width:620px){.mittig>.q-title{order:-1;width:100%;max-width:none;padding:0}.mittig>.rechts{flex-grow:2}}' +
    QLEF.knoepfe.stil +
    '.zeitstrich{position:absolute;left:0;top:0;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--qlef-zeiger,var(--klang));opacity:.7;pointer-events:none;z-index:2}' +
    '.leiste{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.leiste:empty{display:none}' +
    QLEF.fussleiste.stil +
    QLEF.vorzeichenhilfe.stil +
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

  QLEF.Aufgabe = class extends QLEF.Baustein {
    constructor() {
      super();
      this.spieler = new QLEF.Spieler(this);
      this.instrumente = new QLEF.Instrumente(this);
    }
    connectedCallback() {
      if (this.shadowRoot) return;
      this.toene = [];
      this.hochgeladen = false;
      this.vorzeichen = 0;
      var w = this.legeAn(
        STIL,
        '<slot name="klaviatur"></slot><div class="noten"></div><div class="leiste"></div>' +
          '<div class="loesung" hidden><b></b><p></p></div>',
      );
      this.legeFuss();
      // Zeile direkt über den Noten: rechts die Knöpfe, links daneben Platz für Angaben
      this.feld = w.querySelector('.noten');
      this.kopf = this.kopfzeile();
      this.neben = this.kopf.firstChild;
      this.feld.before(this.kopf);
      this.leiste = w.querySelector('.leiste');
      this.beruehrung = new QLEF.Beruehrung(this);
      if (this.ist('hochladen')) this.dateiknopf();
      if (this.ist('abspielen')) this.spielknopf();
      this.aufbau();
      if (this.ist('klang-wahl')) this.instrumente.legeKnopf();
      if (this.ist('loesung')) {
        this.loesungsknopf = this.fussknopf('loesung', this.loesungsname || 'Lösung', () =>
          this.oeffneLoesung(!this.loesungOffen),
        );
        this.loesungsknopf.hidden = true;
        this.oeffneLoesung(false);
      }
      this.fuss.append(w.querySelector('div.loesung'));
      w.append(this.fuss); // auch unter allem, was aufbau() angehängt hat
      // Ohne Noten haben die Knöpfe nichts, womit sie arbeiten können: gesperrt, bis gibFrei() kommt. Eine Datei öffnen geht immer.
      this.wartend = [...w.querySelectorAll('button,select,input:not([type=file])')];
      this.wartend.forEach(k => (k.inert = true));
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
      this.wennGelesen(() => {
        this.ordneKlaviaturen();
        this.leseAngaben();
        this.hole();
      });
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
        : this.ist('klaviatur') || this.geschriebene.length > 0;
    }
    // this.klaviaturen: alle, die dieses Beispiel zeigen. Jede kennt umgekehrt ihre beispiele, das erste davon zeigt sie am Anfang.
    ordneKlaviaturen() {
      this.querySelectorAll('qlef-klaviatur').forEach(QLEF.auspacken);
      var K = this.geschriebene;
      if (!K.length && this.ist('klaviatur')) {
        if (this.wert('klaviatur'))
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
    get auftrag() {
      return '';
    } // zum Überschreiben, siehe oben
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
      if (this.auftrag && !this.ist('gesucht-verdeckt')) {
        var g = p('gesucht');
        g.append('Gesucht: ', QLEF.neu('b', { textContent: this.auftrag }));
        z.querySelector('.neben').prepend(g);
      }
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
        if (!this.ist('hochladen')) this.melde('Hier fehlt das MusicXML.');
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
      return QLEF.aussehen
        .then(() => osmd(getComputedStyle(this).getPropertyValue('--schrift').trim()))
        .then(() => {
          var neu = document.createElement('div'),
            o = this.neuesOsmd(neu);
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
            this.quelltext = text; // gehört zum Namen, unter dem sich die Aufgabe etwas merkt
            this.zeigeAngaben();
            this.melde('');
            this.merken.beginne();
            this.zeichne();
            QLEF.sende(this, 'qlef-load', { xml: text, uploaded: this.hochgeladen });
            return true;
          });
        })
        .catch(e => {
          console.error('Noten:', e);
          if (nr === this.nr) this.melde('Diese Datei lässt sich nicht als MusicXML lesen.');
          return false;
        });
    }
    // Leeres OSMD mit den Einstellungen der Qomponents, zeichnet in das Element feld
    neuesOsmd(feld) {
      var schrift = getComputedStyle(this).getPropertyValue('--schrift').trim();
      var o = new opensheetmusicdisplay.OpenSheetMusicDisplay(feld, {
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
      return o;
    }
    // Zum Überschreiben: MusicXML ändern, bevor OSMD es liest. Was in o.namen steht, misst OSMD als fetten Text
    vorLaden(text, o) {
      if (!this.ist('tonnamen')) return text;
      var N = QLEF.tonnamen.schreibe(text, (system, note) => this.benannt(system, note));
      this.namenvers = N.vers;
      o.namen = N.texte;
      return N.xml;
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
      this.zeichneNoten();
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
      this.gibFrei();
      QLEF.sende(this, 'qlef-render');
    }
    // Die Noten stehen zum ersten Mal da. Zum Überschreiben, wenn die Aufgabe danach noch etwas vorbereitet
    gibFrei() {
      this.wartend.forEach(k => (k.inert = false));
      this.wartend = [];
    }
    // Zum Überschreiben, wenn es mehr als ein Notenbild gibt
    zeichneNoten() {
      this.osmd.render();
      this.lies();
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
                x.versetzt = g.DrawnAccidental !== opensheetmusicdisplay.AccidentalEnum.NONE;
                if (p && !pause) {
                  x.m = n.halfTone + 12 + (n.ParentStaff.ParentInstrument.PlaybackTranspose || 0);
                  x.name = QLEF.analyse.name(QLEF.analyse.stammton(p.FundamentalNote), p.AccidentalHalfTones);
                  x.oktave = p.Octave + 3;
                }
                toene.push(x);
              }),
            ),
          );
        }),
      );
      this.toene = toene.sort((a, b) => a.t - b.t || a.system - b.system || (a.m || 0) - (b.m || 0));
      if (this.namenvers) QLEF.tonnamen.trenne(o, this.toene, this.namenvers);
      var tonart = ((o.Sheet.SourceMeasures[0] || {}).FirstInstructionsStaffEntries || [])
        .map(e => e && e.Instructions.filter(i => i instanceof opensheetmusicdisplay.KeyInstruction)[0])
        .filter(Boolean)[0];
      this.vorzeichen = tonart ? tonart.Key : 0;
    }
    // Zum Überschreiben, wenn noch nicht alle Noten zu sehen sind: Was lässt sich antippen und abspielen?
    get sichtbare() {
      return this.toene;
    }
    // Klingende Töne im Moment t, auch liegende
    imMoment(t) {
      return this.sichtbare.filter(x => !x.pause && !x.vorschlagsnote && x.t <= t + 1e-6 && t < x.t + x.d - 1e-6);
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
    // ---------- Abspielen ----------
    get tempo() {
      return (
        +this.getAttribute('tempo') ||
        (this.osmd && this.osmd.Sheet.HasBPMInfo && this.osmd.Sheet.DefaultStartTempoInBpm) ||
        90
      );
    }
    klangfolge(liste) {
      return this.spieler.folge(liste || this.sichtbare);
    }
    // Ganzes Beispiel oder nur einige Einträge aus this.toene; fertig() kommt am Ende und beim Anhalten.
    // feld nur, wenn die Töne nicht in this.feld stehen, sondern in einer eigenen Notenzeile (Linien: svg>.linie)
    spiele(liste, fertig, feld) {
      var f = this.klangfolge(liste);
      if (!f.length) return;
      var z = this.spieler.strich(f, feld && liste, feld || this.feld);
      this.spieler.spiele(f, {
        zeig: l =>
          this.klingt(
            [].concat.apply(
              [],
              l.map(x => x.noten),
            ),
          ),
        lauf: z.lauf,
        ende: () => {
          z.weg();
          if (fertig) fertig();
        },
      });
    }
    stoppe() {
      this.spieler.stoppe();
    }
    // Was sich im Klang trennen lässt, siehe instruments.js: jede Notenzeile
    get klangteile() {
      var n = this.osmd && this.osmd.GraphicSheet ? this.osmd.GraphicSheet.MeasureList[0].length : 1;
      return n < 2 ? ['Klang'] : Array.from({ length: n }, (_, i) => 'Notenzeile ' + (i + 1));
    }
    klangteil(x) {
      return x.system || 0;
    }
    spielknopf() {
      var k = this.playknopf('Abspielen', () => {
        if (this.spieler.laeuft) return this.stoppe();
        this.markiere();
        this.spiele(null, () => k.zeige(false));
        k.zeige(this.spieler.laeuft);
      });
    }
    // Kurz anschlagen und zeigen
    schlageAn(l) {
      l = l.filter(x => !x.pause && !x.schlag);
      if (!l.length) return;
      this.stoppe();
      QLEF.klang.stopp(); // auch der zuletzt angetippte Akkord verstummt
      this.klingt(l);
      this.instrumente.ton(l.filter((x, i) => l.findIndex(y => y.m === x.m) === i));
      this.spieler.spaeter(() => this.klingt(this.beruehrung.unterMaus()), 700);
    }
    // Der Klaviatur sagen, welche Töne in diesem Beispiel vorkommen. Markiert werden sie nur mit dem Attribut tonvorrat, Platz haben sie immer.
    get zeigtTonvorrat() {
      return this.ist('tonvorrat');
    }
    markiere(toene = this.toene) {
      var l = [],
        da = {};
      toene.forEach(x => {
        if (x.m !== undefined && !da[x.m]) {
          da[x.m] = 1;
          l.push({ midi: x.m, name: x.name });
        }
      });
      QLEF.sende(this, 'qlef-highlight', { notes: this.zeigtTonvorrat ? l : [], range: l.map(x => x.midi) });
    }
    // Zum Überschreiben: Wie zeigen die Noten, was klingt?
    leuchte(liste) {
      this.feld.querySelectorAll('.klingt').forEach(k => k.classList.remove('klingt'));
      liste.forEach(x => {
        x.kopf.classList.add('klingt');
        if (x.schild) x.schild.classList.add('klingt');
      });
      if (this.ist('vorzeichen-hilfe')) QLEF.vorzeichenhilfe.zeige(this, liste);
    }
    // Notenköpfe leuchten lassen und der Klaviatur Bescheid geben
    klingt(liste) {
      this.leuchte(liste);
      QLEF.sende(this, 'qlef-sound', {
        notes: liste.filter(x => x.m !== undefined).map(x => x.m),
        names: Object.fromEntries(liste.filter(x => x.name).map(x => [x.m, x.name])),
      });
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
      var l = this.wert('loesung');
      return l && !this.hochgeladen ? { text: l, art: 'lehrkraft', titel: 'Lösung' } : this.gesucht;
    }
    get loesungsname() {
      return this.getAttribute('loesung-name');
    }
    zeigeLoesung() {
      if (!this.ist('loesung')) return;
      var d = this.shadowRoot.querySelector('div.loesung'),
        l = this.loesung;
      this.loesungsknopf.hidden = !l.text;
      d.hidden = !l.text || !this.loesungOffen;
      // Zu einem hochgeladenen Stück kennt die Engine nur ihren Vorschlag, der eigene Name gilt dort nicht
      d.querySelector('b').textContent = (l.art !== 'moeglich' && this.loesungsname) || l.titel;
      d.querySelector('p').textContent =
        l.text + (l.art === 'moeglich' ? '. Automatisch bestimmt, andere Deutungen sind möglich.' : '');
    }

    oeffneLoesung(auf) {
      this.loesungOffen = auf;
      this.loesungsknopf.setAttribute('aria-expanded', auf);
      this.shadowRoot.querySelector('div.loesung').hidden = !auf || this.loesungsknopf.hidden;
    }

    // ---------- Helfer ----------
    knopf(text, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', tu);
      return this.leiste.appendChild(b);
    }
    // Knöpfe rechts über den Noten oder in einer anderen Zeile, siehe buttons.js
    playknopf(name, tu, zeile) {
      return (zeile || this.kopf).querySelector('.rechts').appendChild(QLEF.knoepfe.play(name, tu));
    }
    zurueckknopf(name, tu, zeile) {
      var r = (zeile || this.kopf).querySelector('.rechts'),
        b = QLEF.knoepfe.zurueck(name, () => {
          this.stoppe();
          QLEF.knoepfe.wische(b, tu);
        });
      return r.insertBefore(b, r.querySelector('.play'));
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
