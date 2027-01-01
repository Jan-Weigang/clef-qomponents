# Tests

Nur für die Entwicklung. Keine Datei der Library verweist hierher, der Ordner kann in einer App also fehlen. Im ZIP von GitHub ist er nicht enthalten.

Im Hauptordner ausführen, gebraucht wird nur Node ab Version 20, kein npm:

    node --test

- Jede Datei `*.test.js` läuft von selbst mit.
- Die erwarteten Töne stehen als Text in den Tests und sind nicht aus den Tabellen in `analysis.js` berechnet. Sonst würde ein Fehler dort auch die Prüfung verfälschen.
- Geprüft wird nur, was eine Funktion zurückgibt, nicht wie sie rechnet.
