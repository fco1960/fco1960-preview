(function(){
  function fmtDate(s){var p=String(s||"").split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:s||"";}
  function weekday(s){return ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"][new Date(s+"T12:00:00").getDay()];}
  function tournament(s){return String(s||"").replace(/^LEON\\s*[—-]\\s*/i,"").replace("Вторая лига Б","Вторая лига «Б»");}
  function score(m){return m.home?m.gf+" : "+m.ga:m.ga+" : "+m.gf;}
  function initials(name){return String(name||"?").replace(/[«»"]/g,"").split(/[\\s-]+/).filter(Boolean).slice(0,2).map(function(x){return x.charAt(0);}).join("").toUpperCase()||"?";}
  function safe(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function historicalHomeLogo(m){if(m.home_logo)return m.home_logo;var d=String(m.date||"");if(d>="1960-01-01"&&d<="1962-12-31")return "./assets/logos/orel/orel-1960.png";if(d>="1963-01-01"&&d<="1972-12-31")return "./assets/logos/orel/orel-1963.png";if(d>="1973-01-01"&&d<="1975-06-23")return "./assets/logos/orel/orel-1972.png";if(d>="1975-06-24"&&d<="1992-12-31")return "./assets/logos/orel/orel-1963.png";return "";}
  function opponentLogo(name,m,all){var date=String(m.date||""),n=String(name||"").replace(/ё/gi,"е");if(/^Родина(?:$|[-\\s])/i.test(n)&&date<"2026-06-01")return "./assets/logos/opponents/rodina-2015.png";var src=m.opponent_logo;if(!src){var known=all.find(function(x){return x.opponent===name&&x.opponent_logo;});src=known&&known.opponent_logo;}if(src)return src;if(/Ротор(?:-М|-2)?/i.test(n))return "./assets/logos/opponents/rotor.webp";if(/Салют(?:-М|[ -]Белгород)?/i.test(n))return "./assets/logos/opponents/salyut.webp";if(/Динамо[-– ]Брянск(?:-М)?/i.test(n))return "./assets/logos/opponents/dynamo-bryansk.webp";return "";}
  function logo(name,m,all){
    if(name===(m.home_team||"Орёл")){var historicalLogo=historicalHomeLogo(m);if(historicalLogo)return '<img class="match-crest" src="'+safe(historicalLogo)+'" alt="Эмблема '+safe(name)+'" loading="lazy">';if(m.home_logo)return '<img class="match-crest" src="'+safe(m.home_logo)+'" alt="Эмблема '+safe(name)+'" loading="lazy">';if(name==="Орёл")return '<img class="match-crest" src="./assets/icons1/fc-orel-logo.svg" alt="Эмблема Орла">';return '<span class="match-crest-fallback" aria-label="Эмблема '+safe(name)+'">'+safe(initials(name))+"</span>";}
    var src=opponentLogo(name,m,all);
    return src?'<img class="match-crest" src="'+safe(src)+'" alt="Эмблема '+safe(name)+'" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'match-crest-fallback\',textContent:\''+safe(initials(name))+'\'}))">':'<span class="match-crest-fallback" aria-label="Логотип '+safe(name)+'">'+safe(initials(name))+'</span>';
  }
  function team(name,m,all){return '<div class="match-card-team">'+logo(name,m,all)+'<b>'+safe(name)+'</b></div>';}
  function card(m,all,featured){
    var homeName=m.home_team||"Орёл",t=m.home?[homeName,m.opponent]:[m.opponent,homeName];
    var venueTag=m.venue_type==="neutral"?' · НЕЙТРАЛЬНОЕ ПОЛЕ':(m.nominal_home_team?' · НОМИНАЛЬНЫЙ ХОЗЯИН: '+safe(m.nominal_home_team):'');
    var attendanceTag=m.attendance!=null?' · '+safe(m.attendance_label||Number(m.attendance).toLocaleString("ru-RU"))+' зрителей':'';
    return '<a class="match-card'+(featured?' match-card-featured':'')+'" href="'+safe(m.detail||m.url||"#")+'"><div class="match-card-top"><div class="match-card-meta">'+safe(tournament(m.tournament))+' · '+safe(m.stage||"")+venueTag+attendanceTag+'</div><time class="match-card-date">'+fmtDate(m.date)+'<small>'+weekday(m.date)+(m.kickoff_time?' · '+safe(m.kickoff_time):'')+'</small></time></div><div class="match-card-score">'+team(t[0],m,all)+'<strong>'+score(m)+'</strong>'+team(t[1],m,all)+'</div></a>';
  }
  function quickProtocol(m){
    var events=(m.events||[]).filter(function(e){return ["goal","penalty_goal","own_goal","red"].indexOf(e.type)>=0;}).sort(function(a,b){return parseInt(a.minute,10)-parseInt(b.minute,10);});
    if(!events.length)return "";
    var names={averkiev:"Вадим Аверкиев",kotov2002:"Никита Котов",zemskov:"Павел Земсков",agakhanov:"Арсен Агаханов",sokol:"Данила Сокол",khmelevskoy:"Сергей Хмелевской",polyakov_dmitry:"Дмитрий Поляков",pyatin:"Степан Пятин",kopylov:"Дмитрий Копылов",grezev:"Кирилл Грезев",gordienko:"Вячеслав Гордиенко",ushakov:"Евгений Ушаков",nabatov:"Эмрах Набатов",kiselev_aleksey:"Алексей Киселёв",tsygankov:"Матвей Цыганков",merkulov:"Дмитрий Меркулов",leonov:"Архип Леонов",yakushin:"Андрей Якушин",bekoev:"Давид Бекоев",oshkin:"Артём Ошкин",fateev:"Максим Фатеев",bugaenko:"Игорь Бугаенко",arsentjev:"Даниил Арсентьев",dryaev:"Арсен Дряев",borisov_georgiy:"Георгий Борисов",mazurov:"Илья Мазуров",chernomyrdin:"Михаил Черномырдин",frolov:"Максим Фролов",izotov_pavel:"Павел Изотов"};
    return '<div class="match-card-quick">'+events.map(function(e){var red=e.type==="red";return '<span class="'+(red?"quick-red":"")+'"><time>'+safe(e.minute)+'′</time>'+(red?'<img class="event-icon" src="./assets/icons1/yellow-red-card.svg" alt="">':'<img class="event-icon" src="./assets/icons1/goal.png" alt="">')+' '+safe(names[e.player]||e.player)+(red?" · удаление":" · гол")+'</span>';}).join("")+'</div>';
  }
  fetch("./data/matches.json").then(function(r){if(!r.ok)throw Error("matches.json");return r.json();}).then(function(data){
    var sorted=data.slice().sort(function(a,b){var d=b.date.localeCompare(a.date);if(d)return d;return String(b.kickoff_time||"").localeCompare(String(a.kickoff_time||""));});
    var root=document.querySelector("[data-match-list]");
    if(root){
      var weekdayFilter=document.querySelector("[data-match-weekday]"),timeFilter=document.querySelector("[data-match-time]"),resetFilter=document.querySelector("[data-match-reset]"),countLabel=document.querySelector("[data-match-count]");
      function filteredRows(){
        var day=weekdayFilter?weekdayFilter.value:"all",time=timeFilter?timeFilter.value:"all";
        return sorted.filter(function(m){
          var n=new Date(m.date+"T12:00:00").getDay();
          if(day==="weekdays"&&(n===0||n===6))return false;
          if(day==="weekend"&&n!==0&&n!==6)return false;
          if(day!=="all"&&day!=="weekdays"&&day!=="weekend"&&String(n)!==day)return false;
          var has=!!m.kickoff_time,mins=has?Number(m.kickoff_time.split(":")[0])*60+Number(m.kickoff_time.split(":")[1]||0):null;
          if(time==="unknown"&&has)return false;
          if(time!=="all"&&time!=="unknown"&&!has)return false;
          if(time==="morning"&&mins>=720)return false;
          if(time==="day"&&(mins<720||mins>=1080))return false;
          if(time==="evening"&&mins<1080)return false;
          return true;
        });
      }
      function renderList(){
        var rows=filteredRows();
        root.innerHTML=rows.map(function(m,i){return card(m,data,i===0);}).join("")||'<p class="data-empty">По выбранным условиям матчей не найдено.</p>';
        if(countLabel)countLabel.textContent="Показано "+rows.length+" из "+sorted.length;
      }
      if(weekdayFilter)weekdayFilter.addEventListener("change",renderList);
      if(timeFilter)timeFilter.addEventListener("change",renderList);
      if(resetFilter)resetFilter.addEventListener("click",function(){if(weekdayFilter)weekdayFilter.value="all";if(timeFilter)timeFilter.value="all";renderList();});
      renderList();
    }
    var seasonRoot=document.querySelector("[data-season-matches]");
    if(seasonRoot){var year=seasonRoot.getAttribute("data-season")||"2026",rows=sorted.filter(function(m){return String(m.season)===year&&m.status==="played";}),league=rows.filter(function(m){return m.competition_type!=="cup";}),cups=rows.filter(function(m){return m.competition_type==="cup";});function venueClass(m){if(m.venue_type==="neutral")return "neutral";if(m.venue_type==="home"||m.venue_type==="away")return m.venue_type;return m.home?"home":"away";}function record(items){var w=0,d=0,l=0,gf=0,ga=0,home=0,away=0,neutral=0;items.forEach(function(m){gf+=Number(m.gf||0);ga+=Number(m.ga||0);var venue=venueClass(m);if(venue==="neutral")neutral++;else if(venue==="home")home++;else away++;if(m.gf>m.ga)w++;else if(m.gf===m.ga)d++;else l++;});return {played:items.length,w:w,d:d,l:l,gf:gf,ga:ga,home:home,away:away,neutral:neutral};}function chips(r){return [[r.played,"Матчей"],[r.home,"Дома"],[r.away,"В гостях"],[r.neutral,"На нейтральном поле"],[r.w,"Побед"],[r.d,"Ничьих"],[r.l,"Поражений"],[r.gf,"Забито"],[r.ga,"Пропущено"]].map(function(x){return '<div class="stat-chip"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join("");}var total=record(rows),sum=seasonRoot.querySelector("[data-season-summary]");if(sum)sum.innerHTML='<h2>Общий итог сезона</h2><div class="stats-strip">'+chips(total)+'</div>';var leagueRoot=seasonRoot.querySelector('[data-season-competition="championship"]'),cupRoot=seasonRoot.querySelector('[data-season-competition="cup"]');if(leagueRoot)leagueRoot.innerHTML=league.map(function(m){return card(m,data,false);}).join("")||"<p>Матчи чемпионата пока не внесены.</p>";if(cupRoot)cupRoot.innerHTML=cups.map(function(m){return card(m,data,false);}).join("")||"<p>Кубковые матчи сезона пока не внесены.</p>";var count=document.getElementById("season-match-count");if(count)count.textContent="В сезоне: "+total.played+" матчей · чемпионат: "+league.length+" · кубки: "+cups.length+". Победы — "+total.w+", ничьи — "+total.d+", поражения — "+total.l+", мячи — "+total.gf+":"+total.ga+".";}
    var last=document.querySelector("[data-last-match]");
    if(last&&sorted.length){var m=sorted[0],homeName=m.home_team||"Орёл",t=m.home?[homeName,m.opponent]:[m.opponent,homeName];last.href=m.detail||m.url;last.innerHTML='<small>ПОСЛЕДНИЙ МАТЧ · '+fmtDate(m.date)+'</small><div class="last-match-teams">'+team(t[0],m,data)+'<b class="last-match-result">'+score(m)+'</b>'+team(t[1],m,data)+'</div><em>'+safe(m.tournament)+' · '+safe(m.stage)+'</em>'+quickProtocol(m)+'<span class="match-card-foot">Открыть матчевый центр →</span>';}
    var s=document.querySelector("[data-stats]");
    if(s){var played=data.filter(function(m){return m.status==="played";}),w=0,d=0,l=0,gf=0,ga=0;played.forEach(function(m){var x=m.gf,y=m.ga;gf+=x;ga+=y;if(x>y)w++;else if(x===y)d++;else l++;});s.innerHTML=[[played.length,"Матчей"],[w,"Побед"],[d,"Ничьих"],[l,"Поражений"],[gf,"Забито"],[ga,"Пропущено"]].map(function(x){return '<div class="stat-chip"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join("");}
  }).catch(function(e){console.warn("Не удалось загрузить архив матчей",e);});
})();