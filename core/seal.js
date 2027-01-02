// Siegel für „alles richtig“: gefaltete Rosette mit Bändern, darüber ein Pokal, selbst gezeichnet.
//   QLEF.siegel('meister')  auf Anhieb gelöst: ohne Hilfe und ohne falsches Checken
//   QLEF.siegel('gold')     mit Stern und dunklen Bändern, ohne Hilfe gelöst, aber nicht beim ersten Checken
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
  // Holz: Baumscheibe mit Rinde, Jahresringen und einem Riss, dazu die Bänder der Rosette
  function baumscheibe() {
    var holz = 'var(--siegel-holz)',
      tief = 'var(--siegel-holz-tief)',
      hell = 'var(--siegel-holz-hell)',
      y = 24,
      band = y + 14,
      kante = 2.5; // so viel ist unten von der Dicke der Scheibe zu sehen
    // Ungleichmäßiger Umriss, bei jedem Aufruf derselbe
    function rinde(y) {
      for (var d = '', i = 0; i < 30; i++)
        d +=
          (i ? 'L' : 'M') +
          punkt(19 + [0, 0.8, 0.1, 0.9, -0.3][i % 5] + 0.4 * Math.sin(i * 1.7), (Math.PI * i) / 15, y);
      return d + 'z';
    }
    function ring(x, r) {
      return `<circle cx="${x}" cy="${y + 0.2}" r="${r}" fill="none"${linie(holz, 1.5)}/>`;
    }
    return svg(
      pfad(rinde(y) + rinde(y + kante) + baender(band), 'var(--siegel-rand)', RAND) +
        pfad(baender(band), tief) +
        pfad(streifen(band), 'none', linie(holz, 2.6)) +
        pfad(rinde(y + kante), tief, linie(tief, 1.6)) +
        pfad(rinde(y), holz, linie(tief, 1.4)) +
        `<circle cx="32" cy="${y}" r="16.4" fill="${hell}"/>` +
        ring(31.6, 14) +
        ring(31.8, 10.4) +
        pfad('M' + punkt(19.4, 1.02, y) + 'L' + punkt(12.5, 1.2, y) + 'L' + punkt(19.4, 1.3, y) + 'z', tief) +
        // Heller Saum, damit der Haken auf den Ringen lesbar bleibt
        haken(y, 1.02, hell, linie(hell, 3.2)) +
        haken(y, 1.02, 'var(--siegel-dunkel)'),
    );
  }
  // Pokal mit Henkeln, Haken auf dem Kelch und dunklem Sockel
  function pokal() {
    var gold = 'var(--aktiv)',
      tief = 'var(--siegel-gold-tief)',
      hell = 'var(--siegel-gold-hell)',
      dunkel = 'var(--siegel-dunkel)',
      kelch = 'M17 6h30c0 17-4.5 27.5-15 28.5C21.5 33.5 17 23 17 6z',
      henkel = 'M18 10.5H8.5c0 9 4 14.5 12 15.5M46 10.5h9.5c0 9-4 14.5-12 15.5',
      fuss = 'M29 33h6l1.5 10h-9z',
      sockel = 'M21 50.5h22l2.5 10h-27z',
      platte = 'M23 43h18v7.5H23z';
    return svg(
      pfad(kelch + fuss + sockel + platte, 'var(--siegel-rand)', RAND) +
        pfad(henkel, 'none', linie('var(--siegel-rand)', 9)) +
        pfad(henkel, 'none', linie(tief, 5)) +
        pfad(henkel, 'none', linie(gold, 2.6)) +
        pfad(fuss, tief) +
        pfad(platte, gold, linie(tief, 1.2)) +
        pfad(sockel, dunkel) +
        pfad('M27 54h10v3H27z', gold) +
        pfad(kelch, gold, linie(tief, 1.4)) +
        pfad('M20.5 9.5c.3 9 2.2 15.5 5.5 19.5-1.5-6-2-12-2-19.5z', hell) +
        pfad('M15.5 3.5h33v4.5h-33z', hell, linie(tief, 1.2)) +
        haken(19, 0.86, hell, linie(hell, 3)) +
        haken(19, 0.86, dunkel),
    );
  }
  QLEF.siegel = function (stufe) {
    if (stufe === 'meister') return pokal();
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
