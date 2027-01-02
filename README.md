# Engine für Musikaufgaben

Web Components für Noten, Klang und Aufgaben aus MusicXML. Zum Verwenden das ganze Repo als Ordner `clef-qomponents/` in ein Projekt kopieren. Kein Buildstep, kein npm.

- `reference.html`: **die Referenz.** Links die Liste aller Components, rechts zu jeder Option ein Beispiel mit änderbarem Code. Zum Nachschlagen hier anfangen.
- `workshop.html`: macht aus einer MusicXML-Datei einen fertigen Schnipsel.

Beide laufen per Doppelklick. Neue Optionen bekommen auch ein Beispiel in `reference.html`, wie das geht, steht dort oben im Quelltext.

Der Ordner `tests/` ist nur für die Entwicklung und kann im Projekt fehlen, siehe `tests/README.md`.

## Einbinden

    <script src="clef-qomponents/qlef-components.js"></script>

    <qlef-klaviatur klebt notenzeile="violine"></qlef-klaviatur>
    <qlef-notenblatt loesung tempo="80">
      <script type="application/xml"> … MusicXML … </script>
    </qlef-notenblatt>

Alle Tags, Ereignisse und Farbvariablen beginnen mit `qlef` (`<qlef-…>`, `qlef-load`, `--qlef-…`), das JavaScript-Objekt heißt `QLEF`.

In Flask den Ordner unter `static/` ablegen und `/static/clef-qomponents/qlef-components.js` einbinden. Dann geht auch `<qlef-notenblatt src="/static/stuecke/enemy.musicxml">`. Über `file://` lädt der Browser keine zweite Datei, dort muss das MusicXML in der Seite stehen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `qlef-components.js` | einzige Datei zum Einbinden, lädt alle anderen |
| `css/styles.css` | Aussehen in hell und dunkel, alle Werte der Variablen `--qlef-…` |
| `css/colors.css` | welche Rolle welche Variable benutzt |
| `css/fonts.css` | die Schriften, eingebettet |
| `reference.css` | nur für die Seiten `reference.html` und `workshop.html` |
| `core/helpers.js` | kleine Helfer für alle Bausteine: Elemente, MusicXML, Ereignisse, Schrittzeichen |
| `core/component.js` | Grundklasse `QLEF.Baustein` für alle Bausteine, Leiste unten, Auswahlbox |
| `core/check.js` | Bauteil `QLEF.Pruefung`: Ablauf von „Checken“, jede Aufgabe gibt nur ihre Regel mit |
| `core/subtasks.js` | Bauteil `QLEF.Unteraufgaben`: Zeile mit den Schritten einer Aufgabe, erledigte mit Haken |
| `core/seal.js` | Siegel „alles richtig“ als SVG |
| `core/remember.js` | Bauteil `QLEF.Merken`: Eingabe und Fortschritt, mit `merken` auch nach dem Neuladen |
| `core/sound.js` | Klänge Klavier, Flöte und Rhodes, einzelne Töne und Folgen im Rhythmus |
| `core/instruments.js` | Bauteil `QLEF.Instrumente`: welcher Ton womit und wie laut klingt (`klang`), Reglerknopf für Lernende (`klang-wahl`) |
| `core/player.js` | Bauteil `QLEF.Spieler`: abspielen, anhalten, Strich über den Noten |
| `core/sequence.js` | Bauteil `QLEF.Ablauf`: Schritte mit Text, darunter Pfeile und Punkte wie bei Folien |
| `core/analysis.js` | Lösungsvorschläge: passende Tonarten |
| `core/numerals.js` | Stufen wie `♭VI` lesen, eingetragene Töne einer Stufe zuordnen, leitereigene Dreiklänge aus der Leiter bilden, Farben für leitereigen und leiterfremd |
| `core/voice-leading.js` | vierstimmiger Klaviersatz aus Akkorden: Basston unten, darüber Umkehrungen mit kurzen Wegen |
| `core/typical-chords.js` | Lösungsvorschlag beim Harmonisieren: typische Akkordfolge zu einer Melodie |
| `core/mnemonic.js` | Merksätze zu den Schritten einer Tonleiter |
| `core/targets.js` | Ziele wie `1:Em` lesen: Welcher Ton wandert wohin? |
| `core/versions.js` | dasselbe Stück mit anderen Tönen auf einem gemeinsamen Raster zeichnen |
| `core/motion.js` | Uhr für Bewegungen in den Noten |
| `core/glyphs.js` | Schlüssel, Notenkopf und Vorzeichen für eigene Notenzeilen |
| `core/buttons.js` | Knöpfe mit Symbol: Abspielen, Zurücksetzen, letzten Eintrag löschen, runde Knöpfe für schrittweise Abläufe |
| `core/export.js` | Stück als MusicXML-Datei speichern, mit Tempo und Akkordsymbolen |
| `core/chord-staff.js` | Akkorde als eigene Notenzeile in MusicXML schreiben |
| `core/notenames.js` | Tonnamen unter den Noten |
| `core/interval-steps.js` | Stufen zwischen zwei Tönen als Hilfe in den Noten |
| `core/touch.js` | Bauteil `QLEF.Beruehrung`: antippen, ziehen, mit der Maus darüberfahren |
| `core/key-hint.js` | Vorzeichen-Hilfe: graues Zeichen vor der klingenden Note, rotes am Zeilenanfang |
| `core/write-help.js` | Bauteil `QLEF.Eintragehilfe`: Hilfe beim Eintragen, Schrittzeichen, Halbtonschritte, Terzen und Bauplan, auch auf der Klaviatur |
| `core/score.js` | Grundklasse `QLEF.Aufgabe` mit den Attributen, die alle Aufgabentypen teilen |
| `core/explore.js` | Grundklasse `QLEF.Erkunden` für die Bausteine ohne Stück: `<qlef-intervall>` und `<qlef-modi>` |
| `elements/keyboard.js` | `<qlef-klaviatur>` |
| `elements/` | alles mit eigenem Tag: ein Skript pro Aufgabentyp, `<qlef-notenblatt>` in `sheet.js` |
| `lib/` | OpenSheetMusicDisplay 3.0.0 (unverändert), Aufnahmen von Klavier, Flöte und Rhodes und die Lizenzen aller fremden Teile |

## `<qlef-notenblatt>` und alle Aufgabentypen

Ein Schalter wie `klaviatur` ist an, wenn er dasteht. `klaviatur="true"` bedeutet dasselbe, `klaviatur="false"` schaltet ihn aus. Von selbst an sind `abspielen` bei `<qlef-notenblatt>` sowie `checken` und `fehler-markieren` bei `<qlef-eintragen>`, `<qlef-markieren>`, `<qlef-bestimmen>` und `<qlef-stufen>`. Alles andere ist ohne Attribut aus. Attribute, die Schalter und Text zugleich sind, etwa `loesung`, verstehen `true` und `false` nie als Text.

| Attribut | Bedeutung |
|---|---|
| `src` | Adresse einer MusicXML-Datei (`.musicxml`, `.xml`, `.mxl`), braucht einen Server |
| `abspielen` | Play-Knopf rechts über den Noten, bei `<qlef-notenblatt>` von selbst da. Beim Abspielen läuft ein Strich mit, Farbe `--qlef-zeiger` (`transparent` blendet ihn aus) |
| `info`, `title`, `composer` | Text in der Zeile über den Noten: `info` links für kurze Hinweise, `title` mittig, `composer` rechts neben den Knöpfen. Geht auch am `<script>` mit dem MusicXML und gilt dort vor dem am Element. Bei hochgeladenen Stücken fehlen sie |
| `tempo` | Viertel pro Minute, sonst aus der Datei, sonst 90 |
| `klang="flöte"` | womit alles klingt: `klavier`, `flöte` oder `rhodes`. Sonst Klavier. Gilt fürs Abspielen, Antippen und die Klaviatur in der Aufgabe |
| `klang="flöte, rhodes 60"` | Notenzeile 1, dann 2 und so weiter von oben. Gibt es mehr Notenzeilen als Angaben, gilt die letzte für die übrigen. Die Zahl ist die Lautstärke in Prozent, sonst 100. Bei `<qlef-harmonie>` sind es Melodie und Akkorde, von selbst `flöte, rhodes 60` |
| `klang-wahl` | Reglerknopf links neben dem Abspielen: Lernende stellen Klang und Lautstärke selbst ein, bis sie die Seite neu laden |
| `zoom` | Größe der Noten, sonst 1 |
| `klaviatur` | Kurzform für eine eigene Klaviatur ohne Einstellungen. Mit Einstellungen steht `<qlef-klaviatur …>` in der Aufgabe, siehe unten |
| `tonvorrat` | die Klaviatur markiert die Töne des Beispiels. Ohne das Attribut leuchten nur die klingenden, so verrät sie keine gesuchte Tonleiter |
| `tonnamen` | Namen unter den Noten, für `<qlef-notenblatt>`. Ein Name färbt sich mit seinem Notenkopf |
| `vorzeichen-hilfe` | klingt eine Note, die ihr ♯ oder ♭ nur vom Zeilenanfang hat, steht es grau vor ihr und leuchtet am Zeilenanfang rot, nach einem Tonartwechsel auch ♮. Für alle Typen mit einem Stück, ohne Wirkung bei eigenen Notenzeilen ohne Vorzeichnung. Bei `<qlef-schritte>` nur, solange Noten leuchten |
| `hochladen` | Knopf für eigene Stücke. Sie bleiben auf dem Gerät |
| `loesung` | Knopf „Lösung“ in der Leiste unten, klappt sie auf und zu. Mit `loesung="…"` steht dort dein eigener Text, sonst das Gesuchte |
| `loesung-name` | anderer Name für „Lösung“ auf dem Knopf und darunter, etwa `loesung-name="Original"`, wenn auch andere Antworten passen |
| `gesucht` | das Richtige, gegen das „Checken“ prüft. Ohne das Attribut nimmt die Engine ihren Vorschlag. Ein Name (Tonleiter, Akkord, Intervall) steht beim Eintragen und Markieren von selbst da: Akkorde über ihrem Platz, alles andere als „Gesucht: E-Moll“ links über den Noten. Tonlisten, Stimmen, Stufen und Harmonien wären schon die Lösung und sind nur mit `loesung` zu sehen. Dafür kann `info` sagen, was zu tun ist |
| `gesucht-verdeckt` | zeigt auch den Namen nicht an, etwa für Höraufgaben. Die Rückmeldung nach „Checken“ kann ihn trotzdem nennen |
| `checken` | Knopf „Checken“ beim Eintragen, Markieren, Bestimmen und bei den Stufen, dort von selbst an. Mit `checken="false"` fehlt er, ebenso, wenn es nichts zu prüfen gibt |
| `fehler-markieren` | beim Checken werden Fehler rot, und es steht da, wie viel noch fehlt. Von selbst an. Mit `fehler-markieren="false"` meldet „Checken“ nur „Alles richtig.“ oder „Noch nicht richtig.“ |
| `kontext="leisten"` | für Tests: „Absenden“ statt „Checken“, ohne Rückmeldung, ob etwas stimmt. `checken`, `fehler-markieren` und `loesung` wirken dann nicht, eine Hilfe gibt es nur, wenn `hilfe` dasteht. Jedes Absenden meldet `qlef-submit`, siehe [Ereignisse](#ereignisse), speichern muss die Seite. Auch nach einer falschen Antwort kommt die nächste Unteraufgabe. `gesucht` bleibt im Quelltext lesbar. Ohne das Attribut gilt `kontext="lernen"` |

Auf einen Notenkopf tippen: Der Ton klingt einzeln. Daneben tippen: Alles klingt, was in diesem Moment liegt. Ziehen spielt Moment für Moment.

Beim Markieren, Eintragen und Harmonisieren setzt der Knopf mit dem Refresh-Symbol rechts über den Noten alles zurück. Er löscht erst beim zweiten Druck.

Unten schließt eine farbige Leiste jede Aufgabe ab: links „Checken“, direkt daneben die Rückmeldung, rechts „Hilfe“ und „Lösung“. Ist die Leiste zu schmal, steht die Rückmeldung unter den Knöpfen. Die aufgeklappte Lösung steht immer darunter. Die Knöpfe verschieben sich dabei nicht. Stimmt beim Checken alles und ist keine Unteraufgabe mehr offen, sitzt oben rechts auf dem Rand der Aufgabe ein Siegel, bis sich die Eingabe ändert: eine goldene Rosette mit Krone für „auf Anhieb gelöst“, also ohne Hilfe und ohne ein falsches Checken, Gold nach einem falschen Checken, Silber nach mehreren oder wenn vorher die Hilfe offen war, Holz, wenn vorher die Lösung offen war. Das gilt für jede Aufgabe mit `checken`. Hat sie keinen Knopf „Hilfe“, zählt sie als ohne Hilfe gelöst. Steht die Hilfe von Anfang an da, zählt sie nicht mit. Wer erst nach dem Lösen nachsieht, behält sein Siegel. Dafür hält jede Aufgabe mit `checken` oben 60px Abstand. Wer `margin` selbst setzt, sollte diesen Platz lassen. Knöpfe, die eine Aufgabe nicht hat, fehlen. Hat sie keinen, entfällt die Leiste.

Die Überschrift der Lösung zeigt, woher sie kommt: „Lösung“ (Attribut `gesucht` oder eigener Text in `loesung`), „Lösungsvorschlag“ (automatisch) oder „Mögliche typische Lösung“ (automatisch, zu einem hochgeladenen Stück).

`title` hat in HTML schon eine Bedeutung, den Tooltip beim Darüberfahren. Die Engine liest das Attribut deshalb aus und entfernt es vom Element. In eigenem Code steht der Titel danach in `element.angaben.title`.

## `<qlef-notenblatt>`: Farben, Rap und mehrere Fassungen

Das Notenblatt hat zusätzlich eigene Optionen, frei kombinierbar mit den oben genannten:

| Attribut | Bedeutung |
|---|---|
| `notenfarben` | gleiche Töne in derselben Farbe, auch über Oktaven hinweg, dazu unter den Noten eine Legende mit den Tonnamen. Mit `tonnamen` färben sich auch die Namen unter den Noten |
| `notenfarben="button"` | Farben erst nach Tippen auf die Malerpalette über den Noten |
| `rap` | alles ohne Tonhöhe: Kreuze als Notenköpfe, Klopfen statt Klavier |
| `rap="1"` | nur Notenzeile 1 von oben, der Rest klingt normal. Mehrere: `rap="1 3"` |
| `rap="x"` | nur Noten, die in der Datei schon Kreuze haben |

Mehrere Fassungen stehen untereinander, mit `abspielen` jede mit eigenem Play-Knopf:

    <qlef-notenblatt tempo="90" notenfarben="button" loesung>
      <script type="application/xml" info="Version 1"> … MusicXML … </script>
      <script type="application/xml" info="Version 2" src="/static/stuecke/version-2.musicxml"></script>
    </qlef-notenblatt>

`info` ist zugleich der Name der Fassung, sonst `title`, sonst zählt die Engine durch. Der Lösungsvorschlag nennt dann die Takte, in denen sich die Fassungen im Klang unterscheiden. Welche davon im Song steht, kann er nicht wissen, das gehört in `loesung`. Ein hochgeladenes Stück ersetzt alle Fassungen. `--qlef-tonhell` regelt die Helligkeit der Tonfarben (sonst 36%, auf dunklem Grund etwa 72%).

## Erkunden (`elements/interval.js`, `elements/modes.js`)

Zwei Bausteine ohne MusicXML, auch per Doppelklick:

    <qlef-intervall start="C4" ziel="A4" beispiele="F4 H4, C4 F♯4"></qlef-intervall>
    <qlef-modi skala="kirche" modus="Dorisch"></qlef-modi>

`<qlef-intervall>` leitet ein Intervall animiert her: erst Stammtöne in den Noten zählen, dann Halbtonschritte auf der Klaviatur. Er bringt seine eigene Klaviatur mit, dort werden Start- und Zielton angetippt. Fahnen über den Tasten zeigen sie. Hat ein Ton zwei Schreibweisen, etwa A♯ und B♭, steht dort ein Umschalter zum Schieben oder Antippen. Der runde Pfeil neben dem Ergebnis startet die Herleitung. Wer das Intervall schon weiß, tippt das Feld in der Tabelle an: Das richtige zeigt die Lösung, ein falsches blinkt rot. Steht ein Intervall nicht in der Tabelle, etwa H♯ – F, endet sie bei „???“, und ein Popover rechnet aus, wie es wohl heißt (doppelt verminderte Quinte).

| Attribut | Bedeutung |
|---|---|
| `start`, `ziel` | Töne wie `C4`, `E♭4`, `F#4`, `H3`, sonst C4 und A4. Nur `start`: Der Zielton bleibt offen |
| `beispiele` | Knöpfe mit fertigen Tonpaaren, durch Komma getrennt |

Aus eigenem Code: `element.leiteHer('F4','H4')`.

`<qlef-modi>` zeigt das Rad mit dem Merksatz. Drehen wählt den Modus. Noten, Tonnamen und Merksatz laufen dabei als Band mit, genau so weit, wie das Rad gedreht ist. Bei gleichem Startton bleiben die Notenköpfe stehen, dann wechseln nur die Vorzeichen und der Merksatz wandert.

| Attribut | Bedeutung |
|---|---|
| `skala` | `kirche` (sonst) oder `harmonisch-moll` |
| `grundton` | Ton des ersten Modus ohne Oktave, sonst A♭ bei `kirche` und F bei `harmonisch-moll` |
| `modus` | Modus am Anfang, etwa `Lydisch` |
| `vergleich` | `startton`: alle Modi vom selben Startton aus |
| `merksatz` | sieben eigene Wörter, eins pro Schritt ab dem ersten Modus |
| `tempo` | Töne pro Minute, sonst 140 |

`loesung` und `gesucht` gelten wie oben. Der eigene Lösungstext gehört zum Anfangszustand, zu jeder anderen Auswahl schlägt die Engine etwas vor. `src`, `hochladen` und `abspielen` haben hier keine Wirkung, und in der Werkstatt fehlen die beiden, weil es kein Stück zu hinterlegen gibt.

## `<qlef-klaviatur>`

Leuchtet mit, sobald Noten klingen, und markiert mit `tonvorrat` an der Aufgabe deren Töne. Der Ort im HTML entscheidet, wozu sie gehört:

    <qlef-klaviatur klebt></qlef-klaviatur>              für die ganze Seite

    <qlef-notenblatt>
      <qlef-klaviatur umfang="C3 C5">   nur für diese Aufgabe, steht über ihr
      <script type="application/xml"> … </script>
    </qlef-notenblatt>

Verfolgte Stimmen erscheinen als Punkte und Linien in ihren Farben, der erste Akkord oben, die folgenden darunter. Die Punkte zählen die Töne jeder Stimme durch (1. 2. 3.), außer wenn `hts` dort Halbtonschritte zeigt. Töne einer Stimme, die auf derselben Taste zu dicht beieinander lägen, teilen sich einen Punkt. Die Klaviatur der Seite zeigt Aufgaben mit eigener Klaviatur nicht. In `<qlef-notenblatt>` mit mehreren Fassungen gehört jede Klaviatur zu den Noten nach ihr, bis zur nächsten Klaviatur. Bei `<qlef-intervall>` stellt eine hineingeschriebene Klaviatur die eingebaute ein. Das schließende `</qlef-klaviatur>` darf fehlen. Bei einer Klaviatur für die ganze Seite setzt du es besser: Ohne erscheint alles, was im selben Element nach ihr kommt, erst, wenn die Seite fertig geladen ist.

| Attribut | Wirkung |
|---|---|
| `umfang="C3 C5"` | tiefste und höchste Taste. Töne außerhalb fehlen, die Konsole meldet das. Ohne Angabe F3 bis C6, bei Bedarf weiter |
| `notenzeile="violine"` | Noten unter den Tasten, auch `"bass"` oder `"violine bass"` |
| `tastenlicht="unten"` | klingende Tasten nur unten markiert, die Farbe der markierten Töne bleibt sichtbar |
| `klebt` | bleibt beim Scrollen oben, Tasten höchstens 980 px breit, änderbar mit der CSS-Variablen `--qlef-klaviatur-breite` |
| `klang="flöte"` | eigener Klang, auch mit Lautstärke wie `rhodes 60`. Sonst klingt sie wie ihre Aufgabe, ohne Aufgabe wie ein Klavier |
| `zu-id="…"` | bindet eine Klaviatur außerhalb an das Beispiel mit dieser `id` |

## `<qlef-markieren>`

Lernende tippen Töne an und prüfen mit „Checken“ ihr Ergebnis. Noch einmal antippen löscht die Markierung.

| Attribut | Bedeutung |
|---|---|
| ohne `stimmen` | alle leitereigenen Töne antippen |
| `stimmen="3"` | 1 bis 4 Stimmen durch die Akkorde verfolgen |
| `stimmen="bass"` | nur die Basstöne verfolgen |
| `hts` | Halbtonschritte an jeder Linie, in den Noten als Zahl („2“), auf der Klaviatur als Schild („2 HTS“) |
| `hts="klaviatur"` | nur auf der Klaviatur, mit `hts="noten"` nur in den Noten |
| `intervalle` | je markiertem Tonschritt ein Knopf, der ihn wiederholt spielt |
| `gesucht="Tritonus"` | zwei Töne antippen, die dieses Intervall ergeben, nacheinander oder im selben Akkord. Auch `kleine Terz`, `Terz` (jede Größe) oder `5` (Halbtonschritte). `stimmen` gilt dann nicht |
| `hilfe="stufen klaviatur button"` | nur wenn in `gesucht` ein Intervall steht, siehe unten |
| `graue-takte="1"` | diese Takte sind nur zum Hören da, mehrere mit Leerzeichen: `graue-takte="1 3"`. Gezählt wird ab 1, ein Auftakt zählt mit |

Steht in `gesucht` ein Intervall, prüft „Checken“ das Intervall selbst. Mit `loesung` stehen passende Stellen zum Aufklappen da, mit `loesung="…"` dein eigener Text. Bei Namen wie `kleine Terz` zählt auch die Schreibweise (D – E♯ ist keine), beim Tritonus und bei Zahlen nur der Klang. Intervalle über eine Oktave hinaus gelten nicht.

Mit `hilfe` ist zu den beiden markierten Tönen dasselbe zu sehen wie bei `<qlef-bestimmen>`: `stufen` zeigt in den Noten die Stammtöne dazwischen mit I. II. III., `klaviatur` auf der Klaviatur die Halbtonschritte als Punkte und Linien. Die übrigen Noten werden solange grau. Klingen beide Töne zugleich, steht die Reihe rechts neben dem Akkord. Ohne eins der beiden Wörter gibt es beides, mit dem Zusatz `button` erst nach Druck auf „Hilfe“.

Linien verbinden, was markiert ist, auch über ausgelassene Akkorde hinweg. Ob etwas fehlt, sagt erst „Checken“, wie viel, nur solange `fehler-markieren` an ist.

„Checken“ vergleicht mit dem Gesuchten. In `gesucht` steht deshalb eine Tonart oder eine Folge von Tönen:

    <qlef-markieren gesucht="E-Dorisch: E F♯ G A H C♯ D">
    <qlef-markieren stimmen="bass" gesucht="E C F♯ E">
    <qlef-markieren stimmen="3" gesucht="E D♯ E / G F♯ G / H H H">

Ohne eigenen Text in `gesucht` schlägt die Engine vor: die passende Tonart, den tiefsten Ton der untersten Notenzeile oder die kürzesten Wege aller Stimmen. Gleich kurze Wege gelten alle als richtig. Wege schlägt sie nur vor, wenn immer genau so viele Töne klingen wie Stimmen verlangt sind, sonst fehlt der Knopf „Checken“. Bei zerlegten Akkorden im Bass passt der Vorschlag oft nicht, dort die Basstöne selbst angeben.

Farben: `--qlef-eigen`, `--qlef-falsch`, `--qlef-stimme-1` bis `--qlef-stimme-4`.

## `<qlef-bestimmen>`: Intervalle bestimmen

Unter je zwei aufeinanderfolgenden Tönen einer Melodie steht ein Feld mit „+“. Antippen öffnet die Auswahl, dort geben die Lernenden das Intervall selbst an.

    <qlef-bestimmen>
      <script type="application/xml"> … MusicXML … </script>
    </qlef-bestimmen>

| `aufgabe` | Das wird eingetragen |
|---|---|
| `name` (voreingestellt) | das genaue Intervall, etwa „kleine Terz“ |
| `stufe` | nur grob: Prime bis Oktave |
| `hts` | nur die Halbtonschritte, 0 bis 12 |
| `stufe hts name` | Unteraufgaben nacheinander an denselben Noten, in dieser Reihenfolge. Ist eine richtig gecheckt, kommt die nächste, das Ergebnis bleibt im Feld stehen. Auch zwei gehen, etwa `hts name` |

`checken` und `fehler-markieren` wirken wie sonst. Bei mehreren Unteraufgaben ist der Knopf „Checken“ immer da, weil es ohne ihn nicht weiterginge. `loesung` nennt nur, was gefragt ist. `gesucht` hat keine Wirkung: Die Noten legen die Lösung fest.

Gelesen wird die oberste Notenzeile, bei mehreren Tönen zugleich der höchste. Haltebögen zählen als ein Ton, Pausen trennen nicht. Intervalle über eine Oktave hinaus bekommen kein Feld, die Konsole meldet das. Bei `hts` zählt der Klang, bei `stufe` und `name` die Schreibweise. Solange ein Feld offen ist oder die Maus darauf steht, leuchten seine beiden Töne in den Noten und auf der Klaviatur. Die Auswahl öffnet sich immer unter dem Feld.

| `hilfe` | Das ist zum Intervall des Felds zu sehen |
|---|---|
| `stufen` | in den Noten die Stammtöne vom unteren zum oberen Ton, darunter I. II. III. |
| `klaviatur` | auf der Klaviatur die Halbtonschritte als Punkte und Linien |

Ohne eins der beiden Wörter gibt es beides. Mit dem Zusatz `button` erscheint die Hilfe erst nach Druck auf „Hilfe“, etwa `hilfe="stufen klaviatur button"`. Ist dann kein Feld offen, geht eins auf.

Auf Papier bleiben leere Felder zum Ausfüllen stehen.

## Schrittweise erklären: `<qlef-schritte>`

Ein Beispiel baut sich Schritt für Schritt auf. Jedes `<li>` ist ein Schritt mit Text, neue Töne erscheinen und klingen. Unter dem Text blättern zwei Pfeile, und jeder Punkt dazwischen springt direkt zu seinem Schritt. Im letzten Schritt führt der rechte Pfeil zurück zum Anfang. Beim ersten Mal wartet der rechte Pfeil, bis der Schritt abgelaufen ist. Die Punkte springen jederzeit. Vorwärts läuft der Schritt ab, zurück steht er sofort da. Der Lautsprecher spielt ihn noch einmal.

    <qlef-schritte tonart="E-Moll">
      <script type="application/xml"> … ein Akkord H E G … </script>
      <ol>
        <li data-add="alle:1">Wie heißt dieser Akkord?</li>
        <li data-add="tonname:1" data-play="1">Bestimme die Töne: H, E und G.</li>
        <li data-update="1:Em">Das H wandert eine Oktave nach oben. Jetzt liegt alles in Terzen.</li>
        <li data-add="name:1 stufe:1" data-play="1">Der Akkord heißt <b>Em</b>.</li>
      </ol>
    </qlef-schritte>

Eine Spalte ist ein Einsatz (alle Noten, die gleichzeitig beginnen), gezählt ab 1 ohne Pausen. `ton:2-8` meint Spalte 2 bis 8, `ton` allein alle Spalten.

| Am `<li>` | Bedeutung |
|---|---|
| `data-add`, `data-remove` | Teile erscheinen oder verschwinden: `ton`, `terz`, `quinte`, `septime` (von unten gezählt), `alle`, `tonname`, `stufe`, `name` (Akkord), `zahl`, `schritt` (Halb- oder Ganzton zur vorigen Spalte) |
| `data-update="1:Em"` | das Ziel: Was soll in der Spalte stehen? Jeder Ton wandert von selbst dorthin, siehe unten |
| `data-color="1-3"` | diese Töne und alle gleichen im Beispiel bekommen Farben |
| `data-play="1-7"` | diese Spalten klingen, sonst die neuen. Leer: nichts klingt |
| `data-tempo="80"` | im notierten Rhythmus. Leer: Tempo des Stücks |

| Am Element | Bedeutung |
|---|---|
| `tonart="E-Moll"` | Bezug der Stufen, sonst der Vorschlag der Engine |
| `namen="Em F♯° *"`, `stufen="i ii° *"` | ersetzen Akkordnamen und Stufen, ein Eintrag pro Spalte, `*` = nichts. Ohne `namen` gelten die Akkordsymbole der Datei, sonst die Töne |
| `merksatz` | ein Wort unter jedem Schrittzeichen der Tonleiter. Eigene Wörter wandern mit ihrem Ton. Ohne Wert wählt die Engine den passenden Satz |
| `farben="4 3 0 1"` | eigene Farbnummer pro Spalte für `data-color`, gleicher Ton = gleiche Nummer. Farbverlauf wie bei `<qlef-notenblatt notenfarben>` |
| `leiter="1-8"` | Spalten der Tonleiter (Grundton bis Oktave) für `merksatz` und `zahl`, sonst alle |
| `vorlage` | zeigt die Schritte als HTML zum Kopieren und Ändern |

Erscheinen im ersten Schritt mehrere Töne nacheinander, sind die Notenlinien beim Öffnen noch leer. Der erste Klick auf „Weiter“, „Anhören“ oder den Play-Knopf baut ihn mit Klang auf. Mit `data-play=""` steht er sofort da.

Ohne `<ol>` und bei hochgeladenen Stücken schlägt die Engine die Schritte vor: bei Akkorden Töne bestimmen, umschichten und benennen (höchstens sechs verschiedene), sonst neue Töne sammeln, Grundton und Tonart suchen. Mit `vorlage` lässt sich dieser Vorschlag übernehmen und umschreiben. Bei jedem Schritt meldet das Element `qlef-step` mit `detail.step` und `detail.total`.

`data-update` versteht diese Ziele, mehrere trennt ein Leerzeichen:

| Ziel | Was danach dort steht |
|---|---|
| `1:Em`, `1:Em/H` | der Akkord in Grundstellung oder mit diesem Basston, in der engen Lage, für die sich die Töne am wenigsten bewegen |
| `1:E4+H4+G5` | genau diese Töne |
| `1-8:F-Dur`, `1-8:D-Dorisch` | die Tonleiter vom Grundton bis zur Oktave. Gehört der neue Grundton schon zur alten, wandern die Töne nacheinander |

Gleiche Töne bleiben dieselben, die übrigen gehen zum nächsten freien Platz. Akkordname, Stufe und Schrittzeichen passen sich an. Erst kommt die Bewegung, danach erscheint oder verschwindet, was im selben Schritt in `data-add` und `data-remove` steht. Bei Akkorden über zwei Notenzeilen am besten jeden Ton nennen. Balken erscheinen erst wieder, wenn alle Töne angekommen sind.

Farbe neuer Töne: `--qlef-neu`, Helligkeit der Tonfarben: `--qlef-tonhell` (auf dunklem Papier etwa 70%).

## `<qlef-eintragen>`: Töne eintragen

Eine leere Notenzeile zum Antippen. „Checken“ färbt falsche Töne rot. Antippen setzt einen Ton oder spielt den, der schon da ist. Ziehen verschiebt ihn. Am Ton stehen dann ♯, ♮ und ♭ zur Wahl. Solange die Auswahl offen ist, bleibt der Ton markiert.

    <qlef-eintragen gesucht="E-Moll" hilfe="merksatz klaviatur"></qlef-eintragen>

    <qlef-eintragen aufgabe="tonvorrat" gesucht="C D E♭ E F♯ G A B♭ H"></qlef-eintragen>

    <qlef-eintragen aufgabe="akkord" gesucht="Em C H"></qlef-eintragen>

    <qlef-eintragen abspielen loesung hilfe="schritte">
      <script type="application/xml"> … MusicXML … </script>
    </qlef-eintragen>

| `aufgabe` | So wird gecheckt |
|---|---|
| `tonleiter` (voreingestellt) | vom Grundton bis zur Oktave der Reihe nach, auf Wunsch eine Oktave höher |
| `tonvorrat` | beliebig viele Töne, die Reihenfolge ist egal. Gesucht ist jede vorkommende Tonhöhe, bei C4 und C5 also beide, in der richtigen Lage. Das gilt für Töne eines Stücks und für `gesucht` mit Oktavzahl (`C4 E4 G4 C5`). Ein Ton ohne Oktavzahl darf immer in jeder Lage stehen |
| `tonvorrat-reduziert` | wie `tonvorrat`, aber jeder Ton nur einmal, die Oktave ist egal. Reicht ein Stück über die Notenzeile hinaus (A3 bis C6), geht nur das |
| `tonvorrat tonvorrat-reduziert` | zwei Unteraufgaben: erst alle Tonhöhen, dann reduzieren. Ist der erste Schritt richtig gecheckt, stehen die Töne fest, und man markiert in derselben Zeile jeden Ton einmal, in welcher Oktave, ist egal. Antippen markiert und löscht die Markierung wie in `<qlef-markieren>`. Stimmt auch das, bleibt nur der reduzierte Tonvorrat stehen, nach Höhe geordnet. „Checken“ ist hier auch ohne `checken` da |
| `akkord` | ein Platz pro Akkord, die Töne stehen übereinander. Umkehrungen und Verdopplungen gelten auch. ✕ neben dem Ton löscht ihn, die Pfeile versetzen ihn um eine Oktave |

Andere Wörter lassen sich hier nicht verbinden. Kennt `aufgabe` ein Wort oder eine Verbindung nicht, steht eine Warnung in der Konsole des Browsers.

| Attribut | Bedeutung |
|---|---|
| `gesucht` | ein Name oder Töne, siehe unten |
| `notenzeile` | Schlüssel: `violine` (voreingestellt, A3 bis C6), `bass` (C2 bis E4) oder `violine bass` für beide Zeilen wie am Klavier (E2 bis C6). Dort steht alles ab C4 oben |
| `slots` | Zahl der Plätze, wenn nichts gesucht ist, sonst 8. Beim Tonvorrat auch mehr Plätze als gesuchte Töne, damit die Zahl der Plätze nichts verrät |
| `hilfe="…"` | Hilfe bei Tonleiter und Akkord, von Anfang an zu sehen und bei jeder Änderung aktuell. Mehrere Wörter mit Leerzeichen |
| `hilfe="… button"` | dieselbe Hilfe erst nach Druck auf „Hilfe“, etwa `merksatz klaviatur button` |
| `hilfe="schritte"` | Tonleiter: Zeichen zwischen den eingetragenen Tönen, auch wenn sie falsch sind: Winkel = Halbton, eckige Klammer = Ganzton, Bogen = übermäßige Sekunde, gestrichelt = anderer Abstand mit Zahl der Halbtonschritte |
| `hilfe="merksatz"` | dazu die Wörter der gesuchten Tonleiter. Das hilft stärker, weil „hat“ und „Haar“ die Halbtöne verraten. |
| `hilfe="merksatz+"` | wie `merksatz`, und was nicht zu seinem Wort passt, ist sofort rot hinterlegt. Die stärkste Hilfe, fast wie ein mitlaufendes Checken. Bei `kontext="leisten"` bleibt das Rot aus |
| `hilfe="schritte klaviatur"` | die Zeichen auch auf den Tasten, geht genauso mit `merksatz klaviatur` |
| `merksatz="…"` | eigene Wörter für `hilfe="merksatz"`, sonst wählt die Engine den Satz für Dur, Moll, Kirchentonarten oder harmonisch Moll |
| `abspielen` | Play-Knopf auch über der Eingabe |

Beim Akkord:

| `hilfe` | Das ist zu sehen |
|---|---|
| `intervalle` | Zahl der Halbtonschritte zwischen den eingetragenen Tönen, etwa (4), auch wenn sie falsch sind |
| `bauplan` | dazu der Aufbau des gesuchten Akkords unter dem Platz, der Grundton unten. Namen stehen in `AKKORDE` in `core/analysis.js` |
| `terzen` | die eingetragenen Töne klein daneben, in Terzen umgeschichtet. Der unterste ist der Grundton. Geht das nicht auf, steht dort „keine Terzen“ |
| `klaviatur` | Punkte und Linien mit der Zahl der Halbtonschritte auf den Tasten, nur vom zuletzt bearbeiteten Akkord |

Alles zusammen: `hilfe="bauplan terzen klaviatur"`. Auf Handys wird die Schrift dabei klein.

Mit `button` erscheint die Hilfe auch von selbst, sobald beim Checken alles stimmt. Bei der nächsten Änderung verschwindet sie dann wieder, außer der Button ist gedrückt. Einen Schritt oder ein Intervall antippen spielt beide Töne und zeigt sie auf der Klaviatur. Beim Tonvorrat gibt es keine Hilfe.

**Namen für `gesucht`:** Eine Tonleiter wie `E-Moll` oder Akkorde wie `Em C H`, siehe [Namen](#namen).

**Töne für `gesucht`:** `E F♯ G A`. Bei der Tonleiter liegt jeder über dem vorigen, mit Oktavzahl (`E5 D5 C5`) gilt genau diese Lage.

**Mit Stück und ohne `gesucht`:** Bei der Tonleiter schlägt die Engine die des Stücks vor und lässt auch die Tonart mit denselben Tönen gelten (G-Dur und E-Moll). Beim Tonvorrat sind alle Tonhöhen gesucht, die im Stück vorkommen, mit `tonvorrat-reduziert` jeder Ton nur einmal. Akkorde schlägt sie nicht vor.

Die Notenzeile reicht von A3 bis C6 im Violinschlüssel. `--qlef-falsch` ist die Farbe falscher Töne.

## Namen

Alle Aufgabentypen lesen Namen gleich, in jedem Attribut.

- **Töne:** `F♯`, `F#` und `Fis` bedeuten dasselbe, ebenso `E♭`, `Eb` und `Es`. `B` ist B♭, der Ton darüber heißt `H`. Mit Oktave: `F♯4`, `Es4`.
- **Tonleitern:** `E-Moll`, `fis-moll`, `B-Dur`, `E-Mixolydisch`, `A harmonisch Moll`, `C melodisch Moll` (aufwärts), `A-Moll-Pentatonik`. Dazu alle Kirchentonarten und Modi der harmonischen Molltonleiter. Groß und klein ist egal.
- **Akkorde:** `Em`, `Fism`, `C`, `H°`, `G+`, `D7`, `Cmaj7`, `Am7`, `Am(maj7)`, `Hm7♭5`, `H°7`, `C+7`, `C+maj7`, `Dsus2`, `Dsus4`, `D7sus4`, `C6`, `Am6`.

Was sich nicht lesen lässt, meldet die Aufgabe unter den Noten. Beim Markieren erscheint die Meldung erst nach „Checken“. Neue Tonleitern und Akkorde sind je ein Eintrag in `LEITERN` und `AKKORDE` in `core/analysis.js`.

## Drucken

Vor dem Druck zeichnet die Engine alle sichtbaren Noten in Papierbreite neu, danach wieder wie vorher. `--qlef-druckbreite` ändert die Breite (sonst `680px`, passend zu A4 im Hochformat). Knöpfe fehlen auf dem Papier. Ausgeblendete Teile blendet die Seite selbst ein, und zwar in einem Skript bei `beforeprint`; nur mit `@media print` bleiben sie ohne Noten.

## Klaviatur unter einer festen Kopfzeile

`--qlef-klaviatur-oben:60px` hält `<qlef-klaviatur klebt>` unter einer Kopfzeile von 60 px. Ihre eigene Höhe meldet sie als `--qlef-klaviatur-platz` am `<html>`, für `scroll-padding-top`.

## Aussehen

Farben und Schriften lädt `qlef-components.js` mit. Hell gilt von selbst, Dunkel mit `data-stil="dunkel"` am `<html>` oder an einer einzelnen Component. Ändern lässt sich alles mit CSS-Variablen, und Angaben der Seite gewinnen immer:

    :root{--qlef-akzent:#2fd6c4;--qlef-schrift:Arial}

Alle Variablen mit Beispielen stehen in `reference.html` unter „Aussehen“, die Werte in `css/styles.css`.

## `<qlef-harmonie>`: Harmonisieren

Unter der Melodie steht eine zweite Notenzeile. Auf einen Takt tippen, einen Akkord in Stufen wählen, der Takt klingt sofort mit der Melodie.

    <qlef-harmonie id="lied" abspielen loesung merken tonart="E-Moll" stufen="i II iv V" gesucht="i iv – V">
      <script type="application/xml"> … MusicXML … </script>
    </qlef-harmonie>

| Attribut | Bedeutung |
|---|---|
| `tonart` | „E-Moll“, „fis-moll“, „E-Dorisch“, „A-harmonisch Moll“, siehe [Namen](#namen). Sonst bestimmt die Engine sie aus der Melodie |
| `leiter` | eigene Leiter statt `tonart`, Grundton zuerst: `E F♯ G A H C D` |
| `stufen` | nur diese Stufen anbieten, sonst die üblichen der Tonart |
| `gesucht` | ein Akkord pro Takt, `–` für einen leeren, `I/V` für zwei Akkorde im Takt. Anderer Text erscheint unverändert, hat dann aber keinen Knopf zum Anhören |
| `aufgabe` | `stufe` (gilt ohne das Attribut): Stufe wählen, die Noten kommen von selbst. `akkord`: Töne selbst eintragen, die Stufe kommt von selbst. `stufe akkord`: beides nacheinander, siehe unten |
| `lage="weit"` | Akkorde in weiter Lage im Bassschlüssel: Grundton unten, darüber Quinte und Dezime. Sonst eng im Violinschlüssel, mit Umkehrungen |
| `merken` | das Gerät merkt sich die Akkorde, siehe [Merken](#merken) |
| `export` | Knopf über den Noten: speichert Melodie und eigene Akkorde als MusicXML-Datei, mit Tempo und Akkordsymbolen. Bei `aufgabe="stufe akkord"` stehen die Akkorde erst im zweiten Schritt darin |

Neben einem gesetzten Akkord steht ein kleines Plus für einen zweiten im selben Takt. Er beginnt in der Taktmitte, im 3/4-Takt auf Zählzeit 3, im 5/4-Takt auf Zählzeit 4. Auftakte lassen sich nicht teilen.

Mit `aufgabe="akkord"` öffnet ein Takt statt der Stufen eine kleine Notenzeile. Was dort steht, erscheint auch im Stück. Bei einem Dreiklang, Septakkord oder Sus-Akkord zeigt der Kasten Stufe und Namen, in jeder Umkehrung, sonst ein `?`. Septakkorde heißen `V7`, `ii7`, `Imaj7` oder `vii7♭5`. Bei Sus-Akkorden steht die Stufe immer groß, `IIsus`, und der Name darunter sagt `Esus2` oder `Esus4`. Mit Septime heißt es `V7sus`, darunter `A7sus4`. G – A – D ist beides, `Gsus2` und `Dsus4`: Der tiefste Ton gilt als Grundton. Sextakkorde wie `C6` gibt es nicht, diese Töne heißen `Am7`. Die Schreibweise zählt: F – G♯ – C ist kein f-Moll. Zur Auswahl bei `aufgabe="stufe"` stehen weiterhin nur Dreiklänge. Gecheckt wird nichts, weil es mehrere gute Lösungen gibt.

Mit `aufgabe="stufe akkord"` wählt man zuerst nur die Stufen. Die Akkorde sind zu hören, aber Noten, Namen und Tasten bleiben verborgen. Nach „Weiter zu den Noten“ stehen die Stufen fest und werden selbst in Noten umgesetzt. „Checken“ vergleicht die Töne mit der gewählten Stufe, auch ohne `gesucht`. Zu `V` gehört der Dreiklang, ein `V7` passt nicht. Die Lage ist frei, nur bei Slash-Stufen wie `V/D♯` zählt der Basston. „Stufen ändern“ führt zurück, Töne bleiben stehen, wo sich die Stufe nicht ändert. `fehler-markieren` ist hier von selbst an.

Bei eigenen Tönen bestimmt `lage` nur die Notenzeile, im Stück und im Editor: ohne das Attribut Violinschlüssel, mit `weit` Bassschlüssel, mit `vierstimmig` beide wie am Klavier. Wie weit die Töne auseinanderliegen und wie viele es sind, ist frei. Im Klaviersatz steht alles ab C4 oben.

`hilfe` hilft beim Eintragen: `intervalle` zeigt neben dem Akkord die Zahl der Halbtonschritte, `terzen` die Töne in Terzen umgeschichtet, `klaviatur` Punkte und Linien auf den Tasten. Mehrere Wörter gehen. Mit dem Zusatz `button` erscheint die Hilfe erst nach Druck auf die Lampe im Popover.

Stufen: groß = Dur, klein = Moll, `°` vermindert, `+` übermäßig. Die Zahl zählt wie in Dur, in Moll heißt es also `♭III`, `♭VI`, `♭VII`. Leiterfremde Akkorde sind leicht eingefärbt, die Farben kommen aus `--qlef-eigen` und `--qlef-fremd`.
Bei hochgeladenen Stücken gelten `tonart`, `leiter`, `stufen` und `gesucht` nicht, dafür lässt sich die Tonart auswählen. Der Lösungsvorschlag sucht Akkorde, die viel Melodie enthalten. Er kennt nur die angebotenen Stufen und einen Akkord pro Takt.

Eigene Markierungen legt das Projekt direkt nach `qlef-components.js` fest, die Engine bringt keine mit:

    <script>QLEF.marken=[
      {name:'Jinx-Akkord',wenn:a=>a.stufe==='II',css:'box-shadow:0 0 10px 2px #d63fb0'},
      {name:'Zaun-Wechsel',wechsel:(a,b)=>a.dur&&b.dur&&[1,11].includes((b.grund-a.grund+12)%12),css:'text-decoration:underline'}
    ]</script>

`wenn` prüft einen Akkord, `wechsel` zwei benachbarte. Bei `wechsel` gelten `cssVon` und `cssNach` nur für den ersten oder zweiten Kasten. Den Namen lesen Bildschirmleser vor. Alle Eigenschaften eines Akkords stehen im Kopf von `elements/harmonize.js`.

## `<qlef-stufen>`: Stufen eintragen

Akkordkästen ohne Noten und ohne MusicXML. Auf einen Kasten tippen, im Popover die Stufe wählen. Ein Plus heißt: Hier fehlt noch etwas.

    <qlef-stufen tonart="E-Moll" akkorde="Em Am H C"></qlef-stufen>

| Attribut | Bedeutung |
|---|---|
| `akkorde` | Akkordnamen: Dur ohne Zusatz, `m`, `°`, `+`. Bei Zusätzen wie `maj7`, `7`, `add9` oder `/G` zählt nur der Dreiklang |
| `tonart`, `leiter` | wie bei `<qlef-harmonie>`, eins von beiden ist nötig |
| `checken` | Knopf „Checken“, von selbst da. Stimmt alles, erscheinen Farben und eigene Markierungen. Mit `checken="false"` wird nichts geprüft oder verraten |
| `fehler-markieren` | von selbst an: Beim Checken werden falsche Stufen rot, richtige bekommen ihre Farben sofort. Mit `fehler-markieren="false"` meldet „Checken“ nur richtig oder falsch |
| `gesucht` | ein Eintrag pro Akkord, nur nötig, wenn nicht die berechnete Lösung gelten soll. Genau dieser Eintrag ist dann richtig, `?` heißt nicht leitereigen. Alles daraus steht immer zur Wahl |
| `stufen` | nur diese Stufen und die aus `gesucht` anbieten, sonst alle üblichen |
| `leiterfremd` | `bestimmen` (voreingestellt): auch leiterfremde Akkorde brauchen ihre genaue Stufe. `auslassen`: Die Auswahl zeigt nur leitereigene Stufen und dazu „? nicht leitereigen“, das bei leiterfremden Akkorden richtig ist. Leiterfremde Stufen stehen nur zur Wahl, wenn sie in `gesucht` oder `stufen` vorkommen. |
| `hilfe` | in der Auswahl sind die leitereigenen Stufen blau umrandet, mit `hilfe="button"` erst nach Druck auf „Hilfe“. Stehen nur leitereigene zur Wahl, fehlt der Knopf |
| `merken` | das Gerät merkt sich Eingabe und Siegel, siehe [Merken](#merken) |

Verglichen wird der Klang, H in B♭-Moll gilt also als `♭II`. Leitereigen sind die Dreiklänge, die entstehen, wenn man auf jedem Ton der Leiter zwei Terzen schichtet. Dabei zählt die Schreibweise: In A-harmonisch Moll ist F – G♯ – C kein f-Moll. In den [Ereignissen](#ereignisse) heißt `?` nicht leitereigen. Nach dem Checken erklärt eine Legende unter den Kästen die Farben, ihr Platz ist von Anfang an frei. In der Werkstatt fehlt es, weil es kein Stück braucht.

## `<qlef-tafel>`: Tonleitern und Akkorde mit Beschriftung

Feste Beispiele zum Zeigen und Nachschlagen, ohne MusicXML.

    <qlef-tafel noten="A4+C5+E5 F4+A4+C5 E4+G♯4+H4" namen="Am F E" stufen="i ♭VI V" fremd="3"></qlef-tafel>

| Attribut | Bedeutung |
|---|---|
| `noten` | ganze Noten mit Oktave. `+` verbindet Töne zum Akkord, `\|` ist ein Taktstrich, `\|\|` ein Doppelstrich, `F♮4` zeigt das Auflösungszeichen immer |
| `namen`, `stufen`, `text` | ein Eintrag pro Spalte, `*` = nichts, `_` = Leerzeichen |
| `fremd`, `punkte` | Nummern von Spalten ab 1: leiterfremd mit Kasten, Punkt darunter |
| `tonnamen` | Namen der Töne, bei Akkorden der unterste |
| `schritte`, `merksatz` | Zeichen für HT, GT und ÜS, dazu ein Wort pro Schritt. Ohne Wert wählt die Engine den Satz |
| `farben` | feste Farbe pro Ton, mit Wert eine eigene Nummer pro Spalte |
| `marken` | eigene Markierungen, etwa `marken="ziel:2 schluss:1,2"` |

`abspielen`, `tempo`, `klaviatur` und `tonvorrat` gelten wie überall. Für `marken` braucht ein Eintrag in `QLEF.marken` ein `kurz` und ein `tafel`, die Angaben stehen im Kopf von `elements/chart.js`. Farben: `--qlef-eigen`, `--qlef-fremd`, `--qlef-tafel-kasten`, `--qlef-tafel-rahmen`, `--qlef-tafel-ht`, `--qlef-tafel-ues`, `--qlef-tafel-punkt` (`transparent` blendet die Punkte aus). Jede Zeile nutzt die ganze Breite, kurze Beispiele macht `style="width:40%"` schmaler. In der Werkstatt fehlt das Element, weil es kein Stück braucht.

## Neuer Aufgabentyp

Datei in `elements/` anlegen und in `qlef-components.js` unter `TEILE` eintragen, den Tag außerdem oben in `css/colors.css`, sonst fehlen die Farben:

    QLEF.typ('qlef-beispiel','Titel in der Werkstatt',class extends QLEF.Aufgabe{
      get standard(){return ['checken','fehler-markieren']} // diese Schalter sind von selbst an. Fragen immer mit this.ist('checken'), nie mit hasAttribute
      aufbau(){(this.pruefung=new QLEF.Pruefung(this,()=>this.regel())).legeKnopf()}   // einmal am Anfang
      get eingabe(){return ['E4',null]}                     // steht als answer in den Ereignissen
      get sicherung(){return this.eingabe}                  // für merken: was zum Wiederherstellen nötig ist, null heißt leer
      stelleHer(s){}                                        // trägt es wieder ein, Aufruf mit this.merken.stelleHer() nach dem ersten Zeichnen
      regel(){return {falsch:[],maengel:['Ein Ton fehlt noch.']}}   // was „Checken“ meldet, ohne maengel ist alles richtig
      male(){}                                              // neu anmalen, this.pruefung.falsch wird rot
      gezeichnet(){}                                        // nach jedem Zeichnen: Markierungen neu anbringen
      getippt(ton){super.getippt(ton)}                      // ein Notenkopf wurde angetippt
      moment(toene){super.moment(toene)}                    // daneben getippt
      vorschlag(){return '…'}                               // Lösung als Text
    });

Die Werkstatt übernimmt Titel und `vorschlag()` von selbst. Eigene Attribute bekommen dort ein Feld, wenn sie als vierte Angabe in `QLEF.typ` stehen, zum Beispiel `[['hts','Halbtonschritte zeigen'],['stimmen','Stimmen',[[null,'keine'],['3','drei']]]]`.

Farben im eigenen CSS nur als Rolle aus `css/colors.css` nennen, etwa `var(--akzent)` oder `var(--falsch)`. Seiten ändern sie weiter über `--qlef-akzent` und `--qlef-falsch`.

Beim Drehen des iPads zeichnet OSMD neu, danach sind alle SVG-Elemente andere. Zustand deshalb am Eintrag in `this.toene` merken (Reihenfolge bleibt gleich), nie am SVG.

`this.toene` enthält pro Notenkopf Tonhöhe, Name, Einsatz, Dauer, Takt und SVG, siehe Kopf von `core/score.js`. Weiter gibt es `this.gesucht` (dagegen wird gecheckt), `this.loesung` (steht zum Aufklappen da), `this.spiele(toene,fertig)`, `this.stoppe()`, `this.playknopf(name,tu)` (Play-Symbol rechts über den Noten, `knopf.zeige(true)` macht daraus Stopp), `this.zurueckknopf(name,tu)` (Refresh-Symbol links daneben, löscht erst beim zweiten Druck), `this.fussknopf(art,text,tu)` (Knopf in der Leiste unten, `art` ist `checken` oder `hilfe`), `new QLEF.Pruefung(this,regel)` (Checken, siehe Kopf von `core/check.js`), `this.klingt(toene)` und `this.imMoment(t)`.

### Ereignisse

Namen und Felder in `detail` sind englisch. Sie steigen bis `document` auf, `event.target` ist die Aufgabe.

| Ereignis | wann | `detail` |
|---|---|---|
| `qlef-change` | eine Eingabe wurde geändert oder gelöscht, beim Ziehen nach dem Loslassen | `answer`, `task` |
| `qlef-check` | nach „Checken“, außer die Eingabe lässt sich nicht prüfen | `correct`, `done`, `answer`, `task` |
| `qlef-submit` | nach „Absenden“ bei Aufgaben mit `kontext="leisten"`. `correct` ist `null`, wenn sich die Eingabe nicht prüfen lässt, bei `<qlef-harmonie>` immer, außer im zweiten Schritt von `aufgabe="stufe akkord"` | `correct`, `done`, `answer`, `task` |
| `qlef-help` | der Button „Hilfe“ wurde gedrückt (`hilfe="… button"`) | `open` |
| `qlef-progress` | am Anfang und bei jeder Änderung des Fortschritts, siehe [Merken](#merken) | `started`, `helped`, `solved` |
| `qlef-load` | ein Stück ist geladen | `xml`, `uploaded` |
| `qlef-render` | die Noten sind neu gezeichnet, auch beim Drehen des iPads | |
| `qlef-step` | anderer Schritt in `<qlef-schritte>` | `step`, `total` |
| `qlef-key` | eine Taste der Klaviatur wurde gespielt | `midi` |

`correct` ist `true` oder `false`, ohne zu verraten, wo der Fehler sitzt. `done` ist erst `true`, wenn auch keine Unteraufgabe mehr offen ist. `task` nennt die Unteraufgabe mit ihrem Wort aus `aufgabe`, etwa `hts` oder `tonvorrat-reduziert`. `answer` ist die Eingabe, `null` heißt leer oder unvollständig:

| Aufgabe | `answer` |
|---|---|
| `<qlef-stufen>` | `["i", "iv", null]` |
| `<qlef-bestimmen>` | `["kleine Terz", null]`, bei Halbtonschritten `[3, null]` |
| `<qlef-eintragen>` | `["E4", "F♯4", null]`, bei Akkorden `[["E4", "G4", "H4"], null]` |
| `<qlef-markieren>` | `["E4", "G4"]`, mit `stimmen="3"` eine Liste je Stimme |
| `<qlef-harmonie>` | `["i", "iv/V", null]`, ein Eintrag pro Takt, kein `qlef-check`. Bei eigenen Tönen je Takt eine Liste der Akkorde: `[[{"degree": "iv", "notes": ["A4", "C5", "E5"]}], null]`, `degree` ist `null`, wenn kein Akkord erkannt wird. `qlef-check` gibt es nur bei `aufgabe="stufe akkord"` |

    document.addEventListener('qlef-check', e => {
      if (e.detail.done) console.log(e.target.id + ' ist geschafft');
    });

`open` ist `true` beim Öffnen und `false` beim Schließen. Ist die Hilfe ohne `button` von Anfang an zu sehen oder erscheint sie nach richtigem Checken von selbst, kommt kein `qlef-help`. Ob sie schon genutzt wurde, merkt sich die Seite:

    const mitHilfe = new Set();
    document.addEventListener('qlef-help', e => {
      if (e.detail.open) mitHilfe.add(e.target);
    });
    document.addEventListener('qlef-check', e => {
      if (e.detail.done) console.log(mitHilfe.has(e.target) ? 'mit Hilfe geschafft' : 'ohne Hilfe geschafft');
    });

`qlef-sound` und `qlef-highlight` verbinden Noten und Klaviatur. Sie sind nur intern, ihr Inhalt kann sich ändern.

## Merken

Mit dem Attribut `merken` sind Eingabe und Siegel nach dem Neuladen wieder da: bei `<qlef-eintragen>`, `<qlef-markieren>`, `<qlef-bestimmen>`, `<qlef-stufen>` und `<qlef-harmonie>`. Gespeichert wird im `localStorage` des Browsers.

- Den Namen im Speicher berechnet die Aufgabe aus ihrem Tag und einem Hash über ihre Attribute und Noten. Eine `id` ist nicht nötig.
- Ändert sich die Aufgabe, beginnt sie neu. Attribute, die nur Aussehen oder Abspielen betreffen, zählen nicht mit. Die Liste steht oben in `core/remember.js`.
- Steht dieselbe Aufgabe noch einmal da, auch auf einer anderen Seite, gilt sie dort ebenfalls als gelöst.
- Zurücksetzen (runder Pfeil oben rechts) ist bei jeder Aufgabe mit Eingabe da, ohne Attribut, und löscht auch die gespeicherte Eingabe.
- Einmal gelöst bleibt gelöst, auch wenn danach etwas geändert oder gelöscht wird. Das bessere Siegel zählt.
- Hilfe und Lösung zählen auch nach dem Neuladen als genutzt.

Ein Lernpfad liest den Fortschritt an `element.fortschritt` oder hört auf `qlef-progress`. Beide nennen drei Felder, jedes `true` oder `false`:

| Feld | Bedeutung |
|---|---|
| `started` | gerade ist etwas eingetragen |
| `helped` | Hilfe oder Lösung war offen, bevor die Aufgabe gelöst war |
| `solved` | gelöst, auch wenn danach geändert oder gelöscht wurde. Ohne `helped` heißt es: ohne Hilfe gelöst |

Das Ereignis kommt auch ohne `merken` und auch für Aufgaben, die gerade nicht zu sehen sind. `<qlef-harmonie>` hat nur mit `aufgabe="stufe akkord"` ein „Checken“ und wird sonst nie `solved`.

    document.addEventListener('qlef-progress', e => {
      if (e.detail.solved) console.log(e.detail.helped ? 'mit Hilfe gelöst' : 'ohne Hilfe gelöst');
    });

Grenzen: Der Stand gilt für ein Gerät und einen Browser. Safari löscht ihn, wenn die Seite sieben Tage lang, an denen Safari benutzt wird, nicht bedient wurde. Als App auf dem Home-Bildschirm gilt das nicht. Per Doppelklick geöffnete Seiten (`file://`) haben meist jede ihren eigenen Speicher. Für Noten taugt der Stand nicht, er lässt sich im Browser ändern.

## Grenzen

- Wiederholungen und Vorschlagsnoten erscheinen, klingen aber nicht. Tempowechsel im Stück bleiben unbeachtet.
- Die Vorschläge vergleichen nur Töne mit Dur, Moll und harmonisch Moll. Modi, Blue Notes und Modulationen erkennen sie nicht.
- Die Notenzeile der Klaviatur reicht im Violinschlüssel von F3 bis C6, im Bassschlüssel von C2 bis F4, mit beiden bis H1 hinunter. Tiefere und höhere Töne fehlen dort, die Taste leuchtet trotzdem.

## Lizenzen

Die Qomponents stehen unter der [GNU AGPL 3.0](LICENSE), Copyright © 2026–2027 Jan Weigang.

- **Bildung:** kostenlos und ohne Nachfrage nutzbar. Eigene Aufgaben, Texte und Noten musst du nicht veröffentlichen.
- **Apps:** Wer eine App mit den Qomponents anbietet, muss ihren Quelltext unter AGPL-Bedingungen offenlegen. Bildungsapps sollen immer auch eine kostenlose Fassung oder eine Möglichkeit zum Selbsthosten haben.
- **Nennung:** „Qomponents von Jan Weigang“ gehört in die rechtlichen Hinweise der App oder Seite.

Genaueres steht in [additional-terms.md](additional-terms.md).

**Beiträge:** Wer Code beiträgt, stellt ihn unter die AGPL und erlaubt Jan Weigang, ihn auch unter anderen Lizenzen zu verwenden, etwa in einer Bezahl-App.

**Fremde Teile behalten ihre eigenen Lizenzen.** Dazu gehören OpenSheetMusicDisplay, die Aufnahmen von Klavier, Flöte und Rhodes, die Schriften und das Symbol zum Zurücksetzen. Urheber, Quellen und Lizenztexte stehen in [lib/README.md](lib/README.md). Wer die Library weitergibt, muss alle nennen.
