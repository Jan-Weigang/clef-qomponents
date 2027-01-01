# Tests

Nur für die Entwicklung. Keine Datei der Library verweist hierher, der Ordner kann in einer App also fehlen. Im ZIP von GitHub ist er nicht enthalten.

Im Hauptordner ausführen, gebraucht wird nur Node ab Version 20:

    node --test

Zusätzlich vergleicht `tonal.test.js` unsere Akkorde und Tonleitern mit der Library [Tonal](https://github.com/tonaljs/tonal) (MIT). Dafür einmal installieren, sonst wird der Vergleich übersprungen:

    cd tests && npm install

- Jede Datei `*.test.js` läuft von selbst mit.
- Die erwarteten Töne stehen als Text in den Tests und sind nicht aus den Tabellen in `analysis.js` berechnet. Sonst würde ein Fehler dort auch die Prüfung verfälschen.
- Geprüft wird nur, was eine Funktion zurückgibt, nicht wie sie rechnet.
- Die Aufgabentypen selbst prüfen Menschen in `reference.html`. Jede Option hat dort ein Beispiel, neue Optionen bekommen auch eines.
