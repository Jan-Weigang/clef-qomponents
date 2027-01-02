// Bauteil Checken: derselbe Ablauf in jeder Aufgabe, nur die Regel bringt die Aufgabe selbst mit.
//   this.pruefung = new QLEF.Pruefung(this, () => ({ falsch: […], maengel: ['Ein Ton fehlt noch.'] }))
//   this.pruefung.legeKnopf()       Knopf „Checken“ in der Leiste unten
//   this.pruefung.checke()          dasselbe ohne Knopf
//   this.pruefung.falsch            Set mit allem, was gerade rot sein soll. Die Aufgabe fragt es beim Zeichnen ab
//   this.pruefung.sichtbar          zeigt die Aufgabe gerade, was stimmt?
//   this.pruefung.geloest           steht gerade eine fertige, richtig gecheckte Eingabe da? Dann sitzt das Siegel aus seal.js am Rand
//   this.pruefung.vergiss()         nach jeder Änderung der Eingabe: nichts mehr rot, Rückmeldung leer, Siegel weg
//   this.pruefung.oeffne()          nur Rückmeldung und Siegel weg, was rot ist, bleibt rot
// Die Regel liest nur die Eingabe und ändert nichts. Sie gibt zurück, was sie braucht:
//   maengel   Sätze zu allem, was nicht stimmt oder fehlt. Keiner heißt: alles richtig
//   falsch    was rot wird, in der Form, die die Aufgabe selbst kennt (Nummer, Ton …)
//   gut       statt „Alles richtig.“
//   offen     statt „Noch nicht richtig.“
//   zusatz    Satz, der immer dahinter steht
//   hinweis   nur dieser Satz: Die Eingabe lässt sich nicht prüfen
//   leer      true neben hinweis: Es fehlt nur noch Eingabe. Zählt bei pruefung als falsch
//   weiter    true, wenn nach „alles richtig“ noch eine Unteraufgabe kommt
// Ohne Rückgabe passiert nichts.
// Mit dem Attribut pruefung heißt der Knopf „Absenden“. Er fragt dieselbe Regel, zeigt aber nichts davon und meldet qlef-submit mit detail {correct, done, answer, task}.
// correct ist dort null, wenn sich die Eingabe nicht prüfen lässt.
// Nach dem Prüfen zeichnet element.male() neu, oder statt dessen der dritte Wert: eine Funktion, sie bekommt true bei „alles richtig“.
// Zum Schluss meldet die Aufgabe qlef-check mit detail {correct, done, answer, task}. Wo der Fehler sitzt, steht dort absichtlich nicht.
// done: auch keine Unteraufgabe mehr offen. answer und task wie in component.js. Bei hinweis gibt es kein Ereignis, beim Wiederherstellen von Gemerktem auch nicht.
(function () {
  // Das Siegel ragt oben rechts über den Rand und reicht nur in den Innenabstand, verdeckt also keine Knöpfe. Den Platz darüber hält der Außenabstand frei.
  var STIL =
    ':host{position:relative}.fuss.richtig .meldung{font-weight:700}' +
    '.siegel{position:absolute;z-index:3;top:-48px;right:10px;width:60px;height:60px}.siegel svg{display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}';

  QLEF.Pruefung = class {
    constructor(element, regel, zeichne) {
      this.element = element;
      this.regel = regel;
      this.zeichne = zeichne || (() => element.male());
      this.falsch = new Set();
      this.sichtbar = false;
      this.geloest = false;
      QLEF.neu(
        'style',
        { textContent: STIL + (element.ist('checken') ? ':host{margin-top:60px}' : '') },
        element.shadowRoot,
      );
      this.siegel = QLEF.neu('span', { className: 'siegel', hidden: true, role: 'img' }, element.shadowRoot);
    }
    // Gibt es unten links einen Knopf? Bei pruefung heißt er „Absenden“
    get gewollt() {
      return this.element.ist('checken') || this.element.ist('pruefung');
    }
    legeKnopf() {
      if (this.element.ist('pruefung')) return this.element.absendeknopf(() => this.sende());
      return this.element.fussknopf('checken', 'Checken', () => this.checke());
    }
    checke() {
      var e = this.regel();
      if (!e) return;
      var maengel = (e.maengel || []).filter(Boolean),
        richtig = !e.hinweis && !maengel.length,
        stand = this.element.ereignisdaten; // vor dem Zeichnen, danach ist vielleicht schon die nächste Unteraufgabe dran
      // Ohne fehler-markieren verrät Checken weder, wo etwas falsch ist, noch wie viel. Das steht nur hier.
      this.sichtbar = richtig || (!e.hinweis && this.element.ist('fehler-markieren'));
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
      this.setze(richtig && !e.weiter); // gelöst erst, wenn auch keine Unteraufgabe mehr offen ist
      if (e.hinweis || this.element.merken.holt) return;
      if (!richtig) this.element.merken.verfehle();
      QLEF.sende(this.element, 'qlef-check', Object.assign({ correct: richtig, done: this.geloest }, stand));
      this.element.merken.halteFest();
    }
    // Die Seite erfährt, ob es stimmt, auf dem Bildschirm steht es nicht. Die nächste Unteraufgabe kommt auch nach einer falschen Antwort
    sende() {
      var e = this.regel();
      if (!e) return null;
      if (e.weiter) this.zeichne(true);
      return {
        correct: e.hinweis && !e.leer ? null : !e.hinweis && !(e.maengel || []).filter(Boolean).length,
        done: !e.weiter,
      };
    }
    vergiss() {
      this.falsch.clear();
      this.sichtbar = false;
      this.oeffne();
    }
    oeffne() {
      this.element.melde('');
      this.setze(false);
    }
    setze(geloest) {
      this.geloest = geloest;
      this.element.fuss.classList.toggle('richtig', geloest);
      this.siegel.hidden = !geloest;
      if (!geloest) return;
      this.element.merken.schaffe();
      var stufe = this.element.merken.stufe;
      this.siegel.innerHTML = QLEF.siegel(stufe);
      this.siegel.title = {
        meister: 'Auf Anhieb gelöst',
        gold: 'Ohne Hilfe gelöst',
        silber: 'Mit Hilfestellung oder nach mehreren Versuchen gelöst',
        holz: 'Mit Lösung gelöst',
      }[stufe];
    }
  };
})();
