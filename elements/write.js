// Aufgabentyp Eintragen: Töne in eine leere Notenzeile setzen und prüfen.
//   <qlef-eintragen gesucht="E-Moll" hilfestellung="merksatz klaviatur"></qlef-eintragen>  Tonleiter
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
//   hilfestellung  zeigt bei Tonleiter und Akkord von Anfang an eine Hilfe, mit dem Zusatz „button“ erst nach Druck auf „Hilfestellung“. Mehrere Wörter sind möglich. Tonleiter:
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
//   merksatz  eigene Wörter für hilfestellung="merksatz", sonst wählt die Engine den passenden Satz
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
    ZEILE = 17,
    MEHR = 6, // höchstens so viele Töne im Akkord
    // Zeichen für 1 bis 3 Halbtöne in einem Feld von 100 mal 20
    FORM = { 1: 'M0 0L50 20L100 0', 2: 'M0 0V17H100V0', 3: 'M0 0C0 26 100 26 100 0' },
    SPRUNG = 'M0 10H100',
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
      '.eintrag .schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.eintrag .schritt text,.eintrag .wort,.eintrag .terzen text,.eintrag .plan text{font-size:14px}.eintrag .plan text{font-weight:400}.eintrag .plan .art{font-weight:700}.eintrag .schritt .links{paint-order:stroke;stroke:var(--papier);stroke-width:5px;stroke-linejoin:round;text-anchor:start;font-size:18px}.eintrag .terzen{pointer-events:none}.eintrag .terzen path:not(.linie){fill:var(--akzent)}.eintrag .schritt .kurz{font-size:17px;font-weight:400}' +
      '.eintrag .ht path{stroke:var(--akzent);stroke-width:3}.eintrag .ht text{fill:var(--akzent)}' +
      '.eintrag .sprung path{stroke-dasharray:4 5}.eintrag .schritt path{vector-effect:non-scaling-stroke}.eintrag .schritt .feld{fill:transparent;rx:6px}.eintrag .schritt:hover .feld{fill:var(--grau-leicht)}.eintrag .schritt[aria-pressed=true] .feld{fill:var(--grau-aktiv);stroke:var(--akzent);stroke-width:2}.eintrag .schritt:focus-visible .feld{stroke:var(--akzent);stroke-width:3}' +
      // Schritt, der nicht zu seinem Wort im Merksatz passt
      '.eintrag .schritt.passt-nicht path{stroke:var(--falsch);stroke-width:3}.eintrag .schritt.passt-nicht text{fill:var(--falsch)}.eintrag .schritt.passt-nicht .kurz{font-weight:700}.eintrag .schritt.passt-nicht .feld{fill:color-mix(in srgb,var(--falsch) 13%,transparent)}.eintrag .schritt.passt-nicht:is(:hover,[aria-pressed=true]) .feld{fill:color-mix(in srgb,var(--falsch) 22%,transparent)}' +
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

  // Gesuchtes lesen. Ergebnis {name,fest,toene}, beim Akkord dazu akkorde [{name,toene}], oder {fehler}.
  // Töne gehen als Name („E-Moll“), als Liste („E F♯ G“) oder beides wie aus der Werkstatt („E-Moll: E F♯ G A H C D, gleiche Töne wie G-Dur“).
  // Mit alleLagen behalten Töne des Tonvorrats ihre Oktavzahl.
  function lies(text, aufgabe, alleLagen, Z) {
    if (aufgabe === 'akkord') {
      var A = text.split(/[\s,]+/).filter(Boolean),
        fremd = '',
        l = A.map(function (w) {
          var x = QLEF.analyse.akkord(w);
          if (!x) fremd = fremd || w;
          return x;
        });
      if (fremd || !A.length)
        return {
          fehler: '„' + (fremd || text) + '“ ist kein Akkord, den ich kenne. Gemeint sind Namen wie Em, C oder H°.',
        };
      return {
        name: '',
        akkorde: l,
        toene: [].concat.apply(
          [],
          l.map(function (x) {
            return x.toene.map(function (n) {
              var t = QLEF.analyse.ton(n);
              return { s: t.l, v: t.v };
            });
          }),
        ),
      };
    }
    var leiter = QLEF.analyse.leiter(text),
      titel = leiter ? leiter.name : (text.match(/^([^:]*):/) || [])[1] || '',
      fest = false,
      s = Z.tief - 1,
      liste = leiter ? leiter.toene.map(QLEF.analyse.ton) : QLEF.analyse.toene(text);
    if (!liste)
      return {
        fehler:
          '„' +
          text +
          '“ verstehe ich nicht. Gemeint sind Namen wie E-Moll und fis-dorisch oder Töne wie F♯, B♭ und H.',
      };
    // Eine benannte Tonleiter bekommt ihren Grundton oben dazu
    if (aufgabe === 'tonleiter' && (leiter || (titel && liste.length === 7 && new Set(liste.map(t => t.l)).size === 7)))
      liste = liste.concat(liste[0]);
    var da = {},
      toene = [];
    liste.forEach(function (t) {
      if (aufgabe === 'tonvorrat') {
        var lage = !!alleLagen && t.oktave !== null,
          x = { s: t.l + (lage ? 7 * t.oktave : 0), v: t.v, lage: lage },
          n = nameMitLage(x);
        if (!da[n]) toene.push(x);
        da[n] = 1;
        return;
      }
      if (t.oktave !== null) {
        fest = true;
        s = t.oktave * 7 + t.l;
      } else
        do s++;
        while (s % 7 !== t.l);
      toene.push({ s: s, v: t.v });
    });
    if (
      toene.some(function (x) {
        return (aufgabe !== 'tonvorrat' || x.lage) && (x.s < Z.tief || x.s > Z.hoch);
      })
    )
      return { fehler: 'Das Gesuchte passt nicht in die Notenzeile, sie reicht von ' + umfang(Z) + '.' };
    return { name: titel, fest: fest, toene: toene };
  }

  function abstaende(L) {
    return L.slice(1).map(function (x, i) {
      return midi(x) - midi(L[i]);
    });
  }

  QLEF.typ(
    'qlef-eintragen',
    'Töne eintragen',
    class extends QLEF.Aufgabe {
      get standard() {
        return ['checken', 'fehler-markieren'];
      }
      // Wörter aus aufgabe. Nacheinander geht nur der Tonvorrat, erst ganz, dann reduziert. Sonst zählt das erste bekannte Wort
      get worte() {
        var l = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(w => AUFGABEN.indexOf(w) >= 0),
          beide = [GANZ, REDUZIERT];
        return beide.every(w => l.indexOf(w) >= 0) ? beide : [l[0] || 'tonleiter'];
      }
      // tonleiter, tonvorrat (ganz oder reduziert) oder akkord
      get aufgabe() {
        return this.worte[0] === REDUZIERT ? GANZ : this.worte[0];
      }
      warne() {
        var l = (this.getAttribute('aufgabe') || '')
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(Boolean),
          fremd = l.filter(w => AUFGABEN.indexOf(w) < 0),
          uebrig = l.filter(w => AUFGABEN.indexOf(w) >= 0 && this.worte.indexOf(w) < 0);
        if (fremd.length)
          console.warn('qlef-eintragen: aufgabe kennt „' + fremd.join(' ') + '“ nicht, nur ' + AUFGABEN.join(', '));
        if (uebrig.length)
          console.warn(
            'qlef-eintragen: aufgabe verbindet nur „tonvorrat tonvorrat-reduziert“. Es gilt „' +
              this.worte.join(' ') +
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
        return this.worte[0] === GANZ;
      }
      // Erst alle Tonhöhen, dann reduzieren
      get inSchritten() {
        return this.worte.length > 1;
      }
      get unteraufgabe() {
        return this.inSchritten ? this.worte[this.reduziert ? 1 : 0] : undefined;
      }
      // Wörter aus hilfestellung. Ohne passenden Wert gelten bei der Tonleiter die Schritte, beim Akkord die Intervalle. Der Tonvorrat hat keine.
      get hilfen() {
        var h = this.wert('hilfestellung');
        if (h === null || this.aufgabe === 'tonvorrat') return [];
        var w = h
          .toLowerCase()
          .split(/[\s,]+/)
          .filter(Boolean);
        if (w.indexOf('merksatz+') >= 0) w.push('merksatz');
        return this.aufgabe === 'tonleiter'
          ? w.concat('schritte')
          : w.indexOf('terzen') < 0 || w.indexOf('bauplan') >= 0
            ? w.concat('intervalle')
            : w;
      }
      hilft(wort) {
        return this.hilfen.indexOf(wort) >= 0;
      }
      // Platz rechts vom Akkord für Intervalle und umgeschichtete Töne
      get anbau() {
        // Im Popover mehr, damit auch die Auswahl daneben passt
        return this.aufgabe !== 'akkord'
          ? 0
          : (this.hilft('intervalle') ? (this.schmal ? 50 : 30) : 0) + (this.hilft('terzen') ? 90 : 0);
      }
      aufbau() {
        var w = this.shadowRoot,
          stil = document.createElement('style');
        stil.textContent = STIL;
        w.prepend(stil);
        this.eintrag = document.createElement('div');
        this.eintrag.className = 'eintrag';
        this.leiste.after(this.eintrag);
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
                D = this.aufgabe === 'akkord' ? 1 / 2 : 1 / 4,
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
      // Akkorde stehen über ihrem Platz, siehe baue()
      get auftrag() {
        return this.aufgabe === 'akkord' ? '' : QLEF.analyse.leiterName(this.getAttribute('gesucht'));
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
        // Tonvorrat eines Stücks sind die Töne, die vorkommen. Akkorde schlägt die Engine nicht vor.
        if (this.aufgabe === 'akkord') return '';
        if (this.aufgabe === 'tonvorrat')
          return this.toene
            .filter(x => !x.pause && !x.schlag)
            .sort((a, b) => (this.alleLagen ? a.m - b.m : QLEF.analyse.hoehe(a.name) - QLEF.analyse.hoehe(b.name)))
            .map(x => x.name + (this.alleLagen ? x.oktave : ''))
            .filter((n, i, A) => A.indexOf(n) === i)
            .join(' ');
        var k = QLEF.analyse.tonarten(this.toene, this.vorzeichen)[0];
        if (!k) return '';
        var l = k.leiter.join(' ');
        return super.vorschlag().replace(l, l + ' ' + k.leiter[0]);
      }
      // Zum Aufklappen stehen auch bei einem Namen die Töne da
      get loesung() {
        var l = super.loesung,
          k = this.getAttribute('gesucht') && !this.wert('loesung') && !this.hochgeladen && this.moegliche()[0];
        if (this.inSchritten && l.text && !this.wert('loesung')) return this.loesungInSchritten(l);
        if (!k || k.fehler) return l;
        return Object.assign({}, l, {
          text: k.akkorde
            ? k.akkorde.map(a => a.name + ': ' + a.toene.join(' ')).join(', ')
            : (k.name ? k.name + ': ' : '') + k.toene.map(nameMitLage).join(' '),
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
      // Erlaubte Lösungen, die beste zuerst. Beim automatischen Vorschlag gilt auch die Tonart mit denselben Tönen (G-Dur und E-Moll).
      moegliche() {
        var l = this.gesucht;
        if (l.art === 'lehrkraft') return [lies(l.text, this.aufgabe, this.alleLagen, this.system)];
        if (this.aufgabe !== 'tonleiter')
          return l.text ? [lies(l.text, this.aufgabe, this.alleLagen, this.system)] : [];
        var K = QLEF.analyse.tonarten(this.toene, this.vorzeichen);
        if (!K.length) return [];
        function menge(k) {
          return k.leiter.slice().sort().join();
        }
        return K.filter(k => menge(k) === menge(K[0])).map(k =>
          lies(k.name + ': ' + k.leiter.join(' '), 'tonleiter', false, this.system),
        );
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
            this.baue(
              !k
                ? Math.max(1, p || (this.aufgabe === 'akkord' ? 4 : 8))
                : k.akkorde
                  ? k.akkorde.length
                  : this.aufgabe === 'tonvorrat'
                    ? Math.max(p, k.toene.length)
                    : k.toene.length,
            );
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
          : Math.max(760, LINKS + zahl * (this.aufgabe === 'akkord' ? 130 + this.anbau : 70));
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
          (this.aufgabe === 'akkord' ? 'Akkord ' : 'Ton ') +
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
          !x.toene.length || (this.reduziert && !x.marke)
            ? null
            : this.aufgabe === 'akkord'
              ? this.sortiert(x).map(voll)
              : voll(x.toene[0]),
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
          p.className = 'vorzeichen' + (this.aufgabe === 'akkord' ? ' seitlich' : '');
          p.setAttribute('role', 'group');
          p.setAttribute('aria-label', 'Vorzeichen für Ton ' + (x.i + 1));
          // Beim Akkord zwei Spalten: Vorzeichen und Löschen, daneben die Oktave
          var spalte = this.aufgabe === 'akkord' ? p.appendChild(document.createElement('div')) : p;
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
          if (this.aufgabe === 'akkord') {
            var w = spalte.appendChild(document.createElement('button'));
            w.type = 'button';
            w.textContent = '✕';
            w.setAttribute('aria-label', 'Diesen Ton löschen');
            w.addEventListener('click', () => {
              x.ton = null;
              this.schliesse();
              this.geaendert(x);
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
              b.addEventListener('click', () => this.oktaviere(x, d));
            });
          }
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
        // Beim Akkord rechts daneben, hinter den Halbtonschritten. Nur wenn sie dort die Töne verdecken würde, kommt die Auswahl nach links
        if (this.aufgabe === 'akkord') {
          var b = this.svg.clientWidth || this.breite,
            T = this.sortiert(x),
            rand = x.mitte + A * (T.some((t, i) => i && t.s - T[i - 1].s === 1) ? 2 : 0.7), // Sekunden stehen versetzt
            // Zwischen engen Plätzen stehen die Pfeile unter den Vorzeichen, damit der Nachbar frei bleibt
            eng = this.plaetze.length > 1 && (this.platz / this.breite) * b < 125,
            weit = eng ? 42 : 82,
            neben = A * 2.2 + (this.hilft('intervalle') ? 16 : 0),
            links = (rand / this.breite) * b > b - weit;
          p.classList.toggle('eng', eng);
          p.style.transform = links ? 'translate(-100%,-50%)' : '';
          p.style.left = links
            ? 'max(' + ((x.mitte - A * 2.2) / this.breite) * 100 + '%,' + (weit + 10) + 'px)'
            : 'min(' + ((x.mitte + neben) / this.breite) * 100 + '%,calc(100% - ' + weit + 'px))';
          p.style.top = oben(this.system.hoehe(x.ton.s));
          return;
        }
        p.style.left = 'clamp(22px,' + (x.mitte / this.breite) * 100 + '%,calc(100% - 22px))';
        p.style.top = oben(this.system.hoehe(x.ton.s) - A * 1.6);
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
        if (d && e.shiftKey && t && this.aufgabe === 'akkord') {
          e.preventDefault();
          return this.oktaviere(x, d);
        }
        if (d) x.ton = { s: t ? this.system.grenze(t.s + d) : this.system.start, v: 0 };
        else if (this.aufgabe === 'akkord' && t && e.key === '+' && x.toene.length < MEHR) {
          var o = Math.max.apply(
            null,
            x.toene.map(y => y.s),
          );
          x.aktiv = x.toene.length;
          x.ton = { s: this.system.grenze(o + 2), v: 0 };
        } else if (this.aufgabe === 'akkord' && t && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          x.aktiv = (x.aktiv + (e.key === 'ArrowRight' ? 1 : x.toene.length - 1)) % x.toene.length;
          return this.oeffne(x);
        } else if ((e.key === 'Enter' || e.key === ' ') && t) {
          e.preventDefault();
          this.jetzt = x;
          this.markiereEingabe();
          this.anschlagen(x);
          this.oeffne(x);
          return this.wahl.p.querySelector('[aria-pressed=true]').focus();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && t) x.ton = null;
        else return;
        e.preventDefault();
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
          // Im Akkord den Ton unter dem Finger nehmen, sonst einen dazusetzen
          if (this.aufgabe === 'akkord' && x.toene.length) {
            var nah = x.toene.map((t, i) => ({ i: i, d: Math.abs(t.s - p.genau) })).sort((a, b) => a.d - b.d)[0];
            x.aktiv = nah.d <= 0.8 || x.toene.length >= MEHR ? nah.i : x.toene.length;
          }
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
        // Mit Hilfestellung auf den Tasten nur der bearbeitete Akkord, sonst lägen mehrere übereinander
        var allein =
          this.aufgabe === 'akkord' &&
          this.hilft('klaviatur') &&
          (this.hilfe || this.geloest) &&
          (this.jetzt || this.plaetze.filter(x => x.ton)[0]);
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
          paths: allein ? this.tastenWeg(this.sortiert(allein)) : null,
          steps: this.tastenSchritte(this.plaetze.map(x => x.ton)),
        });
      }
      // Abstände für die Klaviatur, immer aus der Eingabe: Die der Lösung verrieten vor dem richtigen Ergebnis die Tasten
      tastenSchritte(T) {
        if (this.aufgabe !== 'tonleiter' || !this.hilft('klaviatur') || (!this.hilfe && !this.geloest)) return;
        return T.slice(1)
          .map((b, i) => T[i] && b && this.abstand(T[i], b))
          .filter(s => s && (s.S || this.hilfe))
          .map(s => ({
            from: s.von,
            to: s.bis,
            text: s.text,
            sign: s.S ? FORM[s.v] : SPRUNG,
            leap: !s.S,
            color: s.v === 1 ? 'var(--akzent)' : 'var(--tinte)',
          }));
      }
      // Akkordtöne als Punkte und Linien wie beim Markieren. Die eckige Klammer steht nur für den Ganzton.
      tastenWeg(T) {
        return [
          {
            color: 'var(--stimme-1)',
            line: 'var(--tinte)',
            labels: this.hilft('klaviatur'),
            points: T.map(midi)
              .filter((m, i, l) => l.indexOf(m) === i)
              .map(m => ({ midi: m })),
          },
        ];
      }
      sortiert(x) {
        return x.toene.slice().sort((a, b) => a.s - b.s || a.v - b.v);
      }
      // Schritt von a nach b, ohne S ein Sprung. Eine kleine Terz ist keine übermäßige Sekunde.
      abstand(a, b) {
        var v = Math.abs(midi(b) - midi(a)),
          S = v === 3 && Math.abs(b.s - a.s) !== 1 ? null : QLEF.SCHRITTE[v];
        return { von: midi(a), bis: midi(b), v: v, S: S, text: S ? S.kurz : v + ' HTS' };
      }

      // ---------- Prüfen ----------
      regel() {
        if (!this.erlaubt.length) return { hinweis: 'Hier ist nichts gesucht.' };
        return this.aufgabe === 'tonvorrat'
          ? this.regelVorrat()
          : this.aufgabe === 'akkord'
            ? this.regelAkkorde()
            : this.regelLeiter();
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
        if (this.aufgabe === 'tonvorrat') return;
        // Die Zeichen zeigen immer die Eingabe. Die der Lösung verrieten, wo der Fehler sitzt.
        this.geloest = !!this.hilfen.length && richtig;
        this.zeigeHilfe();
        // Beim Wiederherstellen bleibt die Klaviatur der Seite, wie sie ist
        if (!this.merken.holt || this.eigeneKlaviatur) this.markiereEingabe();
      }
      // Welche der erlaubten Tonleitern gemeint ist, zeigt der erste Ton
      gemeint() {
        var e = this.plaetze[0].ton;
        return (e && this.erlaubt.filter(x => name(x.toene[0]) === name(e))[0]) || this.erlaubt[0];
      }
      regelLeiter() {
        var erster = this.plaetze[0].ton,
          k = this.gemeint(),
          L = k.toene,
          f = [],
          leer = 0;
        // Wer eine Oktave höher begonnen hat, darf dort bleiben
        var d = erster ? erster.s - L[0].s : 0;
        if (!k.fest && d > 0 && d % 7 === 0 && L[L.length - 1].s + d <= this.system.hoch)
          L = L.map(t => ({ s: t.s + d, v: t.v }));
        L.forEach((t, i) => {
          var y = this.plaetze[i].ton;
          if (!y) leer++;
          else if (y.s !== t.s || y.v !== t.v) f.push(y);
        });
        return this.ergebnis(
          f,
          [fehlen(leer)],
          k,
          this.erlaubt.length > 1 &&
            'Dieselben Töne hat ' +
              this.erlaubt
                .filter(x => x !== k)
                .map(x => x.name)
                .join(' und ') +
              '.',
        );
      }
      // Beim Reduzieren zählen nur die markierten Töne und ihre Namen.
      // Die Reihenfolge ist egal, jeder Ton gilt einmal. Die Oktave zählt nur bei Tönen mit fester Lage.
      regelVorrat() {
        var k = this.erlaubt[0],
          soll = k.toene.map(this.reduziert ? name : nameMitLage).filter((n, i, l) => l.indexOf(n) === i),
          da = new Set(),
          f = [],
          doppelt = [];
        this.plaetze.forEach(x => {
          var t = x.ton,
            N = t && [nameMitLage({ s: t.s, v: t.v, lage: true }), name(t)].filter(n => soll.indexOf(n) >= 0),
            n = N && N.filter(n => !da.has(n))[0];
          if (!t || (this.reduziert && !x.marke)) return;
          if (n) da.add(n);
          else (N.length ? doppelt : f).push(t);
        });
        var e = this.ergebnis(
          f,
          [
            doppelt.length && menge(doppelt.length, 'Ein Ton ist', 'Töne sind') + ' doppelt, rot markiert.',
            fehlen(soll.length - da.size),
          ],
          k,
        );
        e.falsch = f.concat(doppelt);
        if (this.teile && !this.reduziert) {
          e.weiter = true;
          e.gut = 'Alles richtig. Markiere jetzt jeden Ton nur einmal, egal in welcher Oktave.';
        } else if (this.teile) e.gut = 'Alles richtig. Das ist der reduzierte Tonvorrat.';
        return e;
      }
      // Lage und Verdopplungen sind frei, es zählen die Tonnamen
      regelAkkorde() {
        var k = this.erlaubt[0],
          f = [],
          offen = [];
        k.akkorde.forEach((a, i) => {
          var T = this.plaetze[i].toene,
            N = T.map(name);
          f.push(...T.filter((t, j) => a.toene.indexOf(N[j]) < 0));
          if (a.toene.some(n => N.indexOf(n) < 0)) offen.push(i + 1);
        });
        return this.ergebnis(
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
      // Hilfestellung: Zeichen zwischen benachbarten Tönen der Eingabe, ob richtig oder falsch, dazu die Wörter der gesuchten Tonleiter
      zeigeHilfe() {
        var an = this.hilfe || this.geloest;
        if (this.aufgabe === 'akkord') return this.maleAkkordhilfe(an);
        this.maleSchritte(an ? this.plaetze.map(x => x.ton) : [], an ? this.worte() : [], this.hilfe);
      }
      worte() {
        // Kommen mehrere Tonleitern in Frage, entscheidet erst der erste Ton
        if (!this.hilft('merksatz') || !this.erlaubt.length || (this.erlaubt.length > 1 && !this.plaetze[0].ton))
          return [];
        var k = this.gemeint(),
          eigene = (this.wert('merksatz') || '').split(/\s+/).filter(Boolean);
        return eigene.length && !this.hochgeladen && k === this.erlaubt[0] ? eigene : QLEF.merksatz(abstaende(k.toene));
      }
      passtZumWort(a, b, i) {
        var L = this.gemeint().toene,
          soll = L[i + 1] && abstaende([L[i], L[i + 1]])[0];
        return !!this.abstand(a, b).S && abstaende([a, b])[0] === soll;
      }
      // ---------- Hilfestellung beim Akkord ----------
      // Der Platz für die Hilfestellung ist von Anfang an da, damit darunter nichts springt, wenn sie erscheint
      maleAkkordhilfe(an) {
        if (this.satz) this.satz.remove();
        this.satz = neu('g', { 'class': 'schritte' }, this.svg);
        var plan = this.hilft('bauplan') && this.erlaubt[0] ? this.erlaubt[0].akkorde : [],
          zeilen = Math.max.apply(null, [0].concat(plan.map(a => a.halb.length + 1)));
        this.setzeHoehe(this.system.H + (zeilen ? zeilen * ZEILE + 8 : 0));
        if (!an) return;
        this.plaetze.forEach((x, i) => {
          if (this.hilft('intervalle')) this.maleIntervalle(x);
          if (this.hilft('terzen')) this.maleTerzen(x);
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
        var T = this.sortiert(x),
          b = (this.G.kopf.b * A) / this.G.abstand,
          x0 = x.mitte + b / 2 + (T.some(t => t.neben) ? b : 0) + 6,
          l = T.slice(1).map((o, i) => ({
            u: T[i],
            o: o,
            y: (this.system.hoehe(T[i].s) + this.system.hoehe(o.s)) / 2,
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
            this.jetzt = x;
            this.zeigeSchritt(g, p.u, p.o);
          };
          g.addEventListener('click', zeig);
          g.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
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
        var s = (best.g.s % 7) + this.system.start - 2;
        return best.l.map(p => ({ s: s + 2 * p.n, v: p.t.v }));
      }
      maleTerzen(x) {
        var L = this.inTerzen(this.sortiert(x)),
          m = LINKS + this.platz * (x.i + 1) - 42,
          k = 0.7,
          b = ((this.G.kopf.b * A) / this.G.abstand) * k,
          g = neu('g', { 'class': 'terzen' }, this.satz);
        if (!L) {
          if (x.toene.length > 1)
            ['keine', 'Terzen'].forEach((w, i) => {
              neu('text', { x: m, y: this.system.H - 20 + i * 15 }, g).textContent = w;
            });
          return;
        }
        L.forEach((t, i) => {
          this.hilfslinien(m - b, m + b, t.s, g);
          this.zeichen('kopf', m - b / 2, this.system.hoehe(t.s), g, k);
          for (
            var j = 0,
              z = t.v > 0 ? '♯' : '♭',
              l = m - b / 2 - 3 - (i % 2 ? ((this.G['♯'].b * A) / this.G.abstand) * k + 2 : 0);
            j < Math.abs(t.v);
            j++
          ) {
            l -= ((this.G[z].b * A) / this.G.abstand) * k;
            this.zeichen(z, l, this.system.hoehe(t.s), g, k);
          }
        });
        neu('text', { x: m, y: this.system.H - 24 }, g).textContent = 'in Terzen';
        neu('text', { x: m, y: this.system.H - 8 }, g).textContent = L.map(t => name(t)).join('\u00a0');
      }
      // Aufbau des gesuchten Akkords wie ein Turm: der Grundton unten, darüber die Intervalle
      malePlan(x, a) {
        var n = a.halb.length,
          g = neu('g', { 'class': 'plan' }, this.satz),
          zeile = (i, text, k) => {
            neu('text', { 'class': k || '', x: x.mitte, y: this.system.H + 12 + i * ZEILE }, g).textContent = text;
          };
        zeile(0, a.art, 'art');
        for (var i = 1; i < n; i++)
          zeile(n - i, this.intervall(a.stufen[i] - a.stufen[i - 1], a.halb[i] - a.halb[i - 1]));
        zeile(n, 'Grundton');
      }
      maleSchritte(T, worte, spruenge) {
        if (this.satz) this.satz.remove();
        this.setzeHoehe(this.hilfen.length ? this.system.H + 60 : this.system.H);
        this.satz = neu('g', { 'class': 'schritte' }, this.svg);
        T.slice(1).forEach((b, i) => {
          var a = T[i],
            mitte = (this.plaetze[i].mitte + this.plaetze[i + 1].mitte) / 2;
          if (!a || !b) {
            if (worte[i])
              neu('text', { 'class': 'wort', x: mitte, y: this.system.H + 36 }, this.satz).textContent = worte[i];
            return;
          }
          var s = this.abstand(a, b),
            v = s.v,
            S = s.S;
          if (!S && !spruenge) return; // Tonwiederholungen und Sprünge der Lösung bekommen kein Zeichen
          // Die Zeichen folgen den eingetragenen Tönen, die Wörter der gesuchten Tonleiter. Geht beides auseinander, hinterlegt merksatz+ den Schritt rot
          var passt = !worte[i] || !this.hilft('merksatz+') || this.leistet || this.passtZumWort(a, b, i),
            x0 = this.plaetze[i].mitte + 5,
            x1 = this.plaetze[i + 1].mitte - 5,
            m = (x0 + x1) / 2,
            y = this.system.H + 4,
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
          neu('rect', { 'class': 'feld', x: x0 - 3, y: this.system.H - 3, width: x1 - x0 + 6, height: 61 }, g);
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
          var zeig = () => this.zeigeSchritt(g, a, b, S ? FORM[v] : SPRUNG);
          g.addEventListener('click', zeig);
          g.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              zeig();
            }
          });
        });
      }
      // Beide Töne nacheinander, auf der Klaviatur bleiben sie mit dem Zeichen dazwischen stehen
      zeigeSchritt(g, a, b, zeichen) {
        this.stoppe();
        this.satz.querySelectorAll('.schritt').forEach(x => x.setAttribute('aria-pressed', x === g));
        var akkord = this.aufgabe === 'akkord';
        QLEF.sende(this, 'qlef-highlight', {
          notes: [a, b].map(x => ({ midi: midi(x), name: name(x) })),
          sign: zeichen,
          paths: akkord ? this.tastenWeg([a, b]) : null,
          steps: akkord ? null : this.tastenSchritte([a, b]),
        });
        this.spiele(
          [a, b].map((x, i) => ({ m: midi(x), t: i / 4, d: 1 / 4, system: 0, kopf: x.g })),
          null,
          this.eintrag,
        );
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
        'hilfestellung',
        'Hilfestellung',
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
