// Aufgabentyp „Erkunden“: zwei Bausteine zum Ausprobieren. Sie brauchen kein MusicXML, die Noten entstehen aus den gewählten Tönen.
//   <noten-intervall start="C4" ziel="A4" beispiele="F4 H4, C4 F♯4"></noten-intervall>
//     Zwei Töne wählen, die Herleitung läuft animiert ab: erst Stammtöne in den Noten zählen (Spalte der Tabelle), dann HTS auf der Klaviatur (Zeile).
//     Bringt seine eigene Klaviatur mit. Von außen starten: element.leiteHer('F4','H4')
//   <noten-modi skala="kirche" grundton="A♭" modus="Dorisch"></noten-modi>
//     Rad mit dem Merksatz: drehen wählt den Modus, Noten und Schritte stehen darunter.
// Attribute in der README. Beide stehen nicht in der Werkstatt, weil es kein Stück zum Hinterlegen gibt.
(function(){
  var FOLGE='CDEFGAH',HALB=[0,2,4,5,7,9,11],NS='http://www.w3.org/2000/svg';
  var ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  function el(p,t,o,text){var n=document.createElementNS(NS,t);for(var k in o)n.setAttribute(k,o[k]);if(text!=null)n.textContent=text;return p.appendChild(n)}

  // ---------- Töne: {m Tonhöhe, s Stammton durchgezählt (C0 = 0), v Vorzeichen, n Name} ----------
  function ton(s,v){return {m:12*(Math.floor(s/7)+1)+HALB[s%7]+v,s:s,v:v,n:NOTEN.analyse.name(FOLGE[s%7],v)}}
  // „E♭4“, „Eb4“, „F#4“, „H3“ lesen, sonst null
  function lies(t){
    var q=/^([A-H])([♭b♯#]?)([1-7])$/.exec((t||'').trim());if(!q)return null;
    return ton(q[3]*7+FOLGE.indexOf(q[1]==='B'?'H':q[1]),q[2]===''?0:'♭b'.indexOf(q[2])<0?1:-1)}
  // Schreibweisen einer Taste mit höchstens einem Vorzeichen, die übliche zuerst (Stammton, dann ♭, dann ♯)
  function schreibweisen(m){
    var a=[];[0,-1,1].forEach(v=>{var i=HALB.indexOf(((m-v)%12+12)%12);if(i>=0)a.push(ton((Math.floor((m-v)/12)-1)*7+i,v))});return a}
  function xml(toene){
    return '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>P</part-name></score-part></part-list><part id="P"><measure number="1">'
      +'<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time print-object="no"><beats>'+4*toene.length+'</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>'
      +toene.map(x=>'<note><pitch><step>'+'CDEFGAB'[x.s%7]+'</step><alter>'+x.v+'</alter><octave>'+Math.floor(x.s/7)+'</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note>').join('')
      +'<barline location="right"><bar-style>light-heavy</bar-style></barline></measure></part></score-partwise>'}

  // ---------- Gemeinsames ----------
  class Erkunden extends NOTEN.Aufgabe{
    // Es gibt kein Stück: nichts zu laden, kein Knopf für Dateien. Abspielen hat jeder Baustein selbst.
    hole(){this.anfang=this.zustand;return this.zeig()}
    dateiknopf(){}
    spielknopf(){}
    get tempo(){return 4*(+this.getAttribute('tempo')||140)} // Töne pro Minute, gezeichnet sind ganze Noten
    // Verspricht true, wenn die Noten stehen, und false, wenn inzwischen andere gewählt wurden
    setzeNoten(toene){
      this.feld.style.minHeight=this.feld.offsetHeight+'px'; // sonst springt die Seite beim Austauschen
      return this.lade(xml(toene)).then(ok=>{if(ok)this.feld.style.minHeight='';return ok})}
    zeichne(){if(this.osmd)this.osmd.EngravingRules.StretchLastSystemLine=true;super.zeichne()}
    // Leere Zeichenfläche unter den Noten; xs = Mitte jedes Notenkopfs
    unterzeile(hoehe){
      var alt=this.feld.querySelector('.unter');if(alt)alt.remove();
      var f=this.feld,links=f.getBoundingClientRect().left-f.scrollLeft,b=f.querySelector('svg').getBoundingClientRect().width;
      return {svg:el(f,'svg',{'class':'unter',width:b,height:hoehe,'aria-hidden':'true'}),xs:this.toene.map(x=>{var r=x.kopf.getBoundingClientRect();return r.left+r.width/2-links})}}
    // Die Lösung der Lehrkraft gehört zum Anfangszustand, zu allem anderen schlägt die Engine etwas vor
    get loesung(){return this.zustand===this.anfang?super.loesung:{text:this.vorschlag(),art:'vorschlag',titel:'Lösungsvorschlag'}}
  }

  // ---------- Intervall herleiten ----------
  var STUFEN=['Prime','Sekunde','Terz','Quarte','Quinte','Sexte','Septime','Oktave'],ROEM=['I.','II.','III.','IV.','V.','VI.','VII.','VIII.'],
    REIN=[0,5,7,12],GROSS=[0,2,4,5,7,9,11,12],LANG={'überm.':'übermäßige','verm.':'verminderte'},
    STUFE_MS=620,HTS_MS=430,PAUSE=700,FLUG_MS=950;
  // Größe zu Stufe und HTS, '' wenn es sie nicht gibt
  function groesse(st,h){var d=h-GROSS[st];return (REIN.indexOf(GROSS[st])>=0?{'-1':'verm.',0:'reine',1:'überm.'}:{'-2':'verm.','-1':'kleine',0:'große',1:'überm.'})[d]||''}
  function tabelle(){
    var z='<tr><th scope="col">HTS</th>'+STUFEN.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr>';
    for(var h=12;h>=0;h--)z+='<tr><th scope="row">'+h+'</th>'+STUFEN.map((s,st)=>{var g=groesse(st,h);return '<td'+(g&&!LANG[g]?' class="haupt"':'')+'>'+g+'</td>'}).join('')+'</tr>';
    return '<table>'+z+'<tr><th>HTS</th>'+ROEM.map(r=>'<th>'+r+'</th>').join('')+'</tr></table><p class="kurz">HTS = Halbtonschritte, überm. = übermäßig, verm. = vermindert</p>'}
  var STIL_INTERVALL=':host{--stufe:var(--noten-stufe,#8a5a00);--hts:var(--noten-hts,#7430b0)}p{margin:0}'
    +'.klavier,.erst,.dann,.ergebnis{border:2px solid transparent;border-radius:8px;transition:opacity .4s}.klavier{padding:4px 0}.klavier noten-klaviatur{padding:4px 8px}'
    +'.zwei{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:12px 24px;align-items:start;margin-top:10px}.links{display:grid;gap:10px}.links .leiste{margin:0}'
    +'.wahl{display:grid;grid-template-columns:1fr 1fr;gap:8px}.wahl button{width:100%}.wahl .ton{font-weight:400;border-color:currentColor}.wahl .ton[aria-pressed=true]{border-color:var(--noten-akzent,#0a7d72);box-shadow:inset 0 0 0 2px var(--noten-akzent,#0a7d72)}'
    +'.wahl .anders{border:0;padding:8px 4px;font-weight:400;font-size:15px;text-decoration:underline}button:disabled{opacity:.4;cursor:default}'
    +'.erst,.dann{padding:8px 12px;border-color:rgba(128,128,128,.35)}.erst{border-left:6px solid var(--stufe)}.dann{border-left:6px solid var(--hts)}.erst>p,.dann>p{display:flex;justify-content:space-between;gap:8px;min-height:1.45em}'
    +'.erst b,.erst output{color:var(--stufe)}.dann b,.dann output{color:var(--hts)}output{font-weight:700;white-space:nowrap}'
    +'.ruht{opacity:.35}.zaehlt.erst{--noten-akzent:var(--stufe);border-color:var(--stufe);background:rgba(217,160,50,.14)}.zaehlt.dann,.zaehlt.klavier{--noten-akzent:var(--hts);border-color:var(--hts);background:rgba(150,80,220,.12)}'
    +'.zwischen{opacity:.55}.versteckt{opacity:0}.unter{display:block}.unter text{fill:var(--stufe);font-weight:700;font-size:16px;text-anchor:middle}'
    +'.ergebnis{padding:10px 12px;border-color:rgba(128,128,128,.35);min-height:4.4em}.ergebnis.fertig{border-color:currentColor}.ergebnis p,.flug{font-weight:800;font-size:26px;line-height:1.25}.ergebnis p{display:flex;flex-wrap:wrap;gap:4px 10px}'
    +'.ergebnis span{min-width:3.2em;min-height:1.3em;border-bottom:2px dashed rgba(128,128,128,.6);color:transparent}.ergebnis .da{border-color:transparent}.ergebnis .art.da,.flug.art{color:var(--hts)}.ergebnis .name.da,.flug.name{color:var(--stufe)}'
    +'.flug{position:fixed;z-index:30;pointer-events:none;white-space:nowrap;text-shadow:0 0 8px var(--noten-papier,#fff),0 0 3px var(--noten-papier,#fff)}'
    +'table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.25;text-align:center}th,td{padding:3px 1px;border:1px solid rgba(128,128,128,.35);transition:background .25s}tr:first-child th,tr:last-child th{font-size:12px}th:first-child{width:8%}'
    +'td{font-style:italic;opacity:.75}td.haupt{background:rgba(128,128,128,.14);font-style:normal;font-weight:700;opacity:1}.spalte{background:rgba(217,160,50,.28)!important}.reihe{background:rgba(150,80,220,.2)!important}'
    +'th.spalte{background:var(--stufe)!important;color:var(--noten-papier,#fff)}th.reihe{background:var(--hts)!important;color:var(--noten-papier,#fff)}td.treffer{background:var(--hts)!important;color:var(--noten-papier,#fff);font-style:normal;font-weight:700;opacity:1}'
    +'.kurz{font-size:14px;margin-top:6px}@media(max-width:760px){.zwei{grid-template-columns:minmax(0,1fr)}table{font-size:12px}tr:first-child th,tr:last-child th{font-size:9.5px}}@media(max-width:480px){table{font-size:10px}tr:first-child th,tr:last-child th{font-size:8px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}';
  var nummer=0;

  customElements.define('noten-intervall',class extends Erkunden{
    aufbau(){
      if(!this.id)this.id='noten-intervall-'+ ++nummer; // damit die eigene Klaviatur nur auf diesen Baustein hört
      var w=this.shadowRoot,kasten=document.createElement('div');
      kasten.innerHTML='<style>'+STIL_INTERVALL+'</style><p class="tipp">Tippe auf der Klaviatur zwei Töne an.</p><div class="klavier"></div>'
        +'<div class="zwei"><div class="links"><div class="wahl">'+['Startton','Zielton'].map(t=>'<div><button type="button" class="ton">'+t+' <strong></strong></button><button type="button" class="anders"></button></div>').join('')+'</div>'
        +'<div class="erst"><p><span><b>Erst</b> Stammtöne <b>in den Noten</b></span><output></output></p></div>'
        +'<div class="dann"><p><span><b>Dann</b> HTS <b>auf der Klaviatur</b></span><output></output></p></div>'
        +'<div class="ergebnis"><p><span class="art"></span> <span class="name"></span></p><small role="status"></small></div></div><div class="tafel">'+tabelle()+'</div></div>';
      w.insertBefore(kasten,this.feld);
      var $=this.$=q=>kasten.querySelector(q);
      $('.erst').appendChild(this.feld);$('.wahl').after(this.leiste);
      this.k=document.createElement('noten-klaviatur');this.k.setAttribute('fuer',this.id);$('.klavier').appendChild(this.k);
      this.los=this.knopf('Herleiten',()=>this.halt?this.stoppe():this.herleiten());
      this.hoer=this.knopf('Anhören',()=>this.anhoeren());
      (this.getAttribute('beispiele')||'').split(',').forEach(b=>{var p=b.trim().split(/\s+/),t=p.map(lies);
        if(t.length===2&&t[0]&&t[1])this.knopf(t[0].n+' – '+t[1].n+' herleiten',()=>this.leiteHer(p[0],p[1]))});
      this.zeilen=[].slice.call($('table').rows);
      this.T=[lies(this.getAttribute('start'))||lies('C4'),this.hasAttribute('start')&&!this.hasAttribute('ziel')?null:lies(this.getAttribute('ziel'))||lies('A4')];
      this.dran=this.T[1]?0:1;this.lage=this.rechne();this.leer();
      // Nur die zuerst gedrückte Taste wählt einen Ton, Wischen spielt nur
      var frei=false;['pointerdown','keydown'].forEach(n=>this.k.addEventListener(n,()=>{frei=true},true));
      this.k.addEventListener('noten-taste',e=>{if(frei){frei=false;this.waehle(schreibweisen(e.detail.m)[0])}});
      kasten.querySelectorAll('.ton').forEach((f,i)=>f.addEventListener('click',()=>{this.dran=this.T[1]?i:i&&1;this.stoppe();this.male()}));
      kasten.querySelectorAll('.anders').forEach((a,i)=>a.addEventListener('click',()=>{this.T[i]=this.andere(this.T[i]);this.zeig()}))}
    andere(t){return t&&schreibweisen(t.m).filter(x=>x.n!==t.n)[0]}
    waehle(t){if(this.dran)this.T[1]=t;else this.T=[t,null];this.dran=1-this.dran;this.zeig()}
    get zustand(){return this.T.map(t=>t?t.n+t.s:'').join()}
    vorschlag(){var l=this.lage;return l&&l.art?l.u.n+' – '+l.o.n+': '+(LANG[l.art]||l.art)+' '+STUFEN[l.st]+' ('+ROEM[l.st]+' Stammton, '+l.h+' HTS)':''}
    // Unterer und oberer Ton, Stufen und HTS; art fehlt, wenn das Intervall nicht in der Tabelle steht
    rechne(){
      if(!this.T[1])return null;
      var p=this.T.slice().sort((a,b)=>a.s-b.s||a.m-b.m),st=p[1].s-p[0].s,h=p[1].m-p[0].m;
      return {u:p[0],o:p[1],st:st,h:h,art:st<8&&h>=0&&h<13?groesse(st,h):''}}
    leer(){this.z={stufe:-1,hts:-1,ort:null,name:false,art:false,treffer:false,fertig:false}}
    zeig(){
      this.stoppe();this.lage=this.rechne();this.leer();
      var l=this.lage,t=[this.T[0]];
      if(l){t=[l.u];if(l.art)for(var s=l.u.s+1;s<l.o.s;s++)t.push(ton(s,0));t.push(l.o)}
      return this.setzeNoten(t)}
    gezeichnet(){
      this.alle=this.toene;var u=this.unterzeile(26);
      this.ziffern=this.lage&&this.lage.art?u.xs.map((x,i)=>el(u.svg,'text',{x:x,y:18},ROEM[this.lage.st?i:0])):[];
      this.k.markiere(this.marken());this.male()}
    marken(){return this.T.filter(Boolean).map(t=>({m:t.m,name:t.n}))}
    markiere(){this.dispatchEvent(new CustomEvent('noten-markiert',{bubbles:true,composed:true,detail:{toene:this.marken()}}));this.zahlen()}
    // Alles Sichtbare aus dem Stand this.z, damit es auch nach dem Neuzeichnen stimmt
    male(){
      var z=this.z,l=this.lage,$=this.$,N=this.alle||[],art=l&&l.art;
      this.shadowRoot.querySelectorAll('.ton').forEach((f,i)=>{f.querySelector('strong').textContent=this.T[i]?this.T[i].n:'?';f.setAttribute('aria-pressed',i===this.dran)});
      this.shadowRoot.querySelectorAll('.anders').forEach((a,i)=>{var x=this.andere(this.T[i]);a.hidden=!x;a.textContent=x?'als '+x.n+' schreiben':''});
      this.los.disabled=!art;this.los.textContent=this.halt?'Stopp':'Herleiten';this.hoer.disabled=!this.T[1];
      // Zwischentöne erscheinen erst beim Zählen, vorher lassen sie sich auch nicht antippen
      var da=i=>!i||i===N.length-1||i<=z.stufe;this.toene=N.filter((x,i)=>da(i));
      N.forEach((x,i)=>{x.el.classList.toggle('versteckt',!da(i));x.el.classList.toggle('zwischen',i>0&&i<N.length-1&&da(i)&&z.stufe!==i);x.kopf.classList.toggle('klingt',z.ort==='noten'&&i===z.stufe)});
      this.ziffern.forEach((t,i)=>t.classList.toggle('versteckt',i>z.stufe&&!z.name));
      [['.erst','noten'],['.dann','tasten'],['.klavier','tasten']].forEach(q=>{$(q[0]).classList.toggle('zaehlt',z.ort===q[1]);$(q[0]).classList.toggle('ruht',!!z.ort&&z.ort!==q[1])});
      this.zeilen.forEach((r,j)=>[].forEach.call(r.cells,(c,i)=>{
        var sp=z.stufe>=0&&i===z.stufe+1,re=z.hts>=0&&j===13-z.hts;
        c.classList.toggle('spalte',sp);c.classList.toggle('reihe',re);c.classList.toggle('treffer',z.treffer&&sp&&re)}));
      $('.erst output').textContent=z.stufe<0?'':z.name?STUFEN[l.st]:ROEM[z.stufe];$('.dann output').textContent=z.hts<0?'':z.hts+' HTS';
      // Beide Wörter stehen schon unsichtbar an ihrem Platz, damit beim Ankommen nichts springt
      var laeuft=this.halt||z.fertig;$('.art').textContent=laeuft?LANG[l.art]||l.art:'';$('.name').textContent=laeuft?STUFEN[l.st]:'';
      $('.art').classList.toggle('da',z.art);$('.name').classList.toggle('da',z.name&&z.flug!=='name');$('.ergebnis').classList.toggle('fertig',z.fertig);
      ['art','name'].forEach(n=>$('.'+n).setAttribute('aria-hidden',!$('.'+n).classList.contains('da')));
      $('small').textContent=l&&!art?(l.h>12||l.st>7?'Das ist mehr als eine Oktave. Wähle einen näheren Zielton.':'So geschrieben steht das Intervall nicht in der Tabelle. Schreibe einen der Töne anders.'):z.fertig&&l.h===6?'auch Tritonus genannt':'';
      this.zahlen()}
    // Kleine Zahlen auf den Tasten, vom unteren Ton an
    zahlen(){
      var T=this.k.tasten||{};
      for(var m in T){var alt=T[m].querySelector('i');if(alt)alt.remove()}
      for(var i=0;i<=this.z.hts;i++){
        var t=T[this.lage.u.m+i],b=document.createElement('i');if(!t)continue;b.textContent=i;
        b.style.cssText='position:absolute;left:50%;top:'+(t.className.indexOf('w')===0?60:12)+'%;transform:translateX(-50%);min-width:1.3em;padding:1px 0;border-radius:8px;background:#5b2a8c;color:#fff;font:700 11px/14px var(--noten-schrift,system-ui,sans-serif);text-align:center;pointer-events:none';t.appendChild(b)}}
    // Endet nie, wenn inzwischen angehalten wurde
    warte(ms){return new Promise(ja=>{this.wecker=setTimeout(ja,ms)})}
    tasten(l){this.dispatchEvent(new CustomEvent('noten-klingt',{bubbles:true,composed:true,detail:{toene:l}}))}
    // Ablauf beginnen: stoppe() beendet ihn, ebenso ein anderes Beispiel, das zu spielen anfängt. ende() räumt auf.
    beginne(ende){
      NOTEN.klang.stopp();this.stoppe();clearTimeout(this.uhr);
      var andere=e=>{if(e.target!==this&&e.target.halt&&e.detail.toene.length)this.stoppe()};document.addEventListener('noten-klingt',andere);
      this.halt=()=>{this.halt=null;clearTimeout(this.wecker);document.removeEventListener('noten-klingt',andere);this.shadowRoot.querySelectorAll('.flug').forEach(f=>f.remove());this.tasten([]);if(ende)ende();this.male()}}
    leiteHer(von,bis){
      var t=[lies(von),lies(bis)];if(!t[0]||!t[1])return this.melde('„'+von+' '+bis+'“ sind keine Töne.');
      this.T=t;this.dran=0;return this.zeig().then(ok=>{if(ok)return this.herleiten()})}
    async herleiten(){
      var l=this.lage,z,i,$=this.$;if(!l||!l.art||!this.alle)return;
      this.leer();z=this.z;this.beginne(()=>{if(!z.fertig)this.leer()});
      this.scrollIntoView({block:'nearest',behavior:ruhig()?'auto':'smooth'});
      z.ort='noten';
      for(i=0;i<=l.st;i++){z.stufe=i;this.male();NOTEN.klang.ton(this.alle[i].m,STUFE_MS);await this.warte(STUFE_MS)}
      z.name=true;z.flug='name';this.male();await this.fliege(this.zeilen[0].cells[l.st+1],$('.name'));z.flug='';this.male();await this.warte(PAUSE);
      z.ort='tasten';
      for(i=0;i<=l.h;i++){z.hts=i;this.male();this.tasten([l.u.m+i]);NOTEN.klang.ton(l.u.m+i,HTS_MS);await this.warte(HTS_MS)}
      this.tasten([]);await this.warte(PAUSE-HTS_MS);
      z.ort=null;z.treffer=true;this.male();await this.warte(PAUSE);
      await this.fliege(this.zeilen[13-l.h].cells[l.st+1],$('.art'));
      z.art=z.fertig=true;this.male();this.tasten([l.u.m,l.o.m]);NOTEN.klang.ton([l.u.m,l.o.m],1500);await this.warte(1500);this.halt()}
    // Ein Wort fliegt aus der Tabelle an seinen Platz im Ergebniskasten
    async fliege(zelle,ziel){
      if(ruhig())return;
      var a=zelle.getBoundingClientRect(),b=ziel.getBoundingClientRect(),f=document.createElement('span'),x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
      f.className='flug '+ziel.className;f.textContent=ziel.textContent;f.setAttribute('aria-hidden','true');f.style.left=b.left+'px';f.style.top=b.top+'px';this.shadowRoot.appendChild(f);
      f.animate([{transform:'translate('+x+'px,'+y+'px) scale(.6)'},{transform:'translate('+x+'px,'+y+'px) scale(1.25)',offset:.25},
        {transform:'translate('+x*.45+'px,'+(y*.45-30)+'px) scale(1.35)',offset:.65},{transform:'none'}],{duration:FLUG_MS,easing:'ease-in-out',fill:'both'});
      await this.warte(FLUG_MS);f.remove()}
    // Nacheinander, dann zusammen
    async anhoeren(){
      if(!this.T[1])return;this.beginne();this.male();
      for(var s of [[[0],650],[[1],650],[[0,1],1400]]){var t=s[0].map(i=>this.T[i].m);this.tasten(t);NOTEN.klang.ton(t,s[1]);await this.warte(s[1])}
      this.halt()}
  });

  // ---------- Modi-Rad ----------
  // S Schritte in Halbtönen, W Merksatz, M Namen der Modi, K Kurznamen für die Radmitte, T Erklärungen, G Grundton
  var SKALEN={
    'kirche':{G:'A♭',S:[2,2,1,2,2,2,1],W:['Gustav','Gans','hat','ganz','goldenes','gelocktes','Haar'],
      M:['Ionisch','Dorisch','Phrygisch','Lydisch','Mixolydisch','Äolisch','Lokrisch'],
      T:['Entspricht der Dur-Tonleiter.','Wie natürlich Moll, aber mit großer 6.','Wie natürlich Moll, aber mit kleiner 2.','Wie Dur, aber mit übermäßiger 4.','Wie Dur, aber mit kleiner 7.','Entspricht der natürlichen Moll-Tonleiter.','Wie natürlich Moll, aber mit kleiner 2 und verminderter 5.']},
    'harmonisch-moll':{G:'F',S:[2,1,2,2,1,3,1],W:['Gierige','Hamster','genießen','ganze','Haselnüsse','übermäßig','hastig'],
      M:['harmonisch-Moll','Lokrisch ♮6','Ionisch ♯5','Dorisch ♯4','Phrygisch-Dominant','Lydisch ♯2','Ultralokrisch'],
      K:['harm. Moll','Lokrisch ♮6','Ionisch ♯5','Dorisch ♯4','Phryg.-Dom.','Lydisch ♯2','Ultralokrisch'],
      T:['Wie natürlich Moll, aber mit großer 7.','Wie Lokrisch, aber mit großer 6.','Wie Ionisch (Dur), aber mit übermäßiger 5.','Wie Dorisch, aber mit übermäßiger 4.','Wie Phrygisch, aber mit großer 3.','Wie Lydisch, aber mit übermäßiger 2.','Wie Lokrisch, aber mit verminderter 4 und verminderter 7.']}
  };
  // Schrittarten nach Zahl der Halbtöne: Klasse, Kürzel, Zeichen im Rad
  var ART={1:['ht','HT','M-17 -126L0 -106L17 -126'],2:['gt','GT','M-17 -124V-108H17V-124'],3:['ues','ÜS','M-19 -126C-19 -100 19 -100 19 -126']},WINKEL=360/7;
  var STIL_MODI=':host{--ht:var(--noten-stufe,#8a5a00);--ues:var(--noten-hts,#7430b0)}p{margin:0}'
    +'.radfeld{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:16px 36px;align-items:center;margin-bottom:12px}'
    +'.rad{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;border-radius:8px}.rad.zieht{cursor:grabbing}.rad svg{display:block;width:100%;height:auto;overflow:visible}.rad:focus-visible{outline:3px solid var(--noten-akzent,#0a7d72);outline-offset:4px}'
    +'.rad text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:21px}.flaeche{fill:currentColor;fill-opacity:.07;stroke:currentColor;stroke-opacity:.45;stroke-width:1.5}.ht .flaeche{fill:var(--noten-marke,#f2cd7e);fill-opacity:.45}.ues .flaeche{fill:var(--ues);fill-opacity:.25}'
    +'.vorn .flaeche{stroke:var(--noten-akzent,#0a7d72);stroke-width:5;stroke-opacity:1}.mark{fill:none;stroke:currentColor;stroke-width:3;stroke-linejoin:round}'
    +'.rad circle{fill:var(--noten-papier,#fff);stroke:currentColor;stroke-width:2}.rad .rand text{font-size:16px}.rand.start circle{fill:var(--noten-akzent,#0a7d72);stroke:none}.rand.start text{fill:var(--noten-papier,#fff)}'
    +'.zeiger{fill:var(--noten-akzent,#0a7d72)}.rad .n1{font-family:var(--noten-titelschrift,inherit);font-size:42px;font-weight:800}.rad .n2{font-size:22px}'
    +'.titel{font-family:var(--noten-titelschrift,inherit);font-size:32px;font-weight:800;line-height:1.2}.satz{font-size:19px;font-weight:700;margin:4px 0}.satz .ht{color:var(--ht)}.satz .ues{color:var(--ues)}'
    +'fieldset{border:0;padding:0;margin:14px 0 0}legend{padding:0;font-weight:700}label{display:flex;gap:9px;align-items:center;padding:4px 0;cursor:pointer}input{accent-color:var(--noten-akzent,#0a7d72);width:18px;height:18px;margin:0}'
    +'.unter{display:block}.unter text{fill:currentColor;text-anchor:middle;font-weight:700;font-size:15px}.unter .kurz{font-size:13px;font-weight:400}.schritt path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}'
    +'.unter .ht text{fill:var(--ht)}.unter .ht path{stroke:var(--ht);stroke-width:3}.unter .ues text{fill:var(--ues)}.unter .ues path{stroke:var(--ues);stroke-width:3}.unter .an text{fill:var(--noten-akzent,#0a7d72)}.unter .an path{stroke:var(--noten-akzent,#0a7d72);stroke-width:4}'
    +'@media(max-width:760px){.radfeld{grid-template-columns:minmax(0,1fr)}.rad{max-width:380px;width:100%;margin:0 auto}}';
  // As, Es, Des, Fis; B♭ und H bleiben
  function deutsch(n){var l=n[0],z=n.slice(1);return !z||l==='B'?n:l+(z[0]==='♯'?'is'.repeat(z.length):('AE'.indexOf(l)<0?'es':'s')+'es'.repeat(z.length-1))}
  // Schrittzeichen und Merksatz unter einer Notenzeile: xs Notenköpfe, stufen in Halbtönen
  function klammern(s,xs,y,stufen,worte){
    var eng=Math.min.apply(null,worte.map((w,i)=>(xs[i+1]-xs[i])/(w.length*.6))),gross=Math.max(8,Math.min(15,eng)); // kleiner, wenn die Wörter sonst zusammenstoßen
    return stufen.map((v,i)=>{var a=xs[i]+5,c=xs[i+1]-5,g=el(s,'g',{'class':'schritt '+ART[v][0]});
      el(g,'path',{d:v===1?'M'+a+' '+y+'L'+(a+c)/2+' '+(y+15)+'L'+c+' '+y:v===3?'M'+a+' '+y+'C'+a+' '+(y+20)+' '+c+' '+(y+20)+' '+c+' '+y:'M'+a+' '+y+'v13H'+c+'v-13'});
      el(g,'text',{x:(a+c)/2,y:y+34,style:'font-size:'+gross+'px'},worte[i]);el(g,'text',{x:(a+c)/2,y:y+51,'class':'kurz'},ART[v][1]);return g})}

  customElements.define('noten-modi',class extends Erkunden{
    aufbau(){
      var A=this.q=Object.assign({},SKALEN[this.getAttribute('skala')]||SKALEN.kirche),g=lies((this.getAttribute('grundton')||A.G)+'4')||lies(A.G+'4'),w=(this.getAttribute('merksatz')||'').trim().split(/\s+/);
      if(w.length===7)A.W=w;
      // Die sieben Töne ab Grundton, ohne Oktave
      this.stamm=[g];for(var i=0;i<6;i++){var t=this.stamm[i],nat=ton(t.s+1,0);this.stamm.push(ton(t.s+1,t.m+A.S[i]-nat.m))}
      var box=document.createElement('div');
      box.innerHTML='<style>'+STIL_MODI+'</style><div class="radfeld"><div class="rad" tabindex="0" role="slider" aria-label="Merksatz-Rad" aria-valuemin="1" aria-valuemax="7"></div>'
        +'<div class="info"><p class="titel"></p><p class="satz"></p><p class="text"></p><fieldset><legend>Vergleich</legend><label><input type="radio" name="art" value="toene">Gleiche Töne: der Startton wandert</label>'
        +'<label><input type="radio" name="art" value="startton">Gleicher Startton: immer ab '+deutsch(g.n)+'</label></fieldset></div></div>';
      this.shadowRoot.insertBefore(box,this.feld);var $=this.$=q=>box.querySelector(q);$('.text').after(this.leiste);
      this.gleich=this.getAttribute('vergleich')==='startton';$('input[value='+(this.gleich?'startton':'toene')+']').checked=true;
      box.querySelectorAll('input').forEach(r=>r.addEventListener('change',()=>{this.halte();this.gleich=r.value==='startton';this.zeig(true)}));
      this.eine=this.knopf('Tonleiter abspielen',()=>{if(this.halt&&!this.lauf)return this.halte();this.halte();this.eine.textContent='Stopp';
        Promise.resolve(this.steht).then(()=>{this.markiere();this.spiele(null,()=>this.beschrifte())})});
      this.alleSieben=this.knopf('Alle sieben durchlaufen',()=>{if(this.lauf)return this.halte();this.halte();this.lauf={};this.beschrifte();this.weiter(0,this.lauf)});
      this.knopf('Ein Wort zurück',()=>{this.halte();this.zu((this.m+6)%7)});this.knopf('Ein Wort weiter',()=>{this.halte();this.zu((this.m+1)%7)});
      var name=(this.getAttribute('modus')||'').toLowerCase();this.m=Math.max(0,A.M.findIndex(x=>x.toLowerCase()===name));
      this.baueRad();this.drehe(-this.m*WINKEL)}
    // Acht Töne des Modus m; tiefer Start bei A und H, damit alles in die Notenzeile passt
    leiter(){
      var a=this.stamm[this.gleich?0:this.m],l=a.s%7,t=[ton(7*(l>=5?3:4)+l,a.v)];
      for(var i=0;i<7;i++){var x=t[i],nat=ton(x.s+1,0);t.push(ton(x.s+1,x.m+this.q.S[(this.m+i)%7]-nat.m))}return t}
    get titel(){return deutsch(this.stamm[this.gleich?0:this.m].n)+'-'+this.q.M[this.m]}
    get zustand(){return this.m+','+this.gleich}
    vorschlag(){return this.titel+': '+this.leiter().map(t=>t.n).join(' ')+'. '+this.q.T[this.m].replace(/\.$/,'')}
    // Beschriftung sofort, Noten erst, wenn das Rad kurz auf einem Wort bleibt. steht verspricht die fertigen Noten.
    zeig(melden){
      this.beschrifteRad();clearTimeout(this.gleichNoten);
      return this.steht=new Promise(ja=>{this.gleichNoten=setTimeout(()=>this.setzeNoten(this.leiter()).then(ok=>{if(ok&&melden)this.markiere();ja(ok)}),melden?70:0)})}
    gezeichnet(){
      var t=this.leiter(),m=this.m;if(t.length!==this.toene.length||t.some((x,i)=>x.m!==this.toene[i].m))return; // das Rad ist schon weiter, neue Noten folgen
      var u=this.unterzeile(92);
      u.xs.forEach((x,i)=>el(u.svg,'text',{x:x,y:16},t[i].n));
      this.klammer=klammern(u.svg,u.xs,28,t.slice(1).map((x,i)=>x.m-t[i].m),t.slice(1).map((x,i)=>this.q.W[(m+i)%7]))}
    klingt(l){
      super.klingt(l);var k=this.toene.indexOf(l[0]);if(k===7)this.letzter=performance.now();
      (this.klammer||[]).forEach((z,i)=>z.classList.toggle('an',i===k-1))}

    // ---------- Rad ----------
    baueRad(){
      var svg=this.svg=el(this.$('.rad'),'svg',{viewBox:'-232 -246 464 478','aria-hidden':'true'}),d=this.dreh=el(svg,'g',{}),G=WINKEL;
      function pol(r,g){var a=g*Math.PI/180;return (r*Math.sin(a)).toFixed(2)+' '+(-r*Math.cos(a)).toFixed(2)}
      this.q.W.forEach((wort,i)=>{var art=ART[this.q.S[i]],g=el(d,'g',{transform:'rotate('+i*G+')','class':'feld '+art[0],'data-i':i});
        el(g,'path',{'class':'flaeche',d:'M'+pol(84,-G/2)+'L'+pol(200,-G/2)+'A200 200 0 0 1 '+pol(200,G/2)+'L'+pol(84,G/2)+'A84 84 0 0 0 '+pol(84,-G/2)+'Z'});
        el(g,'path',{id:'bogen'+i,fill:'none',d:'M'+pol(150,-G/2)+'A150 150 0 0 1 '+pol(150,G/2)});
        el(el(g,'text',{}),'textPath',{href:'#bogen'+i,startOffset:'50%'},wort);el(g,'path',{'class':'mark',d:art[2]})});
      this.rand=this.q.W.map((x,i)=>{var g=el(d,'g',{'class':'rand'});el(g,'circle',{r:18});return {g:g,t:el(g,'text',{y:6}),w:(i-.5)*G}});
      el(svg,'path',{'class':'zeiger',d:'M-15 -244H15L0 -212Z'});el(svg,'circle',{r:82});this.n1=el(svg,'text',{y:-4,'class':'n1'});this.n2=el(svg,'text',{y:26,'class':'n2'});
      var rad=this.$('.rad'),zug=null,winkel=e=>{var r=svg.getBoundingClientRect();return Math.atan2(e.clientX-(r.left+r.width/2),-(e.clientY-(r.top+r.height*246/478)))*180/Math.PI};
      // Drehen mit Maus oder Finger, mit Schwung
      rad.addEventListener('pointerdown',e=>{if(e.button)return;this.halte();var f=e.target.closest('.feld');rad.setPointerCapture(e.pointerId);zug={w:winkel(e),t:e.timeStamp,v:0,weg:0,feld:f};rad.classList.add('zieht')});
      rad.addEventListener('pointermove',e=>{if(!zug)return;var a=winkel(e),x=((a-zug.w)%360+540)%360-180,dt=Math.max(1,e.timeStamp-zug.t);zug.v=.6*zug.v+.4*x/dt;zug.w=a;zug.t=e.timeStamp;zug.weg+=Math.abs(x);this.drehe(this.rot+x)});
      var los=e=>{
        if(!zug)return;var z=zug;zug=null;rad.classList.remove('zieht');
        if(z.weg<4&&e.type==='pointerup'&&z.feld)return this.zu(+z.feld.dataset.i);
        var v=e.timeStamp-z.t>80?0:Math.max(-2,Math.min(2,z.v)),ziel=Math.round((this.rot+v*420)/G)*G;this.fahre(ziel,Math.max(260,Math.min(2200,Math.abs(ziel-this.rot)*4)))};
      rad.addEventListener('pointerup',los);rad.addEventListener('pointercancel',los);
      rad.addEventListener('keydown',e=>{var d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();this.halte();this.zu((this.m+d+7)%7)})}
    beschrifteRad(){
      var q=this.q,m=this.m,t=this.leiter(),$=this.$;
      this.n1.textContent=deutsch(t[0].n);this.n2.textContent=(q.K||q.M)[m];$('.titel').textContent=this.titel;$('.text').textContent=q.T[m];
      var o=$('.satz');o.textContent='';for(var i=0;i<7;i++){var j=(m+i)%7,x=document.createElement('span');x.className=ART[q.S[j]][0];x.textContent=q.W[j];o.append(x,' ')}
      this.rand.forEach((r,i)=>{var k=(i-m+7)%7;r.t.textContent=t[k].n;r.g.classList.toggle('start',!k)});
      this.dreh.querySelectorAll('.feld').forEach((f,i)=>f.classList.toggle('vorn',i===m));
      $('.rad').setAttribute('aria-valuenow',m+1);$('.rad').setAttribute('aria-valuetext',q.W[m]+': '+this.titel)}
    drehe(r){
      this.rot=r;this.dreh.setAttribute('transform','rotate('+r+')');
      this.rand.forEach(q=>{var a=q.w*Math.PI/180;q.g.setAttribute('transform','translate('+200*Math.sin(a)+' '+-200*Math.cos(a)+') rotate('+-r+')')});
      var i=(Math.round(-r/WINKEL)%7+7)%7;if(i!==this.m){this.m=i;this.zeig(true)}}
    fahre(ziel,ms){
      cancelAnimationFrame(this.raf);var a=this.rot,t0=performance.now();if(ruhig())ms=1;
      return new Promise(ja=>{var f=t=>{var p=Math.min(1,Math.max(0,(t-t0)/ms));this.drehe(a+(ziel-a)*(1-Math.pow(1-p,3)));if(p<1)this.raf=requestAnimationFrame(f);else ja()};f(t0)})}
    zu(i){var d=((-i*WINKEL-this.rot)%360+540)%360-180;return this.fahre(Math.round((this.rot+d)/WINKEL)*WINKEL,Math.max(260,Math.abs(d)*5))}

    // ---------- Abspielen ----------
    halte(){this.lauf=null;clearTimeout(this.pause);cancelAnimationFrame(this.raf);this.stoppe();this.beschrifte()}
    beschrifte(){this.eine.textContent=this.halt&&!this.lauf?'Stopp':'Tonleiter abspielen';this.alleSieben.textContent=this.lauf?'Stopp':'Alle sieben durchlaufen'}
    // Alle Modi nacheinander; lauf unterscheidet diesen Durchgang von einem späteren
    async weiter(i,lauf){
      await this.zu(i);await this.steht;if(this.lauf!==lauf)return;
      this.pause=setTimeout(()=>{this.letzter=0;this.markiere();this.spiele(null,()=>{
        if(this.lauf!==lauf)return;
        // Bis zum Schluss geklungen? Sonst wurde angehalten, hier oder durch ein anderes Beispiel.
        var ganz=this.letzter&&performance.now()-this.letzter>.8*240000/this.tempo;
        if(ganz&&i<6)this.weiter(i+1,lauf);else{this.lauf=null;this.beschrifte()}})},350)}
    disconnectedCallback(){if(this.eine)this.halte()}
  });
})();
