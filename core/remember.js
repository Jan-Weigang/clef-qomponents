// Bauteil Merken: Jede Aufgabe weiß, ob sie begonnen, gelöst und ohne Hilfe gelöst ist. Mit dem Attribut merken bleibt das samt Eingabe auf dem Gerät.
// Den Namen im Speicher berechnet die Aufgabe selbst, aus ihrem Tag und einem Hash über ihre Attribute und Noten. Daraus folgt:
//   Ändert sich die Aufgabe, beginnt sie neu. Steht dieselbe Aufgabe noch einmal irgendwo, gilt sie dort auch als gelöst.
// Die Grundklasse legt das Bauteil in legeFuss() an. Eine Aufgabe mit Eingabe braucht dafür nur:
//   get sicherung()                 was zum Wiederherstellen nötig ist, alles was JSON kann. null heißt: nichts eingetragen
//   stelleHer(sicherung)            trägt es wieder ein und zeichnet
//   this.merken.beginne()           sobald Attribute und Noten feststehen (bei Noten macht das score.js). Liest das Gemerkte, zeichnet aber nichts
//   this.merken.stelleHer()         sobald die Aufgabe gezeichnet ist
// Gespeichert wird von selbst: nach meldeEingabe(), nach dem Checken und wenn Hilfestellung oder Lösung geöffnet werden.
// Jede Änderung meldet qlef-progress mit detail {reset, started, helped, solved}, dasselbe steht in element.fortschritt:
//   reset     die Eingabe wurde wieder gelöscht, es steht gerade nichts da
//   started   es steht etwas da
//   helped    Hilfestellung oder Lösung war offen, bevor die Aufgabe gelöst war
//   solved    gelöst. Ohne helped ist es ohne Hilfe gelöst
// Einmal gelöst bleibt gelöst. Hochgeladene Stücke merkt es sich nicht. Ist der Speicher des Browsers gesperrt, geht nur das Merken nicht.
(function () {
  // Zählt nicht zur Aufgabe. Was hier fehlt, lässt sie nach einer Änderung höchstens unnötig neu beginnen.
  // src fehlt mit Absicht im Hash, denn die Noten selbst zählen
  var EGAL =
    /^(id|class|style|slot|hidden|lang|dir|role|tabindex|(data|aria)-.*|merken|src|abspielen|tempo|zoom|info|title|composer|klaviatur|tonvorrat|tonnamen|notenfarben|hochladen|loesung|fehler-markieren)$/;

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

  QLEF.Merken = class {
    constructor(element) {
      this.element = element;
      this.leere();
    }
    leere() {
      this.name = ''; // leer: nichts speichern
      this.eingabe = null;
      this.geloescht = false; // es stand schon einmal etwas da, jetzt nicht mehr
      this.hilfe = false; // Hilfestellung oder Lösung war schon einmal offen
      this.geloest = false;
      this.allein = false; // ohne Hilfestellung gelöst, das goldene Siegel
      this.richtig = false; // auch die Eingabe, die gerade dasteht, ist fertig und richtig
      this.gemeldet = '';
    }
    // Nur Aufgaben mit Eingabe haben einen Fortschritt
    get aktiv() {
      return 'sicherung' in this.element && !this.element.hochgeladen;
    }
    get schluessel() {
      var e = this.element,
        teile = e
          .getAttributeNames()
          .filter(n => !EGAL.test(n))
          .sort()
          .map(n => [n, glatt(e.getAttribute(n))]);
      return e.localName + ':' + hash(JSON.stringify([teile, glatt(e.quelltext)]));
    }
    beginne() {
      this.leere();
      if (!this.aktiv) return;
      if (this.element.hasAttribute('merken')) this.name = this.schluessel;
      var g = this.lies();
      if (g) {
        this.eingabe = g.eingabe === undefined ? null : g.eingabe;
        ['geloescht', 'hilfe', 'geloest', 'allein', 'richtig'].forEach(k => (this[k] = !!g[k]));
      }
      this.melde();
    }
    stelleHer() {
      if (this.eingabe === null) return;
      this.holt = true;
      try {
        this.element.stelleHer(this.eingabe);
        if (this.richtig && this.element.pruefung) this.element.pruefung.checke();
      } catch (e) {
        console.warn(this.element.localName + ': Das Gemerkte ließ sich nicht wiederherstellen', e);
      }
      this.holt = false;
    }

    // ---------- Was die Aufgabe meldet ----------
    mitHilfe() {
      this.hilfe = true;
      this.halteFest();
    }
    // Das goldene Siegel setzt voraus, dass es überhaupt eine Hilfestellung zum Auslassen gab
    schaffe(gibtHilfe) {
      this.geloest = true;
      if (gibtHilfe && !this.hilfe) this.allein = true;
    }
    halteFest() {
      if (!this.aktiv || this.holt) return;
      var vorher = this.eingabe;
      this.eingabe = this.element.sicherung;
      this.geloescht = this.eingabe === null && (vorher !== null || this.geloescht);
      this.richtig = this.element.fertigGeloest;
      // Dieselbe Aufgabe kann noch einmal offen sein. Was dort schon gelöst ist, geht hier nicht verloren
      var g = this.lies() || {};
      ['hilfe', 'geloest', 'allein'].forEach(k => (this[k] = this[k] || !!g[k]));
      this.schreib();
      this.melde();
    }
    get fortschritt() {
      return {
        reset: this.geloescht,
        started: this.eingabe !== null,
        helped: this.hilfe && !this.allein, // wer zuerst ohne Hilfe gelöst hat, darf danach nachsehen
        solved: this.geloest,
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
      ['eingabe', 'geloescht', 'hilfe', 'geloest', 'allein', 'richtig'].forEach(k => {
        if (this[k] !== null && this[k] !== false) g[k] = this[k];
      });
      try {
        if (Object.keys(g).length) localStorage.setItem(this.name, JSON.stringify(g));
        else localStorage.removeItem(this.name);
      } catch (e) {}
    }
  };
})();
