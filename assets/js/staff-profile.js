(function(){
const id=new URLSearchParams(location.search).get("id");
const root=document.getElementById("staff-profile");
const esc=s=>String(s||"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const date=s=>s?new Date(s+"T00:00:00").toLocaleDateString("ru-RU"):"Не указана";
const age=s=>{if(!s)return "";const b=new Date(s+"T00:00:00"),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))a--;const d=a%10,m=a%100;return a+" "+(m>=11&&m<=14?"лет":d===1?"год":d>=2&&d<=4?"года":"лет");};
fetch("./data/staff.json").then(r=>r.json()).then(items=>{
const p=items.find(x=>x.id===id);
if(!p){root.innerHTML='<h1>Карточка не найдена</h1><a href="./staff.html">К штабу клуба</a>';return;}
root.innerHTML='<div class="eyebrow">ОНТВФ · '+esc(p.department.toUpperCase())+'</div><section class="staff-profile-hero"><div class="staff-monogram">'+(p.photo?'<img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'">':esc(p.first_name[0]+p.last_name[0]))+'</div><div class="player-profile-name"><div class="staff-name"><span>'+esc(p.first_name).toUpperCase()+'</span><h1>'+esc(p.last_name).toUpperCase()+'</h1></div><small>'+esc(p.role)+'</small></div></section><section class="profile-section"><div class="section-head"><div><h2>Данные сотрудника</h2></div></div><div class="profile-bio"><span>Дата рождения <b>'+date(p.birthdate)+'</b>'+(p.birthdate?' <b>('+age(p.birthdate)+')</b>':'')+'</span><span>Подразделение <b>'+esc(p.department)+'</b></span></div></section><a class="text-link" href="./staff.html">← К штабу клуба</a>';
document.title=p.name+" · ОНТВФ";
});
})();