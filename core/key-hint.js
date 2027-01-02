// Vorzeichen-Hilfe: Klingt eine Note, die ihr ♯ oder ♭ nur vom Zeilenanfang hat, steht es grau vor ihr und leuchtet am Zeilenanfang rot.
//   QLEF.vorzeichenhilfe.zeige(element, toene)   toene aus element.toene, [] nimmt alles wieder weg. Läuft in leuchte(), siehe score.js
// Nach einem Wechsel der Tonart gilt dasselbe für die Auflösungszeichen der neuen Vorzeichnung, bis zum Ende der Druckzeile.
// Steht das Zeichen schon da, auch früher im selben Takt, kommt es von dort. Dann zeigt die Hilfe nichts.
(function () {
  // Stammton der obersten Notenlinie je Schlüssel, Namen wie in VexFlow
  var OBEN = {
      treble: 'F',
      french: 'A',
      soprano: 'D',
      'mezzo-soprano': 'B',
      alto: 'G',
      tenor: 'E',
      'baritone-c': 'C',
      'baritone-f': 'C',
      bass: 'A',
      subbass: 'F',
    },
    STAMM = 'CDEFGAB',
    BEGINN = 5, // Platz einer Vorzeichnung am Anfang des Takts, 6 wäre die Ankündigung am Zeilenende (VexFlow in OSMD 3.0.0)
    LUFT = 2;

  // Die Vorzeichnung, die für diesen Ton gilt: die letzte davor in derselben Druckzeile, sonst null
  function vorzeichnung(osmd, x) {
    var takte = osmd.GraphicSheet.MeasureList,
      zeile = takte[x.takt][x.system].ParentMusicSystem;
    for (var i = x.takt; i >= 0; i--) {
      var m = takte[i][x.system];
      if (!m) continue;
      if (m.ParentMusicSystem !== zeile) return null;
      var linien = m.getVFStave(),
        k = linien.modifiers.find(a => a.accList && a.getPosition() === BEGINN);
      if (k) return { linien: linien, liste: k.accList, x: k.x };
    }
    return null;
  }
  // SVG der Vorzeichnung. VexFlow merkt es sich nicht, deshalb über den Ort
  function gruppe(svg, v) {
    var oben = v.linien.getYForLine(0),
      unten = v.linien.getYForLine(4),
      halb = (unten - oben) / 2;
    return [].find.call(svg.querySelectorAll('.vf-keysignature'), g => {
      var b = g.getBBox(),
        y = b.y + b.height / 2;
      return Math.abs(b.x - v.x) < 12 && y > oben - halb && y < unten + halb;
    });
  }
  // Das Zeichen am Zeilenanfang, das diesen Ton verändert: {pfad, y Höhe, auf der es steht}, sonst null
  function zeichen(E, svg, x) {
    var stamm = { H: 'B', B: 'B' }[x.name[0]] || x.name[0],
      v = vorzeichnung(E.osmd, x);
    if (!v) return null;
    // Eine Linie tiefer sind zwei Stammtöne weniger. So zählen auch die Auflösungszeichen, die in derselben Liste stehen
    var oben = STAMM.indexOf(OBEN[v.linien.clef]),
      i = v.liste.findIndex(a => STAMM[(oben - 2 * a.line + 70) % 7] === stamm);
    if (i < 0) return null;
    var g = gruppe(svg, v);
    return g && g.children[i] ? { pfad: g.children[i], y: v.linien.getYForLine(v.liste[i].line) } : null;
  }
  // Steht schon ein Zeichen vor dieser Note oder früher im Takt auf derselben Höhe?
  function stehtDa(E, x) {
    return E.toene.some(
      y =>
        y.versetzt &&
        y.takt === x.takt &&
        y.system === x.system &&
        y.oktave === x.oktave &&
        y.name[0] === x.name[0] &&
        y.t <= x.t + 1e-6,
    );
  }
  function kasten(svg, p) {
    var b = p.getBBox(),
      m = svg.getScreenCTM().inverse().multiply(p.getScreenCTM()),
      a = new DOMPoint(b.x, b.y).matrixTransform(m);
    return { x: a.x, y: a.y, b: b.width * m.a, h: b.height * m.d };
  }

  QLEF.vorzeichenhilfe = {
    stil:
      '.vorzeichen-grau{fill:color-mix(in srgb,var(--tinte) 55%,var(--papier));stroke:none;pointer-events:none}' +
      '.vorzeichen-rot{fill:var(--falsch);stroke:var(--falsch);filter:drop-shadow(0 0 3px var(--falsch))}',
    zeige: function (E, toene) {
      E.feld.querySelectorAll('.vorzeichen-grau').forEach(p => p.remove());
      E.feld.querySelectorAll('.vorzeichen-rot').forEach(p => p.classList.remove('vorzeichen-rot'));
      var voll = []; // schon gesetzte graue Zeichen
      toene.forEach(x => {
        // Ohne note: selbst Eingetragenes, das nicht aus dem Stück kommt
        if (!x.note || !x.name || stehtDa(E, x)) return;
        var svg = x.kopf.ownerSVGElement,
          z = zeichen(E, svg, x);
        if (!z) return;
        z.pfad.classList.add('vorzeichen-rot');
        var kopf = kasten(svg, x.kopf),
          b = z.pfad.getBBox(),
          dy = kopf.y + kopf.h / 2 - z.y,
          links = kopf.x - LUFT - b.width,
          // Nicht über andere Köpfe und Zeichen desselben Akkords
          dicht = voll.concat(
            E.toene
              .filter(y => y.note && y.system === x.system && Math.abs(y.t - x.t) < 1e-6)
              .flatMap(y => [y.kopf].concat([].slice.call(y.el.querySelectorAll('.vf-modifiers path'))))
              .map(p => kasten(svg, p)),
          ),
          trifft = () =>
            dicht.find(
              k => k.x < links + b.width && k.x + k.b > links && k.y < b.y + dy + b.height && k.y + k.h > b.y + dy,
            ),
          k;
        while ((k = trifft())) links = k.x - LUFT - b.width;
        QLEF.neuSvg(
          'path',
          {
            class: 'vorzeichen-grau',
            d: z.pfad.getAttribute('d'),
            transform: 'translate(' + (links - b.x) + ' ' + dy + ')',
          },
          svg,
        );
        voll.push({ x: links, y: b.y + dy, b: b.width, h: b.height });
      });
    },
  };
})();
