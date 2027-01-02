// Bauteil Merken: Jede Aufgabe weiß, ob sie begonnen, gelöst und ohne Hilfe gelöst ist. Mit dem Attribut merken bleibt das samt Eingabe auf dem Gerät.
// Den Namen im Speicher berechnet die Aufgabe selbst, aus ihrem Tag und einem Hash über ihre Attribute und Noten. Daraus folgt:
//   Ändert sich die Aufgabe, beginnt sie neu. Steht dieselbe Aufgabe noch einmal irgendwo, gilt sie dort auch als gelöst.
// Die Grundklasse legt das Bauteil in legeFuss() an. Eine Aufgabe mit Eingabe braucht dafür nur:
//   get sicherung()                 was zum Wiederherstellen nötig ist, alles was JSON kann. null heißt: nichts eingetragen
//   stelleHer(sicherung)            trägt es wieder ein und zeichnet
//   this.merken.beginne()           sobald Attribute und Noten feststehen (bei Noten macht das score.js). Liest das Gemerkte, zeichnet aber nichts
//   this.merken.stelleHer()         sobald die Aufgabe gezeichnet ist
// Gespeichert wird von selbst: nach meldeEingabe(), nach dem Checken und wenn Hilfestellung oder Lösung geöffnet werden.
// Jede Änderung meldet qlef-progress mit detail {started, helped, solved}, dasselbe steht in element.fortschritt:
//   started   es steht gerade etwas da
//   helped    Hilfestellung oder Lösung war offen, bevor die Aufgabe gelöst war
//   solved    gelöst. Ohne helped ist es ohne Hilfe gelöst
// Für das Siegel merkt es sich dazu die beste Stufe: meister auf Anhieb, gold ohne Hilfe, silber mit Hilfestellung, holz mit offener Lösung.
// Auf Anhieb heißt: ohne Hilfe und ohne ein falsches Checken. Nach einem falschen gibt es höchstens Gold, ab zwei höchstens Silber. Aufgaben ohne Knopf für die Hilfestellung gelten als ohne Hilfe gelöst.
// Einmal gelöst bleibt gelöst. Hochgeladene Stücke merkt es sich nicht. Ist der Speicher des Browsers gesperrt, geht nur das Merken nicht.
(function () {
  // Zählt nicht zur Aufgabe. Was hier fehlt, lässt sie nach einer Änderung höchstens unnötig neu beginnen.
  // Ob ein Schalter dasteht, „true“ heißt oder von selbst an ist, macht keinen Unterschied
  // src fehlt mit Absicht im Hash, denn die Noten selbst zählen
  var EGAL =
    /^(id|class|style|slot|hidden|lang|dir|role|tabindex|(data|aria)-.*|merken|src|abspielen|tempo|zoom|info|title|composer|klaviatur|tonvorrat|tonnamen|notenfarben|hochladen|loesung|loesung-name|fehler-markieren|export)$/;

  // 53 Bit, Verfahren cyrb53 von bryc (gemeinfrei). Nur zum Unterscheiden, nicht zum Sichern
  function hash(text) {
    var a = 0xdeadbeef,
      b = 0x41c6ce57;
    for (var i = 0; i < text.length; i++) {
      a = Math.imul(a ^ text.charCodeAt(i), 2654435761);
      b = Math.imul(b ^ text.charCodeAt(i), 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  // Zeilenenden und Einrückungen ändern keine Aufgabe
  function glatt(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  // Siegel von schlecht nach gut. Leer heißt: noch nicht gelöst
  var STUFEN = ['', 'holz', 'silber', 'gold', 'meister'];
  function bessere(a, b) {
    return STUFEN.indexOf(b) > STUFEN.indexOf(a) ? b : a;
  }

  QLEF.Merken = class {
    constructor(element) {
      this.element = element;
      this.leere();
    }
    leere() {
      this.name = ''; // leer: nichts speichern
      this.eingabe = null;
      this.hilfe = false; // Hilfestellung war schon einmal offen
      this.loesung = false; // Lösung war schon einmal offen
      this.fehler = 0; // so oft hat Checken schon „nicht richtig“ gesagt, für dieselbe Eingabe hintereinander nur einmal
      this.falsche = ''; // die Eingabe dazu
      this.allein = false; // schon einmal ohne Hilfe gelöst
      this.stufe = ''; // bestes Siegel bisher
      this.richtig = false; // auch die Eingabe, die gerade dasteht, ist fertig und richtig
      this.gemeldet = '';
    }
    // Nur Aufgaben mit Eingabe haben einen Fortschritt
    get aktiv() {
      return 'sicherung' in this.element && !this.element.hochgeladen;
    }
    get schluessel() {
      var e = this.element,
        teile = [...new Set(e.getAttributeNames().concat(e.standard))]
          .filter(n => !EGAL.test(n) && e.ist(n) && (n !== 'kontext' || e.leistet))
          .sort()
          .map(n => [n, glatt(e.wert(n))]);
      return e.localName + ':' + hash(JSON.stringify([teile, glatt(e.quelltext)]));
    }
    beginne() {
      this.leere();
      if (!this.aktiv) return;
      if (this.element.ist('merken')) this.name = this.schluessel;
      var g = this.lies();
      if (g) {
        this.eingabe = g.eingabe === undefined ? null : g.eingabe;
        ['hilfe', 'loesung', 'allein', 'richtig'].forEach(k => (this[k] = !!g[k]));
        this.fehler = +g.fehler || 0;
        this.stufe = bessere('', g.stufe);
      }
      this.melde();
    }
    stelleHer() {
      if (this.eingabe === null) return;
      this.holt = true;
      try {
        this.element.stelleHer(this.eingabe);
        if (this.richtig) this.element.pruefung.checke();
      } catch (e) {
        console.warn(this.element.localName + ': Das Gemerkte ließ sich nicht wiederherstellen', e);
      }
      this.holt = false;
    }

    // ---------- Was die Aufgabe meldet ----------
    // art: hilfe oder loesung, wie beim Knopf
    mitHilfe(art) {
      this[art] = true;
      this.halteFest();
    }
    schaffe() {
      this.stufe = bessere(
        this.stufe,
        this.loesung ? 'holz' : this.hilfe || this.fehler > 1 ? 'silber' : this.fehler ? 'gold' : 'meister',
      );
      if (!this.hilfe && !this.loesung) this.allein = true;
    }
    verfehle() {
      var e = JSON.stringify(this.element.sicherung);
      if (e !== this.falsche) this.fehler++;
      this.falsche = e;
    }
    halteFest() {
      if (!this.aktiv || this.holt) return;
      this.eingabe = this.element.sicherung;
      this.richtig = !!this.element.pruefung && this.element.pruefung.geloest; // Harmonisieren checkt nur eigene Töne
      // Dieselbe Aufgabe kann noch einmal offen sein. Was dort schon gelöst ist, geht hier nicht verloren
      var g = this.lies() || {};
      ['hilfe', 'loesung', 'allein'].forEach(k => (this[k] = this[k] || !!g[k]));
      this.fehler = Math.max(this.fehler, +g.fehler || 0);
      this.stufe = bessere(this.stufe, g.stufe);
      this.schreib();
      this.melde();
    }
    get fortschritt() {
      return {
        started: this.eingabe !== null,
        helped: (this.hilfe || this.loesung) && !this.allein && bessere('gold', this.stufe) !== this.stufe, // wer zuerst ohne Hilfe gelöst hat, darf danach nachsehen
        solved: !!this.stufe,
      };
    }
    melde() {
      var f = this.fortschritt,
        text = JSON.stringify(f);
      if (text === this.gemeldet) return;
      this.gemeldet = text;
      QLEF.sende(this.element, 'qlef-progress', f);
    }

    // ---------- Speicher: nur diese beiden kennen den localStorage ----------
    lies() {
      try {
        return (this.name && JSON.parse(localStorage.getItem(this.name))) || null;
      } catch (e) {
        return null;
      }
    }
    schreib() {
      if (!this.name) return;
      var g = {};
      ['eingabe', 'hilfe', 'loesung', 'fehler', 'allein', 'stufe', 'richtig'].forEach(k => {
        if (this[k] !== null && this[k] !== false && this[k] !== 0 && this[k] !== '') g[k] = this[k];
      });
      try {
        if (Object.keys(g).length) localStorage.setItem(this.name, JSON.stringify(g));
        else localStorage.removeItem(this.name);
      } catch (e) {}
    }
  };
})();
