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
function keeperStats(games,pid,players){
 const byId={};players.forEach(x=>byId[x.id]=x);
 const out={appearances:0,starts:0,goalsConceded:0,cleanSheets:0,incompleteMatches:0};
 const minute=v=>{const z=String(v??"0").match(/^(\d+)(?:\+(\d*))?/);return z?Number(z[1])+Number(z[2]||0):0;};
 games.forEach(m=>{
  const starters=m.lineup||[],subs=(m.subs||[]).filter(x=>(x.team||"orel")==="orel").slice().sort((a,b)=>minute(a.minute)-minute(b.minute));
  const startKeeper=starters.find(x=>byId[x]?.position==="Вратарь");
  const keeperSubs=subs.filter(x=>byId[x.player_in]?.position==="Вратарь"||byId[x.player_out]?.position==="Вратарь");
  const segments=[];
  if(startKeeper)segments.push({id:startKeeper,start:0,end:10000});
  let current=startKeeper;
  keeperSubs.forEach(x=>{
   if(x.player_out===current&&byId[x.player_in]?.position==="Вратарь"){
    segments[segments.length-1].end=minute(x.minute);
    segments.push({id:x.player_in,start:minute(x.minute),end:10000});current=x.player_in;
   }
  });
  if(!segments.some(x=>x.id===pid))return;
  out.appearances++;if(startKeeper===pid)out.starts++;
  const goals=(m.events||[]).filter(e=>(e.team==="opponent"&&["goal","penalty_goal"].includes(e.type))||(e.team==="orel"&&e.type==="own_goal"));
  const changed=segments.length>1;
  if(changed&&Number(m.ga||0)>goals.length){out.incompleteMatches++;return;}
  let conceded=0,known=true;
  if(Number(m.ga||0)===0){conceded=0;}
  else if(!changed){conceded=Number(m.ga||0);}
  else if(goals.length===Number(m.ga||0)){
   goals.forEach(e=>{const t=minute(e.minute),seg=segments.find(x=>t>=x.start&&t<x.end);if(seg&&seg.id===pid)conceded++;});
  }else{known=false;out.incompleteMatches++;}
  if(known){out.goalsConceded+=conceded;if(conceded===0)out.cleanSheets++;}
 });
 return out;
}
Promise.all([
 fetch('./data/players.json?v=20270102main3').then(r=>r.json()),
 fetch('./data/matches.json?v=20270102main10').then(r=>r.json()),
 fetch('./data/seasons/2026-player-stats.json?v=20261229main1').then(r=>r.json())
]).then(([players,games,seasonData])=>{
 const p=players.find(x=>x.id===id),stats=seasonData.players||{},eventTotals={};
 players.forEach(x=>eventTotals[x.id]={assists:0,penaltiesWon:0,goals:Number(stats[x.id]?.goals||0)});
 games.filter(m=>String(m.season)===String(season)).forEach(m=>{
  const events=m.events||[];
  events.forEach(e=>{if((e.team||"orel")==="orel"&&e.assist&&eventTotals[e.assist])eventTotals[e.assist].assists++;if((e.team||"orel")==="orel"&&e.earned_by&&eventTotals[e.earned_by])eventTotals[e.earned_by].penaltiesWon++;});
 });
 players.forEach(x=>{const t=eventTotals[x.id],base=stats[x.id]||{};t.goalActions=t.goals+t.assists;t.ranks={};});
 ['assists','goalActions','penaltiesWon'].forEach(k=>{const vals=players.map(x=>eventTotals[x.id][k]);players.forEach(x=>eventTotals[x.id].ranks[k]=1+vals.filter(v=>v>eventTotals[x.id][k]).length);});
 const s=Object.assign({},stats[id]||{},eventTotals[id]||{});s.ranks=Object.assign({},stats[id]?.ranks||{},eventTotals[id]?.ranks||{});
 if(!p){root.innerHTML='<div class="eyebrow">ОНТВФ · ПРОФИЛЬ ИГРОКА</div><h1>Игрок не найден</h1><a class="text-link" href="./matches.html">← К матчам</a>';return;}
 const isArchived=p.active===false,matchNames=new Set([p.id,p.name,...(p.aliases||[])]),isPlayer=value=>matchNames.has(value);
 const isKeeper=p.position==="Вратарь";
 const mfy=p.birthdate&&Number(p.birthdate.slice(0,4))>=season-22;
 const mine=games.filter(m=>(m.lineup||[]).some(isPlayer)||(m.bench||[]).some(isPlayer)||(m.subs||[]).some(x=>x.team!=='opponent'&&(isPlayer(x.player_in)||isPlayer(x.player_out)))||(m.events||[]).some(e=>(e.team||'orel')!=='opponent'&&(isPlayer(e.player)||isPlayer(e.assist)||isPlayer(e.earned_by)))).sort((a,b)=>b.date.localeCompare(a.date));
 const career={squad:0,appearances:0,starts:0,subApps:0,goals:0,assists:0,yellow:0,secondYellow:0,directRed:0,redCards:0,ownGoals:0,penaltiesWon:0,minutes:0};
 const minuteNumber=v=>{const z=String(v??"0").match(/^(\d+)(?:\+(\d*))?/);return z?Number(z[1])+Number(z[2]||0):0;};
 games.forEach(m=>{
  const ownSubs=(m.subs||[]).filter(x=>(x.team||"orel")==="orel");
  const careerEvents=m.events||[];
  const starters=new Set(m.lineup||[]);
  const listed=new Set([...(m.lineup||[]),...(m.bench||[])]);ownSubs.forEach(x=>{if(x.player_in)listed.add(x.player_in);if(x.player_out)listed.add(x.player_out);});if([...matchNames].some(name=>listed.has(name)))career.squad++;
  const played=new Set(starters);
  ownSubs.forEach(x=>{if(x.player_in)played.add(x.player_in);});
  careerEvents.forEach(e=>{if((e.team||"orel")==="orel"){if(e.player)played.add(e.player);if(e.assist)played.add(e.assist);if(e.earned_by)played.add(e.earned_by);}});
  played.forEach(pid=>{
   if(!isPlayer(pid))return;
   career.appearances++;
   const started=starters.has(pid);if(started)career.starts++;else career.subApps++;
   const ins=ownSubs.filter(x=>x.player_in===pid).map(x=>minuteNumber(x.minute));
   const outs=ownSubs.filter(x=>x.player_out===pid).map(x=>minuteNumber(x.minute));
   const start=started?0:(ins.length?Math.min.apply(null,ins):0);
   const red=careerEvents.filter(e=>(e.team||"orel")==="orel"&&e.player===pid&&(e.type==="red"||e.type==="second_yellow")).map(e=>minuteNumber(e.minute));
   const possibleEnds=outs.concat(red).filter(x=>x>=start);
   const end=possibleEnds.length?Math.min.apply(null,possibleEnds):minuteNumber(m.fulltime_minute||"90");
   career.minutes+=Math.max(0,end-start);
  });
  careerEvents.forEach(e=>{
   if((e.team||"orel")!=="orel")return;
   if(isPlayer(e.player)){
    if(e.type==="goal"||e.type==="penalty_goal")career.goals++;
    else if(e.type==="own_goal")career.ownGoals++;
    else if(e.type==="yellow")career.yellow++;
    else if(e.type==="second_yellow")career.secondYellow++;
    else if(e.type==="red")career.directRed++;
   }
   if(isPlayer(e.assist))career.assists++;
   if(isPlayer(e.earned_by))career.penaltiesWon++;
  });
 });
 career.goalActions=career.goals+career.assists;
 career.redCards=career.secondYellow+career.directRed;
 const keeperCareer=isKeeper?keeperStats(games,p.id,players):null;
 const careerMain=isKeeper?'<div class="profile-stat-grid">'+tileKeeper(keeperCareer.appearances,'Матчи')+tileKeeper(keeperCareer.goalsConceded,'Пропущено')+tileKeeper(keeperCareer.cleanSheets,'Сухие матчи')+tileKeeper(keeperCareer.appearances?(keeperCareer.goalsConceded/keeperCareer.appearances).toFixed(2).replace(".",","):"—","Пропущено за матч")+'</div>':'<div class="profile-stat-grid">'+mainTile(career,'appearances','Матчи',null)+mainTile(career,'starts','В старте')+mainTile(career,'goals','Голы')+mainTile(career,'assists','Ассисты')+mainTile(career,'yellow','Жёлтые')+'</div>';
 const careerExtra=isKeeper?'<div class="profile-mini-stats">'+mini(career,'goals','Голы')+mini(career,'assists','Ассисты')+mini(career,'starts','Матчи в старте')+mini(career,'minutes','Минуты')+'</div>':'<div class="profile-mini-stats">'+mini(career,'subApps','Выходы на замену')+mini(career,'goalActions','Результативные действия')+mini(career,'redCards','Красные',career.appearances,compact(career.secondYellow)+' · 2Ж / '+compact(career.directRed)+' · ПР')+mini(career,'ownGoals','Автоголы')+mini(career,'penaltiesWon','Заработанные пенальти')+mini(career,'minutes','Минуты')+'</div>';
 const careerMarkup='<section class="profile-section career-stats"><div class="section-head"><div><h2>Статистика за всё время в клубе</h2></div></div>'+careerMain+careerExtra+'<p class="profile-footnote">Сумма по всем оцифрованным матчам клуба. Вратарские пропущенные распределяются по игровому времени из протоколов; если замена вратаря есть, но хронология голов неполная, матч отмечается как неполный и не распределяется наугад.</p></section>';
 function tileKeeper(value,label){return '<div class="profile-stat-tile"><b>'+value+'</b><span>'+label+'</span></div>';}

 const academy=p.academy?'<span class="profile-academy-logo" role="img" aria-label="Академия футбола им. Ю.П. Сёмина" title="Академия футбола им. Ю.П. Сёмина">АФ</span>':'';
 const mf=!isArchived&&mfy?'<span class="profile-mf" tabindex="0" aria-label="МФ — молодой футболист">МФ<span class="profile-mark-tip"><b>Молодой футболист</b><br>Игрок, которому в год турнира исполняется не более 22 лет и который имеет право выступать за сборные России. В сезоне '+season+' — футболист не старше '+(season-22)+' года рождения.</span></span>':'';
 const keeperSeason= isKeeper?keeperStats(games.filter(m=>String(m.season)===String(season)),p.id,players):null;
 const keeperSeasonMarkup=isKeeper?'<div class="profile-stat-grid">'+tileKeeper(keeperSeason.appearances,'Матчи')+tileKeeper(keeperSeason.goalsConceded,'Пропущено')+tileKeeper(keeperSeason.cleanSheets,'Сухие матчи')+tileKeeper(keeperSeason.appearances?(keeperSeason.goalsConceded/keeperSeason.appearances).toFixed(2).replace(".",","):"—","Пропущено за матч")+'</div><div class="profile-mini-stats">'+mini(s,"goals","Голы")+mini(s,"assists","Ассисты")+mini(s,"starts","Матчи в старте")+mini(s,"minutes","Минуты")+'</div><p class="profile-footnote">Если в матче была замена вратаря, пропущенные распределяются по минутам голов. При неполной хронологии голов статистика пропущенных за такой матч не приписывается наугад. Неполных матчей: '+keeperSeason.incompleteMatches+'.</p>':"";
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
 (isArchived?'':'<div class="section-head profile-stat-heading"><div><h2>Статистика сезона</h2></div><span class="profile-team-rank">МЕСТО В КОМАНДЕ</span></div>'+(isKeeper?keeperSeasonMarkup:'<div class="profile-stat-grid">'+mainTile(s,'appearances','Матчи',null)+mainTile(s,'starts','В старте')+mainTile(s,'goals','Голы')+mainTile(s,'assists','Ассисты')+mainTile(s,'yellow','Жёлтые')+'</div>'+extras))+
 careerMarkup+'<section class="profile-section"><div class="section-head"><div><h2>Данные игрока</h2></div></div><div class="profile-bio"><span class="birthdate-line">Дата рождения <b>'+esc(fmtDate(p.birthdate))+' <span class="profile-age" id="player-age">('+ageText(p.birthdate)+')</span></b></span>'+(isArchived?'<span>В «Орле» <b>с '+esc(fmtDate(p.joined))+' по '+esc(fmtDate(p.left))+'</b></span>':'<span>Рост <b>'+(p.height?esc(p.height)+' см':'—')+'</b></span><span>Вес <b>'+(p.weight?esc(p.weight)+' кг':'—')+'</b></span>')+'</div></section>'+
 '<section class="profile-section"><div class="section-head"><div><h2>Последние матчи</h2></div></div><div class="profile-matches">'+mine.slice(0,5).map(row).join('')+'</div></section>'+
 '<details class="profile-expand"><summary>Все матчи, в которых выходил на поле</summary><div class="profile-expand-content"><div class="profile-matches">'+mine.map(row).join('')+'</div></div></details>'+
 (isArchived?'':'<p class="profile-footnote">Среднее указано на один матч с участием игрока. # — место среди игроков «Орла» по соответствующему показателю; одинаковые значения занимают одно место. Статистика и места рассчитываются по оцифрованным матчам сезона '+season+' и обновляются вместе с архивом.</p>')+'<a class="text-link" href="./matches.html">← К матчам</a>';
 const alignNumber=()=>{const num=root.querySelector('.player-number'),name=root.querySelector('.player-name-stack');if(num&&name){const h=name.getBoundingClientRect().height;num.style.setProperty('height',h+'px','important');num.style.setProperty('min-height','0','important');num.style.display='flex';num.style.alignItems='center';num.style.justifyContent='center';}};requestAnimationFrame(alignNumber);window.addEventListener('resize',alignNumber);
 setInterval(()=>{const el=document.getElementById('player-age');if(el)el.textContent='('+ageText(p.birthdate)+')';},60000);
 function row(m){const score=m.home?m.gf+' : '+m.ga:m.ga+' : '+m.gf,venue=m.venue_type==='neutral'?'нейтральное поле':(m.venue_type==='home'?'дома':(m.venue_type==='away'?'в гостях':(m.home?'дома':'в гостях'))),op=m.opponent+' ('+venue+')';return '<a class="profile-match-row" href="'+esc(m.detail||'#')+'"><time>'+fmtDate(m.date)+'</time><span><b>'+esc(op)+'</b><small>'+esc(m.tournament||'')+' · '+esc(m.stage||'')+'</small></span><strong>'+score+'</strong></a>';}
}).catch(()=>{root.innerHTML='<h1>Не удалось загрузить карточку</h1><a href="./matches.html">Вернуться к матчам</a>';});
})();