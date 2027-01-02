(function(){
"use strict";
var ROOT="./",PLAYER={
averkiev:["Вадим","Аверкиев",57],kotov2002:["Никита","Котов",33],zemskov:["Павел","Земсков",75],
agakhanov:["Арсен","Агаханов",70],sokol:["Данила","Сокол",97],khmelevskoy:["Сергей","Хмелевской",2],
polyakov_dmitry:["Дмитрий","Поляков",0],pyatin:["Степан","Пятин",45],kopylov:["Дмитрий","Копылов",55],
grezev:["Кирилл","Грезев",77],gordienko:["Вячеслав","Гордиенко",14],ushakov:["Евгений","Ушаков",5],
nabatov:["Эмрах","Набатов",10],kiselev_aleksey:["Алексей","Киселёв",99],tsygankov:["Матвей","Цыганков",24],
merkulov:["Дмитрий","Меркулов",8],leonov:["Архип","Леонов",88],yakushin:["Андрей","Якушин",3],
bekoev:["Давид","Бекоев",66],oshkin:["Артём","Ошкин",9],fateev:["Максим","Фатеев",17],
bugaenko:["Игорь","Бугаенко",31],arsentjev:["Даниил","Арсентьев",7],dryaev:["Арсен","Дряев",61],
borisov_georgiy:["Георгий","Борисов",19],mazurov:["Илья","Мазуров",0],chernomyrdin:["Михаил","Черномырдин",0],
frolov:["Максим","Фролов",0],tokarev:["Артём","Токарев",0],kurnev:["Алексей","Курзенев",0],
abdullaev:["Анар","Абдуллаев",0],sakadeev:["Владислав","Сакадеев",0],klimov:["Никита","Климов",0],
drozdov:["Никита","Дроздов",0],shikhbabaev:["Муслим","Шихбабаев",0],vedeneev:["Максим","Веденеев",0],
sazonov:["Иван","Сазонов",0],pakhomov:["Дмитрий","Пахомов",0],izotov_pavel:["Павел","Изотов",58],kortkih:["Илья","Коротких",0],
podzolkov:["Захар","Подзолков",0],potapov:["Савва","Потапов",0],skvortsov:["Алексей","Скворцов",0],
chernyakov:["Даниил","Черняков",0],ivashov:["Матвей","Ивашов",0],grigoriev:["Даниил","Григорьев",0],gorbenko:["Сергей","Горбенко",0],kononenko:["Никита","Кононенко",0],luksha_artem_archive:["Артем","Лукша",20],klimov_timofey_archive:["Тимофей","Климов",85],luzin_sergey_archive:["Сергей","Лузин",6],cherepanov_semen_archive:["Семён","Черепанов",69],stavtsev_ivan_archive:["Иван","Ставцев",22],peterson_sergey_archive:["Сергей","Петерсон",28],tarasov_maksim_archive:["Максим","Тарасов",7],gogrichiani_gocha_archive:["Гоча","Гогричиани",9],kuzmin_danil_archive:["Данил","Кузьмин",99],maltsev_lev_archive:["Лев","Мальцев",18],bobryshov_ilya_archive:["Илья","Бобрышов",5],merzalcov_evgeny_archive:["Евгений","Мерцалов",4],korolev_nikita_archive:["Никита","Королёв",27],krasov_nikita_archive:["Никита","Красов",13],shcherbakov_ivan_archive:["Иван","Щербаков",77],simakov_evgeny_archive:["Евгений","Симаков",26]
};
var PLAYER_PROFILE_BY_ID={},PLAYER_ID_BY_NAME={};
function playerKey(value){return String(value||"").trim().toLocaleLowerCase("ru-RU").replace(/ё/g,"е").replace(/_/g," ").replace(/\s+/g," ");}
function canonicalPlayerId(id){
 if(PLAYER[id])return id;
 var key=playerKey(id);
 if(Object.prototype.hasOwnProperty.call(PLAYER_ID_BY_NAME,key)&&PLAYER_ID_BY_NAME[key])return PLAYER_ID_BY_NAME[key];
 for(var pid in PLAYER){var p=PLAYER[pid],full=playerKey((p[0]+" "+p[1]).trim());if(full===key)return pid;}
 return id;
}
function person(id){
 var p=PLAYER[id];if(p)return {first:p[0],last:p[1],num:p[2]};
 var profile=PLAYER_PROFILE_BY_ID[canonicalPlayerId(id)];
 if(profile)return {first:profile.first_name||"",last:profile.last_name||"",num:profile.number||""};
 var raw=String(id||"").trim().replace(/_/g," ").split(/\s+/);
 if(raw.length===2)return {first:raw[0],last:raw[1],num:""};
 if(raw.length>=3)return {first:raw[1],last:raw[0],num:""};
 return {first:"",last:raw[0]||"",num:""};
}
function playerName(id){var p=person(id);if(p.first||PLAYER[id])return (p.first+" "+p.last).trim()||"Игрок";var raw=String(id||"").trim().split(/\s+/);if(raw.length===2)return raw[0]+" "+raw[1];if(raw.length>=3)return raw[1]+" "+raw[0];return raw[0]||"Игрок";}
function playerSurname(id){var p=PLAYER[id];if(p)return p[1];var raw=String(id||"").trim().split(/\s+/);return (raw.length===2?raw[1]:raw[0])||"Игрок";}
function fmtDate(d){if(!d)return "";var p=d.split("-");return p[2]+"."+p[1]+"."+p[0];}
function weekdayRu(d){if(!d)return "";var days=["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];return days[new Date(String(d)+"T12:00:00").getDay()];}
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
(m.opponent_subs||[]).forEach(function(s){eventRows.push({kind:"sub",type:"sub",minute:s.minute,player:s.player_in,player_out:s.player_out,team:"opponent"});});
var maxEventMinute=eventRows.reduce(function(max,e){return Math.max(max,minuteValue(e.minute));},9000);
var halfMinute=m.halftime_minute||"45",fullMinute=m.fulltime_minute||(maxEventMinute>9000?String(Math.floor(maxEventMinute/100))+"+"+(maxEventMinute%100):"90");
var all=[{kind:"whistle",minute:"1",label:"СТАРТОВЫЙ СВИСТОК",whistleOrder:0},{kind:"whistle",minute:halfMinute,label:"ПЕРЕРЫВ",whistleOrder:1}].concat(eventRows,[{kind:"whistle",minute:fullMinute,label:"ФИНАЛЬНЫЙ СВИСТОК",whistleOrder:2}]);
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
return '<div class="match-event-row event-'+cls+' event-'+side(m,e.team||"orel")+'"><time class="event-minute">'+minute(e.minute)+'</time><span class="event-symbol '+cls+'">'+eventIcon+'</span><div class="event-copy">'+(isGoal?'<b class="event-goal-title">'+goalLine+'</b>':goalLine)+assistLine+earnedLine+'</div></div>';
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
return '<a class="pitch-player squad-card-v2 '+(p.y>82?"keeper ":"")+(captain?"captain ":"")+(used?"substituted":"")+'" href="'+("./player.html?id="+encodeURIComponent(canonicalPlayerId(p.id)))+'" style="--x:'+p.x+'%;--y:'+p.y+'%"><span class="shield-top"><b>'+escapeHtml(d.first)+'<strong>'+escapeHtml(d.last)+'</strong></b></span><i class="shirt-number">'+escapeHtml(d.num||"")+'</i>'+(captain?'<i class="captain-mark">К</i>':"")+'<img src="./assets/images/'+encodeURIComponent(p.id)+'.png" alt="" onerror="this.style.display=\'none\'"><span class="shield-events"><span class="event-actions">'+playerBadges(p.id,m,"actions")+'</span><b class="change-arrow">'+changed+'</b><span class="event-cards">'+playerBadges(p.id,m,"cards")+'</span></span></a>';
}
function benchGroup(id){
var groups={
"Вратари":["averkiev","zemskov","kotov2002"],
"Защитники":["sokol","agakhanov","khmelevskoy","gordienko","tsygankov","kopylov","pyatin"],
"Полузащитники":["ushakov","nabatov","borisov_georgiy","bekoev","kiselev_aleksey","yakushin","bugaenko","dryaev","grezev","polyakov_dmitry"],
"Нападающие":["fateev","arsentjev","oshkin","izotov_pavel"]
};
for(var name in groups)if(groups[name].indexOf(id)>=0)return name;
var profile=PLAYER_PROFILE_BY_ID[canonicalPlayerId(id)],position=profile&&profile.position;
if(position==="Вратарь")return "Вратари";
if(position==="Защитник"||position==="Центральный защитник"||position==="Левый защитник"||position==="Правый защитник")return "Защитники";
if(position==="Полузащитник"||position==="Центральный полузащитник"||position==="Атакующий полузащитник")return "Полузащитники";
if(position==="Нападающий"||position==="Центральный нападающий")return "Нападающие";
return "Игроки";
}
function coachCard(m){
var clubName=String(m.club_head_coach||m.coach||"").trim();
var name=String(m.match_coach||m.protocol_coach||clubName).trim();
if(!name&&!clubName)return "";
var normalized=name.toLocaleLowerCase("ru-RU").replace(/ё/g,"е");
var profile=/поляков/.test(normalized)?"evgeny-polyakov":/немов/.test(normalized)?"petr-nemov":"";
var parts=name.split(/\s+/),first=parts.shift()||"",last=parts.join(" ");
var initials=(first.charAt(0)+last.charAt(0)).toUpperCase();
var protocolDiffers=clubName&&clubName.toLocaleLowerCase("ru-RU").replace(/ё/g,"е")!==normalized;
var content='<span class="shield-top"><b>'+escapeHtml(first)+'<strong>'+escapeHtml(last)+'</strong></b></span><i class="shirt-number">ГТ</i><span class="coach-photo">'+escapeHtml(initials)+'</span>';
var card=profile?'<a class="coach-card-v2 squad-card-v2" href="./staff-profile.html?id='+profile+'">'+content+'</a>':'<div class="bench-shield player-shield coach-shield-card">'+content+'</div>';
var clubProfile=/поляков/.test(clubName.toLocaleLowerCase("ru-RU").replace(/ё/g,"е"))?"evgeny-polyakov":/немов/.test(clubName.toLocaleLowerCase("ru-RU").replace(/ё/g,"е"))?"petr-nemov":"";
var clubLabel=protocolDiffers?'<p class="coach-role-note">Главный тренер клуба: '+(clubProfile?'<a href="./staff-profile.html?id='+clubProfile+'">'+escapeHtml(clubName)+'</a>':escapeHtml(clubName))+'</p>':"";
var explanation=protocolDiffers&&m.coach_role_note?'<p class="coach-role-note">'+escapeHtml(m.coach_role_note)+'</p>':"";
var protocolNote=m.protocol_coach&&m.protocol_coach.toLocaleLowerCase("ru-RU").replace(/ё/g,"е")!==normalized?'<p class="coach-role-note">В протоколе указан: '+escapeHtml(m.protocol_coach)+'</p>':"";
return '<div class="bench-position coach-position"><h3>'+(m.protocol_coach?"ТРЕНЕР В ПРОТОКОЛЕ":"ГЛАВНЫЙ ТРЕНЕР")+'</h3><div class="bench-card-grid">'+card+'</div>'+clubLabel+protocolNote+explanation+'</div>';
}
function opponentSquad(m){
var xi=m.opponent_lineup||[],bench=m.opponent_bench||[];
if(!xi.length&&!bench.length)return "";
function list(items){return "<ol>"+items.map(function(id){return "<li>"+escapeHtml(playerName(id))+"</li>";}).join("")+"</ol>";}
return '<div class="bench-panel opponent-squad-panel"><div class="bench-title"><b>СОСТАВ СОПЕРНИКА</b><span>ПО ДАННЫМ ОФИЦИАЛЬНОГО ПРОТОКОЛА</span></div><div class="opponent-rosters"><section><h3>СТАРТОВЫЙ СОСТАВ</h3>'+list(xi)+'</section><section><h3>ЗАПАСНЫЕ</h3>'+list(bench)+'</section></div></div>';
}
function lineup(m){
if(!m.lineup||m.lineup.length!==11){var official=m.protocol_completeness==="official_full_protocol_linked"&&m.source;return '<div class="tab-heading"><div><span>02 / СОСТАВЫ</span><h2>Составы</h2></div></div><div class="data-empty"><h3>'+(official?"Полный протокол доступен на сайте РФС":"Стартовый состав пока не оцифрован")+'</h3><p>'+(official?"Составы, запасные и события опубликованы в официальном протоколе. Их локальная транскрипция в архив пока не выполнена.":"В историческом архиве сохранён результат матча; карточки игроков появятся после переноса состава из первичного протокола.")+'</p>'+(official?'<a class="text-link" href="'+escapeHtml(m.source)+'" target="_blank" rel="noopener">Открыть официальный протокол РФС ↗</a>':"")+'</div>';}
var used={};(m.subs||[]).filter(function(s){return s.team!=="opponent";}).forEach(function(s){used[s.player_out]=true;});
var p=positions(m),pitch=p.map(function(x){return shield(x,m,used[x.id]);}).join("");
var ownSubs=(m.subs||[]).filter(function(s){return s.team!=="opponent";}),subs=ownSubs.map(function(s){return s.player_in;});
var unused=(m.bench||[]).filter(function(id){return subs.indexOf(id)<0;});
var benchIds=subs.concat(unused).filter(function(x,i,a){return x&&a.indexOf(x)===i;}),groups={"Вратари":[],"Защитники":[],"Полузащитники":[],"Нападающие":[],"Игроки":[]};
benchIds.forEach(function(id){groups[benchGroup(id)].push(id);});
var bench=Object.keys(groups).filter(function(g){return groups[g].length;}).map(function(g){
var cards=groups[g].map(function(id){
var d=person(id),usedIn=subs.indexOf(id)>=0,sub=ownSubs.filter(function(s){return s.player_in===id;})[0];
return '<a class="bench-card squad-card-v2" href="./player.html?id='+encodeURIComponent(canonicalPlayerId(id))+'"><span class="shield-top"><b>'+escapeHtml(d.first)+'<strong>'+escapeHtml(d.last)+'</strong></b></span><i class="shirt-number">'+escapeHtml(d.num||"")+'</i><img class="bench-photo" src="./assets/images/'+encodeURIComponent(id)+'.png" alt="" onerror="this.style.display=\'none\'"><span class="shield-events"><span class="event-actions">'+playerBadges(id,m,"actions")+'</span><b class="change-arrow">'+(usedIn?'<img class="event-icon" src="./assets/icons1/substitution-on.svg" alt="" aria-hidden="true">':"")+'</b><span class="event-cards">'+playerBadges(id,m,"cards")+'</span></span><small>'+(usedIn&&sub?minute(sub.minute):"ЗАПАСНОЙ")+'</small></a>';
}).join("");
return '<div class="bench-position"><h3>'+g.toUpperCase()+'</h3><div class="bench-card-grid">'+cards+'</div></div>';
}).join("");
return '<div class="tab-heading"><div><span>02 / СОСТАВЫ</span><h2>Стартовый состав «Орла»</h2></div><div class="lineup-edit-note">РАССТАНОВКА ОНТВФ<br><b>'+escapeHtml(m.formation||"")+'</b></div></div><div class="pitch-shell"><div class="pitch-label"><b>ОРЁЛ</b><span>'+escapeHtml(m.formation||"")+' · СТАРТОВЫЕ 11</span></div><div class="football-pitch"><div class="pitch-centre-line"></div><div class="pitch-centre-circle"></div><div class="pitch-box pitch-box-bottom"></div><div class="pitch-six-yard"></div><div class="pitch-goal pitch-goal-bottom"></div><div class="pitch-penalty-arc"></div>'+pitch+'</div><p class="pitch-footnote">Показан только состав «Орла». Зелёная стрелка отмечает выход на поле, красная — замену; результативные действия и карточки отмечены на карточках игроков.</p></div><div class="bench-panel"><div class="bench-title"><b>ЗАПАСНЫЕ «ОРЛА»</b><span>ПО ДАННЫМ ПРОТОКОЛА</span></div><div class="bench-groups bench-shields">'+(bench||'<p class="empty-state">Сведения о запасных не добавлены.</p>')+'</div>'+coachCard(m)+'</div>'+opponentSquad(m);
}

function historicalHomeLogo(m){if(m.home_logo)return m.home_logo;var d=String(m.date||"");if(d>="1960-01-01"&&d<="1962-12-31")return "./assets/logos/orel/orel-1960.png";if(d>="1963-01-01"&&d<="1972-12-31")return "./assets/logos/orel/orel-1963.png";if(d>="1973-01-01"&&d<="1975-06-23")return "./assets/logos/orel/orel-1972.png";if(d>="1975-06-24"&&d<="1992-12-31")return "./assets/logos/orel/orel-1963.png";return "";}
function disciplinaryNote(m){
var d=m.disciplinary_case;if(!d)return "";
var regs=(d.regulations||[]).map(function(x){return '<li><a href="'+escapeHtml(x.url)+'" target="_blank" rel="noopener">'+escapeHtml(x.label)+' ↗</a><p>'+escapeHtml(x.detail)+'</p></li>';}).join("");
var evidence=(d.evidence||[]).map(function(x){return '<li><a href="'+escapeHtml(x.url)+'" target="_blank" rel="noopener">'+escapeHtml(x.label)+' ↗</a></li>';}).join("");
return '<span class="profile-mf disciplinary-marker" tabindex="0" aria-label="Дисциплинарная правовая справка">ДИСКВ.<span class="profile-mark-tip disciplinary-tip"><b>'+escapeHtml(d.title)+'</b><p>'+escapeHtml(d.summary)+'</p><b>Положения регламентов</b><ol>'+regs+'</ol><b>Материалы по матчу</b><ul>'+evidence+'</ul><p class="disciplinary-caveat">'+escapeHtml(d.caveat)+'</p></span></span>';
}

function render(m,votes){
var opponent=escapeHtml(m.opponent||"Соперник"),homeName=m.home_team||"Орёл",homeLabel=escapeHtml(homeName).toUpperCase(),left=m.home?homeLabel:opponent.toUpperCase(),right=m.home?opponent.toUpperCase():homeLabel;
var opponentLogo=(/^Родина(?:$|[-\s])/i.test(String(m.opponent||""))&&String(m.date||"")<"2026-06-01")?"./assets/logos/opponents/rodina-2015.png":(m.opponent_logo||"");var opponentCrest=opponentLogo?'<img class="opponent-crest" src="'+escapeHtml(opponentLogo)+'" alt="Эмблема соперника">':'<div class="opponent-mark">'+escapeHtml((m.opponent||"?").slice(0,1))+'</div>';
var historicalLogo=historicalHomeLogo(m);var homeCrest=historicalLogo?'<img class="home-crest" src="'+escapeHtml(historicalLogo)+'" alt="Эмблема '+escapeHtml(homeName)+'">':(homeName==="Орёл"?'<img class="home-crest" src="./assets/icons1/fc-orel-logo.svg" alt="Орёл">':'<div class="opponent-mark historical-home-mark">'+escapeHtml(homeName.slice(0,1))+'</div>');
var crestLeft=m.home?homeCrest:opponentCrest;
var crestRight=m.home?opponentCrest:homeCrest;
var scoreText=score(m);
document.title=left+" — "+right+" "+scoreText+" · ОНТВФ";
var resourceLinks=[];var officialProtocol=m.protocol_url||(((m.source_name==="СФФ «Центр»"||m.source_name==="РФС")&&String(m.source||"").indexOf("/tournaments/games/")!==-1)?m.source:null);var primaryLink=officialProtocol||m.source;if(primaryLink)resourceLinks.push('<a class="score-caption score-protocol-link" href="'+escapeHtml(primaryLink)+'" target="_blank" rel="noopener">'+escapeHtml(officialProtocol?(m.source_label||"ПРОТОКОЛ"):(m.source_label||"ИСТОЧНИК"))+' ↗</a>');if(!officialProtocol&&!m.protocol_url&&!(m.source_name==="СФФ «Центр»"||m.source_name==="РФС")){(m.reports||[]).slice(0,1).forEach(function(r){if(r&&r.url)resourceLinks.push('<a class="score-caption score-review-link" href="'+escapeHtml(r.url)+'" target="_blank" rel="noopener">'+escapeHtml(r.label||(r.type==="video"?"ВИДЕООБЗОР":"ОБЗОР"))+' ↗</a>');});}var source=resourceLinks.length?'<div class="match-resources">'+resourceLinks.join("")+'</div>':"";
var events=goalEvents(m);
var key=keyEvents(m);
var vote=(votes&&votes[m.id])||{},pct=vote.percent!=null?'<strong class="mvp-percent">'+escapeHtml(vote.percent)+'%<small>голосов</small></strong>':"",mvp=m.best_player?'<section class="mvp-card"><div class="mvp-label">ОНТВФ · MVP МАТЧА</div><div class="mvp-content"><div class="mvp-silhouette">'+escapeHtml(person(m.best_player).num||"★")+'</div><div><span>ВЫБОР ПОДПИСЧИКОВ ОНТВФ</span><h3>'+escapeHtml(playerName(m.best_player).toUpperCase())+'</h3><p>Лучший игрок матча по итогам голосования подписчиков.</p>'+pct+(m.best_player_url?'<a class="mvp-source" href="'+escapeHtml(m.best_player_url)+'" target="_blank" rel="noopener">Итоги голосования ↗</a>':"")+'</div></div></section>':"";
var venueStatus=m.venue_type==="neutral"?'<small class="venue-status">НЕЙТРАЛЬНОЕ ПОЛЕ</small>':(m.nominal_home_team?'<small class="venue-status">НОМИНАЛЬНЫЙ ХОЗЯИН: '+escapeHtml(m.nominal_home_team)+' · ФАКТИЧЕСКАЯ ПЛОЩАДКА: ОРЁЛ</small>':(m.venue_type==="home"?'<small class="venue-status">ДОМАШНЕЕ ПОЛЕ «ОРЛА»</small>':""));
var venueInfo='<div class="match-official venue-official"><div class="official-venue"><span class="official-item"><i class="official-icon"><img class="event-icon" src="'+(/(?:центральн|ленин)/i.test(String(m.stadium||"").toLocaleLowerCase("ru-RU").replace(/ё/g,"е"))?"./assets/icons1/central-stadium.png":(m.stadium_icon?(String(m.stadium_icon).startsWith("./")?m.stadium_icon:"./assets/icons1/"+m.stadium_icon):"./assets/icons1/stadium.svg"))+'" alt="" aria-hidden="true"></i><b>'+escapeHtml(m.stadium||"СТАДИОН НЕ УКАЗАН")+'</b></span><small class="attendance-count">'+(m.attendance_label?"("+escapeHtml(m.attendance_label)+" зрителей)":m.attendance===0?"(без зрителей)":m.attendance!=null?"("+Number(m.attendance).toLocaleString("ru-RU")+" зрителей)":"")+'</small>'+venueStatus+'</div><div class="official-referee"><span class="official-item"><i class="official-icon"><img class="event-icon" src="./assets/icons1/whistle.svg" alt="" aria-hidden="true"></i>Судья: '+escapeHtml(m.referee||"не указан")+'</span></div></div>';
var html='<section class="match-hero"><div class="wrap match-hero-inner"><div class="match-kicker"><span>МАТЧЕВЫЙ ЦЕНТР ОНТВФ</span><span class="match-status"><i></i> МАТЧ ЗАВЕРШЁН</span></div><div class="match-competition">'+escapeHtml(m.tournament||"Матч")+' <b>·</b> '+escapeHtml(m.stage||"")+'</div><div class="scoreboard"><div class="score-team home-team">'+crestLeft+'<h1>'+left+'</h1>'+(m.home?"":'<span>'+escapeHtml(m.opponent_city||"")+'</span>')+'</div><div class="score-core"><div class="score-numbers"><strong>'+(m.home?m.gf:m.ga)+'</strong><em>:</em><strong>'+(m.home?m.ga:m.gf)+'</strong></div><div class="score-date">'+fmtDate(m.date)+'</div><div class="score-date-extra">'+weekdayRu(m.date)+(m.kickoff_time?' · '+escapeHtml(m.kickoff_time):'')+'</div>'+source+'</div><div class="score-team away-team">'+crestRight+'<h2>'+right+'</h2>'+(m.home?'<span>'+escapeHtml(m.opponent_city||"")+'</span>':"")+'</div></div></div></section><section class="wrap match-content match-centre"><div class="match-sticky" id="match-sticky"><div class="compact-score"><span>'+left+'</span><strong>'+scoreText+'</strong><span>'+right+'</span><small>МАТЧ ЗАВЕРШЁН · '+fmtDate(m.date)+'</small></div><div class="match-tabs" role="tablist"><button class="match-tab is-active" data-tab="live" aria-selected="true">ГЛАВНАЯ</button><button class="match-tab" data-tab="lineups" aria-selected="false">СОСТАВЫ</button><button class="match-tab" data-tab="stats" aria-selected="false">СТАТИСТИКА</button></div></div><section class="match-tab-panel is-active" id="tab-live">'+key+disciplinaryNote(m)+venueInfo+mvp+'<div class="tab-heading"><div><span>01 / ХРОНОЛОГИЯ</span><h2>Хронология</h2></div></div>'+timeline(m)+'</section><section class="match-tab-panel" id="tab-lineups" hidden>'+lineup(m)+'</section><section class="match-tab-panel" id="tab-stats" hidden><div class="tab-heading"><div><span>03 / ДАННЫЕ МАТЧА</span><h2>Статистика матча</h2></div></div><div class="data-empty"><h3>Подробная статистика не добавлена</h3><p>Здесь будут показатели ФНЛ × RuStat, если они доступны для этой встречи.</p><span>ИСТОЧНИК ДАННЫХ: ФНЛ × RuStat</span></div></section><a class="back-matches" href="./matches.html">← ВЕРНУТЬСЯ КО ВСЕМ МАТЧАМ</a></section>';
document.getElementById("match-app").innerHTML=html;
var tabs=[].slice.call(document.querySelectorAll(".match-tab")),panels=[].slice.call(document.querySelectorAll(".match-tab-panel"));
tabs.forEach(function(b){b.addEventListener("click",function(){var k=b.dataset.tab;tabs.forEach(function(t){var on=t===b;t.classList.toggle("is-active",on);t.setAttribute("aria-selected",on?"true":"false");});panels.forEach(function(p){var on=p.id==="tab-"+k;p.hidden=!on;p.classList.toggle("is-active",on);});});});
var hero=document.querySelector(".match-hero"),sticky=document.querySelector(".match-sticky");if(hero&&sticky&&"IntersectionObserver"in window)new IntersectionObserver(function(es){sticky.classList.toggle("is-compact",!es[0].isIntersecting);},{threshold:0}).observe(hero);
}
var id=new URLSearchParams(location.search).get("id");
Promise.all([
 fetch("./data/matches.json?v=20270102main10").then(function(r){return r.json();}),
 fetch("./data/editorial/match-votes.json").then(function(r){return r.ok?r.json():{};}).catch(function(){return {};}),
 fetch("./data/players.json?v=20270102main3").then(function(r){return r.json();})
]).then(function(data){
 (data[2]||[]).forEach(function(p){
  PLAYER_PROFILE_BY_ID[p.id]=p;
  var aliases=[p.name,(p.first_name||"")+" "+(p.last_name||"")].concat(p.aliases||[]);
  aliases.forEach(function(alias){
   var key=playerKey(alias);if(!key)return;
   if(!Object.prototype.hasOwnProperty.call(PLAYER_ID_BY_NAME,key))PLAYER_ID_BY_NAME[key]=p.id;
   else if(PLAYER_ID_BY_NAME[key]!==p.id)PLAYER_ID_BY_NAME[key]=null;
  });
 });
 var m=data[0].find(function(x){return x.id===id;});
 if(!m){document.getElementById("match-app").innerHTML='<div class="wrap"><h1>Матч не найден</h1><a href="./matches.html">К архиву матчей</a></div>';return;}
 render(m,data[1]);
}).catch(function(){document.getElementById("match-app").innerHTML='<div class="wrap"><h1>Не удалось загрузить протокол</h1><a href="./matches.html">К архиву матчей</a></div>';});
})();