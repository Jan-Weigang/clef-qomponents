// Lösungsvorschläge: Welche Tonleiter passt zu diesen Tönen?
//   NOTEN.analyse.tonarten(toene,vorzeichen)  Liste, beste zuerst: {name,leiter,fremd,fehlt}
//   NOTEN.analyse.skala('E','moll')           ['E','F♯','G','A','H','C','D']
//   NOTEN.analyse.hoehe('B♭')                 10 (Tonhöhe ohne Oktave, C = 0)
//   NOTEN.analyse.groesse(2,3)                'kleine' (Größe zu Stufe ab 0 und Halbtonschritten, '' wenn es sie nicht gibt), STUFEN[2] = 'Terz'
// Es sind Vorschläge nach Regeln, kein Gehör: Blue Notes, Modi und mehrdeutige Stellen muss die Lehrkraft prüfen.
NOTEN.analyse=(function(){
  var L='CDEFGAH',H=[0,2,4,5,7,9,11],
    ARTEN={dur:['Dur',[0,2,4,5,7,9,11]],moll:['Moll',[0,2,3,5,7,8,10]],'harmonisch-moll':['harmonisch Moll',[0,2,3,5,7,8,11]]};
  // H und B♭: das deutsche H ist der Stammton
  function name(l,v){return (l==='H'&&v<0?'B':l)+(v<0?'♭':'♯').repeat(Math.abs(v))}
  function hoehe(n){var z=n.slice(1).replace(/b/g,'♭').replace(/#/g,'♯'),l=n[0]==='B'?'H':n[0];
    return (H[L.indexOf(l)]+(z.match(/♯/g)||[]).length-(z.match(/♭/g)||[]).length+12)%12}
  function skala(grund,art){
    var i=L.indexOf(grund[0]==='B'?'H':grund[0]),g=hoehe(grund);
    return ARTEN[art][1].map(function(s,k){var l=L[(i+k)%7],v=((g+s-H[L.indexOf(l)])%12+18)%12-6;return name(l,v)})}
  function zeichen(s){return s.join('').replace(/[^♯♭]/g,'').length}
  // Alle Tonarten einmal vorbereiten; bei gleichem Klang (Cis/Des) die Schreibweise mit weniger Vorzeichen
  var ALLE=[];
  Object.keys(ARTEN).forEach(function(art){for(var p=0;p<12;p++){
    var wahl=[];'CDEFGAH'.split('').forEach(function(l){[-1,0,1].forEach(function(v){var n=name(l,v);if(hoehe(n)===p)wahl.push(skala(n,art))})});
    wahl.sort(function(a,b){return zeichen(a)-zeichen(b)});
    wahl.filter(function(s){return zeichen(s)===zeichen(wahl[0])}).forEach(function(s){
      ALLE.push({name:s[0]+'-'+ARTEN[art][0],art:art,leiter:s,pc:s.map(hoehe)})})}});
  function quint(s,art){var p=hoehe(s[0])+(art==='dur'?0:3),k=p*7%12;return k>6?k-12:k} // Vorzeichen der Tonart: Kreuze positiv, B negativ
  function tonarten(toene,vorzeichen){
    var T=toene.filter(function(x){return !x.pause&&!x.schlag});if(!T.length)return [];
    var dauer={},summe=0,namen={};
    T.forEach(function(x){var p=x.m%12;dauer[p]=(dauer[p]||0)+x.d;summe+=x.d;namen[x.name]=1});
    var letzter=T.reduce(function(a,b){return b.t>a.t||b.t===a.t&&b.m<a.m?b:a}).m%12;
    return ALLE.map(function(k){
      var in_=0,fehlt=k.pc.filter(function(p){return !dauer[p]}).length,
        fremd=Object.keys(namen).filter(function(n){return k.pc.indexOf(hoehe(n))<0}),
        anders=Object.keys(namen).filter(function(n){return k.pc.indexOf(hoehe(n))>=0&&k.leiter.indexOf(n)<0}).length;
      k.pc.forEach(function(p){in_+=dauer[p]||0});
      var punkte=4*(1-in_/summe)+.04*fehlt+.05*anders+(k.art==='harmonisch-moll'?.03:0)
        -.2*(letzter===k.pc[0])-.4*(dauer[k.pc[0]]||0)/summe-.2*(dauer[k.pc[4]]||0)/summe
        -(vorzeichen&&quint(k.leiter,k.art)===(Math.abs(vorzeichen)===6?6:vorzeichen)?.2:0);
      return {name:k.name,art:k.art,leiter:k.leiter,fremd:fremd,fehlt:k.leiter.filter(function(n){return !dauer[hoehe(n)]}),punkte:punkte}
    }).sort(function(a,b){return a.punkte-b.punkte})
      // Cis-Moll und Des-Moll klingen gleich: nur die besser passende Schreibweise behalten
      .filter(function(k,i,A){return A.findIndex(function(x){return x.art===k.art&&hoehe(x.leiter[0])===hoehe(k.leiter[0])})===i})}
  // Intervalle: Stufe aus den Stammtönen (0 = Prime), Größe aus den Halbtonschritten
  var STUFEN=['Prime','Sekunde','Terz','Quarte','Quinte','Sexte','Septime','Oktave'],REIN=[0,5,7,12],GROSS=[0,2,4,5,7,9,11,12];
  function groesse(st,h){var d=h-GROSS[st];return (REIN.indexOf(GROSS[st])>=0?{'-1':'verm.',0:'reine',1:'überm.'}:{'-2':'verm.','-1':'kleine',0:'große',1:'überm.'})[d]||''}
  return {tonarten:tonarten,skala:skala,hoehe:hoehe,name:name,groesse:groesse,STUFEN:STUFEN}})();
