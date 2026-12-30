// Engine einbinden: nur diese eine Datei.   <script src="clef-qomponents/engine.js"></script>
// Sie lädt alle Teile in dieser Reihenfolge nach. Neuer Aufgabentyp: Datei in types/ anlegen und hier eintragen.
// Klassische Skripte statt Module, damit alles auch per Doppelklick (file://) läuft.
(function(){
  var TEILE=[
    'sound.js',
    'analysis.js',
    'score.js',
    'keyboard.js',
    'types/listen.js',
    'types/mark.js',
    'types/write.js',
    'types/harmonize.js',
    'types/degrees.js',
    'types/chart.js',
    'types/steps.js',
    'types/explore.js'
  ];
  var basis=document.currentScript.src.replace(/[^/]*$/,'');
  window.NOTEN={basis:basis,typen:{}};
  // Lädt ein Skript höchstens einmal
  var geladen={};
  NOTEN.skript=function(pfad){
    return geladen[pfad]=geladen[pfad]||new Promise(function(ja,nein){
      var s=document.createElement('script');s.src=basis+pfad;s.async=false;s.onload=ja;
      s.onerror=function(){nein(new Error(pfad+' fehlt'))};document.head.appendChild(s)})};
  NOTEN.bereit=Promise.all(TEILE.map(NOTEN.skript));
})();
