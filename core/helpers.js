// Kleine Helfer, die mehrere Bausteine brauchen: Elemente anlegen, MusicXML lesen und schreiben, Ereignisse melden, Schrittzeichen.
// Nur was mindestens zwei Dateien gleich benutzen, gehört hierher.
(function () {
  var NS = 'http://www.w3.org/2000/svg';

  // HTML-Element mit Eigenschaften (className, textContent, …), auf Wunsch gleich an wo angehängt
  QLEF.neu = function (tag, eigenschaften, wo) {
    var n = document.createElement(tag);
    for (var k in eigenschaften) n[k] = eigenschaften[k];
    return wo ? wo.appendChild(n) : n;
  };
  // Dasselbe für SVG, hier mit Attributen. wo und text dürfen fehlen
  QLEF.neuSvg = function (tag, attribute, wo, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attribute) n.setAttribute(k, attribute[k]);
    if (text != null) n.textContent = text;
    return wo ? wo.appendChild(n) : n;
  };

  // Dasselbe für MusicXML: immer angehängt, im Namensraum des Dokuments
  QLEF.neuXml = function (tag, wo, text) {
    var d = wo.ownerDocument,
      n = d.createElementNS(d.documentElement.namespaceURI, tag);
    if (text != null) n.textContent = text;
    return wo.appendChild(n);
  };

  // MusicXML als Dokument, null wenn es sich nicht lesen lässt
  QLEF.liesXml = function (text) {
    var d = new DOMParser().parseFromString(text.trim(), 'application/xml');
    return d.querySelector('parsererror') ? null : d;
  };
  QLEF.schreibXml = function (dokument) {
    return new XMLSerializer().serializeToString(dokument);
  };

  // Ereignis melden, das auch außerhalb des Shadow DOM ankommt
  QLEF.sende = function (element, name, detail) {
    element.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: detail }));
  };

  // Farbreihe für einzelne Töne: von Violett bis Pink, dann gleich weiter von Gelb bis Grün. Rot sähe wie ein Fehler aus, Orange wie das Abspielen.
  // weg = Schritt auf der Reihe in Grad, 0 ist der erste Ton, 100 der letzte von bis zu sieben Tönen. Bei mehr Tönen geht es weiter (165)
  QLEF.farbton = function (weg) {
    return Math.round(weg <= 55 ? 280 + weg : weg - 5);
  };

  // Legende unter einer Aufgabe: je Farbe ein Feld, daneben, was sie bedeutet.
  // zeige(p, [{text, klasse}]) nimmt die Farben einer CSS-Klasse, {text, farbe} eine einzelne Farbe. p braucht className „legende“
  QLEF.legende = {
    stil:
      '.legende{display:flex;flex-wrap:wrap;gap:4px 18px;margin:10px 0 0;font-size:16px}.legende span{display:flex;align-items:center;gap:7px}' +
      '.legende i{box-sizing:border-box;min-width:0;width:26px;height:20px;padding:0;border:2px solid var(--farbe,currentColor);border-radius:4px;background:color-mix(in srgb,var(--farbe,var(--papier)) 30%,var(--papier))}',
    zeige: function (p, zeilen) {
      p.textContent = '';
      zeilen.forEach(z => {
        var s = QLEF.neu('span', {}, p),
          feld = QLEF.neu('i', { className: z.klasse || '' }, s);
        if (z.farbe) feld.style.setProperty('--farbe', z.farbe);
        s.append(z.text);
      });
    },
  };

  // „Eine Stufe fehlt“, „3 Stufen fehlen“
  QLEF.menge = function (n, einer, viele) {
    return n === 1 ? einer : n + ' ' + viele;
  };

  // Tonschritte nach Zahl der Halbtöne: CSS-Klasse und Kürzel. Die Form zeichnet jeder Baustein in seiner Größe
  QLEF.SCHRITTE = {
    1: { klasse: 'ht', kurz: 'HT' },
    2: { klasse: 'gt', kurz: 'GT' },
    3: { klasse: 'ues', kurz: 'ÜS' },
  };
})();
