// Aufgabentyp Eintragen: Töne in eine leere Notenzeile setzen und prüfen.
//   <qlef-eintragen gesucht="E-Moll" hilfe="merksatz klaviatur"></qlef-eintragen>  Tonleiter
//   <qlef-eintragen aufgabe="tonvorrat" gesucht="C D E♭ E F♯ G A B♭ H"></qlef-eintragen>           beliebig viele Töne in beliebiger Reihenfolge
//   <qlef-eintragen aufgabe="akkord" gesucht="Em C H"></qlef-eintragen>                            ein Platz pro Akkord
//   <qlef-eintragen abspielen><script type="application/xml">…</script></qlef-eintragen>           mit Stück: gesucht ist seine Tonleiter
// Antippen setzt einen Ton oder spielt den, der schon da ist. Ziehen verschiebt ihn. Am Ton stehen dann ♯, ♮ und ♭ zur Wahl.
// Tastatur: Pfeile hoch und runter verschieben, Eingabe spielt und öffnet die Vorzeichen, Escape schließt sie, Entf löscht. Akkord: + setzt eine Terz darüber, Pfeile links und rechts wählen den Ton, mit Umschalttaste versetzen hoch und runter ihn um eine Oktave.
// Attribute zusätzlich zu denen von <qlef-notenblatt>:
//   aufgabe   tonleiter (voreingestellt), akkord oder:
//             tonvorrat            jede vorkommende Tonhöhe, C4 und C5 gehören also beide dazu, in der richtigen Lage.
//                                  Ohne Oktavzahl in gesucht ist die Lage eines Tons immer frei
//             tonvorrat-reduziert  jeder Ton nur einmal, die Oktave ist egal
//             Mit „tonvorrat tonvorrat-reduziert“ kommt beides nacheinander: Sind alle Tonhöhen richtig gecheckt, markiert man in derselben Zeile jeden Ton einmal.
//             Stimmt auch das, bleibt nur der reduzierte Tonvorrat stehen, nach Höhe geordnet. Andere Aufgaben lassen sich nicht verbinden
//   checken   Knopf „Checken“, von selbst an, ebenso fehler-markieren: falsche Töne werden rot, und es steht da, wie viele fehlen. Mit fehler-markieren="false" meldet Checken nur richtig oder falsch
//   gesucht   Name wie „E-Mixolydisch“ oder „fis-moll“, beim Akkord „Em C H“ (Liste in analysis.js), oder Töne der Reihe nach.
//             Tonleiter: Ohne Oktavzahl liegt jeder Ton über dem vorigen, das Ganze darf auch eine Oktave höher stehen. „E5 D5 C5“ gilt genau so.
//   slots     Zahl der Plätze, wenn nichts gesucht ist (sonst 8). Beim Tonvorrat auch mehr Plätze als Töne, damit die Zahl nichts verrät
//   gesucht-verdeckt  zeigt das Gesuchte nicht an. Sonst stehen Akkordnamen über ihrem Platz, der Name einer Tonleiter links oben
//   hilfe     zeigt bei Tonleiter und Akkord von Anfang an eine Hilfe, mit dem Zusatz „button“ erst nach Druck auf „Hilfe“. Mehrere Wörter sind möglich. Tonleiter:
//             schritte   Zeichen zwischen den eingetragenen Tönen: Winkel = Halbton, eckige Klammer = Ganzton, Bogen = übermäßige Sekunde
//             merksatz   dazu die Wörter der gesuchten Tonleiter
//             merksatz+  dazu rot hinterlegt, was nicht zu seinem Wort passt. Nicht bei kontext="leisten", dort bleibt es beim Merksatz
//             klaviatur  die Zeichen auch auf den Tasten
//             Akkord:
//             intervalle Zahl der Halbtonschritte zwischen den eingetragenen Tönen, etwa (4)
//             bauplan    dazu der Aufbau des gesuchten Akkords, der Grundton unten
//             terzen     die eingetragenen Töne klein daneben, in Terzen umgeschichtet
//             klaviatur  der bearbeitete Akkord auf den Tasten als Punkte und Linien mit der Zahl der Halbtonschritte
//             Mit „button“ erscheint dasselbe auch von selbst, sobald beim Checken alles stimmt. Antippen spielt einen Schritt und zeigt ihn auf der Klaviatur.
//             Jeder Druck auf den Knopf meldet qlef-help mit detail {open}. Erscheint die Hilfe von selbst, gibt es kein Ereignis.
//   notenzeile  Schlüssel wie bei <qlef-klaviatur>: „violine“ (voreingestellt, A3 bis C6), „bass“ (C2 bis E4) oder „violine bass“ für zwei Zeilen wie am Klavier (E2 bis C6).
//             Dort steht alles ab C4 oben, tiefere Töne unten
//   merksatz  eigene Wörter für hilfe="merksatz", sonst wählt die Engine den passenden Satz
// Als Editor für einen einzelnen Akkord in einer anderen Aufgabe, etwa im Popover von <qlef-harmonie>:
//   element.schmal = true             vor dem Einfügen: schmale Notenzeile ohne eigene Knöpfe, dazu aufgabe="akkord" slots="1" checken="false"
//   element.belege([[30,0],…],[0,2])  Töne des Akkords als [Stufe, Vorzeichen] zeigen, ohne Ereignis. Der zweite Wert nennt, welche doppelten Vorzeichen zur Wahl stehen
//   element.sicherung                 liest sie wieder aus
(function () {
  // A: Linienabstand
  var A = 22,
    LINKS = 84,
    BUCHSTABEN = QLEF.analyse.STAMM,
    GANZ = 'tonvorrat',
    REDUZIERT = 'tonvorrat-reduziert',
    AUFGABEN = ['tonleiter', GANZ, REDUZIERT, 'akkord'],
    MEHR = 6, // höchstens so viele Töne im Akkord
    STIL =
      '@media print{.vorzeichen{visibility:hidden}}.eintrag{position:relative}.vorzeichen{position:absolute;z-index:5;display:flex;flex-direction:column;transform:translate(-50%,-100%);background:var(--papier);border:2px solid var(--akzent);border-radius:var(--qlef-knopf-ecken,8px);box-shadow:0 3px 12px rgba(0,0,0,.25);overflow:hidden}' +
      '.vorzeichen.seitlich{flex-direction:row;transform:translate(0,-50%)}.vorzeichen div{display:flex;flex-direction:column}.vorzeichen .oktave{border-left:1px solid color-mix(in srgb,currentColor 25%,transparent)}.vorzeichen .oktave button{flex:1 0 38px;height:auto}.vorzeichen .oktave button+button{border-top:1px solid color-mix(in srgb,currentColor 25%,transparent)}.vorzeichen.eng{flex-direction:column}.vorzeichen.eng .oktave{border:0;border-top:1px solid color-mix(in srgb,currentColor 25%,transparent)}.vorzeichen.eng button{width:38px}.eintrag .vorzeichen svg{display:inline-block;width:22px;height:22px;margin:0;pointer-events:none}.vorzeichen button{width:44px;height:38px;padding:0;border:0;border-radius:0;font-size:23px;line-height:1}.vorzeichen button:disabled{opacity:.3;cursor:default}.vorzeichen button:focus-visible{outline-offset:-4px}@media(max-width:760px){.vorzeichen button{width:38px}}' +
      '.eintrag svg{display:block;width:100%;margin-top:10px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}' +
      '.eintrag path{fill:currentColor}.eintrag .linie{fill:none;stroke:currentColor;stroke-width:1.5}.eintrag .flaeche{fill:transparent}.eintrag g{outline:none}' +
      '.eintrag g:focus-visible .flaeche{stroke:var(--akzent);stroke-width:3}' +
      '.eintrag text{text-anchor:middle;font-size:20px;font-weight:700;fill:currentColor}.eintrag .nummer{font-weight:400;font-size:16px;opacity:.7}' +
      '.eintrag .klingt .flaeche,.eintrag .klingt text{stroke:none}' +
      // Der Ton, zu dem die Auswahl gehört. Ein roter bleibt rot und bekommt nur den Schein
      '@media screen{.eintrag .bearbeitet{filter:drop-shadow(0 0 3px var(--aktiv))}.eintrag .bearbeitet path:not(.linie){fill:var(--klang)}}' +
      // Markierte Töne sehen aus wie in qlef-markieren
      '.eintrag .eigen path:not(.linie),.eintrag tspan.eigen{fill:var(--eigen)}.eintrag .ring{fill:none;stroke:var(--eigen);stroke-width:2.5}.eintrag .ring.rot{stroke:var(--falsch)}' +
      '.eintrag .gesucht{font-size:25px}' +
      '.eintrag .falsch path:not(.linie),.eintrag tspan.falsch{fill:var(--falsch)}' +
      QLEF.Eintragehilfe.stil +
      'button[aria-pressed=true]{background:var(--aktiv);color:var(--aktiv-schrift)}';
  var neu = QLEF.neuSvg,
    menge = QLEF.menge;
  // Notenzeilen nach dem Attribut notenzeile. zeilen: Zeichen und Stufe der untersten Linie (E4 = 30, G2 = 18), tief und hoch: Umfang, H: Höhe samt Namen darunter.
  // Im Klaviersatz liegen die Zeilen weiter auseinander, als die Stufen verlangen, der Abstand sitzt unter C4
  var UNTEN = 172, // Höhe der untersten Linie in der ersten Zeile
    MITTE = 28,
    LUECKE = A,
    SYSTEME = {
      violine: { zeilen: [['clef', 30]], tief: 26, hoch: 42, H: 262 },
      bass: { zeilen: [['bass', 18]], tief: 14, hoch: 30, H: 262 },
      klavier: {
        zeilen: [
          ['clef', 30],
          ['bass', 18],
        ],
        tief: 16,
        hoch: 42,
        H: 394,
      },
    };
  Object.values(SYSTEME).forEach(Z => {
    var erste = Z.zeilen[0][1],
      weit = s => (Z.zeilen[1] && s < MITTE ? LUECKE : 0),
      y = s => UNTEN - ((s - erste) * A) / 2;
    Z.start = erste;
    Z.hoehe = s => y(s) + weit(s);
    // umgekehrt: Stufe zu einer Höhe, mit Bruchteilen
    Z.stufe = h => {
      var unten = Z.zeilen[1] && h > y(MITTE) + (A / 2 + LUECKE) / 2;
      return erste + (UNTEN + (unten ? LUECKE : 0) - h) / (A / 2);
    };
    Z.grenze = s => Math.max(Z.tief, Math.min(Z.hoch, s));
    Z.linie = s => (Z.zeilen[1] && s < MITTE ? Z.zeilen[1][1] : erste); // unterste Linie der Zeile, in der ein Ton steht
  });
  function umfang(Z) {
    return [Z.tief, Z.hoch].map(s => BUCHSTABEN[s % 7] + Math.floor(s / 7)).join(' bis ');
  }
  // Ein Ton ist {s,v}: Stufe (C0 = 0) und Vorzeichen
  function fehlen(n) {
    return n && menge(n, 'Ein Ton fehlt', 'Töne fehlen') + ' noch.';
  }
  function name(x) {
    return QLEF.analyse.name(BUCHSTABEN[x.s % 7], x.v);
  }
  // Im Tonvorrat mit allen Tonhöhen hat ein Ton eine feste Lage und heißt dann „C5“
  function nameMitLage(x) {
    return name(x) + (x.lage ? Math.floor(x.s / 7) : '');
  }
  function midi(x) {
    return QLEF.analyse.midi(x.s, x.v);
  }

  function abstaende(L) {
    return L.slice(1).map(function (x, i) {
      return midi(x) - midi(L[i]);
    });
  }

  // ---------- Aufgabenarten ----------
  // Worin sich Tonleiter, Tonvorrat und Akkord unterscheiden, steht in je einem Objekt (Strategy). Die Klasse unten ruft this.aufgabenart auf, statt nach der Aufgabe zu fragen.
  // Die Objekte merken sich nichts, e ist immer die Aufgabe, x ein Platz. Eine neue Aufgabenart ist ein weiteres Objekt in ARTEN, dazu ihr Name in AUFGABEN.
  // Nur das Reduzieren beim Tonvorrat steht in der Klasse, weil es einen Zustand hat (this.reduziert).
  //   wort, anzahl, platzbreite, dauer   Name eines Platzes, Plätze ohne gesucht, Breite eines Platzes, Notenwert beim Abspielen
  //   lies(text, e)        Gesuchtes lesen. Ergebnis {name,fest,toene}, beim Akkord dazu akkorde [{name,toene}], oder {fehler}
  //   vorschlag(e, sonst)  Gesuchtes aus dem Stück, sonst() ist der Vorschlag der Grundklasse
  //   moegliche(e)         erlaubte Lösungen, wenn die Lehrkraft nichts angibt
  //   auftrag(e), text(k)  was links oben steht, und die Lösung k zum Aufklappen
  //   plaetze(k, slots)    wie viele Plätze die Lösung k braucht
  //   regel(e)             Regel zum Checken, siehe check.js
  //   hatHilfe, hilfen(w)  Wörter aus hilfe, ergänzt um die, die immer gelten
  //   anbau(e)             Platz neben den Noten für die Hilfe
  //   zeigeHilfe(e, an), schritte(e), allein(e)   Hilfe auf der Notenzeile und auf der Klaviatur. allein: der einzige Platz, den sie zeigt
  //   eingabe(T, voll)     Antwort eines Platzes für die Ereignisse
  //   waehle(x, genau)     welcher Ton am Platz gemeint ist, wenn man auf der Höhe genau tippt
  //   taste(e, x, k)       eigene Tasten, true heißt erledigt
  //   spalte(p), ergaenzeAuswahl(e, x, p, spalte), lege(e, x, p, oben)   Auswahl der Vorzeichen: Spalte dafür, weitere Knöpfe, ihre Stelle

  // Was für alle Aufgaben gilt, bei denen ein einzelner Ton am Platz steht
  var EINZELTON = {
    wort: 'Ton',
    anzahl: 8,
    platzbreite: 70,
    dauer: 1 / 4,
    hatHilfe: false,
    auftrag: e => QLEF.analyse.leiterName(e.getAttribute('gesucht')),
    text: k => (k.name ? k.name + ': ' : '') + k.toene.map(nameMitLage).join(' '),
    hilfen: () => [],
    anbau: () => 0,
    zeigeHilfe: e => e.hilfezeichen.maleSchritte([], [], false),
    schritte: () => undefined,
    allein: () => null,
    eingabe: (T, voll) => voll(T[0]),
    waehle: () => {},
    taste: () => false,
    spalte: p => p,
    ergaenzeAuswahl: () => {},
    // Über dem Ton
    lege(e, x, p, oben) {
      p.style.left = 'clamp(22px,' + (x.mitte / e.breite) * 100 + '%,calc(100% - 22px))';
      p.style.top = oben(e.system.hoehe(x.ton.s) - A * 1.6);
    },
  };

  // Töne gehen als Name („E-Moll“), als Liste („E F♯ G“) oder beides wie aus der Werkstatt („E-Moll: E F♯ G A H C D, gleiche Töne wie G-Dur“).
  function liesToene(text) {
    var leiter = QLEF.analyse.leiter(text),
      liste = leiter ? leiter.toene.map(QLEF.analyse.ton) : QLEF.analyse.toene(text);
    if (!liste)
      return {
        fehler:
          '„' +
          text +
          '“ verstehe ich nicht. Gemeint sind Namen wie E-Moll und fis-dorisch oder Töne wie F♯, B♭ und H.',
      };
    return { leiter: leiter, liste: liste, name: leiter ? leiter.name : (text.match(/^([^:]*):/) || [])[1] || '' };
  }
  // Fehler, wenn Töne mit fester Lage nicht in die Notenzeile passen
  function passend(k, Z, mitLage) {
    return mitLage.some(x => x.s < Z.tief || x.s > Z.hoch)
      ? { fehler: 'Das Gesuchte passt nicht in die Notenzeile, sie reicht von ' + umfang(Z) + '.' }
      : k;
  }
  // Ohne Angabe der Lehrkraft gilt der Vorschlag, wenn es einen gibt
  function ausVorschlag(e) {
    return e.gesucht.text ? [this.lies(e.gesucht.text, e)] : [];
  }

  var TONLEITER = Object.assign({}, EINZELTON, {
    hatHilfe: true,
    lies(text, e) {
      var q = liesToene(text);
      if (q.fehler) return q;
      var Z = e.system,
        fest = false,
        s = Z.tief - 1,
        liste = q.liste;
      // Eine benannte Tonleiter bekommt ihren Grundton oben dazu
      if (q.leiter || (q.name && liste.length === 7 && new Set(liste.map(t => t.l)).size === 7))
        liste = liste.concat(liste[0]);
      var toene = liste.map(t => {
        if (t.oktave !== null) {
          fest = true;
          s = t.oktave * 7 + t.l;
        } else
          do s++;
          while (s % 7 !== t.l);
        return { s: s, v: t.v };
      });
      return passend({ name: q.name, fest: fest, toene: toene }, Z, toene);
    },
    vorschlag(e, sonst) {
      var k = QLEF.analyse.tonarten(e.toene, e.vorzeichen)[0];
      if (!k) return '';
      var l = k.leiter.join(' ');
      return sonst().replace(l, l + ' ' + k.leiter[0]);
    },
    // Auch die Tonart mit denselben Tönen gilt (G-Dur und E-Moll)
    moegliche(e) {
      var K = QLEF.analyse.tonarten(e.toene, e.vorzeichen),
        menge = k => k.leiter.slice().sort().join();
      return K.filter(k => menge(k) === menge(K[0])).map(k => this.lies(k.name + ': ' + k.leiter.join(' '), e));
    },
    plaetze: k => k.toene.length,
    hilfen: w => w.concat('schritte'),
    // Zeichen zwischen benachbarten Tönen der Eingabe, ob richtig oder falsch, dazu die Wörter der gesuchten Tonleiter
    zeigeHilfe(e, an) {
      e.hilfezeichen.maleSchritte(an ? e.plaetze.map(x => x.ton) : [], an ? this.worte(e) : [], e.hilfe, (a, b, i) =>
        this.passtZumWort(e, a, b, i),
      );
    },
    schritte: e => e.hilfezeichen.schritteAufTasten(e.plaetze.map(x => x.ton)),
    // Welche der erlaubten Tonleitern gemeint ist, zeigt der erste Ton
    gemeint(e) {
      var t = e.plaetze[0].ton;
      return (t && e.erlaubt.filter(x => name(x.toene[0]) === name(t))[0]) || e.erlaubt[0];
    },
    worte(e) {
      // Kommen mehrere Tonleitern in Frage, entscheidet erst der erste Ton
      if (!e.hilft('merksatz') || !e.erlaubt.length || (e.erlaubt.length > 1 && !e.plaetze[0].ton)) return [];
      var k = this.gemeint(e),
        eigene = (e.wert('merksatz') || '').split(/\s+/).filter(Boolean);
      return eigene.length && !e.hochgeladen && k === e.erlaubt[0] ? eigene : QLEF.merksatz(abstaende(k.toene));
    },
    passtZumWort(e, a, b, i) {
      var L = this.gemeint(e).toene,
        soll = L[i + 1] && abstaende([L[i], L[i + 1]])[0];
      return !!e.hilfezeichen.abstand(a, b).S && abstaende([a, b])[0] === soll;
    },
    regel(e) {
      var erster = e.plaetze[0].ton,
        k = this.gemeint(e),
        L = k.toene,
        f = [],
        leer = 0;
      // Wer eine Oktave höher begonnen hat, darf dort bleiben
      var d = erster ? erster.s - L[0].s : 0;
      if (!k.fest && d > 0 && d % 7 === 0 && L[L.length - 1].s + d <= e.system.hoch)
        L = L.map(t => ({ s: t.s + d, v: t.v }));
      L.forEach((t, i) => {
        var y = e.plaetze[i].ton;
        if (!y) leer++;
        else if (y.s !== t.s || y.v !== t.v) f.push(y);
      });
      return e.ergebnis(
        f,
        [fehlen(leer)],
        k,
        e.erlaubt.length > 1 &&
          'Dieselben Töne hat ' +
            e.erlaubt
              .filter(x => x !== k)
              .map(x => x.name)
              .join(' und ') +
            '.',
      );
    },
  });

  // Alle Töne eines Stücks, in beliebiger Reihenfolge. Die Lage gilt nur, wenn alle Tonhöhen gesucht sind (e.alleLagen)
  var TONVORRAT = Object.assign({}, EINZELTON, {
    lies(text, e) {
      var q = liesToene(text);
      if (q.fehler) return q;
      var toene = q.liste
        .map(t => {
          var lage = e.alleLagen && t.oktave !== null;
          return { s: t.l + (lage ? 7 * t.oktave : 0), v: t.v, lage: lage };
        })
        .filter((x, i, l) => l.findIndex(y => nameMitLage(y) === nameMitLage(x)) === i);
      return passend(
        { name: q.name, fest: false, toene: toene },
        e.system,
        toene.filter(x => x.lage),
      );
    },
    vorschlag: e =>
      e.toene
        .filter(x => !x.pause && !x.schlag)
        .sort((a, b) => (e.alleLagen ? a.m - b.m : QLEF.analyse.hoehe(a.name) - QLEF.analyse.hoehe(b.name)))
        .map(x => x.name + (e.alleLagen ? x.oktave : ''))
        .filter((n, i, A) => A.indexOf(n) === i)
        .join(' '),
    moegliche: ausVorschlag,
    plaetze: (k, slots) => Math.max(slots, k.toene.length),
    // Beim Reduzieren zählen nur die markierten Töne und ihre Namen.
    // Die Reihenfolge ist egal, jeder Ton gilt einmal. Die Oktave zählt nur bei Tönen mit fester Lage.
    regel(e) {
      var k = e.erlaubt[0],
        soll = k.toene.map(e.reduziert ? name : nameMitLage).filter((n, i, l) => l.indexOf(n) === i),
        da = new Set(),
        f = [],
        doppelt = [];
      e.plaetze.forEach(x => {
        var t = x.ton,
          N = t && [nameMitLage({ s: t.s, v: t.v, lage: true }), name(t)].filter(n => soll.indexOf(n) >= 0),
          n = N && N.filter(n => !da.has(n))[0];
        if (!t || (e.reduziert && !x.marke)) return;
        if (n) da.add(n);
        else (N.length ? doppelt : f).push(t);
      });
      var ergebnis = e.ergebnis(
        f,
        [
          doppelt.length && menge(doppelt.length, 'Ein Ton ist', 'Töne sind') + ' doppelt, rot markiert.',
          fehlen(soll.length - da.size),
        ],
        k,
      );
      ergebnis.falsch = f.concat(doppelt);
      if (e.teile && !e.reduziert) {
        ergebnis.weiter = true;
        ergebnis.gut = 'Alles richtig. Markiere jetzt jeden Ton nur einmal, egal in welcher Oktave.';
      } else if (e.teile) ergebnis.gut = 'Alles richtig. Das ist der reduzierte Tonvorrat.';
      return ergebnis;
    },
  });

  // Mehrere Töne an einem Platz
  var AKKORD = Object.assign({}, EINZELTON, {
    wort: 'Akkord',
    anzahl: 4,
    platzbreite: 130,
    dauer: 1 / 2,
    hatHilfe: true,
    lies(text) {
      var W = text.split(/[\s,]+/).filter(Boolean),
        l = W.map(w => QLEF.analyse.akkord(w)),
        fremd = W.find((w, i) => !l[i]);
      if (fremd || !W.length)
        return {
          fehler: '„' + (fremd || text) + '“ ist kein Akkord, den ich kenne. Gemeint sind Namen wie Em, C oder H°.',
        };
      return {
        name: '',
        akkorde: l,
        toene: l
          .flatMap(a => a.toene)
          .map(n => {
            var t = QLEF.analyse.ton(n);
            return { s: t.l, v: t.v };
          }),
      };
    },
    auftrag: () => '', // Akkorde stehen über ihrem Platz, siehe baue()
    vorschlag: () => '', // Akkorde schlägt die Engine nicht vor
    moegliche: ausVorschlag,
    text: k => k.akkorde.map(a => a.name + ': ' + a.toene.join(' ')).join(', '),
    plaetze: k => k.akkorde.length,
    hilfen: w => (w.indexOf('terzen') < 0 || w.indexOf('bauplan') >= 0 ? w.concat('intervalle') : w),
    // Platz rechts vom Akkord für Intervalle und umgeschichtete Töne. Im Popover mehr, damit auch die Auswahl daneben passt
    anbau: e => (e.hilft('intervalle') ? (e.schmal ? 50 : 30) : 0) + (e.hilft('terzen') ? 90 : 0),
    zeigeHilfe: (e, an) => e.hilfezeichen.maleAkkorde(an),
    // Mit Hilfe auf den Tasten nur der bearbeitete Akkord, sonst lägen mehrere übereinander
    allein: e => e.hilft('klaviatur') && (e.hilfe || e.geloest) && (e.jetzt || e.plaetze.filter(x => x.ton)[0]),
    eingabe: (T, voll) => T.map(voll),
    // Im Akkord den Ton unter dem Finger nehmen, sonst einen dazusetzen
    waehle(x, genau) {
      if (!x.toene.length) return;
      var nah = x.toene.map((t, i) => ({ i: i, d: Math.abs(t.s - genau) })).sort((a, b) => a.d - b.d)[0];
      x.aktiv = nah.d <= 0.8 || x.toene.length >= MEHR ? nah.i : x.toene.length;
    },
    taste(e, x, k) {
      var t = x.ton,
        seite = k.key === 'ArrowRight' ? 1 : k.key === 'ArrowLeft' ? x.toene.length - 1 : null;
      if (!t) return false;
      if (k.shiftKey && (k.key === 'ArrowUp' || k.key === 'ArrowDown')) e.oktaviere(x, k.key === 'ArrowUp' ? 1 : -1);
      else if (k.key === '+' && x.toene.length < MEHR) {
        var o = Math.max(...x.toene.map(y => y.s));
        x.aktiv = x.toene.length;
        x.ton = { s: e.system.grenze(o + 2), v: 0 };
        e.nachTaste(x);
      } else if (seite !== null) {
        x.aktiv = (x.aktiv + seite) % x.toene.length;
        e.oeffne(x);
      } else return false;
      k.preventDefault();
      return true;
    },
    // Zwei Spalten: Vorzeichen und Löschen, daneben die Oktave
    spalte(p) {
      p.classList.add('seitlich');
      return p.appendChild(document.createElement('div'));
    },
    ergaenzeAuswahl(e, x, p, spalte) {
      var w = spalte.appendChild(document.createElement('button'));
      w.type = 'button';
      w.textContent = '✕';
      w.setAttribute('aria-label', 'Diesen Ton löschen');
      w.addEventListener('click', () => {
        x.ton = null;
        e.schliesse();
        e.geaendert(x);
        x.g.focus();
      });
      var okt = p.appendChild(document.createElement('div'));
      okt.className = 'oktave';
      [1, -1].forEach(d => {
        var b = okt.appendChild(document.createElement('button'));
        b.type = 'button';
        b.dataset.d = d;
        b.innerHTML = QLEF.zeichen(d > 0 ? 'hoch' : 'runter');
        b.title = d > 0 ? 'Eine Oktave höher' : 'Eine Oktave tiefer';
        b.setAttribute('aria-label', b.title);
        b.addEventListener('click', () => e.oktaviere(x, d));
      });
    },
    // Rechts neben dem Akkord, damit Platz für den nächsten Ton ist, hinter den Halbtonschritten. Nur wenn sie dort die Töne verdecken würde, kommt die Auswahl nach links
    lege(e, x, p, oben) {
      var b = e.svg.clientWidth || e.breite,
        T = e.sortiert(x),
        rand = x.mitte + A * (T.some((t, i) => i && t.s - T[i - 1].s === 1) ? 2 : 0.7), // Sekunden stehen versetzt
        // Zwischen engen Plätzen stehen die Pfeile unter den Vorzeichen, damit der Nachbar frei bleibt
        eng = e.plaetze.length > 1 && (e.platz / e.breite) * b < 125,
        weit = eng ? 42 : 82,
        neben = A * 2.2 + (e.hilft('intervalle') ? 16 : 0),
        links = (rand / e.breite) * b > b - weit;
      p.classList.toggle('eng', eng);
      p.style.transform = links ? 'translate(-100%,-50%)' : '';
      p.style.left = links
        ? 'max(' + ((x.mitte - A * 2.2) / e.breite) * 100 + '%,' + (weit + 10) + 'px)'
        : 'min(' + ((x.mitte + neben) / e.breite) * 100 + '%,calc(100% - ' + weit + 'px))';
      p.style.top = oben(e.system.hoehe(x.ton.s));
    },
    // Lage und Verdopplungen sind frei, es zählen die Tonnamen
    regel(e) {
      var k = e.erlaubt[0],
        f = [],
        offen = [];
      k.akkorde.forEach((a, i) => {
        var T = e.plaetze[i].toene,
          N = T.map(name);
        f.push(...T.filter((t, j) => a.toene.indexOf(N[j]) < 0));
        if (a.toene.some(n => N.indexOf(n) < 0)) offen.push(i + 1);
      });
      return e.ergebnis(
        f,
        [
          offen.length &&
            'Es fehlt noch etwas in Akkord ' +
              (offen.length > 1 ? offen.slice(0, -1).join(', ') + ' und ' : '') +
              offen[offen.length - 1] +
              '.',
        ],
        k,
      );
    },
  });
  var ARTEN = { tonleiter: TONLEITER, tonvorrat: TONVORRAT, akkord: AKKORD };

  QLEF.typ(
    'qlef-eintragen',
    'Töne eintragen',
    class extends QLEF.Aufgabe {
      get standard() {
        return ['checken', 'fehler-markieren'];
      }
      // Wörter aus aufgabe. Nacheinander geht nur der Tonvorrat, erst ganz, dann reduziert. Sonst zählt das erste bekannte Wort
      get aufgaben() {
        var l = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(w => AUFGABEN.indexOf(w) >= 0),
          beide = [GANZ, REDUZIERT];
        return beide.every(w => l.indexOf(w) >= 0) ? beide : [l[0] || 'tonleiter'];
      }
      // tonleiter, tonvorrat (ganz oder reduziert) oder akkord
      get aufgabe() {
        return this.aufgaben[0] === REDUZIERT ? GANZ : this.aufgaben[0];
      }
      get aufgabenart() {
        return ARTEN[this.aufgabe];
      }
      warne() {
        var l = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(Boolean),
          fremd = l.filter(w => AUFGABEN.indexOf(w) < 0),
          uebrig = l.filter(w => AUFGABEN.indexOf(w) >= 0 && this.aufgaben.indexOf(w) < 0);
        if (fremd.length)
          console.warn('qlef-eintragen: aufgabe kennt „' + fremd.join(' ') + '“ nicht, nur ' + AUFGABEN.join(', '));
        if (uebrig.length)
          console.warn(
            'qlef-eintragen: aufgabe verbindet nur „tonvorrat tonvorrat-reduziert“. Es gilt „' +
              this.aufgaben.join(' ') +
              '“, nicht „' +
              uebrig.join(' ') +
              '“',
          );
      }
      get system() {
        var w = (this.wert('notenzeile') || '').toLowerCase(),
          bass = /bass/.test(w);
        return SYSTEME[bass ? (/violine/.test(w) ? 'klavier' : 'bass') : 'violine'];
      }
      get alleLagen() {
        return this.aufgaben[0] === GANZ;
      }
      // Erst alle Tonhöhen, dann reduzieren
      get inSchritten() {
        return this.aufgaben.length > 1;
      }
      get unteraufgabe() {
        return this.inSchritten ? this.aufgaben[this.reduziert ? 1 : 0] : undefined;
      }
      // Wörter aus hilfe. Ohne passenden Wert gelten bei der Tonleiter die Schritte, beim Akkord die Intervalle. Der Tonvorrat hat keine.
      get hilfen() {
        var h = this.wert('hilfe');
        if (h === null) return [];
        var w = h
          .toLowerCase()
          .split(/[\s,]+/)
          .filter(Boolean);
        if (w.indexOf('merksatz+') >= 0) w.push('merksatz');
        return this.aufgabenart.hilfen(w);
      }
      hilft(wort) {
        return this.hilfen.indexOf(wort) >= 0;
      }
      // Platz neben den Noten für die Hilfe
      get anbau() {
        return this.aufgabenart.anbau(this);
      }
      aufbau() {
        var w = this.shadowRoot,
          stil = document.createElement('style');
        stil.textContent = STIL;
        w.prepend(stil);
        this.eintrag = document.createElement('div');
        this.eintrag.className = 'eintrag';
        this.leiste.after(this.eintrag);
        this.hilfezeichen = new QLEF.Eintragehilfe(this, { linie: A, links: LINKS });
        this.pruefung = new QLEF.Pruefung(
          this,
          () => this.regel(),
          richtig => this.gecheckt(richtig),
        );
        this.pruefknopf = this.pruefung.legeKnopf();
        this.pruefknopf.hidden = true;
        this.warne();
        if (this.inSchritten)
          this.teile = new QLEF.Unteraufgaben(this, ['Alle Tonhöhen', 'Reduzieren: jeden Ton einmal markieren']);
        this.hilfeknopf = this.legeHilfe(this.hilfen, () => {
          this.geloest = false;
          this.zeigeHilfe();
          this.markiereEingabe();
        });
        if (this.hilfeknopf) this.hilfeknopf.hidden = true;
        // Eigene Zeile, weil über den Noten des Stücks schon ein Play-Knopf stehen kann
        var z = (this.eingabekopf = this.kopfzeile());
        z.hidden = true;
        this.eintrag.before(z);
        if (this.ist('abspielen')) {
          var k = this.playknopf(
            'Eingabe abspielen',
            () => {
              var l = this.plaetze.filter(x => x.ton),
                M = l.filter(x => x.marke),
                D = this.aufgabenart.dauer,
                aktiv = k.classList.contains('an');
              this.stoppe();
              if (aktiv || !l.length) return;
              if (M.length) l = M.sort((a, b) => a.mitte - b.mitte);
              this.markiereEingabe();
              this.spiele(
                [].concat.apply(
                  [],
                  l.map((x, i) => x.toene.map(t => ({ m: midi(t), t: i * D, d: D, system: 0, kopf: x.g }))),
                ),
                () => k.zeige(false),
                this.eintrag,
              );
              k.zeige(this.spieler.laeuft);
            },
            z,
          );
        }
        var alles = this.zurueckknopf(
          'Alles löschen',
          () => {
            this.schliesse();
            this.jetzt = null;
            this.reduziere(false);
            this.plaetze.forEach(x => {
              x.toene = [];
              x.aktiv = 0;
              this.male(x);
            });
            this.geloest = false;
            this.pruefung.vergiss();
            this.zeigeHilfe();
            this.markiereEingabe();
            this.meldeEingabe();
          },
          z,
        );
        var letzter = (this.letzterknopf = QLEF.knoepfe.letzter('Letzten Ton löschen', () => {
          var x = this.plaetze.filter(x => x.ton).pop();
          if (x) {
            x.aktiv = x.toene.length - 1;
            x.ton = null;
            this.schliesse();
            this.geaendert(x);
          }
        }));
        alles.before(letzter);
      }
      ordneKlaviaturen() {
        super.ordneKlaviaturen();
        if (this.eigeneKlaviatur) this.eingabekopf.style.marginTop = 'calc(48px - 5%)';
      } // Platz für die Vorzeichen über hohen Tönen, zusammen mit der Zeile der Knöpfe
      // Ohne Stück gibt es nur etwas abzuspielen, wenn eins geöffnet werden kann
      get mitStueck() {
        return this.hasAttribute('src') || !!this.querySelector('script[type="application/xml"]');
      }
      get auftrag() {
        return this.aufgabenart.auftrag(this);
      }
      get angabenzeile() {
        return this.mitStueck ? this.kopf : this.eingabekopf;
      }
      spielknopf() {
        var da = () => {
          super.spielknopf();
        };
        // Beim Einlesen der Seite ist das XML noch nicht da
        if (document.readyState === 'loading')
          document.addEventListener('DOMContentLoaded', () => {
            if (this.mitStueck || this.ist('hochladen')) da();
          });
        else if (this.mitStueck || this.ist('hochladen')) da();
      }
      hole() {
        if (this.mitStueck) return super.hole();
        // Nur zum Hochladen gedacht: Die Zeile kommt mit dem Stück
        if (this.ist('hochladen') && !this.hasAttribute('gesucht')) return;
        this.merken.beginne();
        this.bereite();
        this.zeigeLoesung();
      }
      disconnectedCallback() {
        super.disconnectedCallback();
        this.schliesse();
      }
      // Neu gezeichnet wird auch beim Drehen des iPads, dabei bleibt die Eingabe stehen
      gezeichnet() {
        if (this.fuer !== this.osmd) {
          this.fuer = this.osmd;
          this.bereite();
        }
      }

      // ---------- Lösung ----------
      vorschlag() {
        return this.aufgabenart.vorschlag(this, () => super.vorschlag());
      }
      // Zum Aufklappen stehen auch bei einem Namen die Töne da
      get loesung() {
        var l = super.loesung,
          k = this.getAttribute('gesucht') && !this.wert('loesung') && !this.hochgeladen && this.moegliche()[0];
        if (this.inSchritten && l.text && !this.wert('loesung')) return this.loesungInSchritten(l);
        if (!k || k.fehler) return l;
        return Object.assign({}, l, {
          text: this.aufgabenart.text(k),
        });
      }
      loesungInSchritten(l) {
        var k = this.moegliche()[0];
        if (!k || k.fehler) return l;
        var kurz = k.toene.map(name).filter((n, i, N) => N.indexOf(n) === i);
        return Object.assign({}, l, {
          text: 'Alle Tonhöhen: ' + k.toene.map(nameMitLage).join(' ') + '. Reduziert: ' + kurz.join(' '),
        });
      }
      // Erlaubte Lösungen, die beste zuerst
      moegliche() {
        var art = this.aufgabenart,
          l = this.gesucht;
        return l.art === 'lehrkraft' ? [art.lies(l.text, this)] : art.moegliche(this);
      }

      // ---------- Notenzeile ----------
      bereite() {
        var M = this.moegliche(),
          fehler = M[0] && M[0].fehler;
        this.erlaubt = fehler ? [] : M;
        this.plaetze = [];
        this.jetzt = null;
        this.zug = null;
        this.geloest = false;
        this.pruefung.vergiss();
        this.pruefknopf.hidden = !this.leistet && (!(this.teile || this.ist('checken')) || !this.erlaubt.length);
        this.reduziere(false);
        if (fehler) this.melde(fehler);
        // Doppelte Vorzeichen stehen nur zur Wahl, wenn die Lösung sie braucht
        var vor = [].concat.apply(
          [],
          this.erlaubt.map(x => x.toene.map(t => t.v)),
        );
        this.reihe = [].concat(vor.indexOf(2) >= 0 ? 2 : [], 1, 0, -1, vor.indexOf(-2) >= 0 ? -2 : []);
        return QLEF.glyphen().then(
          G => {
            this.G = G;
            var k = this.erlaubt[0],
              p = parseInt(this.getAttribute('slots')) || 0;
            this.baue(k ? this.aufgabenart.plaetze(k, p) : Math.max(1, p || this.aufgabenart.anzahl));
          },
          e => {
            console.error('Notenzeile:', e);
            this.melde('Die Notenzeile lässt sich nicht zeichnen.');
          },
        );
      }
      baue(zahl) {
        this.breite = this.schmal
          ? LINKS + 200 + this.anbau
          : Math.max(760, LINKS + zahl * (this.aufgabenart.platzbreite + this.anbau));
        if (this.schmal) this.style.width = this.breite * 1.05 + 'px';
        this.platz = (this.breite - LINKS) / zahl;
        this.schliesse();
        this.eintrag.textContent = '';
        var akkorde = (!this.ist('gesucht-verdeckt') && this.erlaubt[0] && this.erlaubt[0].akkorde) || [];
        this.oben = akkorde.length ? 26 : 0;
        var svg = (this.svg = neu('svg', { role: 'group', 'aria-label': 'Notenzeile zum Eintragen' }, this.eintrag));
        var Z = this.system;
        Z.zeilen.forEach(z => {
          [0, 2, 4, 6, 8].forEach(s => this.linie(0, this.breite, z[1] + s, svg));
          this.zeichen(z[0], 6, Z.hoehe(z[1]), svg);
        });
        if (Z.zeilen[1])
          neu(
            'path',
            { 'class': 'linie', d: 'M1 ' + Z.hoehe(Z.zeilen[0][1] + 8) + 'V' + Z.hoehe(Z.zeilen[1][1]) },
            svg,
          );
        this.plaetze = Array.from({ length: zahl }, (_, i) => {
          // toene sind die Töne am Platz, ton ist der gerade bearbeitete. Nur ein Akkord hat mehrere.
          var x = {
            i: i,
            toene: [],
            aktiv: 0,
            get ton() {
              return this.toene[this.aktiv] || null;
            },
            set ton(t) {
              if (t) this.toene[this.aktiv] = t;
              else {
                this.toene.splice(this.aktiv, 1);
                this.aktiv = Math.max(0, this.toene.length - 1);
              }
            },
            mitte: this.mitte(i),
            gesucht: akkorde[i] && akkorde[i].name,
            g: neu('g', { tabindex: 0, role: 'button' }, svg),
          };
          x.g.addEventListener('keydown', e => this.taste(e, x));
          if (x.gesucht)
            neu('text', { 'class': 'gesucht', 'aria-hidden': true, x: x.mitte, y: 4 }, svg).textContent = x.gesucht;
          this.male(x);
          return x;
        });
        this.zeigeHilfe();
        this.ziehen(svg);
        this.eingabekopf.hidden = !!this.schmal;
        if (this.hilfeknopf) this.hilfeknopf.hidden = false;
        this.merken.stelleHer();
        if (this.vorgabe) this.belege(...this.vorgabe);
        this.gibFrei();
      }
      // Erst wenn die eigene Notenzeile steht, nicht schon mit den Noten des Stücks
      gibFrei() {
        if (this.plaetze && this.plaetze.length) super.gibFrei();
      }
      belege(toene, vorzeichen) {
        this.vorgabe = [toene, vorzeichen];
        if (!this.plaetze || !this.plaetze.length) return; // baue() holt es nach
        var x = this.plaetze[0];
        this.schliesse();
        this.reihe = [2, 1, 0, -1, -2].filter(v => Math.abs(v) < 2 || vorzeichen.indexOf(v) >= 0);
        this.zug = this.jetzt = null;
        x.aktiv = 0;
        x.toene = toene.map(t => ({ s: t[0], v: t[1] }));
        this.male(x);
        this.zeigeHilfe();
      }
      mitte(i) {
        return LINKS + this.platz * (i + 0.5) - this.anbau / 2;
      }
      // Gesuchte Akkorde bekommen über der Notenzeile eine eigene Zeile, darunter bleiben alle Höhen gleich
      setzeHoehe(h) {
        this.svg.setAttribute('viewBox', '0 ' + -this.oben + ' ' + this.breite + ' ' + (this.oben + h));
      }
      linie(x0, x1, s, g) {
        neu('path', { 'class': 'linie', d: 'M' + x0 + ' ' + this.system.hoehe(s) + 'H' + x1 }, g);
      }
      // Hilfslinien unter oder über der Zeile, in der der Ton steht
      hilfslinien(x0, x1, ton, g) {
        var unten = this.system.linie(ton);
        for (var s = unten - 2; s >= ton; s -= 2) this.linie(x0, x1, s, g);
        for (s = unten + 10; s <= ton; s += 2) this.linie(x0, x1, s, g);
      }
      zeichen(n, x, y, g, klein) {
        var q = this.G[n],
          k = (A / this.G.abstand) * (klein || 1);
        neu(
          'path',
          { d: q.d, transform: 'translate(' + x + ' ' + y + ') scale(' + k + ') translate(' + -q.x + ' ' + -q.y + ')' },
          g,
        );
        return q.b * k;
      }
      male(x) {
        var g = x.g,
          T = this.sortiert(x),
          k = A / this.G.abstand,
          b = this.G.kopf.b * k,
          spalten = [],
          feld = this.amZiel ? this.amZiel.platz : this.platz,
          marke = x.marke && !this.amZiel,
          falsch = this.pruefung.falsch,
          rot = T.some(t => falsch.has(t));
        g.textContent = '';
        neu(
          'rect',
          {
            'class': 'flaeche',
            x: x.mitte + this.anbau / 2 - feld / 2 + 2,
            y: 2,
            width: feld - 4,
            height: this.system.H - 4,
          },
          g,
        );
        if (this.reduziert && x.ton && !this.amZiel) g.setAttribute('aria-pressed', !!x.marke);
        else g.removeAttribute('aria-pressed');
        g.setAttribute(
          'aria-label',
          this.aufgabenart.wort +
            ' ' +
            (x.i + 1) +
            (x.gesucht ? ', gesucht ' + x.gesucht : '') +
            ': ' +
            (T.map(t => name(t)).join(' ') || 'leer') +
            (rot ? ', stimmt noch nicht' : ''),
        );
        T.forEach((t, i) => {
          // Köpfe im Sekundabstand stehen nebeneinander
          t.neben = i && t.s - T[i - 1].s < 2 && !T[i - 1].neben;
          var m = x.mitte + (t.neben ? b * 0.95 : 0),
            art = falsch.has(t) ? 'falsch' : marke ? 'eigen' : '',
            h = neu('g', { 'class': art }, g);
          this.hilfslinien(m - b, m + b, t.s, h);
          this.zeichen('kopf', m - b / 2, this.system.hoehe(t.s), h);
          if (marke) this.ring(m, this.system.hoehe(t.s), b, art === 'falsch', h);
          t.g = h;
        });
        // Vorzeichen von oben nach unten, bei wenig Abstand eine Spalte weiter links
        T.slice()
          .reverse()
          .forEach(t => {
            if (!t.v) return;
            var c = 0,
              z = t.v > 0 ? '♯' : '♭';
            while (spalten[c] !== undefined && spalten[c] - t.s < 6) c++;
            spalten[c] = t.s;
            for (var i = 0, l = x.mitte - b / 2 - 4 - c * (this.G['♯'].b * k + 3); i < Math.abs(t.v); i++) {
              l -= this.G[z].b * k;
              this.zeichen(z, l, this.system.hoehe(t.s), t.g);
            }
          });
        var n = neu('text', { x: x.mitte, y: this.system.H - 8, 'class': T.length ? 'name' : 'nummer' }, g);
        if (!T.length && !this.schmal) n.textContent = x.i + 1;
        T.forEach((t, i) => {
          var q = neu('tspan', { 'class': falsch.has(t) ? 'falsch' : marke ? 'eigen' : '' }, n);
          q.textContent = (i ? '\u00a0' : '') + name(t);
        });
        this.zeigeBearbeitet();
      }
      ring(x, y, b, rot, g) {
        if (rot)
          neu('rect', { 'class': 'ring rot', x: x - b * 0.85, y: y - b * 0.7, width: b * 1.7, height: b * 1.4 }, g);
        else neu('ellipse', { 'class': 'ring', cx: x, cy: y, rx: b * 0.85, ry: b * 0.7 }, g);
      }
      // Solange die Auswahl offen ist, bleibt ihr Ton markiert, im Akkord nur dieser eine
      zeigeBearbeitet() {
        var ton = this.wahl && this.wahl.x.ton;
        this.plaetze.forEach(x => x.toene.forEach(t => t.g && t.g.classList.toggle('bearbeitet', t === ton)));
      }
      // Ein Ton pro Platz, beim Akkord eine Liste von unten nach oben, beim Reduzieren nur die markierten
      get eingabe() {
        var voll = t => name(t) + Math.floor(t.s / 7);
        return this.plaetze.map(x =>
          !x.toene.length || (this.reduziert && !x.marke) ? null : this.aufgabenart.eingabe(this.sortiert(x), voll),
        );
      }
      // Je Platz eine Liste der Töne als [Stufe, Vorzeichen]
      // Beim Reduzieren dazu, welche Plätze markiert sind
      get sicherung() {
        var l = this.plaetze.map(x => x.toene.map(t => [t.s, t.v]));
        if (this.reduziert) return { toene: l, marken: this.plaetze.map(x => !!x.marke) };
        return this.plaetze.some(x => x.ton) ? l : null;
      }
      stelleHer(s) {
        var l = s.toene || s;
        this.reduziere(!!s.marken);
        this.plaetze.forEach((x, i) => {
          x.toene = l[i].map(t => ({ s: t[0], v: t[1] }));
          x.marke = !!s.marken && s.marken[i];
          this.male(x);
        });
        this.zeigeHilfe();
        if (this.eigeneKlaviatur) this.markiereEingabe();
      }
      // Wer einen Ton ändert, löscht damit dessen rote Farbe
      geaendert(x) {
        this.jetzt = x;
        if (x.ton) this.pruefung.falsch.delete(x.ton);
        else this.schliesse();
        this.geloest = false;
        this.pruefung.oeffne();
        this.male(x);
        this.zeigeHilfe();
        this.markiereEingabe();
        // Beim Ziehen erst nach dem Loslassen melden
        if (this.zug) this.zug.geaendert = true;
        else this.meldeEingabe();
      }

      // ---------- Reduzieren ----------
      // Die Töne stehen dann fest. Antippen markiert, noch einmal antippen löscht die Markierung, wie in qlef-markieren.
      reduziere(an) {
        this.reduziert = an;
        this.amZiel = null;
        this.plaetze.forEach(x => {
          x.marke = false;
          x.mitte = this.mitte(x.i);
          x.g.style.display = '';
        });
        this.letzterknopf.hidden = an;
        if (this.teile) this.teile.zeige(an ? 1 : 0);
      }
      // Am Ziel bleiben nur die markierten Töne, nach Höhe geordnet und gleichmäßig verteilt. amZiel: {platz}, sonst null
      zeigeReduziert() {
        if (this.amZiel) return;
        var da = this.plaetze.filter(x => x.marke).sort((a, b) => midi(a.ton) - midi(b.ton)),
          platz = (this.breite - LINKS) / da.length,
          ruhig = QLEF.ruhig() || this.merken.holt,
          ziel = (this.amZiel = { platz: platz });
        this.plaetze.forEach(x => {
          var i = da.indexOf(x),
            weg = () => this.amZiel === ziel && (x.g.style.display = 'none'),
            alt = x.mitte;
          if (i < 0) {
            if (ruhig) weg();
            else
              x.g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'both' }).onfinish = e => {
                weg();
                e.target.cancel();
              };
            return;
          }
          x.mitte = LINKS + platz * (i + 0.5);
          if (!ruhig)
            x.g.animate([{ transform: 'translateX(' + (alt - x.mitte) + 'px)' }, { transform: 'none' }], {
              delay: 400,
              duration: 700,
              easing: 'ease-in-out',
              fill: 'backwards',
            });
        });
      }
      markiereTon(x) {
        if (!x || !x.ton) return;
        if (this.amZiel) return this.anschlagen(x);
        x.marke = !x.marke;
        this.pruefung.vergiss();
        this.teile.zeige(1);
        this.plaetze.forEach(y => this.male(y));
        this.markiereEingabe();
        this.anschlagen(x);
        this.meldeEingabe();
      }

      // ---------- Eingabe ----------
      // Vorzeichen über dem Ton, so schmal wie ein Platz, damit die Nachbarn frei bleiben. Beim Akkord daneben, damit Platz für den nächsten Ton ist.
      oeffne(x) {
        if (!this.wahl || this.wahl.x !== x) {
          this.schliesse();
          var p = document.createElement('div');
          p.className = 'vorzeichen';
          p.setAttribute('role', 'group');
          p.setAttribute('aria-label', 'Vorzeichen für Ton ' + (x.i + 1));
          var spalte = this.aufgabenart.spalte(p);
          this.reihe.forEach(v => {
            var b = spalte.appendChild(document.createElement('button'));
            b.type = 'button';
            b.dataset.v = v;
            b.textContent = v ? (v > 0 ? '♯' : '♭').repeat(Math.abs(v)) : '♮';
            b.setAttribute(
              'aria-label',
              { 2: 'Doppelkreuz', 1: 'Kreuz', 0: 'Auflösezeichen, kein Vorzeichen', '-1': 'B', '-2': 'Doppel-B' }[v],
            );
            b.addEventListener('click', () => {
              x.ton.v = v;
              this.geaendert(x);
              this.oeffne(x);
              this.anschlagen(x);
            });
          });
          this.aufgabenart.ergaenzeAuswahl(this, x, p, spalte);
          p.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
              e.stopPropagation(); // schließt nur die Vorzeichen, nicht auch ein Popover darum
              this.schliesse();
              x.g.focus();
            }
          });
          var weg = e => {
            if (e.composedPath().indexOf(this.eintrag) < 0) this.schliesse();
          };
          document.addEventListener('pointerdown', weg, true);
          this.wahl = { x: x, p: p, zu: () => document.removeEventListener('pointerdown', weg, true) };
          this.eintrag.appendChild(p);
        }
        this.zeigeBearbeitet();
        var p = this.wahl.p;
        p.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === x.ton.v));
        p.querySelectorAll('[data-d]').forEach(b => (b.disabled = !this.oktaveFrei(x, +b.dataset.d)));
        // Prozent statt Pixel, damit es auch beim Drehen des iPads über dem Ton bleibt
        var hoch = +this.svg.getAttribute('viewBox').split(' ')[3],
          oben = y => 'calc(10px + (100% - 10px)*' + (y + this.oben) / hoch + ')';
        this.aufgabenart.lege(this, x, p, oben);
      }
      // Den aktiven Ton um eine Oktave versetzen. Das geht nur im Umfang der Notenzeile und wenn dort noch keiner steht
      oktaveFrei(x, d) {
        var s = x.ton.s + 7 * d;
        return s === this.system.grenze(s) && !x.toene.some(t => t.s === s);
      }
      oktaviere(x, d) {
        if (!this.oktaveFrei(x, d)) return;
        x.ton = { s: x.ton.s + 7 * d, v: x.ton.v };
        this.geaendert(x);
        this.anschlagen(x);
        this.oeffne(x);
        // Ein ausgegrauter Knopf verliert den Fokus, dann den anderen nehmen
        var b = this.wahl.p.querySelector('[data-d="' + d + '"]');
        if (b.disabled && this.shadowRoot.activeElement !== x.g)
          this.wahl.p.querySelector('[data-d]:not(:disabled)')?.focus();
      }
      schliesse() {
        if (this.wahl) {
          this.wahl.zu();
          this.wahl.p.remove();
          this.wahl = null;
          this.zeigeBearbeitet();
        }
      }
      taste(e, x) {
        var d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0,
          t = x.ton;
        if (this.reduziert) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          return this.markiereTon(x);
        }
        if (this.aufgabenart.taste(this, x, e)) return;
        if (d) x.ton = { s: t ? this.system.grenze(t.s + d) : this.system.start, v: 0 };
        else if ((e.key === 'Enter' || e.key === ' ') && t) {
          e.preventDefault();
          this.jetzt = x;
          this.markiereEingabe();
          this.anschlagen(x);
          this.oeffne(x);
          return this.wahl.p.querySelector('[aria-pressed=true]').focus();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && t) x.ton = null;
        else return;
        e.preventDefault();
        this.nachTaste(x);
      }
      nachTaste(x) {
        this.geaendert(x);
        if (x.ton) {
          this.anschlagen(x);
          if (this.wahl) this.oeffne(x);
        }
      }
      ziehen(svg) {
        // Platz und Stufe unter dem Finger
        var stelle = e => {
          var r = svg.getBoundingClientRect(),
            f = this.breite / r.width,
            genau = this.system.stufe((e.clientY - r.top) * f - this.oben);
          return {
            x: this.amZiel
              ? this.plaetze.filter(
                  x => x.marke && Math.abs((e.clientX - r.left) * f - x.mitte) < this.amZiel.platz / 2,
                )[0]
              : this.plaetze[Math.floor(((e.clientX - r.left) * f - LINKS) / this.platz)],
            genau: genau,
            s: this.system.grenze(Math.round(genau)),
          };
        };
        svg.addEventListener('pointerdown', e => {
          var p = stelle(e),
            x = p.x;
          if (!x || e.button || this.zug || e.target.closest('.schritte')) return;
          e.preventDefault();
          if (this.reduziert) return this.markiereTon(x);
          svg.setPointerCapture(e.pointerId);
          this.jetzt = x;
          this.aufgabenart.waehle(x, p.genau);
          // Nur auf einem leeren Platz entsteht ein Ton. Einer, der schon da ist, klingt beim Antippen und bewegt sich erst beim Ziehen.
          var leer = !x.ton;
          if (leer) x.ton = { s: p.s, v: 0 };
          this.zug = { x: x, finger: e.pointerId, y: e.clientY, von: p.s, s: x.ton.s, bewegt: false, geaendert: false };
          if (leer) this.geaendert(x);
        });
        svg.addEventListener('pointermove', e => {
          var z = this.zug;
          if (!z || z.finger !== e.pointerId) return;
          if (Math.abs(e.clientY - z.y) > 6) z.bewegt = true;
          if (!z.bewegt) return;
          var s = this.system.grenze(z.s + stelle(e).s - z.von);
          if (s !== z.x.ton.s) {
            z.x.ton = { s: s, v: 0 };
            this.geaendert(z.x);
            this.oeffne(z.x);
          }
        });
        svg.addEventListener('pointerup', e => {
          var z = this.zug;
          if (!z || z.finger !== e.pointerId) return;
          this.zug = null;
          this.markiereEingabe();
          this.oeffne(z.x);
          this.anschlagen(z.x);
          if (z.geaendert) this.meldeEingabe();
        });
        svg.addEventListener('pointercancel', () => {
          var z = this.zug;
          this.zug = null;
          if (z && z.geaendert) this.meldeEingabe();
        });
      }

      // ---------- Klang und Klaviatur ----------
      anschlagen(x) {
        // Ohne kopf: Hier leuchtet nur die Klaviatur, denn in den Noten zeigt die Farbe den bearbeiteten Ton
        this.schlageAn(x.toene.map(t => ({ m: midi(t) })));
      }
      leuchte(l) {
        this.eintrag.querySelectorAll('.klingt').forEach(g => g.classList.remove('klingt'));
        super.leuchte(l.filter(x => x.kopf));
      }
      // Die Klaviatur zeigt die eingetragenen Töne in ihrer Schreibweise
      // Die eigene Klaviatur bleibt auch bei Berührung des Stücks bei der Eingabe, sonst verriete sie die Töne
      markiere() {
        if (this.eigeneKlaviatur) this.markiereEingabe();
        else super.markiere();
      }
      markiereEingabe() {
        var allein = this.aufgabenart.allein(this);
        var da = {},
          l = [];
        (allein ? [allein] : this.plaetze.filter(x => !this.reduziert || x.marke)).forEach(x =>
          x.toene.forEach(t => {
            var m = midi(t);
            if (!da[m]) {
              da[m] = 1;
              l.push({ midi: m, name: name(t) });
            }
          }),
        );
        QLEF.sende(this, 'qlef-highlight', {
          notes: l,
          paths: allein ? this.hilfezeichen.wegAufTasten(this.sortiert(allein)) : null,
          steps: this.aufgabenart.schritte(this),
        });
      }
      sortiert(x) {
        return x.toene.slice().sort((a, b) => a.s - b.s || a.v - b.v);
      }

      // ---------- Prüfen ----------
      regel() {
        if (!this.erlaubt.length) return { hinweis: 'Hier ist nichts gesucht.' };
        return this.aufgabenart.regel(this);
      }
      gecheckt(richtig) {
        this.schliesse();
        // Ist alles richtig, kommt die nächste Unteraufgabe
        if (this.teile && richtig) {
          if (this.reduziert) {
            this.teile.zeige(1, true);
            this.zeigeReduziert();
          } else this.reduziere(true);
        }
        this.plaetze.forEach(x => this.male(x));
        if (!this.aufgabenart.hatHilfe) return;
        // Die Zeichen zeigen immer die Eingabe. Die der Lösung verrieten, wo der Fehler sitzt.
        this.geloest = !!this.hilfen.length && richtig;
        this.zeigeHilfe();
        // Beim Wiederherstellen bleibt die Klaviatur der Seite, wie sie ist
        if (!this.merken.holt || this.eigeneKlaviatur) this.markiereEingabe();
      }
      // f falsche Töne, maengel Sätze zu allem anderen, k die Lösung, dazu ein Satz bei Erfolg
      ergebnis(f, maengel, k, dazu) {
        var moeglich = this.gesucht.art === 'moeglich';
        return {
          falsch: f,
          maengel: [
            f.length &&
              menge(f.length, 'Ein Ton stimmt', 'Töne stimmen') +
                (moeglich ? ' nicht mit der möglichen typischen Lösung überein' : ' noch nicht') +
                ', rot markiert.',
          ].concat(maengel),
          gut:
            (moeglich
              ? 'Passt zu einer möglichen typischen Lösung' + (k.name ? ': ' + k.name : '') + '.'
              : 'Alles richtig.') + (dazu ? ' ' + dazu : ''),
          offen: moeglich && 'Passt noch nicht zur möglichen typischen Lösung.',
        };
      }
      zeigeHilfe() {
        this.aufgabenart.zeigeHilfe(this, this.hilfe || this.geloest);
      }
    },
    [
      ['checken', 'Knopf „Checken“'],
      [
        'kontext',
        'Kontext',
        [
          [null, 'Lernen'],
          ['leisten', 'Leisten: „Absenden“ statt „Checken“, ohne Rückmeldung und ohne Lösung'],
        ],
      ],
      ['gesucht-verdeckt', 'Gesuchtes nicht anzeigen, etwa für Höraufgaben'],
      [
        'notenzeile',
        'Notenzeile',
        [
          [null, 'Violinschlüssel'],
          ['bass', 'Bassschlüssel'],
          ['violine bass', 'beide, wie am Klavier'],
        ],
      ],
      ['fehler-markieren', 'Checken markiert Fehler rot und sagt, was fehlt'],
      [
        'aufgabe',
        'Eingetragen wird',
        [
          [null, 'die Tonleiter'],
          ['tonvorrat', 'der Tonvorrat, jede vorkommende Tonhöhe'],
          ['tonvorrat-reduziert', 'der Tonvorrat, jeder Ton nur einmal, Oktave egal'],
          ['tonvorrat tonvorrat-reduziert', 'erst alle Tonhöhen, dann reduzieren'],
          ['akkord', 'Akkorde'],
        ],
      ],
      [
        'hilfe',
        'Hilfe',
        [
          [null, 'keine'],
          ['intervalle', 'Akkord: Halbtonschritte'],
          ['bauplan', 'Akkord: Halbtonschritte und Bauplan'],
          ['terzen', 'Akkord: in Terzen umgeschichtet'],
          ['bauplan terzen klaviatur', 'Akkord: alles, auch auf der Klaviatur'],
          ['schritte', 'Tonleiter: Halb- und Ganztonschritte'],
          ['schritte klaviatur', 'Tonleiter: Schritte, auch auf der Klaviatur'],
          ['merksatz', 'Tonleiter: Schritte und Merksatz'],
          ['merksatz+', 'Tonleiter: Schritte und Merksatz, Unpassendes rot'],
          ['merksatz klaviatur', 'Tonleiter: Schritte und Merksatz, auch auf der Klaviatur'],
        ].reduce((l, w) => l.concat([w], w[0] ? [[w[0] + ' button', w[1] + ', erst per Button']] : []), []),
      ],
    ],
  );
})();
