// Aufgabentyp Eintragen: Töne in eine leere Notenzeile setzen und prüfen.
//   <noten-eintragen gesucht="E F♯ G A H C D E" merksatz></noten-eintragen>              ohne Stück
//   <noten-eintragen abspielen><script type="application/xml">…</script></noten-eintragen> mit Stück: gesucht ist seine Tonleiter
// Antippen setzt einen Ton oder spielt den, der schon da ist. Ziehen verschiebt ihn. Über dem Ton stehen dann ♯, ♮ und ♭ zur Wahl.
// Tastatur: Pfeile hoch und runter verschieben, Eingabe spielt und öffnet die Vorzeichen, Escape schließt sie, Entf löscht.
// Attribute zusätzlich zu denen von <noten-blatt>:
//   gesucht   Töne in Leserichtung. Ohne Oktavzahl liegt jeder Ton über dem vorigen, das Ganze darf auch eine Oktave höher stehen. „E5 D5 C5“ gilt genau so.
//   plaetze   Zahl der Plätze, wenn es keine Lösung gibt (sonst 8)
//   schritte  zeigt nach dem Checken Zeichen zwischen den Noten: Winkel = Halbton, eckige Klammer = Ganzton, Bogen = übermäßige Sekunde
//   Der Knopf „Hilfestellung“ zeigt dieselben Zeichen schon beim Eintragen, berechnet aus der Eingabe. Antippen zeigt den Schritt auf der Klaviatur.
//   Auf den Tasten stehen dieselben Zeichen bei <noten-klaviatur hilfestellung>, sobald sie unter den Noten stehen
//   merksatz  dazu ein Wort pro Schritt; ohne Wert wählt die Engine den passenden Merksatz
(function(){
  // A: Linienabstand, UNTEN: Höhe der untersten Linie (E4 = Stufe 30), Töne von A3 bis C6
  var NS='http://www.w3.org/2000/svg',H=262,A=22,UNTEN=172,TIEF=26,HOCH=42,LINKS=84,BUCHSTABEN='CDEFGAH',HALB=[0,2,4,5,7,9,11],
    SAETZE=[['Gustav Gans hat ganz goldenes gelocktes Haar',[2,2,1,2,2,2,1]],['Gierige Hamster genießen ganze Haselnüsse übermäßig hastig',[2,1,2,2,1,3,1]]],
    // Art, Kürzel und Zeichen in einem Feld von 100 mal 20
    SCHRITT={1:['ht','HT','M0 0L50 20L100 0'],2:['gt','GT','M0 0V17H100V0'],3:['ues','ÜS','M0 0C0 26 100 26 100 0']},SPRUNG='M0 10H100',
    STIL='@media print{.vorzeichen{visibility:hidden}}.eintrag{position:relative}.vorzeichen{position:absolute;z-index:5;display:flex;flex-direction:column;transform:translate(-50%,-100%);background:var(--noten-papier,#fff);border:2px solid var(--noten-akzent,#0a7d72);border-radius:var(--noten-knopf-ecken,8px);box-shadow:0 3px 12px rgba(0,0,0,.25);overflow:hidden}'
      +'.vorzeichen button{width:44px;height:38px;padding:0;border:0;border-radius:0;font-size:23px;line-height:1}.vorzeichen button:focus-visible{outline-offset:-4px}@media(max-width:760px){.vorzeichen button{width:38px}}'
      +'.eintrag svg{display:block;width:100%;margin-top:10px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'
      +'.eintrag path{fill:currentColor}.eintrag .linie{fill:none;stroke:currentColor;stroke-width:1.5}.eintrag .flaeche{fill:transparent}.eintrag g{outline:none}'
      +'.eintrag g:focus-visible .flaeche{stroke:var(--noten-akzent,#0a7d72);stroke-width:3}'
      +'.eintrag text{text-anchor:middle;font-size:20px;font-weight:700;fill:currentColor}.eintrag .nummer{font-weight:400;font-size:16px;opacity:.7}'
      +'.eintrag .klingt .flaeche,.eintrag .klingt text{stroke:none}'
      +'.eintrag .falsch path:not(.linie),.eintrag .falsch text{fill:var(--noten-falsch,#c0261c)}'
      +'.eintrag .schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.eintrag .schritt text{font-size:14px}.eintrag .schritt .kurz{font-size:17px;font-weight:400}'
      +'.eintrag .ht path{stroke:var(--noten-akzent,#0a7d72);stroke-width:3}.eintrag .ht text{fill:var(--noten-akzent,#0a7d72)}'
      +'.eintrag .sprung path{stroke-dasharray:4 5}.eintrag .schritt path{vector-effect:non-scaling-stroke}.eintrag .schritt .feld{fill:transparent;rx:6px}.eintrag .schritt:hover .feld{fill:rgba(127,127,127,.14)}.eintrag .schritt[aria-pressed=true] .feld{fill:rgba(127,127,127,.2);stroke:var(--noten-akzent,#0a7d72);stroke-width:2}.eintrag .schritt:focus-visible .feld{stroke:var(--noten-akzent,#0a7d72);stroke-width:3}'
      +'button[aria-pressed=true]{background:var(--noten-aktiv,var(--noten-akzent,#0a7d72));color:var(--noten-aktiv-schrift,var(--noten-papier,#fff))}';
  function neu(t,o,in_){var n=document.createElementNS(NS,t);for(var k in o)n.setAttribute(k,o[k]);return in_.appendChild(n)}
  function hoehe(s){return UNTEN-(s-30)*A/2}
  function grenze(s){return Math.max(TIEF,Math.min(HOCH,s))}
  // Ein Ton ist {s,v}: Stufe (C0 = 0) und Vorzeichen
  function name(x){return NOTEN.analyse.name(BUCHSTABEN[x.s%7],x.v)}
  function midi(x){return 12*(Math.floor(x.s/7)+1)+HALB[x.s%7]+x.v}

  // Lösung lesen: „E F♯ G“ oder „E-Moll: E F♯ G A H C D, gleiche Töne wie G-Dur“ aus der Werkstatt. Ergebnis {name,fest,toene} oder {fehler}
  function lies(text){
    var titel=(text.match(/^([^:]*):/)||[])[1]||'',fest=false,s=TIEF-1,
      worte=text.replace(/^[^:]*:/,'').replace(/,\s*(gleiche|leiterfremd)[^]*$/,'').split(/[\s,]+/).filter(Boolean);
    if(!worte.length)return {fehler:'In der Lösung stehen keine Töne.'};
    // Eine benannte Tonleiter mit sieben Tönen bekommt ihren Grundton oben dazu
    if(titel&&worte.length===7&&new Set(worte.map(function(w){return w[0]==='B'?'H':w[0]})).size===7)worte.push(worte[0]);
    var falsch=null,toene=worte.map(function(w){
      var t=w.match(/^([A-H])([♯#]{0,2}|[♭b]{0,2})(\d?)$/);if(!t){falsch=falsch||w;return}
      // Ein B ohne Zeichen ist deutsch gemeint, also B♭
      var b=t[1]==='B',l=BUCHSTABEN.indexOf(b?'H':t[1]),v=/[♯#]/.test(t[2])?t[2].length:-t[2].length||(b?-1:0);
      if(t[3]){fest=true;s=t[3]*7+l}else do s++;while(s%7!==l);
      return {s:s,v:v}});
    if(falsch)return {fehler:'„'+falsch+'“ in der Lösung ist kein Ton. Gemeint sind Namen wie F♯, B♭ oder H.'};
    if(toene.some(function(x){return x.s<TIEF||x.s>HOCH}))return {fehler:'Die Lösung passt nicht in die Notenzeile, sie reicht von A3 bis C6.'};
    return {name:titel,fest:fest,toene:toene}}

  function abstaende(L){return L.slice(1).map(function(x,i){return midi(x)-midi(L[i])})}
  // Merksatz so drehen, dass er zu den Schritten passt; ohne passenden Satz nur die Zeichen
  function merksatz(schritte){
    var aus=[];if(schritte.length<6)return aus;
    SAETZE.forEach(function(z){var w=z[0].split(' ');for(var d=0;d<7&&!aus.length;d++)
      if(schritte.every(function(v,i){return v===z[1][(d+i)%7]}))aus=schritte.map(function(v,i){return w[(d+i)%7]})});
    return aus}
  NOTEN.merksatz=merksatz; // auch für types/steps.js: Halbtöne pro Schritt, ergibt ein Wort pro Schritt oder []

  NOTEN.typ('noten-eintragen','Töne eintragen',class extends NOTEN.Aufgabe{
    aufbau(){
      var w=this.shadowRoot,stil=document.createElement('style');stil.textContent=STIL;w.prepend(stil);
      this.eintrag=document.createElement('div');this.eintrag.className='eintrag';
      this.knoepfe=document.createElement('div');this.knoepfe.className='leiste';this.knoepfe.hidden=true;
      this.leiste.after(this.eintrag,this.knoepfe);
      this.pruefknopf=this.eigenerKnopf('Checken',()=>this.pruefe());
      var h=this.eigenerKnopf('Hilfestellung',()=>{this.hilfe=!this.hilfe;h.setAttribute('aria-pressed',this.hilfe);this.geloest=false;this.zeigeHilfe();this.markiereEingabe()});h.setAttribute('aria-pressed','false');
      if(this.hasAttribute('abspielen')){
        // Eigene Zeile, weil über den Noten des Stücks schon ein Play-Knopf steht
        var z=this.eingabekopf=document.createElement('div');z.className='kopf';z.hidden=true;z.appendChild(document.createElement('div')).className='neben';this.eintrag.before(z);
        z.style.marginTop=this.eintrag.style.marginTop&&'calc(48px - 5%)';this.eintrag.style.marginTop=''; // Der Knopf steht im Platz für die Vorzeichen
        var k=this.playknopf('Eingabe abspielen',()=>{
          var l=this.plaetze.filter(x=>x.ton),aktiv=k.classList.contains('an');this.stoppe();if(aktiv||!l.length)return;
          this.markiereEingabe();this.spiele(l.map((x,i)=>({m:midi(x.ton),t:i/4,d:1/4,system:0,kopf:x.g})),()=>k.zeige(false),this.eintrag);k.zeige(!!this.halt)},z)}
      this.eigenerKnopf('Letzten Ton löschen',()=>{var x=this.plaetze.filter(x=>x.ton).pop();if(x){x.ton=null;this.geaendert(x)}});
      this.eigenerKnopf('Alles löschen',()=>{this.plaetze.forEach(x=>{x.ton=null;x.falsch=false;this.male(x)});this.melde('');this.zeigeHilfe();this.markiereEingabe()})}
    ordneKlaviaturen(){super.ordneKlaviaturen();if(this.eigeneKlaviatur)this.eintrag.style.marginTop='calc(88px - 5%)'} // Platz für die Vorzeichen über hohen Tönen
    eigenerKnopf(text,tu){return this.knoepfe.appendChild(this.knopf(text,tu))}
    // Ohne Stück gibt es nur etwas abzuspielen, wenn eins geöffnet werden kann
    get mitStueck(){return this.hasAttribute('src')||!!this.querySelector('script[type="application/xml"]')}
    spielknopf(){
      var da=()=>{super.spielknopf()};
      // Beim Einlesen der Seite ist das XML noch nicht da
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(this.mitStueck||this.hasAttribute('hochladen'))da()});
      else if(this.mitStueck||this.hasAttribute('hochladen'))da()}
    hole(){
      if(this.mitStueck)return super.hole();
      // Nur zum Hochladen gedacht: Die Zeile kommt mit dem Stück
      if(this.hasAttribute('hochladen')&&!this.hasAttribute('gesucht'))return;
      this.bereite();this.zeigeLoesung()}
    disconnectedCallback(){super.disconnectedCallback();this.schliesse()}
    // Neu gezeichnet wird auch beim Drehen des iPads, dabei bleibt die Eingabe stehen
    gezeichnet(){if(this.fuer!==this.osmd){this.fuer=this.osmd;this.bereite()}}

    // ---------- Lösung ----------
    vorschlag(){
      var k=NOTEN.analyse.tonarten(this.toene,this.vorzeichen)[0];if(!k)return '';
      var l=k.leiter.join(' ');return super.vorschlag().replace(l,l+' '+k.leiter[0])}
    // Erlaubte Lösungen, die beste zuerst. Beim automatischen Vorschlag gilt auch die Tonart mit denselben Tönen (G-Dur und E-Moll).
    moegliche(){
      var l=this.gesucht;if(l.art==='lehrkraft')return [lies(l.text)];
      var K=NOTEN.analyse.tonarten(this.toene,this.vorzeichen);if(!K.length)return [];
      function menge(k){return k.leiter.slice().sort().join()}
      return K.filter(k=>menge(k)===menge(K[0])).map(k=>lies(k.name+': '+k.leiter.join(' ')))}

    // ---------- Notenzeile ----------
    bereite(){
      var M=this.moegliche(),fehler=M[0]&&M[0].fehler;
      this.erlaubt=fehler?[]:M;this.plaetze=[];this.zug=null;this.geloest=false;
      this.pruefknopf.hidden=!this.erlaubt.length;if(fehler)this.melde(fehler);
      // Doppelte Vorzeichen stehen nur zur Wahl, wenn die Lösung sie braucht
      var vor=[].concat.apply([],this.erlaubt.map(x=>x.toene.map(t=>t.v)));
      this.reihe=[].concat(vor.indexOf(2)>=0?2:[],1,0,-1,vor.indexOf(-2)>=0?-2:[]);
      return NOTEN.glyphen().then(G=>{this.G=G;this.baue(this.erlaubt.length?this.erlaubt[0].toene.length:Math.max(1,parseInt(this.getAttribute('plaetze'))||8))},
        e=>{console.error('Notenzeile:',e);this.melde('Die Notenzeile lässt sich nicht zeichnen.')})}
    baue(zahl){
      this.breite=Math.max(760,LINKS+zahl*70);this.platz=(this.breite-LINKS)/zahl;
      this.schliesse();this.eintrag.textContent='';var svg=this.svg=neu('svg',{role:'group','aria-label':'Notenzeile zum Eintragen'},this.eintrag);
      [30,32,34,36,38].forEach(s=>this.linie(0,this.breite,s,svg));this.zeichen('clef',6,UNTEN,svg);
      this.plaetze=Array.from({length:zahl},(_,i)=>{
        var x={i:i,ton:null,falsch:false,mitte:LINKS+this.platz*(i+.5),g:neu('g',{tabindex:0,role:'button'},svg)};
        x.g.addEventListener('keydown',e=>this.taste(e,x));this.male(x);return x});
      this.zeigeHilfe();this.ziehen(svg);this.knoepfe.hidden=false;if(this.eingabekopf)this.eingabekopf.hidden=false}
    linie(x0,x1,s,g){neu('path',{'class':'linie',d:'M'+x0+' '+hoehe(s)+'H'+x1},g)}
    zeichen(n,x,y,g){var q=this.G[n],k=A/this.G.abstand;neu('path',{d:q.d,transform:'translate('+x+' '+y+') scale('+k+') translate('+-q.x+' '+-q.y+')'},g);return q.b*k}
    male(x){
      var g=x.g,t=x.ton,b=this.G.kopf.b*A/this.G.abstand,s;
      g.classList.toggle('falsch',x.falsch);g.textContent='';
      neu('rect',{'class':'flaeche',x:LINKS+this.platz*x.i+2,y:2,width:this.platz-4,height:H-4},g);
      g.setAttribute('aria-label','Ton '+(x.i+1)+': '+(t?name(t):'leer')+(x.falsch?', stimmt noch nicht':''));
      if(t){
        for(s=28;s>=t.s;s-=2)this.linie(x.mitte-b,x.mitte+b,s,g);for(s=40;s<=t.s;s+=2)this.linie(x.mitte-b,x.mitte+b,s,g);
        this.zeichen('kopf',x.mitte-b/2,hoehe(t.s),g);
        for(var i=0,l=x.mitte-b/2-4,z=t.v>0?'♯':'♭';i<Math.abs(t.v);i++){l-=this.G[z].b*A/this.G.abstand;this.zeichen(z,l,hoehe(t.s),g)}}
      neu('text',{x:x.mitte,y:H-8,'class':t?'name':'nummer'},g).textContent=t?name(t):x.i+1}
    // Wer einen Ton ändert, löscht damit dessen rote Farbe
    geaendert(x){if(!x.ton)this.schliesse();x.falsch=false;this.geloest=false;this.melde('');this.male(x);if(this.hilfe)this.zeigeHilfe();this.markiereEingabe()}

    // ---------- Eingabe ----------
    // Vorzeichen über dem Ton. So schmal wie ein Platz, damit die Nachbarn frei bleiben.
    oeffne(x){
      if(!this.wahl||this.wahl.x!==x){
        this.schliesse();var p=document.createElement('div');p.className='vorzeichen';p.setAttribute('role','group');p.setAttribute('aria-label','Vorzeichen für Ton '+(x.i+1));
        this.reihe.forEach(v=>{
          var b=p.appendChild(document.createElement('button'));b.type='button';b.dataset.v=v;b.textContent=v?(v>0?'♯':'♭').repeat(Math.abs(v)):'♮';
          b.setAttribute('aria-label',{2:'Doppelkreuz',1:'Kreuz',0:'Auflösezeichen, kein Vorzeichen','-1':'B','-2':'Doppel-B'}[v]);
          b.addEventListener('click',()=>{x.ton.v=v;this.geaendert(x);this.oeffne(x);this.anschlagen(x)})});
        p.addEventListener('keydown',e=>{if(e.key==='Escape'){this.schliesse();x.g.focus()}});
        var weg=e=>{if(e.composedPath().indexOf(this.eintrag)<0)this.schliesse()};document.addEventListener('pointerdown',weg,true);
        this.wahl={x:x,p:p,zu:()=>document.removeEventListener('pointerdown',weg,true)};this.eintrag.appendChild(p)}
      var p=this.wahl.p;p.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===x.ton.v));
      // Prozent statt Pixel, damit es auch beim Drehen des iPads über dem Ton bleibt
      var hoch=+this.svg.getAttribute('viewBox').split(' ')[3];
      p.style.left='clamp(22px,'+x.mitte/this.breite*100+'%,calc(100% - 22px))';p.style.top='calc(10px + (100% - 10px)*'+(hoehe(x.ton.s)-A*1.6)/hoch+')'}
    schliesse(){if(this.wahl){this.wahl.zu();this.wahl.p.remove();this.wahl=null}}
    taste(e,x){
      var d=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0,t=x.ton;
      if(d)x.ton={s:t?grenze(t.s+d):30,v:0};
      else if((e.key==='Enter'||e.key===' ')&&t){e.preventDefault();this.markiereEingabe();this.anschlagen(x);this.oeffne(x);return this.wahl.p.querySelector('[aria-pressed=true]').focus()}
      else if((e.key==='Delete'||e.key==='Backspace')&&t)x.ton=null;
      else return;
      e.preventDefault();this.geaendert(x);if(x.ton){this.anschlagen(x);if(this.wahl)this.oeffne(x)}}
    ziehen(svg){
      // Platz und Stufe unter dem Finger
      var stelle=e=>{var r=svg.getBoundingClientRect(),f=this.breite/r.width;
        return {x:this.plaetze[Math.floor(((e.clientX-r.left)*f-LINKS)/this.platz)],s:grenze(Math.round(30+(UNTEN-(e.clientY-r.top)*f)/(A/2)))}};
      svg.addEventListener('pointerdown',e=>{
        var p=stelle(e),x=p.x;if(!x||e.button||this.zug||e.target.closest('.schritte'))return;
        e.preventDefault();svg.setPointerCapture(e.pointerId);
        // Nur auf einem leeren Platz entsteht ein Ton. Einer, der schon da ist, klingt beim Antippen und bewegt sich erst beim Ziehen.
        if(!x.ton){x.ton={s:p.s,v:0};this.geaendert(x)}
        this.zug={x:x,finger:e.pointerId,y:e.clientY,von:p.s,s:x.ton.s,bewegt:false}});
      svg.addEventListener('pointermove',e=>{
        var z=this.zug;if(!z||z.finger!==e.pointerId)return;
        if(Math.abs(e.clientY-z.y)>6)z.bewegt=true;if(!z.bewegt)return;
        var s=grenze(z.s+stelle(e).s-z.von);if(s!==z.x.ton.s){z.x.ton={s:s,v:0};this.geaendert(z.x);this.oeffne(z.x)}});
      svg.addEventListener('pointerup',e=>{
        var z=this.zug;if(!z||z.finger!==e.pointerId)return;this.zug=null;
        this.markiereEingabe();this.oeffne(z.x);this.anschlagen(z.x)});
      svg.addEventListener('pointercancel',()=>{this.zug=null})}

    // ---------- Klang und Klaviatur ----------
    anschlagen(x){this.schlageAn([{m:midi(x.ton),kopf:x.g}])}
    klingt(l){this.eintrag.querySelectorAll('.klingt').forEach(g=>g.classList.remove('klingt'));super.klingt(l)}
    // Die Klaviatur zeigt die eingetragenen Töne in ihrer Schreibweise
    // Die eigene Klaviatur bleibt auch bei Berührung des Stücks bei der Eingabe, sonst verriete sie die Töne
    markiere(){if(this.eigeneKlaviatur)this.markiereEingabe();else super.markiere()}
    markiereEingabe(){
      var da={},l=[];this.plaetze.forEach(x=>{if(!x.ton)return;var m=midi(x.ton);if(!da[m]){da[m]=1;l.push({m:m,name:name(x.ton)})}});
      this.dispatchEvent(new CustomEvent('noten-markiert',{bubbles:true,composed:true,detail:{toene:l,schritte:this.tastenSchritte(this.plaetze.map(x=>x.ton))}}))}
    // Abstände für die Klaviatur, immer aus der Eingabe: Die der Lösung verrieten vor dem richtigen Ergebnis die Tasten
    tastenSchritte(T){
      if(!this.hilfe&&!this.geloest)return;
      return T.slice(1).map((b,i)=>T[i]&&b&&this.abstand(T[i],b)).filter(s=>s&&(s.S||this.hilfe)).map(s=>({von:s.von,bis:s.bis,text:s.text,zeichen:s.S?s.S[2]:SPRUNG,sprung:!s.S,farbe:s.S===SCHRITT[1]?'var(--noten-akzent,#0a7d72)':'var(--noten-tinte,#1b1b1b)'}))}
    // Schritt von a nach b, ohne S ein Sprung. Eine kleine Terz ist keine übermäßige Sekunde.
    abstand(a,b){var v=Math.abs(midi(b)-midi(a)),S=v===3&&Math.abs(b.s-a.s)!==1?null:SCHRITT[v];return {von:midi(a),bis:midi(b),v:v,S:S,text:S?S[1]:v+' HTS'}}

    // ---------- Prüfen ----------
    pruefe(){
      var erster=this.plaetze[0].ton,art=this.gesucht.art,
        k=erster&&this.erlaubt.filter(x=>name(x.toene[0])===name(erster))[0]||this.erlaubt[0],L=k.toene,f=0,leer=0;
      // Wer eine Oktave höher begonnen hat, darf dort bleiben
      var d=erster?erster.s-L[0].s:0;
      if(!k.fest&&d>0&&d%7===0&&L[L.length-1].s+d<=HOCH)L=L.map(t=>({s:t.s+d,v:t.v}));
      L.forEach((t,i)=>{var x=this.plaetze[i];x.falsch=!!x.ton&&(x.ton.s!==t.s||x.ton.v!==t.v);if(!x.ton)leer++;else if(x.falsch)f++;this.male(x)});
      // Mit Hilfestellung bleiben die Zeichen der Eingabe stehen, bis alles stimmt. Sonst verriete die Lösung, wo der Fehler sitzt.
      if((this.hasAttribute('schritte')||this.hasAttribute('merksatz'))&&(!this.hilfe||!f&&!leer)){this.zeigeSchritte(k,L);this.geloest=!f&&!leer;if(this.geloest)this.markiereEingabe()}
      var offen=[f?(f===1?'Ein Ton stimmt':f+' Töne stimmen')+(art==='moeglich'?' nicht mit der möglichen typischen Lösung überein':' noch nicht')+', rot markiert.':'',
        leer?(leer===1?'Ein Ton fehlt':leer+' Töne fehlen')+' noch.':''].filter(Boolean).join(' ');
      this.melde(offen||(art==='moeglich'?'Passt zu einer möglichen typischen Lösung: '+k.name+'.':'Alles richtig.')
        +(this.erlaubt.length>1?' Dieselben Töne hat '+this.erlaubt.filter(x=>x!==k).map(x=>x.name).join(' und ')+'.':''))}
    // Zeichen und Merksatz der Lösung k unter der Zeile, L sind ihre Töne in der gespielten Lage
    zeigeSchritte(k,L){
      var eigene=(this.getAttribute('merksatz')||'').split(/\s+/).filter(Boolean);
      this.maleSchritte(L,!this.hasAttribute('merksatz')?[]:eigene.length&&!this.hochgeladen&&k===this.erlaubt[0]?eigene:merksatz(abstaende(L)))}
    // Hilfestellung: Zeichen zwischen benachbarten Tönen der Eingabe, ob richtig oder falsch
    zeigeHilfe(){this.maleSchritte(this.hilfe?this.plaetze.map(x=>x.ton):[],[],true)}
    maleSchritte(T,worte,spruenge){
      if(this.satz)this.satz.remove();
      this.svg.setAttribute('viewBox','0 0 '+this.breite+' '+(T.length?H+60:H));
      this.satz=neu('g',{'class':'schritte'},this.svg);
      T.slice(1).forEach((b,i)=>{
        var a=T[i];if(!a||!b)return;
        var s=this.abstand(a,b),v=s.v,S=s.S;
        if(!S&&!spruenge)return; // Tonwiederholungen und Sprünge der Lösung bekommen kein Zeichen
        var x0=this.plaetze[i].mitte+5,x1=this.plaetze[i+1].mitte-5,m=(x0+x1)/2,y=H+4,text=s.text,
          g=neu('g',{'class':'schritt '+(S?S[0]:'sprung'),role:'button',tabindex:0,'aria-pressed':'false','aria-label':name(a)+' – '+name(b)+': '+(S?{ht:'Halbton',gt:'Ganzton',ues:'übermäßige Sekunde'}[S[0]]:v+' Halbtonschritte')+', auf der Klaviatur zeigen'},this.satz);
        neu('rect',{'class':'feld',x:x0-3,y:H-3,width:x1-x0+6,height:61},g);
        neu('path',{d:S?S[2]:SPRUNG,transform:'translate('+x0+' '+y+') scale('+(x1-x0)/100+' .75)'},g);
        if(worte[i])neu('text',{x:m,y:y+32},g).textContent=worte[i];
        neu('text',{x:m,y:y+(worte[i]?51:35),'class':'kurz'},g).textContent=text;
        var zeig=()=>this.zeigeSchritt(g,a,b,S?S[2]:SPRUNG);
        g.addEventListener('click',zeig);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zeig()}})})}
    // Beide Töne nacheinander, auf der Klaviatur bleiben sie mit dem Zeichen dazwischen stehen
    zeigeSchritt(g,a,b,zeichen){
      this.stoppe();this.satz.querySelectorAll('.schritt').forEach(x=>x.setAttribute('aria-pressed',x===g));
      var schritte=this.tastenSchritte([a,b]);
      this.dispatchEvent(new CustomEvent('noten-markiert',{bubbles:true,composed:true,detail:{toene:[a,b].map(x=>({m:midi(x),name:name(x)})),zeichen:zeichen,schritte:schritte}}));
      this.spiele([a,b].map((x,i)=>({m:midi(x),t:i/4,d:1/4,system:0,kopf:document.createElement('i')})))}
  },[
    ['schritte','Halb- und Ganztonschritte nach dem Checken zeigen'],
    ['merksatz','Dazu den passenden Merksatz']
  ]);
})();
