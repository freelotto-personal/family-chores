/* Homebase: Goals (prototype). Self-improvement that isn't a chore: reading, practice, learning.
   Tracked as progress toward a weekly target (minutes, sessions or pages), never "late" or "missed",
   with its own streak, an optional "what did you learn?" note, and kid-suggested goals a parent approves.
   Shown only when the server sends goals (state.goals); nothing here touches chores, streaks or workload. */
const GUNIT={step:{one:'step',many:'steps',short:'',quick:[]},chapter:{one:'chapter',many:'chapters',short:'chapter',quick:[1]},min:{one:'minute',many:'minutes',short:'min',quick:[15,30]},session:{one:'session',many:'sessions',short:'session',quick:[1]},page:{one:'page',many:'pages',short:'pages',quick:[10,25]}};
const GIDEAS=[{name:'Read',emoji:'📚',unit:'min',target:120,ask:'What are you reading?'},{name:'Practice piano',emoji:'🎹',unit:'min',target:100,ask:'What did you work on?'},
 {name:'Basketball practice',emoji:'🏀',unit:'session',target:3,ask:'What did you work on?'},{name:'Learn about a topic',emoji:'🔭',unit:'session',target:2,ask:'What did you learn?'},
 {name:'Exercise',emoji:'💪',unit:'min',target:90,ask:''},{name:'Draw or make art',emoji:'🎨',unit:'session',target:3,ask:'What did you make?'}];
const GMAX=3;
const GEMOJI=[['Reading & learning',['📚','📖','✏️','📝','🔭','🔬','🧪','🌍','🧠','💻','🗣️','🧮']],['Music',['🎹','🎸','🥁','🎻','🎺','🎷','🎤','🎵']],
 ['Sports',['⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏒','⛸️','🏊','🚴','🤸','🥋','🏃','⛳','🏓']],['Body & mind',['💪','🧘','🤾','🚶','😴','🥗','💧']],
 ['Making things',['🎨','🖍️','✂️','🧵','📷','🧩','♟️','🧑‍🍳','🛠️','🌱']],['Fun',['⭐','🚀','🎯','🔥','🌈','🦄','🐉','🏆']]];
/* the kinds of goals a kid picks from first; each fills in sensible defaults they can change */
const GKINDS=[{k:'read',t:'Reading',e:'📚',q:'',name:()=>'Read',unit:'min',pre:[60,120,180],ask:'What are you reading?'},
 {k:'music',t:'Music',e:'🎹',q:'Which instrument?',ph:'e.g. piano, guitar',name:x=>`Practice ${x||'music'}`,unit:'min',pre:[60,100,150],ask:'What did you work on?'},
 {k:'sport',t:'Sports',e:'🏀',q:'Which sport?',ph:'e.g. basketball, soccer',name:x=>`${x?x[0].toUpperCase()+x.slice(1):'Sports'} practice`,unit:'session',sname:'practice',pre:[2,3,5],smin:30,ask:'What did you work on?'},
 {k:'learn',t:'Learn something',e:'🔭',q:'What do you want to learn about?',ph:'e.g. space, coding, Spanish',name:x=>`Learn about ${x||'something new'}`,unit:'session',pre:[1,2,3],smin:20,ask:'What did you learn?'},
 {k:'art',t:'Art & making',e:'🎨',q:'What kind?',ph:'e.g. drawing, LEGO, baking',name:x=>x?x[0].toUpperCase()+x.slice(1):'Make art',unit:'session',pre:[2,3,4],smin:20,ask:'What did you make?'},
 {k:'move',t:'Exercise',e:'💪',q:'',name:()=>'Exercise',unit:'min',pre:[60,90,150],ask:''},
 {k:'other',t:'Something else',e:'✨',q:'What’s your goal?',ph:'e.g. Juggling',name:x=>x?x[0].toUpperCase()+x.slice(1):'My goal',unit:'session',pre:[1,2,3],smin:15,ask:''}];
/* one-time "finish" goals: get one thing done by a date, counted to a total or checked off step by step */
const cap=x=>x?x[0].toUpperCase()+x.slice(1):x;
const FKINDS=[{k:'read',t:'Finish a book',e:'📖',q:'Which book?',ph:'e.g. Wonder',name:x=>x?`Finish ${x}`:'Finish my book',unit:'page',amt:200,ask:'What happened in this part?'},
 {k:'learn',t:'Take a class',e:'🎓',q:'Which class?',ph:'e.g. swim lessons, coding camp',name:x=>x?cap(x):'My class',unit:'session',sname:'class',amt:8,ask:'What did you learn?'},
 {k:'art',t:'Build or make something',e:'🛠️',q:'What will you make?',ph:'e.g. a website, a birdhouse',name:x=>x?`Build ${x}`:'My project',unit:'step',steps:['Pick an idea','Plan it out','Build it','Show someone'],ask:''},
 {k:'music',t:'Learn a song',e:'🎵',q:'Which song or piece?',ph:'e.g. Für Elise',name:x=>x?`Learn ${x}`:'Learn a song',unit:'step',steps:['First part','Middle part','Last part','Play it all the way through'],ask:'What did you work on?'},
 {k:'sport',t:'Get ready for an event',e:'🏃',q:'What event?',ph:'e.g. a 5K, tryouts',name:x=>x?`Get ready for ${x}`:'Get ready',unit:'session',sname:'practice',amt:12,smin:30,ask:'How did it go?'},
 {k:'other',t:'Something else',e:'✨',q:'What’s your goal?',ph:'e.g. Earn my yellow belt',name:x=>x?cap(x):'My goal',unit:'step',steps:[],ask:''}];
const gFin=g=>g.mode==='finish';
/* Practice timer for minute goals: Start, then Done logs the time. Kept on this device, so it survives closing the app. */
const gTimers=()=>{try{return JSON.parse(localStorage.getItem('hb-timers')||'{}')}catch{return{}}};
const gTimerSet=(id,v)=>{const t=gTimers();if(v)t[id]=v;else delete t[id];try{localStorage.setItem('hb-timers',JSON.stringify(t))}catch{}};
const gClock=ms=>{const t=Math.max(0,Math.floor(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`};
/* the card's buttons: a running timer, or Start plus the shortcuts */
function gButtons(g,u){const t0=g.unit==='min'?gTimers()[g.id]:null;
 if(t0)return `<div class="gq gtimer"><span class="gtime" data-t0="${t0}">${gClock(Date.now()-t0)}</span><button class="btn sm pri" data-a="gtdone" data-id="${g.id}">Done</button><button class="btn sm" data-a="gtstop" data-id="${g.id}">${state.gtStop===g.id?'Tap again to cancel':'Cancel'}</button></div>`;
 return `<div class="gq">${g.unit==='min'?`<button class="btn sm gstart" data-a="gtstart" data-id="${g.id}" aria-label="Start a timer for ${esc(g.name)}">▶ Start</button>`:''}${u.quick.map(q=>`<button class="btn sm" data-a="goalq" data-id="${g.id}" data-n="${q}" aria-label="Add ${gAmt(g,q)} to ${esc(g.name)}">+${q}${u.short?' '+(q===1?u.one:u.short):''}</button>`).join('')}<button class="btn sm gother" data-a="goallogopen" data-id="${g.id}">${gOtherLabel(g)}</button></div>`}
setInterval(()=>document.querySelectorAll('[data-t0]').forEach(e=>e.textContent=gClock(Date.now()-+e.dataset.t0)),1000);
/* a book: log where you are ("I'm on page 142"), not how much you read */
const gBook=g=>gFin(g)&&g.kind==='read'&&(g.unit==='page'||g.unit==='chapter');
const gOtherLabel=g=>gBook(g)?(g.unit==='page'?'On page…':'Finished chapter…'):'+ Other';
const gDays=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const gHave=g=>g.unit==='step'?(g.steps||[]).filter(x=>x.d).length:gTotal(g);
/* "2 hours a week" or "by Dec 20" */
const gTerms=g=>gFin(g)?`${g.unit==='step'?plural((g.steps||[]).length,'step'):gAmt(g,+g.target)} by ${md(g.due).replace(/^\w+, /,'')}`:`${gAmt(g,+g.target)}${gEach(g)} a week`;
/* the pace a finish goal needs: "About 12 pages a day to finish on time" */
function gPaceText(g,have){const left=Math.max(0,g.target-have),days=gDays(TODAY,g.due)+1,u=gU(g);
 if(!left)return'All done!';if(days<=0)return `The finish date (${md(g.due).replace(/^\w+, /,'')}) has passed. Keep going, you can still finish!`;
 if(g.unit==='step')return `${plural(left,'step')} to go · ${plural(days,'day')} left`;
 if(days>=14&&g.unit==='session'){const w=Math.ceil(left/(days/7));return `About ${w} ${w===1?u.one:u.many} a week to finish on time`}
 const pd=Math.ceil(left/days);return days===1?`${gAmt(g,left)} to go today`:`About ${pd} ${pd===1?u.one:u.many} a day to finish on time`}
/* a list of steps to edit: in the wizard (p='gw') and when changing a goal (p='ge') */
const gStepsEditor=(L,p)=>`<div class="gsteplist">${L.map((x,i)=>`<div class="gstep-ed"><span class="gstep-n">${i+1}</span><input data-gst="${i}" data-gsp="${p}" value="${esc(x.t)}" maxlength="60" placeholder="Step ${i+1}"${x.d?' title="Already checked off"':''}>${x.d?'<span class="small">✓</span>':''}<button class="iconbtn" data-a="gstdel" data-id="${i}" aria-label="Remove step ${i+1}">${icon('x')}</button></div>`).join('')}
 ${L.length<12?`<button class="btn sm" data-a="gstadd">${icon('plus')}Add a step</button>`:''}</div>`;
const gUnitsFor=d=>d.kind==='read'?['page','chapter']:['session','min','page'];
const gwFinishOk=d=>!!d.due&&d.due>=TODAY&&(d.unit==='step'?d.steps.some(x=>x.t.trim()):+d.target>0);
const GKGROUP={read:0,learn:0,music:1,sport:2,move:3,art:4,other:5};
/* ---------- goal achievements ---------- */
const GKLABEL={read:'reading',music:'music',sport:'sports',learn:'learning',art:'art & making',move:'exercise',other:'other goals'};
const GKMIN=['read','music','move'],GKSES=['sport','learn','art'];
/* Built-in milestones: every goal climbs these on its own, no setup. */
const LADDER={min:[100,250,500,1000,2500,5000,10000],session:[10,25,50,100,250,500],page:[100,250,500,1000,2500,5000]},STREAKS=[4,8,12,26,52];
function gMiles(g){const t=gTotal(g),b=gBest(g),L=LADDER[g.unit]||LADDER.session;
 return{tot:L.map(n=>({n,on:t>=n})),str:STREAKS.map(n=>({n,on:b>=n})),next:L.find(n=>n>t),t,b}}
const gMileLabel=(g,n)=>g.unit==='min'?`${n.toLocaleString()} min`:gAmt(g,n);
const gMilesEarned=g=>{const m=gMiles(g);return m.tot.filter(x=>x.on).length+m.str.filter(x=>x.on).length};
/* values for parent-made goal achievements (the server will count these; the preview counts them here) */
const kidGoals=id=>(GOALS||[]).filter(g=>g.who===id&&['active','paused','ended'].includes(g.status));
function goalBadgeValue(b,id){const k=b.stat==='every'?b.of:b.stat,G=kidGoals(id);
 if(k==='gmin')return G.filter(g=>g.kind===b.gkind&&g.unit==='min').reduce((t,g)=>t+gTotal(g),0);
 if(k==='gses')return G.filter(g=>g.kind===b.gkind&&g.unit==='session').reduce((t,g)=>t+gTotal(g),0);
 if(k==='gweeks')return gWeeksHit(G).length;
 if(k==='gstreak')return Math.max(0,...G.map(gBest));
 if(k==='gfin')return G.filter(g=>gFin(g)&&g.done).length;if(k==='gfint')return G.filter(g=>gFin(g)&&g.done&&g.done<=g.due).length;return 0}
/* weeks in which this kid met at least one goal */
function gWeeksHit(G){const s=new Set();for(const g of G.filter(x=>!gFin(x)))for(let ws=monday(g.created||TODAY);ws<=monday(TODAY);ws=add(ws,7))if(gWeek(g,ws)>=g.target)s.add(ws);return[...s]}
/* can this kid ever earn it? only if they have (or had) that kind of goal */
function goalBadgeFits(b,id){const k=b.stat==='every'?b.of:b.stat,G=kidGoals(id);if(!G.length)return false;
 return k==='gmin'?G.some(g=>g.kind===b.gkind&&g.unit==='min'):k==='gses'?G.some(g=>g.kind===b.gkind&&g.unit==='session'):k==='gfin'||k==='gfint'?G.some(gFin):(k==='gweeks'||k==='gstreak')?G.some(g=>!gFin(g)):true}
/* family: weeks when every kid who has a goal met one of theirs (at least two kids) */
function famSameWeeks(){const kids=active().filter(m=>m.role!=='admin'&&kidGoals(m.id).some(g=>!gFin(g)));if(kids.length<2)return 0;const sets=kids.map(m=>new Set(gWeeksHit(kidGoals(m.id))));
 return [...sets[0]].filter(w=>sets.every(s=>s.has(w))).length}
const GOAL_STATS=['gmin','gses','gweeks','gstreak','fgsame','gfin','gfint'];
const isGoalBadge=b=>GOAL_STATS.includes(b.stat==='every'?b.of:b.stat);
/* the group that fits the kind of goal comes first; the rest fold away under "More emoji" */
const emojiGroups=(cur,act_,kind)=>{const i=GKGROUP[kind];if(i===undefined)return emojiGrid(cur,act_);const one=GEMOJI[i],rest=GEMOJI.filter((_,j)=>j!==i);
 const grid=l=>`<div class="bdg-grid">${l.map(e=>`<button class="${e===cur?'on':''}" data-a="${act_}" data-id="${e}" aria-label="${e}" aria-pressed="${e===cur}">${e}</button>`).join('')}</div>`;
 return `<div class="gemo-lib">${grid(one[1])}<details class="gemo-pick" ${rest.some(([,l])=>l.includes(cur))?'open':''}><summary>More emoji</summary>${rest.map(([t,l])=>`<div class="small" style="margin:6px 0 4px">${t}</div>${grid(l)}`).join('')}</details></div>`};
const emojiGrid=(cur,act_)=>`<div class="gemo-lib">${GEMOJI.map(([t,l])=>`<div class="small" style="margin:6px 0 4px">${t}</div><div class="bdg-grid">${l.map(e=>`<button class="${e===cur?'on':''}" data-a="${act_}" data-id="${e}" aria-label="${e}" aria-pressed="${e===cur}">${e}</button>`).join('')}</div>`).join('')}</div>`;
const gEach=g=>g.unit==='session'&&g.smin?` (${g.smin}+ min each)`:'';
const gPl=w=>/(s|sh|ch|x|z)$/.test(w)?w+'es':w+'s';
const gU=g=>{const u=GUNIT[g.unit]||GUNIT.session;return g.unit==='session'&&g.sname?{...u,one:g.sname,many:gPl(g.sname),short:g.sname}:u};
const SNAMES=['session','practice','lesson','class','run','game'];
const gSnameChips=(d,a)=>`<div class="field"><label>Call each one a</label><div class="chips" style="flex-wrap:wrap">${SNAMES.map(w=>`<button class="chip ${(d.sname||'session')===w?'on':''}" data-a="${a}" data-id="${w}">${w}</button>`).join('')}</div></div>`;
const gAmt=(g,n)=>{const u=gU(g);return `${Number(n).toLocaleString()} ${n===1?u.one:u.many}`};
const gWeek=(g,ws)=>GLOGS.filter(l=>l.gid===g.id&&l.date>=ws&&l.date<=add(ws,6)).reduce((t,l)=>t+l.amt,0);
/* weeks in a row the target was met; this week counts once it's met, and an unmet week so far doesn't break it */
function gStreak(g){if(gFin(g))return 0;const cws=monday(TODAY);let n=gWeek(g,cws)>=g.target?1:0;
 for(let ws=add(cws,-7);ws>=monday(g.created||TODAY);ws=add(ws,-7)){if(gPausedIn(g,ws))continue;if(gWeek(g,ws)>=g.target)n++;else break}return n}
const gPausedIn=(g,ws)=>(g.pauses||[]).some(p=>p.from<=p.to&&p.from<=add(ws,6)&&p.to>=ws);
const gPaused=g=>g.status==='paused';
const goalsOf=id=>(GOALS||[]).filter(g=>g.who===id&&g.status!=='removed'&&g.status!=='ended');
const pastGoalsOf=id=>(GOALS||[]).filter(g=>g.who===id&&g.status==='ended');
const gLogs=g=>GLOGS.filter(l=>l.gid===g.id);
const gTotal=g=>gLogs(g).reduce((t,l)=>t+l.amt,0);
const gLast=g=>gLogs(g).map(l=>l.date).sort().at(-1)||null;
/* a goal nobody has logged for 2 weeks has probably quietly stalled */
const gStale=g=>g.status==='active'&&g.created<=add(TODAY,-14)&&!(g.pauses||[]).some(p=>p.to>=add(TODAY,-14))&&(!gLast(g)||gLast(g)<=add(TODAY,-14));
function gBest(g){if(gFin(g))return 0;let best=0,run=0;for(let ws=monday(g.created||TODAY);ws<=monday(TODAY);ws=add(ws,7)){if(gPausedIn(g,ws))continue;if(gWeek(g,ws)>=g.target){run++;best=Math.max(best,run)}else if(ws<monday(TODAY))run=0}return best}
const gLifetime=g=>{const t=gTotal(g);return g.unit==='min'?`${t.toLocaleString()} minutes${t>=60?` (${Math.round(t/60*10)/10} hours)`:''}`:gAmt(g,t)};
const gByMonth=wk=>{const o=[];for(const w of wk){const ym=add(w.ws,3).slice(0,7);let r=o.find(x=>x[0]===ym);if(!r){r=[ym,[]];o.push(r)}r[1].push(w)}return o.reverse()};
const gMonthTotal=(g,ws)=>{const t=ws.reduce((s,w)=>s+w.v,0);return g.unit==='min'?`${t.toLocaleString()} min`:gAmt(g,t)};
const gSince=g=>md(g.created).replace(/^\w+, /,'');

/* ---------- parents' Overview: a light weekly check-in, never a ranking ---------- */
function goalsOverview(){if(!GOALS)return'';const live=g=>g.status==='active'||g.status==='paused';const kids=active().filter(m=>goalsOf(m.id).some(live));if(!kids.length)return'';
 const stale=GOALS.filter(gStale);
 const row=(g,m)=>{if(gPaused(g))return `<div class="gov-g gov-p"><span>${esc(g.emoji)} ${esc(g.name)}</span><span class="small">⏸ Paused${g.until?` until ${md(g.until).replace(/^\w+, /,'')}`:''}</span><button class="btn sm" data-a="goalresume" data-id="${g.id}">Resume</button></div>`;
  if(gFin(g)){const h=gHave(g);return `<button class="gov-g" data-a="goalopen" data-id="${g.id}"><span>${esc(g.emoji)} ${esc(g.name)}</span><span class="gov-bar"><i style="width:${Math.min(100,h/g.target*100)}%;background:${m.color}"></i></span><em>${h}/${g.target} · 🏁 ${md(g.due)}</em></button>`}
  const d=gWeek(g,monday(TODAY));return `<button class="gov-g" data-a="goalopen" data-id="${g.id}"><span>${esc(g.emoji)} ${esc(g.name)}</span><span class="gov-bar"><i style="width:${Math.min(100,d/g.target*100)}%;background:${m.color}"></i></span><em>${d}/${g.target}${GUNIT[g.unit].short==='min'?' min':''}</em></button>`};
 return `<div class="sh"><h2>Goals this week</h2><span class="meta">Tap one to see notes</span></div><div class="card gov">${kids.map(m=>`<div class="gov-k" style="--c:${m.color}"><span class="who-cell">${av(m,'sm')}<b>${esc(m.name)}</b></span>${goalsOf(m.id).filter(g=>g.status==='active').map(g=>row(g,m)).join('')}${goalsOf(m.id).filter(gPaused).map(g=>row(g,m)).join('')}
  ${stale.filter(g=>g.who===m.id).map(g=>`<div class="gov-stale">${icon('alert')}<span>Nothing logged for <b>${esc(g.name)}</b> in over 2 weeks. Pause it for now, or check in?</span><button class="btn sm" data-a="goalpause" data-id="${g.id}">Pause</button></div>`).join('')}</div>`).join('')}</div>`}

/* ---------- on a person's page (My Chores, or a parent looking at a kid) ---------- */
function goalsSection(id){if(!GOALS)return'';const m=mem(id),me=state.me,adm=me&&isAdmin(me),self=me===id,L=goalsOf(id),parent=m.role==='admin';
 if(!adm&&!self&&!(parent&&me))return''; // kids' goals are personal: siblings (and a locked screen) don't see them; parents' goals are for everyone to see
 if(parent&&!L.length&&!self)return'';
 if(parent&&self&&!L.length)return `<div class="sh"><h2>My goals</h2></div><div class="card goal-empty"><span class="gemo">🌱</span><div><b>Lead by example</b><p class="small">Set a goal of your own, like reading, a workout or learning something new. Your kids will see it on your page and can cheer you on.</p><button class="btn pri" data-a="goalwiz" data-id="${id}">${icon('plus')}New goal</button></div></div>`;
 const act_=L.filter(g=>g.status==='active'),pend=L.filter(g=>g.status==='pending'),paused=L.filter(gPaused);
 let h=`<div class="sh"><h2>${self?'My goals':`${esc(m.name)}’s goals`}</h2>${adm||self?`<button class="link" data-a="goalwiz" data-id="${id}">${icon('plus')}New goal</button>`:''}</div>`;
 if(!L.length)return h+`<div class="card goal-empty"><span class="gemo">🌱</span><div><b>${self?'Something you want to get better at?':`Nothing yet for ${esc(m.name)}`}</b><p class="small">Reading, practice, learning about something new. Goals count progress each week. They’re never late and never affect chores.</p>
  ${adm||self?`<button class="btn pri" data-a="goalwiz" data-id="${id}">${icon('plus')}New goal</button>`:''}</div></div>`;
 h+=`<div class="goals">${act_.map(g=>goalCard(g,adm||self)).join('')}</div>`;
 if(pend.length)h+=`<div class="goals" style="margin-top:8px">${pend.map(g=>`<div class="card goal pend"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">${gTerms(g)} · suggested by ${esc(m.name)}</span>${g.why?`<span class="gnote small">“${esc(g.why)}”</span>`:''}
  ${adm?`<div class="gq"><button class="btn sm pri" data-a="goalok" data-id="${g.id}">Say yes</button><button class="btn sm" data-a="goaledit" data-id="${g.id}">Change it first</button><button class="btn sm" data-a="goalno" data-id="${g.id}">Not now</button></div>`:'<span class="tag">Waiting for a parent to say yes</span>'}</div></div>`).join('')}</div>`;
 const past=pastGoalsOf(id);
 if(paused.length)h+=`<div class="goals" style="margin-top:8px">${paused.map(g=>`<button class="card goal paused" data-a="goalopen" data-id="${g.id}"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">Paused${g.until?` until ${md(g.until)}`:''}. Streak is safe.</span></div></button>`).join('')}</div>`;
 if(past.length)h+=`<details class="gpast"><summary>Past goals <span class="count">${past.length}</span></summary><div class="goals" style="margin-top:8px">${past.map(g=>`<button class="card goal paused" data-a="goalopen" data-id="${g.id}"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">${g.done?`🏁 Finished ${md(g.done)}${g.done<=g.due?' · on time':''}`:`${gLifetime(g)} · ${gSince(g)} – ${md(g.ended).replace(/^\w+, /,'')}`}${gBest(g)?` · best streak ${gBest(g)} wk`:''}</span></div></button>`).join('')}</div></details>`;
 return h}
function finCard(g,can){const m=mem(g.who),have=gHave(g),pct=Math.min(1,have/g.target),late=g.due<TODAY,u=gU(g),nx=g.unit==='step'?(g.steps||[]).findIndex(x=>!x.d):-1;
 return `<div class="card goal fin" style="--c:${m.color}"><button class="gopen" data-a="goalopen" data-id="${g.id}" aria-label="Open ${esc(g.name)}">${ring(pct,64,7,m.color,`<span class="gemo">${esc(g.emoji)}</span>`)}</button>
 <div class="gbody" data-a="goalopen" data-id="${g.id}"><b>${esc(g.name)}</b><span class="gnum"><b>${have.toLocaleString()}</b> of ${g.unit==='step'?plural(g.target,'step'):gAmt(g,g.target)} · 🏁 ${md(g.due)}</span>
  <span class="small ${late?'glate':''}">${gPaceText(g,have)}</span>
 ${can?(g.unit==='step'?(nx>=0?`<div class="gq"><button class="btn sm gnextstep" data-a="goalstep" data-id="${g.id}" data-n="${nx}" data-on="1" aria-label="Check off ${esc(g.steps[nx].t)}">${icon('check')}${esc(g.steps[nx].t)}</button></div>`:'')
  :`${gButtons(g,u)}`):''}</div></div>`}
function goalCard(g,can){if(gFin(g))return finCard(g,can);const m=mem(g.who),done=gWeek(g,monday(TODAY)),pct=Math.min(1,done/g.target),st=gStreak(g),u=gU(g),met=done>=g.target;
 const left=Math.max(0,g.target-done),daysLeft=6-((new Date(TODAY+'T12:00').getDay()+6)%7);
 return `<div class="card goal ${met?'met':''}" style="--c:${m.color}"><button class="gopen" data-a="goalopen" data-id="${g.id}" aria-label="Open ${esc(g.name)}">${ring(pct,64,7,m.color,`<span class="gemo">${esc(g.emoji)}</span>`)}</button>
 <div class="gbody" data-a="goalopen" data-id="${g.id}"><b>${esc(g.name)}</b><span class="gnum"><b>${done.toLocaleString()}</b> of ${gAmt(g,g.target)} this week${g.unit==='session'&&g.smin?` <span class="small">· ${g.smin}+ min each</span>`:''}</span>
  <span class="small">${met?'Goal met this week 🎉':left&&daysLeft?`${gAmt(g,left)} to go · ${daysLeft} day${daysLeft===1?'':'s'} left`:`${gAmt(g,left)} to go`}${st?` · <span class="gstreak">🔥 ${st} week${st===1?'':'s'} in a row</span>`:''}</span>${(()=>{const M=gMiles(g);return M.next?`<span class="small gnext">🏅 Next: ${gMileLabel(g,M.next)} · ${(M.next-M.t).toLocaleString()} to go</span>`:''})()}${gStale(g)&&state.me&&isAdmin(state.me)?`<span class="small gstale">${icon('alert')}Nothing logged in 2 weeks</span>`:''}</div>
 ${can?`${gButtons(g,u)}`:''}</div>`}

/* ---------- a goal's sheet: log, note, this week, past weeks, and (for parents) settings ---------- */
function sGoal(){const s=state.sheet,g=(GOALS||[]).find(x=>x.id===s.id);if(!g)return'';if(gFin(g))return sGoalFin();const m=mem(g.who),me=state.me,adm=me&&isAdmin(me),can=adm||me===g.who,u=gU(g);
 const ended=g.status==='ended',cws=monday(TODAY),last=ended?monday(g.ended):cws,first=monday(g.created||TODAY),n=Math.max(1,Math.min(52,Math.round((new Date(last)-new Date(first))/6048e5)+1));
 const wk=[...Array(n)].map((_,i)=>add(last,-7*(n-1-i))).map(ws=>({ws,v:gWeek(g,ws),p:gPausedIn(g,ws)}));

 const logsAll=GLOGS.filter(l=>l.gid===g.id).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0)),logs=logsAll.slice(0,s.more?60:8);
 return `<div class="shead"><span class="gemo lg">${esc(g.emoji)}</span><h3 style="flex:1">${esc(g.name)}<small class="small" style="display:block;font-weight:500">${esc(m.name)} · ${gAmt(g,g.target)}${gEach(g)} a week</small></h3>${adm&&g.status!=='ended'?`<button class="iconbtn ed" data-a="goaledit" data-id="${g.id}" aria-label="Edit this goal">${icon('edit')}</button>`:''}<button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${gPaused(g)?`<div class="banner">${icon('pause')}<span>Paused${g.until?` until ${md(g.until)}`:''}. Weeks while paused don’t count, so the streak is safe.</span></div>`:''}
 <div class="gtot"><div><b>${gLifetime(g)}</b><span>since ${gSince(g)}</span></div><div><b>${gBest(g)} wk</b><span>best streak</span></div><div><b>${wk.filter(w=>w.v>=g.target).length}</b><span>weeks hit</span></div></div>
 ${(()=>{const M=gMiles(g),chip=(on,t,nx)=>`<span class="gmile ${on?'on':nx?'next':''}" style="--c:${m.color}">${on?'🏅':nx?'🎯':'○'} ${t}</span>`;let nx1=true,nx2=true;
  const lastS=M.str.filter(x=>x.on).at(-1),lastT=M.tot.filter(x=>x.on).at(-1),latest=lastS?`${lastS.n}-week streak`:lastT?gMileLabel(g,lastT.n):'',cb=latest?cheerBar('goal',`${g.id}:${latest}`,g.who):'';
  return `<div class="sh" style="margin-top:4px"><h2>Milestones</h2><span class="meta">${gMilesEarned(g)} earned</span></div>${cb?`<div class="gcheer"><span class="small">Latest: <b>${esc(latest)}</b></span>${cb}</div>`:''}<div class="gmiles">${M.tot.map(x=>{const n=!x.on&&nx1;if(n)nx1=false;return chip(x.on,gMileLabel(g,x.n),n)}).join('')}</div>
  <div class="gmiles" style="margin-top:6px">${M.str.map(x=>{const n=!x.on&&nx2;if(n)nx2=false;return chip(x.on,`${x.n}-week streak`,n)}).join('')}</div>`})()}
 ${ended?`<div class="banner">${icon('check')}<span>This goal ended ${md(g.ended)}. Everything ${esc(m.name)} did is kept here.</span></div>`:''}
 ${can&&!gPaused(g)&&!ended?`<div class="card glog">${s.timed?`<div class="banner gtimed">⏱<span>Timed: <b>${plural(s.timed,'minute')}</b>. Add a note if you like, then tap Log it.</span></div>`:''}<div class="glogrow"><div class="field" style="max-width:130px"><label for="g-amt">How many ${u.many}</label><input id="g-amt" type="number" inputmode="numeric" min="1" data-g="amt" value="${s.amt||''}" placeholder="${u.quick[0]}"></div>
  <div class="field"><label>When</label><div class="seg"><button class="${s.day!=='y'?'on':''}" data-a="goalday" data-id="t">Today</button><button class="${s.day==='y'?'on':''}" data-a="goalday" data-id="y">Yesterday</button></div></div></div>
  <div class="field"><label for="g-note">${esc(g.ask||'Anything to remember? (optional)')}${g.ask?' <span class="small">(optional)</span>':''}</label><input id="g-note" data-g="note" value="${esc(s.note||'')}" maxlength="140" placeholder="${g.unit==='min'&&/read/i.test(g.name)?'e.g. Finished chapter 6 of Wonder':'A few words'}"></div>
  <button class="btn pri" style="width:100%" data-a="goallog">Log it</button>${adm&&me!==g.who?`<p class="small" style="margin:8px 0 0">You’re logging for ${esc(m.name)}. Handy for younger kids.</p>`:''}</div>`:''}
 <div class="sh"><h2>Week by week</h2><span class="meta">✓ = goal met</span></div>
 <div class="card gmonths">${gByMonth(wk).map(([ym,ws])=>`<div class="gmo"><span class="gmo-l">${new Date(ym+'-15T12:00').toLocaleDateString('en-US',{month:'short'})}</span><div class="gmo-w">${ws.map(w=>`<span class="gwk ${w.ws===cws?'now':''}" title="Week of ${md(w.ws)}: ${gAmt(g,w.v)}">${ring(w.p?0:Math.min(1,w.v/g.target),30,4,m.color,`<i>${w.p?'⏸':w.v>=g.target?'✓':''}</i>`)}</span>`).join('')}</div><span class="gmo-t">${gMonthTotal(g,ws)}</span></div>`).join('')}</div>
  <div class="sh"><h2>Recent</h2>${logsAll.some(l=>l.note)?`<span class="meta">${plural(logsAll.filter(l=>l.note).length,'note')}</span>`:''}</div>${logs.length?`<div class="list">${logs.map(l=>`<div class="row glrow" style="--c:${m.color}"><div class="rbody"><div class="rname">+${gAmt(g,l.amt)} <span class="small">· ${l.date===TODAY?'Today':l.date===add(TODAY,-1)?'Yesterday':md(l.date)}${l.by&&l.by!==g.who?` · logged by ${esc(mem(l.by)?.name||'')}`:''}</span></div>${l.note?`<div class="rmeta gnote">“${esc(l.note)}”</div>`:''}${gReact(l,g)}</div>${can&&!ended&&l.date>=add(TODAY,-7)?`<button class="iconbtn" data-a="goalunlog" data-id="${l.id}" aria-label="Remove this entry">${icon('x')}</button>`:''}</div>`).join('')}</div>${logsAll.length>logs.length?`<button class="btn" style="width:100%;margin-top:8px" data-a="goalmore">Show earlier</button>`:''}`:'<div class="small">Nothing logged yet.</div>'}
 ${adm&&!ended?`<div class="sfoot"><button class="btn" data-a="goaledit" data-id="${g.id}">Change goal</button>${gPaused(g)?`<button class="btn" data-a="goalresume" data-id="${g.id}">Resume</button>`:`<button class="btn" data-a="goalpause" data-id="${g.id}">Pause (off-season)</button>`}<span style="flex:1"></span><button class="btn danger" data-a="goaldel" data-id="${g.id}">${gLogs(g).length?(s.del?'Tap again to end it':'End goal'):(s.del?'Tap again to delete it':'Delete goal')}</button></div>`:''}`}

/* a finish goal's sheet: progress toward the finish line, the steps or a log, and what's been done */
function sGoalFin(){const s=state.sheet,g=GOALS.find(x=>x.id===s.id),m=mem(g.who),me=state.me,adm=me&&isAdmin(me),can=adm||me===g.who,u=gU(g),have=gHave(g),ended=g.status==='ended',live=g.status==='active',late=!ended&&g.due<TODAY;
 const logsAll=GLOGS.filter(l=>l.gid===g.id).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0)),logs=logsAll.slice(0,s.more?60:8);
 const left=gDays(TODAY,g.due);
 return `<div class="shead"><span class="gemo lg">${esc(g.emoji)}</span><h3 style="flex:1">${esc(g.name)}<small class="small" style="display:block;font-weight:500">${esc(m.name)} · ${gTerms(g)}</small></h3>${adm&&!ended?`<button class="iconbtn ed" data-a="goaledit" data-id="${g.id}" aria-label="Edit this goal">${icon('edit')}</button>`:''}<button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${gPaused(g)?`<div class="banner">${icon('pause')}<span>Paused${g.until?` until ${md(g.until)}`:''}.</span></div>`:''}
 ${g.done?`<div class="banner gdone">🏁<span><b>Finished ${md(g.done)}</b>${g.done<=g.due?' · right on time':` · the finish date was ${md(g.due)}`}</span>${adm||(me===g.who&&g.done>=add(TODAY,-7))?`<button class="btn sm" data-a="goalreopen" data-id="${g.id}">Not done? Reopen</button>`:''}</div>${cheerBar('goal',`${g.id}:finished`,g.who)}`:ended?`<div class="banner">${icon('check')}<span>This goal ended ${md(g.ended)}. Everything ${esc(m.name)} did is kept here.</span></div>`:''}
 <div class="gtot"><div><b>${have.toLocaleString()} of ${g.target.toLocaleString()}</b><span>${g.unit==='step'?'steps':u.many}</span></div><div><b>${g.done?'🏁':left>=0?left:Math.abs(left)}</b><span>${g.done?'finished':left>0?'days left':left===0?'due today':'days past the date'}</span></div><div><b>${md(g.created||g.start)}</b><span>started</span></div></div>
 <div class="gfbar"><i style="width:${Math.min(100,have/g.target*100)}%;background:${m.color}"></i></div>
 ${live?`<div class="banner gpace ${late?'late':''}">${icon('cal')}<span>${gPaceText(g,have)}</span>${late&&adm?`<button class="btn sm" data-a="goaledit" data-id="${g.id}">Move the date</button>`:''}</div>`:''}
 ${g.unit==='step'?`<div class="sh"><h2>Steps</h2><span class="meta">${have} of ${g.target} done</span></div><div class="gstepl">${(g.steps||[]).map((x,i)=>`<button class="gstep ${x.d?'on':''}" data-a="goalstep" data-id="${g.id}" data-n="${i}" data-on="${x.d?0:1}" ${can&&live?'':'disabled'} style="--c:${m.color}"><span class="gck">${x.d?icon('check'):''}</span><span class="gst-t">${esc(x.t)}</span>${x.d?`<small>${md(x.d)}</small>`:''}</button>`).join('')}</div>`:''}
 ${can&&live&&g.unit!=='step'?`<div class="card glog">${s.timed?`<div class="banner gtimed">⏱<span>Timed: <b>${plural(s.timed,'minute')}</b>. Add a note if you like, then tap Log it.</span></div>`:''}<div class="glogrow">${gBook(g)?`<div class="field" style="max-width:170px"><label for="g-amt">${g.unit==='page'?'What page are you on?':'What chapter did you finish?'}</label><input id="g-amt" type="number" inputmode="numeric" min="${have+1}" data-g="at" value="${s.at||''}" placeholder="${have+(g.unit==='page'?10:1)}"><span class="small">${have?`Last time: ${g.unit==='page'?'page':'chapter'} ${have}`:`Starting from the beginning`}</span></div>`:`<div class="field" style="max-width:130px"><label for="g-amt">How many ${u.many}</label><input id="g-amt" type="number" inputmode="numeric" min="1" data-g="amt" value="${s.amt||''}" placeholder="${u.quick[0]}"></div>`}
  <div class="field"><label>When</label><div class="seg"><button class="${s.day!=='y'?'on':''}" data-a="goalday" data-id="t">Today</button><button class="${s.day==='y'?'on':''}" data-a="goalday" data-id="y">Yesterday</button></div></div></div>
  <div class="field"><label for="g-note">${esc(g.ask||'Anything to remember? (optional)')}${g.ask?' <span class="small">(optional)</span>':''}</label><input id="g-note" data-g="note" value="${esc(s.note||'')}" maxlength="140" placeholder="${g.unit==='min'&&/read/i.test(g.name)?'e.g. Finished chapter 6 of Wonder':'A few words'}"></div>
  <button class="btn pri" style="width:100%" data-a="goallog">Log it</button>${adm&&me!==g.who?`<p class="small" style="margin:8px 0 0">You’re logging for ${esc(m.name)}. Handy for younger kids.</p>`:''}</div>`:''}
  <div class="sh"><h2>Recent</h2>${logsAll.some(l=>l.note)?`<span class="meta">${plural(logsAll.filter(l=>l.note).length,'note')}</span>`:''}</div>${logs.length?`<div class="list">${logs.map(l=>`<div class="row glrow" style="--c:${m.color}"><div class="rbody"><div class="rname">+${gAmt(g,l.amt)} <span class="small">· ${l.date===TODAY?'Today':l.date===add(TODAY,-1)?'Yesterday':md(l.date)}${l.by&&l.by!==g.who?` · logged by ${esc(mem(l.by)?.name||'')}`:''}</span></div>${l.note?`<div class="rmeta gnote">“${esc(l.note)}”</div>`:''}${gReact(l,g)}</div>${can&&!ended&&l.date>=add(TODAY,-7)?`<button class="iconbtn" data-a="goalunlog" data-id="${l.id}" aria-label="Remove this entry">${icon('x')}</button>`:''}</div>`).join('')}</div>${logsAll.length>logs.length?`<button class="btn" style="width:100%;margin-top:8px" data-a="goalmore">Show earlier</button>`:''}`:'<div class="small">Nothing logged yet.</div>'}
 ${adm&&!ended?`<div class="sfoot"><button class="btn" data-a="goaledit" data-id="${g.id}">Change goal</button>${gPaused(g)?`<button class="btn" data-a="goalresume" data-id="${g.id}">Resume</button>`:`<button class="btn" data-a="goalpause" data-id="${g.id}">Pause for now</button>`}<span style="flex:1"></span><button class="btn danger" data-a="goaldel" data-id="${g.id}">${gLogs(g).length?(s.del?'Tap again to end it':'End goal'):(s.del?'Tap again to delete it':'Delete goal')}</button></div>`:''}`}

/* ---------- add / suggest / change a goal ---------- */
function sGoalEdit(){const s=state.sheet,d=s.d,m=mem(d.who),adm=state.me&&isAdmin(state.me),isNew=!d.id,u=GUNIT[d.unit]||GUNIT.min,count=goalsOf(d.who).filter(g=>g.status==='active'&&g.id!==d.id).length;
 if(gFin(d)){const g=GOALS.find(x=>x.id===d.id),moved=g&&gHave(g)>0;
  return `<div class="shead"><h3 style="flex:1">${g&&g.status==='pending'?'Change it first':'Change goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
  <div class="frow"><div class="field" style="max-width:70px"><label>Emoji</label><span class="gemo lg" style="display:block;text-align:center">${esc(d.emoji)}</span></div>
   <div class="field"><label for="ge-name">Goal</label><input id="ge-name" data-ge="name" value="${esc(d.name)}" maxlength="40"></div></div>
  <div class="field"><label for="ge-due">Finish by</label><input id="ge-due" type="date" data-ge="due" min="${d.due&&d.due<TODAY?d.due:TODAY}" value="${d.due||''}"><div class="chips" style="margin-top:6px">${[[7,'+1 week'],[14,'+2 weeks'],[30,'+1 month']].map(([n,l])=>`<button class="chip" data-a="gedue" data-id="${n}">${l}</button>`).join('')}</div></div>
  ${d.unit==='step'?`<div class="field"><label>Steps</label>${gStepsEditor(d.steps,'ge')}</div>`
   :`<div class="glogrow"><div class="field" style="max-width:120px"><label for="ge-t">To finish</label><input id="ge-t" data-ge="target" type="number" inputmode="numeric" min="1" value="${d.target||''}"></div>
    <div class="field"><label>Of</label>${moved?`<div class="small" style="padding-top:10px">${GUNIT[d.unit].many}</div>`:`<div class="seg">${gUnitsFor(d).map(k=>`<button class="${d.unit===k?'on':''}" data-a="geunit" data-id="${k}">${GUNIT[k].many[0].toUpperCase()+GUNIT[k].many.slice(1)}</button>`).join('')}</div>`}</div></div>`}
  ${d.unit==='session'?gSnameChips(d,'gesname'):''}
  <details class="gemo-pick"><summary>Change emoji</summary>${emojiGrid(d.emoji,'goalemo')}</details>
  <div class="field"><label for="ge-ask">Question when logging (optional)</label><input id="ge-ask" data-ge="ask" value="${esc(d.ask||'')}" maxlength="60" placeholder="e.g. What happened in this part?"></div>
  <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="goalsave">${g&&g.status==='pending'?'Say yes':'Save'}</button></div>`}
 return `<div class="shead"><h3 style="flex:1">${isNew?(adm?`New goal for ${esc(m.name)}`:'Suggest a goal'):'Change goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 
 <div class="frow"><div class="field" style="max-width:70px"><label>Emoji</label><span class="gemo lg" style="display:block;text-align:center">${esc(d.emoji)}</span></div>
  <div class="field"><label for="ge-name">Goal</label><input id="ge-name" data-ge="name" value="${esc(d.name)}" maxlength="40" placeholder="e.g. Read, Practice guitar, Learn about space"></div></div>
 <div class="field"><label>Count it in</label><div class="seg">${Object.entries(GUNIT).map(([k,x])=>`<button class="${d.unit===k?'on':''}" data-a="goalunit" data-id="${k}">${x.many[0].toUpperCase()+x.many.slice(1)}</button>`).join('')}</div></div>
 <div class="frow"><div class="field" style="max-width:200px"><label for="ge-t">${u.many[0].toUpperCase()+u.many.slice(1)} each week</label><input id="ge-t" data-ge="target" type="number" inputmode="numeric" min="1" value="${d.target||''}"></div>
 ${d.unit==='session'?gSnameChips(d,'gesname'):''}
 ${d.unit==='session'?`<div class="field"><label for="ge-s">Each ${esc(d.sname||'session')} is at least</label><select id="ge-s" data-ge="smin"><option value="">Any length</option>${[10,15,20,30,45,60,90].map(n=>`<option value="${n}" ${+d.smin===n?'selected':''}>${n} minutes</option>`).join('')}</select></div>`:''}</div>
 <details class="gemo-pick"><summary>Change emoji</summary>${emojiGrid(d.emoji,'goalemo')}</details>
 <div class="field"><label for="ge-ask">Question when logging (optional)</label><input id="ge-ask" data-ge="ask" value="${esc(d.ask||'')}" maxlength="60" placeholder="e.g. What did you learn?"></div>
 ${count>=GMAX?`<div class="banner">${icon('alert')}<span>${esc(m.name)} already has ${count} goals. Two or three tends to work best; more can start to feel like homework.</span></div>`:''}
 ${!adm?`<p class="small">A parent will see your idea and can say yes, change it, or talk about it with you.</p>`:''}
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="goalsave">${isNew?(adm?'Add goal':'Send to a parent'):'Save'}</button></div>`}

/* Step by step, in kid language: what kind → which one + emoji → how much → (kids) why → send. Parents use the same steps to add one. */
function sGoalWiz(){const s=state.sheet,d=s.d,m=mem(d.who),adm=state.me&&isAdmin(state.me),self=d.who===state.me,fin=d.mode==='finish',KL=fin?FKINDS:GKINDS,K=KL.find(x=>x.k===d.kind),u=GUNIT[d.unit]||GUNIT.min,last=adm?4:5;
 const top=`<div class="shead"><h3 style="flex:1">${adm&&!self?`New goal for ${esc(m.name)}`:'New goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="gsteps">${[...Array(last)].map((_,i)=>`<i class="${i<s.step?'on':''}"></i>`).join('')}</div>`;
 const nav=(ok,label)=>`<div class="sfoot">${s.step>1?`<button class="btn" data-a="gwback">Back</button>`:''}<span style="flex:1"></span><button class="btn pri" data-a="${s.step===last?'gwsend':'gwnext'}" ${ok?'':'disabled'}>${label||'Next'}</button></div>`;
 if(s.step===1)return top+`<h2 class="gw-q">${adm&&!self?`What kind of goal for ${esc(m.name)}?`:'What kind of goal?'}</h2><div class="gkinds gmodes">
  <button class="gkind ${s.pickedMode&&!fin?'on':''}" data-a="gwmode" data-id="week"><span>🔁</span><b>Every week</b><small>Keep at something, like reading 2 hours a week or practicing 3 times</small></button>
  <button class="gkind ${s.pickedMode&&fin?'on':''}" data-a="gwmode" data-id="finish"><span>🏁</span><b>Finish something</b><small>Get one thing done by a date, like a book, a class or a project</small></button></div>`;
 if(s.step===2)return top+`<h2 class="gw-q">${fin?(adm&&!self?`What should ${esc(m.name)} finish?`:'What do you want to finish?'):(adm&&!self?`What should ${esc(m.name)} work on?`:'What do you want to get better at?')}</h2><div class="gkinds">${KL.map(x=>`<button class="gkind ${d.kind===x.k?'on':''}" data-a="gwkind" data-id="${x.k}"><span>${x.e}</span><b>${x.t}</b></button>`).join('')}</div>${nav(!!d.kind)}`;
 if(s.step===3)return top+`<h2 class="gw-q">${K.q||`Name it and pick an emoji`}</h2>
  ${K.q?`<div class="field"><input data-gw="what" value="${esc(d.what||'')}" maxlength="30" placeholder="${esc(K.ph||'')}" style="font-size:18px" autofocus></div>`:''}
  <div class="field"><label for="gw-name">Goal name <span class="small">(change it if you like)</span></label><div class="gprev"><span class="gemo lg">${esc(d.emoji)}</span><input id="gw-name" data-gw="name" value="${esc(d.name)}" maxlength="40" style="font-weight:700"></div></div>
  <div class="small" style="margin-bottom:6px">Pick an emoji</div>${emojiGroups(d.emoji,'gwemo',d.kind)}${nav(String(d.name||'').trim()&&(!K.q||String(d.what||'').trim()||d.named))}`;
 if(s.step===4&&!fin){const labels=['A little','Some','A lot'];return top+`<h2 class="gw-q">How much each week?</h2>
  <div class="gpre">${(d.unit===K.unit?K.pre:{min:[60,120,180],session:[2,3,5],page:[50,100,200]}[d.unit]).map((n,i)=>`<button class="gkind ${+d.target===n?'on':''}" data-a="gwpre" data-id="${n}"><b>${labels[i]}</b><span class="small">${gAmt(d,n)}</span></button>`).join('')}</div>
  <div class="glogrow" style="margin-top:12px"><div class="field" style="max-width:120px"><label for="gw-t">Or exactly</label><input id="gw-t" type="number" inputmode="numeric" min="1" data-gw="target" value="${d.target||''}"></div>
  <div class="field"><label>Count it in</label><div class="seg"><button class="${d.unit==='min'?'on':''}" data-a="gwunit" data-id="min">Minutes</button><button class="${d.unit==='session'?'on':''}" data-a="gwunit" data-id="session">Sessions</button></div></div></div>
  ${d.unit==='session'?gSnameChips(d,'gwsname'):''}
  ${d.unit==='session'?`<div class="field"><label>A ${esc(d.sname||'session')} is at least</label><div class="chips">${[10,15,20,30,45,60].map(n=>`<button class="chip ${+d.smin===n?'on':''}" data-a="gwsmin" data-id="${n}">${n} min</button>`).join('')}<button class="chip ${!d.smin?'on':''}" data-a="gwsmin" data-id="0">Any</button></div></div>`:''}
  ${nav(+d.target>0,adm?'Add goal':'Next')}`}

 if(s.step===4&&fin){const steps=d.unit==='step';
  return top+`<h2 class="gw-q">How will ${adm?'you':'you'} know it’s done?</h2>
  <div class="field"><label for="gw-due">Finish by</label><input id="gw-due" type="date" min="${TODAY}" data-gw="due" value="${d.due||''}"><div class="chips" style="margin-top:6px">${[[14,'2 weeks'],[30,'1 month'],[60,'2 months'],[90,'3 months']].map(([n,l])=>`<button class="chip ${d.due===add(TODAY,n)?'on':''}" data-a="gwdue" data-id="${n}">${l}</button>`).join('')}</div></div>
  <div class="field"><label>Track it by</label><div class="seg"><button class="${steps?'on':''}" data-a="gwtrack" data-id="step">Steps to check off</button><button class="${!steps?'on':''}" data-a="gwtrack" data-id="count">A number</button></div></div>
  ${steps?gStepsEditor(d.steps,'gw'):`<div class="glogrow"><div class="field" style="max-width:120px"><label for="gw-t">How many</label><input id="gw-t" type="number" inputmode="numeric" min="1" data-gw="target" value="${d.target||''}"></div>
   <div class="field"><label>Of</label><div class="seg">${gUnitsFor(d).map(k=>`<button class="${d.unit===k?'on':''}" data-a="gwunit" data-id="${k}">${GUNIT[k].many[0].toUpperCase()+GUNIT[k].many.slice(1)}</button>`).join('')}</div></div></div>
   ${d.unit==='session'?gSnameChips(d,'gwsname'):''}<p class="small">${d.unit==='session'?'Like 10 swim classes or 12 practices.':d.unit==='page'?'The number of pages in the book.':d.unit==='chapter'?'The number of chapters in the book.':'Total minutes it takes.'}</p>`}
  ${d.due&&(steps?d.steps.filter(x=>x.t.trim()).length:+d.target)?`<div class="banner gpace">${icon('cal')}<span>${gPaceText({...d,steps:d.steps.filter(x=>x.t.trim()),target:steps?d.steps.filter(x=>x.t.trim()).length:+d.target},0)}</span></div>`:''}
  ${nav(gwFinishOk(d),adm?'Add goal':'Next')}`}
 return top+`<h2 class="gw-q">Why do you want to do this?</h2><p class="small" style="margin-top:-6px">Optional. Your parents will see it.</p>
  <div class="field"><textarea data-gw="why" maxlength="140" rows="3" placeholder="e.g. I want to make the team next year">${esc(d.why||'')}</textarea></div>
  <div class="card goal pend" style="margin-top:6px"><span class="gemo">${esc(d.emoji)}</span><div class="gbody"><b>${esc(d.name)}</b><span class="small">${gTerms(d)}</span></div></div>
  ${goalsOf(d.who).filter(g=>g.status==='active').length>=GMAX?`<div class="banner" style="margin-top:10px">${icon('alert')}<span>You already have ${GMAX} goals. A parent might suggest swapping one.</span></div>`:''}
  ${nav(true,'Send to a parent')}`}
/* a finish goal just got done: celebrate big; otherwise a quick toast */
function gFinCheer(id,msg){const g=GOALS.find(x=>x.id===id);if(g&&g.done){toast(`🏁 ${esc(g.name)}: finished!`);celebrate(mem(g.who).color);setTimeout(()=>celebrate(mem(g.who).color),600)}else toast(msg)}
/* a parent's cheer on an entry: parents tap one (tap again to take it back); kids see what came back */
const GREACT=['❤️','🎉','👏'];
function gReact(l,g){const me=state.me,adm=me&&isAdmin(me),who=l.rby&&mem(l.rby);
 if((adm||mem(g.who).role==='admin')&&me&&me!==g.who)return `<div class="greact">${GREACT.map(e=>`<button class="${l.react===e?'on':''}" data-a="greact" data-id="${l.id}" data-e="${e}" aria-label="React ${e}" aria-pressed="${l.react===e}">${e}</button>`).join('')}</div>`;
 return l.react?`<div class="greact got">${l.react} <span class="small">from ${esc(who?who.name:'a parent')}</span></div>`:''}
/* before = gMiles(g) from just before logging; cheer for whatever is newly earned */
function gMileCheer(g,before){const M=gMiles(g),t=M.tot.filter((x,i)=>x.on&&!before.tot[i].on).at(-1),s=M.str.filter((x,i)=>x.on&&!before.str[i].on).at(-1);if(!t&&!s)return false;
 toast(`🏅 New milestone: ${t?gMileLabel(g,t.n):`${s.n}-week streak`} of ${esc(g.name.toLowerCase())}!`);celebrate(mem(g.who).color);return true}
Object.assign(A,{
 achaddg:()=>{state.bdgSide='goals';A.bdgadd()},
 goalwiz:d=>{state.sheet={type:'goalwiz',enter:true,step:1,d:{who:d.id,mode:'week',kind:'',emoji:'🌱',name:'',unit:'min',target:0,smin:0,ask:'',why:'',due:add(TODAY,30),steps:[]}};renderLayer()},
 gwmode:d=>{const s=state.sheet;if(s.d.mode!==d.id)Object.assign(s.d,{kind:'',name:'',what:'',named:false});s.d.mode=d.id;s.pickedMode=true;s.step=2;renderLayer()},
 gwdue:d=>{state.sheet.d.due=add(TODAY,+d.id);renderLayer()},
 gwtrack:d=>{const x=state.sheet.d,K=FKINDS.find(k=>k.k===x.kind);if(d.id==='step'){x.unit='step';if(!x.steps.length)x.steps=((K&&K.steps&&K.steps.length?K.steps:['','','']).map(t=>({t})))}else{x.unit=K&&K.unit!=='step'?K.unit:'session';x.target=K&&K.amt&&K.unit===x.unit?K.amt:x.unit==='page'?200:x.unit==='min'?600:10}renderLayer()},
 gstadd:()=>{const s=state.sheet,L=s.type==='goalwiz'?s.d.steps:s.d.steps;L.push({t:''});renderLayer();setTimeout(()=>{const i=[...document.querySelectorAll('[data-gst]')].at(-1);if(i)i.focus()},30)},
 gstdel:d=>{state.sheet.d.steps.splice(+d.id,1);renderLayer()},
 gwkind:d=>{const s=state.sheet,fin=s.d.mode==='finish',K=(fin?FKINDS:GKINDS).find(x=>x.k===d.id);
  Object.assign(s.d,{sname:K.sname||'',kind:K.k,emoji:K.e,unit:K.unit,target:fin?(K.amt||0):K.pre[1],smin:K.smin||0,ask:K.ask,what:'',named:false,name:K.name(''),steps:fin&&K.unit==='step'?(K.steps.length?K.steps:['','','']).map(t=>({t})):[]});s.step=3;renderLayer()},
 gwemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 gwpre:d=>{state.sheet.d.target=+d.id;renderLayer()},
 gwunit:d=>{const x=state.sheet.d;x.unit=d.id;if(x.mode==='finish'){x.target={page:200,chapter:20,session:10,min:600}[d.id];x.smin=0;return renderLayer()}const K=GKINDS.find(k=>k.k===x.kind);x.target=K&&K.unit===d.id?K.pre[1]:d.id==='min'?120:3;x.smin=d.id==='session'?(x.smin||20):0;renderLayer()},
 gwsmin:d=>{state.sheet.d.smin=+d.id;renderLayer()},
 gwnext:()=>{state.sheet.step++;renderLayer()},
 gwback:()=>{state.sheet.step--;renderLayer()},
 gwsend:async()=>{const d=state.sheet.d,adm=isAdmin(state.me);
  const fin=d.mode==='finish',steps=d.steps.map(x=>x.t.trim()).filter(Boolean);
  if(await act('goal_save',{goal:{who:d.who,mode:d.mode,kind:d.kind,name:d.name.trim(),emoji:d.emoji,unit:d.unit,target:fin&&d.unit==='step'?steps.length:+d.target,smin:d.unit==='session'?+d.smin||0:0,sname:d.unit==='session'?d.sname||'':'',ask:d.ask,why:adm?'':d.why,due:fin?d.due:null,steps:fin&&d.unit==='step'?steps:[]}})){state.sheet=null;renderLayer();render();toast(adm?`Goal added. ${esc(mem(d.who).name)} gets a note.`:'Sent! A parent will take a look.')}},
 goalemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 goalnote:d=>{const g=(GOALS||[]).find(x=>x.id===d.id);if(!g)return;if(g.status==='pending'&&isAdmin(state.me)){A.atab({id:'overview'});return}
  state.tab='family';state.member=g.who;render();scrollTo(0,0);if(g.status!=='removed')A.goalopen({id:g.id})},
 goalopen:d=>{state.sheet={type:'goal',id:d.id,enter:true,day:'t'};renderLayer()},
 goalq:async d=>{const g=GOALS.find(x=>x.id===d.id),n=+d.n,before=gMiles(g);
  if(gFin(g)){if(await act('goal_log',{gid:g.id,amt:n,date:TODAY}))gFinCheer(g.id,`+${gAmt(g,n)}`);return}if(await act('goal_log',{gid:g.id,amt:n,date:TODAY})){if(gMileCheer(GOALS.find(x=>x.id===g.id),before))return;const met=gWeek(g,monday(TODAY))>=g.target,was=gWeek(g,monday(TODAY))-n>=g.target;
  toast(met&&!was?`🎉 ${esc(g.name)}: goal met for the week!`:`+${gAmt(g,n)} ${esc(g.name.toLowerCase())}`);if(met&&!was)celebrate(mem(g.who).color)}},
 goalstep:async d=>{const on=d.on==='1';if(await act('goal_step',{gid:d.id,i:+d.n,on})){renderLayer();if(on)gFinCheer(d.id,'Checked off');else toast('Unchecked')}},
 goalreopen:async d=>{if(await act('goal_reopen',{gid:d.id})){renderLayer();render();toast('Reopened. Keep going!')}},
 gtstart:d=>{gTimerSet(d.id,Date.now());render();toast('Timer started. Tap Done when you finish.')},
 gtstop:d=>{if(state.gtStop!==d.id){state.gtStop=d.id;render();setTimeout(()=>{if(state.gtStop===d.id){state.gtStop=null;render()}},4000);return}state.gtStop=null;gTimerSet(d.id,null);render();toast('Timer cancelled')},
 gtdone:d=>{const t0=gTimers()[d.id];if(!t0)return;const mins=Math.max(1,Math.min(240,Math.round((Date.now()-t0)/60000)));gTimerSet(d.id,null);render();
  state.sheet={type:'goal',id:d.id,enter:true,day:'t',amt:String(mins),timed:mins};renderLayer();setTimeout(()=>{const i=document.getElementById('g-note');if(i){i.scrollIntoView({block:'center'});i.focus()}},320)},
 greact:d=>{const l=GLOGS.find(x=>x.id===d.id);if(!l)return;const was=[l.react,l.rby],e=l.react===d.e?null:d.e;l.react=e;l.rby=e?state.me:null;renderLayer(); // instant; saved in the background
  api('action',{type:'goal_react',id:d.id,emoji:e},{quiet:true}).then(()=>renderLayer()).catch(err=>{[l.react,l.rby]=was;renderLayer();toast(esc(err.message))})},
 goallogopen:d=>{state.sheet={type:'goal',id:d.id,enter:true,day:'t'};renderLayer();setTimeout(()=>{const i=document.getElementById('g-amt');if(i){i.scrollIntoView({block:'center'});i.focus()}},320)},
 goalmore:()=>{state.sheet.more=true;renderLayer()},
 goalday:d=>{state.sheet.day=d.id;renderLayer()},
 goallog:async()=>{const s=state.sheet,g=GOALS.find(x=>x.id===s.id),n=Math.round(+s.amt||gU(g).quick[0]);if(!(n>0)&&!gBook(g))return toast('Enter how many');
  if(gFin(g)){let amt=n;if(gBook(g)){const at=Math.round(+s.at),have=gHave(g),w=g.unit==='page'?'page':'chapter';if(!(at>0))return toast(`Enter the ${w} you’re on`);if(at<=have)return toast(`You were already on ${w} ${have}. Enter a later ${w}.`);amt=at-have}
   if(await act('goal_log',{gid:g.id,amt,note:s.note||'',date:s.day==='y'?add(TODAY,-1):TODAY})){s.amt='';s.timed=0;s.at='';s.note='';renderLayer();gFinCheer(g.id,gBook(g)?`+${gAmt(g,amt)}. Nice reading!`:'Logged')}return}
  const was=gWeek(g,monday(TODAY))>=g.target,before=gMiles(g);if(await act('goal_log',{gid:g.id,amt:n,note:s.note||'',date:s.day==='y'?add(TODAY,-1):TODAY})){s.amt='';s.timed=0;s.note='';renderLayer();if(gMileCheer(GOALS.find(x=>x.id===g.id),before))return;
   const met=gWeek(g,monday(TODAY))>=g.target;toast(met&&!was?`🎉 Goal met for the week!`:'Logged');if(met&&!was)celebrate(mem(g.who).color)}},
 goalunlog:async d=>{if(await act('goal_unlog',{id:d.id})){renderLayer();toast('Removed')}},
 goaladd:d=>A.goalwiz(d),
 goaledit:d=>{const g=GOALS.find(x=>x.id===d.id);state.sheet={type:'goaledit',enter:true,d:{...g,steps:(g.steps||[]).map(x=>({...x}))}};renderLayer()},
 goalunit:d=>{const s=state.sheet.d;s.unit=d.id;s.target={min:60,session:3,page:100}[d.id];renderLayer()},
 gwsname:d=>{state.sheet.d.sname=d.id==='session'?'':d.id;renderLayer()},
 gesname:d=>{state.sheet.d.sname=d.id==='session'?'':d.id;renderLayer()},
 gedue:d=>{const x=state.sheet.d;x.due=add(x.due&&x.due>TODAY?x.due:TODAY,+d.id);renderLayer()},
 geunit:d=>{state.sheet.d.unit=d.id;renderLayer()},
 goalsave:async()=>{const d=state.sheet.d;if(!d.name.trim())return toast('Give the goal a name');if(gFin(d)){if(!d.due)return toast('Pick a finish date');if(d.unit==='step'&&!d.steps.some(x=>x.t.trim()))return toast('Add at least one step')}
  else if(!(+d.target>0))return toast('Enter a weekly amount');
  const adm=isAdmin(state.me);if(await act('goal_save',{goal:{...d,steps:gFin(d)&&d.unit==='step'?d.steps.map(x=>x.t.trim()).filter(Boolean):[]}})){state.sheet=null;renderLayer();render();toast(d.id?'Goal updated':adm?'Goal added':'Sent. A parent will take a look.')}},
 goalok:async d=>{if(await act('goal_decide',{gid:d.id,ok:true}))toast('Goal added. They’ll get a note.')},
 goalno:async d=>{if(await act('goal_decide',{gid:d.id,ok:false}))toast('Okay. They’ll get a kind note to talk about it.')},
 goalpause:async d=>{if(await act('goal_pause',{gid:d.id,until:add(TODAY,90)})){renderLayer();toast('Paused. The streak is safe.')}},
 goalresume:async d=>{if(await act('goal_pause',{gid:d.id,until:null})){renderLayer();toast('Resumed')}},
 goaldel:async d=>{const s=state.sheet;if(!s.del){s.del=true;renderLayer();return}const gone=!gLogs(GOALS.find(x=>x.id===d.id)).length;if(await act('goal_remove',{gid:d.id})){state.sheet=null;renderLayer();render();toast(gone?'Goal deleted':'Goal ended. It’s kept under Past goals.')}},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||!el.dataset)return;
 if(s.type==='goalwiz'&&el.dataset.gw){const k=el.dataset.gw;s.d[k]=k==='target'?el.value.replace(/[^0-9]/g,''):el.value;
  if(k==='name')s.d.named=true;
  if(k==='what'){const K=(s.d.mode==='finish'?FKINDS:GKINDS).find(x=>x.k===s.d.kind);if(!s.d.named){s.d.name=K.name(el.value.trim());const n=document.getElementById('gw-name');if(n)n.value=s.d.name}}
  if(k==='what'||k==='name'){const b=document.querySelector('.sheet [data-a=gwnext]');if(b)b.disabled=!(String(s.d.name||'').trim()&&(String(s.d.what||'').trim()||s.d.named))}
  if(k==='due'){const b=document.querySelector('.sheet [data-a=gwnext],.sheet [data-a=gwsend]');if(b)b.disabled=!gwFinishOk(s.d);document.querySelectorAll('[data-a=gwdue]').forEach(x=>x.classList.toggle('on',add(TODAY,+x.dataset.id)===s.d.due))}
  if(k==='target'){const b=document.querySelector('.sheet [data-a=gwnext],.sheet [data-a=gwsend]');if(b)b.disabled=s.d.mode==='finish'?!gwFinishOk(s.d):!(+s.d.target>0);document.querySelectorAll('.gpre .gkind').forEach(x=>x.classList.toggle('on',+x.dataset.id===+s.d.target))}}
 if(el.dataset.gst!==undefined&&s.d&&s.d.steps){const x=s.d.steps[+el.dataset.gst];if(x)x.t=el.value;const b=document.querySelector('.sheet [data-a=gwnext],.sheet [data-a=gwsend]');if(b&&s.type==='goalwiz')b.disabled=!gwFinishOk(s.d)}
 if(s.type==='goal'&&el.dataset.g)s[el.dataset.g]=el.value;
 if(s.type==='goaledit'&&el.dataset.ge)s.d[el.dataset.ge]=el.dataset.ge==='target'?el.value.replace(/[^0-9]/g,''):el.value});
document.addEventListener('input',e=>{const s=state.sheet;if(!s||s.type!=='goalwiz'||s.d.mode!=='finish'||!e.target.dataset)return;const p=document.querySelector('.sheet .gpace span');if(!p)return;
 const d=s.d,st=d.steps.filter(x=>x.t.trim()),t=d.unit==='step'?st.length:+d.target;if(d.due&&t)p.textContent=gPaceText({...d,steps:st,target:t},0)});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(s&&s.type==='goaledit'&&el.dataset&&el.dataset.ge==='smin')s.d.smin=+el.value||0});

function achGoals(id){if(!GOALS)return'';const me=state.me;if(!(me&&(me===id||isAdmin(me))))return'';const G=kidGoals(id).filter(g=>g.status!=='pending');
 const B=goalBadgesFor(id);if(!G.length&&!B.length)return'';const m=mem(id);
 return `<h2 class="achh">🌱 ${me===id?'Your goals':`${esc(m.name)}’s goals`}<span>Only ${me===id?'you':esc(m.name)} and parents see these</span></h2>
 ${B.length?`<div class="sh"><h3 class="achsub">Goal badges</h3>${state.me&&isAdmin(state.me)?`<button class="link" data-a="achaddg">${icon('plus')}Add</button>`:''}</div><div class="badges">${B.map(b=>badgeCard(b,id)).join('')}</div>`:''}
 ${G.length?`<div class="sh"><h3 class="achsub">Goal milestones</h3><span class="meta">Earned on each goal</span></div>`:''}<div class="list">${G.map(g=>{const M=gMiles(g),top=[...M.tot.filter(x=>x.on).map(x=>gMileLabel(g,x.n)),...M.str.filter(x=>x.on).map(x=>`${x.n}-week streak`)];
  return `<button class="row gach" data-a="goalopen" data-id="${g.id}" style="--c:${m.color}"><span class="cico" style="font-size:20px">${esc(g.emoji)}</span><div class="rbody"><div class="rname">${esc(g.name)}${g.status==='ended'?' <span class="tag">Past</span>':''}</div><div class="rmeta">${gFin(g)?(g.done?`🏁 Finished ${md(g.done)}${g.done<=g.due?' · on time':''}`:`${gHave(g)} of ${g.unit==='step'?plural(g.target,'step'):gAmt(g,g.target)} · 🏁 ${md(g.due)}`):top.length?`🏅 ${top.slice(-3).join(' · ')}${top.length>3?` +${top.length-3} more`:''}`:'No milestones yet'}${!gFin(g)&&M.next&&g.status!=='ended'?` · next ${gMileLabel(g,M.next)}`:''}</div></div>${icon('chev','chev')}</button>`}).join('')}</div>`}
function goalBadgesFor(id){return BADGES.filter(b=>b.scope!=='family'&&isGoalBadge(b)&&goalBadgeFits(b,id)).map(b=>{const sv=(BV[id]||{})[b.k],v=sv!==undefined?sv:goalBadgeValue(b,id),r=typeof rewardFor==='function'?rewardFor(b):null;
 return{...b,rw:r&&eligible(r,id)?r:null,v:Math.min(v,b.n),on:v>=b.n,c:memOr(id).color}})}
