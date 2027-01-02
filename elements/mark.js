// Markieren: leitereigene Töne antippen oder Stimmen durch die Akkorde verfolgen, dann „Checken“.
//   <qlef-markieren>…</qlef-markieren>                   jeden leitereigenen Ton antippen
//   <qlef-markieren stimmen="3" hts>…                     drei Stimmen verfolgen (1 bis 4), Halbtonschritte an den Linien, in den Noten als Zahl, auf der Klaviatur als Schild „2 HTS“,
//                                                          hts="noten" oder "klaviatur" zeigt sie nur dort
//                                                          Ohne Zahlen auf der Klaviatur zählen dort die Punkte die Töne jeder Stimme durch (1. 2. 3.)
//   <qlef-markieren stimmen="bass" hts intervalle>…       nur die Basstöne; Knöpfe wiederholen jedes markierte Intervall
//   <qlef-markieren gesucht="Tritonus">…                  zwei Töne antippen, die dieses Intervall ergeben (auch innerhalb eines Akkords)
//                                                          gesucht="kleine Terz", "Terz" (jede Größe) oder "3" (Halbtonschritte); stimmen gilt dann nicht
//   hilfestellung="stufen klaviatur button"               nur wenn in gesucht ein Intervall steht: Hilfe zu den beiden markierten Tönen, mit „button“ erst nach Druck auf „Hilfestellung“.
//                                                          stufen zählt in den Noten die Stammtöne dazwischen (I. II. III.), klaviatur auf den Tasten die Halbtonschritte, ohne beide Wörter gibt es beides
// checken: Knopf „Checken“, von selbst an, ebenso fehler-markieren: Falsches wird rot, und es steht da, was fehlt. Mit fehler-markieren="false" meldet Checken nur richtig oder falsch.
// graue-takte="1": Diese Takte sind nur zum Hören da. Mehrere mit Leerzeichen: graue-takte="1 3". Gezählt wird ab 1, ein Auftakt zählt mit.
//
// Steht in gesucht ein Intervall, wird das Intervall selbst geprüft, sonst gegen den Text in gesucht, ohne Text gegen den Vorschlag. Verstanden wird:
//   Tonleiter  gesucht="E-Moll"  oder mit Tönen  gesucht="E-Dorisch: E F♯ G A H C♯ D"
//   Basstöne   gesucht="E C F♯ E"
//   Stimmen    gesucht="E D♯ E / G F♯ G / H H H"   Reihenfolge der Stimmen egal; Text vor „:“ und in Klammern ist frei
// Verglichen wird der Klang: Cis und Des zählen gleich.
(function () {
  var STRICH = ['', '6 4', '.1 4', '10 3 2 3'],
    STIL =
      QLEF.stammtoene.stil +
      '.marke{fill:none;stroke-width:1.6}.eigen,.eigen path{fill:var(--eigen)!important;stroke:var(--eigen)!important}.marke.ring{stroke:var(--eigen)}' +
      '.falsch,.falsch path{fill:var(--falsch)!important;stroke:var(--falsch)!important}.marke.ring.rot{stroke:var(--falsch);stroke-width:2.2}' +
      '.klingt.klingt,.klingt.klingt path{stroke:var(--klang)!important;stroke-width:3px}.grau,.ruht{opacity:.35}.ruht .grau{opacity:1}[role=button]:focus{outline:none}[role=button]:focus-visible{outline:3px solid var(--akzent);outline-offset:3px}' +
      STRICH.map(function (_, s) {
        var v = 'var(--stimme-' + (s + 1) + ')';
        return (
          '.s' +
          (s + 1) +
          ':not(.marke),.s' +
          (s + 1) +
          ' path{fill:' +
          v +
          '!important;stroke:' +
          v +
          '!important}.marke.s' +
          (s + 1) +
          '{stroke:' +
          v +
          ';stroke-width:2;stroke-linecap:round;stroke-dasharray:' +
          (STRICH[s] || 'none') +
          '}.wahl .s' +
          (s + 1) +
          ' path{stroke-width:4;stroke-linecap:round;stroke-dasharray:' +
          (STRICH[s] || 'none') +
          '}'
        );
      }).join('') +
      '.marke.zahl{fill:var(--papier);stroke-width:1.4;stroke-dasharray:none}text.marke{fill:var(--tinte);stroke:none;font-weight:700;font-family:var(--schrift)}' +
      '@media print{.wahl,.paare{display:none!important}}.wahl,.paare{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.wahl:empty,.paare:empty:not([style]){display:none}.paare{align-content:flex-start}.wahl button{display:flex;align-items:center;gap:10px;min-height:44px;border-color:transparent;box-shadow:inset 0 0 0 1px currentColor;font-weight:400}' +
      '.wahl button[aria-pressed=true]{border-color:var(--klang);box-shadow:none;font-weight:700}.wahl svg{width:34px;height:6px}.paare button{min-height:44px}.paare .laeuft{background:var(--aktiv);color:var(--aktiv-schrift)}';

  function gleich(a, b) {
    return QLEF.analyse.hoehe(a) === QLEF.analyse.hoehe(b);
  }
  var menge = QLEF.menge;

  QLEF.typ(
    'qlef-markieren',
    'Töne oder Stimmen markieren',
    class extends QLEF.Aufgabe {
      get standard() {
        return ['checken', 'fehler-markieren'];
      }
      aufbau() {
        var st = this.getAttribute('stimmen');
        this.ziel = QLEF.analyse.intervall(this.getAttribute('gesucht')); // anderer Text ist kein Intervall und ändert die Art der Aufgabe nicht
        this.bass = !this.ziel && st === 'bass';
        this.anzahl = this.ziel ? 1 : st === null ? 0 : this.bass ? 1 : Math.max(1, Math.min(4, +st || 3));
        var w = this.shadowRoot,
          s = document.createElement('style');
        s.textContent = STIL;
        w.appendChild(s);
        this.wahl = document.createElement('div');
        this.wahl.className = 'wahl';
        this.paare = document.createElement('div');
        this.paare.className = 'paare';
        this.leiste.before(this.wahl, this.paare);
        if (!this.ziel)
          for (let i = 0; i < this.anzahl; i++) {
            var b = this.wahl.appendChild(document.createElement('button'));
            b.type = 'button';
            b.className = 's' + (i + 1);
            b.innerHTML = '<svg viewBox="0 0 34 6" aria-hidden="true"><path d="M2 3H32"/></svg><span></span>';
            b.lastChild.textContent = this.titel(i);
            b.addEventListener('click', () => {
              this.aktiv = i;
              this.male();
              this.markiere();
            });
          }
        this.pruefung = new QLEF.Pruefung(this, () => (this.ziel ? this.regelZiel() : this.regel()));
        this.pruefknopf = this.pruefung.legeKnopf();
        this.pruefknopf.hidden = true;
        if (this.ziel)
          this.legeHilfe(this.hilfeworte, () => {
            this.melde('');
            this.male();
            this.markiere();
            if (this.hilfe && this.wege[0].length < 2) this.melde('Markiere zwei Töne, dann siehst du die Hilfe dazu.');
            else this.meldeWeite();
          });
        this.zurueckknopf('Markierungen löschen', () => {
          this.leere();
          this.male();
          this.markiere();
          this.meldeEingabe();
        });
        this.leere();
      }
      hilft(wort) {
        var l = this.hilfeworte.filter(w => w !== 'button');
        return !!this.ziel && this.ist('hilfestellung') && (l.indexOf(wort) >= 0 || !/stufen|klaviatur/.test(l));
      }
      // Platz für die römischen Zahlen
      vorLaden(text, o) {
        text = super.vorLaden(text, o);
        if (!this.hilft('stufen')) return text;
        var p = QLEF.stammtoene.reserviere(text, o, { wort: 'Sekunde', zeilen: 1 });
        this.platzvers = p.vers;
        return p.xml;
      }
      // Die beiden markierten Töne, solange die Hilfe zu sehen ist. Über eine Oktave hinaus gibt es keine
      get hilfspaar() {
        var v = this.ziel && this.hilfe ? this.wege[0] : [];
        if (v.length < 2) return null;
        var l = this.abstand(v[0], v[1]);
        return l.st < 8 && Math.abs(l.h) <= 12 ? { a: v[0], b: v[1], h: Math.abs(l.h) } : null;
      }
      meldeWeite() {
        if (this.ziel && this.hilfe && this.wege[0].length > 1 && !this.hilfspaar)
          this.melde('Diese Töne liegen mehr als eine Oktave auseinander.');
      }
      // Stimmen und Basstöne in gesucht wären schon die Lösung
      get auftrag() {
        if (this.ziel) return this.ziel.name;
        var l = !this.anzahl && QLEF.analyse.leiterName(this.getAttribute('gesucht'));
        return l ? 'Töne aus ' + l : '';
      }
      titel(s) {
        return this.bass ? 'Basstöne' : 'Stimme ' + (s + 1);
      }
      // Gemerkt werden Nummern aus this.toene, sie bleiben beim Neuzeichnen gleich. wege[Stimme] ist nach Einsatz geordnet.
      leere() {
        this.eigen = new Set();
        this.wege = [];
        for (var s = 0; s < this.anzahl; s++) this.wege.push([]);
        this.aktiv = 0;
        this.pruefung.vergiss();
      }

      gezeichnet() {
        var neu = this.osmd !== this.stueck;
        if (neu) {
          this.stueck = this.osmd;
          this.weit = false;
          this.leere();
        }
        this.ordne();
        if (this.hilft('stufen')) {
          var oben = QLEF.stammtoene.platz(this, this.platzvers),
            ins = this.feld.querySelector('svg').getScreenCTM().inverse();
          for (var s in oben) oben[s] = new DOMPoint(0, oben[s]).matrixTransform(ins).y;
          this.platz = oben;
        }
        // Ohne Vorschlag der Engine gibt es bei Stimmen nichts zu prüfen, absenden geht trotzdem
        this.pruefknopf.hidden =
          !this.pruefung.gewollt || (!this.leistet && !!this.anzahl && !this.ziel && !this.gesucht.text);
        // Platz für alle Knöpfe, die intervalle noch bringen kann, damit darunter beim Markieren nichts springt
        if (this.anzahl && this.ist('intervalle')) {
          this.paare.style.minHeight = '';
          this.paare.innerHTML = '<button>F♯ – F♯</button>'.repeat(this.anzahl * Math.max(0, this.momente.length - 1));
          this.paare.style.minHeight = this.paare.offsetHeight + 'px';
        }
        this.toene.forEach((x, i) => {
          var a = this.einsatz[i];
          if (a === undefined) return;
          if (this.gesperrt(a)) {
            x.kopf.classList.add('grau');
            return;
          }
          if (a !== i) return; // Fortsetzung eines Haltebogens: antippbar, aber kein eigener Halt für die Tabtaste
          x.kopf.setAttribute('tabindex', '0');
          x.kopf.setAttribute('role', 'button');
          x.kopf.setAttribute('aria-label', 'Takt ' + (x.takt + 1) + ', ' + x.name + ' ' + x.oktave);
          x.kopf.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              this.getippt(x);
            }
          });
        });
        this.male();
        if (neu) this.merken.stelleHer();
      }
      // Haltebögen und doppelt notierte Einklänge zählen als ein Ton: einsatz[i] ist die Nummer, unter der er geführt wird, ende[i] sein Schluss
      ordne() {
        var T = this.toene,
          offen = {};
        this.einsatz = {};
        this.ende = {};
        T.forEach((x, i) => {
          if (x.m === undefined || x.pause || x.vorschlagsnote) return;
          var k = x.system + '/' + x.m,
            v = offen[k],
            da = v !== undefined && (Math.abs(T[v].t - x.t) < 1e-6 || (x.haelt && Math.abs(this.ende[v] - x.t) < 1e-6));
          if (!da) v = offen[k] = i;
          this.einsatz[i] = v;
          this.ende[v] = Math.max(this.ende[v] || 0, x.t + x.d);
        });
        this.alle = Object.keys(this.ende)
          .map(Number)
          .sort((a, b) => a - b);
        this.frei = this.alle.filter(a => !this.gesperrt(a));
        this.momente = this.frei.map(a => T[a].t).filter((t, i, l) => !i || t - l[i - 1] > 1e-6);
        this.nummern = this.alle.map(a => T[a].t).filter((t, i, l) => !i || t - l[i - 1] > 1e-6);
      }
      gesperrt(a) {
        return (this.getAttribute('graue-takte') || '').split(/[\s,]+/).indexOf(String(this.toene[a].takt + 1)) >= 0;
      }
      klingend(l, t) {
        return l.filter(a => this.toene[a].t <= t + 1e-6 && t < this.ende[a] - 1e-6);
      }

      // ---------- Antippen ----------
      getippt(x) {
        super.getippt(x);
        var a = this.einsatz[this.toene.indexOf(x)];
        if (a === undefined || this.gesperrt(a)) return;
        this.pruefung.vergiss();
        if (this.ziel) this.paar(a);
        else if (!this.anzahl) {
          if (!this.eigen.delete(a)) this.eigen.add(a);
        } else {
          // Ein Ton gehört höchstens zu einer Stimme, eine Stimme hat in jedem Moment einen Ton. Noch einmal antippen löscht.
          var T = this.toene,
            s = this.aktiv,
            weg = this.wege[s].indexOf(a) >= 0;
          this.wege = this.wege.map((v, i) => v.filter(b => b !== a && (i !== s || Math.abs(T[b].t - T[a].t) > 1e-6)));
          if (!weg) {
            this.wege[s].push(a);
            this.wege[s].sort((p, q) => T[p].t - T[q].t);
          }
        }
        this.male();
        this.markiere();
        this.meldeWeite();
        this.meldeEingabe();
      }
      // Gesuchtes Intervall: zwei Töne, auch gleichzeitig klingende. Ein dritter beginnt ein neues Paar.
      paar(a) {
        var T = this.toene,
          v = this.wege[0],
          i = v.indexOf(a);
        if (i >= 0) v.splice(i, 1);
        else if (v.length > 1) this.wege[0] = [a];
        else {
          v.push(a);
          v.sort((p, q) => T[p].t - T[q].t || T[p].m - T[q].m);
        }
      }
      // Töne nach Einsatz, bei stimmen eine Liste je Stimme
      get eingabe() {
        var T = this.toene,
          namen = l => l.map(a => T[a].name + T[a].oktave);
        if (!this.anzahl) return namen([...this.eigen].sort((a, b) => T[a].t - T[b].t || T[a].m - T[b].m));
        return this.ziel || this.bass ? namen(this.wege[0]) : this.wege.map(namen);
      }
      get sicherung() {
        return this.eigen.size || this.wege.some(v => v.length) ? { eigen: [...this.eigen], wege: this.wege } : null;
      }
      stelleHer(s) {
        this.eigen = new Set(s.eigen);
        this.wege = this.wege.map((v, i) => s.wege[i]);
        this.male();
      }
      luecken(s) {
        return this.momente.filter(t => !this.klingend(this.wege[s], t).length).length;
      }
      // hts gilt für Noten und Klaviatur, mit Wert nur für einen der beiden Orte
      zahlenIn(ort) {
        var a = this.wert('hts');
        return a !== null && (a === ort || !/^(noten|klaviatur)$/.test(a));
      }
      // Die Klaviatur zeigt, was markiert ist: die eigenen Töne oder die Wege aller Stimmen in deren Farben
      markiere() {
        if (!this.weit && this.toene.length) {
          this.weit = true;
          super.markiere();
        } // einmal alle Töne, damit die Klaviatur weit genug wird
        var l = [],
          da = {},
          T = this.toene,
          farbe = s => 'var(--stimme-' + (s + 1) + ')',
          merke = (a, s) => {
            var x = T[a],
              z = da[x.m];
            if (!z) l.push((z = da[x.m] = { midi: x.m, name: x.name }));
            if (s !== undefined && (z.colors = z.colors || []).indexOf(farbe(s)) < 0) z.colors.push(farbe(s));
          };
        if (!this.anzahl) [...this.eigen].sort((a, b) => T[a].m - T[b].m).forEach(a => merke(a));
        this.wege.forEach((v, s) => v.forEach(a => merke(a, s)));
        var M = this.momente || [],
          wege = this.anzahl
            ? this.wege.map((v, s) => ({
                color: farbe(s),
                dash: STRICH[s],
                labels: this.zahlenIn('klaviatur'),
                numbers: !this.ziel && !this.zahlenIn('klaviatur'),
                points: v.map(a => ({
                  midi: T[a].m,
                  position: M.length < 2 ? 0 : M.findIndex(t => Math.abs(t - T[a].t) < 1e-6) / (M.length - 1),
                })),
              }))
            : null;
        // Die gezählten Halbtonschritte treten an die Stelle der Linie
        var h = this.hilft('klaviatur') && this.hilfspaar;
        QLEF.sende(this, 'qlef-highlight', {
          notes: l,
          paths: h ? [] : wege,
          count: h ? { von: Math.min(T[h.a].m, T[h.b].m), zahl: h.h } : null,
        });
      }

      // ---------- Zeichnen ----------
      male() {
        var svg = this.feld.querySelector('svg');
        this.wahl.querySelectorAll('button').forEach((b, s) => b.setAttribute('aria-pressed', s === this.aktiv));
        this.zeigePaare();
        if (!svg || !this.einsatz) return;
        svg.querySelectorAll('.marke').forEach(e => e.remove());
        var h = this.hilft('stufen') && this.hilfspaar;
        this.blende(svg);
        QLEF.stammtoene.male(this, h && this.toene[this.letzterKopf(h.a)], h && this.toene[h.b], this.platz);
        this.toene.forEach((x, i) => {
          var a = this.einsatz[i];
          if (a === undefined) return;
          var s = this.wege.findIndex(v => v.indexOf(a) >= 0),
            f = this.pruefung.falsch.has(a),
            k = x.kopf.classList;
          k.remove('eigen', 'falsch', 's1', 's2', 's3', 's4');
          if (f) k.add('falsch');
          else if (s >= 0) k.add('s' + (s + 1));
          else if (this.eigen.has(a)) k.add('eigen');
          if (x.kopf.hasAttribute('role')) x.kopf.setAttribute('aria-pressed', s >= 0 || this.eigen.has(a));
          if (f || this.eigen.has(a)) {
            var p = this.ort(svg, i);
            this.svg(
              svg,
              f ? 'rect' : 'ellipse',
              f
                ? { x: p.x - p.b * 0.85, y: p.y - p.b * 0.7, width: p.b * 1.7, height: p.b * 1.4 }
                : { cx: p.x, cy: p.y, rx: p.b * 0.85, ry: p.b * 0.7 },
              'ring' + (f ? ' rot' : ''),
            );
          }
        });
        // Verbunden wird, was markiert ist, auch über ausgelassene Akkorde hinweg: Ob etwas fehlt, sagt erst „Checken“.
        // Erst alle Linien, dann die Zahlen; je Stimme in einem eigenen Abschnitt der Strecke, damit sie sich nicht berühren
        // Sind die Stufen dazwischen zu sehen, fällt die Linie weg, außer sie trägt eine Zahl
        if (h && !this.zahlenIn('noten')) return;
        var zahlen = [];
        this.wege.forEach((v, s) =>
          v.slice(1).forEach((b, i) => {
            var a = v[i];
            var p = this.ort(svg, this.letzterKopf(a)),
              q = this.ort(svg, b),
              kl = 's' + (s + 1),
              n = Math.abs(this.toene[a].m - this.toene[b].m),
              x1 = p.x + p.b * 0.7,
              x2 = q.x - q.b * 0.7,
              an = (s + 0.5) / this.anzahl;
            if (Math.abs(this.toene[a].t - this.toene[b].t) < 1e-6) {
              // gleichzeitig: Bogen rechts neben dem Akkord, sein Scheitel liegt auf 3/4 der Kontrollpunkte
              var re = Math.max(p.x + p.b, q.x + q.b) - p.b * 0.3,
                aus = p.h * 2.4;
              this.svg(
                svg,
                'path',
                {
                  d:
                    'M' +
                    re +
                    ' ' +
                    p.y +
                    'C' +
                    (re + aus) +
                    ' ' +
                    p.y +
                    ' ' +
                    (re + aus) +
                    ' ' +
                    q.y +
                    ' ' +
                    re +
                    ' ' +
                    q.y,
                },
                kl,
              );
              zahlen.push([re + aus * 0.75, (p.y + q.y) / 2, p.h, n, kl]);
              return;
            }
            var von = this.zeile(this.toene[this.letzterKopf(a)]),
              bis = this.zeile(this.toene[b]);
            if (von !== bis) {
              // Zeilenumbruch: bis zum Zeilenende und ab dem Zeilenanfang weiter, die Zahl steht am längsten Stück
              var l = this.umbruch(svg, von, bis, [x1, p.y], [x2, q.y], q.h * 1.5),
                z = l.reduce((m, t) => (t[2] - t[0] > m[2] - m[0] + 1 ? t : m));
              l.forEach(t => this.svg(svg, 'path', { d: 'M' + t[0] + ' ' + t[1] + 'L' + t[2] + ' ' + t[3] }, kl));
              zahlen.push([z[0] + (z[2] - z[0]) * an, z[1] + (z[3] - z[1]) * an, q.h, n, kl]);
              return;
            }
            this.svg(svg, 'path', { d: 'M' + x1 + ' ' + p.y + 'L' + x2 + ' ' + q.y }, kl);
            zahlen.push([x1 + (x2 - x1) * an, p.y + (q.y - p.y) * an, p.h, n, kl]);
          }),
        );
        if (this.zahlenIn('noten'))
          zahlen.forEach(z => {
            this.svg(svg, 'circle', { cx: z[0], cy: z[1], r: z[2] * 0.72 }, 'zahl ' + z[4]);
            this.svg(svg, 'text', {
              x: z[0],
              y: z[1] + z[2] * 0.36,
              'text-anchor': 'middle',
              'font-size': z[2] * 1.02,
            }).textContent = z[3];
          });
      }
      // Strecke von p nach q über Druckzeilen hinweg, als stünden sie nebeneinander: ein Stück [x1, y1, x2, y2] je Zeile.
      // Das letzte ist mindestens so lang wie kurz, auch wenn die Zeile mit dem Ton q beginnt
      umbruch(svg, von, bis, p, q, kurz) {
        var ins = svg.getScreenCTM().inverse(),
          stuecke = [],
          da = {};
        this.osmd.GraphicSheet.MeasureList.forEach(m => {
          var id = m[0] && m[0].ParentMusicSystem.Id;
          if (!m[0] || id < von || id > bis || da[id]) return;
          da[id] = true;
          var stave = m[0].getVFStave(),
            anfang = stave.getNoteStartX() + 4, // hinter Schlüssel und Vorzeichen
            ende = new DOMPoint(this.beruehrung.zeilenrand(id).rechts, 0).matrixTransform(ins).x;
          stuecke.push({
            oben: stave.getYForLine(0),
            x1: id === von ? p[0] : id === bis ? Math.min(anfang, q[0] - kurz) : anfang,
            x2: id === bis ? q[0] : ende,
          });
        });
        // Höhe gegenüber der obersten Notenlinie der Zeile, gleichmäßig über die ganze Strecke
        var ganz = stuecke.reduce((n, t) => n + t.x2 - t.x1, 0),
          y = p[1] - stuecke[0].oben,
          steigung = (q[1] - stuecke[stuecke.length - 1].oben - y) / ganz;
        return stuecke.map(t => {
          var y1 = y;
          y += steigung * (t.x2 - t.x1);
          return [t.x1, t.oben + y1, t.x2, t.oben + y];
        });
      }
      // Mit Hilfestellung bleiben nur die beiden markierten Töne kräftig, alles andere wird grau
      blende(svg) {
        var h = this.hilfspaar,
          T = this.toene,
          kraeftig = T.filter((x, i) => h && (this.einsatz[i] === h.a || this.einsatz[i] === h.b)),
          kaesten = kraeftig.map(x => x.el.getBoundingClientRect()),
          beruehrt = e => {
            var r = e.getBoundingClientRect();
            return kaesten.some(
              k => r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom + 9 && r.bottom > k.top - 9,
            );
          };
        svg.querySelectorAll('.ruht').forEach(e => e.classList.remove('ruht'));
        if (!h) return;
        T.forEach(x => {
          if (kraeftig.indexOf(x) >= 0) return;
          // In einem Akkord mit einem markierten Ton wird nur der Notenkopf grau
          (kraeftig.some(y => y.el === x.el) ? x.kopf : x.el).classList.add('ruht');
          if (x.schild) x.schild.classList.add('ruht');
        });
        // Hilfslinien, Balken, Bögen und die Hälse unter Balken hängen nicht an den Noten
        svg.querySelectorAll('.vf-ledgers path,.vf-beam,.vf-stavetie path,.vf-stem').forEach(e => {
          if (!e.closest('.vf-stavenote') && (e.matches('.vf-beam') || !beruehrt(e))) e.classList.add('ruht');
        });
      }
      svg(in_, t, o, kl) {
        return QLEF.neuSvg(t, Object.assign({}, o, { 'class': 'marke ' + (kl || '') }), in_);
      }
      ort(svg, i) {
        return this.kopfort(svg, this.toene[i]);
      }
      letzterKopf(a) {
        var l = a;
        this.toene.forEach((x, i) => {
          if (this.einsatz[i] === a) l = i;
        });
        return l;
      }

      // ---------- Intervalle anhören ----------
      zeigePaare() {
        this.paare.replaceChildren();
        if (!this.anzahl || !this.ist('intervalle') || !this.einsatz) return;
        var v = this.wege[this.aktiv];
        v.slice(1).forEach((b, i) => {
          var a = v[i];
          var k = this.paare.appendChild(document.createElement('button')),
            t = this.toene[a].name + ' – ' + this.toene[b].name;
          k.type = 'button';
          k.textContent = t;
          k.setAttribute('aria-pressed', 'false');
          k.setAttribute('aria-label', t + ' wiederholt anhören');
          k.addEventListener('click', () => {
            var an = k.classList.contains('laeuft');
            this.stoppe();
            if (!an) this.wiederhole(this.toene[a], this.toene[b], k);
          });
        });
      }
      // Zwei Töne und eine kurze Pause, höchstens 60-mal
      wiederhole(x, y, k) {
        var f = [];
        for (var i = 0; i < 60; i++)
          f.push({ m: x.m, t: i * 1600, d: 600, noten: x }, { m: y.m, t: i * 1600 + 600, d: 600, noten: y });
        k.classList.add('laeuft');
        k.setAttribute('aria-pressed', 'true');
        this.spieler.spiele(f, {
          zeig: l => this.klingt(l.map(z => z.noten)),
          ende: () => {
            k.classList.remove('laeuft');
            k.setAttribute('aria-pressed', 'false');
          },
        });
      }

      // ---------- Lösung ----------
      vorschlag() {
        if (this.ziel) return this.fundstellen();
        if (!this.anzahl) return super.vorschlag();
        var w = this.bass ? [this.basstoene()] : this.kurzeWege();
        if (!w || !w[0].length) return '';
        return w
          .map((v, s) => {
            var T = v.map(a => this.toene[a]),
              h = T.slice(1).map((x, i) => Math.abs(x.m - T[i].m));
            return (
              this.titel(s) + ': ' + T.map(x => x.name).join(' – ') + (h.length ? ' (' + h.join(', ') + ' HTS)' : '')
            );
          })
          .join(' / ');
      }
      // Der tiefste klingende Ton in der untersten Notenzeile
      basstoene() {
        var T = this.toene,
          u = Math.max.apply(
            null,
            this.frei.map(a => T[a].system),
          ),
          l = this.frei.filter(a => T[a].system === u),
          aus = [];
        l.forEach(a => {
          var tief = this.klingend(l, T[a].t).reduce((p, q) => (T[q].m < T[p].m ? q : p));
          if (aus.indexOf(tief) < 0) aus.push(tief);
        });
        return aus;
      }
      // Kürzester Weg für alle Stimmen zusammen: Liegende Töne bleiben, die übrigen gehen der Höhe nach weiter.
      // Nur möglich, wenn in jedem Moment genau so viele Töne klingen, wie Stimmen verlangt sind.
      kurzeWege() {
        var T = this.toene,
          hoch = (a, b) => T[a].m - T[b].m,
          n = this.anzahl,
          jetzt = null,
          w = [];
        for (var t of this.momente) {
          var l = this.klingend(this.frei, t).sort(hoch);
          if (l.length !== n) return null;
          if (!jetzt) {
            jetzt = l;
            w = l.map(a => [a]);
            continue;
          }
          var neu = l.filter(a => jetzt.indexOf(a) < 0);
          jetzt
            .map((a, s) => s)
            .filter(s => l.indexOf(jetzt[s]) < 0)
            .sort((p, q) => hoch(jetzt[p], jetzt[q]))
            .forEach((s, i) => {
              w[s].push(neu[i]);
              jetzt[s] = neu[i];
            });
        }
        return w.length ? w : null;
      }

      abstand(a, b) {
        return QLEF.analyse.abstand(this.toene[a], this.toene[b]);
      }
      // Ohne Stufe im Ziel (Tritonus, Zahl) zählt nur der Klang, sonst auch die Schreibweise
      trifft(l) {
        var z = this.ziel;
        return z.st === undefined ? Math.abs(l.h) === z.h : l.st === z.st && (z.art ? l.art === z.art : !!l.art);
      }
      // Alle Paare, die passen, die nächstgelegenen zuerst, gleiche Töne nur einmal
      treffer() {
        if (!this.frei) return [];
        var T = this.toene,
          da = {},
          l = [];
        this.frei.forEach((a, i) =>
          this.frei.slice(i + 1).forEach(b => {
            if (this.trifft(this.abstand(a, b))) l.push([a, b].sort((p, q) => T[p].t - T[q].t || T[p].m - T[q].m));
          }),
        );
        return l
          .sort((p, q) => T[p[1]].t - T[p[0]].t - (T[q[1]].t - T[q[0]].t) || T[p[0]].t - T[q[0]].t)
          .filter(p => {
            var k = p
              .map(a => T[a].name + T[a].oktave)
              .sort()
              .join();
            return !da[k] && (da[k] = true);
          });
      }
      // Zum Aufklappen stehen beim Intervall die Fundstellen da, nicht nur sein Name
      get gesucht() {
        return !this.ziel
          ? super.gesucht
          : {
              text: this.vorschlag(),
              art: this.hochgeladen ? 'moeglich' : 'vorschlag',
              titel: this.hochgeladen ? 'Mögliche typische Lösung' : 'Lösungsvorschlag',
            };
      }
      fundstellen() {
        var l = this.treffer(),
          T = this.toene;
        if (!l.length) return '';
        return (
          this.ziel.name +
          ': ' +
          l
            .slice(0, 4)
            .map(p => {
              var x = T[p[0]],
                y = T[p[1]],
                h = Math.abs(x.m - y.m);
              return (
                x.name +
                ' – ' +
                y.name +
                ' (' +
                (x.takt === y.takt ? 'Takt ' + (x.takt + 1) : 'Takt ' + (x.takt + 1) + ' und ' + (y.takt + 1)) +
                (this.ziel.h === undefined || this.ziel.tritonus ? ', ' + h + ' HTS' : '') +
                ')'
              );
            })
            .join(', ') +
          (l.length > 4 ? ' und weitere' : '')
        );
      }

      // ---------- Checken ----------
      regelZiel() {
        var z = this.ziel,
          v = this.wege[0],
          zahl = z.st === undefined && !z.tritonus,
          kein = z.tritonus ? 'kein ' : zahl ? 'nicht ' : 'keine ';
        if (!this.treffer().length) return { hinweis: 'Gesucht: ' + z.name + '. Das kommt in diesem Stück nicht vor.' };
        if (v.length < 2)
          return { hinweis: v.length ? 'Markiere noch einen zweiten Ton.' : 'Markiere zwei Töne.', leer: true };
        var l = this.abstand(v[0], v[1]);
        if (this.trifft(l))
          return {
            gut:
              'Richtig, ' +
              (zahl ? (z.h === 1 ? 'das ist ' : 'das sind ') : 'das ist ' + (z.tritonus ? 'ein ' : 'eine ')) +
              z.name +
              '.',
          };
        return {
          falsch: v,
          maengel: [
            Math.abs(l.h) > 12
              ? 'Diese Töne liegen mehr als eine Oktave auseinander.'
              : z.art && l.st === z.st
                ? 'Eine ' + QLEF.analyse.STUFEN[z.st] + ' ist es, aber ' + kein + z.name.split(' ')[0] + '.'
                : z.art && l.h === z.h
                  ? 'Der Abstand klingt richtig, aber so geschrieben ist es ' + kein + QLEF.analyse.STUFEN[z.st] + '.'
                  : (zahl ? (z.h === 1 ? 'Das ist ' : 'Das sind ') : 'Das ist ') + kein + z.name + '.',
          ],
        };
      }
      regel() {
        var l = this.gesucht;
        if (!l.text) return { hinweis: 'Für dieses Stück gibt es keinen Lösungsvorschlag.' };
        var e = !this.anzahl
          ? this.regelLeiter(l)
          : l.art === 'lehrkraft'
            ? this.regelWege(l)
            : this.bass
              ? this.regelBass()
              : { maengel: this.laengen() };
        if (!e) {
          console.warn(
            'qlef-markieren: Diese Lösung lässt sich nicht prüfen, erlaubte Formen stehen in elements/mark.js:',
            l.text,
          );
          return { hinweis: 'Diese Lösung lässt sich nicht automatisch prüfen.' };
        }
        if (l.art === 'moeglich')
          e.zusatz = 'Verglichen mit einer möglichen typischen Lösung, andere Deutungen sind möglich.';
        return e;
      }
      // Ohne Rückgabe ist die Lösung nicht lesbar
      regelLeiter(l) {
        var L = QLEF.analyse.findeLeiter(l.text);
        if (!L) return;
        var fehlt = 0,
          f = [];
        this.frei.forEach(a => {
          var drin = L.toene.some(n => gleich(n, this.toene[a].name)),
            an = this.eigen.has(a);
          if (an && !drin) f.push(a);
          if (!an && drin) fehlt++;
        });
        return {
          falsch: f,
          maengel: [
            f.length &&
              menge(f.length, 'Ein markierter Ton gehört', 'markierte Töne gehören') +
                ' nicht zur Tonleiter, rot markiert.',
            fehlt && menge(fehlt, 'Ein leitereigener Ton fehlt', 'leitereigene Töne fehlen') + ' noch.',
          ],
        };
      }
      regelBass() {
        var B = this.basstoene(),
          v = this.wege[0],
          f = v.filter(a => B.indexOf(a) < 0),
          fehlt = B.filter(a => v.indexOf(a) < 0).length;
        return {
          falsch: f,
          maengel: [
            f.length &&
              menge(f.length, 'Ein markierter Ton ist kein Basston', 'markierte Töne sind keine Basstöne') +
                ', rot markiert.',
            fehlt && menge(fehlt, 'Ein Basston fehlt', 'Basstöne fehlen') + ' noch.',
          ],
        };
      }
      // Sätze zu jedem Akkordwechsel, der kürzer ginge
      laengen() {
        var z = this.unfertig();
        if (z.length) return z;
        var T = this.toene,
          K = this.kurzeWege(),
          summe = (w, i) =>
            w.reduce(
              (s, v) =>
                s +
                Math.abs(
                  T[this.klingend(v, this.momente[i]).pop()].m - T[this.klingend(v, this.momente[i + 1]).pop()].m,
                ),
              0,
            );
        var nr = i => this.nummern.indexOf(this.momente[i]) + 1; // graue Akkorde zählen mit
        for (var i = 0; i < this.momente.length - 1; i++) {
          var du = summe(this.wege, i),
            k = summe(K, i);
          if (du > k)
            z.push(
              'Vom ' +
                nr(i) +
                '. zum ' +
                nr(i + 1) +
                '. Akkord geht es kürzer: zusammen ' +
                k +
                ' statt ' +
                du +
                ' HTS.',
            );
        }
        return z;
      }
      regelWege(l) {
        // Ein / trennt die Stimmen
        var W = l.text.split('/').map(QLEF.analyse.toene),
          z = [],
          f = [];
        if (!W.every(Boolean) || W.length !== this.anzahl) return;
        W = W.map(w => w.map(t => t.name));
        // Zuerst die Stimmen zuordnen, die genau passen
        var offen = this.wege
          .map((v, s) => s)
          .filter(s => {
            var i = W.findIndex(
              w => w.length === this.wege[s].length && w.every((n, j) => gleich(n, this.toene[this.wege[s][j]].name)),
            );
            if (i < 0) return true;
            W.splice(i, 1);
          });
        offen.forEach(s => {
          var v = this.wege[s],
            n = this.anzahl === 1 ? W[0].length - v.length : this.luecken(s);
          if (n > 0) z.push(this.titel(s) + ': ' + menge(n, 'Ein Ton fehlt', 'Töne fehlen') + ' noch.');
          else if (this.anzahl > 1) z.push(this.titel(s) + ' weicht von der Lösung ab.');
          else if (n < 0) z.push(menge(-n, 'Ein Ton ist', 'Töne sind') + ' zu viel markiert.');
          else {
            v.forEach((a, j) => {
              if (!gleich(W[0][j], this.toene[a].name)) f.push(a);
            });
            z.push(menge(f.length, 'Ein Ton stimmt', 'Töne stimmen') + ' nicht, rot markiert.');
          }
        });
        return { falsch: f, maengel: z };
      }
      unfertig() {
        return this.wege
          .map((v, s) => {
            var n = this.luecken(s);
            return n && this.titel(s) + ': ' + menge(n, 'Ein Ton fehlt', 'Töne fehlen') + ' noch.';
          })
          .filter(Boolean);
      }
    },
    [
      ['checken', 'Knopf „Checken“'],
      [
        'kontext',
        'Kontext',
        [
          [null, 'Lernen'],
          ['leisten', 'Leisten: „Absenden“ statt „Checken“, ohne Rückmeldung und ohne Lösung'],
        ],
      ],
      ['gesucht-verdeckt', 'Gesuchtes nicht anzeigen, etwa für Höraufgaben'],
      ['fehler-markieren', 'Checken markiert Fehler rot und sagt, was fehlt'],
      [
        'stimmen',
        'Was wird markiert?',
        [
          [null, 'leitereigene Töne'],
          ['1', 'eine Stimme'],
          ['2', 'zwei Stimmen'],
          ['3', 'drei Stimmen'],
          ['4', 'vier Stimmen'],
          ['bass', 'Basstöne'],
        ],
      ],
      [
        'hts',
        'Halbtonschritte an den Linien',
        [
          [null, 'nicht zeigen'],
          ['', 'in den Noten und auf der Klaviatur'],
          ['noten', 'nur in den Noten'],
          ['klaviatur', 'nur auf der Klaviatur'],
        ],
      ],
      ['intervalle', 'Knöpfe zum Wiederholen der Tonschritte'],
      ['graue-takte', 'Graue Takte, nur zum Hören (etwa 1 oder 1 3)', 'text'],
    ],
  );
})();
