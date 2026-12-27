(function(){
"use strict";
var ROOT="./",PLAYER={
averkiev:["Вадим","Аверкиев",57],kotov2002:["Никита","Котов",33],zemskov:["Павел","Земсков",75],
agakhanov:["Арсен","Агаханов",70],sokol:["Данила","Сокол",97],khmelevskoy:["Сергей","Хмелевской",2],
polyakov_dmitry:["Дмитрий","Поляков",0],pyatin:["Степан","Пятин",45],kopylov:["Дмитрий","Копылов",55],
grezev:["Кирилл","Грезев",77],gordienko:["Вячеслав","Гордиенко",14],ushakov:["Евгений","Ушаков",5],
nabatov:["Эмрах","Набатов",10],kiselev_aleksey:["Алексей","Киселёв",99],tsygankov:["Матвей","Цыганков",24],
merkulov:["Дмитрий","Меркулов",8],leonov:["","Леонов",0],yakushin:["Андрей","Якушин",3],
bekoev:["Давид","Бекоев",66],oshkin:["Артём","Ошкин",9],fateev:["Максим","Фатеев",17],
bugaenko:["Игорь","Бугаенко",31],arsentjev:["Даниил","Арсентьев",7],dryaev:["Арсен","Дряев",61],
borisov_georgiy:["Георгий","Борисов",19],mazurov:["Илья","Мазуров",0],chernomyrdin:["Михаил","Черномырдин",0],
frolov:["Максим","Фролов",0],tokarev:["Артём","Токарев",0],kurnev:["Алексей","Курзенев",0],
abdullaev:["Анар","Абдуллаев",0],sakadeev:["Владислав","Сакадеев",0],klimov:["Никита","Климов",0],
drozdov:["Никита","Дроздов",0],shikhbabaev:["Муслим","Шихбабаев",0],vedeneev:["Максим","Веденеев",0],
sazonov:["Иван","Сазонов",0],pakhomov:["Дмитрий","Пахомов",0],izotov_pavel:["Павел","Изотов",58],kortkih:["Илья","Коротких",0],
podzolkov:["Захар","Подзолков",0],potapov:["Савва","Потапов",0],skvortsov:["Алексей","Скворцов",0],
chernyakov:["Даниил","Черняков",0],ivashov:["Матвей","Ивашов",0],grigoriev:["Даниил","Григорьев",0],gorbenko:["Сергей","Горбенко",0],kononenko:["Никита","Кононенко",0]
};
function person(id){var p=PLAYER[id];return p?{first:p[0],last:p[1],num:p[2]}:{first:"",last:String(id||"").replace(/_/g," "),num:""};}
function playerName(id){var p=person(id);if(p.first||PLAYER[id])return (p.first+" "+p.last).trim()||"Игрок";var raw=String(id||"").trim().split(/\s+/);if(raw.length>=2)return raw[1]+" "+raw[0];return raw[0]||"Игрок";}
function playerSurname(id){var p=PLAYER[id];if(p)return p[1];var raw=String(id||"").trim().split(/\s+/);return raw[0]||"Игрок";}
function fmtDate(d){if(!d)return "";var p=d.split("-");return p[2]+"."+p[1]+"."+p[0];}
function minute(v){var s=String(v==null?"":v);return /′$/.test(s)||/\+$/.test(s)?s:s+"′";}
function escapeHtml(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function score(m){return m.home?m.gf+" : "+m.ga:m.ga+" : "+m.gf;}
function side(m,team){return (team==="orel")?(m.home?"home":"away"):(m.home?"away":"home");}
function icon(type){
if(type==="goal")return '<img class="event-icon" src="./assets/icons1/goal.png" alt="" aria-hidden="true">';
if(type==="penalty_goal")return '<img class="event-icon" src="./assets/icons1/penalty_goal.png" alt="" aria-hidden="true">';
if(type==="own_goal")return '<img class="event-icon" src="./assets/icons1/own_goal.png" alt="" aria-hidden="true">';
if(type==="yellow")return '<img class="event-icon" src="./assets/icons1/yellow-card.svg" alt="" aria-hidden="true">';
if(type==="red")return '<img class="event-icon" src="./assets/icons1/red-card.svg" alt="" aria-hidden="true">';
if(type==="second_yellow")return '<img class="event-icon" src="./assets/icons1/yellow-red-card.svg" alt="" aria-hidden="true">';
if(type==="sub")return '<img class="event-icon sub-in-icon" src="./assets/icons1/substitution-on.svg" alt="" aria-hidden="true"><img class="event-icon sub-out-icon" src="./assets/icons1/substitution-of.svg" alt="" aria-hidden="true">';
return "";
}
function goalEvents(m){return (m.events||[]).filter(function(e){return ["goal","penalty_goal","own_goal"].indexOf(e.type)>=0;});}
function keyEvents(m){var es=(m.events||[]).filter(function(e){return ["goal","penalty_goal","own_goal","red","second_yellow"].indexOf(e.type)>=0;});var goals=es.filter(function(e){return ["goal","penalty_goal","own_goal"].indexOf(e.type)>=0;}),reds=es.filter(function(e){return e.type==="red"||e.type==="second_yellow";});var items=goals.map(function(e){return '<span class="key-goal">'+minute(e.minute)+' '+icon(e.type)+' <b>'+escapeHtml(playerName(e.player))+'</b> · '+escapeHtml(e.score||"гол")+'</span>';}).concat(reds.map(function(e){return '<span class="key-red">'+minute(e.minute)+' '+icon("red")+' <b>'+escapeHtml(playerName(e.player))+'</b> · удаление</span>';}));if(!items.length)return "";return '<div class="match-key-events"><span class="key-events-label">ОСНОВНЫЕ СОБЫТИЯ</span>'+items.join("")+'</div>';}
function timeline(m){
function minuteValue(v){var match=String(v==null?"0":v).match(/^(\d+)(?:\+(\d*))?$/);return match?(Number(match[1])*100+(match[2]===""?1:Number(match[2]||0))):0;}
var eventRows=(m.events||[]).map(function(e){var row=Object.assign({kind:"event"},e,{type:e.type==="substitution"?"sub":e.type});if(e.type==="substitution")row.player=e.player_in||e.player;return row;});
(m.subs||[]).forEach(function(s){var exists=eventRows.some(function(e){return e.type==="sub"&&String(e.minute)===String(s.minute)&&(e.player===s.player_in||e.player_in===s.player_in);});if(!exists)eventRows.push({kind:"sub",type:"sub",minute:s.minute,player:s.player_in,player_out:s.player_out,team:s.team||"orel"});});
var maxEventMinute=eventRows.reduce(function(max,e){return Math.max(max,minuteValue(e.minute));},9000);
var halfMinute=m.halftime_minute||"45",fullMinute=m.fulltime_minute||(maxEventMinute>9000?String(Math.floor(maxEventMinute/100))+"+"+(maxEventMinute%100):"90");
var all=[{kind:"whistle",minute:0,label:"СТАРТОВЫЙ СВИСТОК",whistleOrder:0},{kind:"whistle",minute:halfMinute,label:"ПЕРЕРЫВ",whistleOrder:1}].concat(eventRows,[{kind:"whistle",minute:fullMinute,label:"ФИНАЛЬНЫЙ СВИСТОК",whistleOrder:2}]);
all.sort(function(a,b){var delta=minuteValue(a.minute)-minuteValue(b.minute);if(delta)return delta;var ar=a.kind==="whistle"?(a.whistleOrder===0?-1:1):0,br=b.kind==="whistle"?(b.whistleOrder===0?-1:1):0;return ar-br;});
if(!all.length)return '<div class="timeline-card event-timeline"><p class="empty-state">Подробная хронология пока не заполнена.</p></div>';
return '<div class="timeline-card event-timeline">'+all.map(function(e){
if(e.kind==="whistle")return '<div class="timeline-whistle"><span>'+escapeHtml(e.label)+'</span><time>'+minute(e.minute)+'</time></div>';var t=e.type==="sub"?"sub":e.type,red=t==="red"||t==="second_yellow",cls=red?"red":t==="yellow"?"yellow":t==="sub"?"sub":"goal";
var nm=playerName(e.player),detail="";
if(t==="sub")detail="";
else if(t==="goal"||t==="penalty_goal"||t==="own_goal")detail=(t==="penalty_goal"?"ГОЛ С ПЕНАЛЬТИ":t==="own_goal"?"АВТОГОЛ":"ГОЛ")+(e.score?" · "+e.score:"");
else if(t==="yellow")detail="Жёлтая карточка";
else if(red)detail=t==="second_yellow"?"Вторая жёлтая · удаление":"Красная карточка";
else detail=e.detail||"";
var isGoal=["goal","penalty_goal","own_goal"].indexOf(t)>=0,eventIcon=icon(t),assistLine=(isGoal&&e.assist)?'<small class="event-assist">Ассистент: '+escapeHtml(playerName(e.assist))+'</small>':"",earnedLine=(t==="penalty_goal"&&e.earned_by)?'<small class="event-earned">Заработан: '+escapeHtml(playerName(e.earned_by))+'</small>':"",scoreText=escapeHtml(e.score||""),fullName=escapeHtml(nm),shortName=escapeHtml(playerSurname(e.player));
var goalLine="";
if(t==="penalty_goal")goalLine='<span class="goal-full">ГОЛ С ПЕНАЛЬТИ! '+scoreText+' '+fullName+'!</span><span class="goal-short">ГОЛ! (П) '+scoreText+' '+shortName+'!</span>';
else if(t==="own_goal")goalLine='<span class="goal-full">АВТОГОЛ! '+scoreText+' '+fullName+'!</span><span class="goal-short">АВТОГОЛ! '+scoreText+' '+shortName+'!</span>';
else if(t==="goal")goalLine='<span class="goal-full">ГОЛ! '+scoreText+' '+fullName+'!</span><span class="goal-short">ГОЛ! '+scoreText+' '+shortName+'!</span>';
else if(t==="sub")goalLine='<b class="event-sub-in">Вышел: '+escapeHtml(playerName(e.player))+'</b><small class="event-sub-out">Ушёл: '+escapeHtml(playerName(e.player_out))+'</small>';
else goalLine='<b>'+escapeHtml(nm)+'</b><small>'+escapeHtml(detail)+'</small>';
return '<div class="match-event-row event-'+cls+' event-'+side(m,e.team||"orel")+'"><time class="event-minute">'+minute(e.minute)+'</time><span class="event-symbol '+cls+'">'+eventIcon+'</span><div class="event-copy">'+(isGoal?'<b class="event-goal-title">'+goalLine+'</b>':goalLine)+assistLine+earnedLine+(t==="sub"?'<small class="event-sub-out">Ушёл: '+escapeHtml(playerName(e.player_out))+'</small>':"")+'</div></div>';
}).join("")+'</div>';
}
function positions(m){
var ids=m.lineup||[],f=String(m.formation||"4–4–2").replace(/[^0-9]/g,"").split("").map(Number),rows=[];
if(ids.length!==11)return ids.map(function(id,i){return {id:id,x:(i%4)*24+14,y:88-Math.floor(i/4)*24};});
var idx=1;rows.push([{id:ids[0],x:50,y:88}]);
var groups=f.length?f:[4,4,2];
groups.forEach(function(n,i){
var y=groups.length===1?45:72-i*(54/(groups.length-1)),row=[];
for(var j=0;j<n;j++)row.push({id:ids[idx++],x:(j+1)*100/(n+1),y:y});
rows.push(row);
});
return rows.reduce(function(a,b){return a.concat(b);},[]);
}
function playerBadges(id,m,kind){
var es=(m.events||[]).filter(function(e){return e.player===id;});
if(kind==="actions")return es.filter(function(e){return ["goal","penalty_goal","own_goal"].indexOf(e.type)>=0;}).map(function(e){return icon(e.type);}).join("");
return es.filter(function(e){return ["yellow","red","second_yellow"].indexOf(e.type)>=0;}).map(function(e){
var file=e.type==="yellow"?"yellow-card.svg":(e.type==="second_yellow"||(e.type==="red"&&e.detail==="second_yellow")?"yellow-red-card.svg":"red-card.svg");
return '<img class="event-icon" src="./assets/icons1/'+file+'" alt="" aria-hidden="true">';
}).join("");
}
function shield(p,m,used){
var d=person(p.id),captain=m.captain===p.id||(!m.captain&&p.id==="ushakov"&&(m.lineup||[]).indexOf("ushakov")>=0);
var changed=used?'<img class="event-icon" src="./assets/icons1/substitution-of.svg" alt="" aria-hidden="true">':"";
return '<a class="pitch-player player-shield '+(p.y>82?"keeper ":"")+(captain?"captain":"")+'" href="'+("./player.html?id="+encodeURIComponent(p.id))+'" style="--x:'+p.x+'%;--y:'+p.y+'%"><span class="shield-top"><b>'+escapeHtml(d.first)+'<strong>'+escapeHtml(d.last)+'</strong></b></span><i class="shirt-number">'+escapeHtml(d.num||"")+'</i>'+(captain?'<i class="captain-mark">К</i>':"")+'<img src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/main/assets/images/'+encodeURIComponent(p.id)+'.png" alt="" onerror="this.style.display=\'none\'"><span class="shield-events"><span class="event-actions">'+playerBadges(p.id,m,"actions")+'</span><b class="change-arrow">'+changed+'</b><span class="event-cards">'+playerBadges(p.id,m,"cards")+'</span></span></a>';
}
function benchGroup(id){
var groups={
"Вратари":["averkiev","zemskov","kotov2002"],
"Защитники":["sokol","agakhanov","khmelevskoy","gordienko","tsygankov","kopylov","pyatin"],
"Полузащитники":["ushakov","nabatov","borisov_georgiy","bekoev","kiselev_aleksey","yakushin","bugaenko","dryaev","grezev","polyakov_dmitry"],
"Нападающие":["fateev","arsentjev","oshkin","izotov_pavel"]
};
for(var name in groups)if(groups[name].indexOf(id)>=0)return name;
return "Полузащитники";
}
function lineup(m){
if(!m.lineup||m.lineup.length!==11)return '<div class="tab-heading"><div><span>02 / LINE-UPS</span><h2>Составы</h2></div></div><div class="data-empty"><h3>Стартовый состав пока не оцифрован</h3><p>В историческом архиве сохранён результат матча; карточки игроков появятся после переноса состава из первичного протокола.</p></div>';
var used={};(m.subs||[]).filter(function(s){return s.team!=="opponent";}).forEach(function(s){used[s.player_out]=true;});
var p=positions(m),pitch=p.map(function(x){return shield(x,m,used[x.id]);}).join("");
var ownSubs=(m.subs||[]).filter(function(s){return s.team!=="opponent";}),subs=ownSubs.map(function(s){return s.player_in;});
var unused=(m.bench||[]).filter(function(id){return subs.indexOf(id)<0;});
var benchIds=subs.concat(unused).filter(function(x,i,a){return x&&a.indexOf(x)===i;}),groups={"Вратари":[],"Защитники":[],"Полузащитники":[],"Нападающие":[]};
benchIds.forEach(function(id){groups[benchGroup(id)].push(id);});
var bench=Object.keys(groups).filter(function(g){return groups[g].length;}).map(function(g){
var cards=groups[g].map(function(id){
var d=person(id),usedIn=subs.indexOf(id)>=0,sub=ownSubs.filter(function(s){return s.player_in===id;})[0];
return '<a class="bench-shield player-shield" href="./player.html?id='+encodeURIComponent(id)+'"><span class="shield-top"><b>'+escapeHtml(d.first)+'<strong>'+escapeHtml(d.last)+'</strong></b></span><i class="shirt-number">'+escapeHtml(d.num||"")+'</i><img class="bench-photo" src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/main/assets/images/'+encodeURIComponent(id)+'.png" alt="" onerror="this.style.display=\'none\'"><span class="shield-events"><span class="event-actions">'+playerBadges(id,m,"actions")+'</span><b class="change-arrow">'+(usedIn?'<img class="event-icon" src="./assets/icons1/substitution-on.svg" alt="" aria-hidden="true">':"")+'</b><span class="event-cards">'+playerBadges(id,m,"cards")+'</span></span><small>'+(usedIn&&sub?minute(sub.minute):"ЗАПАСНОЙ")+'</small></a>';
}).join("");
return '<div class="bench-position"><h3>'+g.toUpperCase()+'</h3><div class="bench-card-grid">'+cards+'</div></div>';
}).join("");
return '<div class="tab-heading"><div><span>02 / LINE-UPS</span><h2>Стартовый состав «Орла»</h2></div><div class="lineup-edit-note">РАССТАНОВКА ОНТВФ<br><b>'+escapeHtml(m.formation||"")+'</b></div></div><div class="pitch-shell"><div class="pitch-label"><b>ОРЁЛ</b><span>'+escapeHtml(m.formation||"")+' · СТАРТОВЫЕ 11</span></div><div class="football-pitch"><div class="pitch-centre-line"></div><div class="pitch-centre-circle"></div><div class="pitch-box pitch-box-bottom"></div><div class="pitch-six-yard"></div><div class="pitch-goal pitch-goal-bottom"></div><div class="pitch-penalty-arc"></div>'+pitch+'</div><p class="pitch-footnote">Показан только состав «Орла». Зелёная стрелка отмечает выход на поле, красная — замену; результативные действия и карточки отмечены на карточках игроков.</p></div><div class="bench-panel"><div class="bench-title"><b>ЗАПАСНЫЕ «ОРЛА»</b><span>ПО ДАННЫМ ПРОТОКОЛА</span></div><div class="bench-groups bench-shields">'+(bench||'<p class="empty-state">Сведения о запасных не добавлены.</p>')+'</div><div class="bench-position coach-position"><h3>ГЛАВНЫЙ ТРЕНЕР</h3><div class="bench-card-grid"><a class="bench-shield player-shield coach-shield-card" href="./staff-profile.html?id=petr-nemov"><span class="shield-top"><b>Пётр<strong>Немов</strong></b></span><i class="shirt-number">ГТ</i><span class="coach-photo">ПН</span></a></div></div></div>';
}
function minuteEditor(m){
var hasAdded=(m.events||[]).concat(m.subs||[]).some(function(e){return /^\d+\+/.test(String(e.minute||""));}),defaultFull=m.fulltime_minute||(hasAdded?"90+1":"90");
function options(selected){return '<option value="">— не указан —</option>'+Object.keys(PLAYER).sort(function(a,b){return playerName(a).localeCompare(playerName(b),"ru");}).map(function(id){return '<option value="'+escapeHtml(id)+'"'+(selected===id?' selected':'')+'>'+escapeHtml(playerName(id))+'</option>';}).join("");}
var rows=(m.events||[]).map(function(e,i){var goal=e.type==="goal"&&(e.team||"orel")==="orel",penalty=e.type==="penalty_goal"&&(e.team||"orel")==="orel";return '<div class="minute-edit-event"><label class="minute-edit-row"><span>'+escapeHtml(playerName(e.player))+' · '+escapeHtml(e.type)+'</span><input name="event-'+i+'" value="'+escapeHtml(e.minute)+'" aria-label="Минута события"></label>'+(goal?'<label class="minute-edit-row"><span>Ассистент</span><select name="assist-'+i+'">'+options(e.assist)+'</select></label>':'')+(penalty?'<label class="minute-edit-row"><span>Заработал пенальти</span><select name="earned-'+i+'">'+options(e.earned_by)+'</select></label>':'')+'</div>';}).join("");
var subs=(m.subs||[]).map(function(e,i){return '<label class="minute-edit-row"><span>Замена: '+escapeHtml(playerName(e.player_in))+' / '+escapeHtml(playerName(e.player_out))+'</span><input name="sub-'+i+'" value="'+escapeHtml(e.minute)+'" aria-label="Минута замены"></label>';}).join("");
return '<details class="minute-editor"><summary>Редактировать минуты, свистки, ассисты и заработанные пенальти</summary><p>Здесь отдельно редактируются минуты и свистки, ассистент при обычном голе и игрок, заработавший пенальти. Сохранение действует в этом браузере; чтобы закрепить данные в общем архиве, сообщи мне об изменениях.</p><form id="minute-editor-form"><label class="minute-edit-row"><span>Перерыв</span><input name="halftime" value="'+escapeHtml(m.halftime_minute||"45")+'"></label><label class="minute-edit-row"><span>Финальный свисток</span><input name="fulltime" value="'+escapeHtml(defaultFull)+'"></label>'+rows+subs+'<button type="submit">Сохранить изменения</button></form></details>';
}

function render(m,votes){
var opponent=escapeHtml(m.opponent||"Соперник"),left=m.home?"ОРЁЛ":opponent.toUpperCase(),right=m.home?opponent.toUpperCase():"ОРЁЛ";
var opponentCrest=m.opponent_logo?'<img src="'+escapeHtml(m.opponent_logo)+'" alt="Эмблема соперника">':'<div class="opponent-mark">'+escapeHtml((m.opponent||"?").slice(0,1))+'</div>';
var crestLeft=m.home?'<img src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/redesign/FC_Orel_Logo.svg" alt="Орёл">':opponentCrest;
var crestRight=m.home?opponentCrest:'<img src="https://raw.githubusercontent.com/fco1960/fco1960.github.io/redesign/FC_Orel_Logo.svg" alt="Орёл">';
var scoreText=score(m);
document.title=left+" — "+right+" "+scoreText+" · ОНТВФ";
var source=m.source?'<a class="score-caption score-protocol-link" href="'+escapeHtml(m.source)+'" target="_blank" rel="noopener">'+escapeHtml(m.source_label||"ИСТОЧНИК")+' ↗</a>':"";
var events=goalEvents(m);
var key=keyEvents(m);
var vote=(votes&&votes[m.id])||{},pct=vote.percent!=null?'<strong class="mvp-percent">'+escapeHtml(vote.percent)+'%<small>голосов</small></strong>':"",mvp=m.best_player?'<section class="mvp-card"><div class="mvp-label">ОНТВФ · MVP МАТЧА</div><div class="mvp-content"><div class="mvp-silhouette">'+escapeHtml(person(m.best_player).num||"★")+'</div><div><span>ВЫБОР ПОДПИСЧИКОВ ОНТВФ</span><h3>'+escapeHtml(playerName(m.best_player).toUpperCase())+'</h3><p>Лучший игрок матча по итогам голосования подписчиков.</p>'+pct+(m.best_player_url?'<a class="mvp-source" href="'+escapeHtml(m.best_player_url)+'" target="_blank" rel="noopener">Итоги голосования ↗</a>':"")+'</div></div></section>':"";
var venueInfo='<div class="match-official venue-official"><div class="official-venue"><span class="official-item"><i class="official-icon"><img class="event-icon" src="./assets/icons1/'+(m.stadium&&m.stadium.indexOf("Центральный")>=0?"central-stadium.svg":"stadium.svg")+'" alt="" aria-hidden="true"></i><b>'+escapeHtml(m.stadium||"СТАДИОН НЕ УКАЗАН")+'</b></span><small class="attendance-count">'+(m.attendance===0?"(без зрителей)":m.attendance!=null?"("+Number(m.attendance).toLocaleString("ru-RU")+" зрителей)":"")+'</small></div><div class="official-referee"><span class="official-item"><i class="official-icon"><img class="event-icon" src="./assets/icons1/whistle.svg" alt="" aria-hidden="true"></i>Судья: '+escapeHtml(m.referee||"не указан")+'</span></div></div>';
var html='<section class="match-hero"><div class="wrap match-hero-inner"><div class="match-kicker"><span>ОНТВФ MATCH CENTRE</span><span class="match-status"><i></i> МАТЧ ЗАВЕРШЁН</span></div><div class="match-competition">'+escapeHtml(m.tournament||"Матч")+' <b>·</b> '+escapeHtml(m.stage||"")+'</div><div class="scoreboard"><div class="score-team home-team">'+crestLeft+'<h1>'+left+'</h1>'+(m.home?"":'<span>'+escapeHtml(m.opponent_city||"")+'</span>')+'</div><div class="score-core"><div class="score-numbers"><strong>'+(m.home?m.gf:m.ga)+'</strong><em>:</em><strong>'+(m.home?m.ga:m.gf)+'</strong></div><div class="score-date">'+fmtDate(m.date)+'</div>'+source+'</div><div class="score-team away-team">'+crestRight+'<h2>'+right+'</h2>'+(m.home?'<span>'+escapeHtml(m.opponent_city||"")+'</span>':"")+'</div></div></div></section><section class="wrap match-content match-centre"><div class="match-sticky" id="match-sticky"><div class="compact-score"><span>'+left+'</span><strong>'+scoreText+'</strong><span>'+right+'</span><small>МАТЧ ЗАВЕРШЁН · '+fmtDate(m.date)+'</small></div><div class="match-tabs" role="tablist"><button class="match-tab is-active" data-tab="live" aria-selected="true">ГЛАВНАЯ</button><button class="match-tab" data-tab="lineups" aria-selected="false">СОСТАВЫ</button><button class="match-tab" data-tab="stats" aria-selected="false">СТАТИСТИКА</button></div></div><section class="match-tab-panel is-active" id="tab-live">'+key+venueInfo+mvp+'<div class="tab-heading"><div><span>01 / MATCH TIMELINE</span><h2>Хронология</h2></div></div>'+timeline(m)+minuteEditor(m)+'</section><section class="match-tab-panel" id="tab-lineups" hidden>'+lineup(m)+'</section><section class="match-tab-panel" id="tab-stats" hidden><div class="tab-heading"><div><span>03 / MATCH DATA</span><h2>Статистика матча</h2></div></div><div class="data-empty"><div class="data-empty-mark">STATS</div><h3>Подробная статистика не добавлена</h3><p>Здесь будут показатели ФНЛ × RuStat, если они доступны для этой встречи.</p><span>ИСТОЧНИК ДАННЫХ: ФНЛ × RuStat</span></div></section><a class="back-matches" href="./matches.html">← ВЕРНУТЬСЯ КО ВСЕМ МАТЧАМ</a></section>';
document.getElementById("match-app").innerHTML=html;
var timeForm=document.getElementById("minute-editor-form");if(timeForm)timeForm.addEventListener("submit",function(ev){ev.preventDefault();var fd=new FormData(timeForm);m.halftime_minute=String(fd.get("halftime")||"45").trim();m.fulltime_minute=String(fd.get("fulltime")||"90").trim();(m.events||[]).forEach(function(e,i){var v=String(fd.get("event-"+i)||"").trim();if(v)e.minute=v;var assist=String(fd.get("assist-"+i)||"").trim(),earned=String(fd.get("earned-"+i)||"").trim();if(assist)e.assist=assist;else delete e.assist;if(earned)e.earned_by=earned;else delete e.earned_by;});(m.subs||[]).forEach(function(e,i){var v=String(fd.get("sub-"+i)||"").trim();if(v)e.minute=v;});try{localStorage.setItem("ontvf-match-times-"+m.id,JSON.stringify({halftime:m.halftime_minute,fulltime:m.fulltime_minute,events:(m.events||[]).map(e=>e.minute),assists:(m.events||[]).map(e=>e.assist||""),earned:(m.events||[]).map(e=>e.earned_by||""),subs:(m.subs||[]).map(e=>e.minute)}));}catch(err){}render(m,votes);});var tabs=[].slice.call(document.querySelectorAll(".match-tab")),panels=[].slice.call(document.querySelectorAll(".match-tab-panel"));
tabs.forEach(function(b){b.addEventListener("click",function(){var k=b.dataset.tab;tabs.forEach(function(t){var on=t===b;t.classList.toggle("is-active",on);t.setAttribute("aria-selected",on?"true":"false");});panels.forEach(function(p){var on=p.id==="tab-"+k;p.hidden=!on;p.classList.toggle("is-active",on);});});});
var hero=document.querySelector(".match-hero"),sticky=document.querySelector(".match-sticky");if(hero&&sticky&&"IntersectionObserver"in window)new IntersectionObserver(function(es){sticky.classList.toggle("is-compact",!es[0].isIntersecting);},{threshold:0}).observe(hero);
}
var id=new URLSearchParams(location.search).get("id");
Promise.all([fetch("./data/matches.json").then(function(r){return r.json();}),fetch("./data/editorial/match-votes.json").then(function(r){return r.ok?r.json():{};}).catch(function(){return {};})]).then(function(data){var m=data[0].find(function(x){return x.id===id;});if(!m){document.getElementById("match-app").innerHTML='<div class="wrap"><h1>Матч не найден</h1><a href="./matches.html">К архиву матчей</a></div>';return;}try{var saved=JSON.parse(localStorage.getItem("ontvf-match-times-"+m.id)||"null");if(saved){if(saved.halftime)m.halftime_minute=saved.halftime;if(saved.fulltime)m.fulltime_minute=saved.fulltime;(m.events||[]).forEach(function(e,i){if(saved.events&&saved.events[i])e.minute=saved.events[i];if(saved.assists&&i<saved.assists.length){if(saved.assists[i])e.assist=saved.assists[i];else delete e.assist;}if(saved.earned&&i<saved.earned.length){if(saved.earned[i])e.earned_by=saved.earned[i];else delete e.earned_by;}});(m.subs||[]).forEach(function(e,i){if(saved.subs&&saved.subs[i])e.minute=saved.subs[i];});}}catch(err){}render(m,data[1]);}).catch(function(){document.getElementById("match-app").innerHTML='<div class="wrap"><h1>Не удалось загрузить протокол</h1><a href="./matches.html">К архиву матчей</a></div>';});
})();