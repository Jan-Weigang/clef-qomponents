// Bauteil Export: ein Stück als MusicXML-Datei auf das Gerät legen, zum Weiterarbeiten in Notenprogrammen.
//   QLEF.ausgabe.symbol('F♯m/C♯')              Akkordsymbol für MusicXML: {root:['F',1],kind:'minor',bass:['C',1]}, null, wenn der Name kein Dreiklang ist
//   QLEF.ausgabe.schreibSymbol(dokument, name) dasselbe als Element <harmony>, es gehört direkt vor die Note. null wie oben
//   QLEF.ausgabe.ergaenze(xml, {tempo, title, ersetzen})
//                                              trägt Tempo (Viertel pro Minute) und Titel ein, wo die Datei keine hat. ersetzen: das Tempo gilt statt dem in der Datei
//   QLEF.ausgabe.speichere(xml, 'Mein Lied')   der Browser legt „Mein Lied.musicxml“ in die Downloads
(function () {
  var KIND = { dur: 'major', moll: 'minor', vermindert: 'diminished', uebermaessig: 'augmented' };

  // MusicXML schreibt englisch: B ist H
  function ton(name) {
    var t = QLEF.analyse.ton(name);
    return [t.l === 6 ? 'B' : QLEF.analyse.STAMM[t.l], t.v];
  }
  function symbol(name) {
    var d = name && QLEF.analyse.dreiklang(name);
    return d && KIND[d.art] ? { root: ton(d.grund), kind: KIND[d.art], bass: d.bass ? ton(d.bass) : null } : null;
  }

  function el(wo, name, text) {
    var d = wo.ownerDocument,
      n = d.createElementNS(d.documentElement.namespaceURI, name);
    if (text !== undefined) n.textContent = text;
    return wo.appendChild(n);
  }
  function schreibSymbol(dokument, name) {
    var s = symbol(name);
    if (!s) return null;
    var h = dokument.createElementNS(dokument.documentElement.namespaceURI, 'harmony');
    function teil(art, t) {
      var e = el(h, art);
      el(e, art + '-step', t[0]);
      if (t[1]) el(e, art + '-alter', t[1]);
    }
    teil('root', s.root);
    el(h, 'kind', s.kind);
    if (s.bass) teil('bass', s.bass);
    return h;
  }

  function ergaenze(xml, o) {
    var d = QLEF.liesXml(xml),
      w = d.documentElement,
      takt = w.querySelector('part>measure');
    if (o.ersetzen) {
      w.querySelectorAll('metronome').forEach(m => (m.closest('direction') || m).remove());
      w.querySelectorAll('sound[tempo]').forEach(s => s.removeAttribute('tempo'));
    }
    if (o.tempo && takt && !w.querySelector('metronome,sound[tempo]')) {
      var r = el(takt, 'direction'),
        m = el(el(r, 'direction-type'), 'metronome');
      r.setAttribute('placement', 'above');
      el(m, 'beat-unit', 'quarter');
      el(m, 'per-minute', o.tempo);
      el(r, 'sound').setAttribute('tempo', o.tempo);
      // Vor die erste Note, aber hinter Takt- und Tonart
      takt.insertBefore(r, takt.querySelector('note'));
    }
    if (o.title && !w.querySelector('work-title,movement-title')) {
      var werk = w.querySelector('work') || w.insertBefore(el(w, 'work'), w.firstChild);
      el(werk, 'work-title', o.title);
    }
    var text = QLEF.schreibXml(d);
    return /^<\?xml/.test(text) ? text : '<?xml version="1.0" encoding="UTF-8"?>\n' + text;
  }

  function speichere(xml, name) {
    var url = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml' })),
      // Zeichen, die in Dateinamen nicht überall erlaubt sind
      a = QLEF.neu('a', { href: url, download: name.replace(/[\\/:*?"<>|\s]+/g, ' ').trim() + '.musicxml' });
    document.body.append(a); // Firefox und Safari laden sonst nicht immer
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  QLEF.ausgabe = { symbol: symbol, schreibSymbol: schreibSymbol, ergaenze: ergaenze, speichere: speichere };
})();
