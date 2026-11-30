/* Homebase: Goals (prototype). Self-improvement that isn't a chore: reading, practice, learning.
   Tracked as progress toward a weekly target (minutes, sessions or pages), never "late" or "missed",
   with its own streak, an optional "what did you learn?" note, and kid-suggested goals a parent approves.
   Shown only when the server sends goals (state.goals); nothing here touches chores, streaks or workload. */
const GUNIT={min:{one:'minute',many:'minutes',short:'min',quick:[15,30]},session:{one:'session',many:'sessions',short:'session',quick:[1]},page:{one:'page',many:'pages',short:'pages',quick:[10,25]}};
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
 {k:'sport',t:'Sports',e:'🏀',q:'Which sport?',ph:'e.g. basketball, soccer',name:x=>`${x?x[0].toUpperCase()+x.slice(1):'Sports'} practice`,unit:'session',pre:[2,3,5],smin:30,ask:'What did you work on?'},
 {k:'learn',t:'Learn something',e:'🔭',q:'What do you want to learn about?',ph:'e.g. space, coding, Spanish',name:x=>`Learn about ${x||'something new'}`,unit:'session',pre:[1,2,3],smin:20,ask:'What did you learn?'},
 {k:'art',t:'Art & making',e:'🎨',q:'What kind?',ph:'e.g. drawing, LEGO, baking',name:x=>x?x[0].toUpperCase()+x.slice(1):'Make art',unit:'session',pre:[2,3,4],smin:20,ask:'What did you make?'},
 {k:'move',t:'Exercise',e:'💪',q:'',name:()=>'Exercise',unit:'min',pre:[60,90,150],ask:''},
 {k:'other',t:'Something else',e:'✨',q:'What’s your goal?',ph:'e.g. Juggling',name:x=>x?x[0].toUpperCase()+x.slice(1):'My goal',unit:'session',pre:[1,2,3],smin:15,ask:''}];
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
 if(k==='gstreak')return Math.max(0,...G.map(gBest));return 0}
/* weeks in which this kid met at least one goal */
function gWeeksHit(G){const s=new Set();for(const g of G)for(let ws=monday(g.created||TODAY);ws<=monday(TODAY);ws=add(ws,7))if(gWeek(g,ws)>=g.target)s.add(ws);return[...s]}
/* can this kid ever earn it? only if they have (or had) that kind of goal */
function goalBadgeFits(b,id){const k=b.stat==='every'?b.of:b.stat,G=kidGoals(id);if(!G.length)return false;
 return k==='gmin'?G.some(g=>g.kind===b.gkind&&g.unit==='min'):k==='gses'?G.some(g=>g.kind===b.gkind&&g.unit==='session'):true}
/* family: weeks when every kid who has a goal met one of theirs (at least two kids) */
function famSameWeeks(){const kids=active().filter(m=>m.role!=='admin'&&kidGoals(m.id).length);if(kids.length<2)return 0;const sets=kids.map(m=>new Set(gWeeksHit(kidGoals(m.id))));
 return [...sets[0]].filter(w=>sets.every(s=>s.has(w))).length}
const GOAL_STATS=['gmin','gses','gweeks','gstreak','fgsame'];
const isGoalBadge=b=>GOAL_STATS.includes(b.stat==='every'?b.of:b.stat);
/* the group that fits the kind of goal comes first; the rest fold away under "More emoji" */
const emojiGroups=(cur,act_,kind)=>{const i=GKGROUP[kind];if(i===undefined)return emojiGrid(cur,act_);const one=GEMOJI[i],rest=GEMOJI.filter((_,j)=>j!==i);
 const grid=l=>`<div class="bdg-grid">${l.map(e=>`<button class="${e===cur?'on':''}" data-a="${act_}" data-id="${e}" aria-label="${e}" aria-pressed="${e===cur}">${e}</button>`).join('')}</div>`;
 return `<div class="gemo-lib">${grid(one[1])}<details class="gemo-pick" ${rest.some(([,l])=>l.includes(cur))?'open':''}><summary>More emoji</summary>${rest.map(([t,l])=>`<div class="small" style="margin:6px 0 4px">${t}</div>${grid(l)}`).join('')}</details></div>`};
const emojiGrid=(cur,act_)=>`<div class="gemo-lib">${GEMOJI.map(([t,l])=>`<div class="small" style="margin:6px 0 4px">${t}</div><div class="bdg-grid">${l.map(e=>`<button class="${e===cur?'on':''}" data-a="${act_}" data-id="${e}" aria-label="${e}" aria-pressed="${e===cur}">${e}</button>`).join('')}</div>`).join('')}</div>`;
const gEach=g=>g.unit==='session'&&g.smin?` (${g.smin}+ min each)`:'';
const gAmt=(g,n)=>{const u=GUNIT[g.unit]||GUNIT.session;return `${Number(n).toLocaleString()} ${n===1?u.one:u.many}`};
const gWeek=(g,ws)=>GLOGS.filter(l=>l.gid===g.id&&l.date>=ws&&l.date<=add(ws,6)).reduce((t,l)=>t+l.amt,0);
/* weeks in a row the target was met; this week counts once it's met, and an unmet week so far doesn't break it */
function gStreak(g){const cws=monday(TODAY);let n=gWeek(g,cws)>=g.target?1:0;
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
function gBest(g){let best=0,run=0;for(let ws=monday(g.created||TODAY);ws<=monday(TODAY);ws=add(ws,7)){if(gPausedIn(g,ws))continue;if(gWeek(g,ws)>=g.target){run++;best=Math.max(best,run)}else if(ws<monday(TODAY))run=0}return best}
const gLifetime=g=>{const t=gTotal(g);return g.unit==='min'?`${t.toLocaleString()} minutes${t>=60?` (${Math.round(t/60*10)/10} hours)`:''}`:gAmt(g,t)};
const gByMonth=wk=>{const o=[];for(const w of wk){const ym=add(w.ws,3).slice(0,7);let r=o.find(x=>x[0]===ym);if(!r){r=[ym,[]];o.push(r)}r[1].push(w)}return o.reverse()};
const gMonthTotal=(g,ws)=>{const t=ws.reduce((s,w)=>s+w.v,0);return g.unit==='min'?`${t.toLocaleString()} min`:gAmt(g,t)};
const gSince=g=>md(g.created).replace(/^\w+, /,'');

/* ---------- parents' Overview: a light weekly check-in, never a ranking ---------- */
function goalsOverview(){if(!GOALS)return'';const live=g=>g.status==='active'||g.status==='paused';const kids=active().filter(m=>goalsOf(m.id).some(live));if(!kids.length)return'';
 const stale=GOALS.filter(gStale);
 const row=(g,m)=>{if(gPaused(g))return `<div class="gov-g gov-p"><span>${esc(g.emoji)} ${esc(g.name)}</span><span class="small">⏸ Paused${g.until?` until ${md(g.until).replace(/^\w+, /,'')}`:''}</span><button class="btn sm" data-a="goalresume" data-id="${g.id}">Resume</button></div>`;
  const d=gWeek(g,monday(TODAY));return `<button class="gov-g" data-a="goalopen" data-id="${g.id}"><span>${esc(g.emoji)} ${esc(g.name)}</span><span class="gov-bar"><i style="width:${Math.min(100,d/g.target*100)}%;background:${m.color}"></i></span><em>${d}/${g.target}${GUNIT[g.unit].short==='min'?' min':''}</em></button>`};
 return `<div class="sh"><h2>Goals this week</h2><span class="meta">Tap one to see notes</span></div><div class="card gov">${kids.map(m=>`<div class="gov-k" style="--c:${m.color}"><span class="who-cell">${av(m,'sm')}<b>${esc(m.name)}</b></span>${goalsOf(m.id).filter(g=>g.status==='active').map(g=>row(g,m)).join('')}${goalsOf(m.id).filter(gPaused).map(g=>row(g,m)).join('')}
  ${stale.filter(g=>g.who===m.id).map(g=>`<div class="gov-stale">${icon('alert')}<span>Nothing logged for <b>${esc(g.name)}</b> in over 2 weeks. Pause it for now, or check in?</span><button class="btn sm" data-a="goalpause" data-id="${g.id}">Pause</button></div>`).join('')}</div>`).join('')}</div>`}

/* ---------- on a person's page (My Chores, or a parent looking at a kid) ---------- */
function goalsSection(id){if(!GOALS)return'';const m=mem(id),me=state.me,adm=me&&isAdmin(me),self=me===id,L=goalsOf(id);
 if(!adm&&!self)return''; // goals are personal: siblings (and a locked screen) don't see them
 if(m.role==='admin'&&!L.length)return'';
 const act_=L.filter(g=>g.status==='active'),pend=L.filter(g=>g.status==='pending'),paused=L.filter(gPaused);
 let h=`<div class="sh"><h2>${self?'My goals':`${esc(m.name)}’s goals`}</h2>${adm||self?`<button class="link" data-a="goalwiz" data-id="${id}">${icon('plus')}New goal</button>`:''}</div>`;
 if(!L.length)return h+`<div class="card goal-empty"><span class="gemo">🌱</span><div><b>${self?'Something you want to get better at?':`Nothing yet for ${esc(m.name)}`}</b><p class="small">Reading, practice, learning about something new. Goals count progress each week. They’re never late and never affect chores.</p>
  ${adm||self?`<button class="btn pri" data-a="goalwiz" data-id="${id}">${icon('plus')}New goal</button>`:''}</div></div>`;
 h+=`<div class="goals">${act_.map(g=>goalCard(g,adm||self)).join('')}</div>`;
 if(pend.length)h+=`<div class="goals" style="margin-top:8px">${pend.map(g=>`<div class="card goal pend"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">${gAmt(g,g.target)}${gEach(g)} a week · suggested by ${esc(m.name)}</span>${g.why?`<span class="gnote small">“${esc(g.why)}”</span>`:''}
  ${adm?`<div class="gq"><button class="btn sm pri" data-a="goalok" data-id="${g.id}">Say yes</button><button class="btn sm" data-a="goaledit" data-id="${g.id}">Change it first</button><button class="btn sm" data-a="goalno" data-id="${g.id}">Not now</button></div>`:'<span class="tag">Waiting for a parent to say yes</span>'}</div></div>`).join('')}</div>`;
 const past=pastGoalsOf(id);
 if(paused.length)h+=`<div class="goals" style="margin-top:8px">${paused.map(g=>`<button class="card goal paused" data-a="goalopen" data-id="${g.id}"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">Paused${g.until?` until ${md(g.until)}`:''}. Streak is safe.</span></div></button>`).join('')}</div>`;
 if(past.length)h+=`<details class="gpast"><summary>Past goals <span class="count">${past.length}</span></summary><div class="goals" style="margin-top:8px">${past.map(g=>`<button class="card goal paused" data-a="goalopen" data-id="${g.id}"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">${gLifetime(g)} · ${gSince(g)} – ${md(g.ended).replace(/^\w+, /,'')}${gBest(g)?` · best streak ${gBest(g)} wk`:''}</span></div></button>`).join('')}</div></details>`;
 return h}
function goalCard(g,can){const m=mem(g.who),done=gWeek(g,monday(TODAY)),pct=Math.min(1,done/g.target),st=gStreak(g),u=GUNIT[g.unit],met=done>=g.target;
 const left=Math.max(0,g.target-done),daysLeft=6-((new Date(TODAY+'T12:00').getDay()+6)%7);
 return `<div class="card goal ${met?'met':''}" style="--c:${m.color}"><button class="gopen" data-a="goalopen" data-id="${g.id}" aria-label="Open ${esc(g.name)}">${ring(pct,64,7,m.color,`<span class="gemo">${esc(g.emoji)}</span>`)}</button>
 <div class="gbody" data-a="goalopen" data-id="${g.id}"><b>${esc(g.name)}</b><span class="gnum"><b>${done.toLocaleString()}</b> of ${gAmt(g,g.target)} this week${g.unit==='session'&&g.smin?` <span class="small">· ${g.smin}+ min each</span>`:''}</span>
  <span class="small">${met?'Goal met this week 🎉':left&&daysLeft?`${gAmt(g,left)} to go · ${daysLeft} day${daysLeft===1?'':'s'} left`:`${gAmt(g,left)} to go`}${st?` · <span class="gstreak">🔥 ${st} week${st===1?'':'s'} in a row</span>`:''}</span>${(()=>{const M=gMiles(g);return M.next?`<span class="small gnext">🏅 Next: ${gMileLabel(g,M.next)} · ${(M.next-M.t).toLocaleString()} to go</span>`:''})()}${gStale(g)&&state.me&&isAdmin(state.me)?`<span class="small gstale">${icon('alert')}Nothing logged in 2 weeks</span>`:''}</div>
 ${can?`<div class="gq">${u.quick.map(q=>`<button class="btn sm" data-a="goalq" data-id="${g.id}" data-n="${q}" aria-label="Add ${gAmt(g,q)} to ${esc(g.name)}">+${q}${u.short?' '+u.short:''}</button>`).join('')}</div>`:''}</div>`}

/* ---------- a goal's sheet: log, note, this week, past weeks, and (for parents) settings ---------- */
function sGoal(){const s=state.sheet,g=(GOALS||[]).find(x=>x.id===s.id);if(!g)return'';const m=mem(g.who),me=state.me,adm=me&&isAdmin(me),can=adm||me===g.who,u=GUNIT[g.unit];
 const ended=g.status==='ended',cws=monday(TODAY),last=ended?monday(g.ended):cws,first=monday(g.created||TODAY),n=Math.max(1,Math.min(52,Math.round((new Date(last)-new Date(first))/6048e5)+1));
 const wk=[...Array(n)].map((_,i)=>add(last,-7*(n-1-i))).map(ws=>({ws,v:gWeek(g,ws),p:gPausedIn(g,ws)}));

 const logsAll=GLOGS.filter(l=>l.gid===g.id).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0)),logs=logsAll.slice(0,s.more?60:8);
 return `<div class="shead"><span class="gemo lg">${esc(g.emoji)}</span><h3 style="flex:1">${esc(g.name)}<small class="small" style="display:block;font-weight:500">${esc(m.name)} · ${gAmt(g,g.target)}${gEach(g)} a week</small></h3>${adm&&g.status!=='ended'?`<button class="iconbtn ed" data-a="goaledit" data-id="${g.id}" aria-label="Edit this goal">${icon('edit')}</button>`:''}<button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${gPaused(g)?`<div class="banner">${icon('pause')}<span>Paused${g.until?` until ${md(g.until)}`:''}. Weeks while paused don’t count, so the streak is safe.</span></div>`:''}
 <div class="gtot"><div><b>${gLifetime(g)}</b><span>since ${gSince(g)}</span></div><div><b>${gBest(g)} wk</b><span>best streak</span></div><div><b>${wk.filter(w=>w.v>=g.target).length}</b><span>weeks hit</span></div></div>
 ${(()=>{const M=gMiles(g),chip=(on,t,nx)=>`<span class="gmile ${on?'on':nx?'next':''}" style="--c:${m.color}">${on?'🏅':nx?'🎯':'○'} ${t}</span>`;let nx1=true,nx2=true;
  return `<div class="sh" style="margin-top:4px"><h2>Milestones</h2><span class="meta">${gMilesEarned(g)} earned</span></div><div class="gmiles">${M.tot.map(x=>{const n=!x.on&&nx1;if(n)nx1=false;return chip(x.on,gMileLabel(g,x.n),n)}).join('')}</div>
  <div class="gmiles" style="margin-top:6px">${M.str.map(x=>{const n=!x.on&&nx2;if(n)nx2=false;return chip(x.on,`${x.n}-week streak`,n)}).join('')}</div>`})()}
 ${ended?`<div class="banner">${icon('check')}<span>This goal ended ${md(g.ended)}. Everything ${esc(m.name)} did is kept here.</span></div>`:''}
 ${can&&!gPaused(g)&&!ended?`<div class="card glog"><div class="glogrow"><div class="field" style="max-width:130px"><label for="g-amt">How many ${u.many}</label><input id="g-amt" type="number" inputmode="numeric" min="1" data-g="amt" value="${s.amt||''}" placeholder="${u.quick[0]}"></div>
  <div class="field"><label>When</label><div class="seg"><button class="${s.day!=='y'?'on':''}" data-a="goalday" data-id="t">Today</button><button class="${s.day==='y'?'on':''}" data-a="goalday" data-id="y">Yesterday</button></div></div></div>
  <div class="field"><label for="g-note">${esc(g.ask||'Anything to remember? (optional)')}${g.ask?' <span class="small">(optional)</span>':''}</label><input id="g-note" data-g="note" value="${esc(s.note||'')}" maxlength="140" placeholder="${g.unit==='min'&&/read/i.test(g.name)?'e.g. Finished chapter 6 of Wonder':'A few words'}"></div>
  <button class="btn pri" style="width:100%" data-a="goallog">Log it</button>${adm&&me!==g.who?`<p class="small" style="margin:8px 0 0">You’re logging for ${esc(m.name)}. Handy for younger kids.</p>`:''}</div>`:''}
 <div class="sh"><h2>Week by week</h2><span class="meta">✓ = goal met</span></div>
 <div class="card gmonths">${gByMonth(wk).map(([ym,ws])=>`<div class="gmo"><span class="gmo-l">${new Date(ym+'-15T12:00').toLocaleDateString('en-US',{month:'short'})}</span><div class="gmo-w">${ws.map(w=>`<span class="gwk ${w.ws===cws?'now':''}" title="Week of ${md(w.ws)}: ${gAmt(g,w.v)}">${ring(w.p?0:Math.min(1,w.v/g.target),30,4,m.color,`<i>${w.p?'⏸':w.v>=g.target?'✓':''}</i>`)}</span>`).join('')}</div><span class="gmo-t">${gMonthTotal(g,ws)}</span></div>`).join('')}</div>
  <div class="sh"><h2>Recent</h2>${logsAll.some(l=>l.note)?`<span class="meta">${plural(logsAll.filter(l=>l.note).length,'note')}</span>`:''}</div>${logs.length?`<div class="list">${logs.map(l=>`<div class="row glrow" style="--c:${m.color}"><div class="rbody"><div class="rname">+${gAmt(g,l.amt)} <span class="small">· ${l.date===TODAY?'Today':l.date===add(TODAY,-1)?'Yesterday':md(l.date)}${l.by&&l.by!==g.who?` · logged by ${esc(mem(l.by)?.name||'')}`:''}</span></div>${l.note?`<div class="rmeta gnote">“${esc(l.note)}”</div>`:''}</div>${can&&!ended&&l.date>=add(TODAY,-7)?`<button class="iconbtn" data-a="goalunlog" data-id="${l.id}" aria-label="Remove this entry">${icon('x')}</button>`:''}</div>`).join('')}</div>${logsAll.length>logs.length?`<button class="btn" style="width:100%;margin-top:8px" data-a="goalmore">Show earlier</button>`:''}`:'<div class="small">Nothing logged yet.</div>'}
 ${adm&&!ended?`<div class="sfoot"><button class="btn" data-a="goaledit" data-id="${g.id}">Change goal</button>${gPaused(g)?`<button class="btn" data-a="goalresume" data-id="${g.id}">Resume</button>`:`<button class="btn" data-a="goalpause" data-id="${g.id}">Pause (off-season)</button>`}<span style="flex:1"></span><button class="btn danger" data-a="goaldel" data-id="${g.id}">${s.del?'Tap again to end it':'End goal'}</button></div>`:''}`}

/* ---------- add / suggest / change a goal ---------- */
function sGoalEdit(){const s=state.sheet,d=s.d,m=mem(d.who),adm=state.me&&isAdmin(state.me),isNew=!d.id,u=GUNIT[d.unit]||GUNIT.min,count=goalsOf(d.who).filter(g=>g.status==='active'&&g.id!==d.id).length;
 return `<div class="shead"><h3 style="flex:1">${isNew?(adm?`New goal for ${esc(m.name)}`:'Suggest a goal'):'Change goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 
 <div class="frow"><div class="field" style="max-width:70px"><label>Emoji</label><span class="gemo lg" style="display:block;text-align:center">${esc(d.emoji)}</span></div>
  <div class="field"><label for="ge-name">Goal</label><input id="ge-name" data-ge="name" value="${esc(d.name)}" maxlength="40" placeholder="e.g. Read, Practice guitar, Learn about space"></div></div>
 <div class="field"><label>Count it in</label><div class="seg">${Object.entries(GUNIT).map(([k,x])=>`<button class="${d.unit===k?'on':''}" data-a="goalunit" data-id="${k}">${x.many[0].toUpperCase()+x.many.slice(1)}</button>`).join('')}</div></div>
 <div class="frow"><div class="field" style="max-width:200px"><label for="ge-t">${u.many[0].toUpperCase()+u.many.slice(1)} each week</label><input id="ge-t" data-ge="target" type="number" inputmode="numeric" min="1" value="${d.target||''}"></div>
 ${d.unit==='session'?`<div class="field"><label for="ge-s">Each session is at least</label><select id="ge-s" data-ge="smin"><option value="">Any length</option>${[10,15,20,30,45,60,90].map(n=>`<option value="${n}" ${+d.smin===n?'selected':''}>${n} minutes</option>`).join('')}</select></div>`:''}</div>
 <details class="gemo-pick"><summary>Change emoji</summary>${emojiGrid(d.emoji,'goalemo')}</details>
 <div class="field"><label for="ge-ask">Question when logging (optional)</label><input id="ge-ask" data-ge="ask" value="${esc(d.ask||'')}" maxlength="60" placeholder="e.g. What did you learn?"></div>
 ${count>=GMAX?`<div class="banner">${icon('alert')}<span>${esc(m.name)} already has ${count} goals. Two or three tends to work best; more can start to feel like homework.</span></div>`:''}
 ${!adm?`<p class="small">A parent will see your idea and can say yes, change it, or talk about it with you.</p>`:''}
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="goalsave">${isNew?(adm?'Add goal':'Send to a parent'):'Save'}</button></div>`}

/* Step by step, in kid language: what kind → which one + emoji → how much → (kids) why → send. Parents use the same steps to add one. */
function sGoalWiz(){const s=state.sheet,d=s.d,m=mem(d.who),adm=state.me&&isAdmin(state.me),K=GKINDS.find(x=>x.k===d.kind),u=GUNIT[d.unit]||GUNIT.min,last=adm?3:4;
 const top=`<div class="shead"><h3 style="flex:1">${adm?`New goal for ${esc(m.name)}`:'New goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="gsteps">${[...Array(last)].map((_,i)=>`<i class="${i<s.step?'on':''}"></i>`).join('')}</div>`;
 const nav=(ok,label)=>`<div class="sfoot">${s.step>1?`<button class="btn" data-a="gwback">Back</button>`:''}<span style="flex:1"></span><button class="btn pri" data-a="${s.step===last?'gwsend':'gwnext'}" ${ok?'':'disabled'}>${label||'Next'}</button></div>`;
 if(s.step===1)return top+`<h2 class="gw-q">${adm?`What should ${esc(m.name)} work on?`:'What do you want to get better at?'}</h2><div class="gkinds">${GKINDS.map(x=>`<button class="gkind ${d.kind===x.k?'on':''}" data-a="gwkind" data-id="${x.k}"><span>${x.e}</span><b>${x.t}</b></button>`).join('')}</div>`;
 if(s.step===2)return top+`<h2 class="gw-q">${K.q?(adm?K.q:K.q):`Pick an emoji for ${esc(d.name)}`}</h2>
  ${K.q?`<div class="field"><input data-gw="what" value="${esc(d.what||'')}" maxlength="30" placeholder="${esc(K.ph||'')}" style="font-size:18px" autofocus></div>`:''}
  <div class="gprev"><span class="gemo lg">${esc(d.emoji)}</span><b data-gwname>${esc(d.name)}</b></div><div class="small" style="margin-bottom:6px">Pick an emoji</div>${emojiGroups(d.emoji,'gwemo',d.kind)}${nav(!K.q||String(d.what||'').trim())}`;
 if(s.step===3){const labels=['A little','Some','A lot'];return top+`<h2 class="gw-q">How much each week?</h2>
  <div class="gpre">${(d.unit===K.unit?K.pre:{min:[60,120,180],session:[2,3,5],page:[50,100,200]}[d.unit]).map((n,i)=>`<button class="gkind ${+d.target===n?'on':''}" data-a="gwpre" data-id="${n}"><b>${labels[i]}</b><span class="small">${gAmt(d,n)}</span></button>`).join('')}</div>
  <div class="glogrow" style="margin-top:12px"><div class="field" style="max-width:120px"><label for="gw-t">Or exactly</label><input id="gw-t" type="number" inputmode="numeric" min="1" data-gw="target" value="${d.target||''}"></div>
  <div class="field"><label>Count it in</label><div class="seg"><button class="${d.unit==='min'?'on':''}" data-a="gwunit" data-id="min">Minutes</button><button class="${d.unit==='session'?'on':''}" data-a="gwunit" data-id="session">Sessions</button></div></div></div>
  ${d.unit==='session'?`<div class="field"><label>A session is at least</label><div class="chips">${[10,15,20,30,45,60].map(n=>`<button class="chip ${+d.smin===n?'on':''}" data-a="gwsmin" data-id="${n}">${n} min</button>`).join('')}<button class="chip ${!d.smin?'on':''}" data-a="gwsmin" data-id="0">Any</button></div></div>`:''}
  ${nav(+d.target>0,adm?'Add goal':'Next')}`}
 return top+`<h2 class="gw-q">Why do you want to do this?</h2><p class="small" style="margin-top:-6px">Optional. Your parents will see it.</p>
  <div class="field"><textarea data-gw="why" maxlength="140" rows="3" placeholder="e.g. I want to make the team next year">${esc(d.why||'')}</textarea></div>
  <div class="card goal pend" style="margin-top:6px"><span class="gemo">${esc(d.emoji)}</span><div class="gbody"><b>${esc(d.name)}</b><span class="small">${gAmt(d,+d.target)}${gEach(d)} a week</span></div></div>
  ${goalsOf(d.who).filter(g=>g.status==='active').length>=GMAX?`<div class="banner" style="margin-top:10px">${icon('alert')}<span>You already have ${GMAX} goals. A parent might suggest swapping one.</span></div>`:''}
  ${nav(true,'Send to a parent')}`}
/* before = gMiles(g) from just before logging; cheer for whatever is newly earned */
function gMileCheer(g,before){const M=gMiles(g),t=M.tot.filter((x,i)=>x.on&&!before.tot[i].on).at(-1),s=M.str.filter((x,i)=>x.on&&!before.str[i].on).at(-1);if(!t&&!s)return false;
 toast(`🏅 New milestone: ${t?gMileLabel(g,t.n):`${s.n}-week streak`} of ${esc(g.name.toLowerCase())}!`);celebrate(mem(g.who).color);return true}
Object.assign(A,{
 achaddg:()=>{state.bdgSide='goals';A.bdgadd()},
 goalwiz:d=>{state.sheet={type:'goalwiz',enter:true,step:1,d:{who:d.id,kind:'',emoji:'🌱',name:'',unit:'min',target:0,smin:0,ask:'',why:''}};renderLayer()},
 gwkind:d=>{const s=state.sheet,K=GKINDS.find(x=>x.k===d.id);Object.assign(s.d,{kind:K.k,emoji:K.e,unit:K.unit,target:K.pre[1],smin:K.smin||0,ask:K.ask,what:'',name:K.name('')});s.step=2;renderLayer()},
 gwemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 gwpre:d=>{state.sheet.d.target=+d.id;renderLayer()},
 gwunit:d=>{const x=state.sheet.d;x.unit=d.id;const K=GKINDS.find(k=>k.k===x.kind);x.target=K&&K.unit===d.id?K.pre[1]:d.id==='min'?120:3;x.smin=d.id==='session'?(x.smin||20):0;renderLayer()},
 gwsmin:d=>{state.sheet.d.smin=+d.id;renderLayer()},
 gwnext:()=>{state.sheet.step++;renderLayer()},
 gwback:()=>{state.sheet.step--;renderLayer()},
 gwsend:async()=>{const d=state.sheet.d,adm=isAdmin(state.me);
  if(await act('goal_save',{goal:{who:d.who,kind:d.kind,name:d.name,emoji:d.emoji,unit:d.unit,target:+d.target,smin:d.unit==='session'?+d.smin||0:0,ask:d.ask,why:adm?'':d.why}})){state.sheet=null;renderLayer();render();toast(adm?`Goal added. ${esc(mem(d.who).name)} gets a note.`:'Sent! A parent will take a look.')}},
 goalemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 goalnote:d=>{const g=(GOALS||[]).find(x=>x.id===d.id);if(!g)return;if(g.status==='pending'&&isAdmin(state.me)){A.atab({id:'overview'});return}
  state.tab='family';state.member=g.who;render();scrollTo(0,0);if(g.status!=='removed')A.goalopen({id:g.id})},
 goalopen:d=>{state.sheet={type:'goal',id:d.id,enter:true,day:'t'};renderLayer()},
 goalq:async d=>{const g=GOALS.find(x=>x.id===d.id),n=+d.n,before=gMiles(g);if(await act('goal_log',{gid:g.id,amt:n,date:TODAY})){if(gMileCheer(GOALS.find(x=>x.id===g.id),before))return;const met=gWeek(g,monday(TODAY))>=g.target,was=gWeek(g,monday(TODAY))-n>=g.target;
  toast(met&&!was?`🎉 ${esc(g.name)}: goal met for the week!`:`+${gAmt(g,n)} ${esc(g.name.toLowerCase())}`);if(met&&!was)celebrate(mem(g.who).color)}},
 goalmore:()=>{state.sheet.more=true;renderLayer()},
 goalday:d=>{state.sheet.day=d.id;renderLayer()},
 goallog:async()=>{const s=state.sheet,g=GOALS.find(x=>x.id===s.id),n=Math.round(+s.amt||GUNIT[g.unit].quick[0]);if(!(n>0))return toast('Enter how many');
  const was=gWeek(g,monday(TODAY))>=g.target,before=gMiles(g);if(await act('goal_log',{gid:g.id,amt:n,note:s.note||'',date:s.day==='y'?add(TODAY,-1):TODAY})){s.amt='';s.note='';renderLayer();if(gMileCheer(GOALS.find(x=>x.id===g.id),before))return;
   const met=gWeek(g,monday(TODAY))>=g.target;toast(met&&!was?`🎉 Goal met for the week!`:'Logged');if(met&&!was)celebrate(mem(g.who).color)}},
 goalunlog:async d=>{if(await act('goal_unlog',{id:d.id})){renderLayer();toast('Removed')}},
 goaladd:d=>A.goalwiz(d),
 goaledit:d=>{const g=GOALS.find(x=>x.id===d.id);state.sheet={type:'goaledit',enter:true,d:{...g}};renderLayer()},
 goalunit:d=>{const s=state.sheet.d;s.unit=d.id;s.target={min:60,session:3,page:100}[d.id];renderLayer()},
 goalsave:async()=>{const d=state.sheet.d;if(!d.name.trim())return toast('Give the goal a name');if(!(+d.target>0))return toast('Enter a weekly amount');
  const adm=isAdmin(state.me);if(await act('goal_save',{goal:d})){state.sheet=null;renderLayer();render();toast(d.id?'Goal updated':adm?'Goal added':'Sent. A parent will take a look.')}},
 goalok:async d=>{if(await act('goal_decide',{gid:d.id,ok:true}))toast('Goal added. They’ll get a note.')},
 goalno:async d=>{if(await act('goal_decide',{gid:d.id,ok:false}))toast('Okay. They’ll get a kind note to talk about it.')},
 goalpause:async d=>{if(await act('goal_pause',{gid:d.id,until:add(TODAY,90)})){renderLayer();toast('Paused. The streak is safe.')}},
 goalresume:async d=>{if(await act('goal_pause',{gid:d.id,until:null})){renderLayer();toast('Resumed')}},
 goaldel:async d=>{const s=state.sheet;if(!s.del){s.del=true;renderLayer();return}if(await act('goal_remove',{gid:d.id})){state.sheet=null;renderLayer();render();toast('Goal ended. It’s kept under Past goals.')}},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||!el.dataset)return;
 if(s.type==='goalwiz'&&el.dataset.gw){const k=el.dataset.gw;s.d[k]=k==='target'?el.value.replace(/[^0-9]/g,''):el.value;
  if(k==='what'){const K=GKINDS.find(x=>x.k===s.d.kind);s.d.name=K.name(el.value.trim());const n=document.querySelector('[data-gwname]');if(n)n.textContent=s.d.name;const b=document.querySelector('.sheet [data-a=gwnext]');if(b)b.disabled=!el.value.trim()}
  if(k==='target'){const b=document.querySelector('.sheet [data-a=gwnext],.sheet [data-a=gwsend]');if(b)b.disabled=!(+s.d.target>0);document.querySelectorAll('.gpre .gkind').forEach(x=>x.classList.toggle('on',+x.dataset.id===+s.d.target))}}
 if(s.type==='goal'&&el.dataset.g)s[el.dataset.g]=el.value;
 if(s.type==='goaledit'&&el.dataset.ge)s.d[el.dataset.ge]=el.dataset.ge==='target'?el.value.replace(/[^0-9]/g,''):el.value});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(s&&s.type==='goaledit'&&el.dataset&&el.dataset.ge==='smin')s.d.smin=+el.value||0});

function achGoals(id){if(!GOALS)return'';const me=state.me;if(!(me&&(me===id||isAdmin(me))))return'';const G=kidGoals(id).filter(g=>g.status!=='pending');
 const B=goalBadgesFor(id);if(!G.length&&!B.length)return'';const m=mem(id);
 return `<h2 class="achh">🌱 ${me===id?'Your goals':`${esc(m.name)}’s goals`}<span>Only ${me===id?'you':esc(m.name)} and parents see these</span></h2>
 ${B.length?`<div class="sh"><h3 class="achsub">Goal badges</h3>${state.me&&isAdmin(state.me)?`<button class="link" data-a="achaddg">${icon('plus')}Add</button>`:''}</div><div class="badges">${B.map(badgeCard).join('')}</div>`:''}
 ${G.length?`<div class="sh"><h3 class="achsub">Goal milestones</h3><span class="meta">Earned on each goal</span></div>`:''}<div class="list">${G.map(g=>{const M=gMiles(g),top=[...M.tot.filter(x=>x.on).map(x=>gMileLabel(g,x.n)),...M.str.filter(x=>x.on).map(x=>`${x.n}-week streak`)];
  return `<button class="row gach" data-a="goalopen" data-id="${g.id}" style="--c:${m.color}"><span class="cico" style="font-size:20px">${esc(g.emoji)}</span><div class="rbody"><div class="rname">${esc(g.name)}${g.status==='ended'?' <span class="tag">Past</span>':''}</div><div class="rmeta">${top.length?`🏅 ${top.slice(-3).join(' · ')}${top.length>3?` +${top.length-3} more`:''}`:'No milestones yet'}${M.next&&g.status!=='ended'?` · next ${gMileLabel(g,M.next)}`:''}</div></div>${icon('chev','chev')}</button>`}).join('')}</div>`}
function goalBadgesFor(id){return BADGES.filter(b=>b.scope!=='family'&&isGoalBadge(b)&&goalBadgeFits(b,id)).map(b=>{const sv=(BV[id]||{})[b.k],v=sv!==undefined?sv:goalBadgeValue(b,id),r=typeof rewardFor==='function'?rewardFor(b):null;
 return{...b,rw:r&&eligible(r,id)?r:null,v:Math.min(v,b.n),on:v>=b.n,c:memOr(id).color}})}
