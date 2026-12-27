(function(){
"use strict";
const id=new URLSearchParams(location.search).get("id");
const root=document.getElementById("staff-profile");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=s=>s?new Date(s+"T00:00:00").toLocaleDateString("ru-RU"):"Не указана";
const age=s=>{if(!s)return "";const b=new Date(s+"T00:00:00"),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;const d=a%10,m=a%100;return a+" "+(m>=11&&m<=14?"лет":d===1?"год":d>=2&&d<=4?"года":"лет");};
const pct=(n,d)=>d?Math.round(n/d*100)+"%":"—";
const plural=n=>n%10===1&&n%100!==11?"матч":n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?"матча":"матчей";
const coachKey=s=>String(s||"").toLocaleLowerCase("ru-RU").replace(/ё/g,"е").replace(/[^а-яa-z]/g,"");
const tile=(n,label,sub)=>'<div class="profile-stat-tile"><b>'+n+'</b><span>'+label+'</span>'+(sub?'<small>'+sub+'</small>':"")+'</div>';
function renderCoachStats(p,games){
const years=Array.from(new Set(games.filter(m=>coachKey(m.coach)===coachKey(p.name)||coachKey(m.coach)===coachKey(p.first_name+" "+p.last_name)).map(m=>String(m.date||"").slice(0,4)).filter(Boolean))).sort();
const section=document.createElement("section");section.className="profile-section coach-stat-section";
section.innerHTML='<div class="section-head"><div><small>HEAD COACH RECORD</small><h2>Статистика в «Орле»</h2></div></div><div class="coach-stat-filters" style="display:flex;gap:12px;flex-wrap:wrap;margin:0 0 18px"><label>Период<br><select id="coach-period" style="min-width:150px;padding:10px;border:1px solid #b9c9be;border-radius:8px"><option value="all">Вся работа</option>'+years.map(y=>'<option value="'+y+'">'+y+' год</option>').join("")+'</select></label><label>Соревнования<br><select id="coach-competition" style="min-width:180px;padding:10px;border:1px solid #b9c9be;border-radius:8px"><option value="all">Все соревнования</option><option value="championship">Чемпионат</option><option value="cup">Кубки</option><option value="amateur">Любительские турниры</option></select></label></div><div class="profile-stat-grid" id="coach-stat-grid"></div><div class="profile-mini-stats" id="coach-stat-extra"></div><p class="profile-footnote">Расчёт только по матчам архива, в которых в протоколе указан этот главный тренер. Проценты: доля побед и доля набранных очков от максимально возможных.</p>';
root.appendChild(section);
const period=section.querySelector("#coach-period"),competition=section.querySelector("#coach-competition");
function update(){
const rows=games.filter(m=>{
if(coachKey(m.coach)!==coachKey(p.first_name+" "+p.last_name)&&coachKey(m.coach)!==coachKey(p.name))return false;
if(period.value!=="all"&&String(m.date||"").slice(0,4)!==period.value)return false;
if(competition.value==="championship"&&(m.competition_type||"championship")==="cup")return false;
if(competition.value==="cup"&&(m.competition_type||"championship")!=="cup")return false;
if(competition.value==="amateur"&&m.level!=="amateur")return false;
return m.status==="played";
});
let w=0,d=0,l=0,gf=0,ga=0,cs=0,points=0;
rows.forEach(m=>{gf+=Number(m.gf||0);ga+=Number(m.ga||0);if(m.gf>m.ga){w++;points+=3;}else if(m.gf===m.ga){d++;points++;}else l++;if(Number(m.ga)===0)cs++;});
const n=rows.length,winRate=pct(w,n),pointsRate=pct(points,n*3);
section.querySelector("#coach-stat-grid").innerHTML=
tile(n,"Матчи",plural(n))+
tile(w,"Победы",winRate+" от матчей")+
tile(d,"Ничьи",pct(d,n))+
tile(l,"Поражения",pct(l,n))+
tile(gf+":"+ga,"Мячи","Забито : пропущено")+
tile(points,"Очки",pointsRate+" от максимума");
section.querySelector("#coach-stat-extra").innerHTML=
'<span class="profile-mini-stat"><b>'+winRate+'</b><span>Процент побед</span></span>'+
'<span class="profile-mini-stat"><b>'+pointsRate+'</b><span>Процент набранных очков</span></span>'+
'<span class="profile-mini-stat"><b>'+cs+'</b><span>Сухие матчи команды</span></span>'+
'<span class="profile-mini-stat"><b>'+(n?(gf/n).toFixed(2).replace(".",","):"—")+'</b><span>Забито за матч</span></span>'+
'<span class="profile-mini-stat"><b>'+(n?(ga/n).toFixed(2).replace(".",","):"—")+'</b><span>Пропущено за матч</span></span>';
}
period.addEventListener("change",update);competition.addEventListener("change",update);update();
}
Promise.all([
fetch("./data/staff.json").then(r=>r.json()),
fetch("./data/matches.json").then(r=>r.json())
]).then(([items,games])=>{
const p=items.find(x=>x.id===id);
if(!p){root.innerHTML='<h1>Карточка не найдена</h1><a href="./staff.html">К штабу клуба</a>';return;}
root.innerHTML='<div class="eyebrow">ОНТВФ · '+esc(p.department.toUpperCase())+'</div><section class="staff-profile-hero"><div class="staff-monogram">'+(p.photo?'<img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">':esc((p.first_name||"")[0]+(p.last_name||"")[0]))+'</div><div class="player-profile-name"><div class="staff-name"><span>'+esc(p.first_name).toUpperCase()+'</span><h1>'+esc(p.last_name).toUpperCase()+'</h1></div><small>'+esc(p.role)+'</small></div></section><section class="profile-section"><div class="section-head"><div><h2>Данные сотрудника</h2></div></div><div class="profile-bio"><span>Дата рождения <b>'+date(p.birthdate)+'</b>'+(p.birthdate?' <b>('+age(p.birthdate)+')</b>':'')+'</span><span>Подразделение <b>'+esc(p.department)+'</b></span></div></section>';
if(String(p.role||"").toLowerCase().includes("главный тренер"))renderCoachStats(p,games);
root.insertAdjacentHTML("beforeend",'<a class="text-link" href="./staff.html">← К штабу клуба</a>');
document.title=p.name+" · ОНТВФ";
}).catch(()=>{root.innerHTML='<h1>Не удалось загрузить карточку</h1><a href="./staff.html">К штабу клуба</a>';});
})();