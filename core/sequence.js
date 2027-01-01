// Bauteil Ablauf: Schritte mit Text, darunter eine Navigation wie bei Folien. Von Noten weiß es nichts, das Zeichnen übernimmt das Element.
//   this.ablauf = new QLEF.Ablauf(this, (k, richtung) => …)   die Funktion zeigt Schritt k (ab 0). richtung: 1 vorwärts (auch über mehrere Schritte), -1 einen zurück, 0 direkt dorthin
//   this.ablauf.texte, this.ablauf.leiste                     die Elemente dazu, das Element hängt sie selbst ein, den Text über der Leiste
//   this.ablauf.hoerknopf(name, tu)                           Lautsprecher links in der Leiste
//   this.ablauf.fuelle(['Text als HTML', …])                  neue Schritte, es geht wieder beim ersten los
//   this.ablauf.gehe(k, richtung)
//   this.ablauf.beginne(k), this.ablauf.beende(k)             Schritt k läuft ab oder ist fertig. Beim ersten Mal wartet der rechte Pfeil so lange, die Punkte nicht
//   this.ablauf.stand                                         aktueller Schritt ab 0
// Die Leiste: in der Mitte Pfeile und dazwischen ein Punkt pro Schritt, rechts „2 / 5“. Jeder Punkt springt zu seinem Schritt, am Ende führt der rechte Pfeil zurück zum Anfang.
// Bei jedem Schritt meldet das Element qlef-step mit detail {step, total}, gezählt ab 1.
(function () {
  var ZEICHEN = {
    rueck: 'M15.5 4.5 8 12l7.5 7.5',
    vor: 'M8.5 4.5 16 12l-7.5 7.5',
    anfang: 'M6 5v14M18 5.5v13L8.5 12z',
    hoeren: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4',
  };
  QLEF.Ablauf = class {
    constructor(element, zeige) {
      this.element = element;
      this.zeige = zeige;
      this.stand = 0;
      this.gesehen = new Set();
      this.texte = QLEF.neu('ol', { className: 'schritte' });
      this.texte.setAttribute('aria-live', 'polite');
      this.leiste = QLEF.neu('div', { className: 'gang', hidden: true });
      this.leiste.setAttribute('role', 'group');
      this.leiste.setAttribute('aria-label', 'Schritte');
      this.links = QLEF.neu('div', {}, this.leiste);
      this.mitte = QLEF.neu('div', { className: 'mitte' }, this.leiste);
      this.zaehler = QLEF.neu('div', { className: 'zaehler' }, this.leiste);
      this.zurueck = this.knopf('rueck', 'Zurück', () => this.springe(this.stand - 1), this.mitte);
      this.punkte = QLEF.neu('div', { className: 'punkte' }, this.mitte);
      this.weiter = this.knopf('vor', 'Weiter', () => this.geheVor(), this.mitte);
    }
    get anzahl() {
      return this.texte.children.length;
    }
    get amEnde() {
      return this.stand === this.anzahl - 1;
    }
    knopf(art, name, tu, wohin) {
      var b = QLEF.neu('button', { type: 'button', className: 'rund ' + art }, wohin);
      this.benenne(b, art, name);
      b.addEventListener('click', tu);
      return b;
    }
    benenne(b, zeichen, name) {
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ZEICHEN[zeichen] + '"/></svg>';
      b.title = name;
      b.setAttribute('aria-label', name);
    }
    hoerknopf(name, tu) {
      return this.knopf('hoeren', name, tu, this.links);
    }
    fuelle(texte) {
      this.texte.replaceChildren(...texte.map(t => QLEF.neu('li', { innerHTML: t })));
      this.punkte.replaceChildren(
        ...texte.map((t, i) => {
          var b = QLEF.neu('button', { type: 'button', title: 'Schritt ' + (i + 1) });
          b.setAttribute('aria-label', b.title);
          b.addEventListener('click', () => this.springe(i));
          return b;
        }),
      );
      this.gesehen.clear();
      this.leiste.hidden = !texte.length;
      // Bei einem einzigen Schritt bleibt nur der Lautsprecher
      this.mitte.hidden = this.zaehler.hidden = texte.length < 2;
      this.stand = 0;
    }
    geheVor() {
      if (this.wartet) return;
      if (this.amEnde) this.gehe(0, 0);
      else this.springe(this.stand + 1);
    }
    // aria-disabled statt disabled, sonst verlöre der Pfeil bei jedem Schritt den Fokus der Tastatur
    get wartet() {
      return this.weiter.getAttribute('aria-disabled') === 'true';
    }
    beginne(k) {
      this.weiter.setAttribute('aria-disabled', !this.gesehen.has(k));
    }
    // Wer über einen Punkt weggeht, hat den Schritt noch nicht gesehen
    beende(k) {
      if (k !== this.stand) return;
      this.gesehen.add(k);
      this.weiter.setAttribute('aria-disabled', false);
    }
    springe(k) {
      var weg = k - this.stand;
      if (weg) this.gehe(k, weg > 0 ? 1 : weg === -1 ? -1 : 0);
    }
    gehe(k, richtung) {
      var n = this.anzahl;
      this.stand = k;
      [].forEach.call(this.texte.children, (l, i) => l.classList.toggle('jetzt', i === k));
      [].forEach.call(this.punkte.children, (b, i) => {
        b.classList.toggle('war', i < k);
        if (i === k) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      this.zurueck.disabled = !k;
      // Am Ende führt der rechte Pfeil zurück zum Anfang. Kein Kreispfeil, der steht über den Noten für Löschen
      this.weiter.classList.toggle('ende', this.amEnde);
      if (this.amEnde) this.benenne(this.weiter, 'anfang', 'Zurück zum Anfang');
      else this.benenne(this.weiter, 'vor', 'Weiter');
      this.weiter.setAttribute('aria-disabled', false);
      this.zaehler.textContent = k + 1 + ' / ' + n;
      this.zeige(k, richtung || 0);
      QLEF.sende(this.element, 'qlef-step', { step: k + 1, total: n });
    }
  };
  // Alle Texte liegen übereinander, damit sich die Höhe beim Blättern nicht ändert und die Leiste stehen bleibt. Auf Papier stehen sie untereinander
  QLEF.Ablauf.stil =
    '.schritte{display:grid;list-style:none;margin:10px 0 0;padding:0;font-size:1.12em}.schritte li{grid-area:1/1;max-width:62ch;visibility:hidden}.schritte li.jetzt{visibility:visible}' +
    '.gang{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:12px}.gang .mitte{display:flex;align-items:center;gap:6px;min-width:0}.zaehler{text-align:right;white-space:nowrap;font-size:.9em;font-variant-numeric:tabular-nums}' +
    '.gang .rund{flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%}.rund svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}' +
    '.gang .rund:hover:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--akzent) 15%,transparent)}.gang .rund:is(:disabled,[aria-disabled=true]){opacity:.3;cursor:default}' +
    '.gang .ende path{fill:currentColor}.gang .hoeren{border-color:transparent;margin-left:-10px}' +
    // Der Knopf um jeden Punkt ist größer als der Punkt und immer gleich breit, damit beim Blättern nichts verrutscht
    '.punkte{display:flex;flex-wrap:wrap;justify-content:center}.punkte button{display:grid;place-items:center;width:26px;height:44px;padding:0;border:0}' +
    '.punkte button::before{content:"";box-sizing:border-box;width:11px;height:11px;border:2px solid var(--akzent);border-radius:6px}.punkte .war::before{background:color-mix(in srgb,var(--akzent) 45%,transparent)}' +
    '.punkte button:hover::before{background:var(--akzent)}.punkte [aria-current]::before{width:22px;background:var(--akzent)}' +
    '@media(max-width:480px){.punkte button{width:24px;height:30px}}' +
    '@media(prefers-reduced-motion:no-preference){.punkte button::before{transition:width .2s,background .2s}}' +
    '@media print{.schritte{display:block;list-style:decimal;padding-left:28px}.schritte li{visibility:visible}.gang{display:none}}';
})();
