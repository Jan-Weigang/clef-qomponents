// Bauteil Instrumente: Welcher Ton klingt womit und wie laut? Jede Aufgabe mit Noten hat es als this.instrumente, die Klaviatur auch.
//   klang="flöte"                 alles mit diesem Klang: klavier, flöte oder rhodes (Liste in core/sound.js)
//   klang="flöte, rhodes 60"      Notenzeile 1, 2 und so weiter, die letzte Angabe gilt für alle übrigen. Beim Harmonisieren: Melodie, dann Akkorde. Die Zahl ist die Lautstärke in Prozent
//   klang-wahl                    Reglerknopf links neben dem Abspielen: Lernende ändern Klang und Lautstärke selbst, bis die Seite neu lädt
// Ohne klang gilt standardklang der Aufgabe, sonst das Klavier. Eine Aufgabe sagt bei Bedarf noch:
//   get standardklang             wie das Attribut
//   get klangteile                Namen der Teile, die sich einzeln einstellen lassen
//   klangteil(ton)                Nummer des Teils, zu dem ein Eintrag aus this.toene gehört
// Wer Töne spielt, nimmt:
//   this.instrumente.belege(folge)  gibt jedem Ton einer Folge seinen klang, this.spieler.spiele() macht das selbst
//   this.instrumente.ton(liste,ms)  wie QLEF.klang.ton, mit Tonhöhen oder Einträgen aus this.toene
//   this.instrumente.teil(0)        der Klang eines Teils {name,laut}
(function () {
  var neu = QLEF.neu;

  // „flöte, rhodes 60“ wird zu [{name:'floete',laut:1},{name:'rhodes',laut:0.6}]. Unbekanntes wird zum Klavier
  function lies(text) {
    return (text || 'klavier').split(',').map(t => {
      var w = t.trim().toLowerCase().split(/\s+/),
        name = w[0].replace('ö', 'oe'),
        laut = parseFloat(w[1]);
      if (!QLEF.klang.KLAENGE[name]) {
        console.warn('klang kennt „' + w[0] + '“ nicht, nur klavier, flöte und rhodes');
        name = 'klavier';
      }
      return { name: name, laut: isNaN(laut) ? 1 : Math.max(0, Math.min(100, laut)) / 100 };
    });
  }

  QLEF.Instrumente = class {
    constructor(element) {
      this.element = element;
      this.teile = []; // gemeinsame Objekte, sound.js erkennt daran, was zusammengehört
    }
    // Was für diesen Teil vorgegeben ist. Die letzte Angabe gilt auch für alle weiteren
    vorgabe(i) {
      var l = lies(this.element.wert('klang') || this.element.standardklang);
      return l[Math.min(i, l.length - 1)];
    }
    teil(i) {
      return (this.teile[i] = this.teile[i] || this.vorgabe(i));
    }
    von(x) {
      return this.teil(x.system === undefined ? 0 : this.element.klangteil(x));
    }
    belege(folge) {
      folge.forEach(x => {
        x.klang = this.von([].concat(x.noten || x)[0]);
      });
      return folge;
    }
    ton(liste, ms) {
      QLEF.klang.ton(
        [].concat(liste).map(x => (x.m ? { m: x.m, klang: this.von(x) } : { m: x, klang: this.teil(0) })),
        ms,
      );
    }

    // ---------- Einstellen ----------
    legeKnopf() {
      var w = this.element.shadowRoot,
        p = (this.feld = neu('div', { className: 'klaenge' }, w));
      neu('style', { textContent: QLEF.auswahl.stil + STIL }, w);
      p.setAttribute('role', 'group');
      p.setAttribute('aria-label', 'Klänge');
      var b = (this.knopf = QLEF.knoepfe.symbol('regler', 'Klänge einstellen', () =>
        this.offen ? this.schliesse() : this.oeffne(),
      ));
      b.setAttribute('aria-expanded', 'false');
      this.box = QLEF.auswahl(p, {
        zu: zurueck => this.schliesse(zurueck),
        // Abspielen schließt nicht, denn beim Hören stellt man ein
        bleibt: weg => weg.indexOf(b) >= 0 || weg.some(n => n.classList && n.classList.contains('play')),
      });
      // Geht in der Aufgabe eine andere Auswahl auf, macht diese Platz
      w.addEventListener(
        'beforetoggle',
        e => {
          if (e.newState === 'open' && e.target !== p) this.schliesse();
        },
        true,
      );
      var rechts = this.element.kopf.querySelector('.rechts');
      rechts.insertBefore(b, rechts.querySelector('.play'));
    }
    get offen() {
      return !!this.knopf && this.knopf.getAttribute('aria-expanded') === 'true';
    }
    oeffne() {
      Object.keys(QLEF.klang.KLAENGE).forEach(QLEF.klang.lade);
      this.fuelle();
      this.knopf.setAttribute('aria-expanded', 'true');
      this.box.zeige(this.knopf);
    }
    schliesse(zurueck) {
      if (!this.offen) return;
      this.knopf.setAttribute('aria-expanded', 'false');
      this.box.weg(zurueck);
    }
    // Erst beim Öffnen, denn ein hochgeladenes Stück kann mehr Notenzeilen haben
    fuelle() {
      var p = this.feld,
        namen = this.element.klangteile;
      p.textContent = '';
      var zeilen = namen.map((name, i) => this.zeile(p, name, this.teil(i))),
        gleich = i => {
          var v = this.vorgabe(i),
            k = this.teil(i);
          return v.name === k.name && v.laut === k.laut;
        },
        zurueck = neu('button', { type: 'button', className: 'vorgabe', textContent: 'Wie vorgegeben' }, p);
      zurueck.addEventListener('click', () => {
        namen.forEach((_, i) => {
          Object.assign(this.teil(i), this.vorgabe(i));
          QLEF.klang.pegel(this.teil(i));
          QLEF.klang.wechsle(this.teil(i));
        });
        this.male();
        this.knopf.focus({ preventScroll: true });
      });
      this.male = () => {
        zeilen.forEach(z => z());
        zurueck.disabled = namen.every((_, i) => gleich(i));
      };
      this.male();
    }
    // Überschrift, Klänge und Lautstärke eines Teils. Gibt zurück, was sie neu beschriftet
    zeile(p, name, klang) {
      var K = QLEF.klang.KLAENGE;
      neu('h3', { textContent: name }, p);
      var reihe = neu('div', { className: 'reihe' }, p),
        knoepfe = Object.keys(K).map(k => {
          var b = neu('button', { type: 'button', textContent: K[k].titel }, reihe);
          b.addEventListener('click', () => {
            klang.name = k;
            this.male();
            QLEF.klang.wechsle(klang);
            if (!this.element.spieler.laeuft) QLEF.klang.ton({ m: 67, klang: klang }, 1200); // Hörprobe
          });
          return b;
        }),
        l = neu('label', { textContent: 'Lautstärke' }, p),
        r = neu('input', { type: 'range', min: 0, max: 100, step: 5 }, l),
        zahl = neu('output', {}, l);
      r.setAttribute('aria-label', 'Lautstärke ' + name);
      r.addEventListener('input', () => {
        klang.laut = r.value / 100;
        QLEF.klang.pegel(klang);
        this.male();
      });
      return () => {
        Object.keys(K).forEach((k, i) => knoepfe[i].setAttribute('aria-pressed', k === klang.name));
        r.value = Math.round(klang.laut * 100);
        zahl.textContent = klang.laut ? Math.round(klang.laut * 100) + ' %' : 'stumm';
      };
    }
  };
  QLEF.Instrumente.lies = lies;

  var STIL =
    '.klaenge{width:min(360px,calc(100vw - 16px));font-weight:400}.klaenge h3{margin:0 0 6px;font:inherit;font-weight:700}.klaenge label+h3{margin-top:14px}.klaenge .reihe{display:flex;gap:6px}' +
    '.klaenge button{flex:1;min-height:44px;padding:6px 10px;font:inherit;color:inherit;cursor:pointer;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:var(--qlef-knopf-ecken,8px);background:var(--papier)}' +
    '.klaenge button[aria-pressed=true]{background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent);box-shadow:inset 0 0 0 1px var(--akzent);font-weight:700}' +
    '@media(hover:hover){.klaenge button:hover:not([aria-pressed=true],:disabled){background:color-mix(in srgb,var(--tinte) 9%,var(--papier))}}.klaenge :is(button,input):focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
    '.klaenge label{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:8px}.klaenge input{flex:1;min-width:0;accent-color:var(--akzent)}.klaenge output{min-width:3.2em;text-align:right}' +
    '.klaenge .vorgabe{display:block;margin-top:8px}.klaenge button:disabled{opacity:.5;cursor:default}';
})();
