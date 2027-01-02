// Stufen zwischen zwei Tönen: blasse Notenköpfe für die Stammtöne dazwischen, darunter I. II. III., gezählt vom unteren Ton an.
// Genutzt von <qlef-bestimmen> und <qlef-markieren gesucht="Terz">.
//   QLEF.stammtoene.reserviere(xml,o,{wort,zeilen,nurOben})  {xml, vers}: unsichtbarer Liedtext, damit OSMD unter den Noten Platz lässt und sie auseinanderrückt.
//                                                            nurOben: nur unter der obersten Notenzeile
//   QLEF.stammtoene.platz(aufgabe,vers)                      nach dem Zeichnen: Oberkante des Platzes je Druck- und Notenzeile, {'zeile/system': y} auf dem Bildschirm
//   QLEF.stammtoene.male(aufgabe,x,y,oben)                   zeichnet die Stufen zwischen zwei Einträgen aus toene, oben wie aus platz, aber in den Koordinaten der Noten. Ohne x nur wegräumen
//   QLEF.stammtoene.stil                                     CSS dazu
(function () {
  var A = QLEF.analyse,
    ROEM = ['I.', 'II.', 'III.', 'IV.', 'V.', 'VI.', 'VII.', 'VIII.'],
    STIL =
      '.stammtoene{pointer-events:none}.stammtoene .zwischen{opacity:.55}.stammtoene path{fill:currentColor}.stammtoene line{stroke:currentColor}.stammtoene text{fill:var(--stufe);font-weight:700;font-family:var(--schrift);text-anchor:middle}';

  function reserviere(text, o, wie) {
    var d = QLEF.liesXml(text);
    if (!d) return { xml: text, vers: 0 };
    var nr =
        Math.max.apply(
          null,
          [].map.call(d.querySelectorAll('lyric'), l => parseInt(l.getAttribute('number')) || 1).concat(0),
        ) + 1,
      ns = d.documentElement.namespaceURI,
      teile = [].slice.call(d.querySelectorAll('part'), 0, wie.nurOben ? 1 : undefined);
    (o.namen = o.namen || new Set()).add(wie.wort);
    teile.forEach(teil =>
      teil.querySelectorAll('note').forEach(n => {
        if (
          !n.querySelector('pitch') ||
          n.querySelector('chord,grace,tie[type=stop]') ||
          (wie.nurOben && +(n.querySelector('staff') || { textContent: 1 }).textContent > 1)
        )
          return;
        for (var i = 0; i < wie.zeilen; i++) {
          var l = n.appendChild(d.createElementNS(ns, 'lyric'));
          l.setAttribute('number', nr + i);
          l.appendChild(d.createElementNS(ns, 'syllabic')).textContent = 'single';
          l.appendChild(d.createElementNS(ns, 'text')).textContent = wie.wort;
        }
      }),
    );
    return { xml: QLEF.schreibXml(d), vers: nr };
  }

  // Der Liedtext selbst verschwindet
  function platz(aufgabe, vers) {
    var oben = {};
    aufgabe.osmd.GraphicSheet.MeasureList.forEach(z =>
      z.forEach((m, system) => {
        if (m)
          m.staffEntries.forEach(s =>
            s.LyricsEntries.forEach(g => {
              var v = +g.LyricsEntry.VerseNumber,
                n = g.GraphicalLabel.SVGNode;
              if (!n || !(v >= vers)) return;
              if (v === vers) {
                var id = m.ParentMusicSystem.Id + '/' + system,
                  y = n.getBoundingClientRect().top;
                oben[id] = Math.min(oben[id] === undefined ? 1e9 : oben[id], y);
              }
              n.style.display = 'none';
            }),
          );
      }),
    );
    return oben;
  }

  // Die fünf Notenlinien um eine Note, von oben
  function linien(x) {
    return [...x.el.closest('.vf-measure').querySelectorAll('.vf-stave path')]
      .map(p => p.getBBox())
      .filter(r => r.width > 20 && r.height < 2)
      .sort((a, b) => a.y - b.y)
      .slice(0, 5);
  }

  // n-1 Stellen zwischen von und bis, gleichmäßig auf das verteilt, was die Sperren [links,rechts] frei lassen
  function verteile(von, bis, n, sperren, mindest) {
    var frei = [],
      x = von;
    sperren
      .sort((a, b) => a[0] - b[0])
      .concat([[bis, bis]])
      .forEach(s => {
        var ende = Math.min(s[0], bis);
        if (ende > x) frei.push([x, ende]);
        x = Math.max(x, s[1]);
      });
    var summe = frei.reduce((l, f) => l + f[1] - f[0], 0);
    if (summe < n * mindest) frei = [[von, bis]];
    summe = frei.reduce((l, f) => l + f[1] - f[0], 0);
    return Array.from({ length: n - 1 }, (_, i) => {
      var weg = (summe * (i + 1)) / n,
        f = frei.find(f => {
          if (weg <= f[1] - f[0] + 1e-6) return true;
          weg -= f[1] - f[0];
        });
      return f[0] + weg;
    });
  }

  function male(aufgabe, x, y, oben) {
    var svg = aufgabe.feld.querySelector('svg'),
      alt = aufgabe.feld.querySelector('.stammtoene');
    if (alt) alt.remove();
    if (!svg || !x) return;
    var lage = x => A.ton(x.name).l + 7 * x.oktave,
      st = Math.abs(lage(y) - lage(x));
    if (st >= ROEM.length) return;
    var g = QLEF.neuSvg('g', { 'class': 'stammtoene', 'aria-hidden': 'true' }, svg),
      ort = x => aufgabe.zeile(x) + '/' + x.system,
      ins = svg.getScreenCTM().inverse(),
      punkt = (x, y) => new DOMPoint(x, y).matrixTransform(ins),
      rand = x => {
        var r = x.el.getBoundingClientRect();
        return [punkt(r.left, 0).x, punkt(r.right, 0).x];
      },
      abwaerts = lage(y) < lage(x) || (lage(y) === lage(x) && y.m < x.m),
      zahlen = [],
      // Übereinander oder in zwei Notenzeilen ist dazwischen kein Platz. Dann steht die ganze Reihe rechts neben dem unteren Ton
      daneben = Math.abs(x.t - y.t) < 1e-6 || x.system !== y.system;
    if (daneben && abwaerts) {
      var tausch = x;
      x = y;
      y = tausch;
      abwaerts = false;
    }
    var a = aufgabe.kopfort(svg, x),
      b = aufgabe.kopfort(svg, y),
      um = aufgabe.zeile(x) !== aufgabe.zeile(y),
      L = linien(x),
      hoch = L.map(r => r.y + r.height / 2),
      schritt = (hoch[4] - hoch[0]) / 8,
      zeilenende = punkt(aufgabe.beruehrung.zeilenrand(aufgabe.zeile(x)).rechts, 0).x,
      zahl = (x, n, id) =>
        zahlen.push(
          QLEF.neuSvg('text', { x: x, y: oben[id] + 17, style: 'font-size:16px' }, g, ROEM[abwaerts ? st - n : n]),
        ),
      kopf = (x, n) => {
        var y = a.y + n * schritt * (abwaerts ? 1 : -1),
          k = QLEF.neuSvg('g', { 'class': 'zwischen' }, g),
          hilfslinie = y => QLEF.neuSvg('line', { x1: x - 2 * schritt, x2: x + 2 * schritt, y1: y, y2: y }, k);
        // Hilfslinien über und unter den fünf Linien
        for (var h = hoch[0] - 2 * schritt; h > y - 1; h -= 2 * schritt) hilfslinie(h);
        for (h = hoch[4] + 2 * schritt; h < y + 1; h += 2 * schritt) hilfslinie(h);
        QLEF.neuSvg(
          'ellipse',
          {
            cx: x,
            cy: y,
            rx: schritt * 1.25,
            ry: schritt * 0.85,
            fill: 'currentColor',
            transform: `rotate(-20 ${x} ${y})`,
          },
          k,
        );
      };
    if (daneben) {
      var zugleich = aufgabe.toene.filter(z => ort(z) === ort(x) && Math.abs(z.t - x.t) < 1e-6),
        danach = aufgabe.toene
          .filter(z => ort(z) === ort(x) && z.t > x.t + 1e-6 && z.takt === x.takt)
          .map(z => rand(z)[0]),
        // neben dem Akkord und dem Bogen, der die beiden Töne verbindet
        von =
          Math.max.apply(
            null,
            zugleich.map(z => rand(z)[1]),
          ) +
          5 * schritt,
        bis = Math.min.apply(null, danach.concat(L[0].x + L[0].width)) - 2 * schritt,
        weit = Math.min(4.5 * schritt, (bis - von) / Math.max(1, st));
      for (var n = 0; n <= st; n++) {
        kopf(von + n * weit, n);
        zahl(von + n * weit, n, ort(x));
      }
    } else {
      // Vorzeichen des zweiten Tons freihalten, bei einem Zeilenumbruch bis zum Ende der Zeile zählen
      var ende = um ? zeilenende : b.x - Math.max(0, b.x - b.b / 2 - rand(y)[0]),
        luft = 1.7 * schritt,
        sperren = aufgabe.toene
          .filter(z => ort(z) === ort(x) && z.t > x.t + 1e-6 && z.t < y.t - 1e-6)
          .map(z => rand(z))
          .concat(
            // Taktstriche
            aufgabe.toene
              .filter(z => ort(z) === ort(x) && z.takt > x.takt && z.takt <= y.takt)
              .map(z => linien(z)[0])
              .filter(Boolean)
              .map(r => [r.x, r.x]),
          )
          .map(r => [r[0] - luft, r[1] + luft]);
      zahl(a.x, 0, ort(x));
      verteile(a.x, ende, st, sperren, 1.5 * schritt).forEach((x1, i) => {
        kopf(x1, i + 1);
        zahl(x1, i + 1, ort(x));
      });
      zahl(b.x, st, ort(y));
    }
    // Stehen die Töne eng, stehen die Zahlen kleiner und abwechselnd in zwei Reihen
    var mass = reihen =>
      zahlen.reduce((m, t, i) => {
        var v = zahlen[i - reihen];
        if (!v || (um && i === zahlen.length - 1)) return m;
        var frei = t.getAttribute('x') - v.getAttribute('x') - 2;
        return Math.min(m, (2 * frei) / (t.getBBox().width + v.getBBox().width));
      }, 1);
    var eine = mass(1),
      zwei = eine < 0.75 ? Math.max(0.5, Math.min(0.75, mass(2))) : 0;
    zahlen.forEach((t, i) => {
      t.style.fontSize = 16 * (zwei || eine) + 'px';
      if (zwei) t.setAttribute('y', +t.getAttribute('y') + (i % 2 ? 4 : -7));
    });
  }

  QLEF.stammtoene = { reserviere: reserviere, platz: platz, male: male, stil: STIL };
})();
