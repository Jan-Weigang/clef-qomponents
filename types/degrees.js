// Aufgabentyp „Stufen eintragen“: Akkordkästen ohne Noten. Auf einen Kasten tippen, im Popover die Stufe wählen.
//   <noten-stufen tonart="E-Moll" akkorde="Em Am H C" checken></noten-stufen>
// Attribute:
//   akkorde="Em Am H C"        Akkordnamen: Dur ohne Zusatz, m, ° oder dim, + . Bei „maj7“, „7“ und „m7“ zählt nur der Dreiklang
//   tonart="E-Moll"            auch „G-Dur“ oder „A-harmonisch Moll“
//   leiter="E F♯ G A H C D"    eigene Leiter statt tonart, Grundton zuerst. Akkorde daraus sind leitereigen
//   checken                    Knopf „Checken“: falsche Stufen werden rot, richtige bekommen die Farben und NOTEN.marken wie beim Harmonisieren
//   loesung="i iv V ♭VI"       nur nötig, wenn eine andere Lösung gelten soll als die berechnete
//   stufen="i ii° II iv V"     nur diese Stufen anbieten, sonst alle üblichen
//   merken                     das Gerät merkt sich die Eingaben, braucht eine id
// Vor dem Checken verrät nichts, ob eine Eingabe stimmt. Ohne checken steht die Lösung auch nicht im HTML und nicht auf der Seite.
// Verglichen wird der Klang: H in B♭-Moll gilt als ♭II, auch wenn die Stufe streng genommen C♭ heißt.
// Meldet noten-stufen mit detail.stufen bei jeder Änderung.
(function(){
  // Alle zur Wahl, eine Zeile je Art, damit die Auswahl nichts über die Lösung sagt
  var ALLE=['I ♭II II ♭III III IV V ♭VI VI ♭VII VII','i ii ♭iii iii iv v ♭vi vi ♭vii vii','i° ii° iii° iv° v° vi° vii°'],UEBER='I+ ♭III+ V+',
    ZEILE={dur:0,moll:1,vermindert:2,uebermaessig:3},
    STIL=':host{display:block;position:relative;color:var(--noten-tinte,#1b1b1b);background:var(--noten-papier,#fff);font:17px/1.45 var(--noten-schrift,system-ui,sans-serif);padding:12px;border-radius:var(--noten-ecken,8px)}:host([hidden]),[hidden]{display:none!important}'
      +'button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid var(--noten-akzent,#0a7d72);outline-offset:2px}'
      +'.kaesten{display:flex;flex-wrap:wrap;gap:6px}'
      +'.k{box-sizing:border-box;min-width:68px;padding:6px 9px 8px;border:2px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:4px;background:var(--noten-papier,#fff);line-height:1.25;text-align:center;white-space:nowrap;touch-action:manipulation}'
      +'.k strong{display:block;font-size:22px}.k span{font-size:16px}.k.leer strong{opacity:.5}.k[aria-expanded=true]{outline:3px solid var(--noten-klang,var(--noten-akzent,#0a7d72));outline-offset:2px}'
      +'.k.eigen{border-color:var(--noten-eigen,#2b5fa8)}.k.fremd{border-color:var(--noten-fremd,#0a7d72);background:var(--noten-fremd,#0a7d72);color:var(--noten-papier,#fff)}'
      +'.k.falsch{border-color:var(--noten-falsch,#c81e1e);border-style:dashed}.k.falsch strong{color:var(--noten-falsch,#c81e1e)}'
      +'.auswahl{position:absolute;z-index:5;box-sizing:border-box;width:max-content;max-width:100%;padding:12px 14px 14px;background:var(--noten-papier,#fff);border:2px solid var(--noten-akzent,#0a7d72);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}'
      +'.auswahl p{margin:0 0 8px;font-weight:700}.reihe{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}'
      +'.reihe button{min-width:44px;min-height:44px;padding:4px 7px;border:1px solid currentColor;border-radius:var(--noten-knopf-ecken,8px);background:none;font-size:20px;font-weight:700}.reihe button[aria-pressed=true]{background:var(--noten-aktiv,var(--noten-akzent,#0a7d72));color:var(--noten-aktiv-schrift,var(--noten-papier,#fff))}'
      +'.leiste{display:flex;flex-wrap:wrap;gap:8px}.unter{margin-top:12px}.leiste button{font-weight:700;padding:8px 14px;border:2px solid var(--noten-akzent,#0a7d72);border-radius:var(--noten-knopf-ecken,8px);background:none}.leiste button:disabled{opacity:.4;cursor:default}.meldung{margin:8px 0 0}.meldung:empty{display:none}'
      +'@media print{.leiste,.auswahl{display:none!important}.k.leer strong{visibility:hidden}}';
  function neu(t,o,in_){var n=document.createElement(t);for(var k in o)n[k]=o[k];return in_?in_.appendChild(n):n}
  function liste(t){return (t||'').trim().split(/[\s,|]+/).filter(Boolean)}
  function menge(n,einer,viele){return n===1?einer:n+' '+viele}
  // „G♭maj7“ wird zu {grund,art}, null bei unlesbaren Namen
  function lies(n){
    var q=/^([A-H])([♯#♭b]?)(.*)$/.exec(n);if(!q)return null;
    var z=q[3].split('/')[0],art=/^(°|o|dim|ø|m7(♭|b)5)/.test(z)?'vermindert':/^(\+|aug)/.test(z)?'uebermaessig':/^(m(?!aj)|-|min)/.test(z)?'moll':'dur';
    return {grund:NOTEN.analyse.hoehe(q[1]+q[2]),art:art}}

  customElements.define('noten-stufen',class extends HTMLElement{
    connectedCallback(){
      if(this.shadowRoot)return;
      var w=this.attachShadow({mode:'open'}),S=NOTEN.stufen;
      w.innerHTML='<style>'+STIL+'</style><div class="kaesten" role="group" aria-label="Akkorde"></div><div class="auswahl" role="group" hidden></div><div class="leiste unter"></div><p class="meldung" role="status"></p>';
      this.auswahl=w.querySelector('.auswahl');this.meldung=w.querySelector('.meldung');this.offen=-1;this.geprueft=false;
      this.namen=liste(this.getAttribute('akkorde'));
      this.leiter=this.hasAttribute('leiter')?liste(this.getAttribute('leiter')):S.leiter(this.getAttribute('tonart'));
      if(!this.namen.length||!this.leiter){this.meldung.textContent=this.namen.length?'Hier fehlt die Tonart, zum Beispiel tonart="E-Moll".':'Hier fehlen die Akkorde.';return}
      var unklar=this.namen.filter(n=>!lies(n));if(unklar.length){this.meldung.textContent='„'+unklar[0]+'“ ist kein Akkordname.';return}
      this.stufen=this.gemerkt();
      this.felder=this.namen.map((n,i)=>{var b=neu('button',{type:'button'},w.querySelector('.kaesten'));b.addEventListener('click',()=>this.offen===i?this.schliesse():this.oeffne(i));return b});
      var unter=w.querySelector('.unter');
      if(this.hasAttribute('checken'))neu('button',{type:'button',textContent:'Checken'},unter).addEventListener('click',()=>this.checke());
      else unter.remove();
      this.baueAuswahl();this.male();
      w.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.offen>=0){e.preventDefault();this.schliesse(true)}});
      this.daneben=e=>{if(e.composedPath().indexOf(this.auswahl)<0&&!this.felder.some(f=>e.composedPath().indexOf(f)>=0))this.schliesse()};
      new ResizeObserver(()=>this.lege()).observe(this)}
    disconnectedCallback(){if(this.felder)this.schliesse()}

    // ---------- Lösung ----------
    akkord(s){return s?NOTEN.stufen.akkord(s,this.leiter):null}
    stimmt(i){
      var a=this.akkord(this.stufen[i]),fest=liste(this.getAttribute('loesung'))[i],l=fest?this.akkord(fest):lies(this.namen[i]);
      return !!a&&!!l&&a.grund===l.grund&&a.art===l.art}
    checke(){
      this.schliesse();this.geprueft=true;this.male();
      var leer=this.stufen.filter(s=>!s).length,falsch=this.stufen.filter((s,i)=>s&&!this.stimmt(i)).length;
      this.meldung.textContent=[falsch?menge(falsch,'Eine Stufe stimmt','Stufen stimmen')+' noch nicht, rot markiert.':'',leer?menge(leer,'Eine Stufe fehlt','Stufen fehlen')+' noch.':''].filter(Boolean).join(' ')||'Alles richtig.'}

    // ---------- Kästen ----------
    // Farben und Markierungen erst nach dem Checken und nur an richtigen Stufen. Ein Wechsel braucht zwei richtige Nachbarn.
    male(){
      var gut=this.namen.map((n,i)=>this.geprueft&&this.stimmt(i)?this.akkord(this.stufen[i]):null);
      this.felder.forEach((b,i)=>{
        var s=this.stufen[i],x=gut[i],falsch=this.geprueft&&s&&!x,M=x?NOTEN.stufen.marken(x,gut[i-1],gut[i+1]):[];
        b.className='k'+(s?'':' leer')+(x?x.eigen?' eigen':' fremd':'')+(falsch?' falsch':'');b.style.cssText=M.map(m=>m[1]||'').join(';');b.textContent='';
        neu('strong',{textContent:s||'?'},b);neu('span',{textContent:this.namen[i]},b);b.setAttribute('aria-expanded',this.offen===i);
        b.setAttribute('aria-label',['Akkord '+(i+1),this.namen[i],s?'Stufe '+s:'noch keine Stufe'].concat(falsch?'stimmt noch nicht':x?['richtig',x.eigen?'leitereigen':'leiterfremd'].concat(M.map(m=>m[0].name).filter(Boolean)):[]).join(', '))})}
    // Wer etwas ändert, sieht erst nach dem nächsten Checken wieder, was stimmt
    setze(i,s){
      this.stufen[i]=s;this.geprueft=false;this.meldung.textContent='';this.speichere();this.schliesse(true);
      this.dispatchEvent(new CustomEvent('noten-stufen',{bubbles:true,composed:true,detail:{stufen:this.stufen.slice()}}))}

    // ---------- Auswahl ----------
    baueAuswahl(){
      var eigene=liste(this.getAttribute('stufen')),R=[[],[],[],[]];
      (eigene.length?eigene:liste(ALLE.join(' ')+(this.namen.some(n=>lies(n).art==='uebermaessig')?' '+UEBER:''))).forEach(s=>{var a=this.akkord(s);if(a)R[ZEILE[a.art]].push(a.stufe);else console.warn('noten-stufen: „'+s+'“ ist keine Stufe')});
      this.kopf=neu('p',{},this.auswahl);
      R.forEach(r=>{if(!r.length)return;var z=neu('div',{className:'reihe'},this.auswahl);r.forEach(s=>neu('button',{type:'button',textContent:s},z).addEventListener('click',()=>this.setze(this.offen,s)))});
      this.weg=neu('button',{type:'button',textContent:'Stufe löschen'},neu('div',{className:'leiste'},this.auswahl));this.weg.addEventListener('click',()=>this.setze(this.offen,null))}
    oeffne(i){
      if(this.offen<0)document.addEventListener('click',this.daneben);
      this.offen=i;this.auswahl.hidden=false;this.kopf.textContent='Welche Stufe ist '+this.namen[i]+'?';this.auswahl.setAttribute('aria-label',this.kopf.textContent);
      this.weg.disabled=!this.stufen[i];this.auswahl.querySelectorAll('.reihe button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===this.stufen[i]));
      this.male();this.lege();this.auswahl.scrollIntoView({block:'nearest'})}
    schliesse(zurueck){
      if(this.offen<0)return;
      var i=this.offen;this.offen=-1;this.auswahl.hidden=true;document.removeEventListener('click',this.daneben);this.male();if(zurueck)this.felder[i].focus({preventScroll:true})}
    lege(){
      if(this.offen<0)return;
      var r=this.getBoundingClientRect(),b=this.felder[this.offen].getBoundingClientRect(),p=this.auswahl;
      p.style.top=b.bottom-r.top+6+'px';p.style.left='0';p.style.left=Math.max(0,Math.min(r.width-p.offsetWidth,b.left+b.width/2-r.left-p.offsetWidth/2))+'px'}

    // ---------- Merken ----------
    // Zu jeder Eingabe gehört die Akkordfolge: Ändert die Lehrkraft sie, beginnt die Aufgabe neu
    get merkname(){return this.id&&this.hasAttribute('merken')?'noten-stufen:'+location.pathname+'#'+this.id:''}
    gemerkt(){
      var g=null;try{g=this.merkname&&JSON.parse(localStorage.getItem(this.merkname))}catch(e){}
      return this.namen.map((n,i)=>g&&g.akkorde===this.namen.join(' ')&&this.akkord(g.stufen[i])?g.stufen[i]:null)}
    speichere(){if(this.merkname)try{localStorage.setItem(this.merkname,JSON.stringify({akkorde:this.namen.join(' '),stufen:this.stufen}))}catch(e){}}
  })})();
