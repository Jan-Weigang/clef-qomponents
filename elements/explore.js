// Aufgabentyp „Erkunden“: zwei Bausteine zum Ausprobieren. Sie brauchen kein MusicXML, die Noten entstehen aus den gewählten Tönen.
//   <qlef-intervall start="C4" ziel="A4" beispiele="F4 H4, C4 F♯4"></qlef-intervall>
//     Zwei Töne wählen, die Herleitung läuft animiert ab: erst Stammtöne in den Noten zählen (Spalte der Tabelle), dann HTS auf der Klaviatur (Zeile).
//     Bringt seine eigene Klaviatur mit. Von außen starten: element.leiteHer('F4','H4')
//   <qlef-modi skala="kirche" grundton="A♭" modus="Dorisch"></qlef-modi>
//     Rad mit dem Merksatz: drehen wählt den Modus, Noten und Schritte stehen darunter. Beim Drehen laufen sie als Band mit, genau so weit wie das Rad.
// Attribute in der README. Beide stehen nicht in der Werkstatt, weil es kein Stück zum Hinterlegen gibt.
(function () {
  var FOLGE = QLEF.analyse.STAMM,
    HALB = QLEF.analyse.HALB;
  var el = (wo, tag, attribute, text) => QLEF.neuSvg(tag, attribute, wo, text);

  // ---------- Töne: {m Tonhöhe, s Stammton durchgezählt (C0 = 0), v Vorzeichen, n Name} ----------
  function ton(s, v) {
    return { m: QLEF.analyse.midi(s, v), s: s, v: v, n: QLEF.analyse.name(FOLGE[s % 7], v) };
  }
  // „E♭4“, „Es4“, „F#4“, „H3“ lesen, sonst null
  function lies(t) {
    var x = QLEF.analyse.ton(t);
    return x && x.oktave > 0 && x.oktave < 8 && Math.abs(x.v) < 2 ? ton(x.oktave * 7 + x.l, x.v) : null;
  }
  // Schreibweisen einer Taste mit höchstens einem Vorzeichen, die übliche zuerst (Stammton, dann ♭, dann ♯)
  function schreibweisen(m) {
    var a = [];
    [0, -1, 1].forEach(v => {
      var i = HALB.indexOf((((m - v) % 12) + 12) % 12);
      if (i >= 0) a.push(ton((Math.floor((m - v) / 12) - 1) * 7 + i, v));
    });
    return a;
  }
  function xml(toene) {
    return (
      '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part></part-list><part id="P"><measure number="1">' +
      '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time print-object="no"><beats>' +
      4 * toene.length +
      '</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
      toene
        .map(
          x =>
            '<note><pitch><step>' +
            'CDEFGAB'[x.s % 7] +
            '</step><alter>' +
            x.v +
            '</alter><octave>' +
            Math.floor(x.s / 7) +
            '</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>',
        )
        .join('') +
      '<barline location="right"><bar-style>light-heavy</bar-style></barline></measure></part></score-partwise>'
    );
  }

  // ---------- Gemeinsames ----------
  class Erkunden extends QLEF.Aufgabe {
    // Es gibt kein Stück: nichts zu laden, kein Knopf für Dateien. Abspielen hat jeder Baustein selbst.
    hole() {
      this.anfang = this.zustand;
      // Erst nach dem Zeichnen melden, das Laden leert die Meldung
      return Promise.resolve(this.zeig()).then(ok => {
        if (this.unklar) this.melde(this.unklar);
        return ok;
      });
    }
    // Ton aus einem Attribut. Fehlt es, gilt sonst. Steht etwas Unlesbares da, gilt sonst auch, aber mit Meldung. oktave, wenn der Ton ohne steht
    tonAus(attribut, sonst, oktave = '') {
      var text = this.getAttribute(attribut),
        t = text && lies(text.trim() + oktave);
      if (text && !t)
        this.unklar =
          '„' + text + '“ bei ' + attribut + ' ist kein Ton, zum Beispiel ' + sonst + '. Gezeigt wird ' + sonst + '.';
      return t || lies(sonst + oktave);
    }
    dateiknopf() {}
    spielknopf() {}
    get tempo() {
      return 4 * (+this.getAttribute('tempo') || 140);
    } // Töne pro Minute, gezeichnet sind ganze Noten
    // Verspricht true, wenn die Noten stehen, und false, wenn inzwischen andere gewählt wurden
    setzeNoten(toene) {
      this.feld.style.minHeight = this.feld.offsetHeight + 'px'; // sonst springt die Seite beim Austauschen
      return this.lade(xml(toene)).then(ok => {
        if (ok) this.feld.style.minHeight = '';
        return ok;
      });
    }
    zeichne() {
      if (this.osmd) this.osmd.EngravingRules.StretchLastSystemLine = true;
      super.zeichne();
    }
    // Leere Zeichenfläche unter den Noten; xs = Mitte jedes Notenkopfs
    unterzeile(hoehe) {
      var alt = this.feld.querySelector('.unter');
      if (alt) alt.remove();
      var f = this.feld,
        links = f.getBoundingClientRect().left - f.scrollLeft,
        b = f.querySelector('svg').getBoundingClientRect().width;
      return {
        svg: el(f, 'svg', { 'class': 'unter', width: b, height: hoehe, 'aria-hidden': 'true' }),
        xs: this.toene.map(x => {
          var r = x.kopf.getBoundingClientRect();
          return r.left + r.width / 2 - links;
        }),
      };
    }
    // Die Lösung der Lehrkraft gehört zum Anfangszustand, zu allem anderen schlägt die Engine etwas vor
    get loesung() {
      return this.zustand === this.anfang
        ? super.loesung
        : { text: this.vorschlag(), art: 'vorschlag', titel: 'Lösungsvorschlag' };
    }
  }

  // ---------- Intervall herleiten ----------
  var STUFEN = QLEF.analyse.STUFEN,
    groesse = QLEF.analyse.groesse,
    ROEM = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.', 'VII.', 'VIII.'],
    LANG = { 'überm.': 'übermäßige', 'verm.': 'verminderte' },
    STUFE_MS = 620,
    HTS_MS = 430,
    PAUSE = 700,
    FLUG_MS = 950;
  function tabelle() {
    var z = '<tr><th scope="col">HTS</th>' + STUFEN.map(s => '<th scope="col">' + s + '</th>').join('') + '</tr>';
    for (var h = 12; h >= 0; h--)
      z +=
        '<tr><th scope="row">' +
        h +
        '</th>' +
        STUFEN.map((s, st) => {
          var g = groesse(st, h);
          return '<td' + (g && !LANG[g] ? ' class="haupt"' : '') + '>' + g + '</td>';
        }).join('') +
        '</tr>';
    return (
      '<table role="grid" aria-label="Intervalle nach Stammtönen und HTS">' +
      z +
      '<tr><th>HTS</th>' +
      ROEM.map(r => '<th>' + r + '</th>').join('') +
      '</tr></table><p class="kurz">HTS = Halbtonschritte, überm. = übermäßig, verm. = vermindert</p>'
    );
  }
  var STIL_INTERVALL =
    'p{margin:0}' +
    '.klavier,.erst,.dann,.ergebnis{border:2px solid transparent;border-radius:8px;transition:opacity .4s}.klavier{padding:4px 0}.klavier qlef-klaviatur{padding:4px 8px}' +
    '.zwei{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:12px 24px;align-items:start;margin-top:10px}.links{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}' +
    '.oben{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px}.tipp{display:flex;align-items:center;gap:8px}.tipp svg{flex:none;width:26px;height:26px;fill:none;stroke:var(--akzent);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.proben{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:15px}.proben:not(:has(button)){display:none}.proben button{font-weight:400;min-height:36px;padding:3px 12px;border:0;border-radius:99px;background:var(--grau-leicht)}.proben button:hover{background:color-mix(in srgb,var(--akzent) 22%,var(--papier))}' +
    'button:disabled{opacity:.4;cursor:default;filter:none}' +
    // Fahnen: Lage aus stelleFahnen(). Im Umschalter liegt das helle Feld unter den beiden Namen
    '.fahnen{position:relative;height:78px;margin:4px 8px -4px;user-select:none;-webkit-user-select:none}.fahnen>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:currentColor;stroke-width:2;pointer-events:none}.faden{stroke-width:1.5;stroke-dasharray:3 5;opacity:.55}' +
    '.fahne{position:absolute;top:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;box-sizing:border-box;width:90px;height:56px;padding:5px;border-radius:var(--qlef-knopf-ecken,8px);background:var(--marke);color:var(--marke-schrift);font-size:12px;line-height:1.2;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s}.fahne.offen{background:var(--papier);color:inherit;box-shadow:inset 0 0 0 2px var(--akzent)}' +
    '.fahne strong,.schalter span{font-size:19px;line-height:30px}.schalter{position:relative;display:flex;width:80px;height:30px;padding:0;border:0;border-radius:5px;font-weight:400;background:color-mix(in srgb,var(--marke-schrift) 17%,transparent);touch-action:pan-y;user-select:none;-webkit-user-select:none}.schalter[hidden],.fahne strong[hidden]{display:none}' +
    '.schalter span{position:relative;flex:1;opacity:.75}.schalter .gilt{font-weight:700;opacity:1}.schalter i{position:absolute;top:2px;bottom:2px;left:2px;width:38px;border-radius:4px;background:color-mix(in srgb,var(--weiss),white 70%);box-shadow:0 1px 2px rgba(0,0,0,.35);transform:translateX(calc(var(--weg)*38px));transition:transform .18s ease-out;cursor:grab}.schalter.zieht,.schalter.zieht i{cursor:grabbing}.schalter.zieht i{transition:none}' +
    '.klavier qlef-klaviatur{--hover-weiss:brightness(.9);--hover-schwarz:brightness(1.4)}.erst,.dann{padding:8px 12px;border-color:var(--grau-linie)}.erst{border-left:6px solid var(--stufe)}.dann{border-left:6px solid var(--hts)}.erst>p,.dann>p{display:flex;justify-content:space-between;gap:8px;min-height:1.45em}' +
    '.erst b,.erst output{color:var(--stufe)}.dann b,.dann output{color:var(--hts)}output{font-weight:700;white-space:nowrap}' +
    // Die Klaviatur darin erbt die Rollen von hier, colors.css erreicht sie im Shadow DOM nicht
    '.ruht{opacity:.35}.zaehlt.erst{border-color:var(--stufe);background:color-mix(in srgb,var(--stufe) 14%,transparent)}.zaehlt.klavier{--klang:var(--hts);--aktiv:var(--hts);--aktiv-schrift:var(--papier)}.zaehlt:is(.dann,.klavier){border-color:var(--hts);background:color-mix(in srgb,var(--hts) 12%,transparent)}' +
    QLEF.auswahl.stil +
    '.vf-modifiers{transition:opacity .4s}.stammtoene .vf-modifiers{opacity:0}.zwischen{opacity:.55}.versteckt{opacity:0}.unter{display:block}.unter text{fill:var(--stufe);font-weight:700;font-size:16px;text-anchor:middle}' +
    '.ergebnis{display:flex;align-items:flex-start;gap:14px;padding:10px 12px;border-color:var(--grau-linie);min-height:4.4em}.ergebnis.fertig{border-color:currentColor}.frage{cursor:help;text-decoration:underline dotted;text-decoration-thickness:2px;text-underline-offset:4px}.frage:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}.erklaerung{max-width:330px}.erklaerung b{display:block}.ergebnis p,.flug{font-weight:800;font-size:26px;line-height:1.25}.ergebnis p{display:flex;flex-wrap:wrap;gap:4px 10px}' +
    '.ergebnis span{min-width:3.2em;min-height:1.3em;border-bottom:2px dashed rgba(128,128,128,.6);color:transparent}.ergebnis span:not(:empty){min-width:0}.ergebnis>div{flex:1;min-width:0}.ergebnis .da{border-color:transparent}.ergebnis .art.da,.flug.art{color:var(--hts)}.ergebnis .name.da,.flug.name{color:var(--stufe)}' +
    '.flug{position:fixed;z-index:30;pointer-events:none;white-space:nowrap;text-shadow:0 0 8px var(--papier),0 0 3px var(--papier)}' +
    'table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.25;text-align:center}th,td{padding:3px 1px;border:1px solid var(--grau-linie);transition:background .25s}tr:first-child th,tr:last-child th{font-size:12px}th:first-child{width:8%}' +
    'td{font-style:italic;opacity:.75}td.haupt{background:var(--grau-leicht);font-style:normal;font-weight:700;opacity:1}.spalte{background:color-mix(in srgb,var(--stufe) 28%,transparent)!important}.reihe{background:color-mix(in srgb,var(--hts) 20%,transparent)!important}' +
    'th.spalte{background:var(--qlef-stufe-flaeche,var(--stufe))!important;color:var(--qlef-stufe-schrift,var(--papier))}th.reihe{background:var(--hts)!important;color:var(--papier)}td.treffer{background:var(--hts)!important;color:var(--papier);font-style:normal;font-weight:700;opacity:1}' +
    '.kurz{font-size:14px;margin-top:6px}table{-webkit-tap-highlight-color:transparent}.offen td{cursor:pointer}@media(hover:hover){.offen td:hover{box-shadow:inset 0 0 0 2px var(--akzent)}}td:focus-visible{outline:3px solid var(--akzent);outline-offset:-2px}@media(max-width:760px){.zwei{grid-template-columns:minmax(0,1fr)}table{font-size:12px}tr:first-child th,tr:last-child th{font-size:9.5px}}@media(max-width:480px){table{font-size:10px}tr:first-child th,tr:last-child th{font-size:8px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}';
  var HAND =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 14V6.500a1.500 1.500 0 0 1 3 0V12l4.700 1a2 2 0 0 1 1.500 2.300L18 19a3 3 0 0 1-3 2.500h-2.500a4 4 0 0 1-3.100-1.500L5.800 15.600a1.400 1.400 0 0 1 2-1.900zM6.800 8.800a5 5 0 1 1 8.400 0"/></svg>';
  var nummer = 0;

  customElements.define(
    'qlef-intervall',
    class extends Erkunden {
      aufbau() {
        if (!this.id) this.id = 'qlef-intervall-' + ++nummer; // damit die eigene Klaviatur nur auf diesen Baustein hört
        var w = this.shadowRoot,
          kasten = document.createElement('div');
        kasten.innerHTML =
          '<style>' +
          STIL_INTERVALL +
          '</style><div class="oben"><p class="tipp">' +
          HAND +
          '<span></span></p><div class="proben">Beispiele:</div></div>' +
          '<div class="fahnen"><svg aria-hidden="true"><line class="faden"/><line/><line/></svg>' +
          ['Start', 'Ziel']
            .map(
              t =>
                '<div class="fahne">' +
                t +
                '<strong></strong><button type="button" class="schalter"><i></i><span></span><span></span></button></div>',
            )
            .join('') +
          '</div><div class="klavier"></div><div class="zwei"><div class="links">' +
          '<div class="erst"><p><span><b>Erst</b> Stammtöne <b>in den Noten</b></span><output></output></p></div>' +
          '<div class="dann"><p><span><b>Dann</b> HTS <b>auf der Klaviatur</b></span><output></output></p></div>' +
          '<div class="ergebnis"><div><p><span class="art"></span> <span class="name"></span></p><small role="status"></small></div></div></div><div class="tafel">' +
          tabelle() +
          '</div></div>';
        w.insertBefore(kasten, this.kopf);
        var $ = (this.$ = q => kasten.querySelector(q));
        $('.erst').append(this.kopf, this.feld);
        this.k = document.createElement('qlef-klaviatur');
        this.k.setAttribute('fuer', this.id);
        $('.klavier').appendChild(this.k);
        this.los = QLEF.knoepfe.rund('vor', 'Herleiten', () =>
          this.spieler.laeuft ? this.stoppe() : this.herleiten(),
        );
        $('.ergebnis').append(this.los);
        this.erklaere();
        (this.getAttribute('beispiele') || '').split(',').forEach(b => {
          var p = b.trim().split(/\s+/),
            t = p.map(lies);
          if (t.length === 2 && t[0] && t[1])
            $('.proben').append(this.knopf(t[0].n + ' – ' + t[1].n, () => this.leiteHer(p[0], p[1])));
          else if (b.trim()) this.unklar = '„' + b.trim() + '“ bei beispiele sind keine zwei Töne, zum Beispiel F4 H4.';
        });
        this.zeilen = [].slice.call($('table').rows);
        this.ratbar($('table'));
        this.T = [
          this.tonAus('start', 'C4'),
          this.hasAttribute('start') && !this.hasAttribute('ziel') ? null : this.tonAus('ziel', 'A4'),
        ];
        this.dran = this.T[1] ? 0 : 1;
        this.lage = this.rechne();
        this.leer();
        // Nur die zuerst gedrückte Taste wählt einen Ton, Wischen spielt nur
        var frei = false;
        ['pointerdown', 'keydown'].forEach(n =>
          this.k.addEventListener(
            n,
            () => {
              frei = true;
            },
            true,
          ),
        );
        this.k.addEventListener('qlef-key', e => {
          if (frei) {
            frei = false;
            this.waehle(schreibweisen(e.detail.midi)[0]);
          }
        });
        this.fahnen = [].slice.call(kasten.querySelectorAll('.fahne'));
        this.fahnen.forEach((f, i) => this.schiebbar(f.querySelector('.schalter'), i));
        new ResizeObserver(() => this.stelleFahnen()).observe($('.fahnen'));
      }
      // Umschalter zwischen zwei Schreibweisen: das helle Feld hinüberschieben oder einfach antippen
      schiebbar(s, i) {
        var feld = s.querySelector('i'),
          ab = null, // Zeiger am Anfang, solange gedrückt ist
          weg = 0,
          gezogen = false;
        var seite = () => +s.style.getPropertyValue('--weg');
        var tausche = () => {
          this.T[i] = this.andere(this.T[i]);
          this.zeig();
        };
        s.addEventListener('pointerdown', e => {
          if (e.button) return;
          ab = e.clientX;
          gezogen = false;
          s.setPointerCapture(e.pointerId);
        });
        s.addEventListener('pointermove', e => {
          if (ab === null || (!gezogen && Math.abs(e.clientX - ab) < 4)) return;
          gezogen = true;
          s.classList.add('zieht');
          weg = Math.max(0, Math.min(1, seite() + (e.clientX - ab) / feld.offsetWidth));
          feld.style.setProperty('--weg', weg);
        });
        ['pointerup', 'pointercancel'].forEach(n =>
          s.addEventListener(n, () => {
            if (ab === null) return;
            ab = null;
            s.classList.remove('zieht');
            feld.style.removeProperty('--weg');
            if (n === 'pointerup' && gezogen && Math.round(weg) !== seite()) tausche();
          }),
        );
        // Nach dem Ziehen schickt der Browser noch einen Klick, der zählt nicht
        s.addEventListener('click', e => {
          if (!gezogen || !e.detail) tausche();
          gezogen = false;
        });
      }
      // Die Klaviatur gehört hier zum Baustein. Eine hineingeschriebene legt nur deren Einstellungen fest.
      ordneKlaviaturen() {
        var k = this.geschriebene[0];
        if (k) [].forEach.call(k.attributes, a => this.k.setAttribute(a.name, a.value));
        if (this.eigeneKlaviatur) {
          this.klaviaturen = [this.k];
          this.k.beispiele = [this];
        }
      }
      andere(t) {
        return t && schreibweisen(t.m).filter(x => x.n !== t.n)[0];
      }
      waehle(t) {
        if (this.dran) this.T[1] = t;
        else this.T = [t, null];
        this.dran = 1 - this.dran;
        this.zeig();
      }
      get zustand() {
        return this.T.map(t => (t ? t.n + t.s : '')).join();
      }
      vorschlag() {
        var l = this.lage;
        return l && l.art
          ? l.u.n +
              ' – ' +
              l.o.n +
              ': ' +
              (l.wohl ? l.wohl.name : LANG[l.art] || l.art) +
              ' ' +
              STUFEN[l.st] +
              ' (' +
              ROEM[l.st] +
              ' Stammton, ' +
              l.h +
              ' HTS)'
          : '';
      }
      // Unterer und oberer Ton, Stufen und HTS; art fehlt, wenn das Intervall nicht in der Tabelle steht
      rechne() {
        if (!this.T[1]) return null;
        var p = this.T.slice().sort((a, b) => a.s - b.s || a.m - b.m),
          st = p[1].s - p[0].s,
          h = p[1].m - p[0].m;
        // Steht es nicht in der Tabelle, endet die Herleitung auf einem leeren Feld. wohl sagt, wie es dann heißt
        var da = st < 8 && h >= 0 && h < 13,
          wohl = da && QLEF.analyse.mehrfach(st, h);
        return { u: p[0], o: p[1], st: st, h: h, art: da ? groesse(st, h) || (wohl ? '???' : '') : '', wohl: wohl };
      }
      leer() {
        this.z = { stufe: -1, hts: -1, ort: null, name: false, art: false, treffer: false, fertig: false };
      }
      zeig() {
        this.stoppe();
        this.lage = this.rechne();
        this.leer();
        var l = this.lage,
          t = [this.T[0]];
        if (l) {
          t = [l.u];
          if (l.art) for (var s = l.u.s + 1; s < l.o.s; s++) t.push(ton(s, 0));
          t.push(l.o);
        }
        return this.setzeNoten(t);
      }
      gezeichnet() {
        this.alle = this.toene;
        var u = this.unterzeile(26);
        this.ziffern =
          this.lage && this.lage.art
            ? u.xs.map((x, i) => el(u.svg, 'text', { x: x, y: 18 }, ROEM[this.lage.st ? i : 0]))
            : [];
        this.k.markiere({ notes: this.marken() });
        this.male();
      }
      marken() {
        return this.T.filter(Boolean).map(t => ({ midi: t.m, name: t.n }));
      }
      markiere() {
        QLEF.sende(this, 'qlef-highlight', { notes: this.marken() });
        this.zahlen();
      }
      // Alles Sichtbare aus dem Stand this.z, damit es auch nach dem Neuzeichnen stimmt
      male() {
        var z = this.z,
          l = this.lage,
          $ = this.$,
          N = this.alle || [],
          art = l && l.art;
        this.beschrifte();
        this.los.disabled = !art;
        $('table').classList.toggle('offen', !!art && !z.fertig);
        if (this.spieler.laeuft) this.los.zeige('halt', 'Stopp');
        else if (z.fertig) this.los.zeige('anfang', 'Noch einmal herleiten');
        else this.los.zeige('vor', 'Herleiten');
        // Solange Stammtöne gezählt werden, fehlen auch in den Noten die Vorzeichen
        $('.erst').classList.toggle('stammtoene', z.ort === 'noten');
        // Zwischentöne erscheinen erst beim Zählen, vorher lassen sie sich auch nicht antippen
        var da = i => !i || i === N.length - 1 || i <= z.stufe;
        this.toene = N.filter((x, i) => da(i));
        N.forEach((x, i) => {
          x.el.classList.toggle('versteckt', !da(i));
          x.el.classList.toggle('zwischen', i > 0 && i < N.length - 1 && da(i) && z.stufe !== i);
          x.kopf.classList.toggle('klingt', z.ort === 'noten' && i === z.stufe);
        });
        this.ziffern.forEach((t, i) => t.classList.toggle('versteckt', i > z.stufe && !z.name));
        [
          ['.erst', 'noten'],
          ['.dann', 'tasten'],
          ['.klavier', 'tasten'],
        ].forEach(q => {
          $(q[0]).classList.toggle('zaehlt', z.ort === q[1]);
          $(q[0]).classList.toggle('ruht', !!z.ort && z.ort !== q[1]);
        });
        this.zeilen.forEach((r, j) =>
          [].forEach.call(r.cells, (c, i) => {
            var sp = z.stufe >= 0 && i === z.stufe + 1,
              re = z.hts >= 0 && j === 13 - z.hts;
            c.classList.toggle('spalte', sp);
            c.classList.toggle('reihe', re);
            c.classList.toggle('treffer', z.treffer && sp && re);
            if (j && j < 14 && i && !groesse(i - 1, 13 - j)) {
              var offen = z.treffer && sp && re;
              c.textContent = offen ? l.art : '';
              this.fraglich(c, offen);
            }
          }),
        );
        $('.erst output').textContent = z.stufe < 0 ? '' : z.name ? STUFEN[l.st] : ROEM[z.stufe];
        $('.dann output').textContent = z.hts < 0 ? '' : z.hts + ' HTS';
        // Beide Wörter stehen schon unsichtbar an ihrem Platz, damit beim Ankommen nichts springt
        var laeuft = this.spieler.laeuft || z.fertig;
        $('.art').textContent = laeuft ? LANG[l.art] || l.art : '';
        $('.name').textContent = laeuft ? STUFEN[l.st] : '';
        $('.art').classList.toggle('da', z.art);
        this.fraglich($('.art'), z.art && !!l.wohl);
        if (!z.treffer) this.hinweis.weg();
        $('.name').classList.toggle('da', z.name && z.flug !== 'name');
        $('.ergebnis').classList.toggle('fertig', z.fertig);
        ['art', 'name'].forEach(n => $('.' + n).setAttribute('aria-hidden', !$('.' + n).classList.contains('da')));
        $('small').textContent =
          l && !art
            ? l.h > 12 || l.st > 7
              ? 'Das ist mehr als eine Oktave. Wähle einen näheren Zielton.'
              : 'So geschrieben klingt ' + l.o.n + ' tiefer als ' + l.u.n + '. Schreibe einen der Töne anders.'
            : !z.fertig
              ? art && !this.spieler.laeuft
                ? 'Weißt du es schon? Tippe das Feld in der Tabelle an.'
                : ''
              : l.wohl
                ? 'Tippe auf ??? für die Erklärung.'
                : l.h === 6
                  ? 'auch Tritonus genannt'
                  : '';
        this.zahlen();
      }
      // Namen auf den Fahnen. Gibt es zwei Schreibweisen, stehen beide im Umschalter, der tiefere Stammton links
      beschrifte() {
        this.$('.tipp span').textContent = this.T[1]
          ? 'Tippe zwei Tasten an: erst Start, dann Ziel.'
          : 'Tippe jetzt die Taste für das Ziel an.';
        this.fahnen.forEach((f, i) => {
          var t = this.T[i],
            a = this.andere(t),
            s = f.querySelector('.schalter'),
            fest = f.querySelector('strong');
          f.classList.toggle('offen', !t);
          fest.hidden = !!a;
          s.hidden = !a;
          fest.textContent = t ? t.n : '?';
          if (!a) return;
          var paar = [t, a].sort((x, y) => x.s - y.s);
          s.style.setProperty('--weg', paar.indexOf(t));
          s.querySelectorAll('span').forEach((x, j) => {
            x.textContent = paar[j].n;
            x.classList.toggle('gilt', paar[j] === t);
          });
          s.title = 'Als ' + a.n + ' schreiben';
          s.setAttribute('aria-label', (i ? 'Ziel ' : 'Start ') + t.n + ', als ' + a.n + ' schreiben');
        });
        this.stelleFahnen();
      }
      // Jede Fahne steht über ihrer Taste. Liegen die Tasten eng, rücken die Fahnen auseinander und die Striche laufen schräg.
      stelleFahnen() {
        var ort = this.$('.fahnen'),
          r = ort.getBoundingClientRect(),
          B = this.fahnen[0].offsetWidth,
          H = this.fahnen[0].offsetHeight,
          L = 10, // Lücke zwischen den Fahnen
          linien = ort.querySelectorAll('line');
        if (!r.width) return;
        var x = this.T.map(t => {
          var k = t && this.k.tasten && this.k.tasten[t.m],
            q = k && k.getBoundingClientRect();
          return q ? q.left + q.width / 2 - r.left : null;
        });
        if (x[0] === null) return;
        // Das offene Ziel wartet neben dem Start
        var mitte = x[1] !== null ? x : [x[0], x[0] + (x[0] + 2 * B + 40 > r.width ? -1 : 1) * (B + 40)],
          li = mitte[1] < mitte[0] ? 1 : 0,
          re = 1 - li,
          p = mitte.map(m => m - B / 2),
          eng = Math.max(0, p[li] + B + L - p[re]) / 2;
        p[li] = Math.max(0, Math.min(r.width - 2 * B - L, p[li] - eng));
        p[re] = Math.min(r.width - B, Math.max(p[li] + B + L, p[re] + eng));
        var linie = (l, a) => ['x1', 'y1', 'x2', 'y2'].forEach((n, i) => l.setAttribute(n, a[i]));
        this.fahnen.forEach((f, i) => {
          f.style.left = p[i] + 'px';
          linien[i + 1].style.display = x[i] === null ? 'none' : '';
          if (x[i] !== null)
            linie(linien[i + 1], [Math.max(p[i] + 6, Math.min(p[i] + B - 6, x[i])), H - 1, x[i], r.height + 4]);
        });
        linie(linien[0], [p[li] + B, H / 2, p[re], H / 2]);
      }
      // Statt herzuleiten das Feld direkt wählen: Das richtige zeigt die Lösung, ein falsches blinkt rot. Mit der Tastatur: Pfeile und Enter
      ratbar(tafel) {
        var feld = (j, i) => j > 0 && j < 14 && i > 0 && this.zeilen[j] && this.zeilen[j].cells[i],
          wahl = e => e.target.closest('td'),
          rate = c => {
            var l = this.lage;
            if (!l || !l.art || this.z.fertig) return;
            if (c === feld(13 - l.h, l.st + 1)) this.loese();
            else this.blinke(c);
          };
        feld(13, 1).tabIndex = 0;
        tafel.addEventListener('click', e => wahl(e) && rate(wahl(e)));
        tafel.addEventListener('keydown', e => {
          var c = wahl(e),
            weg = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
          if (!c) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            rate(c);
          }
          var neu = weg && feld(c.parentNode.rowIndex + weg[0], c.cellIndex + weg[1]);
          if (weg) e.preventDefault();
          if (!neu) return;
          c.tabIndex = -1;
          neu.tabIndex = 0;
          neu.focus();
        });
      }
      blinke(c) {
        var rot = { boxShadow: 'inset 0 0 0 99px var(--falsch)', color: 'var(--papier)', opacity: 1 },
          normal = { boxShadow: 'inset 0 0 0 99px transparent' };
        c.getAnimations().forEach(a => a.id === 'falsch' && a.cancel());
        c.animate(QLEF.ruhig() ? [rot, rot] : [rot, { ...rot, offset: 0.3 }, normal, { ...rot, offset: 0.7 }, normal], {
          id: 'falsch',
          duration: 800,
        });
      }
      // Alles auf einmal zeigen, was die Herleitung nacheinander zeigt, dazu klingen beide Töne
      async loese() {
        var l = this.lage;
        this.beginne();
        this.z = { stufe: l.st, hts: l.h, ort: null, name: true, art: true, treffer: true, fertig: true };
        this.male();
        await this.zusammen(l);
      }
      async zusammen(l) {
        this.tasten([l.u.m, l.o.m]);
        QLEF.klang.ton([l.u.m, l.o.m], 1500);
        await this.warte(1500);
        this.stoppe();
      }
      // „???“ in Tabelle und Ergebnis erklärt sich beim Darüberfahren, Antippen oder mit Enter
      fraglich(x, an) {
        x.classList.toggle('frage', an);
        if (an) {
          x.setAttribute('aria-label', 'Unbekannte Größe, Erklärung zeigen');
        } else x.removeAttribute('aria-label');
        if (x.matches('td')) return; // Felder der Tabelle erreicht man schon mit den Pfeiltasten
        if (an) {
          x.tabIndex = 0;
          x.setAttribute('role', 'button');
        } else ['tabindex', 'role'].forEach(n => x.removeAttribute(n));
      }
      erklaere() {
        var w = this.shadowRoot,
          p = document.createElement('div'),
          frage = e => e.target.closest && e.target.closest('.frage'),
          fest = false; // angetippt: bleibt offen, bis man woanders hintippt
        p.innerHTML = '<div class="erklaerung" role="status"></div>';
        w.append(p);
        this.hinweis = QLEF.auswahl(p);
        var zeige = x => {
          var l = this.lage,
            g = l.wohl,
            n = Math.abs(l.h - g.h),
            b = document.createElement('b');
          b.textContent = 'Wohl eine ' + g.name + ' ' + STUFEN[l.st];
          p.firstChild.replaceChildren(
            b,
            'Bei der ' +
              STUFEN[l.st] +
              ' ist das nächste beschriftete Feld „' +
              g.nah +
              '“ mit ' +
              g.h +
              ' HTS. ' +
              'Hier ' +
              (n > 1 ? 'sind' : 'ist') +
              ' es ' +
              n +
              ' HTS ' +
              (l.h < g.h ? 'weniger' : 'mehr') +
              ', also ' +
              g.name.replace(/e$/, '') +
              '.',
          );
          this.hinweis.zeige(x);
        };
        var weg = () => {
          fest = false;
          this.hinweis.weg();
        };
        w.addEventListener('pointerover', e => {
          if (e.pointerType === 'mouse' && frage(e)) zeige(frage(e));
        });
        w.addEventListener('pointerout', e => {
          if (e.pointerType === 'mouse' && frage(e) && !fest) weg();
        });
        w.addEventListener('click', e => {
          if (!frage(e)) return;
          fest = true;
          zeige(frage(e));
        });
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape') weg();
          if (!frage(e) || (e.key !== 'Enter' && e.key !== ' ')) return;
          e.preventDefault();
          fest = true;
          zeige(frage(e));
        });
        document.addEventListener('pointerdown', e => {
          if (!e.composedPath().some(x => x === p || (x.classList && x.classList.contains('frage')))) weg();
        });
      }
      // Gezählte HTS auf der Klaviatur, vom unteren Ton an
      zahlen() {
        var z = this.z,
          l = this.lage;
        if (this.k.zaehle) this.k.zaehle(l && z.hts >= 0 ? { von: l.u.m, zahl: z.hts, gesamt: z.treffer } : null);
      }
      // Endet nie, wenn inzwischen angehalten wurde
      warte(ms) {
        return new Promise(ja => {
          this.wecker = setTimeout(ja, ms);
        });
      }
      tasten(l) {
        QLEF.sende(this, 'qlef-sound', { notes: l });
      }
      // Ablauf beginnen: stoppe() beendet ihn, ebenso ein anderes Beispiel, das zu spielen anfängt. ende() räumt auf.
      beginne(ende) {
        QLEF.klang.stopp();
        this.stoppe();
        var andere = e => {
          if (e.target !== this && e.target.spieler && e.target.spieler.laeuft && e.detail.notes.length) this.stoppe();
        };
        document.addEventListener('qlef-sound', andere);
        this.spieler.beginne(() => {
          clearTimeout(this.wecker);
          document.removeEventListener('qlef-sound', andere);
          this.shadowRoot.querySelectorAll('.flug').forEach(f => f.remove());
          this.tasten([]);
          if (ende) ende();
          this.male();
        });
      }
      leiteHer(von, bis) {
        var t = [lies(von), lies(bis)];
        if (!t[0] || !t[1]) return this.melde('„' + von + ' ' + bis + '“ sind keine Töne.');
        this.T = t;
        this.dran = 0;
        return this.zeig().then(ok => {
          if (ok) return this.herleiten();
        });
      }
      async herleiten() {
        var l = this.lage,
          z,
          i,
          $ = this.$;
        if (!l || !l.art || !this.alle) return;
        this.leer();
        z = this.z;
        this.beginne(() => {
          if (!z.fertig) this.leer();
        });
        this.scrollIntoView({ block: 'nearest', behavior: QLEF.ruhig() ? 'auto' : 'smooth' });
        z.ort = 'noten';
        for (i = 0; i <= l.st; i++) {
          z.stufe = i;
          this.male();
          QLEF.klang.ton(ton(l.u.s + i, 0).m, STUFE_MS); // nur Stammtöne, auch Start und Ziel ohne Vorzeichen
          await this.warte(STUFE_MS);
        }
        z.name = true;
        z.flug = 'name';
        this.male();
        await this.fliege(this.zeilen[0].cells[l.st + 1], $('.name'));
        z.flug = '';
        this.male();
        await this.warte(PAUSE);
        z.ort = 'tasten';
        for (i = 0; i <= l.h; i++) {
          z.hts = i;
          this.male();
          this.tasten([l.u.m + i]);
          QLEF.klang.ton(l.u.m + i, HTS_MS);
          await this.warte(HTS_MS);
        }
        this.tasten([]);
        await this.warte(PAUSE - HTS_MS);
        z.ort = null;
        z.treffer = true;
        this.male();
        await this.warte(PAUSE);
        await this.fliege(this.zeilen[13 - l.h].cells[l.st + 1], $('.art'));
        z.art = z.fertig = true;
        this.male();
        await this.zusammen(l);
      }
      // Ein Wort fliegt aus der Tabelle an seinen Platz im Ergebniskasten
      fliege(zelle, ziel) {
        if (QLEF.ruhig()) return;
        var a = zelle.getBoundingClientRect(),
          b = ziel.getBoundingClientRect(),
          f = document.createElement('span'),
          x = a.left + a.width / 2 - b.left - b.width / 2,
          y = a.top + a.height / 2 - b.top - b.height / 2;
        f.className = 'flug ' + ziel.className;
        f.textContent = ziel.textContent;
        f.setAttribute('aria-hidden', 'true');
        f.style.left = b.left + 'px';
        f.style.top = b.top + 'px';
        this.shadowRoot.appendChild(f);
        return new Promise(ja => {
          f.animate(
            [
              { transform: 'translate(' + x + 'px,' + y + 'px) scale(.6)' },
              { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.25)', offset: 0.25 },
              { transform: 'translate(' + x * 0.45 + 'px,' + (y * 0.45 - 30) + 'px) scale(1.35)', offset: 0.65 },
              { transform: 'none' },
            ],
            { duration: FLUG_MS, easing: 'ease-in-out', fill: 'both' },
          ).onfinish = () => {
            // stoppe() hat das Wort schon entfernt: dann geht auch der Ablauf nicht weiter
            if (!f.isConnected) return;
            f.remove();
            ja();
          };
        });
      }
    },
  );

  // ---------- Modi-Rad ----------
  // S Schritte in Halbtönen, W Merksatz, M Namen der Modi, K Kurznamen für die Radmitte, T Erklärungen, G Grundton
  var SKALEN = {
    'kirche': {
      G: 'A♭',
      S: QLEF.analyse.FAMILIEN.kirche.schritte,
      W: ['Gustav', 'Gans', 'hat', 'ganz', 'goldenes', 'gelocktes', 'Haar'],
      M: QLEF.analyse.FAMILIEN.kirche.modi,
      T: [
        'Entspricht der Dur-Tonleiter.',
        'Wie natürlich Moll, aber mit großer 6.',
        'Wie natürlich Moll, aber mit kleiner 2.',
        'Wie Dur, aber mit übermäßiger 4.',
        'Wie Dur, aber mit kleiner 7.',
        'Entspricht der natürlichen Moll-Tonleiter.',
        'Wie natürlich Moll, aber mit kleiner 2 und verminderter 5.',
      ],
    },
    'harmonisch-moll': {
      G: 'F',
      S: QLEF.analyse.FAMILIEN['harmonisch-moll'].schritte,
      W: ['Gierige', 'Hamster', 'genießen', 'ganze', 'Haselnüsse', 'übermäßig', 'hastig'],
      M: QLEF.analyse.FAMILIEN['harmonisch-moll'].modi,
      K: ['harm. Moll', 'Lokrisch ♮6', 'Ionisch ♯5', 'Dorisch ♯4', 'Phryg.-Dom.', 'Lydisch ♯2', 'Ultralokrisch'],
      T: [
        'Wie natürlich Moll, aber mit großer 7.',
        'Wie Lokrisch, aber mit großer 6.',
        'Wie Ionisch (Dur), aber mit übermäßiger 5.',
        'Wie Dorisch, aber mit übermäßiger 4.',
        'Wie Phrygisch, aber mit großer 3.',
        'Wie Lydisch, aber mit übermäßiger 2.',
        'Wie Lokrisch, aber mit verminderter 4 und verminderter 7.',
      ],
    },
  };
  // Zeichen für 1 bis 3 Halbtöne im Rad
  var FORM = { 1: 'M-17 -126L0 -106L17 -126', 2: 'M-17 -124V-108H17V-124', 3: 'M-19 -126C-19 -100 19 -100 19 -126' },
    WINKEL = 360 / 7;
  var STIL_MODI =
    'p{margin:0}' +
    '.radfeld{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:16px 36px;align-items:center;margin-bottom:12px}' +
    '.rad{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;border-radius:8px}.rad.zieht{cursor:grabbing}.rad svg{display:block;width:100%;height:auto;overflow:visible}.rad:focus-visible{outline:3px solid var(--akzent);outline-offset:4px}' +
    '.rad text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:21px}.flaeche{fill:currentColor;fill-opacity:.07;stroke:currentColor;stroke-opacity:.45;stroke-width:1.5}.ht .flaeche{fill:var(--qlef-stufe-flaeche,var(--marke));fill-opacity:.45}.ues .flaeche{fill:var(--hts);fill-opacity:.25}' +
    '.vorn .flaeche{stroke:var(--klang);stroke-width:5;stroke-opacity:1}.mark{fill:none;stroke:currentColor;stroke-width:3;stroke-linejoin:round}' +
    '.rad circle{fill:var(--papier);stroke:currentColor;stroke-width:2}.rad .rand text{font-size:16px}.rand.start circle{fill:var(--aktiv);stroke:none}.rand.start text{fill:var(--aktiv-schrift)}' +
    '.zeiger{fill:var(--klang)}.rad .n1{font-family:var(--titelschrift);font-size:42px;font-weight:800}.rad .n2{font-size:22px}' +
    '.titel{font-family:var(--titelschrift);font-size:32px;font-weight:800;line-height:1.2}.satz{font-size:19px;font-weight:700;margin:4px 0}.satz .ht{color:var(--stufe)}.satz .ues{color:var(--hts)}' +
    'fieldset{border:0;padding:0;margin:14px 0 0}legend{padding:0;font-weight:700}label{display:flex;gap:9px;align-items:center;padding:4px 0;cursor:pointer}input{accent-color:var(--klang);width:18px;height:18px;margin:0}' +
    '.unter{display:block}.unter text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:15px}.unter .kurz{font-size:13px;font-weight:400}.schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}' +
    '.unter .ht text{fill:var(--stufe)}.unter .ht path{stroke:var(--stufe);stroke-width:3}.unter .ues text{fill:var(--hts)}.unter .ues path{stroke:var(--hts);stroke-width:3}.unter .an text{fill:var(--akzent)}.unter .an path{stroke:var(--akzent);stroke-width:4}' +
    '.laeuft .vf-stavenote,.laeuft .vf-ledgers,.laeuft .fest,.noten:not(.laeuft) .band{visibility:hidden}' +
    '@media(max-width:760px){.radfeld{grid-template-columns:minmax(0,1fr)}.rad{max-width:380px;width:100%;margin:0 auto}}';
  // As, Es, Des, Fis; B♭ und H bleiben
  function deutsch(n) {
    var l = n[0],
      z = n.slice(1);
    return !z || l === 'B'
      ? n
      : l + (z[0] === '♯' ? 'is'.repeat(z.length) : ('AE'.indexOf(l) < 0 ? 'es' : 's') + 'es'.repeat(z.length - 1));
  }
  // Schrittzeichen und Merksatz unter einer Notenzeile: xs Notenköpfe, stufen in Halbtönen
  function klammern(s, xs, y, stufen, worte, laenge) {
    var eng = Math.min.apply(
        null,
        worte.map((w, i) => (xs[i + 1] - xs[i]) / ((laenge || w.length) * 0.6)),
      ),
      gross = Math.max(8, Math.min(15, eng)); // kleiner, wenn die Wörter sonst zusammenstoßen
    return stufen.map((v, i) => {
      var a = xs[i] + 5,
        c = xs[i + 1] - 5,
        g = el(s, 'g', { 'class': 'schritt ' + QLEF.SCHRITTE[v].klasse });
      el(g, 'path', {
        d:
          v === 1
            ? 'M' + a + ' ' + y + 'L' + (a + c) / 2 + ' ' + (y + 15) + 'L' + c + ' ' + y
            : v === 3
              ? 'M' + a + ' ' + y + 'C' + a + ' ' + (y + 20) + ' ' + c + ' ' + (y + 20) + ' ' + c + ' ' + y
              : 'M' + a + ' ' + y + 'v13H' + c + 'v-13',
      });
      el(g, 'text', { x: (a + c) / 2, y: y + 34, style: 'font-size:' + gross + 'px' }, worte[i]);
      el(g, 'text', { x: (a + c) / 2, y: y + 51, 'class': 'kurz' }, QLEF.SCHRITTE[v].kurz);
      return g;
    });
  }

  // Notenkopf und Vorzeichen als Zeichen für das laufende Band, einmal pro Seite von OSMD gezeichnet: {kopf, '-2' … '2'}, Mitte des Notenkopfs bei 0/0
  var zeichen;
  function holeZeichen() {
    return (zeichen =
      zeichen ||
      QLEF.skript('lib/opensheetmusicdisplay.min.js')
        .then(() => {
          var d = document.body.appendChild(document.createElement('div'));
          d.style.cssText = 'position:absolute;left:-9999px;top:0;width:800px;visibility:hidden';
          var o = new opensheetmusicdisplay.OpenSheetMusicDisplay(d, {
            autoResize: false,
            backend: 'svg',
            drawTitle: false,
            drawPartNames: false,
            defaultColorMusic: 'currentColor',
          });
          return o
            .load(xml([-2, -1, 0, 1, 2].map((v, i) => ton(31 + i, v))))
            .then(() => {
              o.render();
              var z = {};
              // Fünf verschiedene Stammtöne, sonst stünde vor dem dritten ein Auflösungszeichen
              d.querySelectorAll('.vf-stavenote').forEach((n, i) => {
                var k = n.querySelector('.vf-notehead'),
                  b = k.getBBox(),
                  g = QLEF.neuSvg('g');
                g.setAttribute('transform', 'translate(' + -(b.x + b.width / 2) + ' ' + -(b.y + b.height / 2) + ')');
                var kopf = g.cloneNode();
                kopf.appendChild(k.cloneNode());
                z.kopf = kopf;
                n.querySelectorAll('.vf-modifiers path').forEach(q => g.appendChild(q.cloneNode()));
                z[i - 2] = g;
              });
              return z;
            })
            .finally(() => d.remove());
        })
        .catch(e => {
          console.error('Noten:', e);
          return null;
        }));
  }
  var NOTEN_HOEHE = 100,
    STILL = 1e-4; // Platz für den tiefsten Startton A3; Abweichung vom ganzen Schritt, die noch als Stillstand gilt

  customElements.define(
    'qlef-modi',
    class extends Erkunden {
      // Die Tonleiter des Rads gehört immer auf die Klaviatur, sie braucht kein tonvorrat
      get zeigtTonvorrat() {
        return true;
      }
      hole() {
        return holeZeichen().then(z => {
          this.zeichen = z;
          return super.hole();
        });
      }
      aufbau() {
        var A = (this.q = Object.assign({}, SKALEN[this.getAttribute('skala')] || SKALEN.kirche)),
          g = this.tonAus('grundton', A.G, '4'),
          w = (this.getAttribute('merksatz') || '').trim().split(/\s+/);
        if (w.length === 7) A.W = w;
        // Die sieben Töne ab Grundton, ohne Oktave
        this.stamm = [g];
        for (var i = 0; i < 6; i++) {
          var t = this.stamm[i],
            nat = ton(t.s + 1, 0);
          this.stamm.push(ton(t.s + 1, t.m + A.S[i] - nat.m));
        }
        var box = document.createElement('div');
        box.innerHTML =
          '<style>' +
          STIL_MODI +
          '</style><div class="radfeld"><div class="rad" tabindex="0" role="slider" aria-label="Merksatz-Rad" aria-valuemin="1" aria-valuemax="7"></div>' +
          '<div class="info"><p class="titel"></p><p class="satz"></p><p class="text"></p><fieldset><legend>Vergleich</legend><label><input type="radio" name="art" value="toene">Gleiche Töne: der Startton wandert</label>' +
          '<label><input type="radio" name="art" value="startton">Gleicher Startton: immer ab ' +
          deutsch(g.n) +
          '</label></fieldset></div></div>';
        this.shadowRoot.insertBefore(box, this.kopf);
        var $ = (this.$ = q => box.querySelector(q));
        $('.text').after(this.leiste);
        this.gleich = this.getAttribute('vergleich') === 'startton';
        $('input[value=' + (this.gleich ? 'startton' : 'toene') + ']').checked = true;
        box.querySelectorAll('input').forEach(r =>
          r.addEventListener('change', () => {
            this.halte();
            this.gleich = r.value === 'startton';
            this.zeig(true);
            this.raste();
          }),
        );
        this.eine = this.playknopf('Tonleiter abspielen', () => {
          if (this.spieler.laeuft && !this.lauf) return this.halte();
          this.halte();
          this.eine.zeige(true);
          var start = (this.start = {});
          this.raste()
            .then(() => this.steht)
            .then(() => {
              if (this.start === start) {
                this.markiere();
                this.spiele(null, () => this.beschrifte());
              }
            });
        });
        this.alleSieben = this.knopf('Alle sieben durchlaufen', () => {
          if (this.lauf) return this.halte();
          this.halte();
          this.lauf = {};
          this.beschrifte();
          this.weiter(0, this.lauf);
        });
        this.knopf('Ein Wort zurück', () => {
          this.halte();
          this.zu((this.m + 6) % 7);
        });
        this.knopf('Ein Wort weiter', () => {
          this.halte();
          this.zu((this.m + 1) % 7);
        });
        var name = (this.getAttribute('modus') || '').toLowerCase();
        this.m = Math.max(
          0,
          A.M.findIndex(x => x.toLowerCase() === name),
        );
        this.baueRad();
        this.drehe(-this.m * WINKEL);
      }
      // Acht Töne des Modus m; tiefer Start bei A und H, damit alles in die Notenzeile passt
      leiter(m) {
        if (m === undefined) m = this.m;
        var a = this.stamm[this.gleich ? 0 : m],
          l = a.s % 7,
          t = [ton(7 * (l >= 5 ? 3 : 4) + l, a.v)];
        for (var i = 0; i < 7; i++) {
          var x = t[i],
            nat = ton(x.s + 1, 0);
          t.push(ton(x.s + 1, x.m + this.q.S[(m + i) % 7] - nat.m));
        }
        return t;
      }
      get titel() {
        return deutsch(this.stamm[this.gleich ? 0 : this.m].n) + '-' + this.q.M[this.m];
      }
      get zustand() {
        return this.m + ',' + this.gleich;
      }
      vorschlag() {
        return (
          this.titel +
          ': ' +
          this.leiter()
            .map(t => t.n)
            .join(' ') +
          '. ' +
          this.q.T[this.m].replace(/\.$/, '')
        );
      }
      // Beschriftung sofort, bis zum Stillstand läuft das Band. Fertige Noten erst, wenn das Rad kurz ruht. steht verspricht sie.
      zeig(melden) {
        this.beschrifteRad();
        return (this.steht = new Promise(ja => {
          this.offen = () => {
            this.offen = null;
            this.setzeNoten(this.leiter()).then(ok => {
              if (ok && melden) this.markiere();
              ja(ok);
            });
          };
          this.warteRuhe(melden ? 70 : 0);
        }));
      }
      warteRuhe(ms) {
        clearTimeout(this.gleichNoten);
        this.gleichNoten = setTimeout(() => {
          if (this.offen) this.offen();
        }, ms);
      }
      gezeichnet() {
        var svg = this.feld.querySelector('svg'),
          v = svg.viewBox.baseVal.width,
          z = svg.getBoundingClientRect().width / v || 1,
          sys = svg.querySelector('.vf-stave').getBBox();
        // Immer dieselben Plätze für die acht Noten, damit Band und fertige Noten genau aufeinander liegen
        var x0 = sys.x + 63,
          dx = (sys.x + sys.width - x0) / 7.6,
          B = (this.band = {
            x0: x0,
            dx: dx,
            rechts: sys.x + sys.width,
            unten: sys.y + sys.height,
            z: z,
            noten: {},
            klammern: {},
          });
        this.toene.forEach((x, i) => {
          var k = x.kopf.getBBox(),
            weg = 'translate(' + (x0 + i * dx - k.x - k.width / 2) + ' 0)',
            h = svg.getElementById(x.el.id + 'ledgers');
          x.el.setAttribute('transform', weg);
          if (h) h.setAttribute('transform', weg);
        });
        svg.parentNode.style.height = NOTEN_HOEHE * z + 'px';
        svg.style.overflow = 'visible';
        B.g = el(svg, 'g', { 'class': 'band' });
        B.hilfe = [0, 1, 2].map(() => el(B.g, 'g', {}));
        var u = this.unterzeile(92),
          t = this.toene,
          fest = el(u.svg, 'g', { 'class': 'fest' }),
          stufen = t.slice(1).map((x, i) => x.m - t[i].m);
        B.u = el(u.svg, 'g', { 'class': 'band' });
        B.xs = u.xs;
        B.passt = this.leiter().every((x, i) => t[i] && x.m === t[i].m && x.n === t[i].name);
        this.klammer = null;
        if (B.passt) {
          t.forEach((x, i) => el(fest, 'text', { x: u.xs[i], y: 16 }, x.name));
          this.klammer = klammern(
            fest,
            u.xs,
            28,
            stufen,
            stufen.map((x, i) => this.q.W[(this.m + i) % 7]),
          );
        }
        this.schiebe();
      }

      // ---------- Laufendes Band ----------
      // Spalte j zählt ohne Ende weiter, j=0 ist der erste Ton des ersten Modus. p ist die Spalte ganz links, beim Drehen auch dazwischen.
      // Gleiche Töne: Die Noten wandern mit. Gleicher Startton: Die Köpfe bleiben, nur Vorzeichen und Schritte wechseln.
      schiebe() {
        var B = this.band;
        if (!B) return;
        var p = -this.rot / WINKEL,
          still = Math.abs(p - Math.round(p)) < STILL;
        if (still || QLEF.ruhig()) p = Math.round(p);
        var laeuft =
          !!this.zeichen &&
          !(still && B.passt && this.leiter().every((x, i) => x.m === this.toene[i].m && x.n === this.toene[i].name));
        this.feld.classList.toggle('laeuft', laeuft);
        if (!laeuft) return;
        var a = Math.floor(p),
          f = p - a,
          mod = j => ((j % 7) + 7) % 7,
          L = this.leiter(mod(a)),
          N = this.leiter(mod(a + 1)),
          da = {},
          ka = {},
          hilfe = [];
        var sicht = (x, links, rechts) =>
          Math.max(0, x < 0 ? 1 + x / links : x > 7 * B.dx ? 1 - (x - 7 * B.dx) / rechts : 1);
        var setze = (o, x, y, s) => {
          o.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
          o.setAttribute('opacity', s);
        };
        var note = (id, t, x, s, deckt, name) => {
          // Feste Köpfe: Vorzeichen und Name blenden über, der Kopf bleibt voll sichtbar
          var n = B.noten[id];
          if (!n) {
            n = B.noten[id] = { g: el(B.g, 'g', {}), t: el(B.u, 'text', { y: 16 }, t.n) };
            n.g.appendChild(this.zeichen.kopf.cloneNode(true));
            n.v = n.g.appendChild(this.zeichen[t.v].cloneNode(true));
          }
          var y = B.unten - 5 * (t.s - 30);
          da[id] = 1;
          setze(n.g, x, y, s);
          n.v.setAttribute('opacity', deckt);
          n.t.setAttribute('x', x * B.z);
          n.t.setAttribute('opacity', name === undefined ? s * deckt : name);
          [B.unten + 10, B.unten + 20, B.unten - 50].forEach((h, i) => {
            if (s > 0 && (i < 2 ? y > h - 2.5 : y < h + 2.5)) hilfe.push([i, x, h, s]);
          });
        };
        if (this.gleich)
          L.forEach((t, k) => {
            var gleich = t.v === N[k].v;
            note(k + '/' + t.v, t, B.x0 + k * B.dx, 1, gleich ? 1 : Math.max(0, 1 - 2 * f));
            if (!gleich) note(k + '/' + N[k].v, N[k], B.x0 + k * B.dx, 1, Math.max(0, 2 * f - 1));
          });
        else {
          // Die Leiter steigt endlos, die Notenzeile nicht: Wo der Startton eine Oktave tiefer weitergeht, blendet in der Mitte dieses Schritts die tiefere Oktave über die höhere.
          // Kein Rutschen, sonst sähe es unterwegs nach anderen Tonhöhen aus.
          var sprung = N[0].s - L[1].s,
            q0 = Math.min(1, Math.max(0, 2 * f - 0.5)),
            blende = sprung ? q0 * q0 * (3 - 2 * q0) : 0;
          for (var j = a - 1; j <= a + 9; j++) {
            var x = (j - p) * B.dx,
              s = sicht(x, 24, Math.max(8, B.rechts - B.x0 - 7 * B.dx - 10));
            if (!s) continue;
            var k = j - a,
              t = k < 0 ? L[6] : k > 7 ? L[k - 7] : L[k],
              o = k < 0 ? -7 : k > 7 ? 7 : 0;
            if (blende < 1) note(j, { s: t.s + o, v: t.v, n: t.n }, B.x0 + x, s * (1 - blende), 1, s);
            if (blende > 0)
              note(j + '/tief', { s: t.s + o + sprung, v: t.v, n: t.n }, B.x0 + x, s * blende, 1, blende < 1 ? 0 : s);
          }
        }
        // Klammern und Merksatz laufen immer mit
        for (var i = a - 1; i <= a + 7; i++) {
          var kx = (i - p) * B.dx,
            q = B.klammern[i],
            ks = Math.max(0, kx < 0 ? 1 + kx / (0.6 * B.dx) : kx > 6 * B.dx ? 1 - (kx - 6 * B.dx) / (0.6 * B.dx) : 1);
          if (!ks) continue;
          // Schriftgröße nach dem längsten Wort, wie bei den fertigen Noten
          if (!q)
            q = B.klammern[i] = klammern(
              B.u,
              [0, B.dx * B.z],
              28,
              [this.q.S[mod(i)]],
              [this.q.W[mod(i)]],
              Math.max.apply(
                null,
                this.q.W.map(w => w.length),
              ),
            )[0];
          ka[i] = 1;
          setze(q, (B.x0 + kx) * B.z, 0, ks);
        }
        [
          [B.noten, da],
          [B.klammern, ka],
        ].forEach(l => {
          for (var id in l[0])
            if (!l[1][id]) {
              var n = l[0][id];
              if (n.t) {
                n.t.remove();
                n.g.remove();
              } else n.remove();
              delete l[0][id];
            }
        });
        B.hilfe.forEach((g, i) => {
          var h = hilfe.filter(q => q[0] === i);
          while (g.childNodes.length > h.length) g.lastChild.remove();
          h.forEach((q, n) => {
            var l = g.childNodes[n] || el(g, 'path', { fill: 'none', stroke: 'currentColor' });
            l.setAttribute('d', 'M' + (q[1] - 11.7) + ' ' + q[2] + 'h23.4');
            l.setAttribute('opacity', q[3]);
          });
        });
      }
      // Steht das Rad zwischen zwei Wörtern, dreht es zum näheren
      raste() {
        return Math.abs(this.rot / WINKEL - Math.round(this.rot / WINKEL)) < STILL
          ? Promise.resolve()
          : this.zu(this.m);
      }
      klingt(l) {
        super.klingt(l);
        var k = this.toene.indexOf(l[0]);
        if (k === 7) this.letzter = performance.now();
        (this.klammer || []).forEach((z, i) => z.classList.toggle('an', i === k - 1));
      }

      // ---------- Rad ----------
      baueRad() {
        var svg = (this.svg = el(this.$('.rad'), 'svg', { viewBox: '-232 -246 464 478', 'aria-hidden': 'true' })),
          d = (this.dreh = el(svg, 'g', {})),
          G = WINKEL;
        function pol(r, g) {
          var a = (g * Math.PI) / 180;
          return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
        }
        this.q.W.forEach((wort, i) => {
          var h = this.q.S[i],
            g = el(d, 'g', {
              transform: 'rotate(' + i * G + ')',
              'class': 'feld ' + QLEF.SCHRITTE[h].klasse,
              'data-i': i,
            });
          el(g, 'path', {
            'class': 'flaeche',
            d:
              'M' +
              pol(84, -G / 2) +
              'L' +
              pol(200, -G / 2) +
              'A200 200 0 0 1 ' +
              pol(200, G / 2) +
              'L' +
              pol(84, G / 2) +
              'A84 84 0 0 0 ' +
              pol(84, -G / 2) +
              'Z',
          });
          el(g, 'path', {
            id: 'bogen' + i,
            fill: 'none',
            d: 'M' + pol(150, -G / 2) + 'A150 150 0 0 1 ' + pol(150, G / 2),
          });
          el(el(g, 'text', {}), 'textPath', { href: '#bogen' + i, startOffset: '50%' }, wort);
          el(g, 'path', { 'class': 'mark', d: FORM[h] });
        });
        this.rand = this.q.W.map((x, i) => {
          var g = el(d, 'g', { 'class': 'rand' });
          el(g, 'circle', { r: 18 });
          return { g: g, t: el(g, 'text', { y: 6 }), w: (i - 0.5) * G };
        });
        el(svg, 'path', { 'class': 'zeiger', d: 'M-15 -244H15L0 -212Z' });
        el(svg, 'circle', { r: 82 });
        this.n1 = el(svg, 'text', { y: -4, 'class': 'n1' });
        this.n2 = el(svg, 'text', { y: 26, 'class': 'n2' });
        var rad = this.$('.rad'),
          zug = null,
          winkel = e => {
            var r = svg.getBoundingClientRect();
            return (
              (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + (r.height * 246) / 478))) * 180) /
              Math.PI
            );
          };
        // Drehen mit Maus oder Finger, mit Schwung
        rad.addEventListener('pointerdown', e => {
          if (e.button) return;
          this.halte();
          var f = e.target.closest('.feld');
          rad.setPointerCapture(e.pointerId);
          zug = { w: winkel(e), t: e.timeStamp, v: 0, weg: 0, feld: f };
          rad.classList.add('zieht');
        });
        rad.addEventListener('pointermove', e => {
          if (!zug) return;
          var a = winkel(e),
            x = ((((a - zug.w) % 360) + 540) % 360) - 180,
            dt = Math.max(1, e.timeStamp - zug.t);
          zug.v = 0.6 * zug.v + (0.4 * x) / dt;
          zug.w = a;
          zug.t = e.timeStamp;
          zug.weg += Math.abs(x);
          this.drehe(this.rot + x);
        });
        var los = e => {
          if (!zug) return;
          var z = zug;
          zug = null;
          rad.classList.remove('zieht');
          if (z.weg < 4 && e.type === 'pointerup' && z.feld) return this.zu(+z.feld.dataset.i);
          var v = e.timeStamp - z.t > 80 ? 0 : Math.max(-2, Math.min(2, z.v)),
            ziel = Math.round((this.rot + v * 420) / G) * G;
          this.fahre(ziel, Math.max(260, Math.min(2200, Math.abs(ziel - this.rot) * 4)));
        };
        rad.addEventListener('pointerup', los);
        rad.addEventListener('pointercancel', los);
        rad.addEventListener('keydown', e => {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          this.halte();
          this.zu((this.m + d + 7) % 7);
        });
      }
      beschrifteRad() {
        var q = this.q,
          m = this.m,
          t = this.leiter(),
          $ = this.$;
        this.n1.textContent = deutsch(t[0].n);
        this.n2.textContent = (q.K || q.M)[m];
        $('.titel').textContent = this.titel;
        $('.text').textContent = q.T[m];
        var o = $('.satz');
        o.textContent = '';
        for (var i = 0; i < 7; i++) {
          var j = (m + i) % 7,
            x = document.createElement('span');
          x.className = QLEF.SCHRITTE[q.S[j]].klasse;
          x.textContent = q.W[j];
          o.append(x, ' ');
        }
        this.rand.forEach((r, i) => {
          var k = (i - m + 7) % 7;
          r.t.textContent = t[k].n;
          r.g.classList.toggle('start', !k);
        });
        this.dreh.querySelectorAll('.feld').forEach((f, i) => f.classList.toggle('vorn', i === m));
        $('.rad').setAttribute('aria-valuenow', m + 1);
        $('.rad').setAttribute('aria-valuetext', q.W[m] + ': ' + this.titel);
      }
      drehe(r) {
        this.rot = r;
        this.dreh.setAttribute('transform', 'rotate(' + r + ')');
        this.rand.forEach(q => {
          var a = (q.w * Math.PI) / 180;
          q.g.setAttribute(
            'transform',
            'translate(' + 200 * Math.sin(a) + ' ' + -200 * Math.cos(a) + ') rotate(' + -r + ')',
          );
        });
        var i = ((Math.round(-r / WINKEL) % 7) + 7) % 7;
        if (i !== this.m) {
          this.m = i;
          this.zeig(true);
        } else if (this.offen) this.warteRuhe(70);
        this.schiebe();
      }
      // Hält die laufende Drehung an, fahre() setzt sie ein
      halteRad() {}
      fahre(ziel, ms) {
        var a = this.rot;
        this.halteRad();
        return new Promise(ja => {
          // Ohne sanften Start: Beim Loslassen dreht sich das Rad schon
          this.halteRad = QLEF.bewege(
            QLEF.ruhig() ? 1 : ms,
            p => this.drehe(a + (ziel - a) * p),
            ja,
            x => 1 - Math.pow(1 - x, 3),
          );
        });
      }
      zu(i) {
        var d = ((((-i * WINKEL - this.rot) % 360) + 540) % 360) - 180;
        return this.fahre(Math.round((this.rot + d) / WINKEL) * WINKEL, Math.max(260, Math.abs(d) * 5));
      }

      // ---------- Abspielen ----------
      halte() {
        this.lauf = this.start = null;
        clearTimeout(this.pause);
        this.halteRad();
        this.stoppe();
        this.beschrifte();
      }
      beschrifte() {
        this.eine.zeige(this.spieler.laeuft && !this.lauf);
        this.alleSieben.textContent = this.lauf ? 'Stopp' : 'Alle sieben durchlaufen';
      }
      // Alle Modi nacheinander; lauf unterscheidet diesen Durchgang von einem späteren
      async weiter(i, lauf) {
        await this.zu(i);
        await this.steht;
        if (this.lauf !== lauf) return;
        this.pause = setTimeout(() => {
          this.letzter = 0;
          this.markiere();
          this.spiele(null, () => {
            if (this.lauf !== lauf) return;
            // Bis zum Schluss geklungen? Sonst wurde angehalten, hier oder durch ein anderes Beispiel.
            var ganz = this.letzter && performance.now() - this.letzter > (0.8 * 240000) / this.tempo;
            if (ganz && i < 6) this.weiter(i + 1, lauf);
            else {
              this.lauf = null;
              this.beschrifte();
            }
          });
        }, 350);
      }
      disconnectedCallback() {
        if (this.eine) this.halte();
      }
    },
  );
})();
