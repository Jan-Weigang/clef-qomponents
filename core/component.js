// Grundklasse aller Bausteine: Shadow DOM mit Farben, Leiste unten, Rückmeldung. Dazu die Auswahlbox.
// Von ihr erben qlef-klaviatur, qlef-stufen und QLEF.Aufgabe (score.js). Alles mit Noten erbt von QLEF.Aufgabe.
//   this.legeAn(stil,html)          Shadow DOM mit dem eigenen CSS anlegen oder neu füllen, gibt es zurück
//   this.wennGelesen(tu)            sobald der Browser die Seite und damit den Inhalt des Elements gelesen hat
//   this.legeFuss()                 Leiste unten anlegen, danach gehen:
//   this.fussknopf(art,text,tu)     Knopf darin: art checken, absenden oder naechster (links), hilfe, loesung oder voriger (rechts)
//   this.legeHilfe(worte,tu)        liest die Wörter aus hilfe: this.hilfe sagt, ob die Hilfe gerade zu sehen ist. Mit „button“ kommt der Knopf, tu() läuft nach jedem Druck
//   this.ist(name)                  Ist ein Schalter an? Er geht ohne Wert, mit "true" und "false". Immer so fragen, nie mit hasAttribute
//   this.wert(name)                 für Attribute, die Schalter und Text zugleich sind: null heißt aus, '' heißt an ohne Text
//   get standard()                  Namen der Schalter, die auch ohne Attribut an sind. Aus gehen sie mit ="false"
//   this.melde(text)                Rückmeldung in der Leiste. Ob etwas richtig ist, weiß nur das Bauteil Checken (check.js)
//   this.eingabe                    was gerade eingetragen ist, für die Ereignisse: Liste, null für einen leeren Platz. Jede Aufgabe mit Eingabe überschreibt es
//   this.meldeEingabe()             nach jeder Änderung durch die Person: Ereignis qlef-change mit detail {answer, task}. Nicht beim Laden von Gemerktem
//   this.fortschritt                {started, helped, solved}, siehe remember.js. undefined bei Bausteinen ohne Eingabe
//   this.unteraufgabe               nur wenn eine Aufgabe mehrere nacheinander stellt: Name der aktuellen
(function () {
  // Steht eine Auswahlbox am Ende der Seite, macht sie die Seite länger. Ohne sie wäre die Seite wieder kürzer, und der Browser spränge nach oben.
  // Deshalb behält die Seite nach dem Schließen so viel Platz, wie gerade zu sehen ist. Beim Hochscrollen verschwindet er wieder
  function behaltePlatz() {
    document.documentElement.style.minHeight = Math.ceil(scrollY + innerHeight) + 'px';
    addEventListener('scroll', gibPlatzFrei);
  }
  function gibPlatzFrei() {
    var D = document.documentElement,
      platz = Math.min(parseFloat(D.style.minHeight) || 0, Math.ceil(scrollY + innerHeight));
    D.style.minHeight = platz + 'px';
    // Ist die Seite von selbst so lang, braucht es den Platz nicht mehr
    if (D.offsetHeight <= platz + 1) return;
    D.style.minHeight = '';
    removeEventListener('scroll', gibPlatzFrei);
  }

  // QLEF.auswahl(p, o) legt eine Auswahlbox über die ganze Seite, damit kein Rahmen um die Aufgabe sie abschneidet (popover des Browsers).
  // .zeige(feld) öffnet sie unter dem Feld, am Ende der Seite darüber. .lege() rückt sie nach. .weg(zurueck) schließt, mit zurueck springt der Fokus auf das Feld.
  //   nurUnten       bleibt auch am Ende der Seite unter dem Feld, die Seite wird dann länger und behält den Platz nach dem Schließen kurz
  //   zu(zurueck)    Die Box meldet, dass sie schließen soll: bei Escape mit zurueck, beim Tippen daneben ohne. Die Aufgabe räumt auf und ruft .weg(zurueck). Ohne zu regelt sie beides selbst
  //   bleibt(weg)    true für Stellen, die nicht als daneben zählen, etwa das Feld selbst. weg: alles unter dem Finger von innen nach außen (composedPath)
  // Die Noten der Aufgabe und jede Klaviatur zählen nie als daneben, damit man bei offener Auswahl hören und spielen kann.
  // popover="auto" schlösse von selbst, kennt aber keine solchen Ausnahmen
  QLEF.auswahl = function (p, o) {
    o = o || {};
    var feld = null,
      nurUnten = o.nurUnten,
      D = document.documentElement;
    p.popover = 'manual';
    p.classList.add('auswahl');
    function lege() {
      if (!feld || !feld.isConnected) return;
      var f = feld.getBoundingClientRect(),
        W = D.clientWidth,
        b = feld.getRootNode().host.offsetWidth;
      p.classList.toggle('eng', W < 480);
      p.style.maxWidth = Math.min(W - 16, Math.max(b, 460)) + 'px';
      p.style.left = '0';
      // Mit nurUnten kann die Box die Seite verlängern. Rückte sie zum Messen nach oben, spränge die Seite beim Scrollen zurück
      if (!nurUnten) p.style.top = '0';
      var h = p.offsetHeight,
        oben = f.top + scrollY - h - 6,
        unten = f.bottom + scrollY + 6;
      p.style.top =
        (!nurUnten && unten + h > Math.max(D.scrollHeight, D.clientHeight) && oben >= 0 ? oben : unten) + 'px';
      p.style.left =
        scrollX + Math.max(8, Math.min(W - p.offsetWidth - 8, f.left + f.width / 2 - p.offsetWidth / 2)) + 'px';
    }
    function daneben(e) {
      var weg = e.composedPath();
      if (
        weg.indexOf(p) < 0 &&
        weg.indexOf(p.getRootNode().host.feld) < 0 &&
        !weg.some(n => n.localName === 'qlef-klaviatur') &&
        !(o.bleibt && o.bleibt(weg))
      )
        o.zu(false);
    }
    function taste(e) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      o.zu(true);
    }
    return {
      lege: lege,
      zeige: function (f) {
        if (!feld) {
          p.showPopover();
          if (o.zu) {
            document.addEventListener('click', daneben);
            p.getRootNode().addEventListener('keydown', taste);
          }
          document.addEventListener('scroll', lege, true);
          addEventListener('resize', lege);
        }
        feld = f;
        lege();
        p.scrollIntoView({ block: 'nearest' });
      },
      weg: function (zurueck) {
        if (!feld) return;
        var f = feld;
        feld = null;
        if (p.matches(':popover-open')) {
          behaltePlatz();
          p.hidePopover();
          gibPlatzFrei();
        }
        document.removeEventListener('scroll', lege, true);
        removeEventListener('resize', lege);
        document.removeEventListener('click', daneben);
        p.getRootNode().removeEventListener('keydown', taste);
        if (zurueck) f.focus({ preventScroll: true });
      },
    };
  };
  QLEF.auswahl.stil =
    '.auswahl{position:absolute;inset:auto;margin:0;overflow:visible;color:var(--tinte);box-sizing:border-box;width:max-content;padding:12px 14px 14px;background:var(--papier);border:2px solid var(--akzent);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}@media print{.auswahl{display:none!important}}' +
    // Leichter Schimmer unter der Maus, als Bild über der Farbe, damit leitereigen und leiterfremd zu sehen bleiben
    '@media(hover:hover){.auswahl :is(.wahl,.stufen,.leiste) button:hover:not(:disabled,[aria-pressed=true]){--schimmer:color-mix(in srgb,var(--tinte) 9%,transparent);background-image:linear-gradient(var(--schimmer),var(--schimmer))}}';

  // ---------- Leiste unten in jeder Aufgabe ----------
  // Links Checken, direkt daneben die Rückmeldung, rechts Hilfe und Lösung. Ist die Leiste zu schmal, steht die Rückmeldung darunter. Die aufgeklappte Lösung steht immer darunter.
  // Die Knöpfe bleiben dabei, wo sie sind. Das gilt auch ohne Checken. Ohne Knöpfe bleibt nur die Rückmeldung, ohne Leiste.
  // QLEF.fussleiste() gibt das Element zurück: .meldung ist die Zeile, .knopf(art,text,tu) legt einen Knopf an. art: links checken, absenden oder naechster, rechts hilfe, loesung oder voriger
  var ZEICHEN = {
    hilfe:
      'M9 21h6v-1.6H9zM12 2.5a7 7 0 0 0-4 12.7v2.4h8v-2.4a7 7 0 0 0-4-12.7zm2.2 11.4-.2.2v1.6h-4v-1.6l-.2-.2a5 5 0 1 1 4.4 0z',
    loesung:
      'M12 5C6.800 5 3 9.300 1.800 12 3 14.700 6.800 19 12 19s9-4.300 10.200-7C21 9.300 17.200 5 12 5zm0 12c-3.900 0-6.800-2.900-8-5 1.200-2.100 4.100-5 8-5s6.800 2.900 8 5c-1.200 2.100-4.100 5-8 5zm0-8.200a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400z',
    absenden: 'M3 20.5 21.500 12 3 3.500v6.600L15 12 3 13.900z',
    checken: 'M9.300 18.600 3 12.300l1.900-1.900 4.400 4.400L19.100 5 21 6.900z',
    ohr: 'M5 9.5a7 7 0 0 1 14 0c0 4-3 5-4.2 7.4-.9 1.9-1.2 5.1-4.6 5.1a3.6 3.6 0 0 1-3.6-3.6M8.8 10a3.2 3.2 0 0 1 6.4 0c0 2.1-2.6 2.3-2.6 4.6',
    muell: 'M9 2.5h6l1 2h4.5v2h-17v-2H8zM5 8h14l-1 13.5H6zM9 10.5V19h1.8v-8.5zM13.2 10.5V19H15v-8.5z',
    voriger: 'M19 4.5v15L8.5 12zM7.5 4.5H5v15h2.5z',
    naechster: 'M5 4.5v15L15.5 12zM16.5 4.5H19v15h-2.5z',
    zu: 'M6.4 4.9 12 10.5l5.6-5.6 1.5 1.5L13.5 12l5.6 5.6-1.5 1.5L12 13.5l-5.6 5.6-1.5-1.5L10.5 12 4.9 6.4z',
    hoch: 'M12 3.500 4.500 11l1.700 1.700 4.600-4.600V20.500h2.400V8.100l4.600 4.600 1.700-1.700z',
    runter: 'M12 20.500 19.500 13l-1.700-1.700-4.600 4.600V3.500h-2.400v12.400l-4.600-4.600L4.500 13z',
    letzter: 'M9 4 3.500 9.500 9 15v-3.800h5a3.400 3.400 0 0 1 0 6.800H8v2h6a5.400 5.400 0 0 0 0-10.800H9z',
    // Pfeil nach unten in eine offene Kiste
    sichern:
      'M10.800 3h2.400v8.800l3.500-3.500 1.700 1.700L12 16.400 5.600 10l1.700-1.700 3.500 3.500zM3.500 15h2.400v4h12.200v-4h2.400v6.400h-17z',
    // Drei Schieberegler
    regler:
      'M5 3h2v18h-2zM11 3h2v18h-2zM17 3h2v18h-2zM6 12a3 3 0 1 1 0 6 3 3 0 1 1 0-6zM12 5a3 3 0 1 1 0 6 3 3 0 1 1 0-6zM18 10a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
    // Malerpalette mit Daumenloch und drei Farbklecksen
    palette:
      'M12 3C6.500 3 2 7 2 12s4.500 9 10 9c1.500 0 2.400-1 2.400-2.200 0-.6-.2-1.100-.6-1.600-.3-.4-.5-.8-.5-1.200 0-1 .8-1.700 1.800-1.700H17c2.800 0 5-2.100 5-4.800C22 5.600 17.500 3 12 3z' +
      'M6.500 10.200a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 1 1 0-3.200zM9.500 5.900a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 1 1 0-3.200zM15.300 5.700a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 1 1 0-3.200z',
  };
  QLEF.zeichen = zeichen;
  function zeichen(art) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ZEICHEN[art] + '"/></svg>';
  }
  QLEF.fussleiste = function () {
    var f = document.createElement('div');
    f.className = 'fuss';
    f.innerHTML = '<div class="hilfen"></div><p class="meldung" role="status"></p>';
    var hilfen = f.firstChild;
    f.meldung = f.lastChild;
    f.knopf = function (art, text, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      var links = art === 'checken' || art === 'absenden' || art === 'naechster';
      b.className = 'fk ' + art + (links && art !== 'checken' ? ' checken' : '');
      b.innerHTML = zeichen(art) + '<span></span>';
      b.lastChild.textContent = text;
      b.addEventListener('click', tu);
      if (links) f.prepend(b);
      else hilfen.appendChild(b);
      return b;
    };
    return f;
  };
  // Reicht bis an den Rand der Aufgabe, deshalb die 12px aus :host
  QLEF.fussleiste.stil =
    '.fuss{container-type:inline-size;display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px;margin:14px -12px -12px;padding:9px 12px;background:color-mix(in srgb,var(--akzent) 15%,var(--papier));border-radius:0 0 var(--qlef-ecken,8px) var(--qlef-ecken,8px)}' +
    '.fuss:not(:has(.fk:not([hidden]))){margin:0;padding:0;background:none}.fuss .meldung{flex:1 0 100%;margin:0}.fuss:not(:has(.fk:not([hidden]))) .meldung{margin-top:8px}.fuss .meldung:empty{display:none}.hilfen{display:flex;gap:6px;margin-left:auto}' +
    '.fuss .fk{display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;min-height:44px;margin:0;padding:6px 14px 6px 10px;font:inherit;color:inherit;cursor:pointer;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:var(--qlef-knopf-ecken,8px);background:var(--papier)}' +
    '.fuss svg{flex:none;width:22px;height:22px;fill:var(--akzent)}.fuss .fk:hover{background:color-mix(in srgb,var(--akzent) 12%,var(--papier))}' +
    '.fuss .fk:is([aria-pressed=true],[aria-expanded=true]){color:inherit;background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent);box-shadow:inset 0 0 0 1px var(--akzent)}' +
    '.fuss .checken{padding-right:18px;font-weight:700;color:var(--papier);background:var(--akzent);border-color:var(--akzent)}.fuss .checken svg{fill:currentColor}.fuss .checken:hover{background:var(--akzent);filter:brightness(1.12)}' +
    '.fuss .fk:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
    // Reihenfolge Checken, Rückmeldung, Hilfe und Lösung, sobald alles nebeneinander passt. Sonst steht die Rückmeldung darunter
    '@container(min-width:42em){.fuss .checken{order:-2;margin-right:6px}.fuss .meldung{order:-1;flex:1 1 0;min-width:0;align-self:center}}' +
    '@media(max-width:430px){.fuss{gap:6px}.hilfen{gap:5px}.fuss .fk,.fuss .checken{padding:6px 7px 6px 5px;gap:3px;font-size:16px}.fuss svg{width:18px;height:18px}}' +
    '@media print{.fuss{margin:0;padding:0;background:none}.fuss .fk{display:none}}';

  // Diese Schalter gelten nicht, solange kontext="leisten" gilt, auch wenn sie dastehen
  var VERRAT = ['checken', 'fehler-markieren', 'loesung'];

  // kontext="lernen" gilt auch ohne das Attribut. Bei "leisten" gibt es „Absenden“ statt „Checken“
  var leistet = e => (e.wert('kontext') || '').trim().toLowerCase() === 'leisten';

  QLEF.Baustein = class extends HTMLElement {
    legeAn(stil, html) {
      var w = this.shadowRoot || this.attachShadow({ mode: 'open' });
      w.innerHTML = '<style>' + GRUNDSTIL + stil + '</style>' + html;
      return w;
    }
    get standard() {
      return [];
    }
    ist(name) {
      return this.wert(name) !== null && !(VERRAT.indexOf(name) >= 0 && leistet(this));
    }
    wert(name) {
      var w = this.getAttribute(name);
      if (w === null) return this.standard.indexOf(name) >= 0 ? '' : null;
      var wort = w.trim().toLowerCase();
      return wort === 'false' ? null : wort === 'true' ? '' : w;
    }
    get leistet() {
      return leistet(this);
    }
    wennGelesen(tu) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tu, { once: true });
      else tu();
    }
    legeFuss() {
      this.merken = new QLEF.Merken(this);
      return (this.fuss = this.shadowRoot.appendChild(QLEF.fussleiste()));
    }
    fussknopf(art, text, tu) {
      return this.fuss.knopf(art, text, () => {
        if (art === 'hilfe' || art === 'loesung') this.merken.mitHilfe(art);
        tu();
      });
    }
    legeHilfe(worte, tu) {
      var mitKnopf = worte.indexOf('button') >= 0;
      this.hilfe = !!worte.length && !mitKnopf;
      if (!mitKnopf) return null;
      var k = this.fussknopf('hilfe', 'Hilfe', () => {
        this.hilfe = !this.hilfe;
        k.setAttribute('aria-pressed', this.hilfe);
        tu();
        QLEF.sende(this, 'qlef-help', { open: this.hilfe });
      });
      k.setAttribute('aria-pressed', 'false');
      return k;
    }
    // Wörter aus dem Attribut hilfe, kleingeschrieben. Steht es ohne Wert oder mit „true“ da, gilt alles
    get hilfeworte() {
      var h = this.wert('hilfe');
      if (h === null) return [];
      var l = h
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean);
      return l.length ? l : ['alles'];
    }
    melde(text) {
      this.fuss.meldung.textContent = text;
    }
    get fortschritt() {
      return this.merken && this.merken.aktiv ? this.merken.fortschritt : undefined;
    }
    get eingabe() {
      return null;
    }
    get unteraufgabe() {
      return undefined;
    }
    // Knopf „Absenden“ bei kontext="leisten". tu() gibt zurück, was qlef-submit zusätzlich meldet, oder nichts, wenn es nichts abzusenden gibt
    absendeknopf(tu) {
      return this.fussknopf('absenden', 'Absenden', () => {
        var stand = this.ereignisdaten, // vor tu(), danach ist vielleicht schon die nächste Unteraufgabe dran
          e = tu();
        if (!e) return;
        this.melde(e.done ? 'Abgesendet.' : 'Abgesendet. Weiter mit der nächsten Unteraufgabe.');
        QLEF.sende(this, 'qlef-submit', Object.assign(e, stand));
        this.merken.halteFest();
      });
    }
    meldeEingabe() {
      if (this.leistet) this.melde(''); // „Abgesendet.“ gilt nur für die Eingabe von eben
      QLEF.sende(this, 'qlef-change', this.ereignisdaten);
      this.merken.halteFest();
    }
    // Inhalt der Ereignisse. task fehlt, wenn es keine Unteraufgaben gibt
    get ereignisdaten() {
      var t = this.unteraufgabe,
        s = { answer: this.eingabe };
      if (t) s.task = t;
      return s;
    }
  };
  var GRUNDSTIL =
    // Textangaben der Seite gelten hier nicht, damit jede Component überall gleich aussieht
    ':host{display:block;color:var(--tinte);background:var(--papier);text-align:start;text-indent:0;text-transform:none;letter-spacing:normal;word-spacing:normal;white-space:normal}:host([hidden]),[hidden]{display:none!important}';
})();
