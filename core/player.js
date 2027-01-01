// Bauteil Abspielen: weiß, ob in einer Aufgabe gerade etwas läuft, hält es an und lässt den Strich über die Noten laufen. Klang: sound.js
//   this.spieler                          hat jede Aufgabe mit Noten
//   this.spieler.laeuft                   läuft gerade etwas?
//   this.spieler.stoppe()
//   this.spieler.spiele(folge, o)         Folge aus {m, t, d} in ms. o wie bei QLEF.klang.folge: zeig(liste), lauf(ms), ende()
//   this.spieler.beginne(aufraeumen)      eigener Ablauf, etwa Schritt für Schritt. Gibt die Funktion zurück, die ihn beendet. stoppe() ruft sie auch auf
//   this.spieler.folge(toene)             Einträge aus element.toene als Folge für spiele()
//   this.spieler.strich(folge, …)         der Strich dazu: lauf(ms) und weg()
//   this.spieler.spaeter(tu, ms)          nach kurzem Antippen das Leuchten beenden. bleib() oder der nächste Ablauf verhindert es
// Meist genügt this.spiele(toene, fertig) aus score.js, das alles zusammensetzt.
(function () {
  QLEF.Spieler = class {
    constructor(element) {
      this.element = element;
      this.halt = null;
      this.uhr = 0;
    }
    get laeuft() {
      return !!this.halt;
    }
    stoppe() {
      if (this.halt) this.halt();
    }
    spiele(folge, o) {
      this.bleib();
      this.halt = QLEF.klang.folge(
        folge,
        Object.assign({}, o, {
          ende: () => {
            this.halt = null;
            if (o.ende) o.ende();
          },
        }),
      );
    }
    beginne(aufraeumen) {
      var halt = () => {
        if (this.halt !== halt) return;
        this.halt = null;
        aufraeumen();
      };
      this.bleib();
      return (this.halt = halt);
    }
    spaeter(tu, ms) {
      this.bleib();
      this.uhr = setTimeout(tu, ms);
    }
    bleib() {
      clearTimeout(this.uhr);
    }
    // Klingende Töne in ms; gebundene Noten werden ein langer Ton. Wiederholungen und Vorschlagsnoten klingen nicht.
    folge(liste) {
      var ganze = 240000 / this.element.tempo,
        offen = {},
        aus = [];
      liste.forEach(x => {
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
    // Senkrechter Strich, der beim Abspielen gleichmäßig von Note zu Note läuft. Wer Bewegung abgeschaltet hat, sieht ihn springen.
    // folge aus folge(). eigene: Töne einer eigenen Notenzeile, sonst gelten alle Noten und Pausen aus element.toene.
    strich(folge, eigene, feld) {
      var E = this.element;
      var ganze = 240000 / E.tempo,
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
      (eigene || E.toene).forEach(x => {
        if (x.vorschlagsnote) return;
        var r = x.kopf.getBoundingClientRect(),
          z = eigene ? 0 : E.zeile(x),
          mitte = r.left + r.width / 2;
        if (!eigene) {
          var m = x.el.closest('.vf-measure');
          if (m && !masse.has(m)) {
            masse.add(m);
            linien(z, m.querySelectorAll('.vf-stave path'));
          }
          if (!x.pause) koepfe.push({ z: z, o: r.top, u: r.bottom });
          // Eine Ganztaktpause steht in der Taktmitte, gemeint ist der Taktanfang
          if (x.pause && m && x.d >= E.osmd.Sheet.SourceMeasures[x.takt].Duration.RealValue - 1e-6)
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
  };
})();
