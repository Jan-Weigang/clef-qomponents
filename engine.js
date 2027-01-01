// Engine einbinden: nur diese eine Datei.   <script src="clef-qomponents/engine.js"></script>
// Sie lädt alle Teile in dieser Reihenfolge nach. Neuer Aufgabentyp: Datei in types/ anlegen und hier eintragen.
// Klassische Skripte statt Module, damit alles auch per Doppelklick (file://) läuft.
(function () {
  var TEILE = [
    'helpers.js',
    'component.js',
    'check.js',
    'remember.js',
    'sound.js',
    'player.js',
    'analysis.js',
    'score.js',
    'keyboard.js',
    'types/sheet.js',
    'types/mark.js',
    'types/determine.js',
    'types/write.js',
    'types/harmonize.js',
    'types/degrees.js',
    'types/chart.js',
    'types/steps.js',
    'types/explore.js',
  ];
  var basis = document.currentScript.src.replace(/[^/]*$/, '');
  window.QLEF = { basis: basis, typen: {} };
  // Lädt ein Skript höchstens einmal
  var geladen = {};
  QLEF.skript = function (pfad) {
    return (geladen[pfad] =
      geladen[pfad] ||
      new Promise(function (ja, nein) {
        var s = document.createElement('script');
        s.src = basis + pfad;
        s.async = false;
        s.onload = ja;
        s.onerror = function () {
          nein(new Error(pfad + ' fehlt'));
        };
        document.head.appendChild(s);
      }));
  };
  // Die Farben sind echtes CSS und gelten für die ganze Seite. Das übrige CSS der Bausteine steht in ihren Skripten
  var farben = new Promise(function (ja, nein) {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = basis + 'colors.css';
    l.onload = ja;
    l.onerror = function () {
      nein(new Error('colors.css fehlt'));
    };
    document.head.appendChild(l);
  });
  QLEF.bereit = Promise.all([farben].concat(TEILE.map(QLEF.skript)));
})();
