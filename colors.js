// Alle Farben der Engine, einmal festgelegt: links die Rolle, dahinter der Name für die Seite (--qlef-…) und die Farbe, wenn sie nichts angibt.
// Bausteine schreiben in ihrem CSS nur die Rolle, etwa color:var(--falsch), nie eine Farbe und nie var(--qlef-falsch,…).
// Neue Farbe: hier eine Zeile ergänzen. Nur wer QLEF.Aufgabe nicht erbt, stellt QLEF.farben seinem eigenen Stil voran.
// Die Namen --qlef-… sind nach außen zugesagt und bleiben gleich.
(function () {
  QLEF.farben = `:host{
    --papier:var(--qlef-papier,#fff);
    --tinte:var(--qlef-tinte,#1b1b1b);
    --akzent:var(--qlef-akzent,#0a7d72);

    /* Was klingt oder eingeschaltet ist, ohne Angabe wie der Akzent */
    --klang:var(--qlef-klang,var(--akzent));
    --aktiv:var(--qlef-aktiv,var(--akzent));
    --aktiv-schrift:var(--qlef-aktiv-schrift,var(--papier));

    /* Leitereigen, leiterfremd, falsch, neuer Ton */
    --eigen:var(--qlef-eigen,#2b5fa8);
    --fremd:var(--qlef-fremd,#0a7d72);
    --falsch:var(--qlef-falsch,#c81e1e);
    --neu:var(--qlef-neu,#b3541e);

    /* Stimmen 1 bis 4 */
    --stimme-1:var(--qlef-stimme-1,#b8400a);
    --stimme-2:var(--qlef-stimme-2,#2f7a0c);
    --stimme-3:var(--qlef-stimme-3,#7a2fc4);
    --stimme-4:var(--qlef-stimme-4,#0f5e9c);

    /* Intervalle und Modi: Stammtöne, Halbtonschritte */
    --stufe:var(--qlef-stufe,#8a5a00);
    --hts:var(--qlef-hts,#7430b0);

    /* Klaviatur: Tasten und markierte Tasten */
    --weiss:var(--qlef-weiss,#fff);
    --schwarz:var(--qlef-schwarz,#2b2b2b);
    --marke:var(--qlef-marke,#f2cd7e);
    --marke-dunkel:var(--qlef-marke-dunkel,#8f5f14);

    /* Helligkeit der Tonfarben (jeder Ton eine Farbe) */
    --tonhell:var(--qlef-tonhell,36%);

    /* Grau: Fläche beim Darüberfahren, eingeschaltete Fläche, Linien */
    --grau-leicht:rgba(128,128,128,.14);
    --grau-aktiv:rgba(128,128,128,.2);
    --grau-linie:rgba(128,128,128,.35)}`;
})();
