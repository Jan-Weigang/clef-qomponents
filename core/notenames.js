// Tonnamen unter den Noten, Attribut tonnamen.
//   QLEF.tonnamen.schreibe(xml,darf)        {xml, vers, texte}: dasselbe Stück mit Namen als Liedtext, texte = alles, was dort steht.
//                                           darf(system,note) sagt, ob eine Note einen Namen bekommt. system ab 0, note aus der Datei
//   QLEF.tonnamen.trenne(osmd,toene,vers)   nach dem Zeichnen: jeder Eintrag in toene bekommt sein schild
(function () {
  // Tonnamen als Liedtext in die Datei schreiben, dann schafft OSMD von selbst Platz. Vorhandener Text bleibt darüber stehen.
  function schreibe(text, darf) {
    var d = QLEF.liesXml(text),
      erste = 0,
      texte = new Set();
    if (!d) return { xml: text, vers: '', texte: texte };
    var liste = (e, q) => [].slice.call(e.querySelectorAll(q)),
      wert = (n, q) => (n.querySelector(q) || {}).textContent,
      nr =
        Math.max.apply(
          null,
          liste(d, 'lyric')
            .map(l => parseInt(l.getAttribute('number')) || 1)
            .concat(0),
        ) + 1;
    liste(d, 'part').forEach(p => {
      var klang = [],
        zeilen = Math.max.apply(
          null,
          liste(p, 'staves')
            .map(s => +s.textContent)
            .concat(1),
        ),
        fertig = () => {
          if (!klang.length) return;
          var l = d.createElementNS(klang[0].n.namespaceURI, 'lyric'),
            e = (t, x) => {
              l.appendChild(d.createElementNS(l.namespaceURI, t)).textContent = x;
            };
          l.setAttribute('number', nr);
          var namen = klang
            .sort((a, b) => a.h - b.h)
            .map(x => x.name)
            .join(' ');
          e('syllabic', 'single');
          e('text', namen);
          texte.add(namen);
          klang[0].n.appendChild(l);
          klang = [];
        };
      liste(p, 'note').forEach(n => {
        if (!n.querySelector('chord')) fertig();
        var s = wert(n, 'pitch>step');
        if (!s || n.querySelector('grace,tie[type=stop]') || !darf(erste + (+wert(n, 'staff') || 1) - 1, n)) return;
        var v = Math.round(+wert(n, 'pitch>alter') || 0);
        klang.push({
          n: n,
          name: QLEF.analyse.name(s === 'B' ? 'H' : s, v),
          h: 7 * wert(n, 'pitch>octave') + 'CDEFGAB'.indexOf(s),
        });
      });
      fertig();
      erste += zeilen;
    });
    return { xml: QLEF.schreibXml(d), vers: String(nr), texte: texte };
  }
  // Tonnamen unter den Noten: aus dem Liedtext von OSMD ein eigenes Stück Text pro Ton machen, damit sich jeder Name mit seinem Notenkopf färben kann
  function trenne(osmd, toene, vers) {
    osmd.GraphicSheet.MeasureList.forEach(z =>
      z.forEach(m => {
        if (m)
          m.staffEntries.forEach(s =>
            s.LyricsEntries.forEach(g => {
              var l = g.LyricsEntry,
                text = l.VerseNumber === vers && g.GraphicalLabel.SVGNode;
              text = text && (text.localName === 'text' ? text : text.querySelector('text'));
              if (!text) return;
              var frei = toene.filter(x => x.name && !x.haelt && x.note.ParentVoiceEntry === l.Parent);
              var namen = text.textContent.split(' ');
              text.textContent = '';
              namen.forEach((n, i) => {
                if (i) text.append(' ');
                var t = text.appendChild(document.createElementNS(text.namespaceURI, 'tspan')),
                  k = frei.findIndex(x => x.name === n);
                t.textContent = n;
                t.setAttribute('class', 'name-ton');
                if (k >= 0) frei.splice(k, 1)[0].schild = t;
              });
            }),
          );
      }),
    );
    // Übergebundene Noten haben keinen eigenen Namen, es gilt der vom Anfang des Bogens
    toene.forEach(x => {
      if (x.haelt) {
        var a = toene.find(y => y.note === x.note.NoteTie.StartNote);
        if (a) x.schild = a.schild;
      }
    });
  }

  QLEF.tonnamen = { schreibe: schreibe, trenne: trenne };
})();
