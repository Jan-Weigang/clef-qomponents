// Bauteil Bewegung: eine Uhr für alles, was sich in den Noten bewegt.
//   var halt = QLEF.bewege(1100, p => …, fertig)   ruft p von 0 bis 1 auf, am Ende genau 1. halt() bricht ab, ohne fertig
//   QLEF.bewege(ms, tu, fertig, x => x)            eigener Verlauf statt sanft los und sanft an
//   QLEF.ruhig()                                   wünscht sich die Person am Gerät weniger Bewegung?
// Für Text und Knöpfe genügen CSS oder element.animate(). In den Noten bewusst kein CSS und keine Web Animations: Der Browser legt animierte Teile sonst auf eigene Ebenen und zeichnet sie dort etwas anders.
// Man sähe dann bei jedem Start und jedem Ende einen kleinen Sprung.
(function () {
  // wie cubic-bezier(.45,0,.25,1): sanft los, sanfter an
  function sanft(x) {
    var a = 0,
      b = 1,
      f = (t, p, q) => 3 * (1 - t) * (1 - t) * t * p + 3 * (1 - t) * t * t * q + t * t * t;
    for (var i = 0; i < 20; i++) {
      var t = (a + b) / 2;
      if (f(t, 0.45, 0.25) < x) a = t;
      else b = t;
    }
    return f(a, 0, 1);
  }
  QLEF.ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  QLEF.bewege = function (dauer, tu, fertig, verlauf = sanft) {
    var ab = performance.now(),
      aus = false;
    tu(0);
    function bild() {
      if (aus) return;
      var x = (performance.now() - ab) / dauer;
      if (x < 1) {
        tu(verlauf(x));
        return requestAnimationFrame(bild);
      }
      aus = true;
      tu(1);
      fertig();
    }
    requestAnimationFrame(bild);
    return () => {
      aus = true;
    };
  };
})();
