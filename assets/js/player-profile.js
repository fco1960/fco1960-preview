(function(){
const params=new URLSearchParams(location.search),id=params.get('id');
const root=document.getElementById('player-root');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate=s=>s?new Date(s+'T00:00:00').toLocaleDateString('ru-RU'):'—';
const age=s=>{if(!s)return '—';const b=new Date(s+'T00:00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;return a;};
const ageText=s=>{const n=age(s),m=n%100,d=n%10;return n+' '+(m>=11&&m<=14?'лет':d===1?'год':d>=2&&d<=4?'года':'лет');};
const season=2026;
function minuteNumber(v){const z=String(v??'').match(/^(\d+)(?:\+(\d+))?/);return z?Number(z[1])+Number(z[2]||0):null;}
function calcStats(games,pid){
const played=games.filter(m=>m.status==='played'&&((m.lineup||[]).includes(pid)||(m.subs||[]).some(s=>s.team!=='opponent'&&(s.player_in===pid||s.player===pid))));
const st={appearances:played.length,starts:0,subApps:0,goals:0,assists:0,yellow:0,secondYellow:0,directRed:0,ownGoals:0,minutes:0,minutesKnown:true};
played.forEach(m=>{
 const start=(m.lineup||[]).includes(pid),incoming=(m.subs||[]).find(s=>s.team!=='opponent'&&(s.player_in===pid||s.player===pid));
 const outgoing=(m.subs||[]).find(s=>s.team!=='opponent'&&s.player_out===pid);
 if(start)st.starts++;else if(incoming)st.subApps++;
 (m.events||[]).forEach(e=>{
  if(e.team==='opponent')return;
  if(e.player===pid){
   if(e.type==='goal'||e.type==='penalty_goal')st.goals++;
   if(e.type==='own_goal')st.ownGoals++;
   if(e.type==='yellow')st.yellow++;
   if(e.type==='second_yellow')st.secondYellow++;
   if(e.type==='red')st.directRed++;
  }
  if(e.assist===pid&&e.type!=='own_goal')st.assists++;
 });
 const outMin=outgoing?minuteNumber(outgoing.minute):null,inMin=incoming?minuteNumber(incoming.minute):null;
 if(start){if(outMin!==null)st.minutes+=outMin;else st.minutes+=90;}
 else if(incoming){if(inMin!==null)st.minutes+=Math.max(0,90-inMin);else st.minutesKnown=false;}
});
st.goalActions=st.goals+st.assists;
st.redCards=st.secondYellow+st.directRed;
return st;
}
function avg(v,s){return s.appearances?(v/s.appearances).toFixed(2).replace(/\.?0+$/,''):'—';}
function tile(value,label,average){return '<div class="profile-stat-tile"><b>'+esc(value)+'</b><span>'+esc(label)+'</span>'+(average!==null?'<small>в среднем '+esc(average)+' за матч</small>':'')+'</div>';}
function extraTile(value,label,s){return '<div class="profile-extra-tile"><b>'+esc(value)+'</b><span>'+esc(label)+'</span><small>в среднем '+esc(avg(value,s))+' за матч</small></div>';}
Promise.all([fetch('./data/players.json').then(r=>r.json()),fetch('./data/matches.json').then(r=>r.json())]).then(([players,games])=>{
 const p=players.find(x=>x.id===id);
 if(!p){root.innerHTML='<div class="eyebrow">ОНТВФ · ПРОФИЛЬ ИГРОКА</div><h1>Игрок не найден</h1><a class="text-link" href="./matches.html">← К матчам</a>';return;}
 const mfy=p.birthdate&&Number(p.birthdate.slice(0,4))>=season-22;
 const seasonGames=games.filter(m=>String(m.season||String(m.date||'').slice(0,4))===String(season));
 const seasonStats=calcStats(seasonGames,p.id),careerStats=calcStats(games,p.id);
 const mine=games.filter(m=>(m.lineup||[]).includes(p.id)||(m.subs||[]).some(s=>s.team!=='opponent'&&(s.player_in===p.id||s.player===p.id))).sort((a,b)=>b.date.localeCompare(a.date));
 const academy=p.academy?'<a class="profile-academy-logo" href="./academy.html" title="Академия им. Ю.П. Сёмина"><img src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/main/assets/images/afs.png" alt="Академия им. Ю.П. Сёмина"></a>':'';
 const mf=mfy?'<span class="profile-mf" tabindex="0" aria-label="МФ — молодой футболист">МФ<span class="profile-mark-tip"><b>Молодой футболист</b><br>Игрок, которому в год турнира исполняется не более 22 лет и который имеет право выступать за сборные России. В сезоне '+season+' — футболист не старше '+(season-22)+' года рождения. На поле на протяжении матча должно находиться не менее двух игроков с этим статусом.</span></span>':'';
 const primary='<div class="profile-stat-grid">'+
 tile(seasonStats.appearances,'Матчи',null)+
 tile(seasonStats.starts,'В старте',avg(seasonStats.starts,seasonStats))+ 
 tile(seasonStats.goals,'Голы',avg(seasonStats.goals,seasonStats))+
 tile(seasonStats.assists,'Голевые передачи',avg(seasonStats.assists,seasonStats))+
 tile(seasonStats.goalActions,'Гол + пас',avg(seasonStats.goalActions,seasonStats))+
 tile(seasonStats.yellow,'Жёлтые карточки',avg(seasonStats.yellow,seasonStats))+
 tile(seasonStats.minutesKnown?seasonStats.minutes:'—','Минуты',seasonStats.minutesKnown?avg(seasonStats.minutes,seasonStats):'—')+
 '</div>';
 const secondary='<div class="profile-extra-stats">'+
 extraTile(seasonStats.subApps,'Выходы на замену',seasonStats)+
 extraTile(seasonStats.secondYellow,'Вторые жёлтые',seasonStats)+
 extraTile(seasonStats.directRed,'Прямые красные',seasonStats)+
 extraTile(seasonStats.ownGoals,'Автоголы',seasonStats)+
 '</div>';
 root.innerHTML='<div class="eyebrow">ОНТВФ · ПРОФИЛЬ ИГРОКА</div>'+
 '<section class="player-profile-hero"><div class="player-number">'+esc(p.number??'—')+'</div><div class="player-profile-name"><div class="player-name-line"><span class="player-name-stack"><span>'+esc(p.first_name).toLocaleUpperCase('ru-RU')+'</span><h1>'+esc(p.last_name).toLocaleUpperCase('ru-RU')+'</h1></span><span class="player-badges">'+mf+academy+'</span></div><small>'+esc(p.position||'Позиция уточняется')+'</small></div><img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'" onerror="this.style.display=\'none\'"></section>'+
 '<div class="section-head profile-stat-heading"><div><small>SEASON '+season+'</small><h2>Статистика сезона</h2></div></div>'+primary+
 '<section class="profile-section profile-secondary-section"><div class="section-head"><div><h2>Дополнительные показатели</h2></div><span class="muted">Среднее рассчитано на один матч с участием игрока</span></div>'+secondary+'</section>'+
 '<section class="profile-section"><div class="section-head"><div><h2>Данные игрока</h2></div></div><div class="profile-bio"><span class="birthdate-line">Дата рождения <b id="player-birthdate">'+esc(fmtDate(p.birthdate))+' <span class="profile-age" id="player-age">('+ageText(p.birthdate)+')</span></b></span><span>Рост <b>'+(p.height?esc(p.height)+' см':'—')+'</b></span><span>Вес <b>'+(p.weight?esc(p.weight)+' кг':'—')+'</b></span></div></section>'+
 '<section class="profile-section"><div class="section-head"><div><small>RECENT FORM</small><h2>Последние матчи</h2></div></div><div id="p-recent" class="profile-matches">'+mine.slice(0,5).map(row).join('')+'</div></section>'+
 '<details class="profile-expand"><summary>Полная статистика за всё время в клубе</summary><div class="profile-expand-content"><section class="profile-section"><div class="section-head"><div><h2>Карьера в клубе</h2></div><span class="muted">По оцифрованному архиву ОНТВФ</span></div><div class="profile-stat-grid">'+
 tile(careerStats.appearances,'Матчи',null)+tile(careerStats.starts,'В старте',avg(careerStats.starts,careerStats))+tile(careerStats.goals,'Голы',avg(careerStats.goals,careerStats))+tile(careerStats.assists,'Голевые передачи',avg(careerStats.assists,careerStats))+tile(careerStats.goalActions,'Гол + пас',avg(careerStats.goalActions,careerStats))+tile(careerStats.yellow,'Жёлтые карточки',avg(careerStats.yellow,careerStats))+tile(careerStats.minutesKnown?careerStats.minutes:'—','Минуты',careerStats.minutesKnown?avg(careerStats.minutes,careerStats):'—')+'</div><h3 class="profile-extra-title">Дополнительные показатели</h3><div class="profile-extra-stats">'+extraTile(careerStats.subApps,'Выходы на замену',careerStats)+extraTile(careerStats.secondYellow,'Вторые жёлтые',careerStats)+extraTile(careerStats.directRed,'Прямые красные',careerStats)+extraTile(careerStats.ownGoals,'Автоголы',careerStats)+'</div></section></div></details>'+
 '<details class="profile-expand"><summary>Все матчи за клуб</summary><div class="profile-expand-content"><div class="profile-matches">'+mine.map(row).join('')+'</div></div></details>'+
 '<p class="profile-footnote">Статистика считается автоматически по матчам, составам, заменам и событиям, внесённым в архив ОНТВФ. Средние показатели — на один матч, в котором игрок выходил на поле. Неполные протоколы в расчёт не попадают.</p><a class="text-link" href="./matches.html">← К матчам</a>';
 setInterval(function(){var el=document.getElementById('player-age');if(el)el.textContent='('+ageText(p.birthdate)+')';},60000);
 function row(m){const score=m.home?m.gf+' : '+m.ga:m.ga+' : '+m.gf,op=m.home?m.opponent+' (дома)':m.opponent+' (в гостях)';return '<a class="profile-match-row" href="'+esc(m.detail||'#')+'"><time>'+fmtDate(m.date)+'</time><span><b>'+esc(op)+'</b><small>'+esc(m.tournament||'')+' · '+esc(m.stage||'')+'</small></span><strong>'+score+'</strong></a>';}
}).catch(()=>{root.innerHTML='<h1>Не удалось загрузить карточку</h1><a href="./matches.html">Вернуться к матчам</a>';});
})();