// Grundklasse aller Bausteine: Shadow DOM mit Farben, Leiste unten, Rückmeldung. Dazu die Auswahlbox.
// Von ihr erben qlef-klaviatur, qlef-stufen und QLEF.Aufgabe (score.js). Alles mit Noten erbt von QLEF.Aufgabe.
//   this.legeAn(stil,html)          Shadow DOM mit dem eigenen CSS anlegen oder neu füllen, gibt es zurück
//   this.wennGelesen(tu)            sobald der Browser die Seite und damit den Inhalt des Elements gelesen hat
//   this.legeFuss()                 Leiste unten anlegen, danach gehen:
//   this.fussknopf(art,text,tu)     Knopf darin: art checken (links), hilfe oder loesung (rechts)
//   this.melde(text,richtig)        Rückmeldung in der Leiste, mit richtig erscheint das Siegel am Rand
//   this.eingabe                    was gerade eingetragen ist, für die Ereignisse: Liste, null für einen leeren Platz. Jede Aufgabe mit Eingabe überschreibt es
//   this.meldeEingabe()             nach jeder Änderung durch die Person: Ereignis qlef-change mit detail {answer, task}. Nicht beim Laden von Gemerktem
//   this.fortschritt                {reset, started, helped, solved}, siehe remember.js. undefined bei Bausteinen ohne Eingabe
//   this.unteraufgabe               nur wenn eine Aufgabe mehrere nacheinander stellt: Name der aktuellen
(function () {
  // QLEF.auswahl(p) legt eine Auswahlbox über die ganze Seite, damit kein Rahmen um die Aufgabe sie abschneidet (popover des Browsers).
  // .zeige(feld) öffnet sie unter dem Feld, am Ende der Seite darüber. .weg() schließt, .lege() rückt sie nach. Schließen beim Tippen daneben regelt die Aufgabe
  QLEF.auswahl = function (p) {
    var feld = null,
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
      p.style.left = p.style.top = '0';
      var h = p.offsetHeight,
        oben = f.top + scrollY - h - 6,
        unten = f.bottom + scrollY + 6;
      p.style.top = (unten + h > Math.max(D.scrollHeight, D.clientHeight) && oben >= 0 ? oben : unten) + 'px';
      p.style.left =
        scrollX + Math.max(8, Math.min(W - p.offsetWidth - 8, f.left + f.width / 2 - p.offsetWidth / 2)) + 'px';
    }
    return {
      lege: lege,
      zeige: function (f) {
        if (!feld) {
          p.showPopover();
          document.addEventListener('scroll', lege, true);
          addEventListener('resize', lege);
        }
        feld = f;
        lege();
        p.scrollIntoView({ block: 'nearest' });
      },
      weg: function () {
        if (!feld) return;
        feld = null;
        if (p.matches(':popover-open')) p.hidePopover();
        document.removeEventListener('scroll', lege, true);
        removeEventListener('resize', lege);
      },
    };
  };
  QLEF.auswahl.stil =
    '.auswahl{position:absolute;inset:auto;margin:0;overflow:visible;color:var(--tinte);box-sizing:border-box;width:max-content;padding:12px 14px 14px;background:var(--papier);border:2px solid var(--akzent);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}@media print{.auswahl{display:none!important}}';

  // ---------- Leiste unten in jeder Aufgabe ----------
  // Links Checken, direkt daneben die Rückmeldung, rechts Hilfestellung und Lösung. Ist die Leiste zu schmal, steht die Rückmeldung darunter. Die aufgeklappte Lösung steht immer darunter.
  // Die Knöpfe bleiben dabei, wo sie sind. Ohne Checken stehen die anderen Knöpfe links. Ohne Knöpfe bleibt nur die Rückmeldung, ohne Leiste.
  // QLEF.fussleiste() gibt das Element zurück: .meldung ist die Zeile, .knopf(art,text,tu) legt einen Knopf an. art: hilfe, loesung oder checken
  var ZEICHEN = {
    hilfe:
      'M9 21h6v-1.6H9zM12 2.5a7 7 0 0 0-4 12.7v2.4h8v-2.4a7 7 0 0 0-4-12.7zm2.2 11.4-.2.2v1.6h-4v-1.6l-.2-.2a5 5 0 1 1 4.4 0z',
    loesung:
      'M12 5C6.800 5 3 9.300 1.800 12 3 14.700 6.800 19 12 19s9-4.300 10.200-7C21 9.300 17.200 5 12 5zm0 12c-3.900 0-6.800-2.900-8-5 1.200-2.100 4.100-5 8-5s6.800 2.900 8 5c-1.200 2.100-4.100 5-8 5zm0-8.200a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400z',
    checken: 'M9.300 18.600 3 12.300l1.900-1.900 4.400 4.400L19.100 5 21 6.900z',
    letzter: 'M9 4 3.500 9.500 9 15v-3.800h5a3.400 3.400 0 0 1 0 6.800H8v2h6a5.400 5.400 0 0 0 0-10.800H9z',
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
      b.className = 'fk ' + art;
      b.innerHTML = zeichen(art) + '<span></span>';
      b.lastChild.textContent = text;
      b.addEventListener('click', tu);
      if (art === 'checken') f.prepend(b);
      else hilfen.appendChild(b);
      return b;
    };
    return f;
  };
  // Reicht bis an den Rand der Aufgabe, deshalb die 12px aus :host
  function neben(f) {
    return (
      f +
      ' .checken{order:-2}' +
      f +
      ' .meldung{order:-1;flex:1 1 0;min-width:0;min-height:44px;display:flex;align-items:center;padding-left:6px}' +
      f +
      ' .meldung:empty{display:none}'
    );
  }
  QLEF.fussleiste.stil =
    '.fuss{container-type:inline-size;display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px;margin:14px -12px -12px;padding:9px 12px;background:color-mix(in srgb,var(--akzent) 15%,var(--papier));border-radius:0 0 var(--qlef-ecken,8px) var(--qlef-ecken,8px)}' +
    '.fuss.richtig .meldung{font-weight:700}' +
    // Siegel „alles richtig“ aus seal.js: ragt oben rechts über den Rand und reicht nur in den Innenabstand, verdeckt also keine Knöpfe. Den Platz darüber hält der Außenabstand frei
    ':host{position:relative}:host([checken]),:host(qlef-bestimmen){margin-top:60px}' +
    '.siegel{position:absolute;z-index:3;top:-48px;right:10px;width:60px;height:60px}.siegel svg{display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}' +
    '.fuss:not(:has(.fk:not([hidden]))){margin:0;padding:0;background:none}.fuss .meldung{flex:1 0 100%;margin:0}.fuss:not(:has(.fk:not([hidden]))) .meldung{margin-top:8px}.fuss .meldung:empty{display:none}.hilfen{display:flex;gap:6px}.fuss:has(.checken) .hilfen{margin-left:auto}' +
    '.fuss .fk{display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;min-height:44px;margin:0;padding:6px 14px 6px 10px;font:inherit;color:inherit;cursor:pointer;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:var(--qlef-knopf-ecken,8px);background:var(--papier)}' +
    '.fuss svg{flex:none;width:22px;height:22px;fill:var(--akzent)}.fuss .fk:hover{background:color-mix(in srgb,var(--akzent) 12%,var(--papier))}' +
    '.fuss .fk:is([aria-pressed=true],[aria-expanded=true]){color:inherit;background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent);box-shadow:inset 0 0 0 1px var(--akzent)}' +
    '.fuss .checken{padding-right:18px;font-weight:700;color:var(--papier);background:var(--akzent);border-color:var(--akzent)}.fuss .checken svg{fill:currentColor}.fuss .checken:hover{background:var(--akzent);filter:brightness(1.12)}' +
    '.fuss .fk:focus-visible{outline:3px solid var(--akzent);outline-offset:2px}' +
    // Rückmeldung neben Checken, sobald genug Platz ist. Mit Hilfestellung stehen drei Knöpfe da, dann braucht es mehr
    '@container(min-width:560px){' +
    neben('.fuss:has(.checken:not([hidden])):not(:has(.hilfe))') +
    '}@container(min-width:720px){' +
    neben('.fuss:has(.checken:not([hidden])):has(.hilfe)') +
    '}' +
    '@media(max-width:430px){.fuss{gap:6px}.hilfen{gap:5px}.fuss .fk,.fuss .checken{padding:6px 7px 6px 5px;gap:3px;font-size:16px}.fuss svg{width:18px;height:18px}}' +
    '@media print{.fuss{margin:0;padding:0;background:none}.fuss .fk{display:none}}';

  QLEF.Baustein = class extends HTMLElement {
    legeAn(stil, html) {
      var w = this.shadowRoot || this.attachShadow({ mode: 'open' });
      w.innerHTML = '<style>' + GRUNDSTIL + stil + '</style>' + html;
      return w;
    }
    wennGelesen(tu) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tu, { once: true });
      else tu();
    }
    legeFuss() {
      this.merken = new QLEF.Merken(this);
      this.siegel = QLEF.neu('span', { className: 'siegel', hidden: true, role: 'img' }, this.shadowRoot);
      return (this.fuss = this.shadowRoot.appendChild(QLEF.fussleiste()));
    }
    fussknopf(art, text, tu) {
      return this.fuss.knopf(art, text, () => {
        if (art !== 'checken') this.merken.mitHilfe(); // auch wer die Lösung ansieht, hatte Hilfe
        tu();
      });
    }
    melde(text, richtig) {
      this.fuss.meldung.textContent = text;
      this.fuss.classList.toggle('richtig', !!richtig);
      this.siegel.hidden = !richtig;
      if (!richtig) return;
      this.merken.schaffe(!!this.fuss.querySelector('.hilfe'));
      var allein = this.merken.allein;
      this.siegel.innerHTML = QLEF.siegel(allein);
      this.siegel.title = allein ? 'Ohne Hilfestellung gelöst' : 'Gelöst';
    }
    // Steht gerade eine fertige, richtig gecheckte Eingabe da?
    get fertigGeloest() {
      return !this.siegel.hidden;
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
    meldeEingabe() {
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
