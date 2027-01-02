// Qomponents, Copyright (C) 2026–2027 Jan Weigang. SPDX-License-Identifier: AGPL-3.0-only. Siehe LICENSE und additional-terms.md
// Qomponents einbinden: nur diese eine Datei.   <script src="clef-qomponents/qlef-components.js"></script>
// Sie lädt alle Teile in dieser Reihenfolge nach. core/: gemeinsame Teile ohne eigenen Tag. elements/: Dateien mit eigenem Tag.
// Neues Element: Datei in elements/ anlegen, hier eintragen und den Tag oben in css/colors.css ergänzen.
// Klassische Skripte statt Module, damit alles auch per Doppelklick (file://) läuft.
(function () {
  var TEILE = [
    'core/helpers.js',
    'core/component.js',
    'core/seal.js',
    'core/check.js',
    'core/subtasks.js',
    'core/remember.js',
    'core/sound.js',
    'core/instruments.js',
    'core/player.js',
    'core/sequence.js',
    'core/analysis.js',
    'core/numerals.js',
    'core/voice-leading.js',
    'core/typical-chords.js',
    'core/mnemonic.js',
    'core/targets.js',
    'core/versions.js',
    'core/motion.js',
    'core/glyphs.js',
    'core/buttons.js',
    'core/export.js',
    'core/chord-staff.js',
    'core/notenames.js',
    'core/interval-steps.js',
    'core/touch.js',
    'core/key-hint.js',
    'core/write-help.js',
    'core/score.js',
    'core/explore.js',
    'elements/keyboard.js',
    'elements/sheet.js',
    'elements/mark.js',
    'elements/determine.js',
    'elements/write.js',
    'elements/harmonize.js',
    'elements/degrees.js',
    'elements/chart.js',
    'elements/steps.js',
    'elements/interval.js',
    'elements/modes.js',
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
  // Farben, Aussehen und Schriften sind echtes CSS und gelten für die ganze Seite. Das übrige CSS der Bausteine steht in ihren Skripten
  QLEF.aussehen = Promise.all(
    ['css/colors.css', 'css/styles.css', 'css/fonts.css'].map(function (pfad) {
      return new Promise(function (ja, nein) {
        var l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = basis + pfad;
        l.onload = ja;
        l.onerror = function () {
          nein(new Error(pfad + ' fehlt'));
        };
        document.head.appendChild(l);
      });
    }),
  );
  QLEF.bereit = Promise.all([QLEF.aussehen].concat(TEILE.map(QLEF.skript)));
})();
