// Bauteil Unteraufgaben: die Zeile „✓ Alle Tonhöhen  2. Reduzieren …“ über einer Aufgabe, die mehrere Schritte nacheinander stellt.
//   this.teile = new QLEF.Unteraufgaben(this, ['Alle Tonhöhen', 'Reduzieren'])   einmal in aufbau()
//   this.teile.zeige(1)          der zweite Schritt ist dran, der erste hat einen Haken
//   this.teile.zeige(1, true)    alles geschafft
// Welcher Schritt dran ist, weiß nur die Aufgabe. Ihre Regel gibt weiter:true zurück, solange noch einer kommt (check.js).
(function () {
  QLEF.Unteraufgaben = class {
    constructor(element, worte) {
      this.worte = worte;
      QLEF.neu(
        'style',
        { textContent: STIL + (element.ist('pruefung') ? '' : ':host{margin-top:60px}') },
        element.shadowRoot,
      );
      this.liste = QLEF.neu('ol', { className: 'teile' });
      element.kopf.before(this.liste);
      this.zeige(0);
    }
    zeige(schritt, geschafft) {
      this.liste.textContent = '';
      this.worte.forEach((wort, i) => {
        var fertig = i < schritt || geschafft,
          li = QLEF.neu(
            'li',
            { textContent: (fertig ? '✓ ' : i + 1 + '. ') + wort, className: fertig ? 'fertig' : '' },
            this.liste,
          );
        if (i === schritt && !fertig) li.setAttribute('aria-current', 'step');
      });
    }
  };
  // Mit Unteraufgaben ist Checken auch ohne das Attribut da, deshalb immer Platz für das Siegel. Nur bei pruefung gibt es keins
  var STIL =
    '.teile{display:flex;flex-wrap:wrap;gap:4px 20px;margin:0 0 12px;padding:0;list-style:none}.teile li{opacity:.6}.teile [aria-current]{opacity:1;font-weight:700;box-shadow:0 3px var(--akzent)}.teile .fertig{opacity:1}@media print{.teile{display:none}}';
})();
