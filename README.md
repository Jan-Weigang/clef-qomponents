# Engine für Musikaufgaben

Web Components für Noten, Klang und Aufgaben aus MusicXML. Unabhängig vom Songwiki: Der Ordner `engine/` lässt sich allein in ein anderes Projekt kopieren. Kein Buildstep, kein npm.

`index.html` zeigt alle Bausteine, `workshop.html` macht aus einer MusicXML-Datei einen fertigen Schnipsel. Beides läuft per Doppelklick.

## Einbinden

    <script src="engine/engine.js"></script>

    <noten-klaviatur klebt notenzeile></noten-klaviatur>
    <noten-blatt abspielen zeige-loesung tempo="80">
      <script type="application/xml"> … MusicXML … </script>
    </noten-blatt>

In Flask den Ordner unter `static/` ablegen. Dann geht auch `<noten-blatt src="/static/stuecke/enemy.musicxml">`. Über `file://` lädt der Browser keine zweite Datei, dort muss das MusicXML in der Seite stehen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `engine.js` | einzige Datei zum Einbinden, lädt alle anderen |
| `sound.js` | Klavierklang, einzelne Töne und Folgen im Rhythmus |
| `analysis.js` | Lösungsvorschläge: passende Tonarten |
| `score.js` | Grundklasse `NOTEN.Aufgabe` und `<noten-blatt>` |
| `keyboard.js` | `<noten-klaviatur>` |
| `types/` | ein Skript pro Aufgabentyp |
| `lib/` | OpenSheetMusicDisplay 3.0.0 (unverändert) und Klavieraufnahmen |

## `<noten-blatt>` und alle Aufgabentypen

| Attribut | Bedeutung |
|---|---|
| `src` | Adresse einer MusicXML-Datei (`.musicxml`, `.xml`, `.mxl`), braucht einen Server |
| `abspielen` | Knopf zum Abspielen |
| `tempo` | Viertel pro Minute, sonst aus der Datei, sonst 90 |
| `zoom` | Größe der Noten, sonst 1 |
| `hochladen` | Knopf für eigene Stücke. Sie bleiben auf dem Gerät |
| `zeige-loesung` | Lösung zum Aufklappen |
| `loesung` | ersetzt den Vorschlag der Engine |

Auf einen Notenkopf tippen: Der Ton klingt einzeln. Daneben tippen: Alles klingt, was in diesem Moment liegt. Ziehen spielt Moment für Moment.

Die Überschrift der Lösung zeigt, woher sie kommt: „Lösung“ (Attribut `loesung`), „Lösungsvorschlag“ (automatisch) oder „Mögliche typische Lösung“ (automatisch, zu einem hochgeladenen Stück).

<<<<<<< HEAD
## Aufgabentyp Anhören: `<noten-anhoeren>`

Spielt die Noten im Rhythmus, die klingenden Töne leuchten mit. Der Knopf ist immer da, `tempo`, `zoom`, `hochladen`, `zeige-loesung` und `loesung` gelten wie oben. Zusätzlich:

| Attribut | Bedeutung |
|---|---|
| `faerben` | gleiche Töne in derselben Farbe, auch über Oktaven hinweg, dazu eine Zeile mit den Tonnamen |
| `faerben="knopf"` | Farben erst nach Tippen auf „Gleiche Töne färben“ |
| `rap` | alles ohne Tonhöhe: Kreuze als Notenköpfe, Klopfen statt Klavier |
| `rap="1"` | nur Notenzeile 1 von oben, der Rest klingt normal. Mehrere: `rap="1 3"` |
| `rap="x"` | nur Noten, die in der Datei schon Kreuze haben |

Mehrere Fassungen stehen untereinander, jede mit eigenem Knopf:

    <noten-anhoeren tempo="90" faerben="knopf" zeige-loesung>
      <script type="application/xml" data-name="Version 1"> … MusicXML … </script>
      <script type="application/xml" data-name="Version 2" src="/static/stuecke/version-2.musicxml"></script>
    </noten-anhoeren>

Der Lösungsvorschlag nennt dann die Takte, in denen sich die Fassungen im Klang unterscheiden. Welche davon im Song steht, kann er nicht wissen, das gehört in `loesung`. Ein hochgeladenes Stück ersetzt alle Fassungen. `--noten-tonhell` regelt die Helligkeit der Tonfarben (sonst 36%, auf dunklem Grund etwa 72%).
=======
## Erkunden (`types/explore.js`)

Zwei Bausteine ohne MusicXML, auch per Doppelklick:

    <noten-intervall start="C4" ziel="A4" beispiele="F4 H4, C4 F♯4"></noten-intervall>
    <noten-modi skala="kirche" modus="Dorisch"></noten-modi>

`<noten-intervall>` leitet ein Intervall animiert her: erst Stammtöne in den Noten zählen, dann Halbtonschritte auf der Klaviatur. Er bringt seine eigene Klaviatur mit, dort werden Start- und Zielton gewählt.

| Attribut | Bedeutung |
|---|---|
| `start`, `ziel` | Töne wie `C4`, `E♭4`, `F#4`, `H3`, sonst C4 und A4. Nur `start`: Der Zielton bleibt offen |
| `beispiele` | Knöpfe mit fertigen Tonpaaren, durch Komma getrennt |

Aus eigenem Code: `element.leiteHer('F4','H4')`.

`<noten-modi>` zeigt das Rad mit dem Merksatz. Drehen wählt den Modus.

| Attribut | Bedeutung |
|---|---|
| `skala` | `kirche` (sonst) oder `harmonisch-moll` |
| `grundton` | Ton des ersten Modus ohne Oktave, sonst A♭ bei `kirche` und F bei `harmonisch-moll` |
| `modus` | Modus am Anfang, etwa `Lydisch` |
| `vergleich` | `startton`: alle Modi vom selben Startton aus |
| `merksatz` | sieben eigene Wörter, eins pro Schritt ab dem ersten Modus |
| `tempo` | Töne pro Minute, sonst 140 |

`zeige-loesung` und `loesung` gelten wie oben. Der eigene Lösungstext gehört zum Anfangszustand, zu jeder anderen Auswahl schlägt die Engine etwas vor. `src`, `hochladen` und `abspielen` haben hier keine Wirkung, und in der Werkstatt fehlen die beiden, weil es kein Stück zu hinterlegen gibt.
>>>>>>> origin/claude/project-thread-2gmql3

## `<noten-klaviatur>`

Leuchtet mit, sobald Noten klingen, und markiert die Töne des Beispiels. `notenzeile` zeigt sie zusätzlich als Noten unter den Tasten, `klebt` hält sie beim Scrollen oben, `fuer="id"` bindet sie an ein Beispiel. `von` und `bis` legen den Umfang fest (MIDI-Nummern weißer Tasten), sonst wächst er mit dem Stück.

## `<noten-markieren>`

Lernende tippen Töne an und prüfen mit „Checken“. Noch einmal antippen löscht die Markierung.

| Attribut | Bedeutung |
|---|---|
| ohne `stimmen` | alle leitereigenen Töne antippen; falsche werden rot, fehlende gezählt |
| `stimmen="3"` | 1 bis 4 Stimmen durch die Akkorde verfolgen |
| `stimmen="bass"` | nur die Basstöne verfolgen |
| `abstaende` | Halbtonschritte als Zahl an jeder Linie |
| `intervalle` | je markiertem Tonschritt ein Knopf, der ihn wiederholt spielt |
| `grau` | der erste Akkord ist nur zum Hören da |

„Checken“ liest den Text der Lösung. In `loesung` steht deshalb eine Tonart oder eine Folge von Tönen:

    <noten-markieren loesung="E-Dorisch: E F♯ G A H C♯ D">
    <noten-markieren stimmen="bass" loesung="E C F♯ E">
    <noten-markieren stimmen="3" loesung="E D♯ E / G F♯ G / H H H">

Ohne `loesung` schlägt die Engine vor: die passende Tonart, den tiefsten Ton der untersten Notenzeile oder die kürzesten Wege aller Stimmen. Gleich kurze Wege gelten alle als richtig. Wege schlägt sie nur vor, wenn immer genau so viele Töne klingen wie Stimmen verlangt sind. Bei zerlegten Akkorden im Bass passt der Vorschlag oft nicht, dort die Basstöne selbst angeben.

Farben: `--noten-eigen`, `--noten-falsch`, `--noten-stimme-1` bis `--noten-stimme-4`.

## Aussehen

Das Innere der Bausteine ist vom Stil der Seite getrennt. Farben und Schrift kommen über CSS-Variablen:

    :root{--noten-tinte:#f3e9dc;--noten-papier:#241a2e;--noten-akzent:#2fd6c4;--noten-schrift:Arial}

Dazu `--noten-stufe` und `--noten-hts` (Farben für Stammtöne und Halbtonschritte beim Erkunden), `--noten-marke`, `--noten-marke-dunkel` (markierte weiße und schwarze Tasten) und `--noten-klaviatur-hoehe`.

## `<noten-harmonie>`: Harmonisieren

Unter der Melodie steht eine zweite Notenzeile. Auf einen Takt tippen, einen Akkord in Stufen wählen, der Takt klingt sofort mit der Melodie.

    <noten-harmonie id="lied" abspielen zeige-loesung merken tonart="E-Moll" stufen="i II iv V" loesung="i iv – V">
      <script type="application/xml"> … MusicXML … </script>
    </noten-harmonie>

| Attribut | Bedeutung |
|---|---|
| `tonart` | „E-Moll“, „G-Dur“, „A-harmonisch Moll“. Sonst bestimmt die Engine sie aus der Melodie |
| `leiter` | eigene Leiter statt `tonart`, Grundton zuerst: `E F♯ G A H C D` |
| `stufen` | nur diese Stufen anbieten, sonst die üblichen der Tonart |
| `loesung` | ein Akkord pro Takt, `–` für einen leeren. Anderer Text erscheint unverändert, hat dann aber keinen Knopf zum Anhören |
| `merken` | das Gerät merkt sich die Akkorde, braucht eine `id` |

Stufen: groß = Dur, klein = Moll, `°` vermindert, `+` übermäßig. Die Zahl zählt wie in Dur, in Moll heißt es also `♭III`, `♭VI`, `♭VII`. Leiterfremde Akkorde sind gefüllt, die Farben kommen aus `--noten-eigen` und `--noten-fremd`.
Bei hochgeladenen Stücken gelten `tonart`, `leiter`, `stufen` und `loesung` nicht, dafür lässt sich die Tonart auswählen. Der Lösungsvorschlag sucht Akkorde, die viel Melodie enthalten. Er kennt nur die angebotenen Stufen und einen Akkord pro Takt.

Eigene Markierungen legt das Projekt direkt nach `engine.js` fest, die Engine bringt keine mit:

    <script>NOTEN.marken=[
      {name:'Jinx-Akkord',wenn:a=>a.stufe==='II',css:'box-shadow:0 0 10px 2px #d63fb0'},
      {name:'Zaun-Wechsel',wechsel:(a,b)=>a.dur&&b.dur&&[1,11].includes((b.grund-a.grund+12)%12),css:'text-decoration:underline'}
    ]</script>

`wenn` prüft einen Akkord, `wechsel` zwei benachbarte. Bei `wechsel` gelten `cssVon` und `cssNach` nur für den ersten oder zweiten Kasten. Den Namen lesen Bildschirmleser vor. Alle Eigenschaften eines Akkords stehen im Kopf von `types/harmonize.js`.

## Neuer Aufgabentyp

Datei in `types/` anlegen und in `engine.js` unter `TEILE` eintragen:

    NOTEN.typ('noten-beispiel','Titel in der Werkstatt',class extends NOTEN.Aufgabe{
      aufbau(){this.knopf('Checken',()=>this.melde('…'))}   // einmal am Anfang
      gezeichnet(){}                                        // nach jedem Zeichnen: Markierungen neu anbringen
      getippt(ton){super.getippt(ton)}                      // ein Notenkopf wurde angetippt
      moment(toene){super.moment(toene)}                    // daneben getippt
      vorschlag(){return '…'}                               // Lösung als Text
    });

Die Werkstatt übernimmt Titel und `vorschlag()` von selbst. Eigene Attribute bekommen dort ein Feld, wenn sie als vierte Angabe in `NOTEN.typ` stehen, zum Beispiel `[['abstaende','Halbtonschritte zeigen'],['stimmen','Stimmen',[[null,'keine'],['3','drei']]]]`.

Beim Drehen des iPads zeichnet OSMD neu, danach sind alle SVG-Elemente andere. Zustand deshalb am Eintrag in `this.toene` merken (Reihenfolge bleibt gleich), nie am SVG.

`this.toene` enthält pro Notenkopf Tonhöhe, Name, Einsatz, Dauer, Takt und SVG, siehe Kopf von `score.js`. Weiter gibt es `this.loesung`, `this.spiele(toene,fertig)`, `this.stoppe()`, `this.klingt(toene)` und `this.imMoment(t)`.
Ereignisse: `noten-geladen`, `noten-bereit` (neu gezeichnet), `noten-klingt`, `noten-markiert`, `noten-taste`.

## Grenzen

- Wiederholungen und Vorschlagsnoten erscheinen, klingen aber nicht. Tempowechsel im Stück bleiben unbeachtet.
- Die Vorschläge vergleichen nur Töne mit Dur, Moll und harmonisch Moll. Modi, Blue Notes und Modulationen erkennen sie nicht.
- Die Notenzeile der Klaviatur hat nur den Violinschlüssel. Sehr tiefe und sehr hohe Töne fehlen dort, die Taste leuchtet trotzdem.

## Lizenzen

OpenSheetMusicDisplay: BSD-3-Clause, enthält VexFlow (MIT) und JSZip (MIT), Texte in `lib/`. Klavieraufnahmen: „Acoustic Grand Piano“ aus Musyng Kite, CC BY-SA 3.0, bearbeitet. Wer die Engine veröffentlicht, muss beide nennen.
