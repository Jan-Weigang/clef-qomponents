// Aufgabentyp „Stufen eintragen“: Akkordkästen ohne Noten. Auf einen Kasten tippen, im Popover die Stufe wählen.
//   <qlef-stufen tonart="E-Moll" akkorde="Em Am H C" checken fehler-markieren></qlef-stufen>
// Attribute:
//   akkorde="Em Am H C"        Akkordnamen: Dur ohne Zusatz, m, ° oder dim, + . Bei „maj7“, „7“ und „m7“ zählt nur der Dreiklang
//   tonart="E-Moll"            auch „fis-moll“, „E-Dorisch“ oder „A-harmonisch Moll“
//   leiter="E F♯ G A H C D"    eigene Leiter statt tonart, Grundton zuerst. Akkorde daraus sind leitereigen
//   checken                    Knopf „Checken“, meldet nur richtig oder falsch. Stimmt alles, erscheinen die Farben und QLEF.marken wie beim Harmonisieren
//   fehler-markieren           beim Checken werden falsche Stufen rot, richtige bekommen ihre Farben auch dann, wenn noch nicht alles stimmt
//   gesucht="i iv V ♭VI"       nur nötig, wenn eine andere Lösung gelten soll als die berechnete. Alles daraus steht immer zur Wahl, auch das ?
//   stufen="i ii° II iv V"     nur diese Stufen anbieten, sonst alle üblichen
//   leiterfremd="auslassen"    die Auswahl zeigt nur leitereigene Stufen und dazu „? nicht leitereigen“, das bei jedem leiterfremden Akkord als richtig gilt,
//                              außer gesucht nennt dort eine Stufe. Leiterfremde Stufen stehen nur zur Wahl, wenn sie in gesucht oder stufen vorkommen.
//                              Voreingestellt ist "bestimmen": Auch leiterfremde Akkorde brauchen ihre genaue Stufe. In gesucht verlangt ein ? genau das Fragezeichen
//   hilfestellung              in der Auswahl sind die leitereigenen Stufen von Anfang an blau umrandet, mit hilfestellung="button" erst nach Druck auf „Hilfestellung“.
//                              Stehen nur leitereigene zur Wahl, fehlt der Knopf, denn dann hilft das nicht
//   merken                     das Gerät merkt sich Eingabe und Siegel
// Vor dem Checken verrät nichts, ob eine Eingabe stimmt. Ohne checken steht die Lösung auch nicht im HTML und nicht auf der Seite.
// Verglichen wird der Klang: H in B♭-Moll gilt als ♭II, auch wenn die Stufe streng genommen C♭ heißt.
// In den Ereignissen qlef-change und qlef-check steht „?“ für nicht leitereigen.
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
    FREMD = 'nicht leitereigen',
    STIL =
      ':host{position:relative;font:17px/1.45 var(--schrift);padding:12px;border-radius:var(--qlef-ecken,8px)}' +
      'button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
      // Zurücksetzen steht wie in den anderen Aufgaben oben rechts, hier neben den Kästen statt in einer eigenen Zeile
      '.oben{display:flex;flex-direction:row-reverse;align-items:flex-start;gap:12px}.kaesten{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:6px}' +
      '.zurueck{background:none;border-radius:var(--qlef-knopf-ecken,8px)}' +
      QLEF.knoepfe.stil +
      '.k{box-sizing:border-box;min-width:68px;padding:6px 9px 8px;border:2px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:4px;background:var(--papier);line-height:1.25;text-align:center;white-space:nowrap;touch-action:manipulation}' +
      '.k strong{display:block;font-size:22px}.k span{font-size:16px}.k.leer strong{opacity:.5}.k[aria-expanded=true]{outline:3px solid var(--klang);outline-offset:2px}' +
      QLEF.stufen.stil +
      '.legende{display:flex;flex-wrap:wrap;gap:4px 18px;min-height:1.45em;margin:10px 0 0;font-size:16px}.legende span{display:flex;align-items:center;gap:7px}.legende .k{min-width:0;width:26px;height:20px;padding:0}' +
      '.k.falsch{border-color:var(--falsch);border-style:dashed}.k.falsch strong{color:var(--falsch)}' +
      QLEF.auswahl.stil +
      '.auswahl p{margin:0 0 8px;font-weight:700}.wahl{display:grid;grid-template-columns:repeat(var(--spalten),minmax(0,56px));gap:6px;margin-bottom:12px}' +
      '.wahl button{height:44px;padding:0;white-space:nowrap;border:1px solid currentColor;border-radius:var(--qlef-knopf-ecken,8px);background:none;font-size:20px;font-weight:700}.wahl .fremd{grid-column:1/-1;font-size:17px}.eng{padding:10px 8px}.eng .wahl{gap:4px}.eng .wahl button{font-size:15px;letter-spacing:-.03em}.wahl button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}' +
      '.wahl button.eigen{border:2px solid var(--eigen);background:color-mix(in srgb,var(--eigen) 16%,transparent)}.wahl button.eigen[aria-pressed=true]{background:var(--aktiv)}.auswahl .erklaert{display:flex;align-items:center;gap:7px;margin:0 0 10px;font-size:16px;font-weight:400}.auswahl .erklaert[hidden]{display:none}.auswahl .erklaert i{box-sizing:border-box;width:26px;height:20px;border:2px solid var(--eigen);border-radius:4px;background:color-mix(in srgb,var(--eigen) 16%,transparent)}' +
      '.leiste{display:flex;flex-wrap:wrap;gap:8px}.leiste button{font-weight:700;padding:8px 14px;border:2px solid var(--akzent);border-radius:var(--qlef-knopf-ecken,8px);background:none}.leiste button:disabled{opacity:.4;cursor:default}' +
      QLEF.fussleiste.stil +
      '@media print{.leiste,.kopf,.wisch{display:none!important}.k.leer strong{visibility:hidden}}';
  var neu = QLEF.neu;
  function liste(t) {
    return (t || '')
      .trim()
      .split(/[\s,|]+/)
      .filter(Boolean);
  }
  var menge = QLEF.menge;
  // „G♭maj7“ wird zu {grund,art}, null bei unlesbaren Namen
  function lies(n) {
    var d = QLEF.analyse.dreiklang(n);
    return d && { grund: QLEF.analyse.hoehe(d.grund), art: d.art };
  }

  customElements.define(
    'qlef-stufen',
    class extends QLEF.Baustein {
      connectedCallback() {
        if (this.shadowRoot) return;
        var S = QLEF.stufen,
          w = this.legeAn(
            STIL,
            '<div class="oben"><div class="kopf"></div><div class="kaesten" role="group" aria-label="Akkorde"></div></div><div class="auswahl" role="group"></div>',
          );
        this.legende = neu('p', { className: 'legende', hidden: !this.hasAttribute('checken') }, w);
        this.legeFuss();
        this.auswahl = w.querySelector('.auswahl');
        this.box = QLEF.auswahl(this.auswahl);
        this.offen = this.zuletzt = -1;
        this.pruefung = new QLEF.Pruefung(
          this,
          () => this.regel(),
          () => {
            this.schliesse();
            this.male();
          },
        );
        this.auslassen = this.getAttribute('leiterfremd') === 'auslassen';
        this.namen = liste(this.getAttribute('akkorde'));
        this.gesucht = liste(this.getAttribute('gesucht'));
        var b = S.bezug(this.getAttribute('leiter'), this.getAttribute('tonart'));
        this.leiter = b.leiter;
        if (!this.namen.length || !this.leiter) {
          this.melde(
            this.namen.length
              ? b.fehler || 'Hier fehlt die Tonart, zum Beispiel tonart="E-Moll".'
              : 'Hier fehlen die Akkorde.',
          );
          return;
        }
        var unklar = this.namen.filter(n => !lies(n));
        if (unklar.length) {
          this.melde('„' + unklar[0] + '“ ist kein Akkordname.');
          return;
        }
        this.stufen = this.namen.map(() => null);
        this.felder = this.namen.map((n, i) => {
          var b = neu('button', { type: 'button' }, w.querySelector('.kaesten'));
          b.addEventListener('click', () => (this.offen === i ? this.schliesse() : this.oeffne(i)));
          return b;
        });
        if (this.hasAttribute('checken')) this.pruefung.legeKnopf();
        var zurueck = QLEF.knoepfe.zurueck('Alle Stufen löschen', () =>
          QLEF.knoepfe.wische(zurueck, () => this.leere()),
        );
        w.querySelector('.kopf').append(zurueck);
        this.baueAuswahl();
        // Hilft nur, wenn auch leiterfremde Stufen zur Wahl stehen. Ist kein Kasten offen, geht nach dem Druck einer auf: der letzte oder der erste leere
        if ([].some.call(this.wahl.childNodes, b => !b.eigen && b.stufe !== '?'))
          this.hilfeknopf = this.legeHilfe(this.hilfeworte, () => {
            this.zeigeHilfe();
            if (this.hilfe && this.offen < 0)
              this.oeffne(this.zuletzt >= 0 ? this.zuletzt : Math.max(0, this.stufen.indexOf(null)));
          });
        this.zeigeHilfe();
        this.male();
        this.merken.beginne();
        this.merken.stelleHer();
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape' && this.offen >= 0) {
            e.preventDefault();
            this.schliesse(true);
          }
        });
        this.daneben = e => {
          if (
            e.composedPath().indexOf(this.auswahl) < 0 &&
            e.composedPath().indexOf(this.hilfeknopf) < 0 &&
            !this.felder.some(f => e.composedPath().indexOf(f) >= 0)
          )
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
      istFremd(a) {
        return !QLEF.stufen.eigene(this.leiter).some(e => e.grund === a.grund && e.art === a.art);
      }
      stimmt(i) {
        var s = this.stufen[i],
          a = this.akkord(s),
          fest = this.gesucht[i];
        if (fest && (s === '?' || fest === '?')) return s === fest;
        var l = fest ? this.akkord(fest) : lies(this.namen[i]);
        if (s === '?') return !!l && this.istFremd(l);
        return !!a && !!l && a.grund === l.grund && a.art === l.art;
      }
      get eingabe() {
        return this.stufen.map(s => s || null);
      }
      regel() {
        var leer = this.stufen.filter(s => !s).length,
          falsch = [...this.stufen.keys()].filter(i => this.stufen[i] && !this.stimmt(i));
        return {
          falsch: falsch,
          maengel: [
            falsch.length && menge(falsch.length, 'Eine Stufe stimmt', 'Stufen stimmen') + ' noch nicht, rot markiert.',
            leer && menge(leer, 'Eine Stufe fehlt', 'Stufen fehlen') + ' noch.',
          ],
        };
      }

      // ---------- Kästen ----------
      // Farben und Markierungen erst nach dem Checken und nur an richtigen Stufen. Ein Wechsel braucht zwei richtige Nachbarn.
      male() {
        var ok = this.namen.map((n, i) => this.pruefung.sichtbar && this.stimmt(i)),
          gut = ok.map((o, i) => (o ? this.akkord(this.stufen[i]) : null)),
          art = ok.map((o, i) => (o ? (gut[i] && gut[i].eigen ? 'eigen' : 'fremd') : ''));
        this.felder.forEach((b, i) => {
          var s = this.stufen[i],
            x = gut[i],
            falsch = this.pruefung.falsch.has(i),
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
        // Die Legende erklärt nur Farben, die gerade zu sehen sind. Ihre Zeile ist immer da, damit beim Checken nichts verrutscht
        this.legende.textContent = '';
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
        this.pruefung.vergiss();
        this.schliesse(true);
        this.meldeEingabe();
      }

      leere() {
        this.schliesse();
        this.stufen.fill(null);
        this.pruefung.vergiss();
        this.male();
        this.meldeEingabe();
      }

      // ---------- Auswahl ----------
      // Was zur Wahl steht: die Stufen aus dem Attribut stufen, sonst alles Leitereigene und, außer beim Auslassen, die üblichen.
      // Was gesucht verlangt, ist immer dabei, sonst wäre die Aufgabe nicht lösbar
      angebot() {
        var eigene = liste(this.getAttribute('stufen')),
          uebermaessig = this.namen.some(n => lies(n).art === 'uebermaessig');
        if (!eigene.length)
          eigene = QLEF.stufen
            .eigene(this.leiter)
            .map(a => a.stufe)
            .concat(this.auslassen ? [] : liste(ALLE.join(' ') + (uebermaessig ? ' ' + UEBER : '')));
        return eigene.concat(this.gesucht.filter(s => s !== '?'));
      }
      // Lauter gleich große Felder. Kommt jede Stufenzahl nur einmal vor, genügt eine Reihe, sonst eine Tabelle mit einer Spalte je Stufenzahl.
      // Beim Auslassen sind es so wenige, dass jede Spalte oben beginnt, sonst bliebe die Tabelle fast leer
      baueAuswahl() {
        var L = [];
        this.angebot().forEach(s => {
          var a = this.akkord(s);
          if (a && L.some(x => x.s === a.stufe)) return;
          if (a)
            L.push({
              s: a.stufe,
              eigen: a.eigen,
              z: ZEILE[a.art] + (/^[♭♯]/.test(a.stufe) ? 1 : 0),
              n: SPALTE.indexOf(a.stufe.replace(/[^IViv]/g, '').toUpperCase()),
            });
          else console.warn('qlef-stufen: „' + s + '“ ist keine Stufe');
        });
        this.kopf = neu('p', {}, this.auswahl);
        L.sort((a, b) => a.z - b.z || a.n - b.n);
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
        L.forEach((x, i) => {
          x.zeile = einmal || this.auslassen ? L.filter((y, j) => j < i && y.n === x.n).length : zeilen.indexOf(x.z);
        });
        L.sort((a, b) => a.zeile - b.zeile || a.n - b.n).forEach(x => {
          var b = dazu(x.s, x.s);
          b.eigen = x.eigen;
          b.style.gridArea = x.zeile + 1 + '/' + (spalten.indexOf(x.n) + 1);
        });
        if (this.auslassen || this.gesucht.indexOf('?') >= 0) dazu('?', '? ' + FREMD).className = 'fremd';
        this.erklaert = neu('p', { className: 'erklaert', hidden: true }, this.auswahl);
        neu('i', {}, this.erklaert);
        this.erklaert.append('leitereigen');
        this.weg = neu(
          'button',
          { type: 'button', textContent: 'Stufe löschen' },
          neu('div', { className: 'leiste' }, this.auswahl),
        );
        this.weg.addEventListener('click', () => this.setze(this.offen, null));
      }
      zeigeHilfe() {
        this.wahl.childNodes.forEach(b => {
          b.classList.toggle('eigen', !!this.hilfe && !!b.eigen);
          if (b.eigen && this.hilfe) b.setAttribute('aria-label', b.stufe + ', leitereigen');
          else b.removeAttribute('aria-label');
        });
        this.erklaert.hidden = !this.hilfe;
        this.box.lege();
      }
      oeffne(i) {
        if (this.offen < 0) document.addEventListener('click', this.daneben);
        this.offen = this.zuletzt = i;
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
      get sicherung() {
        return this.stufen.some(Boolean) ? this.stufen : null;
      }
      stelleHer(s) {
        this.stufen = this.namen.map((n, i) => s[i] || null);
        this.male();
      }
    },
  );
})();
