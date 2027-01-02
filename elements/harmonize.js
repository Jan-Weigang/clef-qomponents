// Aufgabentyp „Harmonisieren“: Oben steht die Melodie, darunter wählen Lernende pro Takt einen Akkord in Stufen und hören ihn mit.
// Neben einem gesetzten Akkord steht ein kleines Plus für einen zweiten im selben Takt. Er beginnt in der Taktmitte, im 3/4-Takt auf der dritten Zählzeit.
//   <qlef-harmonie abspielen tonart="E-Moll" stufen="i II iv V"> … MusicXML wie bei <qlef-notenblatt> … </qlef-harmonie>
// Zusätzliche Attribute:
//   tonart="E-Moll"            auch „fis-moll“, „E-Dorisch“ oder „A-harmonisch Moll“. Ohne Angabe bestimmt die Engine die Tonart aus der Melodie
//   leiter="E F♯ G A H C D"    eigene Leiter statt tonart, Grundton zuerst. Akkorde daraus sind leitereigen
//   stufen="i II iv V/D♯"      nur diese Stufen anbieten, Schreibweise siehe core/numerals.js. Nach dem Schrägstrich steht der Basston
//   gesucht="i iv – V"         ein Eintrag pro Takt, – für einen Takt ohne Akkord, „i/V“ für zwei Akkorde im Takt. Anderer Text erscheint unverändert, lässt sich dann aber nicht anhören
//   aufgabe="akkord"           Statt einer Stufe trägt man die Töne selbst ein, in einem Popover mit <qlef-eintragen>. Steht ein Dreiklang, Septakkord oder Sus-Akkord da, zeigt der Kasten seine Stufe, sonst „?“.
//   aufgabe="stufe akkord"     Zwei Unteraufgaben: erst nur die Stufen wählen, ohne Noten und Akkordnamen, dann stehen sie fest und werden in Noten umgesetzt.
//                              Nur der zweite Schritt lässt sich checken: Er vergleicht die Töne mit der gewählten Stufe. Die Lage ist frei, bei Slash-Stufen zählt der Basston.
//                              Ohne das Attribut gilt "stufe": Stufe wählen, die Noten kommen von selbst
//   lage="weit"                Akkorde in weiter Lage im Bassschlüssel: Grundton unten, darüber Quinte und Dezime. Sonst eng im Violinschlüssel
//   lage="vierstimmig"         Klaviersatz in zwei Notenzeilen: unten der Basston, darüber drei Stimmen mit kurzen Wegen, siehe core/voice-leading.js
//                              Bei eigenen Tönen bestimmt lage nur die Notenzeile, auch im Editor: "weit" Bassschlüssel, "vierstimmig" beide wie am Klavier. Wie weit die Töne auseinanderliegen und wie viele es sind, ist frei
//   hilfe="intervalle"         Hilfe im Editor für eigene Töne: Zahl der Halbtonschritte neben dem Akkord. Auch "terzen" (in Terzen umgeschichtet) und "klaviatur" (Punkte und Linien auf den Tasten), mehrere gehen.
//                              Mit dem Zusatz „button“ erst nach Druck auf die Lampe im Popover. Ohne eins der drei Wörter gilt "intervalle"
//   loesung                    „Lösung“ legt die gesuchten Akkorde wie Karteikarten über die eigenen, solange sie offen ist. Die eigene Wahl schaut gestrichelt dahinter hervor, ein Haken heißt gleich.
//                              Die eigenen Akkorde bleiben erhalten, Tippen auf einen Takt schließt die Lösung
//   merken                     das Gerät merkt sich die Akkorde
//   export                     Knopf über den Noten: Melodie und eigene Akkorde als MusicXML-Datei, mit Tempo und Akkordsymbolen, siehe core/export.js
//                              Es steht nur darin, was auch zu sehen ist: im ersten von zwei Schritten noch keine Akkorde, nie die Lösung
//   kontext="leisten"          Knopf „Absenden“, keine Lösung. qlef-submit meldet correct: null, nur bei aufgabe="stufe akkord" steht dort, ob die Töne zu den Stufen passen
// tonart, leiter, stufen und gesucht gelten nur für das hinterlegte Stück. Bei hochgeladenen Stücken lässt sich die Tonart auswählen.
//
// Eigene Markierungen legt das Projekt fest, direkt nach qlef-components.js. Die Engine selbst bringt keine mit:
//   QLEF.marken=[
//     {name:'Tonika',wenn:function(a){return a.stufe==='i'},css:'box-shadow:0 0 8px gold'},
//     {name:'Terzverwandt',wechsel:function(a,b){return a.dur&&b.dur&&(b.grund-a.grund+12)%12===4},css:'text-decoration:underline',cssVon:'…',cssNach:'…'}];
// wenn prüft einen Akkord, wechsel zwei benachbarte. css gilt für jeden beteiligten Kasten, cssVon nur für den ersten, cssNach nur für den zweiten.
// Akkord a: stufe („♭VI“), angabe (mit Basston, „V/D♯“), name („C“), grund (0 bis 11, C = 0), art (dur, moll, vermindert, uebermaessig, bei Sus-Akkorden ''), zusatz ('' bei Dreiklängen, sonst 7, m7, maj7, sus4 …, nur bei eigenen Tönen), dur (ja/nein, auch bei D7), eigen (leitereigen), toene ([{name,p,m}]).
(function () {
  var S = QLEF.stufen, // core/numerals.js
    STAMM = QLEF.analyse.STAMM,
    ANGEBOT = { dur: 'I ii iii IV V vi vii°', moll: 'i ii° ♭III iv v V ♭VI ♭VII' },
    ABSTAND = 37,
    HOCH = 56, // Abstand des Akkordkastens zur Notenzeile und seine Höhe in px
    VERSATZ = 28, // So viel schaut die eigene Wahl oben hinter der Lösung hervor, in px
    STIL =
      ':host{position:relative}.noten{position:relative}.schicht{position:absolute;left:0;top:0}' +
      '.takt{position:absolute;display:flex;align-items:flex-end;justify-content:center;padding:0 0 5px;border:0;border-radius:6px;font-weight:400;touch-action:manipulation}' +
      '.takt:hover:not(:disabled){background:var(--grau-leicht)}.takt[aria-expanded=true]{background:var(--grau-aktiv);box-shadow:inset 0 0 0 2px var(--klang)}' +
      '.k{box-sizing:border-box;display:block;min-width:46px;height:' +
      HOCH +
      'px;padding:4px 7px;border:2px solid var(--eigen);border-radius:4px;background:var(--papier);color:var(--tinte);font-weight:400;line-height:1.25;text-align:center;white-space:nowrap}' +
      '.k strong{display:block;font-size:20px}.k span{font-size:15px}' +
      S.stil +
      '.k.leer{border-style:dashed;border-color:currentColor;opacity:.65}.k.leer strong{line-height:42px}' +
      '.takt.dazu{padding-right:32px}.takt.mehr .k{min-width:28px;padding:4px 2px}.takt.eng .k{min-width:0;padding:4px 3px}' +
      // Lösung über den eigenen Akkorden
      '.takt.stimmt .k{position:relative}.haken{position:absolute;right:-10px;top:-10px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--akzent)}.haken svg{width:14px;height:14px;fill:var(--papier)}' +
      '.paar{position:relative;display:block}.paar .k:not(.meins){position:absolute;left:7px;right:-7px;top:' +
      VERSATZ +
      'px;border-style:solid;opacity:1}' +
      '.meins{border-style:dashed;color:color-mix(in srgb,var(--tinte) 55%,var(--papier))}.meins.weiter{border-color:color-mix(in srgb,var(--tinte) 35%,var(--papier));background:var(--papier)}' +
      QLEF.auswahl.stil +
      '.auswahl p{margin:0 0 10px;padding-right:36px;font-weight:700}.auswahl .zu{position:absolute;right:2px;top:2px;border:0}.auswahl small{font-size:15px;font-weight:400;margin-left:12px}.stufen{display:flex;flex-wrap:wrap;gap:10px}.stufen .k{min-width:62px;cursor:pointer}' +
      '.stufen .k[aria-pressed=true]{outline:3px solid var(--tinte);outline-offset:2px}.unten{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
      'button:disabled{opacity:.4;cursor:default}.takt:focus-visible{outline-offset:-3px}.loesung{display:grid;grid-template-columns:auto 1fr;align-items:center}.loesung>*{grid-column:2}.loesung .play{grid-area:1/1/3/2;margin-right:12px}.tonart{display:flex;align-items:center;gap:8px}select{font:inherit;padding:7px;border:2px solid var(--akzent);border-radius:8px;background:var(--papier);color:inherit}' +
      '.k.ohne-name strong{line-height:42px}.k.unklar{border-color:currentColor}.k.falsch{border-color:var(--falsch);border-style:dashed}.k.falsch strong{color:var(--falsch)}' +
      // Der Editor für eigene Töne. Was hier steht, gewinnt gegen :host im Inneren
      '.unten .hilfe{margin-left:auto}.unten .hilfe[aria-pressed=true]{background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent)}' +
      '.editor{max-width:100%;margin:0 auto;padding:0}' +
      '@media print{.k.leer{visibility:hidden}}';
  // Ansage vor dem Akkord, wenn die Lösung darüberliegt
  var WORTE = { '': '', stimmt: 'stimmt, ', anders: 'Lösung ', ergaenzt: 'Lösung ' };
  var AUFGABEN = { stufe: 'Stufen wählen', akkord: 'In Noten umsetzen' };
  var neu = QLEF.neu;
  function mod(x) {
    return ((x % 12) + 12) % 12;
  }

  function liste(text) {
    return text
      .trim()
      .split(/[\s|,]+/)
      .filter(Boolean);
  }

  function geschlecht(leiter) {
    var pc = leiter.map(QLEF.analyse.hoehe);
    return pc.indexOf(mod(pc[0] + 3)) < 0 && pc.indexOf(mod(pc[0] + 4)) >= 0 ? 'dur' : 'moll';
  }

  QLEF.typ(
    'qlef-harmonie',
    'Harmonisieren',
    class extends QLEF.Aufgabe {
      get standard() {
        return this.aufgaben.length > 1 ? ['checken', 'fehler-markieren'] : [];
      }
      // Was zu tun ist, der Reihe nach: stufe, akkord oder beides
      get aufgaben() {
        var l = liste((this.getAttribute('aufgabe') || '').toLowerCase());
        l = Object.keys(AUFGABEN).filter(a => l.indexOf(a) >= 0);
        return l.length ? l : ['stufe'];
      }
      get jetzt() {
        return this.aufgaben[this.schritt];
      }
      get unteraufgabe() {
        return this.hasAttribute('aufgabe') ? this.jetzt : undefined;
      }
      // Werden die Töne irgendwann selbst eingetragen?
      get selbst() {
        return this.aufgaben.indexOf('akkord') >= 0;
      }
      // Namen, Noten und Tasten verrieten den zweiten Schritt. Die offene Lösung darf sie zeigen
      get verdeckt() {
        return !!this.teile && !this.loesungOffen;
      }
      aufbau() {
        var w = this.shadowRoot;
        neu('style', { textContent: STIL }, w);
        this.schritt = 0;
        // Eigene Töne je Platz beim zweiten Schritt. Mit aufgabe="akkord" allein stehen sie gleich in this.akkorde
        this.noten = [];
        this.richtige = new Set(); // Plätze, deren Töne beim Checken gestimmt haben
        // Zwei Plätze pro Takt: Platz j gehört zu Takt j>>1, ungerade j sind der zweite Akkord
        this.akkorde = [];
        this.felder = [];
        this.teilung = [];
        this.takte = 0;
        this.offen = -1;
        this.schicht = neu('div', { className: 'schicht' });
        // Tippen auf einen Takt soll nicht zusätzlich die Noten darunter anschlagen
        ['pointerdown', 'pointermove', 'click'].forEach(n =>
          this.schicht.addEventListener(n, e => e.stopPropagation()),
        );
        this.schicht.addEventListener('pointerenter', () => {
          this.beruehrung.maus = null;
          if (!this.spieler.laeuft) this.klingt([]);
        });
        this.addEventListener(
          'qlef-load',
          e => {
            if (e.target === this) this.xml = e.detail.xml;
          },
          true,
        );

        var t = (this.tonartwahl = neu(
          'label',
          { className: 'tonart', hidden: true, textContent: 'Tonart' },
          this.leiste,
        ));
        neu('select', {}, t).addEventListener('change', e => {
          this.schliesse();
          this.richte(e.target.value);
          this.schreibe();
          this.meldeEingabe(); // Stufen, die es in der neuen Tonart nicht gibt, sind weg
        });
        this.zurueckknopf('Alle Akkorde löschen', () => {
          this.schliesse();
          this.noten.fill(null);
          if (!this.schritt) this.akkorde.fill(null);
          this.vergiss();
          this.zeigeKnoepfe();
          this.schreibe();
          this.meldeEingabe();
        });

        if (this.ist('export'))
          this.kopf
            .querySelector('.rechts')
            .prepend(QLEF.knoepfe.symbol('sichern', 'Als MusicXML speichern', () => this.exportiere()));

        liste((this.getAttribute('aufgabe') || '').toLowerCase()).forEach(a => {
          if (!AUFGABEN[a]) console.warn('qlef-harmonie: aufgabe kennt „' + a + '“ nicht, nur stufe und akkord');
        });
        if (this.aufgaben.length > 1) this.legeSchritte();
        // Ob die Akkorde passen, entscheidet die Seite
        else if (this.leistet) this.absendeknopf(() => ({ correct: null, done: true }));

        // Auswahl unter dem angetippten Takt
        var p = (this.auswahl = neu('div', {}, w));
        this.box = QLEF.auswahl(p, {
          nurUnten: this.selbst, // beim Eintragen soll der Takt darüber zu sehen bleiben
          zu: zurueck => this.schliesse(zurueck),
        });
        p.setAttribute('role', 'group');
        this.kopfzeile = neu('p', {}, p);
        this.reihe = neu('div', { className: 'stufen' }, p);
        if (this.selbst) this.legeEditor(p);
        var u = neu('div', { className: 'unten' }, p),
          k = (zeichen, name, tu) => u.appendChild(QLEF.knoepfe.symbol(zeichen, name, tu));
        k('ohr', 'Takt anhören', () => this.hoerTakt(this.offen));
        k('muell', 'Akkord löschen', () => {
          this.setze(this.offen, null);
          if (this.jetzt === 'akkord') this.belege(this.offen);
        });
        this.davor = k('voriger', 'Vorheriger Takt', () => this.oeffne(this.naechster(-1)));
        this.weiter = k('naechster', 'Nächster Takt', () => this.oeffne(this.naechster(1)));
        this.legeLampe(u);
        p.appendChild(QLEF.knoepfe.symbol('zu', 'Schließen', () => this.schliesse(true)));

        // Play-Knopf links neben dem Text der aufgeklappten Lösung
        var l = (this.hoerLoesung = QLEF.knoepfe.play((this.loesungsname || 'Lösung') + ' anhören', () => {
          if (this.spieler.laeuft) return this.stoppe();
          this.spiele(this.mitAkkorden(this.musterakkorde()), () => l.zeige(false));
          l.zeige(this.spieler.laeuft);
        }));
        l.hidden = true;
        w.querySelector('div.loesung').prepend(l);
      }
      disconnectedCallback() {
        super.disconnectedCallback();
        this.schliesse();
      }

      // ---------- Eigene Töne ----------
      legeEditor(p) {
        var e = (this.editor = document.createElement('qlef-eintragen'));
        e.schmal = true;
        e.instrumente.teile = [this.instrumente.teil(1)]; // klingt wie die Akkorde auf dem Blatt
        e.className = 'editor';
        ['aufgabe akkord', 'slots 1', 'checken false'].forEach(a => e.setAttribute(...a.split(' ')));
        if (this.akkordzeilen === 2) e.setAttribute('notenzeile', 'violine bass');
        else if (this.lage === 'weit') e.setAttribute('notenzeile', 'bass');
        var hilfen = this.hilfeworte.filter(h => h !== 'button');
        if (this.ist('hilfe')) e.setAttribute('hilfe', hilfen.join(' ') || 'intervalle');
        // Nach außen gibt es nur diese eine Aufgabe. Was im Editor klingt, zeigt ihre Klaviatur
        ['load', 'render', 'progress', 'highlight', 'change', 'sound'].forEach(n =>
          p.addEventListener('qlef-' + n, q => {
            if (q.target !== e) return;
            q.stopPropagation();
            if (n === 'sound' || (n === 'highlight' && this.offen >= 0 && hilfen.indexOf('klaviatur') >= 0))
              QLEF.sende(this, 'qlef-' + n, q.detail);
            if (n === 'change' && this.offen >= 0) this.setze(this.offen, this.deute((e.sicherung || [[]])[0]));
          }),
        );
        p.append(e);
        e.hilfe = this.ist('hilfe') && this.hilfeworte.indexOf('button') < 0;
      }
      // Lampe im Popover, nur mit dem Zusatz „button“
      legeLampe(leiste) {
        if (!this.editor || this.hilfeworte.indexOf('button') < 0) return;
        var b = (this.lampe = QLEF.knoepfe.symbol('hilfe', 'Hilfe', () => {
          this.editor.hilfe = !this.editor.hilfe;
          b.setAttribute('aria-pressed', this.editor.hilfe);
          this.editor.zeigeHilfe();
          this.editor.markiereEingabe();
          this.merken.mitHilfe('hilfe');
          QLEF.sende(this, 'qlef-help', { open: this.editor.hilfe });
        }));
        b.setAttribute('aria-pressed', 'false');
        leiste.append(b);
      }
      // Töne [[Stufe, Vorzeichen], …] als Akkord, wie S.akkord ihn liefert. Ohne erkannten Akkord steht „?“ da, ohne Töne null
      deute(eigene) {
        if (!eigene || !eigene.length) return null;
        var A = QLEF.analyse,
          toene = eigene
            .map(t => {
              var n = A.name(STAMM[t[0] % 7], t[1]);
              // bass: untere Zeile im Klaviersatz, dort steht alles unter C4
              return { name: n, p: A.hoehe(n), m: A.midi(t[0], t[1]), l: t[0] % 7, v: t[1], bass: t[0] < 28 };
            })
            .sort((a, b) => a.m - b.m)
            .filter((t, i, T) => !i || t.m !== T[i - 1].m),
          x = S.ausToenen(
            toene.map(t => t.name),
            this.leiter,
          ) || { stufe: '?', angabe: '?', name: '', grund: -1, art: '', dur: false, eigen: false, unklar: true };
        return Object.assign(x, { toene: toene, eigene: eigene });
      }

      // ---------- Zwei Schritte ----------
      legeSchritte() {
        this.teile = new QLEF.Unteraufgaben(
          this,
          this.aufgaben.map(a => AUFGABEN[a]),
        );
        this.pruefung = new QLEF.Pruefung(
          this,
          () => this.regel(),
          richtig => {
            this.schliesse();
            this.teile.zeige(1, richtig);
            this.richtige = new Set(
              this.pruefung.sichtbar ? this.orte.filter(j => this.noten[j] && !this.pruefung.falsch.has(j)) : [],
            );
            this.gezeichnet();
          },
        );
        this.pruefknopf = this.pruefung.legeKnopf();
        this.los = this.fussknopf('naechster', 'Weiter zu den Noten', () => this.gehZu(1));
        this.zurueck = this.fussknopf('voriger', 'Stufen ändern', () => this.gehZu(0));
        this.zeigeKnoepfe();
      }
      gehZu(schritt) {
        this.schliesse();
        this.vergiss();
        this.schritt = schritt;
        this.teile.zeige(schritt);
        this.zeigeKnoepfe();
        if (this.merken.holt) return;
        this.schreibe();
        this.merken.halteFest();
      }
      // Ein neues Stück beginnt wieder mit den Stufen
      gehZuAnfang() {
        this.vergiss();
        this.schritt = 0;
        this.teile.zeige(0);
        this.zeigeKnoepfe();
      }
      zeigeKnoepfe() {
        if (!this.teile) return;
        this.los.hidden = !!this.schritt;
        this.los.disabled = !this.orte.length;
        this.pruefknopf.hidden = this.zurueck.hidden = !this.schritt;
      }
      // Was nach dem Checken zu sehen war, gilt nach jeder Änderung nicht mehr. Mit j nur für diesen Platz
      vergiss(j) {
        if (!this.teile) return;
        if (j === undefined) {
          this.richtige.clear();
          this.pruefung.vergiss();
        } else {
          this.richtige.delete(j);
          this.pruefung.falsch.delete(j);
          this.pruefung.oeffne();
        }
        if (this.schritt) this.teile.zeige(1);
      }
      // Plätze mit gewählter Stufe
      get orte() {
        return [...this.akkorde.keys()].filter(j => this.akkorde[j]);
      }
      stimmt(j) {
        var x = this.akkorde[j],
          n = this.noten[j];
        return (
          !!n &&
          n.grund === x.grund &&
          n.art === x.art &&
          !n.zusatz &&
          (x.angabe === x.stufe || n.toene[0].p === x.bass.p)
        );
      }
      regel() {
        var leer = this.orte.filter(j => !this.noten[j]).length,
          falsch = this.orte.filter(j => this.noten[j] && !this.stimmt(j));
        return {
          falsch: falsch,
          maengel: [
            falsch.length &&
              QLEF.menge(falsch.length, 'Ein Akkord passt', 'Akkorde passen') + ' noch nicht zur Stufe, rot markiert.',
            leer && QLEF.menge(leer, 'Ein Akkord fehlt', 'Akkorde fehlen') + ' noch.',
          ],
        };
      }

      // ---------- Stück und Tonart ----------
      lade(xml, hochgeladen) {
        return super.lade(xml, hochgeladen).then(ok => {
          if (!ok) return false;
          this.schliesse();
          this.leiter = null;
          this.akkorde = [];
          this.noten = [];
          if (this.teile) this.gehZuAnfang();
          // Platz für die Akkordkästen; leere Takte einzeln lassen statt zu Mehrtaktpausen zusammenzuziehen
          this.osmd.EngravingRules.AutoGenerateMultipleRestMeasuresFromRestMeasures = false;
          return this.schreibe();
        });
      }
      // Zweite Notenzeile mit den gewählten Akkorden neu schreiben
      schreibe() {
        var o = this.osmd,
          mit = QLEF.akkordzeile(this.xml, this.geschrieben(), { lage: this.lage });
        if (!mit) {
          this.melde('Dieses Stück lässt sich nicht harmonisieren.');
          return Promise.resolve(false);
        }
        this.stoppe();
        this.teilung = mit.teilung;
        return o
          .load(mit.xml)
          .then(() => {
            if (o !== this.osmd) return false;
            this.zweizeilig = o;
            this.zeichne();
            return true;
          })
          .catch(e => {
            console.error('Harmonisieren:', e);
            this.melde('Dieses Stück lässt sich nicht harmonisieren.');
            return false;
          });
      }
      zeichne() {
        if (!this.osmd || !this.feld.clientWidth) return;
        var z = +this.getAttribute('zoom') || 1,
          R = this.osmd.EngravingRules,
          // Mit loesung immer Platz für einen zweiten Kasten, damit beim Öffnen nichts springt
          platz = (ABSTAND + HOCH + 18 + (this.ist('loesung') ? VERSATZ : 0)) / 10 / z;
        R.MinimumDistanceBetweenSystems = R.PageBottomMargin = platz;
        if (this.akkordzeilen === 2) R.PageLeftMargin = 2; // Platz für die geschweifte Klammer
        // Während des Zeichnens ist das Feld kurz leer: Höhe halten, damit die Seite nicht springt
        this.feld.style.minHeight = this.feld.offsetHeight + 'px';
        super.zeichne();
        this.feld.style.minHeight = '';
      }
      // Leiter und Angebot festlegen: aus den Attributen, der Auswahl oder der Melodie
      richte(tonart) {
        this.vergiss(); // vor den Meldungen unten, denn es leert die Zeile
        var eigene = !this.hochgeladen,
          a = n => (eigene && this.getAttribute(n)) || '',
          K = [];
        var b = tonart ? { leiter: S.leiter(tonart) } : S.bezug(a('leiter'), a('tonart'));
        this.leiter = b.leiter;
        if (!this.leiter) {
          if (b.fehler) this.melde(b.fehler);
          K = QLEF.analyse.tonarten(
            this.melodie().map(x =>
              x.pause || x.schlag ? x : Object.assign({}, x, { m: x.m - mod(x.m - QLEF.analyse.hoehe(x.name)) }),
            ),
            this.vorzeichen,
          );
          this.leiter = K.length ? K[0].leiter : QLEF.analyse.skala('C', 'dur');
        }
        var art = geschlecht(this.leiter),
          falsch = [];
        this.angebot = [];
        liste(a('stufen') || ANGEBOT[art]).forEach(s => {
          var x = this.liesAkkord(s);
          if (x) this.angebot.push(x);
          else falsch.push(s);
        });
        if (falsch.length) this.melde('Unbekannte Stufen: ' + falsch.join(' '));
        this.akkorde = this.akkorde.map(x => x && (x.eigene ? this.deute(x.eigene) : this.finde(x.angabe)));
        this.noten = this.noten.map((n, j) => n && this.akkorde[j] && this.deute(n.eigene));
        this.zeigeKnoepfe();
        this.tonartwahl.hidden = eigene;
        if (!eigene && K.length) {
          var s = this.tonartwahl.querySelector('select');
          s.textContent = '';
          K.slice(0, 8).forEach(k => s.add(new Option(k.name, k.name)));
        }
        this.reihe.textContent = '';
        this.angebot.forEach(x => {
          var b = neu('button', { type: 'button' }, this.reihe);
          this.kasten(b, x);
          b.angabe = x.angabe;
          b.setAttribute('aria-label', this.sprich(x));
          b.addEventListener('click', () => {
            var i = this.offen;
            this.setze(i, x).then(() => this.hoerTakt(i));
          });
        });
      }
      get lage() {
        return this.getAttribute('lage');
      }
      // ---------- Klang, siehe core/instruments.js ----------
      get standardklang() {
        return 'flöte, rhodes 60';
      }
      get klangteile() {
        return ['Melodie', 'Akkorde'];
      }
      klangteil(x) {
        return x.system < 0 || !this.istMelodie(x) ? 1 : 0;
      }

      // Notenzeilen, die für die Akkorde dazukommen
      get akkordzeilen() {
        return this.lage === 'vierstimmig' ? 2 : 1;
      }
      liesAkkord(angabe) {
        return S.akkord(angabe, this.leiter, this.lage === 'weit');
      }
      finde(angabe) {
        return this.angebot.find(x => x.angabe === angabe) || null;
      }
      // Akkorde so, wie sie in den Noten stehen. Vierstimmig hängt die Lage vom Akkord davor ab, deshalb immer die ganze Folge
      gesetzt(l) {
        if (this.lage !== 'vierstimmig') return l;
        var satz = QLEF.stimmfuehrung(l);
        return l.map((x, i) => x && Object.assign({}, x, { toene: satz[i] }));
      }

      // Was in der Akkordzeile steht: eigene Töne, sonst die der gewählten Stufen. Im ersten von zwei Schritten noch nichts
      geschrieben() {
        if (this.teile) return this.schritt ? this.noten : this.akkorde.map(() => null);
        return this.selbst ? this.akkorde : this.gesetzt(this.akkorde);
      }

      // ---------- Export ----------
      exportiere() {
        if (!this.xml) return;
        var mit = QLEF.akkordzeile(this.xml, this.geschrieben(), { lage: this.lage, symbole: true });
        if (!mit) return;
        var title = this.hochgeladen ? '' : this.angaben.title;
        QLEF.ausgabe.speichere(
          QLEF.ausgabe.ergaenze(mit.xml, { tempo: this.tempo, title: title, ersetzen: !!+this.getAttribute('tempo') }),
          title || 'Harmonisierung',
        );
      }

      // ---------- Akkordkästen ----------
      gezeichnet() {
        if (this.osmd !== this.zweizeilig) return; // nur die Melodie, die Akkordzeile kommt gleich
        var masse = this.osmd.GraphicSheet.MeasureList;
        if (!this.leiter) this.beginne(masse.length);
        this.feld.appendChild(this.schicht);
        // M: die Lösung über der eigenen Wahl, sonst null. A: was in den Kästen steht
        var M = this.ueberlagert(),
          A = M ? M.map(q => q.x) : this.akkorde,
          L = this.schicht.getBoundingClientRect().left;
        masse.forEach((zeilen, i) => {
          var raum = this.taktraum(zeilen, i, !!(A[2 * i + 1] || (M && M[2 * i + 1].art)), L);
          [2 * i, 2 * i + 1].forEach(j => {
            var b = this.felder[j] || this.neuesFeld(j);
            this.stelleFeld(b, j, raum, A, M);
            b.setAttribute('aria-label', this.ansage(j, A, M && M[j]));
            this.fuelleFeld(b, j, A, M && M[j]);
            // Das kleine Plus steht direkt neben dem Kasten des ersten Akkords
            if (!M && j & 1 && !A[j] && A[j - 1])
              b.style.left = this.felder[j - 1].firstChild.getBoundingClientRect().right - L + 1 + 'px';
          });
        });
        this.lege();
      }
      // Neues Stück: leere Plätze, Tonart und Angebot, dann was gemerkt war
      beginne(takte) {
        this.takte = takte;
        this.akkorde = Array(2 * takte).fill(null);
        this.noten = Array(2 * takte).fill(null);
        this.richte();
        this.felder = [];
        this.schicht.textContent = '';
        this.merken.stelleHer();
      }
      // Wo die Kästen eines Takts stehen, in px ab dem linken Rand L der Schicht. grenze: so breit ist der erste Platz, mit zwei Akkorden endet er vor dem zweiten
      taktraum(zeilen, i, zwei, L) {
        var px = 10 * this.osmd.zoom,
          unten = zeilen[zeilen.length - 1].PositionAndShape,
          oben = zeilen[zeilen.length - this.akkordzeilen].PositionAndShape.AbsolutePosition.y,
          links = unten.AbsolutePosition.x * px,
          breit = unten.Size.width * px,
          grenze = breit;
        if (zwei) {
          // Trennung kurz vor dem zweiten Akkord, beide Kästen brauchen Platz
          var ab = this.osmd.Sheet.SourceMeasures[i].AbsoluteTimestamp.RealValue + this.teilung[i].ab,
            n = this.toene.find(q => q.takt === i && q.system === zeilen.length - 1 && Math.abs(q.t - ab) < 1e-6),
            mindest = Math.min(48, breit / 2);
          grenze = n ? n.kopf.getBoundingClientRect().left - L - links - 14 : breit / 2;
          grenze = Math.max(mindest, Math.min(breit - mindest, grenze));
        }
        return {
          zwei: zwei,
          links: links,
          breit: breit,
          grenze: grenze,
          oben: (oben - 0.5) * px,
          hoch: (unten.AbsolutePosition.y - oben + 4.5) * px + ABSTAND + HOCH + 5,
        };
      }
      neuesFeld(j) {
        var b = (this.felder[j] = neu('button', { type: 'button' }, this.schicht));
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', () => (this.offen === j ? this.schliesse() : this.oeffne(j)));
        return b;
      }
      // Sichtbarkeit, Art und Lage eines Platzes
      stelleFeld(b, j, raum, A, M) {
        var i = j >> 1,
          zweiter = !!(j & 1),
          breit = !zweiter ? raum.grenze : raum.zwei ? raum.breit - raum.grenze : 34,
          teilbar = !M && !!this.teilung[i] && !this.schritt, // Hier darf ein zweiter Akkord dazukommen
          art = '';
        if (M) art = ' ' + M[j].art;
        else if (zweiter && !A[j]) art = ' mehr';
        else if (!zweiter && A[j] && !raum.zwei && teilbar) art = ' dazu';
        // Im zweiten Schritt stehen die Stufen fest: kein Plus für einen weiteren Akkord, Takte ohne Stufe bleiben leer
        b.hidden = zweiter && !raum.zwei && !(teilbar && A[j - 1]);
        b.disabled = !M && !!this.schritt && !A[j];
        b.className = 'takt' + art + (breit < 54 ? ' eng' : '');
        b.style.left = raum.links + (zweiter ? raum.grenze : 0) + 'px';
        b.style.top = raum.oben + 'px';
        b.style.width = breit + 'px';
        b.style.height = raum.hoch + 'px';
      }
      // Was Bildschirmleser zu einem Platz vorlesen. q: sein Eintrag aus ueberlagert(), wenn die Lösung offen ist
      ansage(j, A, q) {
        var was = j & 1 ? 'zweiten Akkord ergänzen' : 'noch kein Akkord';
        if (A[j]) was = this.sprich(A[j], this.nachbar(j, -1, A), this.nachbar(j, 1, A));
        else if (q) was = 'kein Akkord';
        if (q) was = (q.wahl ? 'deine Wahl ' + q.wahl.stufe + ', ' : '') + WORTE[q.art] + was;
        return this.platzname(j) + ': ' + was;
      }
      // Kasten mit Stufe und Name, „+“ oder „–“. Weicht die eigene Wahl von der Lösung ab, liegt sie dahinter
      fuelleFeld(b, j, A, q) {
        b.textContent = '';
        var x = A[j],
          in_ = q && q.wahl ? neu('span', { className: 'paar' }, b) : b,
          mein = q && q.wahl ? this.eigeneWahl(in_, j, q.wahl) : null,
          k = neu('span', {}, in_);
        if (x) this.kasten(k, x, this.nachbar(j, -1, A), this.nachbar(j, 1, A));
        else {
          k.className = 'k leer';
          neu('strong', { textContent: q || this.schritt ? '–' : '+' }, k);
        }
        if (!q && this.schritt && x) this.zeigeStand(b, k, j);
        if (x) this.passeEin(k);
        if (mein) this.passeEin(mein);
        if (q && q.art === 'stimmt') neu('i', { className: 'haken', innerHTML: QLEF.zeichen('checken') }, k);
      }
      eigeneWahl(in_, j, wahl) {
        var k = neu('span', {}, in_);
        this.kasten(k, wahl, this.nachbar(j, -1, this.akkorde), this.nachbar(j, 1, this.akkorde));
        k.classList.add('meins');
        // Hier steht gar kein eigener Akkord, der vorige gilt nur weiter
        if (!this.akkorde[j]) {
          k.classList.add('weiter');
          k.style.cssText = '';
        }
        return k;
      }
      // Im zweiten Schritt steht unter der Stufe ein Plus, bis Töne eingetragen sind, und nach dem Checken der Name, wenn sie stimmen
      zeigeStand(b, k, j) {
        var falsch = this.pruefung.falsch.has(j),
          fertig = this.richtige.has(j),
          text = fertig ? this.noten[j].name : this.noten[j] ? '' : '+';
        k.classList.toggle('falsch', falsch);
        k.classList.toggle('ohne-name', !text);
        if (text) neu('span', { textContent: text }, k);
        b.setAttribute(
          'aria-label',
          b.getAttribute('aria-label') +
            (falsch
              ? ', stimmt noch nicht'
              : fertig
                ? ', richtig: ' + text
                : this.noten[j]
                  ? ', Töne: ' + this.noten[j].toene.map(t => t.name).join(' ')
                  : ', noch keine Töne'),
        );
      }
      // Akkord davor oder danach; ein leerer zweiter Platz zählt nicht als Lücke
      nachbar(j, d, A) {
        var k = j + d;
        return A[k] || (k & 1 ? A[k + d] : null) || null;
      }
      platzname(j) {
        var t = j & 1 && this.teilung[j >> 1]; // null bei unteilbaren Takten wie dem Auftakt, dort bleibt der zweite Platz verborgen
        return this.taktname(j >> 1) + (t ? ', ab Zählzeit ' + t.schlag : '');
      }
      marken(x, vor, nach) {
        if (x.unklar) return [];
        return S.marken(x, vor && !vor.unklar ? vor : null, nach && !nach.unklar ? nach : null);
      }
      kasten(k, x, vor, nach) {
        var name = this.verdeckt ? '' : x.name;
        k.className = 'k ' + (x.unklar ? 'unklar' : x.eigen ? 'eigen' : 'fremd') + (name ? '' : ' ohne-name');
        k.textContent = '';
        neu('strong', { textContent: this.verdeckt ? x.angabe : x.stufe }, k);
        if (name) neu('span', { textContent: name }, k);
        k.style.cssText = this.marken(x, vor, nach)
          .map(m => m[1] || '')
          .join(';');
      }
      // Lange Stufen wie ♭VImaj7 werden in engen Takten kleiner, statt über den Rand zu laufen
      passeEin(k) {
        var platz = k.clientWidth - 6,
          r = document.createRange();
        k.querySelectorAll('strong,span').forEach(n => {
          r.selectNodeContents(n);
          var breit = r.getBoundingClientRect().width,
            stil = getComputedStyle(n);
          if (breit <= platz) return;
          k.style.paddingLeft = k.style.paddingRight = '3px';
          n.style.lineHeight = stil.lineHeight; // Die Zeilen bleiben, wo sie sind
          n.style.fontSize = (parseFloat(stil.fontSize) * platz) / breit + 'px';
        });
      }
      sprich(x, vor, nach) {
        if (x.unklar) return 'kein Akkord erkannt, Töne: ' + x.toene.map(t => t.name).join(' ');
        return (this.verdeckt ? [x.angabe] : [x.stufe, x.name])
          .concat(x.eigen ? 'leitereigen' : 'leiterfremd')
          .concat(
            this.marken(x, vor, nach)
              .map(m => m[0].name)
              .filter(Boolean),
          )
          .join(', ');
      }
      auftakt(i) {
        var M = this.osmd.Sheet.SourceMeasures;
        return !i && M.length > 1 && (M[0].ImplicitMeasure || M[0].Duration.RealValue < M[1].Duration.RealValue - 1e-6);
      }
      taktname(i) {
        return this.auftakt(i) ? 'Auftakt' : 'Takt ' + (this.auftakt(0) ? i : i + 1);
      }

      // ---------- Auswahl ----------
      oeffne(i) {
        if (this.loesungOffen) {
          this.oeffneLoesung(false);
          if (this.felder[i].hidden) i--; // den zweiten Platz gab es nur in der Lösung
        }
        if (this.offen >= 0) this.felder[this.offen].setAttribute('aria-expanded', 'false');
        this.offen = i;
        this.felder[i].setAttribute('aria-expanded', 'true');
        var ort = this.auftakt(i >> 1) ? 'den Auftakt' : this.platzname(i),
          noten = this.jetzt === 'akkord';
        this.kopfzeile.textContent = this.schritt
          ? this.akkorde[i].angabe + ' in Noten, ' + ort.replace('den ', '')
          : 'Akkord für ' + ort;
        this.auswahl.setAttribute('aria-label', this.kopfzeile.textContent);
        this.reihe.hidden = noten;
        if (this.editor) {
          this.editor.hidden = !noten;
          if (noten) this.belege(i);
          if (this.lampe) this.lampe.hidden = !noten;
        }
        if (!noten && this.angebot.some(x => !x.eigen))
          neu('small', { textContent: 'eingefärbt = leiterfremd' }, this.kopfzeile);
        this.davor.disabled = this.naechster(-1) === null;
        this.weiter.disabled = this.naechster(1) === null;
        this.lege();
        this.box.zeige(this.felder[i]);
      }
      // Nächster oder voriger Takt. Im zweiten Schritt geht es von Stufe zu Stufe, auch innerhalb eines Takts
      naechster(d) {
        if (this.schritt) {
          var O = this.orte,
            n = O[O.indexOf(this.offen) + d];
          return n === undefined ? null : n;
        }
        var t = (this.offen >> 1) + d;
        return t < 0 || t >= this.takte ? null : 2 * t;
      }
      // Eigene Töne dieses Platzes in den Editor legen. Doppelte Vorzeichen stehen zur Wahl, wenn die Tonart sie irgendwo braucht
      belege(j) {
        var x = this.schritt ? this.noten[j] : this.akkorde[j],
          noetig = this.angebot.flatMap(a => a.toene.map(t => t.v)).concat(x ? x.toene.map(t => t.v) : []);
        this.editor.belege(x ? x.eigene : [], noetig);
        if (this.editor.hilft('klaviatur')) this.editor.markiereEingabe();
      }
      schliesse(zurueck) {
        if (this.offen < 0) return;
        var b = this.felder[this.offen];
        this.box.weg(zurueck);
        if (!b) {
          this.offen = -1;
          return;
        }
        b.setAttribute('aria-expanded', 'false');
        this.offen = -1;
        if (this.editor && this.editor.hilft('klaviatur')) this.markiere(); // die Punkte des Akkords wieder wegnehmen
      }
      lege() {
        if (this.offen < 0) return;
        this.reihe.childNodes.forEach(b =>
          b.setAttribute('aria-pressed', !!this.akkorde[this.offen] && b.angabe === this.akkorde[this.offen].angabe),
        );
        this.box.lege();
      }
      setze(i, x) {
        if (this.schritt) {
          this.noten[i] = x;
          this.vergiss(i);
        } else {
          // Zu einer anderen Stufe passen die alten Töne nicht mehr
          if (!x || !this.akkorde[i] || x.angabe !== this.akkorde[i].angabe) this.noten[i] = null;
          this.akkorde[i] = x;
          this.zeigeKnoepfe();
        }
        this.meldeEingabe();
        return this.schreibe();
      }
      hoerTakt(j) {
        this.markiere();
        this.spiele((this.nurHoeren ? this.mitAkkorden(this.akkorde) : this.toene).filter(x => x.takt === j >> 1));
      }
      // Im ersten von zwei Schritten klingen die Akkorde, ohne dass ihre Noten dastehen
      get nurHoeren() {
        return !!this.teile && !this.schritt;
      }
      klangfolge(l) {
        return super.klangfolge(l || (this.nurHoeren ? this.mitAkkorden(this.akkorde) : null));
      }
      // Auch die Klaviatur verrät sie dann nicht
      klingt(l) {
        super.klingt(this.nurHoeren && this.verdeckt ? l.filter(x => x.system >= 0) : l);
      }

      // ---------- Merken ----------
      // Stufen je Takt, bei zweien „i/iv“. Bei eigenen Tönen je Takt eine Liste {degree, notes}, degree null bei „?“
      get eingabe() {
        if (this.jetzt === 'stufe') return this.stufenText;
        var L = this.schritt ? this.noten : this.akkorde,
          eins = x =>
            x && {
              degree: x.unklar ? null : x.stufe,
              notes: x.eigene
                .slice()
                .sort((a, b) => a[0] - b[0] || a[1] - b[1])
                .map(t => QLEF.analyse.name(STAMM[t[0] % 7], t[1]) + Math.floor(t[0] / 7)),
            };
        return this.jeTakt(L).map(p => (p[1] ? p.map(eins) : p[0] && [eins(p[0])]));
      }
      get stufenText() {
        return this.jeTakt(this.akkorde).map(p =>
          p[1] ? (p[0] ? p[0].angabe : '') + '/' + p[1].angabe : p[0] && p[0].angabe,
        );
      }
      get sicherung() {
        if (!this.akkorde.some(Boolean)) return null;
        var toene = l => l.map(x => x && x.eigene);
        if (this.teile) return { stufen: this.stufenText, noten: toene(this.noten), schritt: this.schritt };
        return this.selbst ? { noten: toene(this.akkorde) } : this.stufenText;
      }
      stelleHer(s) {
        var l = s.stufen || (s.noten ? [] : s),
          noten = (s.noten || []).map(t => this.deute(t));
        if (this.teile) {
          this.noten = this.noten.map((_, j) => noten[j] || null);
          this.gehZu(s.schritt);
        } else if (this.selbst) this.akkorde = this.akkorde.map((_, j) => noten[j] || null);
        l.slice(0, this.takte).forEach((s, i) =>
          S.trenne(s || '').forEach((t, h) => {
            this.akkorde[2 * i + h] = this.finde(t);
          }),
        );
        this.zeigeKnoepfe();
        this.schreibe();
      }

      // ---------- Lösung ----------
      jeTakt(l) {
        return Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]]);
      }
      // Alles außer den Akkordzeilen, die immer ganz unten stehen
      melodie() {
        return this.toene.filter(x => this.istMelodie(x));
      }
      istMelodie(x) {
        return x.system < this.osmd.GraphicSheet.MeasureList[x.takt].length - this.akkordzeilen;
      }
      // Ein Akkord pro Takt, der zweite Platz bleibt leer
      typisch() {
        var T = Array.from({ length: this.takte }, () => []);
        this.melodie().forEach(x => {
          if (x.m !== undefined && !x.vorschlagsnote && !this.auftakt(x.takt)) T[x.takt].push(x);
        });
        return QLEF.typischeAkkorde(T, this.angebot).flatMap(x => [x, null]);
      }
      vorschlag() {
        return this.osmd === this.zweizeilig ? this.schreibText(this.typisch()) : '';
      }
      schreibText(l) {
        var n = x => (x ? x.stufe + ' (' + x.name + ')' : '–');
        return this.jeTakt(l)
          .map((p, i) => this.taktname(i) + ': ' + n(p[0]) + (p[1] ? ' / ' + n(p[1]) : ''))
          .join(', ');
      }
      // Attribut gesucht als Akkorde, null wenn es freier Text ist. Fehlende Takte bleiben leer
      eigeneLoesung() {
        var t = this.getAttribute('gesucht');
        if (t === null || this.hochgeladen || !this.leiter) return null;
        var l = liste(t).map(s => S.trenne(s).map(s => (/^[–-]$/.test(s) ? null : this.liesAkkord(s) || false)));
        if (
          !l.length ||
          l.length > this.takte ||
          l.some((p, i) => p.indexOf(false) >= 0 || p.length > (this.teilung[i] ? 2 : 1))
        )
          return null;
        return [].concat.apply(
          [],
          Array.from({ length: this.takte }, (_, i) => [(l[i] || [])[0] || null, (l[i] || [])[1] || null]),
        );
      }
      musterakkorde() {
        return this.eigeneLoesung() || this.typisch();
      }
      get gesucht() {
        var l = super.gesucht,
          e = this.eigeneLoesung();
        if (e) l.text = this.schreibText(e);
        return l;
      }
      zeigeLoesung() {
        if (this.osmd !== this.zweizeilig) return;
        super.zeigeLoesung();
        this.hoerLoesung.hidden = !this.zeigbar;
        var M = this.ueberlagert(),
          l = this.loesung;
        if (!M) return;
        // Die Akkorde stehen schon in den Kästen, hier genügt, was die Farben bedeuten
        var da = art => M.some(q => q.art === art);
        this.shadowRoot.querySelector('div.loesung p').textContent = [
          this.wert('loesung') && l.text,
          da('ergaenzt') || da('anders')
            ? 'Durchgezogen: ' +
              (this.loesungsname || l.titel) +
              '.' +
              (da('anders') ? ' Gestrichelt dahinter: deine Wahl.' : '') +
              (M.some((q, j) => q.art === 'anders' && !this.akkorde[j])
                ? ' Ganz grau: Dein Akkord gilt hier weiter.'
                : '')
            : 'Alle Akkorde stimmen überein.',
          l.art === 'moeglich' && 'Automatisch bestimmt, andere Deutungen sind möglich.',
        ]
          .filter(Boolean)
          .join(' ');
      }
      oeffneLoesung(auf) {
        super.oeffneLoesung(auf);
        if (!this.osmd || this.osmd !== this.zweizeilig || !this.leiter) return;
        if (!auf && this.hoerLoesung.classList.contains('an')) this.stoppe();
        this.zeigeLoesung();
        this.gezeichnet();
      }
      // Lässt sich die Lösung als Akkorde zeigen und hören? Nicht, wenn gesucht freier Text ist
      get zeigbar() {
        return this.gesucht.art !== 'lehrkraft' || !!this.eigeneLoesung();
      }
      // Solange die Lösung offen ist, pro Platz {x: gesuchter Akkord, art: stimmt, anders, ergaenzt oder leer, wahl: eigener Akkord, wenn er abweicht}. Sonst null.
      // Ein Akkord ohne zweiten gilt für den ganzen Takt. Die eigenen Akkorde bleiben unberührt
      ueberlagert() {
        if (!this.loesungOffen || !this.zeigbar) return null;
        var M = this.musterakkorde(),
          A = this.akkorde,
          gilt = (l, j) => l[j] || (j & 1 ? l[j - 1] : null) || null;
        return M.map((x, j) => {
          var m = gilt(M, j),
            a = gilt(A, j),
            // Bei eigenen Tönen ist die Lage frei, also zählt nur die Stufe
            wort = this.selbst && !this.teile ? 'stufe' : 'angabe',
            gleich = m && a ? m[wort] === a[wort] : m === a;
          if (j & 1 && !x && (!A[j] || gleich)) return { x: null, art: '' };
          return gleich ? { x: m, art: m ? 'stimmt' : '' } : { x: m, art: a ? 'anders' : 'ergaenzt', wahl: a };
        });
      }
      // Melodie mit anderen Akkorden, nur zum Hören: Die Noten auf dem Blatt bleiben
      mitAkkorden(l) {
        var M = this.osmd.Sheet.SourceMeasures,
          tp =
            this.melodie()
              .filter(x => x.m !== undefined)
              .map(x => mod(x.m - QLEF.analyse.hoehe(x.name)))[0] || 0,
          aus = this.melodie();
        this.gesetzt(l).forEach((x, j) => {
          if (!x) return;
          var i = j >> 1,
            ab = l[j | 1] ? this.teilung[i].ab : 0,
            d = M[i].Duration.RealValue;
          x.toene.forEach(t =>
            aus.push({
              m: t.m + (tp > 6 ? tp - 12 : tp),
              name: t.name,
              t: M[i].AbsoluteTimestamp.RealValue + (j & 1 ? ab : 0),
              d: j & 1 ? d - ab : ab || d,
              takt: i,
              system: -1,
              kopf: neu('i'),
            }),
          );
        });
        return aus.sort((a, b) => a.t - b.t);
      }
    },
    [
      [
        'aufgabe',
        'Eingetragen werden',
        [
          [null, 'Stufen, die Noten kommen von selbst'],
          ['akkord', 'eigene Töne, die Stufe kommt von selbst'],
          ['stufe akkord', 'erst Stufen, dann eigene Töne dazu'],
        ],
      ],
      [
        'kontext',
        'Kontext',
        [
          [null, 'Lernen'],
          ['leisten', 'Leisten: „Absenden“ statt „Checken“, ohne Rückmeldung und ohne Lösung'],
        ],
      ],
      ['tonart', 'Tonart, zum Beispiel E-Moll (leer = automatisch)', 'text'],
      ['stufen', 'Stufen zur Auswahl, zum Beispiel i II iv V (leer = alle)', 'text'],
      [
        'lage',
        'Lage der Akkorde',
        [
          [null, 'eng im Violinschlüssel'],
          ['weit', 'weit im Bassschlüssel'],
          ['vierstimmig', 'vierstimmig im Klaviersatz, mit Stimmführung'],
        ],
      ],
      [
        'hilfe',
        'Hilfe bei eigenen Tönen',
        [
          [null, 'keine'],
          ['intervalle', 'Halbtonschritte'],
          ['intervalle button', 'Halbtonschritte, erst per Button'],
          ['terzen button', 'in Terzen umgeschichtet, erst per Button'],
          ['intervalle terzen klaviatur button', 'alles, auch auf der Klaviatur, erst per Button'],
        ],
      ],
    ],
  );
})();
