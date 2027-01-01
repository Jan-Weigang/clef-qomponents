// Aufgabentyp „Stufen eintragen“: Akkordkästen ohne Noten. Auf einen Kasten tippen, im Popover die Stufe wählen.
//   <qlef-stufen tonart="E-Moll" akkorde="Em Am H C" checken fehler-markieren></qlef-stufen>
// Attribute:
//   akkorde="Em Am H C"        Akkordnamen: Dur ohne Zusatz, m, ° oder dim, + . Bei „maj7“, „7“ und „m7“ zählt nur der Dreiklang
//   tonart="E-Moll"            auch „G-Dur“ oder „A-harmonisch Moll“
//   leiter="E F♯ G A H C D"    eigene Leiter statt tonart, Grundton zuerst. Akkorde daraus sind leitereigen
//   checken                    Knopf „Checken“, meldet nur richtig oder falsch. Stimmt alles, erscheinen die Farben und QLEF.marken wie beim Harmonisieren
//   fehler-markieren           beim Checken werden falsche Stufen rot, richtige bekommen ihre Farben auch dann, wenn noch nicht alles stimmt
//   gesucht="i iv V ♭VI"       nur nötig, wenn eine andere Lösung gelten soll als die berechnete
//   stufen="i ii° II iv V"     nur diese Stufen anbieten, sonst alle üblichen
//   leiterfremd="auslassen"    in der Auswahl steht zusätzlich „? nicht leitereigen“ und gilt bei jedem leiterfremden Akkord als richtig, die genaue Stufe auch.
//                              Voreingestellt ist "bestimmen": Auch leiterfremde Akkorde brauchen ihre genaue Stufe. In gesucht verlangt ein ? genau das Fragezeichen
//   merken                     das Gerät merkt sich die Eingaben, braucht eine id
// Vor dem Checken verrät nichts, ob eine Eingabe stimmt. Ohne checken steht die Lösung auch nicht im HTML und nicht auf der Seite.
// Verglichen wird der Klang: H in B♭-Moll gilt als ♭II, auch wenn die Stufe streng genommen C♭ heißt.
// Meldet qlef-stufen mit detail.stufen bei jeder Änderung, „?“ steht dort für nicht leitereigen.
(function () {
  // Alle zur Wahl, damit die Auswahl nichts über die Lösung sagt
  var ALLE = [
      'I ♭II II ♭III III IV V ♭VI VI ♭VII VII',
      'i ii ♭iii iii iv v ♭vi vi ♭vii vii',
      'i° ii° iii° iv° v° vi° vii°',
    ],
    UEBER = 'I+ ♭III+ V+',
    // Zeilen der Auswahl: nach Art, Stufen mit Vorzeichen jeweils darunter. Die Spalten sind die sieben Stufenzahlen
    ZEILE = { dur: 0, moll: 2, vermindert: 4, uebermaessig: 6 },
    SPALTE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'],
    TOENE = { dur: [0, 4, 7], moll: [0, 3, 7], vermindert: [0, 3, 6], uebermaessig: [0, 4, 8] },
    FREMD = 'nicht leitereigen',
    STIL =
      QLEF.farben +
      ':host{display:block;position:relative;color:var(--tinte);background:var(--papier);font:17px/1.45 var(--qlef-schrift,system-ui,sans-serif);padding:12px;border-radius:var(--qlef-ecken,8px)}:host([hidden]),[hidden]{display:none!important}' +
      'button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
      '.kaesten{display:flex;flex-wrap:wrap;gap:6px}' +
      '.k{box-sizing:border-box;min-width:68px;padding:6px 9px 8px;border:2px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:4px;background:var(--papier);line-height:1.25;text-align:center;white-space:nowrap;touch-action:manipulation}' +
      '.k strong{display:block;font-size:22px}.k span{font-size:16px}.k.leer strong{opacity:.5}.k[aria-expanded=true]{outline:3px solid var(--klang);outline-offset:2px}' +
      '.k.eigen{border-color:var(--eigen-kasten)}.k.fremd{border-color:color-mix(in srgb,var(--fremd) 60%,var(--papier));background:color-mix(in srgb,var(--fremd) 14%,var(--papier))}' +
      '.legende{display:flex;flex-wrap:wrap;gap:4px 18px;flex:1 0 100%;margin:0;font-size:16px}.legende span{display:flex;align-items:center;gap:7px}.legende .k{min-width:0;width:26px;height:20px;padding:0}' +
      '.k.falsch{border-color:var(--falsch);border-style:dashed}.k.falsch strong{color:var(--falsch)}' +
      QLEF.auswahl.stil +
      '.auswahl p{margin:0 0 8px;font-weight:700}.wahl{display:grid;grid-template-columns:repeat(var(--spalten),minmax(0,56px));gap:6px;margin-bottom:12px}' +
      '.wahl button{height:44px;padding:0;white-space:nowrap;border:1px solid currentColor;border-radius:var(--qlef-knopf-ecken,8px);background:none;font-size:20px;font-weight:700}.wahl .fremd{grid-column:1/-1;font-size:17px}.eng{padding:10px 8px}.eng .wahl{gap:4px}.eng .wahl button{font-size:15px;letter-spacing:-.03em}.wahl button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}' +
      '.leiste{display:flex;flex-wrap:wrap;gap:8px}.leiste button{font-weight:700;padding:8px 14px;border:2px solid var(--akzent);border-radius:var(--qlef-knopf-ecken,8px);background:none}.leiste button:disabled{opacity:.4;cursor:default}' +
      QLEF.fussleiste.stil +
      '@media print{.leiste{display:none!important}.k.leer strong{visibility:hidden}}';
  function neu(t, o, in_) {
    var n = document.createElement(t);
    for (var k in o) n[k] = o[k];
    return in_ ? in_.appendChild(n) : n;
  }
  function liste(t) {
    return (t || '')
      .trim()
      .split(/[\s,|]+/)
      .filter(Boolean);
  }
  function menge(n, einer, viele) {
    return n === 1 ? einer : n + ' ' + viele;
  }
  // „G♭maj7“ wird zu {grund,art}, null bei unlesbaren Namen
  function lies(n) {
    var q = /^([A-H])([♯#♭b]?)(.*)$/.exec(n);
    if (!q) return null;
    var z = q[3].split('/')[0],
      art = /^(°|o|dim|ø|m7(♭|b)5)/.test(z)
        ? 'vermindert'
        : /^(\+|aug)/.test(z)
          ? 'uebermaessig'
          : /^(m(?!aj)|-|min)/.test(z)
            ? 'moll'
            : 'dur';
    return { grund: QLEF.analyse.hoehe(q[1] + q[2]), art: art };
  }

  customElements.define(
    'qlef-stufen',
    class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return;
        var w = this.attachShadow({ mode: 'open' }),
          S = QLEF.stufen;
        w.innerHTML =
          '<style>' +
          STIL +
          '</style><div class="kaesten" role="group" aria-label="Akkorde"></div><div class="auswahl" role="group"></div>';
        var fuss = w.appendChild(QLEF.fussleiste());
        this.auswahl = w.querySelector('.auswahl');
        this.box = QLEF.auswahl(this.auswahl);
        this.meldung = fuss.meldung;
        this.legende = neu('p', { className: 'legende', hidden: true }, fuss);
        this.offen = -1;
        this.geprueft = false;
        this.auslassen = this.getAttribute('leiterfremd') === 'auslassen';
        this.namen = liste(this.getAttribute('akkorde'));
        this.leiter = this.hasAttribute('leiter')
          ? liste(this.getAttribute('leiter'))
          : S.leiter(this.getAttribute('tonart'));
        if (!this.namen.length || !this.leiter) {
          this.meldung.textContent = this.namen.length
            ? 'Hier fehlt die Tonart, zum Beispiel tonart="E-Moll".'
            : 'Hier fehlen die Akkorde.';
          return;
        }
        var unklar = this.namen.filter(n => !lies(n));
        if (unklar.length) {
          this.meldung.textContent = '„' + unklar[0] + '“ ist kein Akkordname.';
          return;
        }
        this.stufen = this.gemerkt();
        this.felder = this.namen.map((n, i) => {
          var b = neu('button', { type: 'button' }, w.querySelector('.kaesten'));
          b.addEventListener('click', () => (this.offen === i ? this.schliesse() : this.oeffne(i)));
          return b;
        });
        if (this.hasAttribute('checken')) fuss.knopf('checken', 'Checken', () => this.checke());
        this.baueAuswahl();
        this.male();
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape' && this.offen >= 0) {
            e.preventDefault();
            this.schliesse(true);
          }
        });
        this.daneben = e => {
          if (e.composedPath().indexOf(this.auswahl) < 0 && !this.felder.some(f => e.composedPath().indexOf(f) >= 0))
            this.schliesse();
        };
        new ResizeObserver(() => this.box.lege()).observe(this);
      }
      disconnectedCallback() {
        if (this.felder) this.schliesse();
      }

      // ---------- Lösung ----------
      akkord(s) {
        return s ? QLEF.stufen.akkord(s, this.leiter) : null;
      }
      // Liegt ein Ton des Akkords außerhalb der Leiter?
      istFremd(a) {
        var pc = this.leiter.map(QLEF.analyse.hoehe);
        return TOENE[a.art].some(h => pc.indexOf((a.grund + h) % 12) < 0);
      }
      stimmt(i) {
        var s = this.stufen[i],
          a = this.akkord(s),
          fest = liste(this.getAttribute('gesucht'))[i];
        if (fest === '?') return s === '?';
        var l = fest ? this.akkord(fest) : lies(this.namen[i]);
        if (s === '?') return !!l && this.istFremd(l);
        return !!a && !!l && a.grund === l.grund && a.art === l.art;
      }
      checke() {
        this.schliesse();
        var leer = this.stufen.filter(s => !s).length,
          falsch = this.stufen.filter((s, i) => s && !this.stimmt(i)).length,
          zeige = this.hasAttribute('fehler-markieren');
        // Ohne fehler-markieren verrät Checken weder, wo etwas falsch ist, noch wie viel
        this.geprueft = zeige || (!falsch && !leer);
        this.male();
        if (!this.geprueft) {
          this.meldung.textContent = 'Noch nicht richtig.';
          return;
        }
        this.meldung.textContent =
          [
            falsch ? menge(falsch, 'Eine Stufe stimmt', 'Stufen stimmen') + ' noch nicht, rot markiert.' : '',
            leer ? menge(leer, 'Eine Stufe fehlt', 'Stufen fehlen') + ' noch.' : '',
          ]
            .filter(Boolean)
            .join(' ') || 'Alles richtig.';
      }

      // ---------- Kästen ----------
      // Farben und Markierungen erst nach dem Checken und nur an richtigen Stufen. Ein Wechsel braucht zwei richtige Nachbarn.
      male() {
        var ok = this.namen.map((n, i) => this.geprueft && this.stimmt(i)),
          gut = ok.map((o, i) => (o ? this.akkord(this.stufen[i]) : null)),
          art = ok.map((o, i) => (o ? (gut[i] && gut[i].eigen ? 'eigen' : 'fremd') : ''));
        this.felder.forEach((b, i) => {
          var s = this.stufen[i],
            x = gut[i],
            falsch = this.geprueft && s && !ok[i],
            M = x ? QLEF.stufen.marken(x, gut[i - 1], gut[i + 1]) : [];
          b.className = 'k' + (s ? '' : ' leer') + (art[i] ? ' ' + art[i] : '') + (falsch ? ' falsch' : '');
          b.style.cssText = M.map(m => m[1] || '').join(';');
          b.textContent = '';
          neu('strong', { textContent: s || '+' }, b);
          neu('span', { textContent: this.namen[i] }, b);
          b.setAttribute('aria-expanded', this.offen === i);
          b.setAttribute(
            'aria-label',
            ['Akkord ' + (i + 1), this.namen[i], s ? (s === '?' ? FREMD : 'Stufe ' + s) : 'noch keine Stufe']
              .concat(
                falsch
                  ? 'stimmt noch nicht'
                  : ok[i]
                    ? ['richtig']
                        .concat(s === '?' ? [] : art[i] === 'eigen' ? 'leitereigen' : FREMD)
                        .concat(M.map(m => m[0].name).filter(Boolean))
                    : [],
              )
              .join(', '),
          );
        });
        // Die Legende erklärt nur Farben, die gerade zu sehen sind
        this.legende.textContent = '';
        this.legende.hidden = !art.some(Boolean);
        [
          ['eigen', 'leitereigen'],
          ['fremd', FREMD],
        ].forEach(f => {
          if (art.indexOf(f[0]) < 0) return;
          var z = neu('span', {}, this.legende);
          neu('i', { className: 'k ' + f[0] }, z);
          z.append(f[1]);
        });
      }
      // Wer etwas ändert, sieht erst nach dem nächsten Checken wieder, was stimmt
      setze(i, s) {
        this.stufen[i] = s;
        this.geprueft = false;
        this.meldung.textContent = '';
        this.speichere();
        this.schliesse(true);
        this.dispatchEvent(
          new CustomEvent('qlef-stufen', { bubbles: true, composed: true, detail: { stufen: this.stufen.slice() } }),
        );
      }

      // ---------- Auswahl ----------
      // Lauter gleich große Felder. Kommt jede Stufenzahl nur einmal vor, genügt eine Reihe, sonst eine Tabelle mit einer Spalte je Stufenzahl
      baueAuswahl() {
        var eigene = liste(this.getAttribute('stufen')),
          L = [];
        (eigene.length
          ? eigene
          : liste(ALLE.join(' ') + (this.namen.some(n => lies(n).art === 'uebermaessig') ? ' ' + UEBER : ''))
        ).forEach(s => {
          var a = this.akkord(s);
          if (a)
            L.push({
              s: a.stufe,
              z: ZEILE[a.art] + (/^[♭♯]/.test(a.stufe) ? 1 : 0),
              n: SPALTE.indexOf(a.stufe.replace(/[^IViv]/g, '').toUpperCase()),
            });
          else console.warn('qlef-stufen: „' + s + '“ ist keine Stufe');
        });
        this.kopf = neu('p', {}, this.auswahl);
        var einmal = L.every((x, i) => !L.some((y, j) => j < i && y.n === x.n)),
          zeilen = L.map(x => x.z)
            .filter((z, i, A) => A.indexOf(z) === i)
            .sort(),
          spalten = L.map(x => x.n)
            .filter((n, i, A) => A.indexOf(n) === i)
            .sort(),
          dazu = (s, text) => {
            var b = neu('button', { type: 'button', textContent: text }, this.wahl);
            b.stufe = s;
            b.addEventListener('click', () => this.setze(this.offen, s));
            return b;
          };
        this.wahl = neu('div', { className: 'wahl' }, this.auswahl);
        this.wahl.style.setProperty('--spalten', spalten.length || 1);
        L.sort((a, b) => (einmal ? a.n - b.n : a.z - b.z || a.n - b.n)).forEach(x => {
          dazu(x.s, x.s).style.gridArea = (einmal ? 1 : zeilen.indexOf(x.z) + 1) + '/' + (spalten.indexOf(x.n) + 1);
        });
        if (this.auslassen) dazu('?', '? ' + FREMD).className = 'fremd';
        this.weg = neu(
          'button',
          { type: 'button', textContent: 'Stufe löschen' },
          neu('div', { className: 'leiste' }, this.auswahl),
        );
        this.weg.addEventListener('click', () => this.setze(this.offen, null));
      }
      oeffne(i) {
        if (this.offen < 0) document.addEventListener('click', this.daneben);
        this.offen = i;
        this.kopf.textContent = 'Welche Stufe ist ' + this.namen[i] + '?';
        this.auswahl.setAttribute('aria-label', this.kopf.textContent);
        this.weg.disabled = !this.stufen[i];
        this.wahl.childNodes.forEach(b => b.setAttribute('aria-pressed', b.stufe === this.stufen[i]));
        this.male();
        this.box.zeige(this.felder[i]);
      }
      schliesse(zurueck) {
        if (this.offen < 0) return;
        var i = this.offen;
        this.offen = -1;
        this.box.weg();
        document.removeEventListener('click', this.daneben);
        this.male();
        if (zurueck) this.felder[i].focus({ preventScroll: true });
      }

      // ---------- Merken ----------
      // Zu jeder Eingabe gehört die Akkordfolge: Ändert die Lehrkraft sie, beginnt die Aufgabe neu
      get merkname() {
        return this.id && this.hasAttribute('merken') ? 'qlef-stufen:' + location.pathname + '#' + this.id : '';
      }
      gemerkt() {
        var g = null;
        try {
          g = this.merkname && JSON.parse(localStorage.getItem(this.merkname));
        } catch (e) {}
        return this.namen.map((n, i) =>
          g &&
          g.akkorde === this.namen.join(' ') &&
          (this.akkord(g.stufen[i]) || (this.auslassen && g.stufen[i] === '?'))
            ? g.stufen[i]
            : null,
        );
      }
      speichere() {
        if (this.merkname)
          try {
            localStorage.setItem(this.merkname, JSON.stringify({ akkorde: this.namen.join(' '), stufen: this.stufen }));
          } catch (e) {}
      }
    },
  );
})();
