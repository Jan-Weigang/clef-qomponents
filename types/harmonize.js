// Aufgabentyp „Harmonisieren“: Oben steht die Melodie, darunter wählen Lernende pro Takt einen Akkord in Stufen und hören ihn mit.
//   <noten-harmonie abspielen tonart="E-Moll" stufen="i II iv V"> … MusicXML wie bei <noten-blatt> … </noten-harmonie>
// Zusätzliche Attribute:
//   tonart="E-Moll"            auch „G-Dur“ oder „A-harmonisch Moll“. Ohne Angabe bestimmt die Engine die Tonart aus der Melodie
//   leiter="E F♯ G A H C D"    eigene Leiter statt tonart, Grundton zuerst. Akkorde daraus sind leitereigen
//   stufen="i II iv V"         nur diese Stufen anbieten, Schreibweise siehe akkord()
//   loesung="i iv – V"         ein Eintrag pro Takt, – für einen Takt ohne Akkord. Anderer Text erscheint unverändert, lässt sich dann aber nicht anhören
//   merken                     das Gerät merkt sich die Akkorde, braucht eine id
// tonart, leiter, stufen und loesung gelten nur für das hinterlegte Stück. Bei hochgeladenen Stücken lässt sich die Tonart auswählen.
//
// Eigene Markierungen legt das Projekt fest, direkt nach engine.js. Die Engine selbst bringt keine mit:
//   NOTEN.marken=[
//     {name:'Tonika',wenn:function(a){return a.stufe==='i'},css:'box-shadow:0 0 8px gold'},
//     {name:'Terzverwandt',wechsel:function(a,b){return a.dur&&b.dur&&(b.grund-a.grund+12)%12===4},css:'text-decoration:underline',cssVon:'…',cssNach:'…'}];
// wenn prüft einen Akkord, wechsel zwei benachbarte. css gilt für jeden beteiligten Kasten, cssVon nur für den ersten, cssNach nur für den zweiten.
// Akkord a: stufe („♭VI“), name („C“), grund (0 bis 11, C = 0), art (dur, moll, vermindert, uebermaessig), dur (ja/nein), eigen (leitereigen), toene ([{name,p,m}]).
(function(){
  var STAMM='CDEFGAH',HALB=[0,2,4,5,7,9,11],ZAHL=['I','II','III','IV','V','VI','VII'],NAME='Akkorde',
    ANGEBOT={dur:'I ii iii IV V vi vii°',moll:'i ii° ♭III iv v V ♭VI ♭VII'},
    ARTEN={dur:[[0,4,7],''],moll:[[0,3,7],'m'],vermindert:[[0,3,6],'°'],uebermaessig:[[0,4,8],'+']},
    TIEF=55, // tiefster Akkordton (G3): Alle Akkorde liegen in derselben Oktave, so entstehen Umkehrungen mit kurzen Wegen
    ABSTAND=37,HOCH=56, // Abstand des Akkordkastens zur Notenzeile und seine Höhe in px
    STIL=':host{position:relative}.noten{position:relative}.schicht{position:absolute;left:0;top:0}'
      +'.takt{position:absolute;display:flex;align-items:flex-end;justify-content:center;padding:0 0 5px;border:0;border-radius:6px;font-weight:400;touch-action:manipulation}'
      +'.takt:hover{background:rgba(127,127,127,.12)}.takt[aria-expanded=true]{background:rgba(127,127,127,.18);box-shadow:inset 0 0 0 2px var(--noten-akzent,#0a7d72)}'
      +'.k{box-sizing:border-box;display:block;min-width:46px;height:'+HOCH+'px;padding:4px 7px;border:2px solid var(--noten-eigen,#2b5fa8);border-radius:4px;background:var(--noten-papier,#fff);color:var(--noten-tinte,#1b1b1b);font-weight:400;line-height:1.25;text-align:center;white-space:nowrap}'
      +'.k strong{display:block;font-size:20px}.k span{font-size:15px}.k.fremd{border-color:var(--noten-fremd,#0a7d72);background:var(--noten-fremd,#0a7d72);color:var(--noten-papier,#fff)}'
      +'.k.leer{border-style:dashed;border-color:currentColor;opacity:.65}.k.leer strong{line-height:42px}'
      +'.auswahl{position:absolute;z-index:5;box-sizing:border-box;width:max-content;max-width:100%;padding:12px 14px 14px;background:var(--noten-papier,#fff);border:2px solid var(--noten-akzent,#0a7d72);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35)}'
      +'.auswahl p{margin:0 0 10px;font-weight:700}.auswahl small{font-size:15px;font-weight:400;margin-left:12px}.stufen{display:flex;flex-wrap:wrap;gap:10px}.stufen .k{min-width:62px;cursor:pointer}'
      +'.stufen .k[aria-pressed=true]{outline:3px solid var(--noten-tinte,#1b1b1b);outline-offset:2px}.unten{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}'
      +'button:disabled{opacity:.4;cursor:default}.takt:focus-visible{outline-offset:-3px}.loesung button{margin-top:8px}.tonart{display:flex;align-items:center;gap:8px}select{font:inherit;padding:7px;border:2px solid var(--noten-akzent,#0a7d72);border-radius:8px;background:var(--noten-papier,#fff);color:inherit}'
      +'@media print{.auswahl{display:none}.k.leer{visibility:hidden}}';
  NOTEN.marken=NOTEN.marken||[];
  function neu(t,o,in_){var n=document.createElement(t);for(var k in o)n[k]=o[k];return in_?in_.appendChild(n):n}
  function mod(x){return (x%12+12)%12}

  // Stufe: Zahl wie über einer Dur-Tonleiter (♭III = kleine Terz), groß = Dur, klein = Moll, ° vermindert, + übermäßig
  function akkord(text,leiter){
    var q=/^([♭♯b#]*)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([°o+]?)$/.exec(text);if(!q)return null;
    var gross=q[2]===q[2].toUpperCase();if(q[3]&&gross!==(q[3]==='+'))return null;
    var A=NOTEN.analyse,n=ZAHL.indexOf(q[2].toUpperCase()),vor=q[1].replace(/b/g,'♭').replace(/#/g,'♯'),
      art=q[3]?q[3]==='+'?'uebermaessig':'vermindert':gross?'dur':'moll',
      grund=mod(A.hoehe(leiter[0])+HALB[n]+vor.split('').reduce(function(s,z){return s+(z==='♯'?1:-1)},0)),
      l0=STAMM.indexOf(leiter[0][0]==='B'?'H':leiter[0][0])+n,pc=leiter.map(A.hoehe),
      toene=ARTEN[art][0].map(function(h,i){
        var l=(l0+2*i)%7,p=mod(grund+h),v=mod(p-HALB[l]+6)-6,m=TIEF+mod(p-TIEF);
        return {name:A.name(STAMM[l],v),p:p,m:m,l:l,v:v}});
    return {stufe:vor+q[2]+q[3].replace('o','°'),name:toene[0].name+ARTEN[art][1],grund:grund,art:art,dur:art==='dur',toene:toene,
      eigen:toene.every(function(t){return pc.indexOf(t.p)>=0})}}
  function liste(text){return text.trim().split(/[\s|,]+/).filter(Boolean)}

  // „E-Moll“ wird zur Leiter. Ohne Treffer null
  function leiterAus(text){
    var q=/^\s*([A-H][♭♯b#]?)[\s-]+(harmonisch[\s-]+)?(dur|moll)\s*$/i.exec(text||'');if(!q||q[2]&&/dur/i.test(q[3]))return null;
    return NOTEN.analyse.skala(q[1][0].toUpperCase()+q[1].slice(1),q[2]?'harmonisch-moll':q[3].toLowerCase())}
  function geschlecht(leiter){var pc=leiter.map(NOTEN.analyse.hoehe);return pc.indexOf(mod(pc[0]+3))<0&&pc.indexOf(mod(pc[0]+4))>=0?'dur':'moll'}

  // ---------- MusicXML um eine Notenzeile mit Akkorden erweitern ----------
  // Länge in Vierteln, die sich als eine Note schreiben lässt: [Viertel, Name, Punkte]
  var WERTE=[[8,'breve',0],[6,'whole',1],[4,'whole',0],[3,'half',1],[2,'half',0],[1.5,'quarter',1],[1,'quarter',0],[.75,'eighth',1],[.5,'eighth',0],[.25,'16th',0]];
  function kinder(n,name){return [].filter.call(n.children,function(k){return k.nodeName===name})}
  function zahl(n,name){var k=n&&kinder(n,name)[0];return k?+k.textContent:0}
  // akkorde: pro Takt ein Akkord oder null
  function erweitere(xml,akkorde){
    var d=new DOMParser().parseFromString(xml,'application/xml'),w=d.documentElement,teil=kinder(w,'part')[0],teile=kinder(w,'part-list')[0];
    if(w.nodeName!=='score-partwise'||!teil||!teile)return null;
    var ns=w.namespaceURI,id='noten-akkorde',div=1,soll=4;
    function el(name,in_,text){var n=in_.appendChild(d.createElementNS(ns,name));if(text!==undefined)n.textContent=text;return n}
    var sp=el('score-part',teile);sp.setAttribute('id',id);el('part-name',sp,NAME);
    var P=el('part',w);P.setAttribute('id',id);
    kinder(teil,'measure').forEach(function(mass,i){
      var M=el('measure',P),pos=0,lang=0,angaben={};
      ['number','implicit'].forEach(function(a){if(mass.hasAttribute(a))M.setAttribute(a,mass.getAttribute(a))});
      [].forEach.call(mass.children,function(k){
        var dauer=zahl(k,'duration');
        if(k.nodeName==='attributes')[].forEach.call(k.children,function(a){
          if(a.nodeName==='divisions')div=+a.textContent||div;
          if(a.nodeName==='time'&&zahl(a,'beat-type'))soll=zahl(a,'beats')*4/zahl(a,'beat-type');
          if(/^(divisions|key|time|transpose)$/.test(a.nodeName)&&!angaben[a.nodeName]&&(!a.getAttribute('number')||a.getAttribute('number')==='1'))angaben[a.nodeName]=a.cloneNode(true)});
        else if(k.nodeName==='backup')pos-=dauer;
        else if(k.nodeName==='forward'||k.nodeName==='note'&&!kinder(k,'chord').length&&!kinder(k,'grace').length)pos+=dauer;
        lang=Math.max(lang,pos)});
      lang=lang||soll*div;
      if(!i||Object.keys(angaben).length){
        var A=el('attributes',M);
        ['divisions','key','time','clef','transpose'].forEach(function(n){
          if(n==='clef'&&!i){var c=el('clef',A);el('sign',c,'G');el('line',c,2)}
          else if(angaben[n]){angaben[n].removeAttribute('number');A.appendChild(angaben[n])}})}
      var a=akkorde[i];
      if(!a){var r=el('note',M);el('rest',r).setAttribute('measure','yes');el('duration',r,lang)}
      // Taktlängen wie 5/4 brauchen mehrere gebundene Noten
      for(var rest=lang,gebunden=false;a&&rest>0;){
        var wert=WERTE.filter(function(x){return x[0]*div<=rest&&x[0]*div%1===0})[0],n=wert?wert[0]*div:rest;rest-=n;
        a.toene.slice().sort(function(x,y){return x.m-y.m}).forEach(function(t,j){
          var note=el('note',M),p,bogen=[];if(j)el('chord',note);
          p=el('pitch',note);el('step',p,t.l===6?'B':STAMM[t.l]);if(t.v)el('alter',p,t.v);el('octave',p,(t.m-t.v-HALB[t.l])/12-1);
          el('duration',note,n);if(gebunden)bogen.push('stop');if(rest>0)bogen.push('start');
          bogen.forEach(function(b){el('tie',note).setAttribute('type',b)});el('voice',note,1);
          if(wert){el('type',note,wert[1]);if(wert[2])el('dot',note)}
          if(bogen.length){var o=el('notations',note);bogen.forEach(function(b){el('tied',o).setAttribute('type',b)})}});
        gebunden=true}
      // Schluss- und Doppelstriche auch unten
      kinder(mass,'barline').forEach(function(b){var s=kinder(b,'bar-style')[0];if(s){var x=el('barline',M);x.setAttribute('location',b.getAttribute('location')||'right');x.appendChild(s.cloneNode(true))}})});
    return new XMLSerializer().serializeToString(d)}

  NOTEN.typ('noten-harmonie','Harmonisieren',class extends NOTEN.Aufgabe{
    aufbau(){
      var w=this.shadowRoot;neu('style',{textContent:STIL},w);
      this.akkorde=[];this.felder=[];this.offen=-1;
      this.schicht=neu('div',{className:'schicht'});
      // Tippen auf einen Takt soll nicht zusätzlich die Noten darunter anschlagen
      ['pointerdown','pointermove','click'].forEach(n=>this.schicht.addEventListener(n,e=>e.stopPropagation()));
      this.schicht.addEventListener('pointerenter',()=>{if(!this.halt)this.klingt([])});
      this.addEventListener('noten-geladen',e=>{if(e.target===this)this.xml=e.detail.xml},true);

      var t=this.tonartwahl=neu('label',{className:'tonart',hidden:true,textContent:'Tonart'},this.leiste);
      neu('select',{},t).addEventListener('change',e=>{this.schliesse();this.richte(e.target.value);this.schreibe()});
      this.knopf('Alle Akkorde löschen',()=>{
        if(!this.akkorde.some(Boolean)||!confirm('Alle Akkorde löschen?'))return;
        this.schliesse();this.akkorde.fill(null);this.speichere();this.schreibe()});

      // Auswahl unter dem angetippten Takt
      var p=this.auswahl=neu('div',{className:'auswahl',hidden:true},w);p.setAttribute('role','group');
      this.kopfzeile=neu('p',{},p);this.reihe=neu('div',{className:'stufen'},p);
      var u=neu('div',{className:'unten'},p),k=(text,tu)=>{var b=neu('button',{type:'button',textContent:text},u);b.addEventListener('click',tu);return b};
      k('Takt anhören',()=>this.hoerTakt(this.offen));
      k('Takt leeren',()=>this.setze(this.offen,null));
      this.weiter=k('Nächster Takt',()=>this.oeffne(this.offen+1));
      k('Fertig',()=>this.schliesse(true));
      w.addEventListener('keydown',e=>{if(e.key==='Escape')this.schliesse(true)});
      this.daneben=e=>{var weg=e.composedPath();if(weg.indexOf(p)<0&&weg.indexOf(this.schicht)<0&&!weg.some(n=>n.localName==='noten-klaviatur'))this.schliesse()};

      var l=this.hoerLoesung=neu('button',{type:'button',textContent:'Lösung anhören',hidden:true},w.querySelector('.loesung'));
      l.addEventListener('click',()=>{
        if(this.halt)return this.stoppe();
        this.spiele(this.mitAkkorden(this.musterakkorde()),()=>{l.textContent='Lösung anhören'});if(this.halt)l.textContent='Stopp'})}
    disconnectedCallback(){super.disconnectedCallback();this.schliesse()}

    // ---------- Stück und Tonart ----------
    lade(xml,hochgeladen){
      return super.lade(xml,hochgeladen).then(ok=>{
        if(!ok)return false;
        this.schliesse();this.leiter=null;this.akkorde=[];
        // Platz für die Akkordkästen; leere Takte einzeln lassen statt zu Mehrtaktpausen zusammenzuziehen
        this.osmd.EngravingRules.AutoGenerateMultipleRestMeasuresFromRestMeasures=false;
        return this.schreibe()})}
    // Zweite Notenzeile mit den gewählten Akkorden neu schreiben
    schreibe(){
      var o=this.osmd,xml=erweitere(this.xml,this.akkorde);
      if(!xml){this.melde('Dieses Stück lässt sich nicht harmonisieren.');return Promise.resolve(false)}
      this.stoppe();
      return o.load(xml).then(()=>{if(o!==this.osmd)return false;this.zweizeilig=o;this.zeichne();return true})
        .catch(e=>{console.error('Harmonisieren:',e);this.melde('Dieses Stück lässt sich nicht harmonisieren.');return false})}
    zeichne(){
      if(!this.osmd||!this.feld.clientWidth)return;
      var z=+this.getAttribute('zoom')||1,R=this.osmd.EngravingRules,platz=(ABSTAND+HOCH+18)/10/z;
      R.MinimumDistanceBetweenSystems=R.PageBottomMargin=platz;
      // Während des Zeichnens ist das Feld kurz leer: Höhe halten, damit die Seite nicht springt
      this.feld.style.minHeight=this.feld.offsetHeight+'px';super.zeichne();this.feld.style.minHeight=''}
    // Leiter und Angebot festlegen: aus den Attributen, der Auswahl oder der Melodie
    richte(tonart){
      var eigene=!this.hochgeladen,a=n=>eigene&&this.getAttribute(n)||'',K=[];
      this.leiter=leiterAus(tonart)||(a('leiter')?liste(a('leiter')):leiterAus(a('tonart')));
      if(!this.leiter){
        if(a('tonart'))this.melde('Die Tonart „'+a('tonart')+'“ ist unbekannt. Möglich sind zum Beispiel „E-Moll“ und „G-Dur“.');
        K=NOTEN.analyse.tonarten(this.melodie().map(x=>x.pause||x.schlag?x:Object.assign({},x,{m:x.m-mod(x.m-NOTEN.analyse.hoehe(x.name))})),this.vorzeichen);
        this.leiter=K.length?K[0].leiter:NOTEN.analyse.skala('C','dur')}
      var art=geschlecht(this.leiter),falsch=[];this.angebot=[];
      liste(a('stufen')||ANGEBOT[art]).forEach(s=>{var x=akkord(s,this.leiter);if(x)this.angebot.push(x);else falsch.push(s)});
      if(falsch.length)this.melde('Unbekannte Stufen: '+falsch.join(' '));
      this.akkorde=this.akkorde.map(x=>x&&this.finde(x.stufe));
      this.tonartwahl.hidden=eigene;
      if(!eigene&&K.length){var s=this.tonartwahl.querySelector('select');s.textContent='';K.slice(0,8).forEach(k=>s.add(new Option(k.name,k.name)))}
      this.reihe.textContent='';
      this.angebot.forEach(x=>{var b=neu('button',{type:'button'},this.reihe);this.kasten(b,x);b.stufe=x.stufe;b.setAttribute('aria-label',this.sprich(x));
        b.addEventListener('click',()=>{var i=this.offen;this.setze(i,x).then(()=>this.hoerTakt(i))})})}
    finde(stufe){return this.angebot.find(x=>x.stufe===stufe)||null}

    // ---------- Akkordkästen ----------
    gezeichnet(){
      if(this.osmd!==this.zweizeilig)return; // nur die Melodie, die Akkordzeile kommt gleich
      var masse=this.osmd.GraphicSheet.MeasureList;
      if(!this.leiter){
        this.richte();this.akkorde=masse.map(()=>null);this.felder=[];this.schicht.textContent='';
        this.gemerkt().forEach((s,i)=>{if(i<masse.length)this.akkorde[i]=s&&this.finde(s)});
        if(this.akkorde.some(Boolean))this.schreibe()}
      this.feld.appendChild(this.schicht);
      var px=10*this.osmd.zoom,A=this.akkorde;
      masse.forEach((zeilen,i)=>{
        var b=this.felder[i],x=A[i],unten=zeilen[zeilen.length-1].PositionAndShape,links=unten.AbsolutePosition.x,oben=unten.AbsolutePosition.y;
        if(!b){b=this.felder[i]=neu('button',{type:'button',className:'takt'},this.schicht);b.setAttribute('aria-expanded','false');
          b.addEventListener('click',()=>this.offen===i?this.schliesse():this.oeffne(i))}
        b.style.left=links*px+'px';b.style.top=(oben-.5)*px+'px';b.style.width=unten.Size.width*px+'px';b.style.height=4.5*px+ABSTAND+HOCH+5+'px';
        b.setAttribute('aria-label',this.taktname(i)+': '+(x?this.sprich(x,A[i-1],A[i+1]):'noch kein Akkord'));
        b.textContent='';var k=neu('span',{},b);if(x)this.kasten(k,x,A[i-1],A[i+1]);else{k.className='k leer';neu('strong',{textContent:'+'},k)}});
      this.lege()}
    // Eigene Markierungen des Projekts, die auf diesen Akkord zutreffen: [Markierung, CSS]
    marken(x,vor,nach){
      return NOTEN.marken.reduce((l,m)=>{
        if(m.wenn&&m.wenn(x))l.push([m,m.css]);
        if(m.wechsel){var her=vor&&m.wechsel(vor,x),hin=nach&&m.wechsel(x,nach);
          if(her||hin)l.push([m,[m.css,hin&&m.cssVon,her&&m.cssNach].filter(Boolean).join(';')])}
        return l},[])}
    kasten(k,x,vor,nach){
      k.className='k '+(x.eigen?'eigen':'fremd');k.textContent='';neu('strong',{textContent:x.stufe},k);neu('span',{textContent:x.name},k);
      k.style.cssText=this.marken(x,vor,nach).map(m=>m[1]||'').join(';')}
    sprich(x,vor,nach){return [x.stufe,x.name,x.eigen?'leitereigen':'leiterfremd'].concat(this.marken(x,vor,nach).map(m=>m[0].name).filter(Boolean)).join(', ')}
    auftakt(i){var M=this.osmd.Sheet.SourceMeasures;return !i&&M.length>1&&(M[0].ImplicitMeasure||M[0].Duration.RealValue<M[1].Duration.RealValue-1e-6)}
    taktname(i){return this.auftakt(i)?'Auftakt':'Takt '+(this.auftakt(0)?i:i+1)}

    // ---------- Auswahl ----------
    oeffne(i){
      if(this.offen>=0)this.felder[this.offen].setAttribute('aria-expanded','false');else document.addEventListener('click',this.daneben);
      this.offen=i;this.felder[i].setAttribute('aria-expanded','true');this.auswahl.hidden=false;
      this.kopfzeile.textContent='Akkord für '+(this.auftakt(i)?'den Auftakt':this.taktname(i));this.auswahl.setAttribute('aria-label',this.kopfzeile.textContent);
      if(this.angebot.some(x=>!x.eigen))neu('small',{textContent:'gefüllt = leiterfremd'},this.kopfzeile);
      this.weiter.disabled=i===this.felder.length-1;this.lege();this.auswahl.scrollIntoView({block:'nearest'})}
    schliesse(zurueck){
      if(this.offen<0)return;
      var b=this.felder[this.offen];b.setAttribute('aria-expanded','false');this.offen=-1;this.auswahl.hidden=true;document.removeEventListener('click',this.daneben);
      if(zurueck)b.focus({preventScroll:true})}
    lege(){
      if(this.offen<0)return;
      this.reihe.childNodes.forEach(b=>b.setAttribute('aria-pressed',!!this.akkorde[this.offen]&&b.stufe===this.akkorde[this.offen].stufe));
      var r=this.getBoundingClientRect(),b=this.felder[this.offen].getBoundingClientRect(),p=this.auswahl;
      p.style.top=b.bottom-r.top+6+'px';p.style.left='0';p.style.left=Math.max(0,Math.min(r.width-p.offsetWidth,b.left+b.width/2-r.left-p.offsetWidth/2))+'px'}
    setze(i,x){this.akkorde[i]=x;this.speichere();return this.schreibe()}
    hoerTakt(i){this.markiere();this.spiele(this.toene.filter(x=>x.takt===i))}

    // ---------- Merken ----------
    get merkname(){return this.id&&this.hasAttribute('merken')&&!this.hochgeladen?'noten-harmonie:'+location.pathname+'#'+this.id:''}
    gemerkt(){try{return this.merkname&&JSON.parse(localStorage.getItem(this.merkname))||[]}catch(e){return []}}
    speichere(){if(this.merkname)try{localStorage.setItem(this.merkname,JSON.stringify(this.akkorde.map(x=>x&&x.stufe)))}catch(e){}}

    // ---------- Lösung ----------
    // Alles außer der Akkordzeile, die immer ganz unten steht
    melodie(){return this.toene.filter(x=>x.system<this.osmd.GraphicSheet.MeasureList[x.takt].length-1)}
    // Ein Akkord pro Takt, der möglichst viel Melodie enthält, mit üblichen Wegen (Beginn und Schluss auf der Tonika, Dominante vor Tonika)
    typisch(){
      var A=NOTEN.analyse,wahl=this.angebot,n=this.felder.length,T=Array.from({length:n},()=>[]);
      this.melodie().forEach(x=>{if(x.m!==undefined&&!x.vorschlagsnote)T[x.takt].push(x)});
      var orte=T.map((l,i)=>i).filter(i=>T[i].length&&!this.auftakt(i)),aus=T.map(()=>null);if(!orte.length||!wahl.length)return aus;
      var tonika=x=>/^i$/i.test(x.stufe),
        passt=(x,i)=>{
          var summe=0,drin=0,start=Math.min.apply(null,T[i].map(y=>y.t)),pc=x.toene.map(y=>y.p);
          T[i].forEach(y=>{var g=y.d*(y.t-start<1e-6?1.5:1);summe+=g;if(pc.indexOf(A.hoehe(y.name))>=0)drin+=g});
          return 2*drin/(summe||1)-(x.eigen||x.stufe==='V'?0:.4)-(x.art==='vermindert'?.3:0)+(tonika(x)?.1:/^(iv|v)$/i.test(x.stufe)?.05:0)},
        weg=(a,b)=>a===b?-.1:/^V$/.test(a.stufe)&&tonika(b)?.3:/^(ii°?|iv)$/i.test(a.stufe)&&b.stufe==='V'?.15:0;
      // Beste Folge insgesamt: pro Takt und Akkord den besten Vorgänger merken
      var punkte=wahl.map(x=>passt(x,orte[0])+(tonika(x)?.3:0)),her=[];
      orte.slice(1).forEach((o,k)=>{
        var alt=punkte,h=[];
        punkte=wahl.map((x,j)=>{var b=0,w=-1e9;wahl.forEach((v,q)=>{var p=alt[q]+weg(v,x);if(p>w){w=p;b=q}});h[j]=b;return w+passt(x,o)+(k===orte.length-2&&tonika(x)?.6:0)});her.push(h)});
      for(var j=punkte.indexOf(Math.max.apply(null,punkte)),k=orte.length-1;k>=0;k--){aus[orte[k]]=wahl[j];if(k)j=her[k-1][j]}
      return aus}
    vorschlag(){return this.osmd===this.zweizeilig?this.schreibText(this.typisch()):''}
    schreibText(l){return l.map((x,i)=>this.taktname(i)+': '+(x?x.stufe+' ('+x.name+')':'–')).join(', ')}
    // Attribut loesung als Akkorde, null wenn es freier Text ist. Fehlende Takte bleiben leer
    eigeneLoesung(){
      var t=this.getAttribute('loesung');if(t===null||this.hochgeladen||!this.leiter)return null;
      var l=liste(t).map(s=>/^[–-]$/.test(s)?null:akkord(s,this.leiter)||false);
      return l.length&&l.length<=this.felder.length&&l.indexOf(false)<0?this.felder.map((f,i)=>l[i]||null):null}
    musterakkorde(){return this.eigeneLoesung()||this.typisch()}
    get loesung(){var l=super.loesung,e=this.eigeneLoesung();if(e)l.text=this.schreibText(e);return l}
    zeigeLoesung(){
      if(this.osmd!==this.zweizeilig)return;
      super.zeigeLoesung();this.hoerLoesung.hidden=this.loesung.art==='lehrkraft'&&!this.eigeneLoesung()}
    // Melodie mit anderen Akkorden, nur zum Hören: Die Noten auf dem Blatt bleiben
    mitAkkorden(l){
      var M=this.osmd.Sheet.SourceMeasures,tp=this.melodie().filter(x=>x.m!==undefined).map(x=>mod(x.m-NOTEN.analyse.hoehe(x.name)))[0]||0,aus=this.melodie();
      l.forEach((x,i)=>{if(x)x.toene.forEach(t=>aus.push({m:t.m+(tp>6?tp-12:tp),name:t.name,t:M[i].AbsoluteTimestamp.RealValue,d:M[i].Duration.RealValue,takt:i,system:-1,kopf:neu('i')}))});
      return aus.sort((a,b)=>a.t-b.t)}
  },[
    ['tonart','Tonart, zum Beispiel E-Moll (leer = automatisch)','text'],
    ['stufen','Stufen zur Auswahl, zum Beispiel i II iv V (leer = alle)','text']
  ]);
})();
