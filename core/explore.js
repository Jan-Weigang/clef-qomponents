// Gemeinsames der Bausteine zum Erkunden. Sie brauchen kein MusicXML, die Noten entstehen aus den gewählten Tönen.
// Genutzt von <qlef-intervall> und <qlef-modi>.
//   class extends QLEF.Erkunden       Grundklasse, eine QLEF.Aufgabe ohne Stück. Der Baustein setzt Noten mit setzeNoten(töne)
//   QLEF.Erkunden.ton(s,v)            Ton {m Tonhöhe, s Stammton durchgezählt (C0 = 0), v Vorzeichen, n Name}
//   QLEF.Erkunden.lies(text)          Ton aus „E♭4“, „Es4“, „F#4“, „H3“, sonst null
//   QLEF.Erkunden.xml(töne)           MusicXML mit einer ganzen Note je Ton
(function () {
  var FOLGE = QLEF.analyse.STAMM;

  function ton(s, v) {
    return { m: QLEF.analyse.midi(s, v), s: s, v: v, n: QLEF.analyse.name(FOLGE[s % 7], v) };
  }
  // „E♭4“, „Es4“, „F#4“, „H3“ lesen, sonst null
  function lies(t) {
    var x = QLEF.analyse.ton(t);
    return x && x.oktave > 0 && x.oktave < 8 && Math.abs(x.v) < 2 ? ton(x.oktave * 7 + x.l, x.v) : null;
  }
  function xml(toene) {
    return (
      '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part></part-list><part id="P"><measure number="1">' +
      '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time print-object="no"><beats>' +
      4 * toene.length +
      '</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
      toene
        .map(
          x =>
            '<note><pitch><step>' +
            'CDEFGAB'[x.s % 7] +
            '</step><alter>' +
            x.v +
            '</alter><octave>' +
            Math.floor(x.s / 7) +
            '</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>',
        )
        .join('') +
      '<barline location="right"><bar-style>light-heavy</bar-style></barline></measure></part></score-partwise>'
    );
  }

  QLEF.Erkunden = class extends QLEF.Aufgabe {
    // Es gibt kein Stück: nichts zu laden, kein Knopf für Dateien. Abspielen hat jeder Baustein selbst.
    hole() {
      this.anfang = this.zustand;
      // Erst nach dem Zeichnen melden, das Laden leert die Meldung
      return Promise.resolve(this.zeig()).then(ok => {
        if (this.unklar) this.melde(this.unklar);
        return ok;
      });
    }
    // Ton aus einem Attribut. Fehlt es, gilt sonst. Steht etwas Unlesbares da, gilt sonst auch, aber mit Meldung. oktave, wenn der Ton ohne steht
    tonAus(attribut, sonst, oktave = '') {
      var text = this.getAttribute(attribut),
        t = text && lies(text.trim() + oktave);
      if (text && !t)
        this.unklar =
          '„' + text + '“ bei ' + attribut + ' ist kein Ton, zum Beispiel ' + sonst + '. Gezeigt wird ' + sonst + '.';
      return t || lies(sonst + oktave);
    }
    dateiknopf() {}
    spielknopf() {}
    get tempo() {
      return 4 * (+this.getAttribute('tempo') || 140);
    } // Töne pro Minute, gezeichnet sind ganze Noten
    // Verspricht true, wenn die Noten stehen, und false, wenn inzwischen andere gewählt wurden
    setzeNoten(toene) {
      this.feld.style.minHeight = this.feld.offsetHeight + 'px'; // sonst springt die Seite beim Austauschen
      return this.lade(xml(toene)).then(ok => {
        if (ok) this.feld.style.minHeight = '';
        return ok;
      });
    }
    zeichne() {
      if (this.osmd) this.osmd.EngravingRules.StretchLastSystemLine = true;
      super.zeichne();
    }
    // Leere Zeichenfläche unter den Noten; xs = Mitte jedes Notenkopfs
    unterzeile(hoehe) {
      var alt = this.feld.querySelector('.unter');
      if (alt) alt.remove();
      var f = this.feld,
        links = f.getBoundingClientRect().left - f.scrollLeft,
        b = f.querySelector('svg').getBoundingClientRect().width;
      return {
        svg: QLEF.neuSvg('svg', { 'class': 'unter', width: b, height: hoehe, 'aria-hidden': 'true' }, f),
        xs: this.toene.map(x => {
          var r = x.kopf.getBoundingClientRect();
          return r.left + r.width / 2 - links;
        }),
      };
    }
    // Die Lösung der Lehrkraft gehört zum Anfangszustand, zu allem anderen schlägt die Engine etwas vor
    get loesung() {
      return this.zustand === this.anfang
        ? super.loesung
        : { text: this.vorschlag(), art: 'vorschlag', titel: 'Lösungsvorschlag' };
    }
  };
  Object.assign(QLEF.Erkunden, { ton: ton, lies: lies, xml: xml });
})();
