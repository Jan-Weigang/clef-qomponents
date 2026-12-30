// Aufgabentyp Eintragen: Töne in eine leere Notenzeile setzen und prüfen.
//   <noten-eintragen loesung="E F♯ G A H C D E" merksatz></noten-eintragen>              ohne Stück
//   <noten-eintragen abspielen><script type="application/xml">…</script></noten-eintragen> mit Stück: gesucht ist seine Tonleiter
// Antippen setzt einen Ton, Ziehen verschiebt ihn, noch einmal antippen wechselt das Vorzeichen: keins, ♯, ♭.
// Tastatur: Pfeile hoch und runter verschieben, Eingabe wechselt das Vorzeichen, Entf löscht.
// Attribute zusätzlich zu denen von <noten-blatt>:
//   loesung   Töne in Leserichtung. Ohne Oktavzahl liegt jeder Ton über dem vorigen, das Ganze darf auch eine Oktave höher stehen. „E5 D5 C5“ gilt genau so.
//   plaetze   Zahl der Plätze, wenn es keine Lösung gibt (sonst 8)
//   schritte  zeigt nach dem Checken Zeichen zwischen den Noten: Winkel = Halbton, eckige Klammer = Ganzton, Bogen = übermäßige Sekunde
//   merksatz  dazu ein Wort pro Schritt; ohne Wert wählt die Engine den passenden Merksatz
(function(){
  // A: Linienabstand, UNTEN: Höhe der untersten Linie (E4 = Stufe 30), Töne von A3 bis C6
  var NS='http://www.w3.org/2000/svg',H=262,A=22,UNTEN=172,TIEF=26,HOCH=42,LINKS=84,BUCHSTABEN='CDEFGAH',HALB=[0,2,4,5,7,9,11],
    SAETZE=[['Gustav Gans hat ganz goldenes gelocktes Haar',[2,2,1,2,2,2,1]],['Gierige Hamster genießen ganze Haselnüsse übermäßig hastig',[2,1,2,2,1,3,1]]],
    SCHRITT={1:['ht','HT'],2:['gt','GT'],3:['ues','ÜS']},
    STIL='.eintrag svg{display:block;width:100%;margin-top:10px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}'
      +'.eintrag path{fill:currentColor}.eintrag .linie{fill:none;stroke:currentColor;stroke-width:1.5}.eintrag .flaeche{fill:transparent}.eintrag g{outline:none}'
      +'.eintrag g:focus-visible .flaeche{stroke:var(--noten-akzent,#0a7d72);stroke-width:3}'
      +'.eintrag text{text-anchor:middle;font-size:20px;font-weight:700;fill:currentColor}.eintrag .nummer{font-weight:400;font-size:16px;opacity:.7}'
      +'.eintrag .falsch path:not(.linie),.eintrag .falsch text{fill:var(--noten-falsch,#c0261c)}'
      +'.eintrag .schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.eintrag .schritt text{font-size:14px}.eintrag .schritt .kurz{font-size:13px;font-weight:400}'
      +'.eintrag .ht path{stroke:var(--noten-akzent,#0a7d72);stroke-width:3}.eintrag .ht text{fill:var(--noten-akzent,#0a7d72)}';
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

  NOTEN.typ('noten-eintragen','Töne eintragen',class extends NOTEN.Aufgabe{
    aufbau(){
      var w=this.shadowRoot,stil=document.createElement('style');stil.textContent=STIL;w.prepend(stil);
      this.eintrag=document.createElement('div');this.eintrag.className='eintrag';
      this.knoepfe=document.createElement('div');this.knoepfe.className='leiste';this.knoepfe.hidden=true;
      this.leiste.after(this.eintrag,this.knoepfe);
      this.pruefknopf=this.eigenerKnopf('Checken',()=>this.pruefe());
      if(this.hasAttribute('abspielen')){
        var k=this.eigenerKnopf('Eingabe abspielen',()=>{
          var l=this.plaetze.filter(x=>x.ton),aktiv=k.textContent==='Stopp';this.stoppe();if(aktiv||!l.length)return;
          this.markiereEingabe();this.spiele(l.map((x,i)=>({m:midi(x.ton),t:i/4,d:1/4,system:0,kopf:x.g})),()=>{k.textContent='Eingabe abspielen'});if(this.halt)k.textContent='Stopp'})}
      this.eigenerKnopf('Letzten Ton löschen',()=>{var x=this.plaetze.filter(x=>x.ton).pop();if(x){x.ton=null;this.geaendert(x)}});
      this.eigenerKnopf('Alles löschen',()=>{this.zeigeSchritte(null);this.plaetze.forEach(x=>{x.ton=null;this.geaendert(x)})})}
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
      if(this.hasAttribute('hochladen')&&!this.hasAttribute('loesung'))return;
      this.bereite();this.zeigeLoesung()}
    // Neu gezeichnet wird auch beim Drehen des iPads, dabei bleibt die Eingabe stehen
    gezeichnet(){if(this.fuer!==this.osmd){this.fuer=this.osmd;this.bereite()}}

    // ---------- Lösung ----------
    vorschlag(){
      var k=NOTEN.analyse.tonarten(this.toene,this.vorzeichen)[0];if(!k)return '';
      var l=k.leiter.join(' ');return super.vorschlag().replace(l,l+' '+k.leiter[0])}
    // Erlaubte Lösungen, die beste zuerst. Beim automatischen Vorschlag gilt auch die Tonart mit denselben Tönen (G-Dur und E-Moll).
    moegliche(){
      var l=this.loesung;if(l.art==='lehrkraft')return [lies(l.text)];
      var K=NOTEN.analyse.tonarten(this.toene,this.vorzeichen);if(!K.length)return [];
      function menge(k){return k.leiter.slice().sort().join()}
      return K.filter(k=>menge(k)===menge(K[0])).map(k=>lies(k.name+': '+k.leiter.join(' ')))}

    // ---------- Notenzeile ----------
    bereite(){
      var M=this.moegliche(),fehler=M[0]&&M[0].fehler;
      this.erlaubt=fehler?[]:M;this.plaetze=[];this.zug=null;
      this.pruefknopf.hidden=!this.erlaubt.length;if(fehler)this.melde(fehler);
      // Doppelte Vorzeichen stehen nur zur Wahl, wenn die Lösung sie braucht
      var vor=[].concat.apply([],this.erlaubt.map(x=>x.toene.map(t=>t.v)));
      this.reihe=[0,1].concat(vor.indexOf(2)>=0?2:[],-1,vor.indexOf(-2)>=0?-2:[]);
      return NOTEN.glyphen().then(G=>{this.G=G;this.baue(this.erlaubt.length?this.erlaubt[0].toene.length:Math.max(1,parseInt(this.getAttribute('plaetze'))||8))},
        e=>{console.error('Notenzeile:',e);this.melde('Die Notenzeile lässt sich nicht zeichnen.')})}
    baue(zahl){
      this.breite=Math.max(760,LINKS+zahl*70);this.platz=(this.breite-LINKS)/zahl;
      this.eintrag.textContent='';var svg=this.svg=neu('svg',{role:'group','aria-label':'Notenzeile zum Eintragen'},this.eintrag);
      [30,32,34,36,38].forEach(s=>this.linie(0,this.breite,s,svg));this.zeichen('clef',6,UNTEN,svg);
      this.plaetze=Array.from({length:zahl},(_,i)=>{
        var x={i:i,ton:null,falsch:false,mitte:LINKS+this.platz*(i+.5),g:neu('g',{tabindex:0,role:'button'},svg)};
        x.g.addEventListener('keydown',e=>this.taste(e,x));this.male(x);return x});
      this.zeigeSchritte(null);this.ziehen(svg);this.knoepfe.hidden=false}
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
    geaendert(x){x.falsch=false;this.melde('');this.male(x);this.markiereEingabe()}

    // ---------- Eingabe ----------
    wechsle(t){t.v=this.reihe[(this.reihe.indexOf(t.v)+1)%this.reihe.length]}
    taste(e,x){
      var d=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0,t=x.ton;
      if(d)x.ton={s:t?grenze(t.s+d):30,v:0};
      else if((e.key==='Enter'||e.key===' ')&&t)this.wechsle(t);
      else if((e.key==='Delete'||e.key==='Backspace')&&t)x.ton=null;
      else return;
      e.preventDefault();this.geaendert(x);if(x.ton)this.anschlagen(x)}
    ziehen(svg){
      // Platz und Stufe unter dem Finger
      var stelle=e=>{var r=svg.getBoundingClientRect(),f=this.breite/r.width;
        return {x:this.plaetze[Math.floor(((e.clientX-r.left)*f-LINKS)/this.platz)],s:grenze(Math.round(30+(UNTEN-(e.clientY-r.top)*f)/(A/2)))}};
      svg.addEventListener('pointerdown',e=>{
        var p=stelle(e),x=p.x;if(!x||e.button||this.zug)return;
        e.preventDefault();svg.setPointerCapture(e.pointerId);
        // Wer die Note trifft, will sie ziehen oder ihr Vorzeichen wechseln, sonst springt sie zum Finger
        var auf=!!x.ton&&Math.abs(x.ton.s-p.s)<=1;
        if(!auf){x.ton={s:p.s,v:0};this.geaendert(x)}
        this.zug={x:x,finger:e.pointerId,y:e.clientY,von:p.s,s:x.ton.s,auf:auf,bewegt:false}});
      svg.addEventListener('pointermove',e=>{
        var z=this.zug;if(!z||z.finger!==e.pointerId)return;
        if(Math.abs(e.clientY-z.y)>6)z.bewegt=true;if(!z.bewegt)return;
        var s=grenze(z.s+stelle(e).s-z.von);if(s!==z.x.ton.s){z.x.ton={s:s,v:0};this.geaendert(z.x)}});
      svg.addEventListener('pointerup',e=>{
        var z=this.zug;if(!z||z.finger!==e.pointerId)return;this.zug=null;
        if(z.auf&&!z.bewegt){this.wechsle(z.x.ton);this.geaendert(z.x)}
        this.anschlagen(z.x)});
      svg.addEventListener('pointercancel',()=>{this.zug=null})}

    // ---------- Klang und Klaviatur ----------
    anschlagen(x){this.schlageAn([{m:midi(x.ton),kopf:x.g}])}
    klingt(l){this.eintrag.querySelectorAll('.klingt').forEach(g=>g.classList.remove('klingt'));super.klingt(l)}
    // Die Klaviatur zeigt die eingetragenen Töne in ihrer Schreibweise
    markiereEingabe(){
      var da={},l=[];this.plaetze.forEach(x=>{if(!x.ton)return;var m=midi(x.ton);if(!da[m]){da[m]=1;l.push({m:m,name:name(x.ton)})}});
      this.dispatchEvent(new CustomEvent('noten-markiert',{bubbles:true,composed:true,detail:{toene:l}}))}

    // ---------- Prüfen ----------
    pruefe(){
      var erster=this.plaetze[0].ton,art=this.loesung.art,
        k=erster&&this.erlaubt.filter(x=>name(x.toene[0])===name(erster))[0]||this.erlaubt[0],L=k.toene,f=0,leer=0;
      // Wer eine Oktave höher begonnen hat, darf dort bleiben
      var d=erster?erster.s-L[0].s:0;
      if(!k.fest&&d>0&&d%7===0&&L[L.length-1].s+d<=HOCH)L=L.map(t=>({s:t.s+d,v:t.v}));
      L.forEach((t,i)=>{var x=this.plaetze[i];x.falsch=!!x.ton&&(x.ton.s!==t.s||x.ton.v!==t.v);if(!x.ton)leer++;else if(x.falsch)f++;this.male(x)});
      if(this.hasAttribute('schritte')||this.hasAttribute('merksatz'))this.zeigeSchritte(k);
      var offen=[f?(f===1?'Ein Ton stimmt':f+' Töne stimmen')+(art==='moeglich'?' nicht mit der möglichen typischen Lösung überein':' noch nicht')+', rot markiert.':'',
        leer?(leer===1?'Ein Ton fehlt':leer+' Töne fehlen')+' noch.':''].filter(Boolean).join(' ');
      this.melde(offen||(art==='moeglich'?'Passt zu einer möglichen typischen Lösung: '+k.name+'.':'Alles richtig.')
        +(this.erlaubt.length>1?' Dieselben Töne hat '+this.erlaubt.filter(x=>x!==k).map(x=>x.name).join(' und ')+'.':''))}
    // Zeichen und Merksatz unter der Zeile; ohne Lösung k verschwinden sie
    zeigeSchritte(k){
      if(this.satz)this.satz.remove();this.satz=null;
      this.svg.setAttribute('viewBox','0 0 '+this.breite+' '+(k?H+60:H));if(!k)return;
      var V=abstaende(k.toene),eigene=(this.getAttribute('merksatz')||'').split(/\s+/).filter(Boolean),y=H+2,
        worte=!this.hasAttribute('merksatz')?[]:eigene.length&&!this.hochgeladen&&k===this.erlaubt[0]?eigene:merksatz(V);
      this.satz=neu('g',{},this.svg);
      V.forEach((v,i)=>{
        if(!SCHRITT[v])return; // Tonwiederholungen und Sprünge bekommen kein Zeichen
        var a=this.plaetze[i].mitte+5,c=this.plaetze[i+1].mitte-5,m=(a+c)/2,g=neu('g',{'class':'schritt '+SCHRITT[v][0]},this.satz);
        neu('path',{d:'M'+a+' '+y+(v===1?'L'+m+' '+(y+15)+'L'+c+' '+y:v===2?'v13H'+c+'v-13':'C'+a+' '+(y+20)+' '+c+' '+(y+20)+' '+c+' '+y)},g);
        if(worte[i])neu('text',{x:m,y:y+34},g).textContent=worte[i];
        neu('text',{x:m,y:y+(worte[i]?51:32),'class':'kurz'},g).textContent=SCHRITT[v][1]})}
  },[
    ['schritte','Halb- und Ganztonschritte nach dem Checken zeigen'],
    ['merksatz','Dazu den passenden Merksatz']
  ]);
})();
