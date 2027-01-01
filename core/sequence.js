// Bauteil Ablauf: Schritte mit Text, Zurück und Weiter. Von Noten weiß es nichts, das Zeichnen übernimmt das Element.
//   this.ablauf = new QLEF.Ablauf(this, (k, richtung) => …)   die Funktion zeigt Schritt k (ab 0). richtung: 1 weiter, -1 zurück, 0 direkt dorthin
//   this.ablauf.leiste, this.ablauf.texte                     die Elemente dazu, das Element hängt sie selbst ein
//   this.ablauf.knopf(text, tu)                               weiterer Knopf neben Zurück und Weiter
//   this.ablauf.fuelle(['Text als HTML', …])                  neue Schritte, es geht wieder beim ersten los
//   this.ablauf.gehe(k, richtung)
//   this.ablauf.stand                                         aktueller Schritt ab 0
// Bei jedem Schritt meldet das Element qlef-step mit detail {step, total}, gezählt ab 1.
(function () {
  QLEF.Ablauf = class {
    constructor(element, zeige) {
      this.element = element;
      this.zeige = zeige;
      this.stand = 0;
      this.leiste = QLEF.neu('div', { className: 'leiste gang', hidden: true });
      this.texte = QLEF.neu('ol', { className: 'schritte' });
      this.texte.setAttribute('aria-live', 'polite');
      this.zaehler = QLEF.neu('span', {}, this.leiste);
      this.zurueck = this.knopf('Zurück', () => this.gehe(this.stand - 1, -1));
      this.weiter = this.knopf('Weiter', () =>
        this.stand === this.anzahl - 1 ? this.gehe(0, 0) : this.gehe(this.stand + 1, 1),
      );
    }
    get anzahl() {
      return this.texte.children.length;
    }
    knopf(text, tu) {
      var b = QLEF.neu('button', { type: 'button', textContent: text });
      b.addEventListener('click', tu);
      this.zaehler.before(b);
      return b;
    }
    fuelle(texte) {
      this.texte.replaceChildren(...texte.map(t => QLEF.neu('li', { innerHTML: t })));
      this.leiste.hidden = !texte.length;
      this.stand = 0;
    }
    gehe(k, richtung) {
      var n = this.anzahl;
      this.stand = k;
      [].forEach.call(this.texte.children, (l, i) => l.classList.toggle('jetzt', i === k));
      this.zurueck.disabled = !k;
      this.weiter.textContent = k && k === n - 1 ? 'Von vorn' : 'Weiter';
      this.weiter.disabled = n < 2;
      this.zaehler.textContent = 'Schritt ' + (k + 1) + ' von ' + n;
      this.zeige(k, richtung || 0);
      QLEF.sende(this.element, 'qlef-step', { step: k + 1, total: n });
    }
  };
  // Alle Texte liegen übereinander, damit sich die Höhe beim Blättern nicht ändert. Auf Papier stehen sie untereinander
  QLEF.Ablauf.stil =
    '.schritte{display:grid;list-style:none;margin:10px 0 0;padding:0;font-size:1.12em}.schritte li{grid-area:1/1;max-width:62ch;visibility:hidden}.schritte li.jetzt{visibility:visible}' +
    '.gang{align-items:center}.gang button{min-height:44px;min-width:6.2em}.gang button:disabled{opacity:.4;cursor:default}' +
    '@media print{.schritte{display:block;list-style:decimal;padding-left:28px}.schritte li{visibility:visible}.gang{display:none}}';
})();
