/* Homebase: Goals (prototype). Self-improvement that isn't a chore: reading, practice, learning.
   Tracked as progress toward a weekly target (minutes, sessions or pages), never "late" or "missed",
   with its own streak, an optional "what did you learn?" note, and kid-suggested goals a parent approves.
   Shown only when the server sends goals (state.goals); nothing here touches chores, streaks or workload. */
const GUNIT={min:{one:'minute',many:'minutes',short:'min',quick:[15,30]},session:{one:'session',many:'sessions',short:'session',quick:[1]},page:{one:'page',many:'pages',short:'pages',quick:[10,25]}};
const GIDEAS=[{name:'Read',emoji:'📚',unit:'min',target:120,ask:'What are you reading?'},{name:'Practice piano',emoji:'🎹',unit:'min',target:100,ask:'What did you work on?'},
 {name:'Basketball practice',emoji:'🏀',unit:'session',target:3,ask:'What did you work on?'},{name:'Learn about a topic',emoji:'🔭',unit:'session',target:2,ask:'What did you learn?'},
 {name:'Exercise',emoji:'💪',unit:'min',target:90,ask:''},{name:'Draw or make art',emoji:'🎨',unit:'session',target:3,ask:'What did you make?'}];
const GMAX=3;
const gAmt=(g,n)=>{const u=GUNIT[g.unit]||GUNIT.session;return `${Number(n).toLocaleString()} ${n===1?u.one:u.many}`};
const gWeek=(g,ws)=>GLOGS.filter(l=>l.gid===g.id&&l.date>=ws&&l.date<=add(ws,6)).reduce((t,l)=>t+l.amt,0);
/* weeks in a row the target was met; this week counts once it's met, and an unmet week so far doesn't break it */
function gStreak(g){const cws=monday(TODAY);let n=gWeek(g,cws)>=g.target?1:0;
 for(let ws=add(cws,-7);ws>=monday(g.created||TODAY);ws=add(ws,-7)){if(gPausedIn(g,ws))continue;if(gWeek(g,ws)>=g.target)n++;else break}return n}
const gPausedIn=(g,ws)=>(g.pauses||[]).some(p=>p.from<=add(ws,6)&&p.to>=ws);
const gPaused=g=>g.status==='paused';
const goalsOf=id=>(GOALS||[]).filter(g=>g.who===id&&g.status!=='removed');

/* ---------- on a person's page (My Chores, or a parent looking at a kid) ---------- */
function goalsSection(id){if(!GOALS)return'';const m=mem(id),me=state.me,adm=me&&isAdmin(me),self=me===id,L=goalsOf(id);
 if(m.role==='admin'&&!L.length)return'';
 const act_=L.filter(g=>g.status==='active'),pend=L.filter(g=>g.status==='pending'),paused=L.filter(gPaused);
 let h=`<div class="sh"><h2>${self?'My goals':`${esc(m.name)}’s goals`}</h2>${adm||self?`<button class="link" data-a="goaladd" data-id="${id}">${icon('plus')}${adm?'Add':'Suggest one'}</button>`:''}</div>`;
 if(!L.length)return h+`<div class="card goal-empty"><span class="gemo">🌱</span><div><b>${self?'Something you want to get better at?':`Nothing yet for ${esc(m.name)}`}</b><p class="small">Reading, practice, learning about something new. Goals count progress each week. They’re never late and never affect chores.</p>
  ${adm||self?`<button class="btn" data-a="goaladd" data-id="${id}">${self?'Suggest a goal':'Add a goal'}</button>`:''}</div></div>`;
 h+=`<div class="goals">${act_.map(g=>goalCard(g,adm||self)).join('')}</div>`;
 if(pend.length)h+=`<div class="goals" style="margin-top:8px">${pend.map(g=>`<div class="card goal pend"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">${gAmt(g,g.target)} a week · suggested by ${esc(m.name)}</span>
  ${adm?`<div class="gq"><button class="btn sm pri" data-a="goalok" data-id="${g.id}">Say yes</button><button class="btn sm" data-a="goaledit" data-id="${g.id}">Change it first</button><button class="btn sm" data-a="goalno" data-id="${g.id}">Not now</button></div>`:'<span class="tag">Waiting for a parent to say yes</span>'}</div></div>`).join('')}</div>`;
 if(paused.length)h+=`<div class="goals" style="margin-top:8px">${paused.map(g=>`<button class="card goal paused" data-a="goalopen" data-id="${g.id}"><span class="gemo">${esc(g.emoji)}</span><div class="gbody"><b>${esc(g.name)}</b><span class="small">Paused${g.until?` until ${md(g.until)}`:''}. Streak is safe.</span></div></button>`).join('')}</div>`;
 return h}
function goalCard(g,can){const m=mem(g.who),done=gWeek(g,monday(TODAY)),pct=Math.min(1,done/g.target),st=gStreak(g),u=GUNIT[g.unit],met=done>=g.target;
 const left=Math.max(0,g.target-done),daysLeft=6-((new Date(TODAY+'T12:00').getDay()+6)%7);
 return `<div class="card goal ${met?'met':''}" style="--c:${m.color}"><button class="gopen" data-a="goalopen" data-id="${g.id}" aria-label="Open ${esc(g.name)}">${ring(pct,64,7,m.color,`<span class="gemo">${esc(g.emoji)}</span>`)}</button>
 <div class="gbody" data-a="goalopen" data-id="${g.id}"><b>${esc(g.name)}</b><span class="gnum"><b>${done.toLocaleString()}</b> of ${gAmt(g,g.target)} this week</span>
  <span class="small">${met?'Goal met this week 🎉':left&&daysLeft?`${gAmt(g,left)} to go · ${daysLeft} day${daysLeft===1?'':'s'} left`:`${gAmt(g,left)} to go`}${st?` · <span class="gstreak">🔥 ${st} week${st===1?'':'s'} in a row</span>`:''}</span></div>
 ${can?`<div class="gq">${u.quick.map(q=>`<button class="btn sm" data-a="goalq" data-id="${g.id}" data-n="${q}" aria-label="Add ${gAmt(g,q)} to ${esc(g.name)}">+${q}${u.short?' '+u.short:''}</button>`).join('')}</div>`:''}</div>`}

/* ---------- a goal's sheet: log, note, this week, past weeks, and (for parents) settings ---------- */
function sGoal(){const s=state.sheet,g=(GOALS||[]).find(x=>x.id===s.id);if(!g)return'';const m=mem(g.who),me=state.me,adm=me&&isAdmin(me),can=adm||me===g.who,u=GUNIT[g.unit];
 const cws=monday(TODAY),done=gWeek(g,cws),wk=[...Array(6)].map((_,i)=>add(cws,-7*(5-i))).map(ws=>({ws,v:gWeek(g,ws),p:gPausedIn(g,ws)}));
 const logs=GLOGS.filter(l=>l.gid===g.id).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0)).slice(0,8);
 return `<div class="shead"><span class="gemo lg">${esc(g.emoji)}</span><h3 style="flex:1">${esc(g.name)}<small class="small" style="display:block;font-weight:500">${esc(m.name)} · ${gAmt(g,g.target)} a week</small></h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${gPaused(g)?`<div class="banner">${icon('pause')}<span>Paused${g.until?` until ${md(g.until)}`:''}. Weeks while paused don’t count, so the streak is safe.</span></div>`:''}
 ${can&&!gPaused(g)?`<div class="card glog"><div class="glogrow"><div class="field" style="max-width:130px"><label for="g-amt">How many ${u.many}</label><input id="g-amt" type="number" inputmode="numeric" min="1" data-g="amt" value="${s.amt||''}" placeholder="${u.quick[0]}"></div>
  <div class="field"><label>When</label><div class="seg"><button class="${s.day!=='y'?'on':''}" data-a="goalday" data-id="t">Today</button><button class="${s.day==='y'?'on':''}" data-a="goalday" data-id="y">Yesterday</button></div></div></div>
  <div class="field"><label for="g-note">${esc(g.ask||'Anything to remember? (optional)')}${g.ask?' <span class="small">(optional)</span>':''}</label><input id="g-note" data-g="note" value="${esc(s.note||'')}" maxlength="140" placeholder="${g.unit==='min'&&/read/i.test(g.name)?'e.g. Finished chapter 6 of Wonder':'A few words'}"></div>
  <button class="btn pri" style="width:100%" data-a="goallog">Log it</button>${adm&&me!==g.who?`<p class="small" style="margin:8px 0 0">You’re logging for ${esc(m.name)}. Handy for younger kids.</p>`:''}</div>`:''}
 <div class="sh"><h2>Last 6 weeks</h2><span class="meta">The line is the weekly goal</span></div>
 <div class="card gweeks">${wk.map(w=>`<div class="gw ${w.ws===cws?'now':''}"><div class="gbar"><i style="height:${Math.min(100,w.v/Math.max(g.target,1)*100*0.8)}%;background:${w.v>=g.target?m.color:'color-mix(in srgb,'+m.color+' 45%,var(--surface2))'}"></i><b style="bottom:80%"></b></div><span>${w.p?'⏸':w.v>=g.target?'✓':w.v||'·'}</span><small>${w.ws===cws?'This wk':md(w.ws).replace(/^\w+ /,'')}</small></div>`).join('')}</div>
 <div class="sh"><h2>Recent</h2></div>${logs.length?`<div class="list">${logs.map(l=>`<div class="row glrow" style="--c:${m.color}"><div class="rbody"><div class="rname">+${gAmt(g,l.amt)} <span class="small">· ${l.date===TODAY?'Today':l.date===add(TODAY,-1)?'Yesterday':md(l.date)}${l.by&&l.by!==g.who?` · logged by ${esc(mem(l.by)?.name||'')}`:''}</span></div>${l.note?`<div class="rmeta gnote">“${esc(l.note)}”</div>`:''}</div>${can&&l.date>=add(TODAY,-7)?`<button class="iconbtn" data-a="goalunlog" data-id="${l.id}" aria-label="Remove this entry">${icon('x')}</button>`:''}</div>`).join('')}</div>`:'<div class="small">Nothing logged yet.</div>'}
 ${adm?`<div class="sfoot"><button class="btn" data-a="goaledit" data-id="${g.id}">Change goal</button>${gPaused(g)?`<button class="btn" data-a="goalresume" data-id="${g.id}">Resume</button>`:`<button class="btn" data-a="goalpause" data-id="${g.id}">Pause (off-season)</button>`}<span style="flex:1"></span><button class="btn danger" data-a="goaldel" data-id="${g.id}">${s.del?'Tap again to remove':'Remove'}</button></div>`:''}`}

/* ---------- add / suggest / change a goal ---------- */
function sGoalEdit(){const s=state.sheet,d=s.d,m=mem(d.who),adm=state.me&&isAdmin(state.me),isNew=!d.id,u=GUNIT[d.unit]||GUNIT.min,count=goalsOf(d.who).filter(g=>g.status==='active'&&g.id!==d.id).length;
 return `<div class="shead"><h3 style="flex:1">${isNew?(adm?`New goal for ${esc(m.name)}`:'Suggest a goal'):'Change goal'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${isNew?`<div class="field"><label>Ideas</label><div class="chips">${GIDEAS.map((x,i)=>`<button class="chip ${d.name===x.name?'on':''}" data-a="goalidea" data-id="${i}">${x.emoji} ${x.name}</button>`).join('')}</div></div>`:''}
 <div class="frow"><div class="field" style="max-width:90px"><label for="ge-emo">Emoji</label><input id="ge-emo" data-ge="emoji" value="${esc(d.emoji)}" maxlength="16" style="font-size:22px;text-align:center"></div>
  <div class="field"><label for="ge-name">Goal</label><input id="ge-name" data-ge="name" value="${esc(d.name)}" maxlength="40" placeholder="e.g. Read, Practice guitar, Learn about space"></div></div>
 <div class="field"><label>Count it in</label><div class="seg">${Object.entries(GUNIT).map(([k,x])=>`<button class="${d.unit===k?'on':''}" data-a="goalunit" data-id="${k}">${x.many[0].toUpperCase()+x.many.slice(1)}</button>`).join('')}</div></div>
 <div class="field" style="max-width:220px"><label for="ge-t">${u.many[0].toUpperCase()+u.many.slice(1)} each week</label><input id="ge-t" data-ge="target" type="number" inputmode="numeric" min="1" value="${d.target||''}"></div>
 <div class="field"><label for="ge-ask">Question when logging (optional)</label><input id="ge-ask" data-ge="ask" value="${esc(d.ask||'')}" maxlength="60" placeholder="e.g. What did you learn?"></div>
 ${count>=GMAX?`<div class="banner">${icon('alert')}<span>${esc(m.name)} already has ${count} goals. Two or three tends to work best; more can start to feel like homework.</span></div>`:''}
 ${!adm?`<p class="small">A parent will see your idea and can say yes, change it, or talk about it with you.</p>`:''}
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="goalsave">${isNew?(adm?'Add goal':'Send to a parent'):'Save'}</button></div>`}

Object.assign(A,{
 goalopen:d=>{state.sheet={type:'goal',id:d.id,enter:true,day:'t'};renderLayer()},
 goalq:async d=>{const g=GOALS.find(x=>x.id===d.id),n=+d.n;if(await act('goal_log',{gid:g.id,amt:n,date:TODAY})){const met=gWeek(g,monday(TODAY))>=g.target,was=gWeek(g,monday(TODAY))-n>=g.target;
  toast(met&&!was?`🎉 ${esc(g.name)}: goal met for the week!`:`+${gAmt(g,n)} ${esc(g.name.toLowerCase())}`);if(met&&!was)celebrate(mem(g.who).color)}},
 goalday:d=>{state.sheet.day=d.id;renderLayer()},
 goallog:async()=>{const s=state.sheet,g=GOALS.find(x=>x.id===s.id),n=Math.round(+s.amt||GUNIT[g.unit].quick[0]);if(!(n>0))return toast('Enter how many');
  const was=gWeek(g,monday(TODAY))>=g.target;if(await act('goal_log',{gid:g.id,amt:n,note:s.note||'',date:s.day==='y'?add(TODAY,-1):TODAY})){s.amt='';s.note='';renderLayer();
   const met=gWeek(g,monday(TODAY))>=g.target;toast(met&&!was?`🎉 Goal met for the week!`:'Logged');if(met&&!was)celebrate(mem(g.who).color)}},
 goalunlog:async d=>{if(await act('goal_unlog',{id:d.id})){renderLayer();toast('Removed')}},
 goaladd:d=>{state.sheet={type:'goaledit',enter:true,d:{who:d.id,name:'',emoji:'🌱',unit:'min',target:60,ask:''}};renderLayer()},
 goaledit:d=>{const g=GOALS.find(x=>x.id===d.id);state.sheet={type:'goaledit',enter:true,d:{...g}};renderLayer()},
 goalidea:d=>{const x=GIDEAS[+d.id];Object.assign(state.sheet.d,{name:x.name,emoji:x.emoji,unit:x.unit,target:x.target,ask:x.ask});renderLayer()},
 goalunit:d=>{const s=state.sheet.d;s.unit=d.id;s.target={min:60,session:3,page:100}[d.id];renderLayer()},
 goalsave:async()=>{const d=state.sheet.d;if(!d.name.trim())return toast('Give the goal a name');if(!(+d.target>0))return toast('Enter a weekly amount');
  const adm=isAdmin(state.me);if(await act('goal_save',{goal:d})){state.sheet=null;renderLayer();render();toast(d.id?'Goal updated':adm?'Goal added':'Sent. A parent will take a look.')}},
 goalok:async d=>{if(await act('goal_decide',{gid:d.id,ok:true}))toast('Goal added. They’ll get a note.')},
 goalno:async d=>{if(await act('goal_decide',{gid:d.id,ok:false}))toast('Okay. They’ll get a kind note to talk about it.')},
 goalpause:async d=>{if(await act('goal_pause',{gid:d.id,until:add(TODAY,90)})){renderLayer();toast('Paused. The streak is safe.')}},
 goalresume:async d=>{if(await act('goal_pause',{gid:d.id,until:null})){renderLayer();toast('Resumed')}},
 goaldel:async d=>{const s=state.sheet;if(!s.del){s.del=true;renderLayer();return}if(await act('goal_remove',{gid:d.id})){state.sheet=null;renderLayer();render();toast('Goal removed. Its history is kept.')}},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||!el.dataset)return;
 if(s.type==='goal'&&el.dataset.g)s[el.dataset.g]=el.value;
 if(s.type==='goaledit'&&el.dataset.ge)s.d[el.dataset.ge]=el.dataset.ge==='target'?el.value.replace(/[^0-9]/g,''):el.value});
