// Bauteil Berühren: Antippen, Ziehen und Darüberfahren mit der Maus in den Noten.
//   new QLEF.Beruehrung(element)   hört auf element.feld. Gespielt wird nicht hier, sondern im Element:
//     getippt(ton) für einen Notenkopf, moment(toene) daneben und beim Ziehen, markiere() und klingt(toene) unter der Maus
//   unterMaus()                    Töne unter der Maus, sonst []. So leuchten sie nach dem Anklicken weiter, solange die Maus dort steht
// Zu treffen ist, was in element.sichtbare steht.
(function () {
  QLEF.Beruehrung = class {
    constructor(element) {
      this.element = element;
      this.maus = null; // letztes Ereignis der Maus über den Noten
      this.horche();
    }
    horche() {
      var E = this.element,
        f = E.feld,
        start = null,
        zieht = false,
        zuletzt = null;
      f.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse') this.maus = null;
        if (!e.button) {
          start = e.clientX;
          zieht = false;
          zuletzt = null;
        }
      });
      f.addEventListener('pointermove', e => {
        var s;
        if (e.pointerType === 'mouse') {
          this.maus = e;
          f.style.cursor = this.stelle(e) ? '' : 'default'; // Hand nur, wo ein Klick etwas spielt
        }
        if (start === null) {
          // Maus darüber: nur zeigen, nicht spielen
          if (e.pointerType !== 'mouse' || E.spieler.laeuft) return;
          E.spieler.bleib();
          E.markiere();
          return E.klingt(this.unterMaus());
        }
        if (!zieht && Math.abs(e.clientX - start) < 8) return;
        zieht = true;
        s = this.stelle(e);
        if (s && s.t !== zuletzt) {
          zuletzt = s.t;
          E.moment(E.imMoment(s.t));
        }
      });
      f.addEventListener('pointerleave', e => {
        start = null;
        this.maus = null;
        if (e.pointerType === 'mouse' && !E.spieler.laeuft) E.klingt([]);
      });
      f.addEventListener('pointercancel', () => {
        start = null;
      });
      f.addEventListener('pointerup', () => {
        start = null;
      });
      f.addEventListener('click', e => {
        if (zieht) {
          zieht = false;
          return;
        }
        var s = this.stelle(e);
        if (!s) return;
        E.markiere();
        if (s.kopf) E.getippt(s.kopf);
        else E.moment(E.imMoment(s.t));
      });
    }
    unterMaus() {
      var s = this.maus && this.stelle(this.maus);
      return !s ? [] : s.kopf ? [s.kopf] : this.element.imMoment(s.t);
    }
    // Was liegt an dieser Stelle? {kopf} direkt getroffen, {t} nächster Moment in derselben Notenzeile, sonst null
    stelle(e) {
      var E = this.element,
        kopf = null,
        b = 1e9,
        reihe = null,
        r0 = 1e9,
        x,
        y = e.clientY,
        t = null;
      E.sichtbare.forEach(n => {
        var r = n.kopf.getBoundingClientRect(),
          dx = Math.abs(r.left + r.width / 2 - e.clientX),
          dy = Math.abs(r.top + r.height / 2 - y),
          f = e.pointerType === 'mouse' ? 1 : 1.6;
        if (!n.pause && dx < r.width * 0.7 * f && dy < Math.max(r.height * 0.7, 5) * f && dx + dy < b) {
          b = dx + dy;
          kopf = n;
        }
        // Systeme untereinander nicht verwechseln: erst die senkrecht nächste Notenzeile, darin die nächste Note
        if (dy < r0) {
          r0 = dy;
          reihe = n;
        }
      });
      if (!reihe || r0 > 90) return null;
      var z = E.zeile(reihe),
        rand = this.zeilenrand(z);
      b = 1e9;
      if (!kopf && (e.clientX < rand.links - 10 || e.clientX > rand.rechts + 10)) return null; // neben einer kurzen Zeile steht nichts
      E.sichtbare.forEach(n => {
        if (n.pause || E.zeile(n) !== z) return;
        x = n.kopf.getBoundingClientRect();
        var d = Math.abs(x.left + x.width / 2 - e.clientX);
        if (d < b) {
          b = d;
          t = n.t;
        }
      });
      return t === null && !kopf ? null : { kopf: kopf, t: t };
    }
    // Linkes und rechtes Ende einer Druckzeile auf dem Bildschirm
    zeilenrand(z) {
      var svg = this.element.feld.querySelector('svg'),
        r = svg.getBoundingClientRect(),
        f = (10 * r.width) / (svg.viewBox.baseVal.width || r.width),
        l = 1e9,
        e = -1e9;
      this.element.osmd.GraphicSheet.MeasureList.forEach(m =>
        m.forEach(x => {
          if (!x || x.ParentMusicSystem.Id !== z) return;
          var p = x.PositionAndShape,
            a = p.AbsolutePosition.x;
          l = Math.min(l, a);
          e = Math.max(e, a + p.Size.width);
        }),
      );
      return { links: r.left + l * f, rechts: r.left + e * f };
    }
  };
})();
