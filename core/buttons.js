// Knöpfe mit Symbol, für alle Components. Jede Funktion gibt den Knopf zurück, wohin er kommt, entscheidet der Aufruf.
//   QLEF.knoepfe.play('Abspielen',tu)         knopf.zeige(true) macht daraus Stopp
//   QLEF.knoepfe.zurueck('Alles löschen',tu)  ruft tu erst beim zweiten Druck auf und gibt dabei den Knopf mit
//   QLEF.knoepfe.wische(knopf,tu)             ruft tu auf und wischt dabei den alten Stand weg, der unter der Zeile .kopf des Knopfs steht
//   QLEF.knoepfe.symbol('muell','Löschen',tu) Knopf nur mit Zeichen aus component.js, der Name steht im Tooltip und für Screenreader
//   QLEF.knoepfe.letzter('Letzten …',tu)      nimmt nur den letzten Eintrag zurück
//   QLEF.knoepfe.rund('vor','Weiter',tu)      runder Knopf, wenn sich etwas Schritt für Schritt aufbaut. Zeichen: rueck, vor, anfang, hoeren, halt
//                                             knopf.zeige('anfang','Zurück zum Anfang') wechselt Zeichen und Namen
(function () {
  // Zurücksetzen sichtbar machen: Ein Bild des alten Stands liegt kurz über dem neuen und wird vom Knopf aus weggewischt
  function wische(b, tu) {
    var wurzel = b.getRootNode(),
      alt = b.closest('.kopf').nextElementSibling,
      r = alt.getBoundingClientRect(),
      w = document.createElement('div'),
      ruhig = QLEF.ruhig(),
      zeit = { duration: ruhig ? 250 : 650, easing: 'ease-in-out', fill: 'both' };
    wurzel.querySelectorAll('.wisch').forEach(x => x.remove());
    w.className = 'wisch';
    w.setAttribute('aria-hidden', 'true');
    w.inert = true;
    w.append(alt.cloneNode(true), document.createElement('i'));
    tu();
    w.style.cssText = 'left:0;top:0;width:' + r.width + 'px;height:' + r.height + 'px';
    wurzel.append(w);
    var q = w.getBoundingClientRect(),
      n = alt.getBoundingClientRect();
    w.style.left = n.left - q.left + 'px';
    w.style.top = n.top - q.top + 'px';
    if (ruhig) {
      w.lastChild.remove();
      w.animate([{ opacity: 1 }, { opacity: 0 }], zeit).onfinish = () => w.remove();
      return;
    }
    b.querySelector('.kreis').animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], zeit);
    w.lastChild.animate([{ left: '100%' }, { left: '0%' }], zeit);
    w.firstChild.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }], zeit).onfinish = () =>
      w.remove();
  }

  var RUND = {
    rueck: 'M15.5 4.5 8 12l7.5 7.5',
    vor: 'M8.5 4.5 16 12l-7.5 7.5',
    anfang: 'M6 5v14M18 5.5v13L8.5 12z',
    hoeren: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4',
    halt: 'M7.5 7.5h9v9h-9z',
  };

  QLEF.knoepfe = {
    wische: wische,
    // Play-Symbol. knopf.zeige(true) macht daraus Stopp.
    play(name, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="los" d="M7 4.5v15l12.5-7.5z"/><path class="halt" d="M6 6h12v12H6z"/></svg>';
      b.zeige = an => {
        b.className = an ? 'play an' : 'play';
        b.title = an ? 'Stopp' : name;
        b.setAttribute('aria-label', b.title);
      };
      b.zeige(false);
      b.addEventListener('click', tu);
      return b;
    },
    // Refresh-Symbol: Material Icons von Google, Apache 2.0, Pfad vereinfacht, siehe lib/README.md
    // Zurücksetzen mit Refresh-Symbol. Der erste Druck zeigt nur ein rotes Fragezeichen, erst der zweite löscht.
    // Dafür bleiben 2 Sekunden, so lange läuft im Knopf die Uhr leer (Dauer auch im Stil .uhr). Tippen woandershin bricht ab.
    zurueck(name, tu) {
      var b = document.createElement('button'),
        uhr = 0;
      b.type = 'button';
      b.innerHTML =
        '<svg class="uhr" viewBox="-22 -20 44 40" aria-hidden="true"><circle r="16" pathLength="100" transform="rotate(-90)"/></svg><svg class="kreis" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"/></svg><span></span>';
      var scharf = an => {
        clearTimeout(uhr);
        document.removeEventListener('pointerdown', daneben, true);
        b.className = an ? 'zurueck scharf' : 'zurueck';
        b.lastChild.textContent = an ? '?' : '';
        b.title = an ? 'Nochmal drücken: ' + name : name;
        b.setAttribute('aria-label', b.title);
        if (an) {
          uhr = setTimeout(() => scharf(), 2000);
          document.addEventListener('pointerdown', daneben, true);
        }
      };
      var daneben = e => {
        if (e.composedPath().indexOf(b) < 0) scharf();
      };
      scharf();
      b.addEventListener('click', () => {
        if (!b.classList.contains('scharf')) return scharf(true);
        scharf();
        tu(b);
      });
      return b;
    },
    // Nimmt nur den letzten Eintrag zurück
    letzter(name, tu) {
      return this.symbol('letzter', name, tu);
    },
    symbol(zeichen, name, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'symbol ' + zeichen;
      b.innerHTML = QLEF.zeichen(zeichen);
      b.title = name;
      b.setAttribute('aria-label', name);
      b.addEventListener('click', tu);
      return b;
    },
    rund(zeichen, name, tu) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rund';
      b.zeige = (z, n) => {
        if (b.dataset.zeichen !== z)
          b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + RUND[z] + '"/></svg>';
        b.dataset.zeichen = z;
        b.title = n;
        b.setAttribute('aria-label', n);
      };
      b.zeige(zeichen, name);
      b.addEventListener('click', tu);
      return b;
    },
    stil:
      '.play,.zurueck{flex:none;display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;min-width:44px;height:40px;padding:0;border:1px solid color-mix(in srgb,currentColor 35%,transparent)}:is(.play,.zurueck):hover{background:var(--grau-leicht)}:is(.play,.zurueck) svg{width:22px;height:22px;fill:var(--akzent)}' +
      '.zurueck+.play,.regler+.play,.zurueck+.regler{margin-left:-6px}.zurueck{position:relative;overflow:hidden;width:44px}.zurueck>*{position:relative}.zurueck .uhr{display:none}' +
      '.zurueck.scharf{--rot:var(--falsch);gap:1px;border-color:var(--rot);box-shadow:0 0 0 1px var(--rot),0 0 14px 4px color-mix(in srgb,var(--rot) 60%,transparent);background:none;color:var(--falsch);font-size:20px;line-height:1}.zurueck.scharf svg{fill:currentColor}' +
      '.zurueck.scharf .uhr{display:block;position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:color-mix(in srgb,var(--rot) 32%,transparent);stroke-width:32;animation:uhr 2s linear both}@keyframes uhr{from{stroke-dasharray:0 0 100 100}to{stroke-dasharray:0 100 0 100}}' +
      '.wisch{position:absolute;z-index:4;pointer-events:none}.wisch>:first-child{margin:0!important;width:100%;height:100%;overflow:hidden;background:var(--papier)}.wisch>i{position:absolute;top:0;bottom:0;left:100%;width:3px;border-radius:2px;background:#8a8a8a;box-shadow:0 0 14px 4px rgba(138,138,138,.55)}.zurueck span:empty{display:none}' +
      '.play:not(.an) .halt,.play.an .los{display:none}' +
      '.rund{flex:none;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%}.rund svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}' +
      '.rund:hover:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--akzent) 15%,transparent)}.rund:is(:disabled,[aria-disabled=true]){opacity:.3;cursor:default}.rund:is([data-zeichen=anfang],[data-zeichen=halt]) path{fill:currentColor}' +
      '.symbol{flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:44px;height:40px;padding:0;border:1px solid color-mix(in srgb,currentColor 35%,transparent)}:is(.letzter,.sichern)+.zurueck{margin-left:-6px}.symbol:hover:not(:disabled){background:var(--grau-leicht)}.symbol svg{width:22px;height:22px;fill:var(--akzent)}' +
      '.symbol:is([aria-pressed=true],.regler[aria-expanded=true]),.symbol[aria-pressed=true]:hover:not(:disabled){color:inherit;background:color-mix(in srgb,var(--akzent) 24%,var(--papier));border-color:var(--akzent);box-shadow:inset 0 0 0 1px var(--akzent)}' +
      '.symbol.ohr svg{fill:none;stroke:var(--akzent);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  };
})();
