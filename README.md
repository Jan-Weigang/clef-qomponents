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

## `<noten-klaviatur>`

Leuchtet mit, sobald Noten klingen, und markiert die Töne des Beispiels. `notenzeile` zeigt sie zusätzlich als Noten unter den Tasten, `klebt` hält sie beim Scrollen oben, `fuer="id"` bindet sie an ein Beispiel. `von` und `bis` legen den Umfang fest (MIDI-Nummern weißer Tasten), sonst wächst er mit dem Stück.

## `<noten-eintragen>`: Töne eintragen

Eine leere Notenzeile zum Antippen. „Checken“ färbt falsche Töne rot. Ziehen verschiebt einen Ton, noch einmal antippen wechselt das Vorzeichen (keins, ♯, ♭).

    <noten-eintragen loesung="E F♯ G A H C D E" merksatz></noten-eintragen>

    <noten-eintragen abspielen zeige-loesung schritte>
      <script type="application/xml"> … MusicXML … </script>
    </noten-eintragen>

Ohne Stück braucht die Zeile eine Lösung, sonst prüft sie nichts. Mit Stück ist die Tonleiter des Stücks gesucht. Dann schlägt die Engine die Lösung vor und lässt auch die Tonart mit denselben Tönen gelten (G-Dur und E-Moll). Mit `loesung` gilt nur diese eine Antwort.

| Attribut | Bedeutung |
|---|---|
| `loesung` | Töne der Reihe nach, jeder liegt über dem vorigen. Die ganze Leiter darf auch eine Oktave höher stehen. Mit Oktavzahl (`E5 D5 C5`) gilt genau diese Lage. Ein `B` ohne Zeichen heißt B♭ |
| `plaetze` | Zahl der Plätze, wenn es keine Lösung gibt, sonst 8 |
| `schritte` | zeigt nach dem Checken Halbton (Winkel), Ganzton (eckige Klammer) und übermäßige Sekunde (Bogen) |
| `merksatz` | dazu ein Wort pro Schritt. Ohne Wert wählt die Engine den Satz für Dur, Moll, Kirchentonarten oder harmonisch Moll |
| `abspielen` | dazu ein Knopf „Eingabe abspielen“ |

Die Notenzeile reicht von A3 bis C6 im Violinschlüssel. `--noten-falsch` ist die Farbe falscher Töne.

## Aussehen

Das Innere der Bausteine ist vom Stil der Seite getrennt. Farben und Schrift kommen über CSS-Variablen:

    :root{--noten-tinte:#f3e9dc;--noten-papier:#241a2e;--noten-akzent:#2fd6c4;--noten-schrift:Arial}

Dazu `--noten-marke`, `--noten-marke-dunkel` (markierte weiße und schwarze Tasten) und `--noten-klaviatur-hoehe`.

## Neuer Aufgabentyp

Datei in `types/` anlegen und in `engine.js` unter `TEILE` eintragen:

    NOTEN.typ('noten-beispiel','Titel in der Werkstatt',class extends NOTEN.Aufgabe{
      aufbau(){this.knopf('Checken',()=>this.melde('…'))}   // einmal am Anfang
      gezeichnet(){}                                        // nach jedem Zeichnen: Markierungen neu anbringen
      getippt(ton){super.getippt(ton)}                      // ein Notenkopf wurde angetippt
      moment(toene){super.moment(toene)}                    // daneben getippt
      vorschlag(){return '…'}                               // Lösung als Text
    });

Beim Drehen des iPads zeichnet OSMD neu, danach sind alle SVG-Elemente andere. Zustand deshalb am Eintrag in `this.toene` merken (Reihenfolge bleibt gleich), nie am SVG.

`this.toene` enthält pro Notenkopf Tonhöhe, Name, Einsatz, Dauer, Takt und SVG, siehe Kopf von `score.js`. Weiter gibt es `this.loesung`, `this.spiele(toene,fertig)`, `this.stoppe()`, `this.klingt(toene)` und `this.imMoment(t)`.
Ereignisse: `noten-geladen`, `noten-bereit` (neu gezeichnet), `noten-klingt`, `noten-markiert`, `noten-taste`.

## Grenzen

- Wiederholungen und Vorschlagsnoten erscheinen, klingen aber nicht. Tempowechsel im Stück bleiben unbeachtet.
- Die Vorschläge vergleichen nur Töne mit Dur, Moll und harmonisch Moll. Modi, Blue Notes und Modulationen erkennen sie nicht.
- Die Notenzeile der Klaviatur hat nur den Violinschlüssel. Sehr tiefe und sehr hohe Töne fehlen dort, die Taste leuchtet trotzdem.

## Lizenzen

OpenSheetMusicDisplay: BSD-3-Clause, enthält VexFlow (MIT) und JSZip (MIT), Texte in `lib/`. Klavieraufnahmen: „Acoustic Grand Piano“ aus Musyng Kite, CC BY-SA 3.0, bearbeitet. Wer die Engine veröffentlicht, muss beide nennen.
