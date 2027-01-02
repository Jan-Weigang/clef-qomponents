// Bauteil Hilfe beim Eintragen: zeichnet, was <qlef-eintragen> mit hilfe="…" zeigt, auf die Notenzeile und auf die Klaviatur.
//   this.hilfezeichen = new QLEF.Eintragehilfe(this, { linie: 22, links: 84 })   Abstand der Notenlinien und Beginn des ersten Platzes
//   .maleAkkorde(an)                       an jedem Akkord Halbtonschritte, Terzen und Bauplan, je nach hilfe
//   .maleSchritte(T, worte, spruenge, passend)   zwischen den Tönen T Winkel, Klammer und Bogen, darunter die Wörter. spruenge: auch größere Abstände.
//                                          passend(a, b, i) sagt, ob ein Schritt zu seinem Wort passt
//   .schritteAufTasten(T), .wegAufTasten(T)   dasselbe für die Klaviatur, als steps und paths von qlef-highlight
//   QLEF.Eintragehilfe.stil                CSS dazu
// Ein Ton ist {s,v} wie in elements/write.js: Stufe (C0 = 0) und Vorzeichen. Welche Hilfe zu welcher Aufgabe gehört, steht ebenfalls dort.
(function () {
  var ZEILE = 17, // Zeilenabstand im Bauplan
    // Zeichen für 1 bis 3 Halbtöne in einem Feld von 100 mal 20
    FORM = { 1: 'M0 0L50 20L100 0', 2: 'M0 0V17H100V0', 3: 'M0 0C0 26 100 26 100 0' },
    SPRUNG = 'M0 10H100',
    neu = QLEF.neuSvg;
  function name(x) {
    return QLEF.analyse.name(QLEF.analyse.STAMM[x.s % 7], x.v);
  }
  function midi(x) {
    return QLEF.analyse.midi(x.s, x.v);
  }

  QLEF.Eintragehilfe = class {
    constructor(element, masse) {
      this.element = element;
      this.linie = masse.linie;
      this.links = masse.links;
    }
    // Schritt von a nach b, ohne S ein Sprung. Eine kleine Terz ist keine übermäßige Sekunde.
    abstand(a, b) {
      var v = Math.abs(midi(b) - midi(a)),
        S = v === 3 && Math.abs(b.s - a.s) !== 1 ? null : QLEF.SCHRITTE[v];
      return { von: midi(a), bis: midi(b), v: v, S: S, text: S ? S.kurz : v + ' HTS' };
    }

    // ---------- Akkord ----------
    // Der Platz für die Hilfe ist von Anfang an da, damit darunter nichts springt, wenn sie erscheint
    maleAkkorde(an) {
      var e = this.element;
      if (this.satz) this.satz.remove();
      this.satz = neu('g', { 'class': 'schritte' }, e.svg);
      var plan = e.hilft('bauplan') && e.erlaubt[0] ? e.erlaubt[0].akkorde : [],
        zeilen = Math.max.apply(null, [0].concat(plan.map(a => a.halb.length + 1)));
      e.setzeHoehe(e.system.H + (zeilen ? zeilen * ZEILE + 8 : 0));
      if (!an) return;
      e.plaetze.forEach((x, i) => {
        if (e.hilft('intervalle')) this.maleIntervalle(x);
        if (e.hilft('terzen')) this.maleTerzen(x);
        if (plan[i]) this.malePlan(x, plan[i]);
      });
    }
    // Name eines Intervalls aus Stufen und Halbtonschritten, ab der None mit „+ Okt.“
    intervall(st, h) {
      var o = st > 7 ? 1 : 0,
        g = QLEF.analyse.groesse(st - 7 * o, h - 12 * o);
      return (g ? g + ' ' + QLEF.analyse.STUFEN[st - 7 * o] + (o ? ' + Okt.' : '') + ' ' : '') + '(' + h + ')';
    }
    // Zahl der Halbtonschritte rechts der Köpfe, zwischen je zwei benachbarten eingetragenen Tönen
    maleIntervalle(x) {
      var e = this.element,
        T = e.sortiert(x),
        b = (e.G.kopf.b * this.linie) / e.G.abstand,
        x0 = x.mitte + b / 2 + (T.some(t => t.neben) ? b : 0) + 6,
        l = T.slice(1).map((o, i) => ({
          u: T[i],
          o: o,
          y: (e.system.hoehe(T[i].s) + e.system.hoehe(o.s)) / 2,
        }));
      if (!l.length) return;
      // Beschriftungen brauchen Abstand, die Gruppe bleibt dabei auf ihrer Höhe
      var mitte = l.reduce((s, p) => s + p.y, 0) / l.length;
      l.forEach((p, i) => {
        p.t = i ? Math.min(p.y, l[i - 1].t - 20) : p.y;
      });
      var weg = mitte - l.reduce((s, p) => s + p.t, 0) / l.length;
      l.forEach(p => {
        var h = Math.abs(midi(p.o) - midi(p.u)),
          t = p.t + weg,
          g = neu(
            'g',
            {
              'class': 'schritt',
              role: 'button',
              tabindex: 0,
              'aria-pressed': 'false',
              'aria-label':
                name(p.u) +
                ' – ' +
                name(p.o) +
                ': ' +
                h +
                (h === 1 ? ' Halbtonschritt' : ' Halbtonschritte') +
                ', anhören',
            },
            this.satz,
          );
        neu('rect', { 'class': 'feld', x: x0 - 4, y: t - 10, width: h > 9 ? 42 : 32, height: 20 }, g);
        neu('text', { 'class': 'links', x: x0, y: t, dy: '.35em' }, g).textContent = '(' + h + ')';
        var zeig = () => {
          e.jetzt = x;
          this.zeigeSchritt(g, p.u, p.o, { paths: this.wegAufTasten([p.u, p.o]), steps: null });
        };
        g.addEventListener('click', zeig);
        g.addEventListener('keydown', k => {
          if (k.key === 'Enter' || k.key === ' ') {
            k.preventDefault();
            zeig();
          }
        });
      });
    }
    // Eingetragene Töne so umgeschichtet, dass Terzen übereinander liegen. Ergebnis von unten nach oben oder null, wenn es nicht aufgeht.
    inTerzen(T) {
      var da = {},
        N = T.filter(t => {
          var n = name(t);
          return !da[n] && (da[n] = 1);
        }),
        best = null;
      if (N.length < 2) return null;
      N.forEach(g => {
        var l = N.map(t => ({ t: t, n: [0, 4, 1, 5, 2, 6, 3][(t.s - g.s + 70) % 7] })).sort((a, b) => a.n - b.n),
          hoch = l[l.length - 1].n;
        if (l.some((p, i) => i && p.n === l[i - 1].n) || hoch > 3) return;
        if (!best || hoch < best.hoch) best = { hoch: hoch, l: l, g: g };
      });
      if (!best) return null;
      var s = (best.g.s % 7) + this.element.system.start - 2;
      return best.l.map(p => ({ s: s + 2 * p.n, v: p.t.v }));
    }
    maleTerzen(x) {
      var e = this.element,
        L = this.inTerzen(e.sortiert(x)),
        m = this.links + e.platz * (x.i + 1) - 42,
        k = 0.7,
        b = ((e.G.kopf.b * this.linie) / e.G.abstand) * k,
        g = neu('g', { 'class': 'terzen' }, this.satz);
      if (!L) {
        if (x.toene.length > 1)
          ['keine', 'Terzen'].forEach((w, i) => {
            neu('text', { x: m, y: e.system.H - 20 + i * 15 }, g).textContent = w;
          });
        return;
      }
      L.forEach((t, i) => {
        e.hilfslinien(m - b, m + b, t.s, g);
        e.zeichen('kopf', m - b / 2, e.system.hoehe(t.s), g, k);
        for (
          var j = 0,
            z = t.v > 0 ? '♯' : '♭',
            l = m - b / 2 - 3 - (i % 2 ? ((e.G['♯'].b * this.linie) / e.G.abstand) * k + 2 : 0);
          j < Math.abs(t.v);
          j++
        ) {
          l -= ((e.G[z].b * this.linie) / e.G.abstand) * k;
          e.zeichen(z, l, e.system.hoehe(t.s), g, k);
        }
      });
      neu('text', { x: m, y: e.system.H - 24 }, g).textContent = 'in Terzen';
      neu('text', { x: m, y: e.system.H - 8 }, g).textContent = L.map(t => name(t)).join('\u00a0');
    }
    // Aufbau des gesuchten Akkords wie ein Turm: der Grundton unten, darüber die Intervalle
    malePlan(x, a) {
      var e = this.element,
        n = a.halb.length,
        g = neu('g', { 'class': 'plan' }, this.satz),
        zeile = (i, text, k) => {
          neu('text', { 'class': k || '', x: x.mitte, y: e.system.H + 12 + i * ZEILE }, g).textContent = text;
        };
      zeile(0, a.art, 'art');
      for (var i = 1; i < n; i++)
        zeile(n - i, this.intervall(a.stufen[i] - a.stufen[i - 1], a.halb[i] - a.halb[i - 1]));
      zeile(n, 'Grundton');
    }
    // Akkordtöne als Punkte und Linien wie beim Markieren. Die eckige Klammer steht nur für den Ganzton.
    wegAufTasten(T) {
      return [
        {
          color: 'var(--stimme-1)',
          line: 'var(--tinte)',
          labels: this.element.hilft('klaviatur'),
          points: T.map(midi)
            .filter((m, i, l) => l.indexOf(m) === i)
            .map(m => ({ midi: m })),
        },
      ];
    }

    // ---------- Tonleiter ----------
    // Zeichen zwischen benachbarten Tönen
    maleSchritte(T, worte, spruenge, passend) {
      var e = this.element;
      if (this.satz) this.satz.remove();
      e.setzeHoehe(e.hilfen.length ? e.system.H + 60 : e.system.H);
      this.satz = neu('g', { 'class': 'schritte' }, e.svg);
      T.slice(1).forEach((b, i) => {
        var a = T[i],
          mitte = (e.plaetze[i].mitte + e.plaetze[i + 1].mitte) / 2;
        if (!a || !b) {
          if (worte[i])
            neu('text', { 'class': 'wort', x: mitte, y: e.system.H + 36 }, this.satz).textContent = worte[i];
          return;
        }
        var s = this.abstand(a, b),
          v = s.v,
          S = s.S;
        if (!S && !spruenge) return; // Tonwiederholungen und Sprünge der Lösung bekommen kein Zeichen
        // Die Zeichen folgen den eingetragenen Tönen, die Wörter der gesuchten Tonleiter. Geht beides auseinander, hinterlegt merksatz+ den Schritt rot
        var passt = !worte[i] || !e.hilft('merksatz+') || e.leistet || passend(a, b, i),
          x0 = e.plaetze[i].mitte + 5,
          x1 = e.plaetze[i + 1].mitte - 5,
          m = (x0 + x1) / 2,
          y = e.system.H + 4,
          text = s.text,
          g = neu(
            'g',
            {
              'class': 'schritt ' + (S ? S.klasse : 'sprung') + (passt ? '' : ' passt-nicht'),
              role: 'button',
              tabindex: 0,
              'aria-pressed': 'false',
              'aria-label':
                name(a) +
                ' – ' +
                name(b) +
                ': ' +
                (S ? { ht: 'Halbton', gt: 'Ganzton', ues: 'übermäßige Sekunde' }[S.klasse] : v + ' Halbtonschritte') +
                (passt ? '' : ', passt nicht zu „' + worte[i] + '“') +
                ', auf der Klaviatur zeigen',
            },
            this.satz,
          );
        neu('rect', { 'class': 'feld', x: x0 - 3, y: e.system.H - 3, width: x1 - x0 + 6, height: 61 }, g);
        neu(
          'path',
          {
            d: S ? FORM[v] : SPRUNG,
            transform: 'translate(' + x0 + ' ' + y + ') scale(' + (x1 - x0) / 100 + ' .75)',
          },
          g,
        );
        if (worte[i]) neu('text', { x: m, y: y + 32 }, g).textContent = worte[i];
        neu('text', { x: m, y: y + (worte[i] ? 51 : 35), 'class': 'kurz' }, g).textContent = text;
        var zeig = () =>
          this.zeigeSchritt(g, a, b, {
            sign: S ? FORM[v] : SPRUNG,
            paths: null,
            steps: this.schritteAufTasten([a, b]),
          });
        g.addEventListener('click', zeig);
        g.addEventListener('keydown', k => {
          if (k.key === 'Enter' || k.key === ' ') {
            k.preventDefault();
            zeig();
          }
        });
      });
    }
    // Abstände für die Klaviatur, immer aus der Eingabe: Die der Lösung verrieten vor dem richtigen Ergebnis die Tasten
    schritteAufTasten(T) {
      var e = this.element;
      if (!e.hilft('klaviatur') || (!e.hilfe && !e.geloest)) return;
      return T.slice(1)
        .map((b, i) => T[i] && b && this.abstand(T[i], b))
        .filter(s => s && (s.S || e.hilfe))
        .map(s => ({
          from: s.von,
          to: s.bis,
          text: s.text,
          sign: s.S ? FORM[s.v] : SPRUNG,
          leap: !s.S,
          color: s.v === 1 ? 'var(--akzent)' : 'var(--tinte)',
        }));
    }

    // ---------- Anhören ----------
    // Beide Töne nacheinander, auf der Klaviatur bleiben sie mit dem Zeichen dazwischen stehen. tasten: was dort außer den Tönen zu sehen ist
    zeigeSchritt(g, a, b, tasten) {
      var e = this.element;
      e.stoppe();
      this.satz.querySelectorAll('.schritt').forEach(x => x.setAttribute('aria-pressed', x === g));
      QLEF.sende(e, 'qlef-highlight', {
        notes: [a, b].map(x => ({ midi: midi(x), name: name(x) })),
        sign: tasten.sign,
        paths: tasten.paths,
        steps: tasten.steps,
      });
      e.spiele(
        [a, b].map((x, i) => ({ m: midi(x), t: i / 4, d: 1 / 4, system: 0, kopf: x.g })),
        null,
        e.eintrag,
      );
    }
  };
  QLEF.Eintragehilfe.stil =
    '.eintrag .schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.eintrag .schritt text,.eintrag .wort,.eintrag .terzen text,.eintrag .plan text{font-size:14px}.eintrag .plan text{font-weight:400}.eintrag .plan .art{font-weight:700}.eintrag .schritt .links{paint-order:stroke;stroke:var(--papier);stroke-width:5px;stroke-linejoin:round;text-anchor:start;font-size:18px}.eintrag .terzen{pointer-events:none}.eintrag .terzen path:not(.linie){fill:var(--akzent)}.eintrag .schritt .kurz{font-size:17px;font-weight:400}' +
    '.eintrag .ht path{stroke:var(--akzent);stroke-width:3}.eintrag .ht text{fill:var(--akzent)}' +
    '.eintrag .sprung path{stroke-dasharray:4 5}.eintrag .schritt path{vector-effect:non-scaling-stroke}.eintrag .schritt .feld{fill:transparent;rx:6px}.eintrag .schritt:hover .feld{fill:var(--grau-leicht)}.eintrag .schritt[aria-pressed=true] .feld{fill:var(--grau-aktiv);stroke:var(--akzent);stroke-width:2}.eintrag .schritt:focus-visible .feld{stroke:var(--akzent);stroke-width:3}' +
    // Schritt, der nicht zu seinem Wort im Merksatz passt
    '.eintrag .schritt.passt-nicht path{stroke:var(--falsch);stroke-width:3}.eintrag .schritt.passt-nicht text{fill:var(--falsch)}.eintrag .schritt.passt-nicht .kurz{font-weight:700}.eintrag .schritt.passt-nicht .feld{fill:color-mix(in srgb,var(--falsch) 13%,transparent)}.eintrag .schritt.passt-nicht:is(:hover,[aria-pressed=true]) .feld{fill:color-mix(in srgb,var(--falsch) 22%,transparent)}';
})();
