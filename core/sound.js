// Klang: einzelne Töne und ganze Folgen im Rhythmus, mit Klavier, Flöte oder Rhodes. Es klingt immer nur eine Folge.
//   QLEF.klang.ton(60,ms)                   Taste kurz anschlagen, auch als Liste [60,64,67]. Mit anderem Klang {m:60,klang}
//   QLEF.klang.folge(toene,{zeig,ende,lauf})  toene: {m,t,d,klang} mit Tonhöhe, Einsatz und Dauer in ms, schlag:true = Klopfen
//                                            lauf(ms) kommt vor jedem Bild mit der Zeit seit dem ersten Ton, nach der Uhr des Klangs
//   QLEF.klang.stopp()                      beendet die Folge und alles, was von ton() noch nachklingt
//   QLEF.klang.KLAENGE                      alle Klänge, neue hier eintragen: {klavier:{titel,datei,…}, …}
// klang ist ein Objekt {name:'floete', laut:0.6}, fehlt es, klingt das Klavier. Töne mit demselben Objekt lassen sich gemeinsam verändern, auch während sie klingen:
//   QLEF.klang.pegel(klang)                 nach einer Änderung von laut, 0 ist stumm
//   QLEF.klang.wechsle(klang)               nach einer Änderung von name, gilt ab dem nächsten Ton
// Welcher Ton welchen Klang hat, regelt core/instruments.js.
QLEF.klang = (function () {
  var LAUT = 0.6,
    NACHKLANG = [0.25, 0.35, 0.09],
    KLAENGE = {
      klavier: { titel: 'Klavier', datei: 'lib/piano-samples.js', toene: () => KLAVIERTOENE },
      // schleife: Zwischen diesen Sekunden wiederholt sich ein Ton, der länger dauert als seine Aufnahme
      floete: {
        titel: 'Flöte',
        datei: 'lib/flute-samples.js',
        toene: () => FLOETENTOENE,
        schleife: () => FLOETENSCHLEIFE,
      },
      rhodes: { titel: 'Rhodes', datei: 'lib/rhodes-samples.js', toene: () => RHODESTOENE },
    },
    ac = null,
    puffer = {}, // entpackte Aufnahmen je Klang
    geladen = {},
    regler = new WeakMap(),
    plan = [], // die laufende Folge: {x: Eintrag, t: Einsatz auf der Uhr des Klangs, k: eingeplanter Ton}
    wartet = null,
    laeuft = null,
    einzeln = [];
  // Safari auf dem iPad erlaubt Ton erst beim Loslassen. Bis dahin wartet der zuletzt gewünschte Ton.
  function wach() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        ac.onstatechange = nachholen;
      }
      if (ac.state !== 'running') {
        var p = ac.resume();
        if (p && p.then) p.then(nachholen, function () {});
      }
    } catch (e) {}
  }
  function nachholen() {
    if (!wartet || !ac || ac.state !== 'running' || wartet.namen.some(n => !puffer[n])) return;
    var w = wartet;
    wartet = null;
    if (Date.now() - w.zeit < w.frist) w.los();
  }
  function bereit(los, frist, toene) {
    wach();
    wartet = { los: los, zeit: Date.now(), frist: frist, namen: toene.map(x => name(x.klang)) };
    wartet.namen.forEach(lade);
    nachholen();
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) {
    document.addEventListener(n, wach, true);
  });
  function name(klang) {
    return klang ? klang.name : 'klavier';
  }
  // Aufnahmen eines Klangs holen und entpacken, jede Datei nur einmal
  function lade(n) {
    return (geladen[n] =
      geladen[n] ||
      QLEF.skript(KLAENGE[n].datei)
        .then(() => entpacke(KLAENGE[n]))
        .then(
          p => {
            puffer[n] = p;
            nachholen();
          },
          e => {
            console.error('Klang ' + n + ':', e);
            // Lieber mit Klavier als gar nicht
            if (n !== 'klavier')
              return lade('klavier').then(() => {
                puffer[n] = puffer.klavier;
                nachholen();
              });
          },
        ));
  }
  function entpacke(klang) {
    var c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100),
      toene = klang.toene(),
      schleife = klang.schleife ? klang.schleife() : {},
      fertig = {};
    return Promise.all(
      Object.keys(toene).map(m => {
        var r = atob(toene[m]),
          a = new Uint8Array(r.length);
        for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i);
        return new Promise((ja, nein) => {
          c.decodeAudioData(a.buffer, ja, nein);
        }).then(b => {
          // MP3 bringt je nach Browser etwas Stille am Anfang mit: beim ersten hörbaren Wert einsetzen
          var x = b.getChannelData(0),
            j = 0;
          while (j < x.length && Math.abs(x[j]) < 0.01) j++;
          var an = j / b.sampleRate;
          fertig[m] = { b: b, ab: Math.max(0, an - 0.002), schleife: schleife[m] && schleife[m].map(s => an + s) };
        });
      }),
    ).then(() => fertig);
  }
  lade('klavier'); // gleich beim Laden, damit der erste Ton nicht wartet
  // Alle Töne mit demselben klang laufen über einen Lautstärkeregler
  function wohin(klang) {
    if (!klang) return ac.destination;
    var g = regler.get(klang);
    if (!g) {
      regler.set(klang, (g = ac.createGain()));
      g.gain.value = klang.laut;
      g.connect(ac.destination);
    }
    return g;
  }
  function pegel(klang) {
    var g = regler.get(klang);
    if (g) g.gain.setTargetAtTime(klang.laut, ac.currentTime, 0.02);
  }
  function wechsle(klang) {
    return lade(klang.name).then(() => {
      plan.forEach(p => {
        if (p.x.klang !== klang || p.x.schlag || p.t < ac.currentTime + 0.03) return;
        p.k.g.disconnect();
        p.k.q.stop();
        p.k = anschlag(p.x.m, p.x.d, p.t, klang);
      });
    });
  }
  function anschlag(m, ms, wann, klang) {
    var P = puffer[name(klang)],
      n = Object.keys(P)
        .map(Number)
        .sort(function (a, b) {
          return Math.abs(a - m) - Math.abs(b - m);
        })[0],
      t = wann || ac.currentTime,
      d = ms / 1000,
      q = ac.createBufferSource(),
      g = ac.createGain(),
      halt = t + (wann ? d : Math.min(d, NACHKLANG[0] + NACHKLANG[1] * d));
    q.buffer = P[n].b;
    q.playbackRate.value = Math.pow(2, (m - n) / 12);
    if (P[n].schleife) {
      q.loop = true;
      q.loopStart = P[n].schleife[0];
      q.loopEnd = P[n].schleife[1];
    }
    g.gain.setValueAtTime(LAUT, t);
    g.gain.setTargetAtTime(0, halt, NACHKLANG[2] / 2);
    q.connect(g).connect(wohin(klang));
    q.start(t, P[n].ab);
    q.stop(halt + NACHKLANG[2] * 5);
    return { q: q, g: g };
  }
  // Kurzes Klopfen ohne Tonhöhe, für gerappte Rhythmen
  function schlag(t, klang) {
    var n = Math.round(ac.sampleRate * 0.05),
      b = ac.createBuffer(1, n, ac.sampleRate),
      w = b.getChannelData(0),
      q = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    for (var i = 0; i < n; i++) w[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    f.type = 'bandpass';
    f.frequency.value = 1800;
    g.gain.setValueAtTime(LAUT, t);
    q.buffer = b;
    q.connect(f).connect(g).connect(wohin(klang));
    q.start(t);
    return { q: q, g: g };
  }
  // In wenigen Millisekunden ausblenden, hartes Abschneiden würde knacken
  function leise(l) {
    l.forEach(function (k) {
      try {
        k.g.gain.cancelScheduledValues(ac.currentTime);
        k.g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
        k.q.stop(ac.currentTime + 0.15);
      } catch (e) {}
    });
  }
  function ton(m, ms) {
    var toene = [].concat(m).map(x => (x.m ? x : { m: x }));
    bereit(
      function () {
        toene.forEach(function (x) {
          var k = anschlag(x.m, ms || 900, 0, x.klang);
          einzeln.push(k);
          k.q.onended = function () {
            einzeln = einzeln.filter(y => y !== k);
          };
        });
      },
      1500,
      toene,
    );
  }
  function stopp() {
    if (laeuft) laeuft();
    wartet = null;
    leise(einzeln);
    einzeln = [];
  }
  // zeig(liste) bekommt bei jedem Wechsel die gerade klingenden Einträge aus toene, ende() kommt am Schluss und beim Anhalten
  function folge(toene, o) {
    stopp();
    o = o || {};
    var uhren = [],
      schluss = Math.max.apply(
        null,
        toene
          .map(function (x) {
            return x.t + x.d;
          })
          .concat(0),
      );
    function halt() {
      if (laeuft !== halt) return;
      laeuft = wartet = null;
      uhren.forEach(clearTimeout);
      leise(plan.map(p => p.k));
      plan = [];
      if (o.zeig) o.zeig([]);
      if (o.ende) o.ende();
    }
    laeuft = halt;
    uhren.push(setTimeout(halt, 5000)); // kommt kein Ton zustande, nicht ewig warten
    bereit(
      function () {
        if (laeuft !== halt) return;
        clearTimeout(uhren.pop());
        var t0 = ac.currentTime + 0.05,
          zeiten = {};
        // Der Browser plant alle Töne auf seiner Audio-Uhr ein, so bleibt der Rhythmus genau
        plan = toene.map(x => {
          var t = t0 + x.t / 1000;
          return { x: x, t: t, k: x.schlag ? schlag(t, x.klang) : anschlag(x.m, x.d, t, x.klang) };
        });
        toene.forEach(function (x) {
          zeiten[Math.round(x.t)] = zeiten[Math.round(x.t + x.d)] = 1;
        });
        Object.keys(zeiten).forEach(function (t) {
          t = +t;
          if (t < schluss - 1 && o.zeig)
            uhren.push(
              setTimeout(function () {
                o.zeig(
                  toene.filter(function (x) {
                    return x.t - 1 < t && t < x.t + x.d - 1;
                  }),
                );
              }, 50 + t),
            );
        });
        uhren.push(setTimeout(halt, 50 + schluss));
        if (o.lauf)
          (function bild() {
            if (laeuft !== halt) return;
            o.lauf(Math.max(0, (ac.currentTime - t0) * 1000));
            requestAnimationFrame(bild);
          })();
      },
      5000,
      toene,
    );
    return halt;
  }
  return { ton: ton, folge: folge, stopp: stopp, pegel: pegel, wechsle: wechsle, lade: lade, KLAENGE: KLAENGE };
})();
