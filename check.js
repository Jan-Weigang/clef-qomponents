// Bauteil Checken: derselbe Ablauf in jeder Aufgabe, nur die Regel bringt die Aufgabe selbst mit.
//   this.pruefung = new QLEF.Pruefung(this, () => ({ falsch: […], maengel: ['Ein Ton fehlt noch.'] }))
//   this.pruefung.legeKnopf()       Knopf „Checken“ in der Leiste unten
//   this.pruefung.checke()          dasselbe ohne Knopf
//   this.pruefung.falsch            Set mit allem, was gerade rot sein soll. Die Aufgabe fragt es beim Zeichnen ab
//   this.pruefung.sichtbar          zeigt die Aufgabe gerade, was stimmt?
//   this.pruefung.vergiss()         nach jeder Änderung der Eingabe: nichts mehr rot, Rückmeldung leer
// Die Regel liest nur die Eingabe und ändert nichts. Sie gibt zurück, was sie braucht:
//   maengel   Sätze zu allem, was nicht stimmt oder fehlt. Keiner heißt: alles richtig
//   falsch    was rot wird, in der Form, die die Aufgabe selbst kennt (Nummer, Ton …)
//   gut       statt „Alles richtig.“
//   offen     statt „Noch nicht richtig.“
//   zusatz    Satz, der immer dahinter steht
//   hinweis   nur dieser Satz: Die Eingabe lässt sich nicht prüfen
// Ohne Rückgabe passiert nichts.
// Nach dem Prüfen zeichnet element.male() neu, oder statt dessen der dritte Wert: eine Funktion, sie bekommt true bei „alles richtig“.
(function () {
  QLEF.Pruefung = class {
    constructor(element, regel, zeichne) {
      this.element = element;
      this.regel = regel;
      this.zeichne = zeichne || (() => element.male());
      this.falsch = new Set();
      this.sichtbar = false;
    }
    legeKnopf() {
      return this.element.fussknopf('checken', 'Checken', () => this.checke());
    }
    checke() {
      var e = this.regel();
      if (!e) return;
      var maengel = (e.maengel || []).filter(Boolean),
        richtig = !e.hinweis && !maengel.length;
      // Ohne fehler-markieren verrät Checken weder, wo etwas falsch ist, noch wie viel. Das steht nur hier.
      this.sichtbar = richtig || (!e.hinweis && this.element.hasAttribute('fehler-markieren'));
      this.falsch = new Set(this.sichtbar ? e.falsch : []);
      this.zeichne(richtig);
      this.element.melde(
        e.hinweis ||
          [
            richtig ? e.gut || 'Alles richtig.' : this.sichtbar ? maengel.join(' ') : e.offen || 'Noch nicht richtig.',
            e.zusatz,
          ]
            .filter(Boolean)
            .join(' '),
      );
    }
    vergiss() {
      this.falsch.clear();
      this.sichtbar = false;
      this.element.melde('');
    }
  };
})();
