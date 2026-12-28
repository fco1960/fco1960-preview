(function(){
"use strict";
const root=document.getElementById("opponents-list"),search=document.getElementById("opponents-search");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=s=>{const p=String(s||"").split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:s||"—";};
const norm=s=>String(s||"").toLocaleLowerCase("ru-RU").replace(/ё/g,"е").replace(/[^а-яa-z0-9]+/g,"");
const plural=n=>{const a=n%10,b=n%100;return b>=11&&b<=14?"матчей":a===1?"матч":a>=2&&a<=4?"матча":"матчей";};
function render(rows){
if(!rows.length){root.innerHTML='<p class="records-empty">Соперники не найдены.</p>';return;}
root.innerHTML=rows.map(g=>{
const aliases=g.aliases.length?'<p class="opponent-alias">Исторические названия: '+esc(g.aliases.join(", "))+'</p>':"";
const games=g.games.map(m=>{
const teams=m.home?["Орёл",m.opponent]:[m.opponent,"Орёл"],score=m.home?m.gf+" : "+m.ga:m.ga+" : "+m.gf;
return '<a class="opponent-game" href="'+esc(m.detail||m.url||"./matches.html")+'"><time>'+date(m.date)+'</time><span><b>'+esc(teams[0]+" — "+teams[1])+'</b><small>'+esc(m.tournament||"Матч")+(m.stage?" · "+esc(m.stage):"")+'</small></span><strong>'+score+'</strong></a>';
}).join("");
return '<details class="opponent-card"><summary><span><span class="opponent-name">'+esc(g.name)+'</span><small class="opponent-meta">'+g.games.length+" "+plural(g.games.length)+' · последняя встреча '+date(g.latest)+'</small></span><span class="opponent-score">В-Н-П '+g.w+"-"+g.d+"-"+g.l+'<small>Мячи '+g.gf+":"+g.ga+'</small></span></summary>'+aliases+'<div class="opponent-games">'+games+'</div></details>';
}).join("");
}
Promise.all([fetch("./data/matches.json").then(r=>r.json()),fetch("./data/opponents.json").then(r=>r.ok?r.json():{opponents:[]})]).then(([matches,registry])=>{
const defs=registry.opponents||[],groups={};
matches.filter(m=>m.status==="played").forEach(m=>{
const d=String(m.date||""),name=norm(m.opponent);const aliasDef=defs.find(x=>(x.aliases||[]).some(a=>norm(a.name)===name&&(!a.valid_from||d>=a.valid_from)&&(!a.valid_to||d<=a.valid_to)));const rotorReserve=/^ротор(?:м|2)$/.test(name)||m.opponent_id==="rotor-second-team";const key=rotorReserve?"rotor-second-team":(m.opponent_id|| (aliasDef?aliasDef.id:("name:"+name)));
if(!groups[key])groups[key]={key,name:m.opponent||"Неизвестный соперник",games:[],w:0,d:0,l:0,gf:0,ga:0,latest:m.date};
const g=groups[key];g.games.push(m);g.gf+=Number(m.gf||0);g.ga+=Number(m.ga||0);
if(m.gf>m.ga)g.w++;else if(m.gf===m.ga)g.d++;else g.l++;
if(m.date>g.latest)g.latest=m.date;
});
const rows=Object.keys(groups).map(key=>{
const g=groups[key],def=defs.find(x=>x.id===key);
if(def){g.name=def.name;g.city=def.city;g.aliases=(def.aliases||[]).map(a=>a.name).filter(n=>n&&n!==def.name);}
else g.aliases=[];
g.games.sort((a,b)=>b.date.localeCompare(a.date));return g;
}).sort((a,b)=>b.games.length-a.games.length||a.name.localeCompare(b.name,"ru"));
document.getElementById("opponents-summary").innerHTML='<div class="record-stat"><b>'+rows.length+'</b><span>соперников</span></div><div class="record-stat"><b>'+rows.reduce((n,g)=>n+g.games.length,0)+'</b><span>матчей</span></div>';
function apply(){const q=String(search.value||"").trim().toLocaleLowerCase("ru-RU");render(rows.filter(g=>(g.name+" "+g.aliases.join(" ")+" "+(g.city||"")).toLocaleLowerCase("ru-RU").includes(q)));}
search.addEventListener("input",apply);apply();
}).catch(()=>{root.innerHTML='<p class="records-empty">Не удалось загрузить архив соперников.</p>';});
})();