// Bauteil Akkordzeile: schreibt unter ein Stück in MusicXML eine eigene Zeile mit Akkorden, für <qlef-harmonie> auf dem Blatt und im Export.
//   QLEF.akkordzeile(xml, akkorde, {lage, symbole})   {xml, teilung} oder null, wenn die Datei kein lesbares Stück ist
// akkorde   pro Takt zwei Plätze, Akkord {name, toene:[{l,v,m,bass}]} oder null. Ohne zweiten Akkord gilt der erste für den ganzen Takt
// lage      'weit' Bassschlüssel, 'vierstimmig' zwei Notenzeilen: In die untere kommen die Töne mit bass. Sonst Violinschlüssel
// symbole   Namen der Akkorde als Akkordsymbole dazuschreiben, nur für den Export
// teilung   je Takt der Einsatz des zweiten Akkords: {ab: Anteil einer ganzen Note, schlag: Zählzeit}, null bei unteilbaren Takten
(function () {
  var NAME = 'Akkorde',
    ID = 'qlef-akkorde',
    STAMM = QLEF.analyse.STAMM,
    HALB = QLEF.analyse.HALB,
    // Länge in Vierteln, die sich als eine Note schreiben lässt: [Viertel, Name, Punkte]
    WERTE = [
      [8, 'breve', 0],
      [6, 'whole', 1],
      [4, 'whole', 0],
      [3, 'half', 1],
      [2, 'half', 0],
      [1.5, 'quarter', 1],
      [1, 'quarter', 0],
      [0.75, 'eighth', 1],
      [0.5, 'eighth', 0],
      [0.25, '16th', 0],
    ];
  var el = QLEF.neuXml;

  function kinder(n, name) {
    return [].filter.call(n.children, k => k.nodeName === name);
  }
  function zahl(n, name) {
    var k = n && kinder(n, name)[0];
    return k ? +k.textContent : 0;
  }

  // ---------- Den Takt der Melodie lesen ----------
  // zeit {div: Teile pro Viertel, schlaege, art} gilt weiter, bis ein Takt etwas anderes angibt
  function liesAngaben(attribute, zeit, angaben) {
    [].forEach.call(attribute.children, a => {
      if (a.nodeName === 'divisions') zeit.div = +a.textContent || zeit.div;
      if (a.nodeName === 'time' && zahl(a, 'beat-type')) {
        zeit.schlaege = zahl(a, 'beats');
        zeit.art = zahl(a, 'beat-type');
      }
      if (
        /^(divisions|key|time|transpose)$/.test(a.nodeName) &&
        !angaben[a.nodeName] &&
        (!a.getAttribute('number') || a.getAttribute('number') === '1')
      )
        angaben[a.nodeName] = a.cloneNode(true);
    });
  }
  // {angaben: Tonart, Taktart … zum Übernehmen, lang: Länge des Takts}
  function liesTakt(mass, zeit) {
    var pos = 0,
      lang = 0,
      angaben = {};
    [].forEach.call(mass.children, k => {
      var dauer = zahl(k, 'duration');
      if (k.nodeName === 'attributes') liesAngaben(k, zeit, angaben);
      else if (k.nodeName === 'backup') pos -= dauer;
      else if (
        k.nodeName === 'forward' ||
        (k.nodeName === 'note' && !kinder(k, 'chord').length && !kinder(k, 'grace').length)
      )
        pos += dauer;
      lang = Math.max(lang, pos);
    });
    return { angaben: angaben, lang: lang || voll(zeit) };
  }
  function voll(zeit) {
    return ((zeit.schlaege * 4) / zeit.art) * zeit.div;
  }
  // Zweiter Akkord auf der Mitte, bei ungeraden Takten auf dem schwachen Rest: 2+2, 2+1, 3+2; Achteltakte in Dreiergruppen.
  // ab zählt hier wie lang in Teilen. null, wenn sich der Takt nicht teilen lässt, etwa ein Auftakt
  function einsatz(zeit, lang) {
    var gruppe = zeit.art >= 8 && zeit.schlaege % 3 === 0 && zeit.schlaege > 3 ? 3 : 1,
      zahlen = zeit.schlaege / gruppe,
      vorn = Math.ceil(zahlen / 2),
      ab = ((vorn * gruppe * 4) / zeit.art) * zeit.div;
    return zahlen >= 2 && lang === voll(zeit) && ab % 1 === 0 ? { ab: ab, schlag: vorn + 1 } : null;
  }

  // ---------- Den Takt der Akkordzeile schreiben ----------
  function schreibAngaben(M, angaben, erster, zeilen, lage) {
    if (!erster && !Object.keys(angaben).length) return;
    var A = el('attributes', M);
    // Diese Reihenfolge schreibt MusicXML vor
    ['divisions', 'key', 'time', 'staves', 'clef', 'transpose'].forEach(n => {
      if (n === 'staves') {
        if (erster && zeilen[1]) el('staves', A, 2);
      } else if (n === 'clef' && erster)
        zeilen.forEach(z => {
          var c = el('clef', A),
            tief = z === 2 || lage === 'weit';
          c.setAttribute('number', z);
          el('sign', c, tief ? 'F' : 'G');
          el('line', c, tief ? 4 : 2);
        });
      else if (angaben[n]) {
        angaben[n].removeAttribute('number');
        A.appendChild(angaben[n]);
      }
    });
  }
  function schreibPause(M, lang, z, zwei) {
    var r = el('note', M);
    el('rest', r).setAttribute('measure', 'yes');
    el('duration', r, lang);
    if (zwei) {
      el('voice', r, z);
      el('staff', r, z);
    }
  }
  // Töne dieser Notenzeile von unten nach oben. Eigene Töne können alle in einer der beiden Zeilen stehen, die andere bekommt eine Pause: [null]
  function toeneIn(a, z, zwei) {
    var l = a ? a.toene.filter(t => !zwei || !!t.bass === (z === 2)).sort((x, y) => x.m - y.m) : [];
    return l.length ? l : [null];
  }
  // Ein Ton oder eine Pause. o: {lang, wert, z, zwei, dazu: weiterer Ton im Akkord, boegen: ['stop','start']}
  function schreibNote(M, t, o) {
    var note = el('note', M);
    if (o.dazu) el('chord', note);
    if (t) {
      var p = el('pitch', note);
      el('step', p, t.l === 6 ? 'B' : STAMM[t.l]);
      if (t.v) el('alter', p, t.v);
      el('octave', p, (t.m - t.v - HALB[t.l]) / 12 - 1);
    } else el('rest', note);
    el('duration', note, o.lang);
    var boegen = t ? o.boegen : [];
    boegen.forEach(b => el('tie', note).setAttribute('type', b));
    el('voice', note, o.z);
    if (o.wert) {
      el('type', note, o.wert[1]);
      if (o.wert[2]) el('dot', note);
    }
    if (o.zwei) el('staff', note, o.z);
    if (boegen.length) {
      var n = el('notations', note);
      boegen.forEach(b => el('tied', n).setAttribute('type', b));
    }
  }
  // Akkord oder Pause; Längen wie 5/4 brauchen mehrere gebundene Noten
  function schreibAkkord(M, a, lang, z, zwei, div) {
    var toene = toeneIn(a, z, zwei);
    for (var rest = lang, n; rest > 0; rest -= n) {
      var wert = WERTE.find(x => x[0] * div <= rest && (x[0] * div) % 1 === 0);
      n = wert ? wert[0] * div : rest;
      var boegen = [rest < lang && 'stop', rest > n && 'start'].filter(Boolean);
      toene.forEach((t, j) =>
        schreibNote(M, t, { lang: n, wert: wert, z: z, zwei: zwei, dazu: j > 0, boegen: boegen }),
      );
    }
  }
  // Schluss- und Doppelstriche auch unten
  function schreibStriche(M, mass) {
    kinder(mass, 'barline').forEach(b => {
      var s = kinder(b, 'bar-style')[0];
      if (!s) return;
      var x = el('barline', M);
      x.setAttribute('location', b.getAttribute('location') || 'right');
      x.appendChild(s.cloneNode(true));
    });
  }

  QLEF.akkordzeile = function (xml, akkorde, o) {
    var d = QLEF.liesXml(xml);
    if (!d) return null;
    var w = d.documentElement,
      teil = kinder(w, 'part')[0],
      teile = kinder(w, 'part-list')[0];
    if (w.nodeName !== 'score-partwise' || !teil || !teile) return null;
    var lage = o && o.lage,
      zwei = lage === 'vierstimmig',
      zeilen = zwei ? [1, 2] : [1],
      zeit = { div: 1, schlaege: 4, art: 4 },
      sp = el('score-part', teile);
    sp.setAttribute('id', ID);
    el('part-name', sp, NAME);
    var P = el('part', w);
    P.setAttribute('id', ID);

    var teilung = kinder(teil, 'measure').map((mass, i) => {
      var M = el('measure', P);
      ['number', 'implicit'].forEach(a => {
        if (mass.hasAttribute(a)) M.setAttribute(a, mass.getAttribute(a));
      });
      var takt = liesTakt(mass, zeit),
        lang = takt.lang,
        zweiter = einsatz(zeit, lang),
        a = akkorde[2 * i],
        b = zweiter && akkorde[2 * i + 1];
      schreibAngaben(M, takt.angaben, !i, zeilen, lage);
      zeilen.forEach(z => {
        function schreib(x, l) {
          var s = o && o.symbole && x && z === 1 && QLEF.ausgabe.schreibSymbol(d, x.name);
          if (s) M.appendChild(s);
          schreibAkkord(M, x, l, z, zwei, zeit.div);
        }
        if (z === 2) el('duration', el('backup', M), lang);
        if (b) {
          schreib(a, zweiter.ab);
          schreib(b, lang - zweiter.ab);
        } else if (a) schreib(a, lang);
        else schreibPause(M, lang, z, zwei);
      });
      schreibStriche(M, mass);
      return zweiter && { ab: zweiter.ab / zeit.div / 4, schlag: zweiter.schlag };
    });
    return { xml: QLEF.schreibXml(d), teilung: teilung };
  };
})();
