(function(){
  function fmtDate(s){var p=s.split('-');return p[2]+'.'+p[1]+'.'+p[0];}
  function score(m){return m.home?m.gf+' : '+m.ga:m.ga+' : '+m.gf;}
  function teams(m){return m.home?['ФК «Орёл»',m.opponent]:[m.opponent,'ФК «Орёл»'];}
  fetch('./data/matches.json').then(function(r){if(!r.ok)throw Error('matches.json');return r.json();}).then(function(data){
    var root=document.querySelector('[data-match-list]');
    if(root){data.slice().sort(function(a,b){return b.date.localeCompare(a.date);}).forEach(function(m){
      var t=teams(m),a=document.createElement('a');a.className='match-card';a.href=m.detail;
      a.innerHTML='<div class="match-card-meta">'+fmtDate(m.date)+' · '+m.tournament+' · '+m.stage+'</div><div class="match-card-score"><b>'+t[0]+'</b><strong>'+score(m)+'</strong><b>'+t[1]+'</b></div><div class="match-card-foot">'+(m.status==='played'?'Матч завершён':'Статус уточняется')+(m.attendance?' · Зрителей: '+m.attendance:'')+' <span>Протокол →</span></div>';
      root.appendChild(a);
    });}
    var last=document.querySelector('[data-last-match]');
    if(last&&data.length){var m=data.slice().sort(function(a,b){return b.date.localeCompare(a.date);})[0],t=teams(m);last.href=m.detail;last.innerHTML='<small>ПОСЛЕДНИЙ МАТЧ · '+fmtDate(m.date)+'</small><b>'+t[0]+' <span>'+score(m)+'</span> '+t[1]+'</b><em>'+m.tournament+' · '+m.stage+'</em>';}
    var s=document.querySelector('[data-stats]');
    if(s){var played=data.filter(function(m){return m.status==='played'}),w=0,d=0,l=0,gf=0,ga=0;played.forEach(function(m){var x=m.home?m.gf:m.ga,y=m.home?m.ga:m.gf;gf+=x;ga+=y;if(x>y)w++;else if(x===y)d++;else l++;});s.innerHTML=[[played.length,'Матчей'],[w,'Побед'],[d,'Ничьих'],[l,'Поражений'],[gf,'Забито'],[ga,'Пропущено']].map(function(x){return '<div class="stat-chip"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join('');}
  }).catch(function(e){console.warn('Не удалось загрузить архив матчей',e);});
})();