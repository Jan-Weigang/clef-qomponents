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

## Schrittweise erklären: `<noten-schritte>`

Ein Beispiel baut sich Schritt für Schritt auf. Jedes `<li>` ist ein Schritt mit Text, neue Töne erscheinen und klingen.

    <noten-schritte tonart="E-Moll">
      <script type="application/xml"> … ein Akkord H E G … </script>
      <ol>
        <li data-dazu="alle:1">Wie heißt dieser Akkord?</li>
        <li data-dazu="tonname:1" data-spiel="1">Bestimme die Töne: H, E und G.</li>
        <li data-hoch="ton:1">Das H wandert eine Oktave nach oben. Jetzt liegt alles in Terzen.</li>
        <li data-dazu="name:1 stufe:1" data-spiel="1">Der Akkord heißt <b>Em</b>.</li>
      </ol>
    </noten-schritte>

Eine Spalte ist ein Einsatz (alle Noten, die gleichzeitig beginnen), gezählt ab 1 ohne Pausen. `ton:2-8` meint Spalte 2 bis 8, `ton` allein alle Spalten.

| Am `<li>` | Bedeutung |
|---|---|
| `data-dazu`, `data-weg` | Teile erscheinen oder verschwinden: `ton`, `terz`, `quinte`, `septime` (von unten gezählt), `alle`, `tonname`, `stufe`, `name` (Akkord), `zahl`, `schritt` (Halb- oder Ganzton zur vorigen Spalte) |
| `data-hoch`, `data-tief` | Töne wandern eine Oktave |
| `data-wandern="2"` | die zwei tiefsten Töne einer Tonleiter wandern nacheinander nach oben, aus D-Moll wird F-Dur. `-2` wandert zurück |
| `data-farbe="1-3"` | diese Töne und alle gleichen im Beispiel bekommen Farben |
| `data-spiel="1-7"` | diese Spalten klingen, sonst die neuen. Leer: nichts klingt |
| `data-tempo="80"` | im notierten Rhythmus. Leer: Tempo des Stücks |

| Am Element | Bedeutung |
|---|---|
| `tonart="E-Moll"` | Bezug der Stufen, sonst der Vorschlag der Engine |
| `namen="Em F♯° *"`, `stufen="i ii° *"` | ersetzen Akkordnamen und Stufen, ein Eintrag pro Spalte, `*` = nichts. Ohne `namen` gelten die Akkordsymbole der Datei, sonst die Töne |
| `leiter="1-8"` | Spalten der Tonleiter (Grundton bis Oktave) für `data-wandern` und `zahl`, sonst alle |
| `vorlage` | zeigt die Schritte als HTML zum Kopieren und Ändern |

Ohne `<ol>` und bei hochgeladenen Stücken schlägt die Engine die Schritte vor: bei Akkorden Töne bestimmen, umschichten und benennen (höchstens sechs verschiedene), sonst neue Töne sammeln, Grundton und Tonart suchen. Mit `vorlage` lässt sich dieser Vorschlag übernehmen und umschreiben. Bei jedem Schritt meldet das Element `noten-schritt` mit `detail.schritt` und `detail.von`.

Wandernde Töne verlieren ihr Fähnchen, am besten eignen sich ganze, halbe und Viertelnoten. Farbe neuer Töne: `--noten-neu`, Helligkeit der Tonfarben: `--noten-farbig-hell` (auf dunklem Papier etwa 70%).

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
