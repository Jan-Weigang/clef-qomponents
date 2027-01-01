// Notenzeichen für eigene Notenzeilen, etwa unter der Klaviatur und beim Eintragen.
//   QLEF.glyphen().then(G => …)   G = {clef,bass,kopf,♭,♮,♯}, jedes {d Pfad, x, y Bezugshöhe, b Breite}, dazu abstand der Notenlinien
// OSMD zeichnet die Zeichen einmal unsichtbar, daraus kommen die Umrisse. So sehen sie aus wie in den Noten.
(function () {
  var glyphen = null;
  QLEF.glyphen = function () {
    return (glyphen =
      glyphen ||
      QLEF.skript('lib/opensheetmusicdisplay.min.js').then(function () {
        var d = document.body.appendChild(document.createElement('div'));
        d.style.cssText = 'position:absolute;left:0;top:0;width:900px;visibility:hidden';
        d.setAttribute('aria-hidden', 'true');
        // ♮ braucht einen Ton, den die Vorzeichnung verändert (Fis), sonst zeichnet OSMD es nicht
        function note(l, v, z) {
          return (
            '<note><pitch><step>' +
            l +
            '</step><alter>' +
            v +
            '</alter><octave>4</octave></pitch><duration>1</duration><type>quarter</type><accidental>' +
            z +
            '</accidental></note>'
          );
        }
        var o = new opensheetmusicdisplay.OpenSheetMusicDisplay(d, {
          autoResize: false,
          backend: 'svg',
          drawTitle: false,
          drawPartNames: false,
        });
        return o
          .load(
            '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part><score-part id="Q"><part-name>Q</part-name></score-part></part-list><part id="P"><measure number="1"><attributes><divisions>1</divisions><key><fifths>1</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
              note('B', -1, 'flat') +
              note('F', 0, 'natural') +
              note('C', 1, 'sharp') +
              '</measure></part><part id="Q"><measure number="1"><attributes><divisions>1</divisions><clef><sign>F</sign><line>4</line></clef></attributes><note><rest measure="yes"/><duration>3</duration></note></measure></part></score-partwise>',
          )
          .then(function () {
            o.render();
            var g = {},
              linien = [].slice
                .call(d.querySelectorAll('.vf-stave path'))
                .map(function (p) {
                  return p.getBBox();
                })
                .filter(function (b) {
                  return b.width > 50 && b.height < 1;
                })
                .map(function (b) {
                  return b.y;
                })
                .sort(function (a, b) {
                  return a - b;
                })
                .slice(0, 10),
              A = (linien[4] - linien[0]) / 4;
            function nimm(p, n, y) {
              var b = p.getBBox();
              g[n] = { d: p.getAttribute('d'), x: b.x, y: y, b: b.width };
            }
            var S = d.querySelectorAll('.vf-clef');
            nimm(S[0].querySelector('path'), 'clef', linien[4]);
            nimm(S[1].querySelector('path'), 'bass', linien[9]);
            d.querySelectorAll('.vf-stavenote').forEach(function (n, i) {
              if (i > 2) return;
              var k = n.querySelector('.vf-notehead'),
                b = k.getBBox(),
                mitte = b.y + b.height / 2;
              if (!i) nimm(k, 'kopf', mitte);
              nimm(n.querySelector('.vf-modifiers path'), '♭♮♯'[i], mitte);
            });
            g.abstand = A;
            return g;
          })
          .finally(function () {
            d.remove();
          });
      }));
  };
})();
