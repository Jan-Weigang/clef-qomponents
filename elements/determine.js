// Aufgabentyp „Intervalle bestimmen“: Unter je zwei aufeinanderfolgenden Tönen einer Melodie steht ein Feld. Antippen öffnet die Auswahl.
//   <qlef-bestimmen>…</qlef-bestimmen>              komplett, etwa „kleine Terz“
//   <qlef-bestimmen aufgabe="stufe hts name">…                       Unteraufgaben nacheinander an denselben Noten
// Attribute:
//   aufgabe="hts"      nur Halbtonschritte, 0 bis 12
//   aufgabe="stufe"    nur grob: Prime bis Oktave
//   aufgabe="name"     komplett: Größe und Stufe (voreingestellt)
//                      Mehrere mit Leerzeichen, in dieser Reihenfolge: Ist eine richtig gecheckt, kommt die nächste, das Ergebnis bleibt im Feld stehen
//   checken            Knopf „Checken“, von selbst an. Bei mehreren Unteraufgaben ist er immer da
//   fehler-markieren   von selbst an: Beim Checken werden falsche Felder rot, und es steht da, wie viele fehlen. Mit "false" meldet es nur richtig oder falsch
//   hilfestellung      Hilfe zum Intervall, dessen Feld offen ist oder unter der Maus liegt, mit dem Zusatz „button“ erst nach Druck auf „Hilfestellung“:
//             stufen     zählt in den Noten die Stammtöne vom unteren zum oberen Ton, darunter I. II. III.
//             klaviatur  zählt auf der Klaviatur die Halbtonschritte als Punkte und Linien
//             Ohne eins der beiden Wörter gibt es beides
// Solange ein Feld offen ist oder die Maus darauf steht, leuchten seine beiden Töne in den Noten und auf der Klaviatur.
// Gelesen wird die oberste Notenzeile, bei mehreren Tönen zugleich der höchste. Haltebögen zählen als ein Ton, Pausen trennen nicht.
// Intervalle über eine Oktave hinaus bekommen kein Feld. gesucht hat keine Wirkung, weil die Noten die Lösung eindeutig festlegen.
// Bei Halbtonschritten zählt der Klang, bei Stufe und Name die Schreibweise: F mit dem H darüber ist eine überm. Quarte, H mit dem F darüber eine verm. Quinte, egal welcher Ton zuerst kommt.
(function () {
  var A = QLEF.analyse,
    GROESSEN = ['kleine', 'große', 'reine', 'verm.', 'überm.'],
    STUFENPLATZ = 24, // Zeile für die römischen Zahlen, nur mit hilfestellung
    LANG = { 'verm.': 'verminderte', 'überm.': 'übermäßige' },
    // wort: Überschrift der Unteraufgabe, zeilen: Platz im Feld
    AUFGABEN = {
      stufe: { wort: 'Stufe', frage: 'Welche Stufe?', zeilen: 1 },
      hts: { wort: 'Halbtonschritte', frage: 'Wie viele Halbtonschritte?', zeilen: 1 },
      name: { wort: 'Genaues Intervall', frage: 'Welches Intervall genau?', zeilen: 2 },
    },
    STIL =
      '.feld{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;border:2px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:4px;background:var(--papier);line-height:1.2;font-weight:700;white-space:nowrap;touch-action:manipulation}' +
      '.feld .plus{font-size:1.35em;line-height:1;opacity:.5}.feld .fest{font-weight:400}.feld[aria-expanded=true]{outline:3px solid var(--klang);outline-offset:1px}' +
      QLEF.stammtoene.stil +
      '.feld.falsch{border-color:var(--falsch);border-style:dashed}.feld.falsch .neu{color:var(--falsch)}' +
      QLEF.auswahl.stil +
      '.auswahl p{margin:0 0 8px;font-weight:700}.wahl{display:grid;grid-template-columns:repeat(var(--spalten),minmax(0,1fr));gap:6px;margin-bottom:12px}.wahl button{min-width:44px;height:44px;padding:0 8px;border:1px solid currentColor;background:none}.eng{padding:10px 8px}.eng .wahl{gap:4px}.eng .wahl button{min-width:0;padding:0 3px;font-size:15px}' +
      '.wahl button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}.auswahl .weg:disabled{opacity:.4;cursor:default}' +
      '@media print{.feld .plus{visibility:hidden}}';
  var neu = QLEF.neu;
  var menge = QLEF.menge;
  function hts(h, lang) {
    return h + (lang ? (h === 1 ? ' Halbtonschritt' : ' Halbtonschritte') : ' HTS');
  }

  QLEF.typ(
    'qlef-bestimmen',
    'Intervalle bestimmen',
    class extends QLEF.Aufgabe {
      get standard() {
        return ['checken', 'fehler-markieren'];
      }
      aufbau() {
        var w = this.shadowRoot,
          alle = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(Boolean);
        this.aufgaben = alle.filter((a, i) => AUFGABEN[a] && alle.indexOf(a) === i);
        alle.forEach(a => {
          if (!AUFGABEN[a]) console.warn('qlef-bestimmen: aufgabe kennt „' + a + '“ nicht, nur stufe, hts und name');
        });
        if (!this.aufgaben.length) this.aufgaben = ['name'];
        neu('style', { textContent: STIL }, w);
        if (this.aufgaben.length > 1)
          this.teile = new QLEF.Unteraufgaben(
            this,
            this.aufgaben.map(a => AUFGABEN[a].wort),
          );
        this.auswahl = neu('div', { className: 'auswahl' }, w);
        this.auswahl.setAttribute('role', 'group');
        this.box = QLEF.auswahl(this.auswahl, true); // immer unter dem Feld, damit die Noten zu sehen bleiben
        this.pruefung = new QLEF.Pruefung(
          this,
          () => this.regel(),
          richtig => this.gecheckt(richtig),
        );
        if (this.pruefung.gewollt || this.teile) this.pruefung.legeKnopf();
        // Ohne offenes Feld wäre nach dem Druck nichts zu sehen, deshalb geht eins auf: das letzte oder das erste leere
        this.hilfeknopf = this.legeHilfe(this.hilfeworte, () => {
          if (this.hilfe && this.offen < 0 && this.paare.length) {
            var leer = this.paare.findIndex((p, i) => !this.voll(this.eingaben[this.jetzt][i], this.jetzt));
            this.oeffne(this.zuletzt >= 0 ? this.zuletzt : Math.max(0, leer));
          } else this.zeigePaar();
        });
        this.zurueckknopf('Eingaben löschen', () => {
          this.leere();
          this.male();
          this.meldeEingabe();
        });
        w.addEventListener('keydown', e => {
          if (e.key === 'Escape' && this.offen >= 0) {
            e.preventDefault();
            this.schliesse(true);
          }
        });
        this.daneben = e => {
          var p = e.composedPath();
          if (
            p.indexOf(this.auswahl) < 0 &&
            p.indexOf(this.hilfeknopf) < 0 &&
            !this.felder.some(f => p.indexOf(f) >= 0)
          )
            this.schliesse();
        };
        this.paare = [];
        this.felder = [];
        this.offen = this.ueber = this.zuletzt = -1;
        this.rest = [];
        this.leere();
      }
      disconnectedCallback() {
        super.disconnectedCallback();
        if (this.box) this.schliesse();
      }
      // eingaben[aufgabe][Nummer des Paars]: stufe 0 bis 7, hts 0 bis 12, name {art,st}
      leere() {
        this.schliesse();
        this.eingaben = { stufe: [], hts: [], name: [] };
        this.schritt = 0;
        this.fertig = false;
        this.pruefung.vergiss();
      }
      get jetzt() {
        return this.aufgaben[this.schritt];
      }
      get fertige() {
        return this.aufgaben.slice(0, this.schritt);
      }
      get zeilen() {
        return this.aufgaben.reduce((n, a) => Math.max(n, this.zeilenBei(a)), 0);
      }
      // Der vollständige Name ersetzt die Stufe, die schon dasteht
      zeilenBei(a) {
        var l = this.aufgaben.slice(0, this.aufgaben.indexOf(a) + 1);
        return l.reduce((n, x) => n + (x === 'stufe' && l.indexOf('name') >= 0 ? 0 : AUFGABEN[x].zeilen), 0);
      }

      // ---------- Platz unter den Noten ----------
      // Unsichtbarer Liedtext unter jeder Note: OSMD rückt die Noten dann weit genug auseinander und lässt darunter Platz, auch bei Zeilenumbruch
      vorLaden(text, o) {
        text = super.vorLaden(text, o);
        var p = QLEF.stammtoene.reserviere(text, o, {
          wort: this.aufgaben.join() === 'hts' ? '12 HTS' : 'Sekunde',
          zeilen: Math.max(2, this.zeilen) + (this.hilft('stufen') ? 1 : 0),
          nurOben: true,
        });
        this.platzvers = p.vers;
        return p.xml;
      }

      hilft(wort) {
        var l = this.hilfeworte.filter(w => w !== 'button');
        return this.ist('hilfestellung') && (l.indexOf(wort) >= 0 || !/stufen|klaviatur/.test(l));
      }

      gezeichnet() {
        var neuesStueck = this.osmd !== this.stueck;
        if (neuesStueck) {
          this.stueck = this.osmd;
          this.leere();
          this.zuletzt = -1;
        }
        this.ueber = -1;
        this.schliesse();
        // Ein Ton pro Moment: der höchste der obersten Zeile
        var M = [];
        this.toene.forEach(x => {
          if (x.m === undefined || x.pause || x.haelt || x.vorschlagsnote || x.system) return;
          var v = M[M.length - 1];
          if (v && Math.abs(v.t - x.t) < 1e-6) {
            if (x.m > v.m) M[M.length - 1] = x;
          } else M.push(x);
        });
        this.paare = M.slice(1)
          .map((y, i) => Object.assign({ x: M[i], y: y }, A.abstand(M[i], y)))
          .filter(p => p.st < 8 && p.h >= 0 && p.h <= 12 && (p.art || this.aufgaben.indexOf('name') < 0));
        if (this.paare.length < M.length - 1)
          console.warn(
            'qlef-bestimmen: ' +
              (M.length - 1 - this.paare.length) +
              ' Intervall(e) ohne Feld, weil sie größer als eine Oktave oder ungewöhnlich geschrieben sind',
          );
        if (!this.paare.length) this.melde('Hier gibt es keine Intervalle zum Bestimmen.');
        this.stelleFelder();
        this.male();
        if (neuesStueck) this.merken.stelleHer();
      }
      stelleFelder() {
        var z = +this.getAttribute('zoom') || 1,
          oben = QLEF.stammtoene.platz(this, this.platzvers),
          tiefer = this.hilft('stufen') ? STUFENPLATZ * z : 0,
          r = this.feld.getBoundingClientRect(),
          dx = this.feld.scrollLeft - r.left,
          dy = this.feld.scrollTop - r.top,
          breit = (this.aufgaben.join() === 'hts' ? 58 : 78) * z,
          hoch = (this.zeilen * 18 + (this.zeilen === 1 ? 22 : 12)) * z,
          mitte = x => {
            var k = x.kopf.getBoundingClientRect();
            return k.left + k.width / 2;
          };
        // Dieselbe Höhe in den Koordinaten der Noten, für die römischen Zahlen
        var ins = this.feld.querySelector('svg').getScreenCTM().inverse();
        this.platz = {};
        for (var s in oben) this.platz[s] = new DOMPoint(0, oben[s]).matrixTransform(ins).y;
        this.felder.forEach(f => f.remove());
        var ende = {}; // rechter Rand des vorigen Felds je Druckzeile, damit sich keine berühren
        this.felder = this.paare.map((p, i) => {
          // Bei einem Zeilenumbruch steht das Feld in der nächsten Zeile vor dem zweiten Ton
          var um = this.zeile(p.x) !== this.zeile(p.y),
            x = um ? mitte(p.y) - breit / 2 - 2 : (mitte(p.x) + mitte(p.y)) / 2;
          var id = this.zeile(p.y) + '/0',
            links = Math.max(0, x - breit / 2 + dx, (ende[id] === undefined ? -9 : ende[id]) + 6);
          ende[id] = links + breit;
          var f = neu('button', { type: 'button' }, this.feld);
          f.style.cssText =
            'width:' +
            breit +
            'px;height:' +
            hoch +
            'px;font-size:' +
            15 * z +
            'px;left:' +
            links +
            'px;top:' +
            (oben[id] + 2 + tiefer + dy) +
            'px';
          // Das Feld liegt über den Noten, sie sollen das Antippen nicht auch bekommen
          ['pointerdown', 'pointermove', 'pointerup'].forEach(n => f.addEventListener(n, e => e.stopPropagation()));
          f.addEventListener('pointerenter', e => {
            if (e.pointerType !== 'mouse' || this.spieler.laeuft) return;
            this.ueber = i;
            this.rest = [];
            this.zeigePaar();
          });
          f.addEventListener('pointerleave', () => {
            if (this.ueber !== i) return;
            this.ueber = -1;
            this.zeigePaar();
          });
          f.addEventListener('click', e => {
            e.stopPropagation();
            if (this.offen === i) this.schliesse();
            else this.oeffne(i);
          });
          return f;
        });
      }

      // ---------- Felder ----------
      voll(e, a) {
        return a === 'name' ? !!e && e.art !== undefined && e.st !== undefined : e !== undefined;
      }
      male() {
        this.felder.forEach((f, i) => {
          var e = this.eingaben[this.jetzt][i],
            rot = this.pruefung.falsch.has(i),
            sagt = [],
            zeile = (t, k) => neu('span', { textContent: t, className: k }, f),
            name = this.jetzt === 'name';
          f.textContent = '';
          f.className = 'feld' + (rot ? ' falsch' : '');
          f.setAttribute('aria-expanded', this.offen === i);
          // Erledigtes bleibt stehen. Zum genauen Intervall gehört die schon bestimmte Stufe, sie rückt neben die Größe
          var fest = this.fertige,
            stufe = fest.indexOf('stufe') >= 0 ? A.STUFEN[this.eingaben.stufe[i]] : '',
            da = fest.indexOf('name') >= 0 && this.voll(this.eingaben.name[i], 'name') ? this.eingaben.name[i] : null;
          var leer = e === undefined || (name && !(e.art !== undefined || (e.st !== undefined && !stufe)));
          if (da) {
            zeile(da.art, 'fest');
            zeile(A.STUFEN[da.st], 'fest');
            sagt.push((LANG[da.art] || da.art) + ' ' + A.STUFEN[da.st]);
          }
          if (name) {
            if (leer) zeile('+', 'plus');
            else if (e.art !== undefined) zeile(e.art, 'neu');
            if (stufe) zeile(stufe, 'fest');
            else if (!leer) zeile(e.st === undefined ? '…' : A.STUFEN[e.st], 'neu');
            if (!leer && e.art === undefined) f.prepend(neu('span', { textContent: '…', className: 'neu' }));
            if (!leer)
              sagt.push((e.art ? LANG[e.art] || e.art : '') + ' ' + (e.st === undefined ? '' : A.STUFEN[e.st]));
          } else if (stufe && !da) zeile(stufe, 'fest');
          if (stufe) sagt.push(stufe);
          if (fest.indexOf('hts') >= 0) {
            var h = this.eingaben.hts[i]; // bei kontext="leisten" geht es auch mit leeren Feldern weiter
            zeile(h === undefined ? '–' : hts(h), 'fest');
            sagt.push(h === undefined ? 'keine Angabe' : hts(h, true));
          }
          if (!name) {
            if (leer) zeile('+', 'plus');
            else {
              zeile(this.jetzt === 'hts' ? hts(e) : A.STUFEN[e], 'neu');
              sagt.push(this.jetzt === 'hts' ? hts(e, true) : A.STUFEN[e]);
            }
          }
          f.setAttribute(
            'aria-label',
            ['Intervall ' + (i + 1)].concat(sagt, leer ? 'noch offen' : [], rot ? 'stimmt noch nicht' : []).join(', '),
          );
        });
        if (this.teile) this.teile.zeige(this.schritt, this.geschafft);
      }
      // Als Text wie in den Feldern, Halbtonschritte als Zahl
      get eingabe() {
        var a = this.jetzt;
        return this.paare.map((p, i) => {
          var e = this.eingaben[a][i];
          if (!this.voll(e, a)) return null;
          return a === 'hts' ? e : a === 'stufe' ? A.STUFEN[e] : (LANG[e.art] || e.art) + ' ' + A.STUFEN[e.st];
        });
      }
      get sicherung() {
        var E = this.eingaben;
        return this.schritt || this.aufgaben.some(a => E[a].some(e => e !== undefined))
          ? { schritt: this.schritt, eingaben: E }
          : null;
      }
      // JSON macht aus leeren Feldern null
      stelleHer(s) {
        this.schritt = s.schritt;
        for (var a in this.eingaben) this.eingaben[a] = s.eingaben[a].map(e => (e === null ? undefined : e));
        this.male();
      }
      get unteraufgabe() {
        return this.jetzt;
      }
      get geschafft() {
        return !!this.fertig;
      }
      // Wer etwas ändert, sieht erst nach dem nächsten Checken wieder, was stimmt
      setze(i, e) {
        this.eingaben[this.jetzt][i] = e;
        this.pruefung.vergiss();
        this.fertig = false;
        this.male();
        this.meldeEingabe();
      }

      // ---------- Auswahl ----------
      oeffne(i) {
        if (this.offen < 0) document.addEventListener('click', this.daneben);
        this.offen = this.zuletzt = i;
        this.stoppe();
        this.male();
        this.baueAuswahl(new Set());
        this.box.zeige(this.felder[i]);
        this.zeigePaar();
      }
      schliesse(zurueck) {
        if (!(this.offen >= 0)) return;
        var f = this.felder[this.offen];
        this.offen = -1;
        this.box.weg();
        document.removeEventListener('click', this.daneben);
        this.male();
        this.zeigePaar();
        if (zurueck && f) f.focus({ preventScroll: true });
      }
      // beruehrt: Was in dieser Auswahl schon gewählt wurde. Beim Namen schließt sie erst, wenn Größe und Stufe angetippt sind
      baueAuswahl(beruehrt) {
        var i = this.offen,
          a = this.jetzt,
          e = this.eingaben[a][i],
          q = this.auswahl,
          stufe = this.fertige.indexOf('stufe') >= 0 ? this.eingaben.stufe[i] : undefined,
          reihe = (werte, texte, spalten, an, tu) => {
            var w = neu('div', { className: 'wahl' }, q);
            w.style.setProperty('--spalten', spalten);
            werte.forEach((v, j) => {
              var b = neu('button', { type: 'button', textContent: texte[j] }, w);
              b.setAttribute('aria-pressed', an === v);
              b.addEventListener('click', () => tu(v));
            });
          },
          fertig = v => {
            this.setze(i, v);
            this.schliesse(true);
          };
        q.textContent = '';
        var frage = a === 'name' && stufe !== undefined ? 'Welche ' + A.STUFEN[stufe] + '?' : AUFGABEN[a].frage;
        neu('p', { textContent: frage }, q);
        q.setAttribute('aria-label', frage);
        if (a === 'hts') reihe([...Array(13).keys()], [...Array(13).keys()], 7, e, fertig);
        else if (a === 'stufe') reihe([...Array(8).keys()], A.STUFEN, 4, e, fertig);
        else {
          var teil = (was, v) => {
            var n = Object.assign({}, e);
            n[was] = v;
            if (stufe !== undefined) n.st = stufe;
            beruehrt.add(was);
            this.setze(i, n);
            if (stufe !== undefined || beruehrt.size > 1) return this.schliesse(true);
            this.baueAuswahl(beruehrt);
            [].find
              .call(q.querySelectorAll('[aria-pressed=true]'), b => b.textContent === (was === 'art' ? v : A.STUFEN[v]))
              .focus({ preventScroll: true });
          };
          reihe(GROESSEN, GROESSEN, 5, e && e.art, v => teil('art', v));
          if (stufe === undefined) reihe([...Array(8).keys()], A.STUFEN, 4, e && e.st, v => teil('st', v));
        }
        var weg = neu(
          'button',
          { type: 'button', className: 'weg', textContent: 'Eingabe löschen', disabled: e === undefined },
          q,
        );
        weg.addEventListener('click', () => fertig(undefined));
        this.box.lege();
      }

      // ---------- Die beiden Töne und die Hilfestellung ----------
      // Das Paar des offenen Felds, sonst das unter der Maus
      get paar() {
        return this.paare[this.offen >= 0 ? this.offen : this.ueber];
      }
      zeigePaar() {
        this.markiere();
        this.klingt(this.rest);
        this.maleStammtoene();
      }
      // Solange ein Paar zu sehen ist, leuchtet nur dieses. Beim Abspielen leuchtet, was klingt
      klingt(liste) {
        var p = this.paar;
        this.rest = liste;
        super.klingt(p && !this.spieler.laeuft ? [p.x, p.y] : liste);
      }
      markiere() {
        var p = this.paar;
        if (!p) return super.markiere();
        QLEF.sende(this, 'qlef-highlight', {
          range: this.toene.filter(x => x.m !== undefined).map(x => x.m),
          notes: [p.x, p.y].filter((x, i) => !i || x.m !== p.x.m).map(x => ({ midi: x.m, name: x.name })),
          paths: [], // nur die Namen auf die Tasten, sie leuchten schon
          count: this.hilfe && this.hilft('klaviatur') ? { von: Math.min(p.x.m, p.y.m), zahl: p.h } : null,
        });
      }
      // Wie bei <qlef-intervall>, nur ohne Ablauf
      maleStammtoene() {
        var p = this.hilfe && this.hilft('stufen') && this.paar;
        QLEF.stammtoene.male(this, p && p.x, p && p.y, this.platz);
      }

      // ---------- Checken und Lösung ----------
      stimmt(i) {
        var p = this.paare[i],
          e = this.eingaben[this.jetzt][i];
        return this.jetzt === 'hts'
          ? e === p.h
          : this.jetzt === 'stufe'
            ? e === p.st
            : e.art === p.art && e.st === p.st;
      }
      regel() {
        if (!this.paare.length) return;
        var leer = 0,
          falsch = [],
          weiter = this.aufgaben[this.schritt + 1];
        this.paare.forEach((p, i) => {
          if (!this.voll(this.eingaben[this.jetzt][i], this.jetzt)) leer++;
          else if (!this.stimmt(i)) falsch.push(i);
        });
        return {
          falsch: falsch,
          maengel: [
            falsch.length &&
              menge(falsch.length, 'Ein Intervall stimmt', 'Intervalle stimmen') + ' noch nicht, rot markiert.',
            leer && menge(leer, 'Ein Feld fehlt', 'Felder fehlen') + ' noch.',
          ],
          weiter: !!weiter,
          gut: weiter && 'Alles richtig. Weiter mit: ' + AUFGABEN[weiter].wort + '.',
        };
      }
      // Ist alles richtig, kommt die nächste Unteraufgabe
      gecheckt(richtig) {
        this.schliesse();
        if (richtig && this.schritt < this.aufgaben.length - 1) this.schritt++;
        else if (richtig) this.fertig = true;
        this.male();
      }
      // Die Lösung nennt nur, was gefragt ist
      vorschlag() {
        var l = this.aufgaben,
          name = l.indexOf('name') >= 0;
        return this.paare
          .map(
            p =>
              p.x.name +
              ' – ' +
              p.y.name +
              ': ' +
              [
                name ? (LANG[p.art] || p.art) + ' ' + A.STUFEN[p.st] : l.indexOf('stufe') >= 0 ? A.STUFEN[p.st] : '',
                l.indexOf('hts') >= 0 ? hts(p.h) : '',
              ]
                .filter(Boolean)
                .join(', '),
          )
          .join(' / ');
      }
      get gesucht() {
        return { text: this.vorschlag(), art: 'vorschlag', titel: 'Lösung' };
      }
    },
    [
      [
        'aufgabe',
        'Was wird bestimmt?',
        [
          [null, 'das genaue Intervall'],
          ['stufe', 'nur die Stufe (grob)'],
          ['hts', 'nur Halbtonschritte'],
          ['stufe hts name', 'Stufe, Halbtonschritte, genaues Intervall nacheinander'],
        ],
      ],
      [
        'hilfestellung',
        'Hilfestellung',
        [
          [null, 'keine'],
          ['stufen klaviatur', 'Stufen in den Noten, Halbtonschritte auf der Klaviatur'],
          ['stufen klaviatur button', 'dasselbe erst per Button'],
        ],
      ],
      ['checken', 'Knopf „Checken“'],
      [
        'kontext',
        'Kontext',
        [
          [null, 'Lernen'],
          ['leisten', 'Leisten: „Absenden“ statt „Checken“, ohne Rückmeldung und ohne Lösung'],
        ],
      ],
      ['fehler-markieren', 'Checken markiert Fehler rot und sagt, was fehlt'],
    ],
  );
})();
