// Typische Akkorde zu einer Melodie, Lösungsvorschlag von <qlef-harmonie>.
//   QLEF.typischeAkkorde(takte, angebot)   ein Akkord aus angebot pro Takt, null für leere Takte
// takte     je Takt die Töne der Melodie [{name, t: Einsatz, d: Dauer}], ohne Pausen. Takte ohne Akkord, etwa ein Auftakt, sind []
// angebot   Akkorde zur Auswahl, wie QLEF.stufen.akkord sie liefert
// Gesucht ist die Folge, die möglichst viel Melodie enthält und übliche Wege geht: Beginn und Schluss auf der Tonika, Dominante vor Tonika.
(function () {
  function tonika(x) {
    return /^i$/i.test(x.stufe);
  }
  // Wie viel der Melodie im Akkord liegt, nach Dauer. Der erste Ton im Takt zählt anderthalbfach
  function deckung(x, toene) {
    var start = Math.min(...toene.map(y => y.t)),
      pc = x.toene.map(y => y.p),
      summe = 0,
      drin = 0;
    toene.forEach(y => {
      var g = y.d * (y.t - start < 1e-6 ? 1.5 : 1);
      summe += g;
      if (pc.indexOf(QLEF.analyse.hoehe(y.name)) >= 0) drin += g;
    });
    return drin / (summe || 1);
  }
  // Punkte für einen Akkord in seinem Takt
  function passt(x, toene) {
    return (
      2 * deckung(x, toene) -
      (x.eigen || x.stufe === 'V' ? 0 : 0.4) -
      (x.art === 'vermindert' ? 0.3 : 0) +
      (tonika(x) ? 0.1 : /^(iv|v)$/i.test(x.stufe) ? 0.05 : 0)
    );
  }
  // Punkte für den Weg von einem Akkord zum nächsten
  function weg(a, b) {
    if (a === b) return -0.1;
    if (a.stufe === 'V' && tonika(b)) return 0.3;
    if (/^(ii°?|iv)$/i.test(a.stufe) && b.stufe === 'V') return 0.15;
    return 0;
  }

  QLEF.typischeAkkorde = function (takte, angebot) {
    var aus = takte.map(() => null),
      orte = [...takte.keys()].filter(i => takte[i].length);
    if (!orte.length || !angebot.length) return aus;
    // Beste Folge insgesamt: pro Takt und Akkord den besten Vorgänger merken
    var punkte = angebot.map(x => passt(x, takte[orte[0]]) + (tonika(x) ? 0.3 : 0)),
      her = [];
    orte.slice(1).forEach((o, k) => {
      var alt = punkte,
        letzter = k === orte.length - 2,
        vorher = [];
      punkte = angebot.map((x, j) => {
        var summen = angebot.map((v, q) => alt[q] + weg(v, x)),
          beste = Math.max(...summen);
        vorher[j] = summen.indexOf(beste);
        return beste + passt(x, takte[o]) + (letzter && tonika(x) ? 0.6 : 0);
      });
      her.push(vorher);
    });
    // Vom besten Schluss aus zurückgehen
    var j = punkte.indexOf(Math.max(...punkte));
    for (var k = orte.length - 1; k >= 0; k--) {
      aus[orte[k]] = angebot[j];
      if (k) j = her[k - 1][j];
    }
    return aus;
  };
})();
