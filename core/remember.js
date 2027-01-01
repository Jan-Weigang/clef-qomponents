// Bauteil Merken: Das Gerät merkt sich die Eingabe einer Aufgabe, sobald sie eine id und das Attribut merken hat.
//   this.merken = new QLEF.Merken(this)
//   this.merken.lies()           das Gemerkte oder null
//   this.merken.schreib(wert)    alles, was JSON kann
// Hochgeladene Stücke merkt es sich nicht. Ist der Speicher des Browsers gesperrt, passiert nichts.
(function () {
  QLEF.Merken = class {
    constructor(element) {
      this.element = element;
    }
    // Unter diesem Namen liegt es im localStorage. Ändert er sich, ist alles bisher Gemerkte verloren
    get name() {
      var e = this.element;
      return e.id && e.hasAttribute('merken') && !e.hochgeladen
        ? e.localName + ':' + location.pathname + '#' + e.id
        : '';
    }
    lies() {
      try {
        return (this.name && JSON.parse(localStorage.getItem(this.name))) || null;
      } catch (e) {
        return null;
      }
    }
    schreib(wert) {
      try {
        if (this.name) localStorage.setItem(this.name, JSON.stringify(wert));
      } catch (e) {}
    }
  };
})();
