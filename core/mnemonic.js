// Merksätze für die Schritte einer Tonleiter.
//   QLEF.merksatz([2,1,2,2,1,2,2])   Halbtöne pro Schritt, ergibt ein Wort pro Schritt oder [], wenn kein Satz passt
(function () {
  var SAETZE = [
    ['Gustav Gans hat ganz goldenes gelocktes Haar', [2, 2, 1, 2, 2, 2, 1]],
    ['Gierige Hamster genießen ganze Haselnüsse übermäßig hastig', [2, 1, 2, 2, 1, 3, 1]],
  ];
  // Merksatz so drehen, dass er zu den Schritten passt; ohne passenden Satz nur die Zeichen
  QLEF.merksatz = function (schritte) {
    var aus = [];
    if (schritte.length < 6) return aus;
    SAETZE.forEach(function (z) {
      var w = z[0].split(' ');
      for (var d = 0; d < 7 && !aus.length; d++)
        if (
          schritte.every(function (v, i) {
            return v === z[1][(d + i) % 7];
          })
        )
          aus = schritte.map(function (v, i) {
            return w[(d + i) % 7];
          });
    });
    return aus;
  };
})();
