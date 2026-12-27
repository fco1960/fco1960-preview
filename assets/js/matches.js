(function(){
  function fmtDate(s){var p=s.split('-');return p[2]+'.'+p[1]+'.'+p[0];}
  function weekday(s){return ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'][new Date(s+'T12:00:00').getDay()];}
  function tournament(s){return String(s||'').replace(/^LEON\\s*[—-]\\s*/i,'').replace('Вторая лига Б','Вторая лига «Б»');}
  function score(m){return m.home?m.gf+' : '+m.ga:m.ga+' : '+m.gf;}
  function teams(m){return m.home?['Орёл',m.opponent]:[m.opponent,'Орёл'];}
  fetch('./data/matches.json').then(function(r){if(!r.ok)throw Error('matches.json');return r.json();}).then(function(data){
    function quickProtocol(m){
      var events=(m.events||[]).filter(function(e){return e.type==='goal'||e.type==='penalty_goal'||e.type==='own_goal'||e.type==='red';}).sort(function(a,b){return parseInt(a.minute,10)-parseInt(b.minute,10);});
      if(!events.length)return '';
      var names={averkiev:'Вадим Аверкиев',kotov2002:'Никита Котов',zemskov:'Павел Земсков',agakhanov:'Арсен Агаханов',sokol:'Данила Сокол',khmelevskoy:'Сергей Хмелевской',polyakov_dmitry:'Дмитрий Поляков',pyatin:'Степан Пятин',kopylov:'Дмитрий Копылов',grezev:'Кирилл Грезев',gordienko:'Вячеслав Гордиенко',ushakov:'Евгений Ушаков',nabatov:'Эмрах Набатов',kiselev_aleksey:'Алексей Киселёв',tsygankov:'Матвей Цыганков',merkulov:'Дмитрий Меркулов',leonov:'Архип Леонов',yakushin:'Андрей Якушин',bekoev:'Давид Бекоев',oshkin:'Артём Ошкин',fateev:'Максим Фатеев',bugaenko:'Игорь Бугаенко',arsentjev:'Даниил Арсентьев',dryaev:'Арсен Дряев',borisov_georgiy:'Георгий Борисов',mazurov:'Илья Мазуров',chernomyrdin:'Михаил Черномырдин',frolov:'Максим Фролов',izotov_pavel:'Павел Изотов'};function displayPlayer(value){if(names[value])return names[value];var parts=String(value||'').trim().split(/\\s+/);return parts.length>=2?parts[1]+' '+parts[0]:String(value||'').replace(/_/g,' ');}
      return '<div class="match-card-quick">'+events.map(function(e){
        var red=e.type==='red';
        return '<span class="'+(red?'quick-red':'')+'"><time>'+e.minute+'′</time>'+(red?'<img class="event-icon" src="./assets/icons1/yellow-red-card.svg" alt="" aria-hidden="true">':'<svg class="event-icon" aria-hidden="true"><use href="./assets/icons/match-events.svg#goal"></use></svg>')+' '+displayPlayer(e.player)+(red?' · удаление':' · гол')+'</span>';
      }).join('')+'</div>';
    }
    var root=document.querySelector('[data-match-list]');
    if(root){root.innerHTML='';data.slice().sort(function(a,b){return b.date.localeCompare(a.date);}).forEach(function(m,index){
      var t=teams(m),a=document.createElement('a');a.className='match-card'+(index===0?' match-card-featured':'');a.href=m.detail;
      a.innerHTML='<div class="match-card-top"><div class="match-card-meta">'+tournament(m.tournament)+' · '+(m.stage||'')+'</div><time class="match-card-date">'+fmtDate(m.date)+'<small>'+weekday(m.date)+'</small></time></div><div class="match-card-score"><b>'+t[0]+'</b><strong>'+score(m)+'</strong><b>'+t[1]+'</b></div>';
      root.appendChild(a);
    });}
    var last=document.querySelector('[data-last-match]');
    if(last&&data.length){var m=data.slice().sort(function(a,b){return b.date.localeCompare(a.date);})[0],t=teams(m);last.href=m.detail;last.innerHTML='<small>ПОСЛЕДНИЙ МАТЧ · '+fmtDate(m.date)+'</small><b>'+t[0]+' <span>'+score(m)+'</span> '+t[1]+'</b><em>'+m.tournament+' · '+m.stage+'</em>'+quickProtocol(m)+'<span class="match-card-foot">Открыть матчевый центр →</span>';}
    var s=document.querySelector('[data-stats]');
    if(s){var played=data.filter(function(m){return m.status==='played'}),w=0,d=0,l=0,gf=0,ga=0;played.forEach(function(m){var x=m.gf,y=m.ga;gf+=x;ga+=y;if(x>y)w++;else if(x===y)d++;else l++;});s.innerHTML=[[played.length,'Матчей'],[w,'Побед'],[d,'Ничьих'],[l,'Поражений'],[gf,'Забито'],[ga,'Пропущено']].map(function(x){return '<div class="stat-chip"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join('');}
  }).catch(function(e){console.warn('Не удалось загрузить архив матчей',e);});
})();