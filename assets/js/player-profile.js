(function(){
const params=new URLSearchParams(location.search),id=params.get('id'),root=document.getElementById('player-root'),season=2026;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate=s=>s?new Date(s+'T00:00:00').toLocaleDateString('ru-RU'):'—';
const age=s=>{if(!s)return '—';const b=new Date(s+'T00:00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;return a;};
const ageText=s=>{const n=age(s),m=n%100,d=n%10;return n+' '+(m>=11&&m<=14?'лет':d===1?'год':d>=2&&d<=4?'года':'лет');};
const compact=n=>Number(n||0).toLocaleString('ru-RU',{maximumFractionDigits:2});
const meta=(s,key,denom=s.appearances)=>{const v=s[key]??0,r=s.ranks?.[key];const a=denom>0?compact(v/denom)+'/матч':null;return (a?a+' · ':'')+(r?'#'+r:'');};
const mainTile=(s,key,label,denom=s.appearances)=>'<div class="profile-stat-tile"><b>'+compact(s[key])+'</b><span>'+label+'</span><small>'+meta(s,key,denom)+'</small></div>';
const mini=(s,key,label,denom=s.appearances,extra='')=>'<span class="profile-mini-stat"><b>'+compact(s[key])+'</b><span>'+label+'</span><small>'+(extra||meta(s,key,denom))+'</small></span>';
Promise.all([
 fetch('./data/players.json').then(r=>r.json()),
 fetch('./data/matches.json').then(r=>r.json()),
 fetch('./data/seasons/2026-player-stats.json').then(r=>r.json())
]).then(([players,games,seasonData])=>{
 const p=players.find(x=>x.id===id),stats=seasonData.players||{},eventTotals={};
 players.forEach(x=>eventTotals[x.id]={assists:0,penaltiesWon:0,goals:Number(stats[x.id]?.goals||0)});
 games.filter(m=>String(m.season)===String(season)).forEach(m=>{
  let events=m.events||[];
  try{const saved=JSON.parse(localStorage.getItem('ontvf-match-times-'+m.id)||'null');if(saved)events=events.map((e,i)=>{const x=Object.assign({},e);if(saved.assists&&i<saved.assists.length){if(saved.assists[i])x.assist=saved.assists[i];else delete x.assist;}if(saved.earned&&i<saved.earned.length){if(saved.earned[i])x.earned_by=saved.earned[i];else delete x.earned_by;}return x;});}catch(e){}
  events.forEach(e=>{if((e.team||"orel")==="orel"&&e.assist&&eventTotals[e.assist])eventTotals[e.assist].assists++;if((e.team||"orel")==="orel"&&e.earned_by&&eventTotals[e.earned_by])eventTotals[e.earned_by].penaltiesWon++;});
 });
 players.forEach(x=>{const t=eventTotals[x.id],base=stats[x.id]||{};t.goalActions=t.goals+t.assists;t.ranks={};});
 ['assists','goalActions','penaltiesWon'].forEach(k=>{const vals=players.map(x=>eventTotals[x.id][k]);players.forEach(x=>eventTotals[x.id].ranks[k]=1+vals.filter(v=>v>eventTotals[x.id][k]).length);});
 const s=Object.assign({},stats[id]||{},eventTotals[id]||{});s.ranks=Object.assign({},stats[id]?.ranks||{},eventTotals[id]?.ranks||{});
 if(!p){root.innerHTML='<div class="eyebrow">ОНТВФ · ПРОФИЛЬ ИГРОКА</div><h1>Игрок не найден</h1><a class="text-link" href="./matches.html">← К матчам</a>';return;}
 const mfy=p.birthdate&&Number(p.birthdate.slice(0,4))>=season-22;
 const mine=games.filter(m=>(m.lineup||[]).includes(p.id)||(m.subs||[]).some(x=>x.team!=='opponent'&&(x.player_in===p.id||x.player_out===p.id))||(m.events||[]).some(e=>(e.team||'orel')!=='opponent'&&(e.player===p.id||e.assist===p.id||e.earned_by===p.id))).sort((a,b)=>b.date.localeCompare(a.date));
 const career={squad:0,appearances:0,starts:0,subApps:0,goals:0,assists:0,yellow:0,secondYellow:0,directRed:0,redCards:0,ownGoals:0,penaltiesWon:0,minutes:0};
 const minuteNumber=v=>{const z=String(v??"0").match(/^(\d+)(?:\+(\d*))?/);return z?Number(z[1])+Number(z[2]||0):0;};
 games.forEach(m=>{
  let saved=null;try{saved=JSON.parse(localStorage.getItem('ontvf-match-times-'+m.id)||'null');}catch(e){}
  const ownSubs=(m.subs||[]).map((x,i)=>Object.assign({},x,{minute:saved&&saved.subs&&saved.subs[i]?saved.subs[i]:x.minute})).filter(x=>(x.team||"orel")==="orel");
  const careerEvents=(m.events||[]).map((e,i)=>{const x=Object.assign({},e,{minute:saved&&saved.events&&saved.events[i]?saved.events[i]:e.minute});if(saved&&saved.assists&&i<saved.assists.length){if(saved.assists[i])x.assist=saved.assists[i];else delete x.assist;}if(saved&&saved.earned&&i<saved.earned.length){if(saved.earned[i])x.earned_by=saved.earned[i];else delete x.earned_by;}return x;});
  const starters=new Set(m.lineup||[]);
  const listed=new Set([...(m.lineup||[]),...(m.bench||[])]);ownSubs.forEach(x=>{if(x.player_in)listed.add(x.player_in);if(x.player_out)listed.add(x.player_out);});if(listed.has(p.id))career.squad++;
  const played=new Set(starters);
  ownSubs.forEach(x=>{if(x.player_in)played.add(x.player_in);});
  careerEvents.forEach(e=>{if((e.team||"orel")==="orel"){if(e.player)played.add(e.player);if(e.assist)played.add(e.assist);if(e.earned_by)played.add(e.earned_by);}});
  played.forEach(pid=>{
   if(pid!==p.id)return;
   career.appearances++;
   const started=starters.has(pid);if(started)career.starts++;else career.subApps++;
   const ins=ownSubs.filter(x=>x.player_in===pid).map(x=>minuteNumber(x.minute));
   const outs=ownSubs.filter(x=>x.player_out===pid).map(x=>minuteNumber(x.minute));
   const start=started?0:(ins.length?Math.min.apply(null,ins):0);
   const red=careerEvents.filter(e=>(e.team||"orel")==="orel"&&e.player===pid&&(e.type==="red"||e.type==="second_yellow")).map(e=>minuteNumber(e.minute));
   const possibleEnds=outs.concat(red).filter(x=>x>=start);
   const end=possibleEnds.length?Math.min.apply(null,possibleEnds):minuteNumber(saved&&saved.fulltime?saved.fulltime:(m.fulltime_minute||"90"));
   career.minutes+=Math.max(0,end-start);
  });
  careerEvents.forEach(e=>{
   if((e.team||"orel")!=="orel")return;
   if(e.player===p.id){
    if(e.type==="goal"||e.type==="penalty_goal")career.goals++;
    else if(e.type==="own_goal")career.ownGoals++;
    else if(e.type==="yellow")career.yellow++;
    else if(e.type==="second_yellow")career.secondYellow++;
    else if(e.type==="red")career.directRed++;
   }
   if(e.assist===p.id)career.assists++;
   if(e.earned_by===p.id)career.penaltiesWon++;
  });
 });
 career.goalActions=career.goals+career.assists;
 career.redCards=career.secondYellow+career.directRed;
 const careerMarkup='<section class="profile-section career-stats"><div class="section-head"><div><small>CAREER TOTALS</small><h2>Статистика за всё время в клубе</h2></div></div><div class="profile-stat-grid">'+mainTile(career,'appearances','Матчи',null)+mainTile(career,'starts','В старте')+mainTile(career,'goals','Голы')+mainTile(career,'assists','Ассисты')+mainTile(career,'yellow','Жёлтые')+'</div><div class="profile-mini-stats">'+mini(career,'subApps','Выходы на замену')+mini(career,'goalActions','Результативные действия')+mini(career,'redCards','Красные',career.appearances,compact(career.secondYellow)+' · 2Ж / '+compact(career.directRed)+' · ПР')+mini(career,'ownGoals','Автоголы')+mini(career,'penaltiesWon','Заработанные пенальти')+mini(career,'minutes','Минуты')+'</div><p class="profile-footnote">Сумма по всем оцифрованным матчам клуба, в которых игрок выходил на поле. Заявка без выхода на поле не считается матчем.</p></section>';
 const academy=p.academy?'<span class="profile-academy-logo"><img src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/main/assets/images/afs.png" alt="Академия им. Ю.П. Сёмина"></span>':'';
 const mf=mfy?'<span class="profile-mf" tabindex="0" aria-label="МФ — молодой футболист">МФ<span class="profile-mark-tip"><b>Молодой футболист</b><br>Игрок, которому в год турнира исполняется не более 22 лет и который имеет право выступать за сборные России. В сезоне '+season+' — футболист не старше '+(season-22)+' года рождения.</span></span>':'';
 const reds=mini(s,'redCards','Красные',s.appearances,compact(s.appearances?s.redCards/s.appearances:0)+'/матч · 2Ж '+compact(s.secondYellow)+' · ПР '+compact(s.directRed)+(s.ranks?.redCards?' · #'+s.ranks.redCards:''));
 const extras='<div class="profile-mini-stats">'+
 mini(s,'squad','В заявке',null)+
 mini(s,'goalActions','Результативные действия')+
 reds+
 mini(s,'ownGoals','Автоголы')+mini(s,'penaltiesWon','Заработанные пенальти')+
 mini(s,'minutes','Минуты')+
 '</div>';
 root.innerHTML='<div class="eyebrow">ОНТВФ · ПРОФИЛЬ ИГРОКА</div>'+
 '<section class="player-profile-hero"><div class="player-number"><span>'+esc(p.number??'—')+'</span></div><div class="player-profile-name"><div class="player-name-line"><span class="player-name-stack"><span>'+esc(p.first_name).toLocaleUpperCase('ru-RU')+'</span><h1>'+esc(p.last_name).toLocaleUpperCase('ru-RU')+'</h1></span><span class="player-badges">'+mf+academy+'</span></div><small>'+esc(p.position||'Позиция уточняется')+'</small>'+(p.status?'<small class="player-status">'+esc(p.status)+'</small>':'')+'</div><img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'" onerror="this.style.display=\'none\'"></section>'+
 '<div class="section-head profile-stat-heading"><div><small>SEASON '+season+'</small><h2>Статистика сезона</h2></div><span class="profile-team-rank">МЕСТО В КОМАНДЕ</span></div>'+
 '<div class="profile-stat-grid">'+mainTile(s,'appearances','Матчи',null)+mainTile(s,'starts','В старте')+mainTile(s,'goals','Голы')+mainTile(s,'assists','Ассисты')+mainTile(s,'yellow','Жёлтые')+'</div>'+extras+
 careerMarkup+'<section class="profile-section"><div class="section-head"><div><h2>Данные игрока</h2></div></div><div class="profile-bio"><span class="birthdate-line">Дата рождения <b>'+esc(fmtDate(p.birthdate))+' <span class="profile-age" id="player-age">('+ageText(p.birthdate)+')</span></b></span><span>Рост <b>'+(p.height?esc(p.height)+' см':'—')+'</b></span><span>Вес <b>'+(p.weight?esc(p.weight)+' кг':'—')+'</b></span></div></section>'+
 '<section class="profile-section"><div class="section-head"><div><small>RECENT FORM</small><h2>Последние матчи</h2></div></div><div class="profile-matches">'+mine.slice(0,5).map(row).join('')+'</div></section>'+
 '<details class="profile-expand"><summary>Все матчи, в которых выходил на поле</summary><div class="profile-expand-content"><div class="profile-matches">'+mine.map(row).join('')+'</div></div></details>'+
 '<p class="profile-footnote">Среднее указано на один матч с участием игрока. # — место среди игроков «Орла» по соответствующему показателю; одинаковые значения занимают одно место. Статистика и места рассчитываются по оцифрованным матчам сезона '+season+' и обновляются вместе с архивом.</p><a class="text-link" href="./matches.html">← К матчам</a>';
 const alignNumber=()=>{const num=root.querySelector('.player-number'),name=root.querySelector('.player-name-stack');if(num&&name){const h=name.getBoundingClientRect().height;num.style.setProperty('height',h+'px','important');num.style.setProperty('min-height','0','important');num.style.display='flex';num.style.alignItems='center';num.style.justifyContent='center';}};requestAnimationFrame(alignNumber);window.addEventListener('resize',alignNumber);
 setInterval(()=>{const el=document.getElementById('player-age');if(el)el.textContent='('+ageText(p.birthdate)+')';},60000);
 function row(m){const score=m.home?m.gf+' : '+m.ga:m.ga+' : '+m.gf,op=m.home?m.opponent+' (дома)':m.opponent+' (в гостях)';return '<a class="profile-match-row" href="'+esc(m.detail||'#')+'"><time>'+fmtDate(m.date)+'</time><span><b>'+esc(op)+'</b><small>'+esc(m.tournament||'')+' · '+esc(m.stage||'')+'</small></span><strong>'+score+'</strong></a>';}
}).catch(()=>{root.innerHTML='<h1>Не удалось загрузить карточку</h1><a href="./matches.html">Вернуться к матчам</a>';});
})();