// Notenblatt: Noten zeigen, antippen und abspielen. Alle Attribute der Grundklasse gelten, siehe score.js.
//   <qlef-notenblatt abspielen tempo="80"><script type="application/xml">…</script></qlef-notenblatt>
// Dazu, einzeln oder zusammen:
//   notenfarben           gleiche Töne haben dieselbe Farbe, egal in welcher Oktave, mit tonnamen auch die Namen darunter. Darüber steht, welche Töne vorkommen.
//   notenfarben="button"  erst nach Tippen auf „Gleiche Töne färben“
//   rap                   alles klopft im Rhythmus, ohne Tonhöhe, mit Kreuzen als Notenköpfen
//   rap="1"               nur Notenzeile 1 (von oben), der Rest klingt normal. Mehrere: rap="1 3"
//   rap="x"               nur Noten, die schon in der Datei Kreuze als Köpfe haben
//   Mehrere Fassungen: mehrere <script type="application/xml" info="Version 1"> im selben Element, auch mit title und composer, statt Inhalt geht auch src="…".
//                    Sie stehen untereinander. Der Lösungsvorschlag nennt die Takte, in denen sie sich unterscheiden.
//   Klaviaturen dazu: Jedes <qlef-klaviatur> gehört zu den Fassungen, die im HTML danach kommen, bis zur nächsten Klaviatur.
(function () {
  var STIL =
    'qlef-notenblatt{padding:0;margin-top:18px}' +
    '.farben{display:flex;flex-wrap:wrap;gap:2px 14px;margin:0 0 6px}.ton{--tonfarbe:var(--farbe)}.farben b,.ton,.ton path{color:var(--farbe);fill:var(--farbe)!important}.ton,.ton path{stroke:var(--farbe)!important}' +
    'button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}';

  QLEF.typ(
    'qlef-notenblatt',
    'Noten zeigen und spielen',
    class extends QLEF.Aufgabe {
      aufbau() {
        this.weitere = [];
        // Vor dem Stil der Grundklasse, damit das Leuchten beim Abspielen die Tonfarbe überdeckt
        var s = document.createElement('style');
        s.textContent = STIL;
        this.shadowRoot.prepend(s);
        this.farbig = this.hasAttribute('notenfarben');
        if (!this.farbig) return;
        this.legende = document.createElement('p');
        this.legende.className = 'farben';
        this.neben.appendChild(this.legende);
        if (this.getAttribute('notenfarben') === 'button') {
          this.farbig = false;
          var k = this.knopf('Gleiche Töne färben', () => {
            this.farbig = !this.farbig;
            k.setAttribute('aria-pressed', this.farbig);
            this.faerbe();
          });
          k.setAttribute('aria-pressed', false);
        }
      }

      // ---------- Fassungen ----------
      // Namen der Fassungen: info, sonst title. Fehlt beides oder heißen zwei gleich, zählt die Engine durch. Ohne info steht die Nummer auch über den Noten.
      leseAngaben() {
        var alle = [].slice.call(this.querySelectorAll('script[type="application/xml"]')),
          n = alle.map(s => s.getAttribute('info') || s.getAttribute('title') || '');
        super.leseAngaben();
        if (alle.length < 2) return;
        this.namen = n.map((x, i) => (x && n.indexOf(x) === n.lastIndexOf(x) ? x : 'Fassung ' + (i + 1)));
        this.infos = alle.map(
          (s, i) => s.getAttribute('info') || (this.namen[i] === s.getAttribute('title') ? '' : this.namen[i]),
        );
        this.angaben.info = this.infos[0] || this.angaben.info;
        this.zeigeAngaben();
      }
      // Zwischen title und composer wäre die Legende zu schmal, dann steht sie unter der Zeile
      zeigeAngaben() {
        super.zeigeAngaben();
        if (this.legende) {
          if (this.kopf.querySelector('.q-title,.q-composer')) this.kopf.after(this.legende);
          else this.neben.appendChild(this.legende);
        }
      }
      // Die erste Fassung zeichnet dieses Element selbst, jede weitere ein eigenes darunter
      hole() {
        var alle = [].slice.call(this.querySelectorAll('script[type="application/xml"]')),
          ende = this.fuss;
        if (alle.length > 1) {
          var K = this.verteile(alle);
          alle.slice(1).forEach((s, i) => {
            var b = document.createElement('qlef-notenblatt');
            ['abspielen', 'tempo', 'zoom', 'rap', 'tonnamen', 'tonvorrat'].forEach(a => {
              if (this.hasAttribute(a)) b.setAttribute(a, this.getAttribute(a));
            });
            ['title', 'composer'].forEach(a => {
              if (s.hasAttribute(a)) b.setAttribute(a, s.getAttribute(a));
            });
            if (this.infos[i + 1]) b.setAttribute('info', this.infos[i + 1]);
            if (s.getAttribute('src')) b.setAttribute('src', s.getAttribute('src'));
            else b.appendChild(s.cloneNode(true));
            // Der Platz für Klaviaturen wird an die Fassung weitergereicht, die sie zeigt
            var k = K[i + 1];
            if (k) {
              b.klaviaturen = k.tasten;
              k.tasten.forEach(t => {
                t.beispiele.push(b);
              });
              if (k.erste === i + 1) {
                var p = document.createElement('slot');
                p.name = 'klaviatur-' + (i + 1);
                p.slot = 'klaviatur';
                b.appendChild(p);
              }
            }
            b.setAttribute('role', 'group');
            b.setAttribute('aria-label', this.namen[i + 1]);
            // Nach außen meldet nur das ganze Beispiel, dass es fertig ist
            b.addEventListener('qlef-load', e => e.stopPropagation());
            b.addEventListener('qlef-render', e => {
              e.stopPropagation();
              this.faerbe();
              this.zeigeLoesung();
            });
            this.shadowRoot.insertBefore(b, ende);
            this.weitere.push(b);
          });
        }
        if (alle[0] && alle[0].getAttribute('src')) {
          this.setAttribute('src', alle[0].getAttribute('src'));
          alle.forEach(s => s.remove());
        } // sonst nähme die Grundklasse das nächste Skript
        return super.hole();
      }
      // Welche Klaviaturen gehören zu welcher Fassung? Je Fassung null oder {tasten, erste Fassung dieser Klaviaturen}
      verteile(alle) {
        var G = [],
          jetzt = null,
          offen = false;
        if (!this.klaviaturen) return G;
        if (!this.geschriebene.length) {
          jetzt = { tasten: this.klaviaturen, erste: 0 };
          return alle.map(() => jetzt);
        } // Kurzform klaviatur: eine für alle
        [].forEach.call(this.children, e => {
          if (e.localName === 'qlef-klaviatur') {
            if (!offen) jetzt = { tasten: [], erste: G.length };
            offen = true;
            jetzt.tasten.push(e);
          } else if (alle.indexOf(e) >= 0) {
            offen = false;
            G.push(jetzt);
          }
        });
        if (offen) {
          var l = G[G.length - 1];
          if (l) l.tasten = l.tasten.concat(jetzt.tasten);
          else {
            jetzt.erste = G.length - 1;
            G[G.length - 1] = jetzt;
          }
        } // hinter allen Noten: zur letzten Fassung
        this.klaviaturen = G[0] ? G[0].tasten : null;
        G.forEach(g => {
          if (!g) return;
          g.tasten.forEach(t => {
            t.beispiele = g.erste ? [] : [this];
            t.slot = g.erste ? 'klaviatur-' + g.erste : 'klaviatur';
          });
        });
        return G;
      }
      // Alle sichtbaren Fassungen. Ein hochgeladenes Stück steht allein.
      get fassungen() {
        return this.hochgeladen ? [this] : [this].concat(this.weitere);
      }

      // ---------- Zeichnen ----------
      zeichne() {
        if (this.osmd && this.osmd !== this.gekreuzt && this.feld.clientWidth) {
          this.gekreuzt = this.osmd;
          this.kreuze();
        }
        super.zeichne();
      }
      // Notenköpfe der gerappten Noten durch Kreuze ersetzen, die Datei selbst bleibt unverändert
      kreuze() {
        var o = this.osmd,
          K = opensheetmusicdisplay.Notehead,
          neu = false;
        if (!this.hasAttribute('rap') || this.getAttribute('rap') === 'x') return;
        o.Sheet.SourceMeasures.forEach(m =>
          m.VerticalSourceStaffEntryContainers.forEach(c =>
            c.StaffEntries.forEach((e, system) => {
              if (e && this.gerappt(system))
                e.VoiceEntries.forEach(v =>
                  v.Notes.forEach(n => {
                    if (!n.isRest()) {
                      n.Notehead = new K(n, 'x');
                      neu = true;
                    }
                  }),
                );
            }),
          ),
        );
        if (neu) o.updateGraphic();
      }
      // Wird diese Note geklopft? system ab 0, note ist die Note aus der Datei
      gerappt(system, note) {
        var r = this.getAttribute('rap');
        if (r === null) return false;
        if (r === 'x')
          return !!note && !!note.Notehead && note.Notehead.Shape === opensheetmusicdisplay.NoteHeadShape.X;
        return !r.trim() || r.split(/[\s,]+/).indexOf(String(system + 1)) >= 0;
      }
      // Gerappte Noten haben keinen Tonnamen
      benannt(system, note) {
        return (
          !this.hasAttribute('rap') ||
          !(this.getAttribute('rap') === 'x'
            ? /^\s*(x|cross)/.test((note.querySelector('notehead') || {}).textContent || '')
            : this.gerappt(system))
        );
      }
      lies() {
        super.lies();
        if (!this.hasAttribute('rap')) return;
        var noten = new Map();
        this.osmd.GraphicSheet.MeasureList.forEach(z =>
          z.forEach(m => {
            if (m)
              m.staffEntries.forEach(s =>
                s.graphicalVoiceEntries.forEach(v =>
                  v.notes.forEach(g =>
                    noten.set(g.getSVGGElement(), (noten.get(g.getSVGGElement()) || []).concat(g.sourceNote)),
                  ),
                ),
              );
          }),
        );
        this.toene.forEach(x => {
          if (
            x.pause ||
            !this.gerappt(
              x.system,
              (noten.get(x.el) || []).filter(
                n => n.Pitch && n.halfTone + 12 + (n.ParentStaff.ParentInstrument.PlaybackTranspose || 0) === x.m,
              )[0],
            )
          )
            return;
          // Ohne Tonhöhe: nicht auf der Klaviatur, nicht in der Lösung, keine Farbe
          x.schlag = true;
          delete x.m;
          delete x.name;
          delete x.oktave;
        });
      }
      gezeichnet() {
        this.weitere.forEach(b => {
          b.hidden = this.hochgeladen;
          if (this.hochgeladen) b.stoppe();
        });
        this.faerbe();
      }

      // ---------- Gleiche Töne färben ----------
      // Reihenfolge nach dem ersten Vorkommen, gemeinsam für alle Fassungen. Verlauf von Violett über Rot nach Gelb,
      // bei wenigen Tönen mit größeren Abständen, ab dem achten Ton weiter nach Grün.
      faerbe() {
        if (!this.legende) return;
        var alle = [].concat.apply(
            [],
            this.fassungen.map(b => b.toene),
          ),
          namen = {},
          pc = [];
        alle.forEach(x => {
          [x.kopf, x.schild].forEach(e => e && e.classList.remove('ton'));
          if (this.farbig && x.m !== undefined && !namen[x.m % 12]) {
            namen[x.m % 12] = x.name;
            pc.push(x.m % 12);
          }
        });
        var schritt = pc.length > 7 ? 15 : 100 / Math.max(1, pc.length - 1),
          farbe = p => 'hsl(' + QLEF.farbton(schritt * pc.indexOf(p)) + ' 85% var(--tonhell))';
        alle.forEach(x => {
          if (this.farbig && x.m !== undefined)
            [x.kopf, x.schild].forEach(e => {
              if (e) {
                e.classList.add('ton');
                e.style.setProperty('--farbe', farbe(x.m % 12));
              }
            });
        });
        this.legende.hidden = !pc.length;
        this.legende.textContent = 'Gleiche Farbe, gleicher Ton:';
        pc.forEach(p => {
          var b = this.legende.appendChild(document.createElement('b'));
          b.textContent = namen[p];
          b.style.setProperty('--farbe', farbe(p));
        });
      }

      // ---------- Antippen ----------
      // Gerappte Noten klopfen auch beim Antippen
      schlageAn(l) {
        l = l.filter(x => !x.pause);
        if (!l.some(x => x.schlag)) return super.schlageAn(l);
        var da = {};
        this.stoppe();
        this.spieler.bleib();
        QLEF.klang.folge(
          l
            .filter(x => {
              var k = x.schlag ? 'schlag' : x.m;
              return da[k] ? false : (da[k] = true);
            })
            .map(x => ({ m: x.m, schlag: x.schlag, t: 0, d: 700 })),
          { zeig: a => this.klingt(a.length ? l : this.beruehrung.unterMaus()) },
        );
      }

      // ---------- Lösung ----------
      // Bei mehreren Fassungen: Wo unterscheiden sie sich von der ersten? Sonst die Tonart wie in der Grundklasse.
      vorschlag() {
        var F = this.fassungen;
        if (F.length < 2) return super.vorschlag();
        if (F.some(b => !b.toene.length)) return '';
        return F.slice(1)
          .map((b, i) => this.vergleich(b, this.namen[0], this.namen[i + 1], F.length > 2))
          .join(' ');
      }
      vergleich(b, A, B, viele) {
        // Takt für Takt, Einsätze ab Taktanfang. Verglichen wird der Klang, nicht die Schreibweise.
        function takte(x) {
          var T = x.osmd.Sheet.SourceMeasures.map(m => ({
            nr: m.MeasureNumber,
            ab: m.AbsoluteTimestamp.RealValue,
            toene: [],
          }));
          x.toene.forEach(n => {
            if (!n.pause && !n.vorschlagsnote)
              T[n.takt].toene.push({
                k: [
                  n.system,
                  n.schlag ? 'schlag' : n.m,
                  Math.round((n.t - T[n.takt].ab) * 1e4),
                  Math.round(n.d * 1e4),
                  n.haelt,
                ].join(),
                n: n.schlag ? 'Rap' : n.name,
              });
          });
          return T;
        }
        function rest(x, y) {
          return x.toene
            .filter(n => !y.toene.some(m => m.k === n.k))
            .map(n => n.n)
            .filter((n, i, l) => n !== l[i - 1])
            .join(' ');
        }
        var a = takte(this),
          c = takte(b),
          leer = { toene: [] },
          aus = [];
        for (var i = 0; i < Math.max(a.length, c.length); i++) {
          var x = a[i] || leer,
            y = c[i] || leer,
            r = rest(x, y),
            s = rest(y, x);
          if (r || s || !a[i] || !c[i])
            aus.push(
              'Takt ' +
                (a[i] || c[i]).nr +
                (r === s && r
                  ? ' (anderer Rhythmus bei ' + r + ')'
                  : ' (' + A + ': ' + (r || 'nichts') + ', ' + B + ': ' + (s || 'nichts') + ')'),
            );
        }
        var paar = viele ? A + ' und ' + B + ' ' : 'Die Fassungen ';
        return aus.length ? paar + 'unterscheiden sich in ' + aus.join(', ') + '.' : paar + 'klingen gleich.';
      }
    },
    [
      [
        'notenfarben',
        'Gleiche Töne färben',
        [
          [null, 'nein'],
          ['', 'sofort'],
          ['button', 'erst per Knopf'],
        ],
      ],
      [
        'rap',
        'Ohne Tonhöhe klopfen (Rap)',
        [
          [null, 'nein'],
          ['', 'alle Noten'],
          ['1', 'nur oberste Notenzeile'],
          ['x', 'nur Kreuznoten der Datei'],
        ],
      ],
    ],
  );
})();
