// Vierstimmiger Klaviersatz mit Stimmführung: Der Basston bleibt unten, darüber liegt der volle Dreiklang in der Umkehrung mit den kürzesten Wegen.
//   QLEF.stimmfuehrung([akkord,null,akkord])   je Akkord (aus QLEF.stufen.akkord) vier Töne [{name,p,m,l,v,bass}], der Bass zuerst. null bleibt null
// Gerechnet wird vom ersten Akkord aus vorwärts. Ändert sich ein Akkord, bleiben also alle davor liegen.
// Parallelen in Quinten und Oktaven sind erlaubt, sie gehören zu den kürzesten Wegen.
(function () {
  var BASS = { tief: 40, hoch: 54, mitte: 45 }, // E2 bis F♯3: bleibt nah an der Notenzeile im Bassschlüssel
    OBEN = { tief: 55, hoch: 76, mitte: 61 }; // G3 bis E5: bleibt nah am Violinschlüssel und immer über dem Bass

  // Alle Höhen eines Tons im Umfang
  function hoehen(p, umfang) {
    var l = [];
    for (var m = umfang.tief; m <= umfang.hoch; m++) if (m % 12 === p) l.push(m);
    return l;
  }
  // Enge Lage in allen Umkehrungen und Oktaven: jeder Dreiklangston einmal unten, die anderen direkt darüber
  function umkehrungen(toene) {
    return toene.flatMap((_, i) =>
      hoehen(toene[i].p, OBEN)
        .map(tief => {
          var m = tief - 1;
          return [0, 1, 2].map(j => {
            var t = toene[(i + j) % 3];
            m += 1 + ((((t.p - m - 1) % 12) + 12) % 12);
            return Object.assign({}, t, { m: m });
          });
        })
        .filter(l => l[2].m <= OBEN.hoch),
    );
  }
  // Kürzester Weg aller Stimmen zusammen. Bei Gleichstand, und beim ersten Akkord, gewinnt die Mitte des Umfangs
  function naechste(wahl, vorher, mitte) {
    var weg = l => (vorher ? l.reduce((s, t, i) => s + Math.abs(t.m - vorher[i].m), 0) : 0),
      fern = l => Math.abs(l[0].m - mitte);
    return wahl.reduce((a, b) => ((weg(b) - weg(a) || fern(b) - fern(a)) < 0 ? b : a));
  }

  QLEF.stimmfuehrung = function (akkorde) {
    var bass, oben;
    return akkorde.map(a => {
      if (!a) return null;
      bass = naechste(
        hoehen(a.bass.p, BASS).map(m => [Object.assign({}, a.bass, { m: m, bass: true })]),
        bass,
        BASS.mitte,
      );
      oben = naechste(umkehrungen(a.dreiklang), oben, OBEN.mitte);
      return bass.concat(oben);
    });
  };
})();
