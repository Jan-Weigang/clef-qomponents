// Siegel für „alles richtig“: gefaltete Rosette mit Bändern, selbst gezeichnet.
//   QLEF.siegel('gold')     mit Stern und dunklen Bändern, ohne Hilfe gelöst
//   QLEF.siegel('silber')   mit Hilfestellung gelöst
//   QLEF.siegel('holz')     gelöst, nachdem die Lösung offen war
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
  function haken(y, mass, farbe, rest) {
    return pfad(
      'M9.3 18.6 3 12.3l1.9-1.9 4.4 4.4L19.1 5 21 6.9z',
      farbe,
      ` transform="translate(${32 - 12 * mass} ${y - 12 * mass}) scale(${mass})"` + (rest || ''),
    );
  }
  function svg(inhalt) {
    return '<svg viewBox="0 0 64 64" overflow="visible" aria-hidden="true">' + inhalt + '</svg>';
  }
  // Holz: Baumscheibe mit Rinde, Jahresringen und einem Riss
  function baumscheibe() {
    var holz = 'var(--siegel-holz)',
      tief = 'var(--siegel-holz-tief)',
      hell = 'var(--siegel-holz-hell)',
      rinde = '';
    for (var i = 0; i < 36; i++)
      rinde +=
        (i ? 'L' : 'M') +
        punkt(23 + [0, 0.9, 0.2, 1.1, -0.3, 0.6][i % 6] + 0.5 * Math.sin(i * 1.7), (Math.PI * i) / 18, 32);
    rinde += 'z';
    function ring(x, r, breite) {
      return `<circle cx="${x}" cy="32.3" r="${r}" fill="none"${linie(holz, breite)}/>`;
    }
    return svg(
      pfad(rinde, 'var(--siegel-rand)', RAND) +
        pfad(rinde, tief, linie(tief, 1)) +
        `<circle cx="32" cy="32" r="20.2" fill="${hell}"/>` +
        ring(31.6, 17.3, 1.5) +
        ring(31.2, 14.2, 1.1) +
        ring(31.4, 11.2, 1.4) +
        ring(31.7, 8, 1) +
        ring(32, 4.6, 1) +
        pfad('M50.8 24.5 43 28.3l8.9-1z', tief) +
        // Heller Saum, damit der Haken auf den Ringen lesbar bleibt
        haken(32, 1.17, hell, linie(hell, 3.4)) +
        haken(32, 1.17, 'var(--siegel-dunkel)'),
    );
  }
  QLEF.siegel = function (stufe) {
    if (stufe === 'holz') return baumscheibe();
    var gut = stufe === 'gold',
      farbe = gut ? 'var(--aktiv)' : 'var(--siegel-silber)',
      tief = gut ? 'var(--siegel-gold-tief)' : 'var(--siegel-silber-tief)',
      hell = gut ? 'var(--siegel-gold-hell)' : 'var(--siegel-silber-hell)',
      dunkel = 'var(--siegel-dunkel)',
      y = gut ? 28 : 25,
      aussen = gut ? 20.5 : 18.5,
      n = gut ? 16 : 14,
      band = y + 13;
    return svg(
      pfad((gut ? stern(6.5, 6.3) : '') + bogenrand(n, aussen, y) + baender(band), 'var(--siegel-rand)', RAND) +
        pfad(baender(band), gut ? dunkel : tief) +
        pfad(streifen(band), 'none', linie(gut ? farbe : hell, 1.8)) +
        (gut ? faltenkranz(16, aussen, 14, y, tief, farbe) : '') +
        faltenkranz(14, gut ? 16.5 : aussen, 11, y, farbe, tief) +
        `<circle cx="32" cy="${y}" r="11.5" fill="${hell}"${linie(tief, 1.5)}/>` +
        haken(y, 0.76, dunkel) +
        (gut ? pfad(stern(6.5, 6.3), farbe, linie(tief, 1)) : ''),
    );
  };
})();
