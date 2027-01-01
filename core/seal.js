// Siegel für „alles richtig“: gefaltete Rosette mit Bändern, selbst gezeichnet.
//   QLEF.siegel(false)   Silber, „Gelöst“
//   QLEF.siegel(true)    Gold mit Stern und dunklen Bändern, „Ohne Hilfestellung gelöst“
// Gibt ein SVG als Text zurück, Zeichenfläche 64 × 64. Die Farben stehen als --siegel-… in css/colors.css.
(function () {
  var MITTE = 32;
  // Punkt im Abstand r vom Mittelpunkt (32|y), Winkel a im Uhrzeigersinn ab oben
  function punkt(r, a, y) {
    return (MITTE + r * Math.sin(a)).toFixed(1) + ' ' + (y - r * Math.cos(a)).toFixed(1);
  }
  function pfad(d, farbe, rest) {
    return '<path d="' + d + '" fill="' + farbe + '"' + (rest || '') + '/>';
  }
  function linie(farbe, breite) {
    return ' stroke="' + farbe + '" stroke-width="' + breite + '" stroke-linejoin="round"';
  }
  // Heller Rand hinter der ganzen Form, damit sich das Siegel von jedem Hintergrund abhebt
  var RAND = linie('var(--siegel-rand)', 5);
  // Rand aus n Bögen
  function bogenrand(n, r, y) {
    var b = ((r * Math.PI) / n) * 1.08,
      d = 'M' + punkt(r, 0, y);
    for (var i = 1; i <= n; i++) d += 'A' + b + ' ' + b + ' 0 0 1 ' + punkt(r, (2 * Math.PI * i) / n, y);
    return d + 'z';
  }
  function faltenkranz(n, r, innen, y, farbe, falte) {
    for (var d = '', i = 0; i < n; i++) {
      var a = (2 * Math.PI * i) / n;
      d += 'M' + punkt(innen, a, y) + 'L' + punkt(r, a, y);
    }
    return pfad(bogenrand(n, r, y), farbe) + pfad(d, 'none', linie(falte, 1.1));
  }
  function stern(y, r) {
    for (var d = '', i = 0; i < 10; i++) d += (i ? 'L' : 'M') + punkt(i % 2 ? r * 0.43 : r, (Math.PI * i) / 5, y);
    return d + 'z';
  }
  function baender(y) {
    return [-1, 1]
      .map(
        s =>
          `M${32 + 9 * s} ${y} ${32 + 16 * s} 62l${-6.3 * s}-2.6${s > 0 ? '-' : ' '}4.2 4.2L${32 + 0.5 * s} ${y + 3}z`,
      )
      .join('');
  }
  function streifen(y) {
    return [-1, 1].map(s => `M${32 + 11.8 * s} 57 ${32 + 7 * s} ${y + 4}`).join('');
  }
  QLEF.siegel = function (gut) {
    var farbe = gut ? 'var(--aktiv)' : 'var(--siegel-silber)',
      tief = gut ? 'var(--siegel-gold-tief)' : 'var(--siegel-silber-tief)',
      hell = gut ? 'var(--siegel-gold-hell)' : 'var(--siegel-silber-hell)',
      dunkel = 'var(--siegel-dunkel)',
      y = gut ? 28 : 25,
      aussen = gut ? 20.5 : 18.5,
      n = gut ? 16 : 14,
      band = y + 13;
    return (
      '<svg viewBox="0 0 64 64" overflow="visible" aria-hidden="true">' +
      pfad((gut ? stern(6.5, 6.3) : '') + bogenrand(n, aussen, y) + baender(band), 'var(--siegel-rand)', RAND) +
      pfad(baender(band), gut ? dunkel : tief) +
      pfad(streifen(band), 'none', linie(gut ? farbe : hell, 1.8)) +
      (gut ? faltenkranz(16, aussen, 14, y, tief, farbe) : '') +
      faltenkranz(14, gut ? 16.5 : aussen, 11, y, farbe, tief) +
      `<circle cx="32" cy="${y}" r="11.5" fill="${hell}"${linie(tief, 1.5)}/>` +
      pfad(
        'M9.3 18.6 3 12.3l1.9-1.9 4.4 4.4L19.1 5 21 6.9z',
        dunkel,
        ` transform="translate(22.9 ${y - 9.1}) scale(.76)"`,
      ) +
      (gut ? pfad(stern(6.5, 6.3), farbe, linie(tief, 1)) : '') +
      '</svg>'
    );
  };
})();
