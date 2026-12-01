/* Homebase front end. Plain JavaScript, no build step.
   All data comes from the Worker (/api/*); every change goes through POST /api/action, which returns the fresh state.
   The server enforces every rule. The browser only hides buttons and gives friendly messages. */
/* Shared top-level scope: rewards.js (loaded after this file) uses these helpers. */
/* ---------- helpers ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P={tick:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3.5 4M17 6h3a3 3 0 0 1-3.5 4M12 14v4M8 21h8M10 18h4"/>',more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',chev:'<path d="M9 6l6 6-6 6"/>',left:'<path d="M15 6l-6 6 6 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',swap:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',move:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15h6M13 13l2 2-2 2"/>',trade:'<circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M14 4h4a2 2 0 0 1 2 2v4M18 8l2 2 2-2M10 20H6a2 2 0 0 1-2-2v-4M6 16l-2-2-2 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1 2.6 2 3C12 8 12 5 12 3z"/>',star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1-4.5-4.3 6.1-.8z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',chart:'<path d="M3 21h18M6 17v-6M11 17V5M16 17V9"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6 6 0 0 1 3.5 5.5"/>',pause:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 9v6M14 9v6"/>',print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v7M14 10V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a5 5 0 0 1-4.2-2.3L3.6 13.6a1.6 1.6 0 0 1 2.6-1.9L8 14"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',excuse:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
kitchen:'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 3.5-3 7h3"/>',bathroom:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',bedroom:'<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.5" r="2"/>',living:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2"/>',laundry:'<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3a4 4 0 0 1-8 0z"/>',outdoors:'<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 20c3-4 6-7 10-9"/>',pets:'<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14.5" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M8 17.5c0-3 1.9-5.5 4-5.5s4 2.5 4 5.5c0 1.6-1.4 2.5-4 2.5s-4-.9-4-2.5z"/>',garbage:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',maint:'<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',misc:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'};
/* Icons are line SVGs (P). Badges use emojis: icon() draws any name not in P as an emoji. */
const icon=(n,cls='')=>P[n]?`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`:`<span class="i emo ${cls}" aria-hidden="true">${n}</span>`;
const CATS={kitchen:'Kitchen',bathroom:'Bathrooms',bedroom:'Bedrooms',living:'Living spaces',laundry:'Laundry',outdoors:'Outdoors',pets:'Pets',garbage:'Garbage and recycling',maint:'Household maintenance',misc:'Miscellaneous'};
const DIFF={easy:'Easy',medium:'Medium',hard:'Hard'};
const COLORS=['#2F6BD8','#C33E7C','#7448CC','#0C8A7A','#D2691B','#B8860B','#3F7D20','#D1373A','#4B5563'];
const TEMPLATES=[
 ['Sweep kitchen floor','kitchen',15,'medium',['Pick up items from the floor','Sweep under the table','Sweep the whole floor','Empty the dustpan','Put the broom away']],
 ['Wipe kitchen counters','kitchen',5,'easy',[]],['Empty dishwasher','kitchen',10,'easy',['Top rack','Bottom rack','Silverware']],['Load dishwasher','kitchen',10,'easy',[]],
 ['Take out garbage','garbage',10,'easy',['Collect the bathroom bins','Take the bag to the curb','Put in a new bag']],['Take recycling out','garbage',10,'easy',[]],
 ['Clean bathroom sink','bathroom',10,'medium',['Clear the counter','Spray and scrub the sink','Wipe the faucet dry']],['Clean bathroom mirror','bathroom',5,'easy',[]],
 ['Clean toilet','bathroom',15,'hard',['Put on gloves','Scrub the bowl','Wipe the seat and lid','Wipe the base','Wash your hands']],
 ['Clean bathroom (full)','bathroom',30,'hard',['Mirror','Sink and counter','Toilet','Tub or shower','Floor','Empty the trash']],
 ['Vacuum living room','living',20,'medium',['Pick up the floor','Move the ottoman','Vacuum the rug','Vacuum under the couch']],['Dust furniture','living',25,'medium',['Living room','Dining room','Bedrooms']],
 ['Put away laundry','laundry',15,'medium',[]],['Fold towels','laundry',10,'easy',['Fold in thirds','Stack by size','Put them in the linen closet']],
 ['Make bed','bedroom',2,'easy',[]],['Clean bedroom','bedroom',20,'medium',['Clothes in the hamper','Toys and books away','Clear the desk','Make the bed']],
 ['Organize entryway','misc',15,'easy',[]],['Feed the dog','pets',2,'easy',[]]].map(([name,cat,min,diff,subs])=>({name,cat,min,diff,subs}));
/* dates: local calendar dates as YYYY-MM-DD, "today" comes from the server in the household timezone */
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const S=d=>d.toISOString().slice(0,10);
const add=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return S(d)};
const dow=s=>(D(s).getUTCDay()+6)%7;
const monday=s=>add(s,-dow(s));
const diff=(a,b)=>Math.round((D(a)-D(b))/864e5);
const DS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],DL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],ML=['January','February','March','April','May','June','July','August','September','October','November','December'];
const md=s=>`${MS[D(s).getUTCMonth()]} ${D(s).getUTCDate()}`;
const longDay=s=>`${DL[dow(s)]}, ${ML[D(s).getUTCMonth()]} ${D(s).getUTCDate()}`;
/* page headers: "Monday, Nov 30", and "Mon, Nov 30" on phones, so it fits on one line next to the buttons */
const headDay=s=>`<span class="dlong">${DL[dow(s)]}</span><span class="dshort">${DL[dow(s)].slice(0,3)}</span>, ${ML[D(s).getUTCMonth()].slice(0,3)} ${D(s).getUTCDate()}`;
const rel=s=>{const n=diff(s,TODAY);return n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':(n>1&&n<7)?DL[dow(s)]:`${DS[dow(s)]}, ${md(s)}`};
const relLow=s=>{const r=rel(s);return /^(Today|Tomorrow|Yesterday)$/.test(r)?r.toLowerCase():r};
const doneWhen=o=>`${DS[dow(o.doneDate)]}, ${md(o.doneDate)} @ ${String(o.at).toUpperCase()}`;
const metaLine=parts=>`<span class="mpl">${parts.filter(Boolean).map(x=>`<span class="mp">${x}</span>`).join('')}</span>`;
/* hide a separator dot when the next detail wraps onto a new line */
const fixSeps=()=>document.querySelectorAll('.mpl').forEach(l=>{const k=[...l.children];k.forEach(c=>c.classList.remove('eol'));const t=k.map(c=>c.offsetTop);k.forEach((c,i)=>{if(i<k.length-1&&t[i+1]>t[i])c.classList.add('eol')})});
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

/* ---------- data from the server ---------- */
let TODAY=new Date().toISOString().slice(0,10),WS=monday(TODAY);
let household={name:'',rules:{}},members=[],stats={},fam={streak:0,best:0,perfect:0},chores=[],vols=[],occs={},trades=[],notes=[],log=[],pauses=[],rw=null;
const ZERO={streak:0,best:0,perfect:0,total:0,ontime:100,hours:0,months:0,team:0,early:0};
const state={boot:'loading',tab:'family',member:null,me:null,sheet:null,pin:null,toast:null,wk:0,filter:'all',admin:'overview',editor:null,achFor:null,report:0,online:navigator.onLine,rules:{},coolUntil:0,search:'',cat:'all',busy:false};
function applyState(s){household=s.household;TODAY=s.household.today;WS=monday(TODAY);state.rules=s.household.rules;members=s.members;stats=s.stats||{};fam=s.fam||fam;
 chores=s.chores.filter(c=>c.kind==='recurring');vols=s.chores.filter(c=>c.kind==='oneoff').map(c=>({...c,date:c.rule.date,by:c.who,flex:true}));
 occs=Object.fromEntries(s.occs.map(o=>[o.id,o]));trades=s.trades;notes=s.notes;log=s.log;
 pauses=s.pauses.map(p=>({...p,scope:p.who?`${mem(p.who)?.name||'Someone'}’s chores`:'Whole family'}));
 rw=s.rewards||null;if(s.badges)BADGES=s.badges;if(s.measures)MEASURES=s.measures;BV=s.bv||{};FBV=s.fbv||{};FEV=s.fev||{};GOALS=s.goals||null;GLOGS=s.glogs||[];CHEERS=s.cheers||[];if(typeof STORE!=='undefined'){STORE=(s.store&&s.store.items)||[];CASHQ=(s.store&&s.store.cash)||[]}if(typeof PUSH!=='undefined'){PUSH=s.push||null;if(PUSH&&PUSH.key&&pushSub===undefined)pushRefresh();setTimeout(pushBadge,0)}state.me=s.me?s.me.id:null;if(state.boot!=='ready'){let back=false;try{back=!!sessionStorage.getItem('hb-where')}catch{}const me0=s.me&&members.find(m=>m.id===s.me.id);if(!back&&me0&&me0.role!=='admin'&&state.tab==='family')state.tab='mine'}state.boot='ready';if(state.member&&!mem(state.member))state.member=null;touch()}
/* the other copies of a chore made for several people at once */
const choreGroup=id=>{const c=chores.find(x=>x.id===id);return c&&c.grp?chores.filter(x=>x.grp===c.grp&&x.id!==id&&x.status!=='archived'):[]};
const chore=id=>chores.find(c=>c.id===id)||vols.find(v=>v.id===id)||{name:'Chore',cat:'misc',min:0,subs:[],flex:true};
const oc=o=>({...chore(o.cid),...(o.snap||{})});
const mem=id=>members.find(m=>m.id===id);
const memOr=id=>mem(id)||{id,name:'Someone',color:'#4B5563',role:'member'};
const active=()=>members.filter(m=>m.active);
const isAdmin=id=>mem(id)?.role==='admin';
const perWeek=r=>r.k==='daily'?7:r.k==='weekly'?r.d.length:r.k==='biweekly'?r.d.length/2:r.k==='monthly'?12/52:0;
const ord=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
const ruleText=r=>r.k==='daily'?'Every day':r.k==='weekly'?(r.d.length===7?'Every day':r.d.map(i=>DS[i]).join(', ')):r.k==='biweekly'?'Every other '+r.d.map(i=>DL[i]).join(', '):r.k==='monthly'?(r.weekday!=null?`${{1:'First',2:'Second',3:'Third',4:'Fourth','-1':'Last'}[r.nth]} ${DL[r.weekday]} of each month`:`Monthly on the ${ord(r.day)}`):`Once, ${md(r.date||TODAY)}`;
const all=()=>Object.values(occs);
const live=o=>!['excused','canceled'].includes(o.status);
const late=o=>o.status==='open'&&(o.returned?add(monday(o.orig),6):o.due)<TODAY; /* a sent-back chore can be redone on time until its week ends */
const daysLate=o=>diff(TODAY,o.due);
const minOf=o=>oc(o).min||0;

/* ---------- API ---------- */
async function api(path,body,opt={}){let r,d;
 try{r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(opt.poll?{'x-poll':'1'}:{})},body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store'})}
 catch{state.online=false;if(!opt.quiet)render();throw new Error('You’re offline. Nothing was saved.')}
 if(!state.online){state.online=true}
 d=await r.json().catch(()=>({error:'The server sent something unexpected. Please try again.'}));
 if(d.setup){state.boot='setup';render();return null}
 if(d.join){state.boot='join';household={name:d.household,rules:{}};render();return null}
 if(!r.ok){if(d.code==='locked'){state.me=null}const e=new Error(d.error||'Something went wrong.');e.data=d;throw e}
 if(d.household)applyState(d);return d}
let tapped=null,tappedAt=0,workingOn=null;
// the screen can redraw between the tap and the save (a field committing), so find the button again by what it does
const markWorking=()=>{const k=workingOn;if(!k)return;const sel=`[data-a="${k.a}"]`+(k.id?`[data-id="${CSS.escape(k.id)}"]`:'');
 const b=(k.el&&k.el.isConnected&&k.el)||layer.querySelector(sel)||app.querySelector(sel);if(!b)return;b.classList.add('working');if(b.offsetWidth<72||b.classList.contains('sw'))b.classList.add('pulse')};
const working=on=>{document.documentElement.classList.toggle('acting',on);
 if(!on){workingOn=null;document.querySelectorAll('.working').forEach(x=>x.classList.remove('working','pulse'));return}
 workingOn=tapped&&Date.now()-tappedAt<1500?{el:tapped,a:tapped.dataset.a,id:tapped.dataset.id}:null;markWorking()};
async function act(type,payload={}){if(state.busy)return null;state.busy=true;working(true);
 try{const d=await api('action',{type,...payload});state.busy=false;working(false);render();return d||{}}
 catch(e){state.busy=false;working(false);render();toast(esc(e.message));return null}}
// Idle refresh asks the server whether anything changed (version, day, who's unlocked) before loading data.
/* Instant taps: checking a step or a chore shows right away and saves in the background, one at a time per chore, in order.
   The server answers with a short "saved"; a full refresh follows once the taps settle. A failed save is undone with a message. */
let pendingSaves=0,syncT;const saveQ={};
function saveBg(key,body){pendingSaves++;const p=(saveQ[key]||Promise.resolve()).catch(()=>{}).then(()=>api('action',{...body,light:true},{quiet:true}));saveQ[key]=p;
 p.finally(()=>{pendingSaves--;clearTimeout(syncT);syncT=setTimeout(()=>{if(!pendingSaves)refresh(false)},700)}).catch(()=>{});return p}
const doneNow=o=>{const was={subs:[...o.subs],status:o.status,doneDate:o.doneDate,at:o.at,onTime:o.onTime};
 Object.assign(o,{status:'done',doneDate:TODAY,at:new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).toLowerCase(),onTime:o.due>=TODAY});return was};
/* a chore just finished (already shown as done): celebrate, with Undo; the save runs behind it */
function finishNow(o,save){const m=memOr(o.who),was=doneNow(o);state.sheet=null;const t=todayOf(o.who),left=t.total-t.done+overdueOf(o.who).length;celebrate(m.color);render();
 toast(left?`Nice work, ${esc(m.name)}! ${plural(left,'chore')} to go.`:`That’s everything, ${esc(m.name)}. Great job!`,()=>{Object.assign(o,was);if(save.body.type==='sub')o.subs=[...was.subs];render();saveBg(o.id,{type:'uncomplete',id:o.id}).catch(e=>toast(esc(e.message)))});
 saveBg(o.id,save.body).catch(e=>{Object.assign(o,was);if(save.revertSubs)o.subs=save.revertSubs;render();renderLayer();toast(esc(e.message))})}
const refresh=(quiet)=>(quiet&&pendingSaves?Promise.resolve():api(quiet?`state?v=${household.version??''}&d=${TODAY}&m=${state.me||''}`:'state',null,{poll:!!quiet,quiet}).then(d=>{if(d&&!d.unchanged)render()})).catch(()=>{});

/* ---------- UI pieces ---------- */
const av=(m,cls='')=>m.photo?`<span class="av ph ${cls}" style="--c:${m.color}" aria-hidden="true"><img src="${esc(m.photo)}" alt=""></span>`:`<span class="av ${cls}" style="--c:${m.color}" aria-hidden="true">${esc((m.name||'?')[0])}</span>`;
const ring=(p,size,sw,color,inner)=>{const r=(size-sw)/2,c=2*Math.PI*r;return `<div class="ringwrap"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${sw}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.min(1,p))}" transform="rotate(-90 ${size/2} ${size/2})" style="transition:stroke-dashoffset .5s"/></svg><div class="in">${inner}</div></div>`};
const bar=(p,cls='')=>`<div class="bar ${cls}"><i style="width:${Math.round(Math.min(1,p||0)*100)}%"></i></div>`;
const pct=(a,b)=>b?Math.round(a/b*100):0;
function head(title,sub,back){return `<div class="top"><div>${back?`<button class="back" data-a="${back}">${icon('left')}Back</button>`:''}<h1>${title}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="tools">${tools()}</div></div>${state.online?'':`<div class="offline" role="status">${icon('alert')}You’re offline. Checking off chores is paused until you reconnect.</div>`}`}
const myNotes=()=>notes.filter(n=>!state.me?true:n.to===state.me||(n.to==='admins'&&isAdmin(state.me)));
function tools(){const n=state.me?myNotes().filter(x=>x.unread).length:0;const me=state.me&&mem(state.me);
 const bal=rwHeaderChip()!=='';return (me&&me.role==='admin'?`<button class="iconbtn qadd" data-a="quick" aria-label="Add something">${icon('plus')}</button>`:'')+`<button class="iconbtn" data-a="tab" data-t="notifications" aria-label="Notifications">${icon('bell')}${n?`<span class="n">${n}</span>`:''}</button>`+
 (me&&bal?whoBal(me):me?`<button class="who" data-a="lock" aria-label="Lock ${esc(me.name)}">${av(me,'sm')}<span>${esc(me.name)}</span><span class="lk">${icon('lock')}</span></button>`:`<button class="who locked" data-a="unlock">${icon('unlock')}<span>Unlock</span></button>`)}
/* a kid with rewards: their balance lives in the profile button (tap it for rewards; the lock still locks) */
function whoBal(me){const x=rw.money[me.id];return `<div class="who split"><button class="who-bal" data-a="rwpage" data-id="${me.id}" aria-label="${esc(me.name)}’s rewards: ${usd(x.balance,1)} to be paid">${av(me,'sm')}<span class="who-n">${esc(me.name)}</span><b>${x.balance>0?'🎉 ':''}${usd(x.balance,1)}</b></button><button class="lk" data-a="lock" aria-label="Lock ${esc(me.name)}">${icon('lock')}</button></div>`}
function row(o,opt={}){const c=oc(o),m=memOr(o.who),done=o.status==='done',isLate=late(o);const n=o.subs.length,d=o.subs.filter(Boolean).length;const tags=[];
 if(isLate)tags.push(`<span class="tag late">${icon('clock')}${plural(daysLate(o),'day')} late</span>`);
 if(done&&!o.onTime)tags.push(`<span class="tag late">Completed late</span>`);
 if(o.status==='superseded')tags.push(`<span class="tag">Replaced</span>`);
 if(o.status==='excused')tags.push(`<span class="tag">Excused</span>`);
 if(o.due!==o.orig&&!isLate)tags.push(`<span class="tag">Moved from ${DS[dow(o.orig)]}</span>`);
 if(o.who!==o.origWho&&o.origWho)tags.push(`<span class="tag">Traded</span>`);
 if(o.pending)tags.push(`<span class="tag sun">Trade pending</span>`);
 if(o.vol&&!(o.status==='open'&&rwChoreTags(o)))tags.push(`<span class="tag ok" title="An extra chore. It counts toward badges and never against a streak.">Extra chore</span>`);
 if(o.returned&&!done)tags.push(`<span class="tag late redo-t">${icon('redo')}<span>${o.returnedBy&&mem(o.returnedBy)?`${esc(mem(o.returnedBy).name)} sent it back`:'Sent back'}: “${esc(o.returned)}”${o.vol?'':' · Redo by Sunday'}</span></span>`);
 if(chore(o.cid).flex===false&&!o.vol&&!done)tags.push(`<span class="tag">${icon('lock')}Fixed</span>`);
 if(!done&&o.status==='open'){const rt=rwChoreTags(o);if(rt)tags.push(rt)}
 if(done){const cs=cheersOf('chore',o.id).filter(c=>c.by!==state.me);if(cs.length)tags.push(`<span class="tag cheer">${cs.map(c=>`${c.e} ${esc(memOr(c.by).name)}`).join(' · ')}</span>`)}
 const meta=metaLine([opt.who?`${av(m)}${esc(m.name)}`:'',opt.date?rel(o.due):'',`${c.min} min`,n&&!done?`${d} of ${n} steps`:'',done&&o.at?`Completed ${doneWhen(o)}`:'']);
 return `<div tabindex="0" role="button" class="row ${done?'is-done':''} ${isLate?'is-late':''} ${['excused','superseded','canceled'].includes(o.status)?'is-muted':''} ${opt.next?'next':''}" data-a="open" data-id="${o.id}" style="--c:${m.color}">
 ${state.ckSure===o.id&&!done?`<button class="check sure" data-a="check" data-id="${o.id}" aria-label="Confirm: mark ${esc(m.name)}’s ${esc(c.name)} done">${icon('tick')}Mark ${esc(m.name)}’s done?</button>`:`<button class="check" data-a="check" data-id="${o.id}" aria-label="${done?'Open':'Complete'} ${esc(c.name)}" ${!state.online&&!done?'disabled':''}>${done?icon('tick'):''}</button>`}
 <span class="cico">${icon(c.cat)}</span><div class="rbody"><div class="rname">${esc(c.name)}</div><div class="rmeta">${meta}${tags.join('')}</div>${n&&!done&&d?`<div class="mini"><i style="width:${d/n*100}%"></i></div>`:''}</div>${done&&canCheer('chore',o.who)?(()=>{const on=cheersOf('chore',o.id).some(c=>c.by===state.me);return `<button class="cheer1 ${on?'on':''}" data-a="cheer" data-k="chore" data-t="${o.id}" data-e="❤️" aria-label="${on?'Take back your cheer':'Cheer'} ${esc(c.name)}" aria-pressed="${on}">${on?'❤️':'♡'}</button>`})():icon('chev','chev')}</div>`}

/* ---------- derived ---------- */
function weekOf(mid,ws=WS){const L=all().filter(o=>o.who===mid&&monday(o.orig)===ws&&live(o)&&!o.vol&&!(o.status==='superseded'&&!state.rules.supersedeMiss));const d=L.filter(o=>o.status==='done');
 const fail=L.some(o=>late(o)||(o.status==='done'&&!o.onTime)||o.status==='superseded');
 const min=L.reduce((s,o)=>s+minOf(o),0),dmin=d.reduce((s,o)=>s+minOf(o),0);
 return{L,done:d.length,total:L.length,pct:L.length?d.length/L.length:0,status:!L.length?'none':fail?'missed':ws<WS?(d.length===L.length?'perfect':'pending'):'track',min,dmin,left:min-dmin}}
function todayOf(mid){const L=all().filter(o=>o.who===mid&&o.due===TODAY&&live(o)&&o.status!=='superseded');return{L,done:L.filter(o=>o.status==='done').length,total:L.length,left:L.filter(o=>o.status==='open').reduce((s,o)=>s+minOf(o),0)}}
const redoOf=mid=>all().filter(o=>o.who===mid&&o.status==='open'&&o.returned&&o.due<TODAY&&!late(o)).sort((a,b)=>a.due<b.due?-1:1); /* sent back, still in its redo window */
const overdueOf=mid=>all().filter(o=>o.who===mid&&late(o)).sort((a,b)=>a.due<b.due?-1:1);
const leftMin=mid=>todayOf(mid).left+[...overdueOf(mid),...redoOf(mid)].reduce((s,o)=>s+minOf(o),0);
function weeklyLoad(exclude){const r={};members.forEach(m=>r[m.id]=0);chores.filter(c=>c.status==='active'&&c.who&&c.id!==exclude&&r[c.who]!==undefined).forEach(c=>r[c.who]+=Math.round(c.min*perWeek(c.rule)));return r}

/* ---------- boot screens ---------- */
function vSetup(){const f=state.setupForm||(state.setupForm={token:'',household:'',passphrase:'',name:'',color:COLORS[0],pinLength:4,pin:'',pin2:'',personal:false,err:''});
 return `<div class="boot"><form class="bootcard" data-form="setup"><span class="logo"><img src="/icons/icon-192.png" alt=""></span><h1>Set up your household</h1><p>This runs once. You’ll be the first parent, and you can add everyone else next.</p>
 <div class="field"><label for="s-token">Setup code</label><input id="s-token" data-s="token" autocomplete="off" value="${esc(f.token)}" placeholder="The SETUP_TOKEN you saved in GitHub"></div>
 <div class="field"><label for="s-hh">Household name</label><input id="s-hh" data-s="household" value="${esc(f.household)}" placeholder="e.g. The Andersons"></div>
 <div class="field"><label for="s-pass">Household passphrase</label><input id="s-pass" data-s="passphrase" value="${esc(f.passphrase)}" autocomplete="new-password" placeholder="At least 8 characters"><span class="small">Each new phone or tablet asks for this once. It keeps the app private.</span></div>
 <div class="field"><label for="s-name">Your name</label><input id="s-name" data-s="name" value="${esc(f.name)}" placeholder="e.g. Dad"></div>
 <div class="field"><label>Your color</label><div class="swatches">${COLORS.map(c=>`<button type="button" class="${f.color===c?'on':''}" style="--c:${c}" data-a="scolor" data-id="${c}" aria-label="Color ${c}"></button>`).join('')}</div></div>
 <div class="field"><label>PIN length for everyone</label><div class="seg">${[4,5,6].map(n=>`<button type="button" class="${f.pinLength===n?'on':''}" data-a="splen" data-id="${n}">${n} digits</button>`).join('')}</div></div>
 <div class="frow"><div class="field"><label for="s-pin">Your PIN</label><input id="s-pin" data-s="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="${f.pinLength}" value="${esc(f.pin)}"></div><div class="field"><label for="s-pin2">PIN again</label><input id="s-pin2" data-s="pin2" type="password" inputmode="numeric" autocomplete="off" maxlength="${f.pinLength}" value="${esc(f.pin2)}"></div></div>
 <label class="check-line"><input type="checkbox" data-s="personal" ${f.personal?'checked':''}>This is my personal phone (stays unlocked longer)</label>
 <div class="formerr" role="alert">${esc(f.err)}</div><button class="btn pri big" type="submit">Create household</button></form></div>`}
function vJoin(){const f=state.joinForm||(state.joinForm={passphrase:'',personal:false,err:''});
 return `<div class="boot"><form class="bootcard" data-form="join"><span class="logo"><img src="/icons/icon-192.png" alt=""></span><h1>${esc(household.name||'Homebase')}</h1><p>Enter the household passphrase to use this device. You only need to do this once.</p>
 <div class="field"><label for="j-pass">Household passphrase</label><input id="j-pass" data-j="passphrase" type="password" autocomplete="current-password" value="${esc(f.passphrase)}"></div>
 <label class="check-line"><input type="checkbox" data-j="personal" ${f.personal?'checked':''}>This is my personal phone (stays unlocked for 2 hours instead of ${state.rules.timeout||5} minutes)</label>
 <div class="formerr" role="alert">${esc(f.err)}</div><button class="btn pri big" type="submit">Continue</button></form></div>`}

/* ---------- views ---------- */
function vFamily(){
 const T=all().filter(o=>o.due===TODAY&&live(o)&&o.status!=='superseded'),td=T.filter(o=>o.status==='done').length;
 const W=all().filter(o=>monday(o.orig)===WS&&live(o)&&!o.vol),wd=W.filter(o=>o.status==='done').length;
 const od=all().filter(late);const left=T.length-td;const act=active();
 const onTrack=act.filter(m=>['track','none'].includes(weekOf(m.id).status)).length;
 const admin=state.me&&isAdmin(state.me);
 let html=head(headDay(TODAY),T.length?`${left?`${plural(left,'chore')} left today`:'Everything for today is done'}${od.length?` · ${od.length} running late`:''}`:esc(household.name));
 html+=needsYou();
 if(!chores.length&&!vols.length){html+=`<div class="card onboard"><h2>Welcome to ${esc(household.name)}</h2><ol><li>Add each family member with a color and a PIN.</li><li>Add your chores and choose who does each one.</li><li>Install the app on each phone and the family iPad.</li></ol>${admin?`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="atab" data-id="members">${icon('users')}Add family members</button><button class="btn" data-a="atab" data-id="chores">${icon('plus')}Add chores</button><button class="btn" data-a="imp">${icon('copy')}Import a spreadsheet</button></div>`:`<button class="btn pri" data-a="admin">${icon('unlock')}Unlock as a parent to start</button>`}</div>`}
 else html+=`<div class="card hero"><div class="herotop">${ring(T.length?td/T.length:1,132,14,'var(--ink)',`<div class="big">${T.length?pct(td,T.length):100}%</div><div class="sm">today</div>`)}</div>
 <div><p class="herotext"><b>${td} of ${T.length}</b> of today’s chores are done. ${onTrack===act.length?'Everyone is on track for a perfect week.':`<b>${onTrack} of ${act.length}</b> are still on track for a perfect week.`}</p>
 <div class="tiles"><div class="tile"><b>${W.length?pct(wd,W.length):0}%</b><span>This week</span></div><div class="tile"><b>${left}</b><span>Left today</span></div><div class="tile ${od.length?'warn':''}"><b>${od.length}</b><span>Overdue</span></div><div class="tile sun"><b>${fam.streak} wk${fam.streak===1?'':'s'}</b><span>Family streak</span></div></div></div></div>`;
 html+=rwFamilyHome();
 html+=`<div class="sh"><h2>Everyone</h2><span class="meta">Tap a person to see their chores</span></div><div class="mgrid">`;
 act.forEach(m=>{const t=todayOf(m.id),w=weekOf(m.id),o=overdueOf(m.id),hs=stats[m.id]||ZERO;
  html+=`<button class="mcard" data-a="member" data-id="${m.id}" style="--c:${m.color}"><div class="mhead">${av(m,'lg')}<div><div class="mname">${esc(m.name)}</div><div class="mrole">${m.role==='admin'?'Parent':'Child'}</div></div></div>
  <div><div class="mstat"><span>Today</span><b>${t.total?`${t.done} of ${t.total}`:'Free day'}</b></div>${bar(t.total?t.done/t.total:1)}</div>
  <div><div class="mstat"><span>This week</span><b>${w.done} of ${w.total}</b></div>${bar(w.pct,'thin')}</div>
  <div class="mfoot"><span class="pill ${hs.streak?'':'mute'}">${icon('flame')}${hs.streak} wk</span>${o.length?`<span class="tag late">${o.length} late</span>`:''}${leftMin(m.id)?`<span class="tag">${leftMin(m.id)} min left</span>`:`<span class="tag ok">${icon('check')}All done</span>`}</div></button>`});
 html+=`</div>`;
 const open=vols.filter(v=>!v.by&&v.claimable&&v.status==='active');
 html+=`<div class="sh"><h2>Up for grabs</h2>${admin?`<button class="btn sm" data-a="oneoff">${icon('plus')}Add one</button>`:'<span class="meta">Bonus chores anyone can claim</span>'}</div>`;
 html+=open.length?`<div class="list">${open.map(v=>grabRow(v,admin)).join('')}</div>`:`<div class="empty"><b>Nothing up for grabs</b>Parents can post bonus chores here.</div>`;
 return html}

/* who can claim an up-for-grabs chore (null = anyone) */
const canGrab=(v,id)=>{const g=v.grab,m=mem(id);if(!g)return true;if(!m)return false;return g.k==='children'?m.role!=='admin':(g.ids||[]).includes(id)};
const grabWho=v=>{const g=v.grab;return !g?'':g.k==='children'?'Kids only':`Only ${esc(andList((g.ids||[]).map(id=>memOr(id).name)))}`};
const grabRow=(v,admin)=>`<div class="row" ${admin?`tabindex="0" role="button" data-a="edit" data-id="${v.id}"`:''} style="--c:var(--ink)"><span class="cico" style="--c:var(--sun)">${icon(v.cat)}</span><div class="rbody"><div class="rname">${esc(v.name)}</div><div class="rmeta">${v.min} min · ${DIFF[v.diff]}${v.date>TODAY?` · from ${rel(v.date)}`:''} · counts toward badges, never against a streak${rwGrabTags(v)||grabWho(v)?`<div class="rmeta" style="margin-top:4px">${rwGrabTags(v)}${grabWho(v)?`<span class="tag">${grabWho(v)}</span>`:''}</div>`:''}</div></div>${!state.me||canGrab(v,state.me)?`<button class="btn sm" data-a="claim" data-id="${v.id}">${icon('hand')}Claim</button>`:''}</div>`;
/* on someone's page (from Family): everyone else one tap away, with what they have left today */
function personSwitch(id){const P=active().slice().sort((a,b)=>(a.role==='admin')-(b.role==='admin'));if(P.length<2)return'';
 setTimeout(()=>{const c=document.querySelector('.pswitch .on');if(c){const r=c.parentElement;r.scrollLeft=c.offsetLeft-(r.clientWidth-c.offsetWidth)/2}},0);
 return `<nav class="pswitch" aria-label="Switch person">${P.map(m=>{const t=todayOf(m.id),n=t.L.filter(o=>o.status==='open').length+overdueOf(m.id).length;
  return `<button class="pchip ${m.id===id?'on':''}" data-a="member" data-id="${m.id}" style="--c:${m.color}" ${m.id===id?'aria-current="page"':''}>${av(m,'sm')}<span>${esc(m.name)}</span>${n?`<em>${n} left</em>`:t.total?'<em class="ok">✓</em>':''}</button>`}).join('')}</nav>`}
function vMember(id){const m=mem(id);if(!m)return vFamily();const t=todayOf(id),w=weekOf(id),hs=stats[id]||ZERO,od=overdueOf(id);
 const canEdit=state.me&&(state.me===id||isAdmin(state.me));
 const todays=t.L.slice().sort((a,b)=>(a.status==='done')-(b.status==='done'));
 const redo=redoOf(id);const next=[...od,...redo,...todays].find(o=>o.status==='open');
 const up=all().filter(o=>o.who===id&&o.due>TODAY&&o.due<=add(TODAY,4)&&live(o)).sort((a,b)=>a.due<b.due?-1:1);
 const comp=all().filter(o=>o.who===id&&o.status==='done'&&o.doneDate&&o.doneDate>=add(TODAY,-2)).sort((a,b)=>a.doneDate<b.doneDate?1:-1);
 let html=head(`${esc(m.name)}’s chores`,headDay(TODAY),state.tab==='family'?'tab" data-t="family':'');
 if(state.tab==='family')html+=personSwitch(id);
 html+=`<div class="card phead" style="--c:${m.color}">${ring(t.total?t.done/t.total:1,92,10,m.color,canEdit?`<button class="avbtn" data-a="photo" data-id="${id}" aria-label="Change ${esc(m.name)}’s photo">${av(m,'xl')}<span class="cam">${icon('camera')}</span></button>`:av(m,'xl'))}<div><div style="font-size:19px;font-weight:800;letter-spacing:-.01em">${t.total-t.done?`${plural(t.total-t.done,'chore')} to go today`:redoOf(id).length?'Today’s chores are done':t.total?'All done for today!':'No chores today'}${od.length?` · <b style="color:var(--late)">${od.length} late</b>`:''}${redoOf(id).length?` · <b style="color:var(--late)">${redoOf(id).length} to redo</b>`:''}</div><div class="mfoot" style="margin-top:8px"><span class="pill ${hs.streak?'':'mute'}">${icon('flame')}${hs.streak?`${hs.streak}-week streak`:'Start a streak this week'}</span>${hs.streak&&hs.streak>=hs.best?'<span class="tag sun">Personal best</span>':''}</div></div>
 <div class="pstats"><div class="tile"><b>${t.done}/${t.total}</b><span>Today</span></div><div class="tile"><b>${Math.round(w.pct*100)}%</b><span>This week</span></div><div class="tile"><b>${hs.best} wk</b><span>Best streak</span></div><div class="tile"><b>${hs.ontime}%</b><span>On time</span></div><div class="tile"><b>${leftMin(id)} min</b><span>Left</span></div></div></div>`;
 if(!canEdit)html+=`<div class="note">${icon('lock')}<div>${state.me?`You’re unlocked as <b>${esc(mem(state.me).name)}</b>. You can look, but only ${esc(m.name)} or a parent can check these off.`:`Anyone can look. To check off a chore, tap it and enter ${esc(m.name)}’s PIN.`}</div></div>`;
 html+=rwMemberStrip(id);
 html+=`<div class="two"><div>`;
 if(next)html+=`<div class="sh" style="margin-bottom:6px"><h2>Up next</h2></div>${row(next,{next:true,date:next.due!==TODAY})}`;
 const odRest=od.filter(o=>o!==next);if(odRest.length)html+=`<div class="grouphead late">${icon('alert')}Also overdue <span class="count">${odRest.length}</span></div><div class="list">${odRest.map(o=>row(o,{date:true})).join('')}</div>`;
 const redoRest=redo.filter(o=>o!==next);if(redoRest.length)html+=`<div class="grouphead late">${icon('redo')}Sent back to redo <span class="count">by Sunday</span></div><div class="list">${redoRest.map(o=>row(o,{date:true})).join('')}</div>`;
 html+=`<div class="grouphead">Today <span class="count">${t.done} of ${t.total} done</span></div>`;
 const rest=todays.filter(o=>o!==next);
 html+=t.total?(rest.length?`<div class="list">${rest.map(o=>row(o)).join('')}</div>`:'<div class="small">That’s everything for today.</div>'):`<div class="empty"><b>Free day</b>Nothing scheduled today.</div>`;
 const grabs=state.me===id&&!isAdmin(id)?vols.filter(v=>!v.by&&v.claimable&&v.status==='active'&&v.date<=TODAY&&canGrab(v,id)):[];
 if(grabs.length)html+=`<div class="grouphead">${icon('hand')}Up for grabs <span class="count">Bonus · first to claim gets it</span></div><div class="list">${grabs.map(v=>grabRow(v,false)).join('')}</div>`;
 if(state.me&&isAdmin(state.me))html+=`<button class="addrow" data-a="dayadd" data-id="${TODAY}" data-who="${id}">${icon('plus')}Add a chore for ${esc(m.name)}</button>`;
 if(typeof storeStrip==='function')html+=storeStrip(id);
 if(typeof goalsSection==='function')html+=goalsSection(id);
 html+=`</div><div><div class="grouphead">Coming up <span class="count">next 4 days</span></div>${up.length?`<div class="list">${up.map(o=>row(o,{date:true})).join('')}</div>`:'<div class="empty"><b>Nothing scheduled</b>Enjoy the break.</div>'}
 <div class="grouphead">Recently done</div>${comp.length?`<div class="list">${comp.slice(0,6).map(o=>row(o)).join('')}</div>`:'<div class="small">Nothing in the last few days.</div>'}
 <div class="sh"><h2>Badges</h2><button class="link" data-a="ach" data-id="${id}">See all${icon('chev')}</button></div>${(()=>{const e=badgesFor(id).filter(b=>b.on);return e.length?`<div class="badges">${e.slice(-3).map(b=>badgeCard(b,id)).join('')}</div>`:'<div class="small">The first badge comes with the first finished chore.</div>'})()}</div></div>`;
 return html}

function vMine(){if(state.me)return vMember(state.me);
 return head('Who’s doing chores?','Pick your name. You’ll only need your PIN when you check something off.')+`<div class="mgrid">${active().map(m=>`<button class="mcard" data-a="member" data-id="${m.id}" style="--c:${m.color};align-items:center;text-align:center;padding:24px 16px">${av(m,'xl')}<div class="mname">${esc(m.name)}</div><div class="mrole">${todayOf(m.id).total-todayOf(m.id).done} left today</div></button>`).join('')}</div>`}

function sDayAdd(){const {date:d,who}=state.sheet,m=who&&mem(who);
 return `<div class="shead"><h3 style="flex:1">${m?`Add a chore for ${esc(m.name)}`:`Add a chore on ${DL[dow(d)]}, ${md(d)}`}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="gkinds gmodes"><button class="gkind" data-a="dayonce"><span>1️⃣</span><b>Just this once</b><small>${m?`A one-time chore for ${esc(m.name)}, today or another day`:`A one-time chore on ${md(d)}, for someone or up for grabs`}</small></button>
 <button class="gkind" data-a="dayrepeat"><span>🔁</span><b>It repeats</b><small>${m?'Every day, some days each week, every other week or once a month':`Starting ${md(d)}: every day, some days each week, every other week or once a month`}</small></button></div>`}
function vSchedule(){const ws=add(TODAY,state.wk*7); /* rolling 7 days starting today */const days=[...Array(7)].map((_,i)=>add(ws,i));
 const f=state.filter,fm=f!=='all'&&mem(f);const L=all().filter(o=>o.due>=ws&&o.due<=add(ws,6)&&(f==='all'||o.who===f)&&o.status!=='canceled');
 const order=id=>members.findIndex(m=>m.id===id);
 const byDay=d=>L.filter(o=>o.due===d).sort((a,b)=>order(a.who)-order(b.who));
 const loads=days.map(d=>byDay(d).filter(live).reduce((s,o)=>s+minOf(o),0)),mx=Math.max(30,...loads);
 const ex=pauses.filter(p=>p.from<=add(ws,6)&&p.to>=ws),adminNow=state.me&&isAdmin(state.me);
 let html=head('Schedule',state.wk===0?'Today and the next 6 days':state.wk>0?'The 7 days after that':`${plural(-state.wk,'week')} ago`);
 if(state.me&&isAdmin(state.me))html+=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin:-4px 0 12px"><button class="btn sm" data-a="board">${icon('cal')}Edit schedule</button><button class="btn sm" data-a="newchore">${icon('plus')}New chore</button></div>`;
 html+=`<div class="wkbar"><h2>${md(ws)} – ${md(add(ws,6))}</h2><button class="iconbtn" data-a="wk" data-d="-1" aria-label="Previous 7 days" ${state.wk<=-8?'disabled':''}>${icon('left')}</button>${state.wk?`<button class="btn sm" data-a="wk" data-d="0">Today</button>`:''}<button class="iconbtn" data-a="wk" data-d="1" aria-label="Next 7 days" ${state.wk>=1?'disabled':''}>${icon('chev')}</button></div>`;
 html+=`<div class="chips" style="margin-top:12px"><button class="chip ${f==='all'?'on':''}" data-a="filter" data-id="all">${icon('users')}Everyone</button>${active().map(m=>`<button class="chip ${f===m.id?'on':''}" data-a="filter" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>`;
 if(ex.length)html+=`<div class="banner" style="margin-top:12px">${icon('pause')}${ex.map(p=>`${esc(p.label)}: ${esc(p.scope)} paused ${md(p.from)}–${md(p.to)}`).join(' · ')}</div>`;
 const perDay=days.map(d=>{const by={};byDay(d).filter(live).forEach(o=>by[o.who]=(by[o.who]||0)+minOf(o));return members.filter(m=>by[m.id]).map(m=>({m,min:by[m.id]}))});
 html+=`<div class="load" role="img" aria-label="Minutes of chores per day, by person">${days.map((d,i)=>{const h=loads[i]?Math.max(6,loads[i]/mx*76):0;return `<div class="lday ${d===TODAY?'today':''}"><span class="lmin">${loads[i]}m</span><div class="lplot"><div class="lbar" style="height:${h}px">${perDay[i].map(s=>`<i style="flex:${s.min};background:${s.m.color}" title="${esc(s.m.name)}: ${s.min} min"></i>`).join('')}</div></div><span class="lname">${d===TODAY?'Today':DS[dow(d)]}<b>${D(d).getUTCDate()}</b></span></div>`}).join('')}</div>`;
 html+=`<div class="agenda">${days.map(d=>{const it=byDay(d);return `<div class="dayh ${d===TODAY?'today':''}"><b>${DL[dow(d)]}, ${md(d)}</b><small>${it.length?`${plural(it.length,'chore')} · ${it.filter(live).reduce((s,o)=>s+minOf(o),0)} min`:'Nothing scheduled'}</small></div>${it.length?`<div class="list">${it.map(o=>row(o,{who:f==='all'})).join('')}</div>`:''}${adminNow&&d>=TODAY?`<button class="addrow" data-a="dayadd" data-id="${d}"${fm?` data-who="${fm.id}"`:''}>${icon('plus')}Add a chore ${fm?`for ${esc(fm.name)} `:''}${d===TODAY?'today':`on ${DL[dow(d)]}`}</button>`:''}`}).join('')}</div>`;
 html+=`<div class="wgrid">${days.map(d=>{const it=byDay(d);return `<div class="wcol ${d===TODAY?'today':''}"><h4><b>${DS[dow(d)]} ${D(d).getUTCDate()}</b><span>${it.filter(live).reduce((s,o)=>s+minOf(o),0)}m</span></h4>${it.map(o=>{const c=oc(o),m=memOr(o.who);return `<button class="wi ${o.status==='done'?'done':''} ${late(o)?'late':''}" data-a="open" data-id="${o.id}" style="--c:${m.color}"><span>${esc(c.name)}</span><small>${esc(m.name)} · ${c.min}m${late(o)?` · ${daysLate(o)}d late`:''}${o.due!==o.orig?' · moved':''}${o.pending?' · trade pending':''}</small></button>`}).join('')||(adminNow&&d>=TODAY?'':'<div class="small" style="padding:4px">—</div>')}${adminNow&&d>=TODAY?`<button class="addrow sm" data-a="dayadd" data-id="${d}"${fm?` data-who="${fm.id}"`:''} aria-label="Add a chore ${fm?`for ${esc(fm.name)} `:''}on ${DL[dow(d)]}, ${md(d)}">${icon('plus')}Add</button>`:''}</div>`}).join('')}</div>`;
 return html+`<p class="small" style="margin-top:16px">To move a chore, tap it and choose <b>Move</b>.${state.wk>=1?' Chores are scheduled two weeks ahead.':''}</p>`}

/* Achievements: the household's own list (parents edit it in Admin › Achievements); progress is worked out on the server. */
let BADGES=[],MEASURES={},BV={},FBV={},FEV={},GOALS=null,GLOGS=[];
function andList(l){return l.length<3?l.join(' and '):l.slice(0,-1).join(', ')+' and '+l[l.length-1]}
const badgeHint=b=>{if(b.stat==='every'){const x=FEV[b.k]||{},left=x.ok&&!x.d?active().filter(m=>(b.who==='all'||m.role!=='admin')&&!x.ok.includes(m.id)).map(m=>m.name):[];
  return `${b.d?esc(b.d):everyText(b)}${left.length?` · waiting on ${esc(andList(left))}`:''}`}
 if(!b.d&&typeof isGoalBadge==='function'&&isGoalBadge(b)&&typeof phrase==='function'){const t=phrase(b);return t[0].toUpperCase()+t.slice(1)}
 return b.d?esc(b.d):b.stat==='cat'?`${CATS[b.cat]||'Other'} chores`:b.stat==='chore'?esc(b.chore):''};
const everyText=b=>typeof measureText==='function'?measureText({...b,n:b.goal??b.n}):'';
/* ---------- cheers: positive emojis on real moments ----------
   parents cheer finished chores; anyone cheers an earned achievement; parents cheer goal moments (kids can cheer a parent's) */
let CHEERS=[];const CHEER_E=['❤️','🎉','👏'];
const cheersOf=(k,t)=>CHEERS.filter(c=>c.kind===k&&c.t===t);
const canCheer=(k,owner)=>{const me=state.me;if(!me||me===owner)return false;const adm=isAdmin(me);return k==='chore'?adm:k==='badge'?true:adm||memOr(owner).role==='admin'};
/* who cheered (for everyone), plus the buttons for those who can */
function cheerBar(k,t,owner,only){const L=cheersOf(k,t),mine=L.find(c=>c.by===state.me),can=canCheer(k,owner);if(!can&&!L.length)return'';
 const got=L.filter(c=>c.by!==state.me).map(c=>`${c.e} ${esc(memOr(c.by).name)}`).join(' · ');
 return `<div class="cheers">${can?(only||CHEER_E).map(e=>`<button class="${mine&&mine.e===e?'on':''}" data-a="cheer" data-k="${k}" data-t="${esc(t)}" data-e="${e}" aria-label="Cheer ${e}" aria-pressed="${!!(mine&&mine.e===e)}">${e}</button>`).join(''):''}${got?`<span class="small">${got}</span>`:''}</div>`}
const badgesFor=id=>BADGES.filter(b=>b.scope!=='family'&&!(typeof isGoalBadge==='function'&&isGoalBadge(b))).map(b=>{const v=(BV[id]||{})[b.k]||0,r=rewardFor(b);return{...b,rw:r&&eligible(r,id)?r:null,v:Math.min(v,b.n),on:v>=b.n,c:memOr(id).color}});
const famBadges=()=>BADGES.filter(b=>b.scope==='family').filter(b=>!(typeof isGoalBadge==='function'&&isGoalBadge(b))||GOALS).map(b=>{if(b.stat==='fgsame'){const v=FBV[b.k]!==undefined?FBV[b.k]:famSameWeeks();return{...b,v:Math.min(v,b.n),on:v>=b.n,c:'var(--sun)'}}if(b.stat==='every'){const x=FEV[b.k]||{r:0,t:0};return{...b,goal:b.n,v:x.r,n:Math.max(1,x.t),on:!!x.d,there:true,c:'var(--sun)'}}
 const v=FBV[b.k]||0;return{...b,v:Math.min(v,b.n),on:v>=b.n,c:'var(--sun)'}});
const badgeCard=(b,owner)=>`<div class="badge ${b.on?'on':''}" style="--c:${b.c}"><span class="medal"><span class="bemo">${esc(b.emoji||'🏅')}</span></span><b>${esc(b.name)}</b>${b.rw?`<span class="tag rw">${rwEmoji(b.rw)} ${rwPrize(b.rw)}</span>`:''}${b.on?`<small>Earned${badgeHint(b)?` · ${badgeHint(b)}`:''}</small>${owner?cheerBar('badge',`${b.k}:${owner}`,owner):''}`:`${bar(b.v/b.n)}<small>${b.v.toLocaleString()} of ${b.n.toLocaleString()}${b.there?' there':''}${badgeHint(b)?` · ${badgeHint(b)}`:''}</small>`}</div>`;
function vAch(){const act=active(),me_=state.me&&mem(state.me),firstKid=act.find(x=>x.role!=='admin');
 const id=mem(state.achFor)?state.achFor:me_&&me_.role!=='admin'?state.me:(firstKid||act[0])?.id;if(!id)return head('Achievements','');
 const hs=stats[id]||ZERO;const tot=act.reduce((s,x)=>s+(stats[x.id]||ZERO).total,0),hrs=act.reduce((s,x)=>s+(stats[x.id]||ZERO).hours,0);
 const gl=typeof achGoals==='function'?achGoals(id):'',who=mem(id),mine=state.me===id;
 // rewards live on the Rewards page; here just a link to it (no duplicate section)
 const rp=typeof rwOn==='function'&&rwOn()&&state.me&&(mine||isAdmin(state.me))?`<button class="card rwlink" data-a="rwpage" data-id="${id}"><span class="rw-ic sm">🎁</span><span><b>${mine?'Your':`${esc(who.name)}’s`} rewards</b><small>Balance, what’s earned and what’s next</small></span>${icon('chev','chev')}</button>`:'';
 // A kid looking at their own page sees themselves first; parents and a locked screen see the family first.
 const kidView=!!state.me&&!isAdmin(state.me),kid=kidView&&id===state.me;
 let F='',P='',C='';
 F+=`<section id="ach-family" class="achsec"><h2 class="achh">🏠 Family<span>Everyone together</span></h2>`;
 F+=`<div class="card fhero"><span class="flame">${icon('flame')}</span><div><h2>${fam.streak}-week family streak</h2><div class="sub statlines">Longest: ${plural(fam.best,'week')}<br>${plural(fam.perfect,'perfect family week')}<br>${plural(tot,'chore').replace(/^\d+/,tot.toLocaleString())} and ${plural(hrs,'hour')} together</div>
 <div class="wkstat">${act.map(x=>{const s=weekOf(x.id).status;return `<span>${av(x)}${esc(x.name)}: ${s==='track'?'on track':s==='missed'?'not on track':'no chores'}</span>`}).join('')}</div></div></div>`;
 F+=`<div class="rw-famsec">${rwAchFamily()}</div>`;
 const adm=state.me&&isAdmin(state.me),edit=adm?`<span class="achedit"><button class="link" data-a="achadd">${icon('plus')}Add</button><button class="link" data-a="atab" data-id="achievements">Edit${icon('chev')}</button></span>`:'';
 const fb=famBadges();if(fb.length)F+=`<div class="sh"><h3 class="achsub">Family milestones</h3>${edit}</div><div class="badges">${fb.map(b=>badgeCard(b)).join('')}</div>`;
 F+=`</section>`;
 P+=`<div class="achwho"><span class="small">Showing</span><div class="chips">${act.map(x=>`<button class="chip ${x.id===id?'on':''}" data-a="ach" data-id="${x.id}">${av(x)}${esc(x.name)}</button>`).join('')}</div></div>`;
 C+=`<section id="ach-chores" class="achsec"><h2 class="achh">🧹 ${mine?'Your chores':`${esc(who.name)}’s chores`}<span>Streaks and chore badges</span></h2>`;
 C+=`<div class="tiles" style="margin:4px 0 16px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))"><div class="tile sun"><b>${hs.streak} wk</b><span>Current streak</span></div><div class="tile"><b>${hs.best} wk</b><span>Longest streak</span></div><div class="tile"><b>${hs.perfect}</b><span>Perfect weeks</span></div><div class="tile"><b>${hs.total}</b><span>Chores done</span></div><div class="tile"><b>${hs.ontime}%</b><span>On time</span></div><div class="tile"><b>${hs.hours} h</b><span>Time contributed</span></div></div>`;
 const pb=badgesFor(id);C+=(pb.length?`<div class="sh"><h3 class="achsub">Chore badges</h3>${edit}</div><div class="badges">${pb.map(b=>badgeCard(b,id)).join('')}</div>`:adm?`<div class="empty"><b>No badges yet</b><button class="btn" data-a="atab" data-id="achievements">Add achievements</button></div>`:'')+`</section>`;
 if(rp)C+=rp;
 const G=gl?`<section id="ach-goals" class="achsec">${gl}</section>`:'';
 const order=kidView?[['ach-chores','🧹','Chores',(act.length>1?P:'')+C],['ach-goals','🌱','Goals',G],['ach-family','🏠','Family',F]]:[['ach-family','🏠','Family',F+P],['ach-chores','🧹','Chores',C],['ach-goals','🌱','Goals',G]];
 let html=head('Achievements',kid?'Your progress, and the family’s.':'Celebrating progress, never ranking people.');
 html+=`<nav class="achnav" aria-label="Jump to">${order.filter(x=>x[3]).map(([k,e,t])=>`<button class="chip" data-a="achjump" data-id="${k}">${e} ${t}</button>`).join('')}</nav>`;
 html+=order.map(x=>x[3]).join('');
 // a kid can still peek at a sibling's chore badges (never their goals)
 return html}

function vMore(){const me=state.me&&mem(state.me);const item=(a,ic,t,s)=>`<button class="mi" ${a}><span class="ic">${icon(ic)}</span><span>${t}<small>${s}</small></span>${icon('chev','chev')}</button>`;
 const th=document.documentElement.dataset.theme;
 return head('More','')+`<div class="card menu">
 ${item('data-a="tab" data-t="notifications"','bell','Notifications',me?`${myNotes().filter(n=>n.unread).length} unread`:'Unlock to see yours')}
 ${item('data-a="tab" data-t="report"','chart','Weekly report','This week so far, plus past weeks')}
 ${me&&me.role==='admin'?item('data-a="tab" data-t="workload"','sliders','Workload balance','Minutes per person, against each target'):''}
 ${item('data-a="tab" data-t="print"','print','Printable weekly chart','A paper copy for the fridge')}
 ${item('data-a="admin"','lock','Admin',me&&me.role==='admin'?'Chores, members, schedule, settings':'Parents only. PIN required')}
 </div><div class="card menu" style="margin-top:14px">
 ${me?item('data-a="switch"','users','Switch member',`Unlocked as ${esc(me.name)}`)+item('data-a="lock"','lock','Lock now','Back to view-only'):item('data-a="unlock"','unlock','Unlock','Enter your PIN')}
 ${item('data-a="theme"','moon','Appearance',th==='dark'?'Dark':th==='light'?'Light':'Match device')}
 ${item('data-a="install"','phone','Add to Home Screen','iPhone, iPad and Android steps')}
 </div><p class="sample">${esc(household.name)} · ${household.personal?'Personal device':'Shared device'} · times in ${esc(household.tz||'')}</p>`}

let notesTimer;
/* A notification that asks for something gets one button to where it's done (never the action itself). */
/* One banner for parents on the Family page: everything waiting on them (rewards to approve, goal ideas from kids). */
function needsYou(){if(!(state.me&&isAdmin(state.me)))return'';const r=typeof rwOn==='function'&&rwOn()?rwQueueList().length:0,g=(GOALS||[]).filter(x=>x.status==='pending').length,sq=typeof storeQueue==='function'?storeQueue():[],sb=sq.filter(x=>x.status==='redeemed').length,si=sq.length-sb,cq=typeof cashQueue==='function'?cashQueue().length:0,n=r+g+sq.length+cq;if(!n)return'';
 const parts=[r?`${r} reward${r===1?'':'s'} to review`:'',g?`${g} goal idea${g===1?'':'s'} from ${g===1?esc(memOr(GOALS.find(x=>x.status==='pending').who).name):'the kids'}`:'',sb?`${sb} thing${sb===1?'':'s'} to buy`:'',cq?`${cq} cash-out${cq===1?'':'s'} to pay`:'',si?`${si} store request${si===1?'':'s'}`:''].filter(Boolean);
 return `<button class="rw-needs" data-a="atab" data-id="overview"><span class="rw-count">${n}</span><span><b>${n===1?'Something needs':`${n} things need`} you</b> · ${parts.join(' · ')}</span>${icon('chev','chev')}</button>`}
function noteBtn(n,forAdmins){const link=n.link||(n.kind==='reward'?(forAdmins?'admin':'rewards'):'');let b='';
 if(link.startsWith('occ:')){const o=occs[link.slice(4)];if(o)b=`<button class="btn sm" data-a="open" data-id="${o.id}">${o.status==='open'&&n.kind==='redo'?'Redo it':'Open the chore'}${icon('chev')}</button>`}
 else if(link==='admin')b=`<button class="btn sm pri" data-a="atab" data-id="overview">Review now${icon('chev')}</button>`;
 else if(link==='rewards'&&typeof vRewards==='function')b=`<button class="btn sm" data-a="rwpage" data-id="${n.to}">See rewards${icon('chev')}</button>`;
 else if(link==='achievements')b=`<button class="btn sm" data-a="ach" data-id="${n.to}">See badges${icon('chev')}</button>`;
 else if(link.startsWith('goal:'))b=`<button class="btn sm" data-a="goalnote" data-id="${link.slice(5)}">${n.kind==='goalidea'?'Take a look':'See the goal'}${icon('chev')}</button>`;
 else if(link==='mine')b=`<button class="btn sm" data-a="tab" data-t="mine">See your chores${icon('chev')}</button>`;
 return b?`<div class="acts2">${b}</div>`:''}
function vNotes(){if(!state.me)return head('Notifications','')+`<div class="empty" style="padding:32px 20px"><b>Notifications are private</b><p>Each person sees their own after entering their PIN.</p><button class="btn pri" data-a="unlock">${icon('unlock')}Unlock to see yours</button></div>`;
 const L=myNotes();const ic={trade:'trade',done:'check',late:'clock',badge:'star',reward:'gift',redo:'redo',info:'bell'};
 if(state.me&&L.some(n=>n.unread)){clearTimeout(notesTimer);notesTimer=setTimeout(()=>{api('action',{type:'notes_read'},{quiet:true}).catch(()=>{})},1500)}
 return head(`Notifications${typeof pushGear==='function'?pushGear():''}`,state.me?`For ${esc(mem(state.me).name)}`:'Everyone’s, while the app is locked')+(typeof pushNudge==='function'?pushNudge():'')+(L.length?L.map(n=>{const t=n.trade&&trades.find(x=>x.id===n.trade);const forAdmins=n.to==='admins';
  return `<div class="notif ${n.unread&&state.me?'unread':''}"><span class="ic">${icon(ic[n.kind]||'bell')}</span><div style="flex:1"><div>${n.text}</div><small>${forAdmins?'Parents':esc(memOr(n.to).name)} · ${esc(n.when)}</small>${t&&t.status==='requested'&&!forAdmins?'':noteBtn(n,forAdmins)}${t&&t.status==='requested'&&!forAdmins?`<div class="acts2"><button class="btn sm pri" data-a="tradeok" data-id="${t.id}">Accept trade</button><button class="btn sm" data-a="tradeno" data-id="${t.id}">Decline</button></div>`:t&&t.status==='accepted'&&forAdmins?`<div class="acts2"><button class="btn sm pri" data-a="tapprove" data-id="${t.id}">Approve</button><button class="btn sm" data-a="tdeny" data-id="${t.id}">Don’t approve</button></div>`:t?`<div class="acts2"><span class="tag ${t.status==='applied'?'ok':''}">${{applied:'Done',declined:'Declined',expired:'Canceled',accepted:'Waiting for a parent',requested:'Waiting'}[t.status]}</span></div>`:''}</div></div>`}).join(''):`<div class="empty"><b>All caught up</b>Trade requests and notes from parents show up here.</div>`)}

function weekSummary(ws){return active().map(m=>{const w=weekOf(m.id,ws);return{m,sched:w.total,done:w.done,ot:w.L.filter(o=>o.status==='done'&&o.onTime).length,min:w.dmin,late:w.L.filter(late).length,status:w.status}})}
function vReport(){const r=state.report;const ws=add(WS,r*7);const per=weekSummary(ws);
 const S0=per.reduce((s,p)=>s+p.sched,0),D0=per.reduce((s,p)=>s+p.done,0),O0=per.reduce((s,p)=>s+p.ot,0),M0=per.reduce((s,p)=>s+p.min,0),L0=per.reduce((s,p)=>s+p.late,0);
 const trend=[...Array(8)].map((_,i)=>{const w=add(WS,(i-7)*7),sm=weekSummary(w),sc=sm.reduce((s,p)=>s+p.sched,0);return{w,v:sc?pct(sm.reduce((s,p)=>s+p.done,0),sc):null}});
 const perfectFam=r<0&&per.some(p=>p.status==='perfect')&&per.every(p=>['perfect','none'].includes(p.status));
 const label=s=>({track:'<span class="tag sun">On track</span>',missed:'<span class="tag late">Missed</span>',perfect:'<span class="tag ok">Perfect</span>',none:'<span class="tag">No chores</span>',pending:'<span class="tag">Open</span>'}[s]);
 let html=head('Weekly report',`${md(ws)} – ${md(add(ws,6))}`,'tab" data-t="more');
 html+=`<div class="chips">${[0,-1,-2,-3].map(i=>`<button class="chip ${r===i?'on':''}" data-a="report" data-d="${i}">${i===0?'This week':`${md(add(WS,i*7))} – ${md(add(WS,i*7+6))}`}</button>`).join('')}</div>`;
 html+=r===0?`<div class="banner" style="margin-top:12px">${icon('clock')}Progress so far. This week isn’t over yet.</div>`:perfectFam?`<div class="banner ok" style="margin-top:12px">${icon('check')}Final · a perfect family week</div>`:`<div class="banner" style="margin-top:12px">${icon('chart')}Final results</div>`;
 html+=S0?`<div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))"><div class="tile"><b>${S0}</b><span>Scheduled</span></div><div class="tile"><b>${D0}</b><span>Completed</span></div><div class="tile ${L0?'warn':''}"><b>${L0}</b><span>Overdue</span></div><div class="tile"><b>${pct(D0,S0)}%</b><span>Completion</span></div><div class="tile"><b>${D0?pct(O0,D0):100}%</b><span>On time</span></div><div class="tile"><b>${Math.floor(M0/60)}h ${M0%60}m</b><span>Contributed</span></div></div>`:`<div class="empty"><b>No chores that week</b></div>`;
 html+=`<div class="two" style="margin-top:6px"><div><div class="sh"><h2>By person</h2></div><div class="card" style="padding:6px 10px"><table><thead><tr><th>Person</th><th class="n">Done</th><th class="n">On time</th><th class="n">Minutes</th><th class="n">Week</th></tr></thead><tbody>${per.map(p=>`<tr><td><span class="who-cell">${av(p.m,'sm')}${esc(p.m.name)}</span></td><td class="n">${p.done}/${p.sched}</td><td class="n">${p.done?pct(p.ot,p.done):100}%</td><td class="n">${p.min}</td><td class="n">${label(p.status)}</td></tr>`).join('')}</tbody></table></div></div>
 <div><div class="sh"><h2>Completion, last 8 weeks</h2></div><div class="card"><div class="trend">${trend.map((t,i)=>`<div class="${i===7?'cur':''}"><span>${t.v===null?'–':t.v+'%'}</span><i style="height:${t.v||0}%"></i>${i===7?'Now':md(t.w).replace(' ',' ')}</div>`).join('')}</div></div></div></div>`;
 return html}

const wlNames=l=>l.length<3?l.map(m=>m.name).join(' and '):l.slice(0,-1).map(m=>m.name).join(', ')+' and '+l[l.length-1].name;
const wlSay=(act,l,w)=>!l.length?'':esc(l.length===act.length?`Everyone is ${w} target. `:`${wlNames(l)} ${l.length===1?'is':'are'} ${w} target. `);
function vWorkload(){const adminView=state.me&&isAdmin(state.me);
 if(!adminView)return head('Workload balance','','tab" data-t="more')+`<div class="empty" style="padding:40px 20px"><b>Parents only</b><p>Unlock with a parent’s PIN to see how chores are shared out.</p></div>`;const load=weeklyLoad();const act=active();const mx=Math.max(30,...act.map(m=>Math.max(load[m.id],m.target)))*1.12;
 let html=head('Workload balance','Weekly minutes per person. Only parents can see this page.','tab" data-t="more');
 html+=act.length?`<div class="card"><div class="wl">${act.map(m=>{const w=weekOf(m.id),L=chores.filter(c=>c.who===m.id&&c.status==='active');const dc={easy:0,medium:0,hard:0};L.forEach(c=>dc[c.diff]+=perWeek(c.rule));
  return `<div class="wlrow" style="--c:${m.color}"><div class="who-cell">${av(m)}<div>${esc(m.name)}<div class="small">${Math.round(L.reduce((s,c)=>s+perWeek(c.rule),0))} chores/wk</div></div></div>
  <div><div class="wlbar"><i class="all" style="width:${load[m.id]/mx*100}%"></i><i class="done" style="width:${w.dmin/mx*100}%"></i>${m.target?`<span class="tgt" style="left:${m.target/mx*100}%" title="Target ${m.target} min"></span>`:''}</div><div class="diffs">${['easy','medium','hard'].filter(k=>dc[k]).map(k=>`<span class="tag">${Math.round(dc[k])} ${k}</span>`).join('')}<span class="tag">${Math.round(load[m.id]/7)} min/day</span></div></div>
  <div class="wlnum"><b>${load[m.id]} min</b>${m.target?`${pct(load[m.id],m.target)}% of ${m.target}`:'no target'}</div></div>`}).join('')}</div>
 <div class="legend"><span><i style="opacity:1"></i>Done this week</span><span><i style="opacity:.35"></i>Scheduled per week</span><span><i style="width:3px;height:14px"></i>Target</span></div></div>`:'';
 const over=act.filter(m=>m.target&&load[m.id]>m.target*1.15),under=act.filter(m=>m.target&&load[m.id]<m.target*0.85);
 if(adminView&&chores.some(c=>c.status==='active'))html+=`<div class="card wl-cta"><div class="wl-ic">${icon('cal')}</div><div><b>Rebalance on the schedule board</b><p class="small">${wlSay(act,over,'over')}${wlSay(act,under,'under')}Change who does each chore and which days, see everyone’s minutes update, then save once.</p><button class="btn pri" data-a="board">Open the schedule board</button></div></div>`;
 return html}

/* Printable weekly chart. Phones and installed apps get a PDF (share sheet: Print or Save to Files);
   browsers on a computer get their own print dialog, set up to print just the chart. */
const printWeek=()=>add(WS,(state.printNext?7:0));
function printData(){const ws=printWeek(),days=[...Array(7)].map((_,i)=>add(ws,i));
 return {ws,days,rows:active().map(m=>({name:m.name,color:m.color,cells:days.map(d=>all().filter(o=>o.who===m.id&&o.due===d&&live(o)&&o.status!=='superseded').map(o=>oc(o).name))}))}}
function vPrint(){const {ws,days,rows}=printData();
 return head('Printable chart','A one-page copy for the fridge, with a box to tick for each chore.','tab" data-t="more')+
 `<div class="printbar"><div class="seg"><button class="${state.printNext?'':'on'}" data-a="printwk" data-id="0">This week</button><button class="${state.printNext?'on':''}" data-a="printwk" data-id="1">Next week</button></div>
 <button class="btn pri" data-a="printgo">${icon('print')}Print</button><button class="btn" data-a="printgo" data-id="pdf">Save as PDF</button></div>
 <div class="printwrap"><div class="print"><h2 style="color:#111;margin-bottom:10px">Chores · week of ${md(ws)}</h2><table><thead><tr><th></th>${days.map(d=>`<th>${DS[dow(d)]} ${D(d).getUTCDate()}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th style="color:${r.color}">${esc(r.name)}</th>${r.cells.map(c=>`<td>${c.map(n=>`<div class="pi">${esc(n)}</div>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`}

/* admin */
/* Admin › Overview: a spot check of recent work. Nothing needs approving; send back anything that isn't really done. */
function recentWork(){const who=state.revWho||'all',since=add(TODAY,-3);
 const L=all().filter(o=>o.status==='done'&&o.doneDate&&o.doneDate>=since&&(who==='all'||o.who===who)).sort((a,b)=>(b.doneDate+(b.at||'')).localeCompare(a.doneDate+(a.at||'')));
 const show=L.slice(0,state.revAll?99:8),people=active().filter(m=>all().some(o=>o.who===m.id&&o.status==='done'&&o.doneDate>=since));
 return `<div class="sh"><h2>Recently completed</h2><span class="meta">Last 3 days</span></div>
 ${people.length>1?`<div class="chips" style="margin-bottom:8px"><button class="chip ${who==='all'?'on':''}" data-a="revwho" data-id="all">Everyone</button>${people.map(m=>`<button class="chip ${who===m.id?'on':''}" data-a="revwho" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>`:''}
 ${show.length?`<div class="list">${show.map(o=>{const c=oc(o),m=memOr(o.who),n=o.subs.length,d=o.subs.filter(Boolean).length;
  return `<div tabindex="0" role="button" class="row rev" data-a="open" data-id="${o.id}" style="--c:${m.color}"><span class="cico">${icon(c.cat)}</span><div class="rbody"><div class="rname">${esc(c.name)}</div><div class="rmeta">${metaLine([`${av(m)}${esc(m.name)}`,`${o.doneDate===TODAY?'Today':o.doneDate===add(TODAY,-1)?'Yesterday':DS[dow(o.doneDate)]}${o.at?` · ${String(o.at).toUpperCase()}`:''}`,n?`${d} of ${n} steps`:''])}${o.onTime?'':'<span class="tag late">Late</span>'}${o.by&&o.by!==o.who?`<span class="tag">Checked off by ${esc(memOr(o.by).name)}</span>`:''}</div></div>${o.returned?`<span class="tag late">${icon('redo')}Sent back</span>`:`<button class="btn sm" data-a="sendback" data-id="${o.id}">${icon('redo')}Send back</button>`}</div>`}).join('')}</div>${L.length>8&&!state.revAll?`<button class="link" style="margin-top:8px" data-a="revall">Show all ${L.length}${icon('chev')}</button>`:''}`
 :'<div class="empty"><b>Nothing checked off lately</b>Completed chores show here for 3 days.</div>'}`}
/* Schedule board: every active chore with its person and days; change many, save once. */
const bdRule=c=>{const d=state.board.draft[c.id];if(!d||!d.d)return c.rule;const days=[...d.d].sort();return c.rule.k==='biweekly'?{...c.rule,d:days}:days.length===7&&c.rule.k==='daily'?{k:'daily'}:{k:'weekly',d:days}};
const bdDays=r=>r.k==='daily'?[0,1,2,3,4,5,6]:r.k==='weekly'||r.k==='biweekly'?r.d:[];
const bdWho=c=>(state.board.draft[c.id]||{}).who||c.who;
function bdChanges(){const out=[];for(const c of chores.filter(c=>c.status==='active')){const d=state.board.draft[c.id];if(!d)continue;
 const ch={id:c.id};const r=bdRule(c);if(d.d&&JSON.stringify(bdDays(r))!==JSON.stringify(bdDays(c.rule).slice().sort()))ch.rule=r;if(d.who&&d.who!==c.who)ch.who=d.who;if(ch.rule||ch.who)out.push(ch)}return out}
function boardLoad(){const r={};members.forEach(m=>r[m.id]=0);chores.filter(c=>c.status==='active').forEach(c=>{const w=bdWho(c);if(r[w]!==undefined)r[w]+=Math.round((c.min||0)*perWeek(bdRule(c)))});return r}
function vBoard(){const B=state.board,list=chores.filter(c=>c.status==='active'),act=active();const who=B.who||'all';
 const nm=add(monday(TODAY),7),changes=bdChanges(),bad=list.filter(c=>{const d=B.draft[c.id];return d&&d.d&&!d.d.length});
 // minutes per person per day, with the draft applied (every-other-week chores count half, monthly ones aren't shown)
 const load={};act.forEach(m=>load[m.id]=[0,0,0,0,0,0,0]);
 list.forEach(c=>{const w=bdWho(c),r=bdRule(c);if(!load[w])return;bdDays(r).forEach(i=>load[w][i]+=(c.min||0)*(r.k==='biweekly'?.5:1))});
 const mx=Math.max(30,...Object.values(load).flat());
 const before=weeklyLoad(),after=boardLoad(),delta=act.filter(m=>(after[m.id]||0)!==(before[m.id]||0));
 let h=head('Schedule board','Change days or people for many chores, then save once.','board" data-id="close')+`<div style="margin:-4px 0 12px"><button class="btn" data-a="bdnew">${icon('plus')}New chore</button></div>`;
 h+=`<div class="card" style="padding:12px 14px;margin-bottom:12px"><div class="small" style="margin-bottom:8px"><b style="color:var(--ink)">Weekly balance</b> · minutes per week against each target${changes.length?', with your changes':''}</div><div class="imp">${impactRows(before,after)}</div></div>`;
 h+=`<div class="card" style="padding:12px 14px"><div class="small" style="margin-bottom:8px"><b style="color:var(--ink)">Minutes per day</b> · updates as you edit</div><div class="bdload"><span></span>${DS.map(d=>`<b>${d[0]}</b>`).join('')}<b>Week</b>${act.map(m=>`<span>${av(m)}${esc(m.name)}</span>${load[m.id].map(v=>`<i style="--a:${Math.min(1,v/mx)};--c:${m.color}">${v?Math.round(v):''}</i>`).join('')}<em class="${load[m.id].reduce((t,v)=>t+v,0)>m.target*1.15?'over':''}">${Math.round(load[m.id].reduce((t,v)=>t+v,0))}<small>/${m.target}</small></em>`).join('')}</div></div>`;
 h+=`<div class="chips" style="margin-top:12px"><button class="chip ${who==='all'?'on':''}" data-a="bdwho" data-id="all">Everyone</button>${act.map(m=>`<button class="chip ${who===m.id?'on':''}" data-a="bdwho" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>`;
 for(const m of act.filter(m=>who==='all'||m.id===who)){const L=list.filter(c=>bdWho(c)===m.id).sort((x,y)=>x.name.localeCompare(y.name));
  const addRow=`<button class="addrow" data-a="bdadd" data-id="${m.id}">${icon('plus')}Add a chore for ${esc(m.name)}</button>`;
  if(!L.length){h+=`<div class="grouphead" style="color:${m.color}">${av(m)}${esc(m.name)} <span class="count">0</span></div>${addRow}`;continue}
  h+=`<div class="grouphead" style="color:${m.color}">${av(m)}${esc(m.name)} <span class="count">${L.length}</span></div><div class="list">${L.map(c=>{const r=bdRule(c),days=bdDays(r),ch=!!B.draft[c.id]&&changes.some(x=>x.id===c.id),fixed=r.k==='monthly'||r.k==='once';
   return `<div class="bdrow ${ch?'changed':''} ${bad.includes(c)?'bad':''}" style="--c:${memOr(bdWho(c)).color}"><div class="bdname"><b>${esc(c.name)}</b><span class="small">${c.min} min${r.k==='biweekly'?' · every other week':''}${fixed?` · ${ruleText(r)}`:''}${ch?` · <button class="link" data-a="bdundo" data-id="${c.id}">Undo</button>`:''}</span></div>
   <div class="bdctl"><div class="bddays">${fixed?`<span class="small">Edit in the chore</span>`:DS.map((d,i)=>`<button class="${days.includes(i)?'on':''}" data-a="bdday" data-id="${c.id}" data-d="${i}" aria-pressed="${days.includes(i)}" aria-label="${DL[i]}">${d[0]}</button>`).join('')}</div>
   <select data-bwho="${c.id}" aria-label="Who does ${esc(c.name)}">${act.map(x=>`<option value="${x.id}" ${x.id===bdWho(c)?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div></div>`}).join('')}</div>${addRow}`}
 if(changes.length||bad.length)h+=`<div class="bdbar"><div class="seg"><button class="${B.from!=='today'?'on':''}" data-a="bdfrom" data-id="next">From ${DS[0]}, ${md(nm)}</button><button class="${B.from==='today'?'on':''}" data-a="bdfrom" data-id="today">From today</button></div>
 <span class="small">${bad.length?`<b style="color:var(--late)">${bad.length} chore${bad.length===1?' has':'s have'} no days</b>`:changes.length?`${plural(changes.length,'chore')} changed`:'No changes yet'}${delta.length?`<span class="bddelta">${delta.map(m=>{const d=after[m.id]-before[m.id];return `<span style="--c:${m.color}">${esc(m.name)} <b class="${d>0?'up':'dn'}">${d>0?'+':'−'}${Math.abs(d)}m</b></span>`}).join('')}</span>`:''}</span>
 <button class="btn" data-a="board" data-id="close">Discard</button><button class="btn pri" data-a="bdsave" ${!changes.length||bad.length?'disabled':''}>Save</button></div>`;
 return h}
function vAdmin(){const me=state.me&&mem(state.me);
 if(!me||me.role!=='admin')return head('Admin','')+`<div class="empty" style="padding:40px 20px"><b>Parents only</b><p>Unlock with a parent’s PIN to manage chores, people and settings.</p><button class="btn pri" data-a="admin">${icon('unlock')}Unlock as a parent</button></div>`;
 if(state.editor)return vEditor();
 if(state.board)return vBoard();
 if(state.imp)return vImport();
 const tabs=[['overview','Overview'],['members','Members'],['chores','Chores'],['rewards','Rewards'],['achievements','Achievements'],['pauses','Pauses'],['settings','Settings'],['activity','Activity']];
 let html=head('Admin',`Signed in as ${esc(me.name)}`)+`<div class="chips">${tabs.map(([k,l])=>`<button class="chip ${state.admin===k?'on':''}" data-a="atab" data-id="${k}">${l}</button>`).join('')}</div><div style="margin-top:14px">`;
 const s=state.admin;
 if(s==='overview'){const T=all().filter(o=>o.due===TODAY&&live(o)),od=all().filter(late),pend=trades.filter(t=>t.status==='accepted'),rq=rwQueueList(),sq=typeof storeQueue==='function'?[...storeQueue(),...cashQueue()]:[];
  html+=`<div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))"><div class="tile"><b>${T.filter(o=>o.status==='done').length}/${T.length}</b><span>Done today</span></div><div class="tile"><b>${T.filter(o=>o.status==='open').length}</b><span>Outstanding</span></div><div class="tile ${od.length?'warn':''}"><b>${od.length}</b><span>Overdue</span></div><div class="tile ${pend.length+rq.length+sq.length?'warn':''}"><b>${pend.length+rq.length+sq.length}</b><span>Waiting on you</span></div></div>`;
  html+=`<div class="two"><div><div class="sh"><h2>Needs attention</h2></div>${od.length?`<div class="list">${od.map(o=>row(o,{who:true,date:true})).join('')}</div>`:'<div class="empty"><b>Nothing late</b></div>'}<div class="sh"><h2>Waiting on you</h2></div>${(GOALS||[]).filter(g=>g.status==='pending').map(g=>`<div class="notif"><span class="ic">${esc(g.emoji)}</span><div style="flex:1"><b>${esc(memOr(g.who).name)}</b> suggested a goal: <b>${esc(g.name)}</b>, ${gTerms(g)}${g.why?`<div class="gnote small">“${esc(g.why)}”</div>`:''}<div class="gq" style="margin-top:8px"><button class="btn sm pri" data-a="goalok" data-id="${g.id}">Say yes</button><button class="btn sm" data-a="goaledit" data-id="${g.id}">Change it first</button><button class="btn sm" data-a="goalno" data-id="${g.id}">Not now</button></div></div></div>`).join('')}${rq.length?`<div class="list" style="margin-bottom:8px">${rwQueueCards(rq)}</div>`:''}${pend.length?`<div class="list">${pend.map(t=>{const a=occs[t.a],b=occs[t.b];return `<div class="notif"><span class="ic">${icon('trade')}</span><div style="flex:1"><b>${esc(memOr(t.from).name)}</b> and <b>${esc(memOr(t.to).name)}</b> want to trade ${a?`<b>${esc(oc(a).name)}</b> (${rel(a.due)})`:''} and ${b?`<b>${esc(oc(b).name)}</b> (${rel(b.due)})`:''}<div class="acts2"><button class="btn sm pri" data-a="tapprove" data-id="${t.id}">Approve</button><button class="btn sm" data-a="tdeny" data-id="${t.id}">Don’t approve</button></div></div></div>`}).join('')}</div>`:(rq.length||sq.length?'':`<div class="empty"><b>Nothing waiting</b>${state.rules.tradeApproval?'Trades you need to approve show up here.':'Trades don’t need your approval. You can change that in Settings.'}</div>`)}
  ${typeof storeQueue==='function'&&sq.length?`<div class="sh"><h2>Store and cash-outs</h2><span class="meta">Requests and things to buy</span></div><div class="st-list">${cashQueue().map(cashCard).join('')}${storeQueue().map(it=>stCard(it)).join('')}</div>`:''}
  ${typeof goalsOverview==='function'?goalsOverview():''}${recentWork()}</div>
  <div><div class="sh"><h2>Recent activity</h2><button class="link" data-a="atab" data-id="activity">All${icon('chev')}</button></div><div class="card feed" style="padding:4px 16px">${feed(log.slice(0,5))||'<div class="small">Nothing yet.</div>'}</div>
  <div class="sh"><h2>Workload</h2><button class="link" data-a="tab" data-t="workload">Details${icon('chev')}</button></div><div class="card imp">${impactRows(weeklyLoad(),weeklyLoad())}</div></div></div>`}
 if(s==='achievements')html+=vBadgeAdmin();
 if(s==='members')html+=`<div class="card" style="padding:4px 16px">${members.map(m=>`<button class="mi" data-a="editmem" data-id="${m.id}">${av(m,'lg')}<span>${esc(m.name)} <span class="tag">${m.role==='admin'?'Administrator':'Family member'}</span>${m.active?'':' <span class="tag late">Inactive</span>'}<small>${m.email?esc(m.email):'No email'} · target ${m.target} min/wk</small></span>${icon('chev','chev')}</button>`).join('')}</div><button class="btn pri" style="margin-top:12px" data-a="addmem">${icon('plus')}Add family member</button>`;
 if(s==='chores'){const q=state.search.toLowerCase();const L=chores.filter(c=>(state.cat==='all'||c.cat===state.cat)&&c.name.toLowerCase().includes(q));
  html+=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn pri" data-a="newchore">${icon('plus')}New chore</button><button class="btn" data-a="templates">${icon('copy')}From a template</button><button class="btn" data-a="board">${icon('cal')}Schedule board</button><button class="btn" data-a="imp">${icon('copy')}Import spreadsheet</button></div>
  ${chores.length?`<input type="search" placeholder="Search chores" value="${esc(state.search)}" data-search aria-label="Search chores" style="margin-bottom:10px"><div class="chips"><button class="chip ${state.cat==='all'?'on':''}" data-a="cat" data-id="all">All</button>${Object.entries(CATS).filter(([k])=>chores.some(c=>c.cat===k)).map(([k,l])=>`<button class="chip ${state.cat===k?'on':''}" data-a="cat" data-id="${k}">${icon(k)}${l}</button>`).join('')}</div>`:''}
  ${(()=>{const row=c=>{const m=mem(c.who);return `<div tabindex="0" role="button" class="row ${c.status!=='active'?'is-muted':''}" data-a="edit" data-id="${c.id}" style="--c:${m?m.color:'var(--ink)'}"><span class="cico">${icon(c.cat)}</span><div class="rbody"><div class="rname">${esc(c.name)}</div><div class="rmeta">${metaLine([m?`${av(m)}${esc(m.name)}`:'',ruleText(c.rule),`${c.min} min`,DIFF[c.diff]])}${c.flex?'':` <span class="tag">${icon('lock')}Fixed</span>`}${c.policy==='supersede'?' <span class="tag">Replaced if missed</span>':''}${c.status!=='active'?` <span class="tag">${c.status}</span>`:''}</div></div>${icon('chev','chev')}</div>`};const on=L.filter(c=>c.status!=='archived'),arch=L.filter(c=>c.status==='archived'),n=state.archN||20;
   return `<div class="list" style="margin-top:8px">${on.map(row).join('')||`<div class="empty"><b>${chores.length?'No chores match':'No chores yet'}</b>${chores.length?'':'Start from a template. It fills in the steps and minutes for you.'}</div>`}</div>`+(arch.length?(state.showArch?`<div class="grouphead">Archived <span class="count">${arch.length}</span><button class="link" style="margin-left:auto" data-a="showarch">Hide</button></div><div class="list">${arch.slice(0,n).map(row).join('')}</div>${arch.length>n?`<button class="btn" style="margin-top:10px;width:100%" data-a="archmore">Load more (${arch.length-n} left)</button>`:''}`:`<button class="link" style="margin-top:10px" data-a="showarch">Show archived chores (${arch.length})${icon('chev')}</button>`):'')})()}
  <div class="sh"><h2>One-time and bonus chores</h2><button class="btn sm" data-a="oneoff">${icon('plus')}One-time chore</button></div><div class="list">${vols.filter(v=>v.status==='active').map(v=>{const m=mem(v.by);return `<div tabindex="0" role="button" class="row" data-a="edit" data-id="${v.id}" style="--c:${m?m.color:'var(--sun)'}"><span class="cico">${icon(v.cat)}</span><div class="rbody"><div class="rname">${esc(v.name)}</div><div class="rmeta">${metaLine([`${v.min} min`,...(m?[`${av(m)}${esc(m.name)}`,rel(v.date),v.required?'required':'bonus']:[`up for grabs${v.date>TODAY?` from ${rel(v.date)}`:''}`,...(v.claimable?[]:['claiming off'])])])}</div></div>${icon('chev','chev')}</div>`}).join('')||'<div class="small">None yet.</div>'}</div>`}
 if(s==='pauses')html+=`<div class="banner">${icon('pause')}Paused chores are excused automatically. They never count against a streak and are never handed to someone else.</div><div class="list">${pauses.map(p=>`<div class="row" style="--c:${p.who?memOr(p.who).color:'var(--ink)'}"><span class="cico">${icon('pause')}</span><div class="rbody"><div class="rname">${esc(p.label)}</div><div class="rmeta">${esc(p.scope)} · ${md(p.from)} – ${md(p.to)}</div></div><button class="btn sm" data-a="delpause" data-id="${p.id}">Remove</button></div>`).join('')||'<div class="small">No pauses coming up.</div>'}</div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-a="addpause">${icon('plus')}Pause someone’s chores</button><button class="btn" data-a="addpause" data-all="1">${icon('pause')}Vacation mode (whole family)</button></div>`;
 if(s==='settings'){const R=state.rules;const tg=(k,t,d)=>`<div class="toggle"><div><b>${t}</b><span>${d}</span></div><button class="sw ${R[k]?'on':''}" data-a="rule" data-id="${k}" aria-label="${t}" aria-pressed="${!!R[k]}"></button></div>`;
  html+=`<div class="two"><div><div class="sh" style="margin-top:0"><h2>Scheduling rules</h2></div><div class="card" style="padding:4px 16px">${tg('selfMove','Members can move their own chores','Within the rules below')}${tg('crossWeek','Allow moving into another week','Off keeps streak weeks clean')}${tg('overdueMove','Allow moving late chores','Off means lateness can’t be erased')}${tg('trades','Allow trades between members','The other person always has to accept')}${tg('tradeApproval','Trades need a parent’s OK','After the other person accepts')}${tg('partialTrade','Allow trading a half-done chore','')}</div>
  <div class="sh"><h2>Streaks</h2></div><div class="card" style="padding:4px 16px">${tg('supersedeMiss','A replaced chore counts as missed','Applies to chores set to “Replace with the next one”')}</div>
  <div class="sh"><h2>Goals</h2></div><div class="card" style="padding:4px 16px">${tg('goals','Goals for kids','Reading, practice and learning toward a weekly target. Separate from chores: never late, never part of streaks or workload.')}</div>
  <div class="sh"><h2>Start fresh</h2></div><div class="card"><p class="small" style="margin:0 0 10px">Erase everything that’s happened so far (chores done or missed, trades, notifications, goal entries, rewards earned) and start every current chore and goal on a new day one. Your people, chores, goals and settings stay.</p><button class="btn" data-a="fresh">Start fresh…</button></div></div>
  <div><div class="sh" style="margin-top:0"><h2>Household</h2></div><div class="card"><div class="field"><label for="hn">Household name</label><input id="hn" value="${esc(household.name)}"></div><div class="field"><label>Timezone</label><input value="${esc(household.tz)}" disabled></div>
  <div class="field"><label>Lock a shared device after</label><div class="seg">${[2,5,10,30].map(n=>`<button class="${R.timeout===n?'on':''}" data-a="timeout" data-id="${n}">${n} min</button>`).join('')}</div><span class="small">Personal phones stay unlocked for 2 hours.</span></div><div class="small">PINs are ${R.pinLength} digits.</div></div>
  <div class="sh"><h2>Email</h2></div><div class="card"><p class="small" style="margin:0">Email reminders and reports are coming in a later update. In-app notifications work now.</p></div></div></div>`}
 if(s==='rewards')html+=rwAdmin();
 if(s==='activity')html+=`<div class="card feed" style="padding:4px 16px">${feed(log)||'<div class="small">Nothing yet.</div>'}</div>`;
 return html+'</div>'}
const feed=L=>L.map(e=>{const m=memOr(e.who);return `<div>${av(m,'sm')}<span><b>${esc(m.name)}</b> ${e.text}<small>${esc(e.when)}</small></span></div>`}).join('');
function impactRows(before,after){const act=active();if(!act.length)return '';const mx=Math.max(30,...act.map(m=>Math.max(after[m.id]||0,before[m.id]||0,m.target)))*1.1;
 return act.map(m=>{const a=after[m.id]||0,d=a-(before[m.id]||0);return `<div class="r" style="--c:${m.color}"><span class="who-cell">${av(m,'sm')}${esc(m.name)}</span><div><div class="wlbar" style="height:14px"><i class="done" style="width:${a/mx*100}%"></i>${m.target?`<span class="tgt" style="left:${m.target/mx*100}%;top:-3px;bottom:-3px"></span>`:''}</div></div><span class="d ${d>0?'up':d<0?'dn':''}">${a}m${d?` (${d>0?'+':''}${d})`:''}</span></div>`}).join('')}

function vEditor(){const e=state.editor,d=e.draft;const load=weeklyLoad(e.id);
 return head(e.id?'Edit chore':'New chore',e.id?'Changes apply from today. Past chores keep their details.':'Saved chores start showing up right away.','closeeditor')+`<div class="edgrid"><div>
 ${e.id&&rwChoreOn()&&linkedRewards(e.id).length?`<div class="card rwlink">${linkedRewards(e.id).map(r=>`<div class="rwlink-r"><span class="rw-ic sm">${rwEmoji(r)}</span><span><b>Pays a bonus: ${rwPrize(r)}</b><span class="small">${r.freq&&r.freq.k==='once'?'Once':'Each time it’s done'}${r.approval==='manual'?' · a parent checks it first':''}</span></span><button class="btn sm" data-a="rwedit" data-id="${r.id}">Change</button></div>`).join('')}</div>`:''}
 <div class="card"><div class="field"><label for="f-name">Chore name</label><input id="f-name" data-f="name" value="${esc(d.name)}" placeholder="e.g. Clean bathroom sink"></div>
 ${areaChips(d.cat,'ecat')}${minChips(d.min,'emin','id="f-min" data-f="min"')}
 <div class="field"><label>Difficulty</label><div class="seg">${Object.entries(DIFF).map(([k,l])=>`<button class="${d.diff===k?'on':''}" data-a="ediff" data-id="${k}">${l}</button>`).join('')}</div></div>
 <div class="field"><label for="f-ins">Instructions (optional)</label><textarea id="f-ins" data-f="ins" placeholder="Anything that helps it get done right">${esc(d.ins)}</textarea></div></div>
 <div class="sh"><h2>Steps</h2><span class="meta">${d.subs.length?`${d.subs.length} steps`:'Optional'}</span></div><div class="card">${d.subs.map((s,i)=>`<div class="subrow"><input data-sub="${i}" value="${esc(s)}" aria-label="Step ${i+1}"><button class="iconbtn" data-a="edelsub" data-id="${i}" aria-label="Remove step ${i+1}">${icon('x')}</button></div>`).join('')}<button class="btn sm" data-a="eaddsub">${icon('plus')}Add a step</button></div>
 <div class="sh"><h2>When</h2></div><div class="card"><div class="field"><div class="seg">${[['daily','Daily'],['weekly','Weekly'],['biweekly','Every other week'],['monthly','Monthly']].map(([k,l])=>`<button class="${d.rule.k===k?'on':''}" data-a="ekind" data-id="${k}">${l}</button>`).join('')}</div><span class="small">For a one-time chore, use “One-time chore” on the Chores list.</span></div>
 ${['weekly','biweekly'].includes(d.rule.k)?`<div class="field"><label>On these days</label><div class="daypick">${DS.map((n,i)=>`<button class="${d.rule.d.includes(i)?'on':''}" data-a="eday" data-id="${i}" aria-pressed="${d.rule.d.includes(i)}">${n.slice(0,2)}</button>`).join('')}</div></div>`:''}
 ${d.rule.k==='monthly'?`<div class="field"><div class="seg"><button class="${d.rule.weekday==null?'on':''}" data-a="emmode" data-id="date">By date</button><button class="${d.rule.weekday!=null?'on':''}" data-a="emmode" data-id="weekday">By weekday</button></div></div>${d.rule.weekday!=null?`<div class="frow"><div class="field"><label for="f-nth">Which</label><select id="f-nth" data-rule="nth">${[[1,'First'],[2,'Second'],[3,'Third'],[4,'Fourth'],[-1,'Last']].map(([v,l])=>`<option value="${v}" ${d.rule.nth===v?'selected':''}>${l}</option>`).join('')}</select></div><div class="field"><label for="f-wd">Day</label><select id="f-wd" data-rule="weekday">${DL.map((l,v)=>`<option value="${v}" ${d.rule.weekday===v?'selected':''}>${l}</option>`).join('')}</select></div></div>`:`<div class="field"><label for="f-day">Day of the month</label><input id="f-day" type="number" min="1" max="31" data-rule="day" value="${d.rule.day||1}"></div>`}`:''}
 <div class="frow"><div class="field"><label for="f-s">Starts</label><input id="f-s" type="date" data-f="start" value="${d.start}"></div><div class="field"><label for="f-e">Ends (optional)</label><input id="f-e" type="date" data-f="end" value="${d.end||''}"></div></div></div>
 <div class="sh"><h2>Who</h2><span class="meta">You choose. The app never assigns on its own.</span></div><div class="card"><div class="chips" style="flex-wrap:wrap">${active().map(m=>`<button class="chip ${d.who===m.id?'on':''}" data-a="ewho" data-id="${m.id}">${av(m)}${esc(m.name)} · ${load[m.id]||0}m</button>`).join('')}</div></div>
 <div class="sh"><h2>Rules</h2></div><div class="card" style="padding:4px 16px"><div class="toggle"><div><b>Flexible</b><span>Can be moved, swapped or traded</span></div><button class="sw ${d.flex?'on':''}" data-a="eflag" data-id="flex"></button></div>
 <div class="toggle"><div><b>If it’s missed</b><span>${d.policy==='supersede'?'The next one replaces it. The missed one stays in history as missed.':'Both stay on the list until done'}</span></div><div class="seg"><button class="${d.policy==='keep'?'on':''}" data-a="epol" data-id="keep">Keep both</button><button class="${d.policy==='supersede'?'on':''}" data-a="epol" data-id="supersede">Replace</button></div></div></div>
 </div><aside><div class="card"><span class="lbl">Weekly workload after this change</span><div class="imp" id="impact">${impactRows(weeklyLoad(),draftLoad())}</div><p class="small" style="margin-bottom:0">Bars show minutes per week. The line is each person’s target.</p></div>
 <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px"><button class="btn pri big edside" data-a="esave" ${state.busy?'disabled':''}>${e.id?'Save changes':'Create chore'}</button>${e.id?`<div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="edup">${icon('copy')}Duplicate</button><button class="btn danger" style="flex:1" data-a="earch">${icon('archive')}${chore(e.id).status==='active'?'Archive':'Restore'}</button></div>`:''}</div></aside></div>
 ${e.id&&choreGroup(e.id).length?`<div class="card grpapply"><label class="chk"><input type="checkbox" data-a="egrp" ${e.grpAll!==false?'checked':''}><span>Also apply these changes to ${andList(choreGroup(e.id).map(c=>`${esc(memOr(c.who).name)}’s`))} <small class="small">(same chore, their own person)</small></span></label></div>`:''}
 <div class="bdbar edbar"><button class="btn" data-a="closeeditor">Cancel</button><button class="btn pri" data-a="esave" ${state.busy?'disabled':''}>${e.id?'Save changes':'Create chore'}</button></div>`}
function draftLoad(){const e=state.editor,d=e.draft,r=weeklyLoad(e.id);if(d.who&&r[d.who]!==undefined)r[d.who]+=Math.round((+d.min||0)*perWeek(d.rule));return r}

/* ---------- sheets ---------- */
function sChore(){const o=occs[state.sheet.id];if(!o)return'<p>This chore is gone. It may have been changed.</p>';const c=oc(o),m=memOr(o.who),mode=state.sheet.mode||'detail';const done=o.status==='done';
 const n=o.subs.length,dn=o.subs.filter(Boolean).length;const me=state.me&&mem(state.me);const admin=me&&me.role==='admin';const stepNames=c.subs||[];
 let h=`<div class="shead" style="--c:${m.color}"><span class="cico">${icon(c.cat)}</span><div><h3>${esc(c.name)}</h3><div class="smeta">${esc(m.name)} · ${rel(o.due)} · ${c.min} min · ${DIFF[c.diff]||''}</div></div>${state.me&&isAdmin(state.me)&&(chores.some(x=>x.id===o.cid)||vols.some(x=>x.id===o.cid))?`<button class="iconbtn ed" data-a="edit" data-id="${o.cid}" aria-label="Edit this chore">${icon('edit')}</button>`:''}<button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>`;
 if(mode==='detail'&&o.returned&&o.status==='open')h+=`<div class="redo">${icon('redo')}<div><b>${o.returnedBy&&mem(o.returnedBy)?`${esc(mem(o.returnedBy).name)} sent this back to redo`:'Sent back to redo'}</b><span>“${esc(o.returned)}”</span><small>${o.vol?'This is an extra chore, so it never hurts a streak.':'Redo it by Sunday and it still counts as on time.'}</small></div></div>`;
 if(mode==='detail')h+=rwChoreDetail(o);
 if(mode==='move'){const why=moveBlock(o);const end=state.rules.crossWeek?add(TODAY,13):add(monday(o.orig),6);const days=[];for(let d=TODAY;d<=end;d=add(d,1))days.push(d);
  h+=`<h3 style="margin:0">Move to which day?</h3><p class="small">${state.rules.crossWeek?'':'Only days left in this chore’s week are shown, so moving it can’t affect a streak. '}Minutes are ${esc(m.name)}’s load that day.</p>`;
  h+=why?`<div class="note">${icon('lock')}<div>${why}</div></div>`:days.length?`<div class="days" style="--c:${m.color}">${days.map(d=>`<button class="day ${d===o.due?'on':''}" data-a="domove" data-d="${d}" ${d===o.due?'disabled':''}>${d===TODAY?'Today':DS[dow(d)]}<small>${md(d)} · ${all().filter(x=>x.who===o.who&&x.due===d&&live(x)).reduce((s,x)=>s+minOf(x),0)}m</small></button>`).join('')}</div>`:'<div class="empty"><b>No days left this week</b></div>';
  return h+`<button class="btn big" data-a="mode" data-m="detail">Cancel</button>`}
 if(mode==='swap'){const cands=all().filter(x=>x.who===o.who&&x.id!==o.id&&x.status==='open'&&x.due>=TODAY&&monday(x.orig)===monday(o.orig)&&chore(x.cid).flex!==false&&!x.vol&&!x.pending&&x.due!==o.due);
  h+=`<h3 style="margin:0">Swap days with…</h3><p class="small">Both chores trade days. Pick another one of ${esc(m.name)}’s this week.</p>`;
  h+=moveBlock(o)?`<div class="note">${icon('lock')}<div>${moveBlock(o)}</div></div>`:cands.length?`<div class="pick">${cands.map(x=>`<div tabindex="0" role="button" class="row" data-a="doswap" data-id="${x.id}" style="--c:${m.color}"><span class="cico">${icon(oc(x).cat)}</span><div class="rbody"><div class="rname">${esc(oc(x).name)}</div><div class="rmeta">${rel(x.due)} → would move to ${rel(o.due)}</div></div>${icon('swap','chev')}</div>`).join('')}</div>`:`<div class="empty"><b>Nothing to swap with</b>There are no other flexible chores left this week.</div>`;
  return h+`<button class="btn big" data-a="mode" data-m="detail">Cancel</button>`}
 if(mode==='trade'){const to=state.sheet.to;
  if(!state.rules.trades)return h+`<div class="note">${icon('lock')}<div>Trades are turned off in this household.</div></div><button class="btn big" data-a="mode" data-m="detail">Back</button>`;
  if(moveBlock(o,true))return h+`<div class="note">${icon('lock')}<div>${moveBlock(o,true)}</div></div><button class="btn big" data-a="mode" data-m="detail">Back</button>`;
  if(!to)return h+`<h3 style="margin:0">Trade with who?</h3><p class="small">They’ll get a request and have to accept. It only changes these two days, not the regular schedule.</p><div class="pick">${active().filter(x=>x.id!==o.who).map(x=>`<div tabindex="0" role="button" class="row" data-a="tradeto" data-id="${x.id}" style="--c:${x.color}">${av(x,'lg')}<div class="rbody"><div class="rname">${esc(x.name)}</div><div class="rmeta">${weekOf(x.id).left} min left this week</div></div>${icon('chev','chev')}</div>`).join('')}</div><button class="btn big" data-a="mode" data-m="detail">Cancel</button>`;
  const tm=memOr(to);const cands=all().filter(x=>x.who===to&&x.status==='open'&&x.due>=TODAY&&x.due<=add(TODAY,13)&&chore(x.cid).flex!==false&&!x.vol&&!x.pending&&!x.subs.some(Boolean)).sort((a,b)=>a.due<b.due?-1:1);
  return h+`<h3 style="margin:0">Which of ${esc(tm.name)}’s chores do you want?</h3><p class="small">You take theirs, they take your ${esc(c.name)} (${rel(o.due)}).</p>${cands.length?`<div class="pick">${cands.map(x=>`<div tabindex="0" role="button" class="row" data-a="dotrade" data-id="${x.id}" style="--c:${tm.color}"><span class="cico">${icon(oc(x).cat)}</span><div class="rbody"><div class="rname">${esc(oc(x).name)}</div><div class="rmeta">${rel(x.due)} · ${oc(x).min} min</div></div><span class="btn sm">Request</span></div>`).join('')}</div>`:`<div class="empty"><b>Nothing tradeable</b>${esc(tm.name)} has no flexible chores in the next two weeks.</div>`}<button class="btn big" data-a="tradeto" data-id="">Back</button>`}
 if(mode==='reassign')return h+`<h3 style="margin:0">Give this one to…</h3><p class="small">Only this ${DL[dow(o.due)]}. The regular schedule stays the same.</p><div class="pick">${active().filter(x=>x.id!==o.who).map(x=>`<div tabindex="0" role="button" class="row" data-a="doreassign" data-id="${x.id}" style="--c:${x.color}">${av(x,'lg')}<div class="rbody"><div class="rname">${esc(x.name)}</div><div class="rmeta">${all().filter(y=>y.who===x.id&&y.due===o.due&&live(y)).reduce((s,y)=>s+minOf(y),0)} min that day</div></div></div>`).join('')}</div><button class="btn big" data-a="mode" data-m="detail">Cancel</button>`;
 if(mode==='return')return h+`<h3 style="margin:0">Send it back to redo</h3>${add(monday(o.orig),6)<TODAY?`<p class="small">This chore is from a week that’s already over. ${esc(m.name)} gets a redo as an extra chore today, and that week keeps its streak, badges and rewards.</p><div class="toggle" style="padding-top:4px"><div><b>Also count that week as missed</b><span>Ends the streak and takes back that week’s rewards (paid ones are flagged for you, never deducted)</span></div><button class="sw ${state.sheet.missed?'on':''}" data-a="retmissed" aria-pressed="${!!state.sheet.missed}"></button></div>`:''}<p class="small">${esc(m.name)} gets a note and the chore reopens. A redo by Sunday still counts as on time.${rw&&rw.on&&(rw.awards||[]).some(x=>x.occ===o.id&&['pending','approved'].includes(x.status))?` <b>Its reward is held until it’s redone, then comes back to you to approve.</b>`:''}</p><div class="pick">${['Missed a spot','Not finished','Put things away too','Please redo it together with me'].map(r=>`<div tabindex="0" role="button" class="row" data-a="doreturn" data-id="${esc(r)}" style="--c:var(--late)"><span class="cico">${icon('redo')}</span><div class="rbody"><div class="rname">${esc(r)}</div></div></div>`).join('')}</div><div class="field" style="margin-top:14px"><label for="ret-own">Or say it in your own words</label><div class="retown"><input id="ret-own" maxlength="120" placeholder="The bathroom mirror still has streaks" enterkeyhint="send"><button class="btn pri" data-a="doreturnown">Send back</button></div><span class="small">${esc(m.name)} sees this on the chore and in a notification.</span></div><button class="btn big" data-a="mode" data-m="detail">Cancel</button>`;
 const status=done?`<span class="tag ${o.onTime?'ok':'late'}">${icon('check')}Completed${o.onTime?'':' late'}${o.by?` by ${esc(memOr(o.by).name)}`:''}${o.at?` · ${doneWhen(o)}`:''}</span>`:late(o)?`<span class="tag late">${icon('clock')}${plural(daysLate(o),'day')} late · was due ${relLow(o.due)}</span>`:o.status==='excused'?'<span class="tag">Excused</span>':o.status==='superseded'?'<span class="tag">Replaced by a newer one</span>':`<span class="tag">Due ${relLow(o.due)}</span>`;
 h+=`<div style="display:flex;flex-wrap:wrap;gap:6px">${status}${o.due!==o.orig?`<span class="tag">Originally ${DL[dow(o.orig)]}</span>`:''}${chore(o.cid).flex===false&&!o.vol?`<span class="tag">${icon('lock')}Fixed day</span>`:''}${chore(o.cid).policy==='supersede'&&late(o)?`<span class="tag">Replaced if not done by the next one</span>`:''}${o.pending?'<span class="tag sun">Trade pending</span>':''}${o.vol&&!(o.status==='open'&&rwChoreTags(o))?'<span class="tag ok">Extra chore · never hurts a streak</span>':''}</div>`;
 if(n)h+=`<div class="small" style="margin-top:14px;display:flex;justify-content:space-between;font-weight:700"><span>Steps</span><span>${dn} of ${n}</span></div><div style="--c:${m.color};margin-top:6px">${bar(dn/n)}</div><div class="steps" style="--c:${m.color}">${o.subs.map((v,i)=>`<button class="step ${v?'on':''}" data-a="sub" data-i="${i}" ${o.status!=='open'||!state.online||state.busy?'disabled':''}><span class="box">${v?icon('tick'):''}</span><span>${esc(stepNames[i]||'Step '+(i+1))}</span></button>`).join('')}</div>`;
 if(c.ins)h+=`<div class="ins"><b>How to do it</b>${esc(c.ins)}</div>`;
 if(o.status==='open')h+=`<div style="margin-top:14px"><button class="btn pri big ${n&&dn===n&&state.me&&isAdmin(state.me)&&o.who!==state.me?'ready':''}" data-a="complete" ${(n&&dn<n)||!state.online||state.busy?'disabled':''}>${icon('check')}${n&&dn<n?`Finish all ${n} steps to complete`:state.me&&isAdmin(state.me)&&o.who!==state.me?`Mark ${esc(memOr(o.who).name)}’s chore done`:'Mark complete'}</button></div>`;
 if(!o.vol&&o.status==='open')h+=`<div class="acts"><button class="act" data-a="mode" data-m="move">${icon('move')}Move day</button><button class="act" data-a="mode" data-m="swap">${icon('swap')}Swap days</button><button class="act" data-a="mode" data-m="trade">${icon('trade')}Trade</button></div>`;
 if(admin)h+=`<div class="adminacts"><span class="lbl">Parent tools</span><div class="acts">${done?`<button class="act" data-a="reopen">${icon('undo')}Reopen</button><button class="act" data-a="mode" data-m="return">${icon('redo')}Send back</button><button class="act" data-a="edit" data-id="${o.cid}">${icon('edit')}Edit chore</button>`:o.status==='excused'?`<button class="act" data-a="unexcuse">${icon('undo')}Un-excuse</button>`:o.status==='open'?`<button class="act" data-a="excuse">${icon('excuse')}Excuse</button><button class="act" data-a="mode" data-m="reassign">${icon('person')}Give to…</button><button class="act" data-a="resetsub" ${n?'':'disabled'}>${icon('undo')}Reset steps</button>`:''}</div></div>`;
 if(o.hist&&o.hist.length)h+=`<div class="hist">${o.hist.map(x=>`<span>• ${esc(x)}</span>`).join('')}</div>`;
 return h}
function moveBlock(o,trade){const c=chore(o.cid),R=state.rules,admin=state.me&&isAdmin(state.me);if(o.vol)return'Bonus chores can’t be moved.';
 if(c.flex===false&&!admin)return`<b>${esc(oc(o).name)}</b> is fixed to its day.`;
 if(late(o)&&!R.overdueMove&&!admin)return'Late chores can’t be moved, so lateness can’t be erased. Finish it when you can, or ask a parent to excuse it.';
 if(!trade&&!R.selfMove&&!admin)return'Moving chores is turned off in this household.';
 if(o.pending)return'This chore already has a trade waiting for an answer.';
 if(trade&&!R.partialTrade&&o.subs.some(Boolean))return'This one is partly done, so it can’t be traded.';
 return''}
function sPin(){const p=state.pin;const len=state.rules.pinLength||4;const cool=state.coolUntil>Date.now();
 return `<div class="pin"><div class="grab"></div><h3>${p.title||'Enter your PIN'}</h3><p>${p.reason||''}</p><div class="pdots ${p.shake?'shake':''}">${[...Array(len)].map((_,i)=>`<span class="${i<p.entry.length?'f':''}"></span>`).join('')}</div><div class="perr" role="alert">${cool?`Too many tries. Wait ${Math.ceil((state.coolUntil-Date.now())/1000)} seconds.`:esc(p.err||'')}</div>
 <div class="keys">${[1,2,3,4,5,6,7,8,9].map(k=>`<button class="key" data-a="key" data-k="${k}" ${cool||p.busy?'disabled':''}>${k}</button>`).join('')}<button class="key t" data-a="pincancel">Cancel</button><button class="key" data-a="key" data-k="0" ${cool||p.busy?'disabled':''}>0</button><button class="key t" data-a="key" data-k="del" aria-label="Delete">${icon('left')}</button></div>
 <div class="demo">Forgot your PIN? A parent can set a new one in Admin → Members.</div></div>`}
function photoField(m){return `<div class="photoedit">${av(m,'xl')}<div class="btns"><label class="btn sm filebtn">${icon('camera')}${m.photo?'Change photo':'Upload photo'}<input type="file" accept="image/*" data-photo aria-label="Choose a photo"></label>${m.photo?`<button class="btn sm" data-a="nophoto">Remove</button>`:''}</div><span class="small">${state.sheet&&state.sheet.photoBusy?'Preparing photo…':'Cropped to a circle. Without a photo, the first letter of the name shows.'}</span></div>`}
function sMemberEdit(){const s=state.sheet,m=s.draft,len=state.rules.pinLength||4;
 return `<div class="shead"><h3>${s.id?'Edit '+esc(m.name):'Add a family member'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>${photoField(m)}
 <div class="field"><label for="m-name">Name</label><input id="m-name" data-m="name" value="${esc(m.name)}"></div>
 <div class="field"><label>Color</label><div class="swatches">${COLORS.map(c=>`<button class="${m.color===c?'on':''}" style="--c:${c}" data-a="mcolor" data-id="${c}" aria-label="Color ${c}"></button>`).join('')}</div></div>
 <div class="field"><label>Role</label><div class="seg"><button class="${m.role==='member'?'on':''}" data-a="mrole" data-id="member">Family member</button><button class="${m.role==='admin'?'on':''}" data-a="mrole" data-id="admin">Administrator</button></div></div>
 <div class="frow"><div class="field"><label for="m-email">Email (optional)</label><input id="m-email" type="email" data-m="email" value="${esc(m.email||'')}" placeholder="For email later"></div><div class="field"><label for="m-t">Weekly target, min</label><input id="m-t" type="number" inputmode="numeric" data-m="target" value="${m.target}"></div></div>
 <div class="field"><label for="m-pin">${s.id?`New PIN (leave blank to keep the current one)`:`PIN (${len} digits)`}</label><input id="m-pin" data-m="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="${len}" value="${esc(m.pin||'')}" placeholder="${len} digits, different from everyone else’s"></div>
 <div class="toggle"><div><b>Active</b><span>Inactive members keep their history but get no new chores</span></div><button class="sw ${m.active?'on':''}" data-a="mactive"></button></div>
 <button class="btn pri big" style="margin-top:14px" data-a="msave" ${state.busy?'disabled':''}>Save</button>`}
function sPhoto(){const d=state.sheet.draft;return `<div class="shead"><h3>${esc(d.name)}’s photo</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>${photoField(d)}<button class="btn pri big" data-a="psave" ${state.busy?'disabled':''}>Save</button>`}
function sTemplates(){return `<div class="shead"><h3>Start from a template</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><p class="small" style="margin-top:0">You can change anything before saving.</p><div class="pick">${TEMPLATES.map((t,i)=>`<div tabindex="0" role="button" class="row" data-a="usetpl" data-id="${i}" style="--c:var(--ink)"><span class="cico">${icon(t.cat)}</span><div class="rbody"><div class="rname">${esc(t.name)}</div><div class="rmeta">${t.min} min · ${DIFF[t.diff]}${t.subs.length?` · ${t.subs.length} steps`:''}</div></div>${icon('chev','chev')}</div>`).join('')}</div>`}
function sInstall(){return `<div class="shead"><h3>Add Homebase to your Home Screen</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="ins"><b>iPhone and iPad (Safari)</b>1. Tap the Share button. 2. Choose <b style="display:inline">Add to Home Screen</b>. 3. Tap Add. It opens full screen, like an app.</div><div class="ins"><b>Android (Chrome)</b>1. Tap the ⋮ menu. 2. Choose <b style="display:inline">Install app</b>. 3. Confirm.</div><p class="small">This device is set up as a ${household.personal?'personal phone, so it stays unlocked for 2 hours':`shared device, so it locks after ${state.rules.timeout} minutes`}.</p>`}
function sPause(){const s=state.sheet;return `<div class="shead"><h3>${s.all?'Vacation mode':'Pause chores'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>${s.all?'':`<div class="field"><label>Whose chores</label><div class="chips" style="flex-wrap:wrap"><button class="chip ${s.who==='all'?'on':''}" data-a="pwho" data-id="all">👨‍👩‍👧‍👦 Everyone</button>${active().map(m=>`<button class="chip ${s.who===m.id?'on':''}" data-a="pwho" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div></div>`}<div class="frow"><div class="field"><label for="p-f">From</label><input id="p-f" type="date" min="${TODAY}" value="${s.f||TODAY}"></div><div class="field"><label for="p-t">Through</label><input id="p-t" type="date" min="${TODAY}" value="${s.t||add(TODAY,2)}"></div></div><div class="field"><label for="p-l">Reason</label><input id="p-l" value="${esc(s.l||(s.all||s.who==='all'?'Family vacation':'Away'))}"></div><p class="small">Chores in this range are excused. They don’t count against streaks and aren’t given to anyone else. Schedules resume on their own afterward.</p><button class="btn pri big" data-a="savepause" ${state.busy?'disabled':''}>Pause chores</button>`}
/* Optional reward while making a one-time or bonus chore (only when Rewards and bonus-chore rewards are on) */
const rwChoreOn=()=>typeof rwOn==='function'&&rwOn()&&cfg().bonus&&(cfg().money||cfg().goods);
const linkedRewards=cid=>typeof rwList==='function'?rwList().filter(r=>r.trig&&r.trig.k==='chore'&&r.trig.chore===cid&&r.status!=='archived'):[];
function oneoffReward(d){if(!rwChoreOn())return'';const r=d.rw||{type:''},types=[['','None'],...Object.entries(RW_TYPES).filter(([k])=>k==='money'?cfg().money:cfg().goods).map(([k,[l,e]])=>[k,`${e} ${l}`])];
 return `<div class="field orw"><label>Reward <span class="small">(optional)</span></label><div class="chips orwchips">${types.map(([k,l])=>`<button class="chip ${(r.type||'')===k?'on':''}" data-a="orwtype" data-id="${k}">${l}</button>`).join('')}</div>
 ${r.type==='money'?`<div class="field" style="margin-top:10px;max-width:160px"><label for="o-rwd">Amount ($)</label><input id="o-rwd" type="number" inputmode="decimal" min="0.25" step="0.25" data-m="rwd" value="${esc(d.rwd??(r.cents?r.cents/100:''))}" placeholder="5"></div>`
  :r.type?`<div class="field" style="margin-top:10px"><label for="o-rwn">${{privilege:'The privilege',experience:'The experience',item:'The item',custom:'The reward'}[r.type]}</label><input id="o-rwn" data-m="rwn" maxlength="60" value="${esc(d.rwn??(r.name||''))}" placeholder="${{privilege:'e.g. 30 extra minutes of screen time',experience:'e.g. Ice cream with Dad',item:'e.g. A new book',custom:'e.g. Pick Friday’s movie'}[r.type]}"></div>`:''}
 ${r.type?`<div class="toggle" style="margin-top:6px"><div><b>A parent checks it first</b><span>${r.approval==='auto'?'Paid as soon as it’s marked done':'You approve it after the chore is done'}</span></div><button class="sw ${r.approval!=='auto'?'on':''}" data-a="orwappr" aria-label="A parent checks it first" aria-pressed="${r.approval!=='auto'}"></button></div>`:''}</div>`}
function grabPick(d){const g=d.grab||{k:'all'},some=g.k==='some'?g.ids||[]:[];
 const say=g.k==='children'?'Any kid can claim it':g.k==='some'?`Only ${esc(andList(some.map(id=>memOr(id).name)))} can claim it`:'Anyone in the family can claim it';
 return `<div class="field"><label>Who can grab it</label><div class="chips" style="flex-wrap:wrap"><button class="chip ${g.k==='children'?'on':''}" data-a="ograb" data-id="children">Kids</button><button class="chip ${g.k==='all'?'on':''}" data-a="ograb" data-id="all">Anyone</button>${active().map(m=>`<button class="chip ${some.includes(m.id)?'on':''}" data-a="ograb" data-id="${m.id}" aria-pressed="${some.includes(m.id)}">${av(m)}${esc(m.name)}</button>`).join('')}</div><div class="small" style="margin-top:6px">${say}${g.k!=='some'?' · or tap people to pick just them':''}</div></div>`}
function sOneOff(){const d=state.sheet.draft;const tgt=d.who==='grabs'?null:mem(d.who);
 const ed=state.sheet.id,past=ed&&d.date<TODAY;
 return `<div class="shead"><div><h3>${ed?'Edit one-time chore':'One-time chore'}</h3><div class="smeta">${ed?'Changes apply to the to-do if it isn’t started yet.':'Post it for anyone to claim, or give it to one person.'}</div></div><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="field"><label for="o-name">What needs doing?</label><input id="o-name" data-m="name" value="${esc(d.name)}" placeholder="e.g. Clean out the minivan"></div>
 <div class="field"><label>Who</label><div class="chips" style="flex-wrap:wrap"><button class="chip ${d.who==='grabs'?'on':''}" data-a="owho" data-id="grabs">${icon('hand')}Up for grabs</button>${active().map(m=>`<button class="chip ${d.who===m.id?'on':''}" data-a="owho" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div></div>
 ${d.who==='grabs'?grabPick(d):''}
 <div class="frow"><div class="field"><label for="o-date">${d.who==='grabs'?'Available from':'Due'}</label><input id="o-date" type="date" min="${past?d.date:TODAY}" data-m="date" value="${d.date}"></div></div>${areaChips(d.cat,'ocat',!state.sheet.id&&!state.sheet.catSet&&d.cat==='misc')}${minChips(d.min,'omin','id="o-min" data-m="min"')}
 <div class="field"><label>Difficulty</label><div class="seg" style="align-self:flex-start">${Object.entries(DIFF).map(([k,l])=>`<button class="${d.diff===k?'on':''}" data-a="odiff" data-id="${k}">${l}</button>`).join('')}</div></div>
 <div class="field"><label for="o-ins">Instructions (optional)</label><textarea id="o-ins" data-m="ins" placeholder="Anything that helps it get done right">${esc(d.ins)}</textarea></div>
 ${tgt?`<div class="toggle"><div><b>Required</b><span>${d.required?`Counts toward ${esc(tgt.name)}’s streak, like a regular chore`:`A bonus: counts toward badges, never against ${esc(tgt.name)}’s streak`}</span></div><button class="sw ${d.required?'on':''}" data-a="oreq" aria-label="Required" aria-pressed="${d.required}"></button></div>`:`<p class="small">It shows under “Up for grabs” on the Family screen. The first person to claim it gets it. Unclaimed, it never counts against anyone.</p>${ed?`<div class="toggle"><div><b>Open for claiming</b><span>${d.claimable!==false?'Anyone can claim it now':'Hidden from Up for grabs until you turn this back on'}</span></div><button class="sw ${d.claimable!==false?'on':''}" data-a="oclaim" aria-label="Open for claiming" aria-pressed="${d.claimable!==false}"></button></div>`:''}`}
 ${oneoffReward(d)}
 ${ed?`<button class="btn danger" style="margin-top:10px" data-a="oremove">${state.sheet.sure?'Tap again to remove it':'Remove this chore'}</button><p class="small" style="margin-top:4px">${state.sheet.sure?'Its to-do disappears. Anything already done stays in the history.':''}</p>`:''}
 <div class="sfoot"><button class="btn pri big" data-a="osave" ${state.busy?'disabled':''}>${ed?'Save':tgt?`Give it to ${esc(tgt.name)}`:'Post it'}</button></div>`}

/* ---------- render ---------- */
const app=document.getElementById('app'),layer=document.getElementById('layer');
function navBtn(t,ic,l,dot){const on=state.tab===t||(t==='achievements'&&state.tab==='rewards')||(t==='more'&&['notifications','report','workload','print','admin'].includes(state.tab));return `<button class="${on?'on':''}" data-a="tab" data-t="${t}" aria-current="${on?'page':'false'}">${icon(ic)}<span>${l}</span>${dot?'<span class="dot"></span>':''}</button>`}
function render(){
 if(state.boot==='loading'){app.innerHTML=`<div class="splash">Loading…</div>`;return}
 if(state.boot==='setup'){app.innerHTML=vSetup();layer.innerHTML='';return}
 if(state.boot==='join'){app.innerHTML=vJoin();layer.innerHTML='';return}
 let v;
 switch(state.tab){case'family':v=state.member?vMember(state.member):vFamily();break;case'mine':v=state.member&&state.member!==state.me?vMember(state.member):vMine();break;case'schedule':v=vSchedule();break;case'achievements':v=vAch();break;case'rewards':v=vRewards();break;case'more':v=vMore();break;case'notifications':v=vNotes();break;case'report':v=vReport();break;case'workload':v=vWorkload();break;case'print':v=vPrint();break;case'admin':v=vAdmin();break;default:v=vFamily()}
 const hasDot=state.me&&myNotes().some(n=>n.unread);
 const sx=sideSave(app);
 app.innerHTML=`<div class="app"><nav class="nav" aria-label="Main"><div class="brand"><span class="logo"><img src="/icons/icon-192.png" alt=""></span>Homebase</div>${navBtn('family','home','Family')}${navBtn('mine','check','My Chores')}${navBtn('schedule','cal','Schedule')}${navBtn('achievements','trophy','Achievements')}${navBtn('more','more','More',hasDot)}<div class="navfoot">${esc(household.name)}</div></nav><main id="main">${v}</main></div>`;sideRestore(app,sx);navPill();
 renderLayer();fixSeps()}
/* Rows that scroll sideways (name filters, chips, the person switcher…) keep their place when the screen redraws,
   and the one you picked stays in view, instead of jumping back to the start. */
/* Shared pickers so every chore form looks and works the same */
const areaChips=(cur,a,fresh,label='Area')=>`<div class="field"><label>${label}</label><div class="chips cw-cats"${fresh?' data-fresh="1"':''}>${Object.entries(CATS).map(([k,l])=>`<button class="chip ${cur===k?'on':''}" data-a="${a}" data-id="${k}">${icon(k)}${l}</button>`).join('')}</div></div>`;
const minChips=(cur,a,attr)=>`<div class="field"><label>Minutes</label><div class="chips">${CW_MIN.map(n=>`<button class="chip ${+cur===n?'on':''}" data-a="${a}" data-id="${n}">${n} min</button>`).join('')}</div><input type="number" inputmode="numeric" min="1" max="600" ${attr} value="${cur}" style="max-width:120px;margin-top:8px" aria-label="Minutes"></div>`;
const SIDE='.chips,.pswitch,.achnav,.gmiles,.seg,.daypick';
function sideSave(root){const out={};root.querySelectorAll(SIDE).forEach((e,i)=>{if(e.scrollLeft>0)out[e.className+'#'+i]=e.scrollLeft});return out}
function sideRestore(root,saved){root.querySelectorAll(SIDE).forEach((e,i)=>{if(e.scrollWidth<=e.clientWidth+1)return;const k=e.className+'#'+i;if(saved[k]!=null)e.scrollLeft=saved[k];
 // a new chore starts on Other (the last area): rows marked fresh stay at their start until an area is picked or guessed
 if(e.dataset.fresh)return;
 const on=e.querySelector('.on,[aria-current]');if(on){const l=on.offsetLeft-e.offsetLeft,r=l+on.offsetWidth;if(l<e.scrollLeft)e.scrollLeft=Math.max(0,l-16);else if(r>e.scrollLeft+e.clientWidth)e.scrollLeft=r-e.clientWidth+16}})}
/* Phone nav: the current-tab pill slides to the new tab (the bar is redrawn each time, so the pill remembers where it was) */
let navPrev=null;const navMQ=matchMedia('(max-width:759px)'),calmMQ=matchMedia('(prefers-reduced-motion: reduce)');
function navPill(){const nav=app.querySelector('.nav');if(!nav)return;const on=nav.querySelector('button.on');let p=nav.querySelector('.navpill');
 if(!navMQ.matches||!on){if(p)p.remove();navPrev=null;return}
 if(!p){p=document.createElement('span');p.className='navpill';p.setAttribute('aria-hidden','true');nav.prepend(p)}
 const r={x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight},f=navPrev||r;navPrev=r;
 p.style.transition='none';p.style.height=r.h+'px';p.style.width=f.w+'px';p.style.transform=`translate(${f.x}px,${r.y}px)`;
 if(f!==r&&(f.x!==r.x||f.w!==r.w)&&!calmMQ.matches){void p.offsetWidth;p.style.transition='transform .42s cubic-bezier(.34,1.32,.5,1),width .42s cubic-bezier(.34,1.32,.5,1)'}
 p.style.width=r.w+'px';p.style.transform=`translate(${r.x}px,${r.y}px)`}
addEventListener('resize',()=>{navPrev=null;navPill()});
function renderLayer(){let h='';const s=state.sheet;const was=layer.querySelector('.sheet'),keepY=was&&s&&!s.enter&&was.dataset.t===s.type?was.scrollTop:null;document.documentElement.classList.toggle('sheet-open',!!(s||state.pin));
 if(s){const body=s.type==='chore'?sChore():s.type==='member'?sMemberEdit():s.type==='templates'?sTemplates():s.type==='install'?sInstall():s.type==='pause'?sPause():s.type==='oneoff'?sOneOff():s.type==='photo'?sPhoto():s.type==='badge'?sBadge():s.type==='badgewiz'?sBadgeWiz():s.type==='badgeideas'?sBadgeIdeas():s.type==='goal'?sGoal():s.type==='goaledit'?sGoalEdit():s.type==='goalwiz'?sGoalWiz():s.type==='fresh'?sFresh():s.type==='quick'?sQuick():s.type==='chorewiz'?sChoreWiz():s.type==='rwwiz'?sRewardWiz():s.type==='pushset'?sPushSettings():s.type==='dayadd'?sDayAdd():s.type==='store'?sStoreAdd():s.type==='cashask'?sCashAsk():rwSheet(s);h+=`<div class="scrim ${s.enter?'enter':''}" data-a="scrim"><div class="sheet" data-t="${s.type}" role="dialog" aria-modal="true"><div class="grab"></div>${body}</div></div>`;s.enter=false}
 if(state.pin){h+=`<div class="scrim ${state.pin.enter?'enter':''}" data-a="scrim" style="z-index:70"><div class="sheet" role="dialog" aria-modal="true" aria-label="Enter PIN" style="max-width:420px">${sPin()}</div></div>`;state.pin.enter=false;state.pin.shake=false}
 if(state.toast)h+=`<div class="toast" role="status"><span>${state.toast.msg}</span>${state.toast.undo?`<button data-a="undo">Undo</button>`:''}</div>`;
 const sxl=sideSave(layer);layer.innerHTML=h;sideRestore(layer,sxl);if(keepY){const n=layer.querySelector('.sheet');if(n)n.scrollTop=keepY}if(state.busy)markWorking();fixSeps()}
let toastT;function toast(msg,undo){state.toast={msg,undo};clearTimeout(toastT);toastT=setTimeout(()=>{state.toast=null;renderLayer()},undo?6000:3500);renderLayer()}
function celebrate(color){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const b=document.createElement('div');b.className='burst';b.style.setProperty('--c',color);const cols=[color,'#F5C33B','#62D394','#FF9466','#9DC1F2'];
 b.innerHTML=`<div class="ok">${icon('tick')}</div>`+[...Array(18)].map((_,i)=>{const a=i/18*Math.PI*2,r=110+(i%3)*40;return `<i style="background:${cols[i%5]};--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px"></i>`}).join('');document.body.appendChild(b);setTimeout(()=>b.remove(),1000)}

/* ---------- auth ---------- */
const anyone=()=>true,adminOnly=m=>m.role==='admin',ownerOr=id=>m=>m.id===id||m.role==='admin';
function auth(ok,cb,reason,deny){if(state.me&&mem(state.me)&&ok(mem(state.me))){touch();return cb(mem(state.me))}
 state.pin={ok,cb,reason,deny,entry:'',err:state.me?`${esc(mem(state.me)?.name||'')} can’t do this. Enter a different PIN to switch.`:'',enter:true};renderLayer()}
async function pinKey(k){const p=state.pin;if(!p||p.busy||state.coolUntil>Date.now())return;const len=state.rules.pinLength||4;
 if(k==='del'){p.entry=p.entry.slice(0,-1);p.err='';return renderLayer()}
 if(p.entry.length>=len)return;p.entry+=k;p.err='';renderLayer();
 if(p.entry.length<len)return;
 p.busy=true;renderLayer();
 try{const d=await api('unlock',{pin:p.entry});p.busy=false;const m=d&&d.me&&mem(d.me.id);if(!m){state.pin=null;render();return}
  if(!p.ok(m)){p.err=p.deny?p.deny(m):`That’s ${m.name}’s PIN. Only the owner or a parent can do this.`;p.entry='';p.shake=true;render();return}
  state.pin=null;render();p.cb(m)}
 catch(e){p.busy=false;p.entry='';p.shake=true;p.err=e.message;if(e.data&&e.data.wait){state.coolUntil=Date.now()+e.data.wait*1000;const t=setInterval(()=>{if(!state.pin||Date.now()>state.coolUntil){clearInterval(t);if(state.pin)state.pin.err=''}renderLayer()},1000)}renderLayer()}}
let idleT;function touch(){clearTimeout(idleT);if(!state.me)return;const minutes=household.personal?120:(state.rules.timeout||5);
 idleT=setTimeout(()=>{if(!state.me)return;const n=mem(state.me)?.name||'';api('lock',{}).catch(()=>{}).finally(()=>{state.me=null;state.sheet=null;if(state.tab==='admin')state.tab='family';render();toast(`Locked after ${minutes} minutes. Bye, ${esc(n)}!`)})},minutes*60000)}

/* ---------- actions ---------- */
async function finish(o,res){const m=memOr(o.who);if(!res)return;state.sheet=null;
 const t=todayOf(o.who),left=t.total-t.done+overdueOf(o.who).length;celebrate(m.color);render();
 toast(left?`Nice work, ${esc(m.name)}! ${plural(left,'chore')} to go.`:`That’s everything, ${esc(m.name)}. Great job!`,()=>act('uncomplete',{id:o.id}))}
/* Back to top: a small button bottom-right once you've scrolled down a long page. */
(()=>{const btn=document.createElement('button');btn.className='totop';btn.type='button';btn.setAttribute('aria-label','Back to top');btn.textContent='↑';btn.onclick=()=>scrollTo({top:0,behavior:'smooth'});
 let last=0,t=0;const place=()=>{if(!btn.isConnected&&document.body)document.body.appendChild(btn);const y=scrollY,up=y<last-4;if(Math.abs(y-last)>4){btn.classList.toggle('show',up&&y>700);last=y}
  if(y<=700)btn.classList.remove('show');clearTimeout(t);if(btn.classList.contains('show'))t=setTimeout(()=>btn.classList.remove('show'),2500)};
 addEventListener('scroll',place,{passive:true});addEventListener('DOMContentLoaded',place)})();
/* Sheets close with a swipe down (from the grab bar or header, or anywhere once the sheet is scrolled to the top), like iOS.
   The sheet follows the finger; a short or slow drag springs back. The PIN pad is left alone. */
(()=>{let s=null;
 document.addEventListener('touchstart',e=>{const sh=e.target.closest&&e.target.closest('#layer .sheet');if(!sh||e.touches.length!==1||sh.getAttribute('aria-label')==='Enter PIN')return;
  const top=!!e.target.closest('.grab,.shead');if(!top&&sh.scrollTop>0)return;if(e.target.closest('input,textarea,select'))return;
  s={sh,top,y:e.touches[0].clientY,t:Date.now(),dy:0,drag:false}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!s)return;const dy=e.touches[0].clientY-s.y;
  if(!s.drag){if(dy<6){if(dy<-6)s=null;return}if(!s.top&&s.sh.scrollTop>0){s=null;return}s.drag=true;s.sh.style.transition='none'}
  s.dy=Math.max(0,dy);s.sh.style.transform=`translateY(${s.dy}px)`;e.preventDefault()},{passive:false});
 const end=()=>{if(!s)return;const{sh,dy,t,drag}=s;s=null;if(!drag)return;const v=dy/Math.max(1,Date.now()-t);sh.style.transition='transform .2s ease';
  if(dy>110||(dy>40&&v>0.5)){sh.style.transform='translateY(110%)';setTimeout(()=>{state.sheet=null;renderLayer()},190)}else sh.style.transform=''};
 document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)})();
/* Admin › Settings › Start fresh: shows what will be erased, then erases it once confirmed. */
function sFresh(){const s=state.sheet,c=s.counts;const n=(v,one,many)=>`<b>${(v||0).toLocaleString()}</b> ${v===1?one:many}`;
 if(!c)return `<div class="shead"><h3 style="flex:1">Start fresh</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><p class="small">Counting what’s there…</p>`;
 return `<div class="shead"><h3 style="flex:1">Start fresh on ${longDay(s.from)}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="card" style="margin-bottom:12px"><b>Erased</b><ul class="fresh">${[n(c.todos,'to-do','to-dos')+` (${(c.done||0).toLocaleString()} done, the rest missed or upcoming)`,n(c.trades,'trade','trades'),n(c.notes,'notification','notifications'),n(c.activity,'activity entry','activity entries'),n(c.goal_entries,'goal entry','goal entries'),
  c.old_goals?n(c.old_goals,'ended or turned-down goal','ended or turned-down goals'):'',c.awards?n(c.awards,'reward earned','rewards earned'):'',c.money_lines?n(c.money_lines,'money line','money lines')+' (balances go back to $0)':''].filter(Boolean).map(x=>`<li>${x}</li>`).join('')}</ul></div>
 <div class="card" style="margin-bottom:12px"><b>Kept, starting ${longDay(s.from)}</b><ul class="fresh"><li>${n(c.chores,'chore','chores')} and ${n(c.goals,'goal','goals')}</li><li>Everyone’s PINs, settings, achievements and reward setup</li><li>Phones with notifications turned on</li></ul></div>
 <div class="field"><label>Day one</label><div class="seg"><button class="${s.from===TODAY?'on':''}" data-a="freshday" data-id="${TODAY}">Today, ${md(TODAY)}</button><button class="${s.from===add(TODAY,1)?'on':''}" data-a="freshday" data-id="${add(TODAY,1)}">Tomorrow, ${md(add(TODAY,1))}</button></div></div>
 <label class="fresh-ok"><input type="checkbox" data-freshok ${s.ok?'checked':''}> I understand this can’t be undone</label>
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn danger" data-a="freshgo" ${s.ok?'':'disabled'}>Erase and start fresh</button></div>`}
/* Parents' quick add (the + in the header): the things you add most, one tap from anywhere. */
function sQuick(){const kids=active().filter(m=>m.role!=='admin'),goalsOn=typeof GOALS!=='undefined'&&GOALS,rwon=typeof rwOn==='function'&&rwOn();
 const item=(a,e,t,d,extra='')=>`<button class="qitem" ${a}><span class="qe">${e}</span><span><b>${t}</b><small>${d}</small></span>${icon('chev','chev')}</button>${extra}`;
 return `<div class="shead"><h3 style="flex:1">Add</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="qlist">
 ${item('data-a="qgo" data-id="chore"','🧹','New chore','Repeats on a schedule')}
 ${item('data-a="qgo" data-id="oneoff"','⚡','One-time or bonus chore','Just once, or up for grabs')}
 ${item('data-a="qgo" data-id="badge"','🏅','New achievement','A badge or family milestone')}
 ${goalsOn&&kids.length?`<div class="qitem qkids"><span class="qe">🌱</span><span><b>New goal for…</b><span class="chips" style="margin-top:6px">${kids.map(m=>`<button class="chip" data-a="qgo" data-id="goal" data-who="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</span></span></div>`:''}
 ${rwon?item('data-a="qgo" data-id="reward"','🎁','New reward','Money, an experience, a privilege'):''}
 ${item('data-a="qgo" data-id="pause"','⏸','Pause chores','Sick day, trip or vacation')}
 ${item('data-a="qgo" data-id="board"','🗓','Schedule board','Change days or people for many chores')}</div>`}
const A={
 quick:()=>auth(adminOnly,()=>{state.sheet={type:'quick',enter:true};renderLayer()},'to add something'),
 qgo:d=>{state.sheet=null;renderLayer();const k=d.id;
  if(k==='chore')return A.newchore();if(k==='oneoff')return A.oneoff({});if(k==='badge'){state.bdgSide='chores';return A.bdgadd()}
  if(k==='goal')return A.goalwiz({id:d.who});if(k==='reward')return A.rwnew();if(k==='pause')return A.addpause({});if(k==='board')return A.board({})},
 fresh:()=>auth(adminOnly,async()=>{state.sheet={type:'fresh',enter:true};renderLayer();const r=await act('fresh_start',{});if(r&&state.sheet&&state.sheet.type==='fresh'){state.sheet.counts=r.result.counts;state.sheet.from=r.result.from;renderLayer()}},'to start fresh'),
 freshday:d=>{state.sheet.from=d.id;renderLayer()},
 freshgo:async()=>{const s=state.sheet;if(!s.ok)return;const r=await act('fresh_start',{confirm:true,from:s.from});if(r){state.sheet=null;renderLayer();state.tab='family';state.member=null;render();scrollTo(0,0);toast(`All set. Everything starts ${longDay(r.result.from)}.`)}},
 achadd:()=>{state.bdgSide='chores';A.bdgadd()},
 achjump:d=>{const el=document.getElementById(d.id);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},
 tab:d=>{state.tab=d.t;state.member=null;state.editor=null;state.sheet=null;render();scrollTo(0,0)},
 // cheers show instantly; the save happens in the background (and is undone if it fails)
 cheer:d=>{const before=CHEERS.slice(),mine=CHEERS.find(c=>c.kind===d.k&&c.t===d.t&&c.by===state.me),e=mine&&mine.e===d.e?null:d.e;
  const owner=(mine&&mine.owner)||null;CHEERS=CHEERS.filter(c=>c!==mine);if(e)CHEERS.push({kind:d.k,t:d.t,by:state.me,e,owner});render();if(state.sheet)renderLayer();
  saveBg('cheer:'+d.t,{type:'cheer',kind:d.k,target:d.t,emoji:e}).catch(err=>{CHEERS=before;render();if(state.sheet)renderLayer();toast(esc(err.message))})},
 member:d=>{if(state.tab!=='family'&&state.tab!=='mine')state.tab='family';state.member=d.id;render();scrollTo(0,0)},
 open:d=>{state.sheet={type:'chore',id:d.id,mode:'detail',enter:true};touch();renderLayer()},
 close:()=>{state.sheet=null;renderLayer()},
 scrim:(d,e)=>{const t=e.target;if(t.classList.contains('scrim')||t.closest('button[data-a=scrim]')){if(state.pin)state.pin=null;else state.sheet=null;renderLayer()}},
 check:d=>{const o=occs[d.id];if(!o)return;if(o.status!=='open'||(o.subs.length&&o.subs.some(v=>!v)))return A.open(d);
  // a parent checking off someone else's chore taps twice (a stray tap while scrolling shouldn't count for a kid); their own is one tap
  if(state.me&&isAdmin(state.me)&&o.who!==state.me&&state.ckSure!==o.id){state.ckSure=o.id;render();clearTimeout(A._ckT);A._ckT=setTimeout(()=>{if(state.ckSure===o.id){state.ckSure=null;render()}},4000);return}
  state.ckSure=null;
  auth(ownerOr(o.who),()=>finishNow(o,{body:{type:'complete',id:o.id}}),`to check off <b>${esc(oc(o).name)}</b>`,m=>`That’s ${m.name}’s PIN. This is ${memOr(o.who).name}’s chore.`)},
 complete:()=>{const o=occs[state.sheet.id];auth(ownerOr(o.who),()=>finishNow(o,{body:{type:'complete',id:o.id}}),`to finish <b>${esc(oc(o).name)}</b>`)},
 sub:d=>{const o=occs[state.sheet.id];auth(ownerOr(o.who),()=>{const i=+d.i,before=[...o.subs];o.subs[i]=o.subs[i]?0:1;
  const all=o.subs.length&&o.subs.every(Boolean),other=state.me&&isAdmin(state.me)&&o.who!==state.me,body={type:'sub',id:o.id,i};
  if(all&&!other)return finishNow(o,{body,revertSubs:before});
  renderLayer();render();if(all)toast(`All steps checked. Tap “Mark ${esc(memOr(o.who).name)}’s chore done” when it’s finished.`);
  saveBg(o.id,body).catch(e=>{o.subs=before;renderLayer();render();toast(esc(e.message))})},'to check off steps')},
 mode:d=>{const o=occs[state.sheet.id];if(d.m==='detail'){state.sheet.mode='detail';state.sheet.to=null;return renderLayer()}
  const pred=['reassign','return'].includes(d.m)?adminOnly:ownerOr(o.who);auth(pred,()=>{state.sheet.mode=d.m;state.sheet.to=null;render()},d.m==='trade'?'to start a trade':'to change this chore')},
 domove:async d=>{const r=await act('move',{id:state.sheet.id,date:d.d});if(r){state.sheet.mode='detail';renderLayer();toast(`Moved to ${relLow(d.d)}`)}},
 doswap:async d=>{const r=await act('swap',{a:state.sheet.id,b:d.id});if(r){state.sheet.mode='detail';renderLayer();toast('Swapped')}},
 tradeto:d=>{state.sheet.to=d.id||null;renderLayer()},
 dotrade:async d=>{const r=await act('trade_request',{a:state.sheet.id,b:d.id});if(r){const to=memOr(occs[d.id]?.who);state.sheet=null;render();toast(`Request sent to ${esc(to.name)}`)}},
 tradeok:d=>{const t=trades.find(x=>x.id===d.id);auth(ownerOr(t.to),async()=>{if(await act('trade_answer',{id:t.id,accept:true}))toast(state.rules.tradeApproval&&!isAdmin(state.me)?'Accepted. A parent needs to OK it.':'Trade accepted. Both calendars are updated.')},'to answer this trade')},
 tradeno:d=>{const t=trades.find(x=>x.id===d.id);auth(ownerOr(t.to),async()=>{if(await act('trade_answer',{id:t.id,accept:false}))toast('Trade declined')},'to answer this trade')},
 tapprove:d=>auth(adminOnly,async()=>{if(await act('trade_approve',{id:d.id,accept:true}))toast('Trade approved')},'to approve trades'),
 tdeny:d=>auth(adminOnly,async()=>{if(await act('trade_approve',{id:d.id,accept:false}))toast('Trade not approved')},'to approve trades'),
 excuse:async()=>{const id=state.sheet.id;if(await act('excuse',{id})){state.sheet=null;render();toast('Excused. It won’t affect any streak.',()=>act('unexcuse',{id}))}},
 unexcuse:async()=>{if(await act('unexcuse',{id:state.sheet.id}))toast('Back on the list')},
 reopen:async()=>{if(await act('reopen',{id:state.sheet.id}))toast('Reopened. Progress and streaks are updated.')},
 doreturnown:()=>{const v=(document.getElementById('ret-own')?.value||'').trim();if(!v)return toast('Write a reason, or pick one above');A.doreturn({id:v})},
 retmissed:()=>{state.sheet.missed=!state.sheet.missed;renderLayer()},
 doreturn:async d=>{const o=occs[state.sheet.id];const r=await act('return',{id:o.id,reason:d.id,missed:!!state.sheet.missed});if(!r)return;
  if(r.result&&r.result.redo){state.sheet=null;render();toast(`Sent back as a redo for ${esc(memOr(o.who).name)}. That week keeps its results.`)}
  else{state.sheet.mode='detail';renderLayer();toast(`Sent back to ${esc(memOr(o.who).name)}`)}},
 doreassign:async d=>{if(await act('reassign_occ',{id:state.sheet.id,who:d.id})){state.sheet.mode='detail';renderLayer();toast(`Given to ${esc(memOr(d.id).name)}`)}},
 resetsub:()=>act('reset_subs',{id:state.sheet.id}),
 claim:d=>{const v=vols.find(x=>x.id===d.id);auth(anyone,async m=>{if(await act('claim',{id:v.id}))toast(`${esc(v.name)} is yours, ${esc(m.name)}. Thanks for helping out!`)},`to claim <b>${esc(v.name)}</b>`)},
 unlock:()=>auth(anyone,m=>{if(m.role!=='admin'&&state.tab==='family'){state.tab='mine';state.member=null;render();scrollTo(0,0)}toast(`Hi ${esc(m.name)}! You’re unlocked.`)},'to make changes'),
 lock:async()=>{const n=state.me&&mem(state.me)?.name;await api('lock',{}).catch(()=>{});state.me=null;state.sheet=null;clearTimeout(idleT);if(state.tab==='admin')state.tab='family';render();toast(n?`Locked. See you later, ${esc(n)}.`:'Locked')},
 switch:async()=>{await api('lock',{}).catch(()=>{});state.me=null;render();A.unlock()},
 key:d=>pinKey(d.k),
 pincancel:()=>{state.pin=null;renderLayer()},
 undo:()=>{const u=state.toast&&state.toast.undo;state.toast=null;renderLayer();u&&u()},
 wk:d=>{state.wk=d.d==='0'?0:Math.max(-8,Math.min(1,state.wk+(+d.d)));render()},
 filter:d=>{state.filter=d.id;render()},
 ach:d=>{const same=state.tab==='achievements'&&!state.member;state.tab='achievements';state.member=null;state.achFor=d.id;render();if(!same)scrollTo(0,0)},
 report:d=>{state.report=+d.d;render()},
 board:d=>auth(adminOnly,()=>{if(d.id==='close'){const n=state.board?bdChanges().length:0,back=state.board&&state.board.back;state.board=null;if(back)state.tab=back;render();scrollTo(0,0);if(n)toast('Changes discarded');return}
  state.board={from:'next',who:'all',draft:{},back:state.tab!=='admin'?state.tab:null};state.admin='chores';state.tab='admin';state.member=null;render();scrollTo(0,0)},'to change the schedule'),
 bdadd:d=>A.newchore({who:d.id}),
 bdnew:()=>{const w=state.board&&state.board.who;A.newchore(w&&w!=='all'?{who:w}:{})},
 bdwho:d=>{state.board.who=d.id;render()},
 bdfrom:d=>{state.board.from=d.id;render()},
 bdday:d=>{const c=chores.find(x=>x.id===d.id),B=state.board;const cur=B.draft[c.id]||(B.draft[c.id]={});const days=cur.d||bdDays(c.rule).slice();const i=+d.d;cur.d=days.includes(i)?days.filter(x=>x!==i):[...days,i];render()},
 bdundo:d=>{delete state.board.draft[d.id];render()},
 bdsave:async()=>{const B=state.board,changes=bdChanges();if(!changes.length)return;const r=await act('chore_bulk',{changes,from:B.from==='today'?'today':'next'});
  if(r){state.board=null;state.admin='chores';if(B.back)state.tab=B.back;render();scrollTo(0,0);toast(`Saved. ${plural(changes.length,'chore')} updated from ${relLow(r.result.from)==='today'?'today':longDay(r.result.from)}.`)}},
 showarch:()=>{state.showArch=!state.showArch;state.archN=20;render()},
 archmore:()=>{state.archN=(state.archN||20)+20;render()},
 revwho:d=>{state.revWho=d.id;state.revAll=false;render()},
 revall:()=>{state.revAll=true;render()},
 sendback:d=>auth(adminOnly,()=>{state.sheet={type:'chore',id:d.id,mode:'return',enter:true};renderLayer()},'to send a chore back'),
 printwk:d=>{state.printNext=d.id==='1';render()},
 printgo:async d=>{const {ws,days,rows}=printData();
  // iPhone/iPad (Safari and the installed app) can't print a page from an app, so they get a PDF and the share sheet.
  // Everything else, Android included, has a real print screen (printers and Save as PDF).
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent));
  if(d.id!=='pdf'&&!ios){window.print();return}
  const blob=chartPdf({title:`Chores · week of ${longDay(ws).replace(/^\w+, /,'')}`,sub:household.name,days:days.map(x=>`${DS[dow(x)]} ${md(x)}`),rows});
  const name=`Homebase chores ${ws}.pdf`,file=new File([blob],name,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Chore chart'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.target='_blank';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)},
 theme:()=>{const r=document.documentElement,c=r.dataset.theme;const n=c==='dark'?'light':c==='light'?'':'dark';if(n)r.dataset.theme=n;else delete r.dataset.theme;try{localStorage.setItem('theme',n)}catch{}render()},
 install:()=>{state.sheet={type:'install',enter:true};renderLayer()},
 admin:()=>auth(adminOnly,()=>{state.tab='admin';state.member=null;render();scrollTo(0,0)},'to open Admin',m=>`${m.name} isn’t a parent. Admin needs a parent’s PIN.`),
 atab:d=>auth(adminOnly,()=>{state.admin=d.id;state.editor=null;state.tab='admin';state.member=null;render();scrollTo(0,0)},'to open Admin'),
 rule:d=>act('rules_save',{rules:{[d.id]:!state.rules[d.id]}}),
 timeout:d=>act('rules_save',{rules:{timeout:+d.id}}),
 cat:d=>{state.cat=d.id;render()},
 volsw:(d,e)=>{e.stopPropagation();act('claimable_toggle',{id:d.id})},
 editmem:d=>{const m=mem(d.id);state.sheet={type:'member',id:d.id,draft:{...m,pin:''},enter:true};renderLayer()},
 addmem:()=>{state.sheet={type:'member',id:null,draft:{name:'',role:'member',color:COLORS[members.length%COLORS.length],pin:'',email:'',target:60,active:true,photo:null},enter:true};renderLayer()},
 mcolor:d=>{state.sheet.draft.color=d.id;renderLayer()},mrole:d=>{state.sheet.draft.role=d.id;renderLayer()},mactive:()=>{state.sheet.draft.active=!state.sheet.draft.active;renderLayer()},
 msave:async()=>{const s=state.sheet,dr=s.draft;if(!String(dr.name||'').trim())return toast('Add a name first');const len=state.rules.pinLength||4;
  if(!s.id&&!dr.pin)return toast(`Set a ${len}-digit PIN for them`);if(dr.pin&&!new RegExp(`^\\d{${len}}$`).test(dr.pin))return toast(`PINs are ${len} digits`);
  if(await act('member_save',{member:{id:s.id,name:dr.name,color:dr.color,role:dr.role,email:dr.email,target:dr.target,active:dr.active,photo:dr.photo,pin:dr.pin||undefined}})){state.sheet=null;render();toast(s.id?'Saved':`${esc(dr.name)} added`)}},
 photo:d=>auth(ownerOr(d.id),()=>{state.sheet={type:'photo',id:d.id,draft:{...mem(d.id)},enter:true};render()},'to change this photo'),
 nophoto:()=>{state.sheet.draft.photo=null;renderLayer()},
 psave:async()=>{const s=state.sheet,m=s.draft;if(await act('member_save',{member:{id:m.id,name:m.name,color:m.color,role:m.role,email:m.email,target:m.target,active:m.active,photo:m.photo}})){state.sheet=null;render();toast('Photo saved')}},
 dayadd:d=>auth(adminOnly,()=>{state.sheet={type:'dayadd',enter:true,date:d.id,who:d.who&&mem(d.who)?d.who:null};renderLayer()},'to add a chore'),
 dayonce:()=>{const {date,who}=state.sheet;state.sheet={type:'oneoff',enter:true,draft:{name:'',who:who||'grabs',date,min:20,cat:'misc',diff:'medium',ins:'',required:false,grab:{k:'children'}}};render()},
 dayrepeat:()=>{const {date,who}=state.sheet;state.sheet={type:'chorewiz',enter:true,step:1,d:cwDraft({start:date,rule:{k:'weekly',d:[dow(date)]},...(who?{who,whos:[who]}:{})}),pickedWho:!!who,fromDay:date};renderLayer()},
 oneoff:d=>auth(adminOnly,()=>{state.sheet={type:'oneoff',enter:true,draft:{name:'',who:d.id||'grabs',date:TODAY,min:20,cat:'misc',diff:'medium',ins:'',required:false,grab:{k:'children'}}};render()},'to add a chore'),
 owho:d=>{state.sheet.draft.who=d.id;renderLayer()},
 ograb:d=>{const x=state.sheet.draft,g=x.grab||{k:'all'};if(d.id==='children'||d.id==='all')x.grab={k:d.id};else{const ids=g.k==='some'?[...(g.ids||[])]:[];const i=ids.indexOf(d.id);if(i<0)ids.push(d.id);else ids.splice(i,1);x.grab=ids.length?{k:'some',ids}:{k:'children'}}renderLayer()},odiff:d=>{state.sheet.draft.diff=d.id;renderLayer()},ocat:d=>{state.sheet.draft.cat=d.id;state.sheet.catSet=true;renderLayer()},omin:d=>{state.sheet.draft.min=+d.id;renderLayer()},oreq:()=>{const x=state.sheet.draft;x.required=!x.required;renderLayer()},
 orwtype:d=>{const x=state.sheet.draft;x.rw={...(x.rw||{}),type:d.id,approval:(x.rw&&x.rw.approval)||'manual'};x.rwTouched=true;renderLayer();setTimeout(()=>{const i=document.getElementById(d.id==='money'?'o-rwd':'o-rwn');if(i)i.focus()},30)},
 orwappr:()=>{const x=state.sheet.draft;x.rw.approval=x.rw.approval==='auto'?'manual':'auto';x.rwTouched=true;renderLayer()},
 oclaim:()=>{const x=state.sheet.draft;x.claimable=x.claimable===false;renderLayer()},
 oremove:async()=>{const s=state.sheet;if(!s.sure){s.sure=true;return renderLayer()}const n=s.draft.name;if(await act('oneoff_remove',{id:s.id})){state.sheet=null;render();toast(`Removed ${esc(n)}`)}},
 osave:async()=>{const s=state.sheet,x=s.draft;if(!x.name.trim())return toast('Give the chore a name');
  const r=x.rw||{type:''};if(x.rwd!==undefined||x.rwn!==undefined)x.rwTouched=true;
  if(r.type==='money'&&!(Math.round(+(x.rwd??(r.cents||0)/100)*100)>0))return toast('Enter the reward amount');if(r.type&&r.type!=='money'&&!String(x.rwn??r.name??'').trim())return toast('Name the reward');
  const reward=r.type?{type:r.type,cents:Math.round(+(x.rwd??(r.cents||0)/100)*100),name:String(x.rwn??r.name??'').trim(),approval:r.approval||'manual'}:null;
  const rwPart=rwChoreOn()&&(!s.id||x.rwTouched)?{reward}:{};
  if(s.id){if(!x.date)return toast('Pick a date');if(await act('oneoff_save',{...x,...rwPart,id:s.id,who:x.who==='grabs'?null:x.who})){state.sheet=null;render();toast('Saved')}return}
  if(!x.date||x.date<TODAY)return toast('Pick today or a later date');
  if(await act('oneoff_create',{...x,...rwPart,who:x.who==='grabs'?null:x.who})){const who=x.who==='grabs'?null:memOr(x.who);state.sheet=null;render();toast(who?`Added to ${esc(who.name)}’s list for ${relLow(x.date)}`:'Posted under Up for grabs')}},
 newchore:()=>{const first=active().find(m=>m.role!=='admin')||active()[0];state.editor={id:null,draft:{name:'',cat:'kitchen',min:10,diff:'easy',ins:'',subs:[],rule:{k:'weekly',d:[dow(TODAY)]},who:first?.id,flex:true,policy:'keep',start:TODAY,end:''}};state.tab='admin';render();scrollTo(0,0)},
 templates:()=>{state.sheet={type:'templates',enter:true};renderLayer()},
 usetpl:d=>{const t=TEMPLATES[+d.id];state.sheet={type:'chorewiz',enter:true,step:2,tpl:+d.id,catSet:true,d:cwDraft({name:t.name,cat:t.cat,min:t.min,diff:t.diff,subs:[...t.subs]})};renderLayer()},
 edit:d=>auth(adminOnly,()=>{const v=vols.find(x=>x.id===d.id);if(v){const lr=linkedRewards(v.id)[0];state.sheet={type:'oneoff',enter:true,id:v.id,draft:{name:v.name,who:v.by||'grabs',grab:v.grab||{k:'all'},date:v.date,min:v.min,cat:v.cat,diff:v.diff,ins:v.ins||'',required:!!v.required,claimable:!!v.claimable,
   rw:lr?{type:lr.type,cents:lr.cents,name:lr.name,approval:lr.approval}:{type:''}}};return render()}
  const c=chores.find(x=>x.id===d.id);if(!c)return;state.sheet=null;state.tab='admin';state.editor={id:c.id,draft:JSON.parse(JSON.stringify({name:c.name,cat:c.cat,min:c.min,diff:c.diff,ins:c.ins,subs:c.subs,rule:c.rule,who:c.who,flex:c.flex,policy:c.policy,start:c.start,end:c.end}))};render();scrollTo(0,0)},'to edit chores'),
 closeeditor:()=>{state.editor=null;render()},
 ediff:d=>{state.editor.draft.diff=d.id;render()},
 ecat:d=>{state.editor.draft.cat=d.id;render()},emin:d=>{state.editor.draft.min=+d.id;render()},
 emmode:d=>{const r=state.editor.draft.rule;if(d.id==='weekday'){r.nth=r.nth||1;r.weekday=r.weekday??dow(TODAY);delete r.day}else{delete r.nth;delete r.weekday;r.day=r.day||D(TODAY).getUTCDate()}render()},
 ekind:d=>{const r=state.editor.draft.rule;r.k=d.id;if((d.id==='weekly'||d.id==='biweekly')&&!(r.d&&r.d.length))r.d=[dow(TODAY)];if(d.id==='monthly')r.day=r.day||D(TODAY).getUTCDate();render()},
 eday:d=>{const r=state.editor.draft.rule,i=+d.id;r.d=r.d.includes(i)?r.d.filter(x=>x!==i):[...r.d,i].sort();render()},
 ewho:d=>{state.editor.draft.who=d.id;render()},
 eflag:d=>{state.editor.draft[d.id]=!state.editor.draft[d.id];render()},
 epol:d=>{state.editor.draft.policy=d.id;render()},
 eaddsub:()=>{state.editor.draft.subs.push('');render();const ins=document.querySelectorAll('[data-sub]');ins[ins.length-1]?.focus()},
 edelsub:d=>{state.editor.draft.subs.splice(+d.id,1);render()},
 esave:async()=>{const e=state.editor,d=e.draft;if(!d.name.trim())return toast('Give the chore a name');if(['weekly','biweekly'].includes(d.rule.k)&&!d.rule.d.length)return toast('Pick at least one day');if(!d.who)return toast('Choose who does it');
  const grp=!!(e.id&&choreGroup(e.id).length&&e.grpAll!==false);
  if(await act('chore_save',{id:e.id,chore:d,group:grp})){state.editor=null;state.admin='chores';render();toast(e.id?(grp?'Saved for everyone who has it.':'Saved. Past chores keep their old details.'):'Chore created. It’s on the schedule now.')}},
 egrp:()=>{const e=state.editor;e.grpAll=e.grpAll===false;render()},
 edup:()=>{const d=JSON.parse(JSON.stringify(state.editor.draft));d.name=d.name+' (copy)';state.editor={id:null,draft:d};render();toast('Duplicated. Adjust it, then save.')},
 earch:async()=>{const c=chore(state.editor.id);if(await act('chore_archive',{id:c.id})){state.editor=null;render();toast(c.status==='active'?'Archived. Its history stays in reports.':'Restored')}},
 addpause:d=>{state.sheet={type:'pause',all:!!d.all,who:active()[0]?.id,enter:true};renderLayer()},
 pwho:d=>{const s=state.sheet,v=id=>(document.getElementById(id)||{}).value;s.f=v('p-f');s.t=v('p-t');const l=v('p-l');s.l=l==='Away'||l==='Family vacation'?'':l;s.who=d.id;renderLayer()},
 savepause:async()=>{const s=state.sheet;const f=document.getElementById('p-f').value,t=document.getElementById('p-t').value,l=document.getElementById('p-l').value||'Paused';if(!f||!t||t<f)return toast('Pick a valid date range');
  if(await act('pause_create',{who:s.all||s.who==='all'?null:s.who,from:f,to:t,label:l})){state.sheet=null;render();toast('Paused. Streaks are protected.')}},
 delpause:async d=>{if(await act('pause_delete',{id:d.id}))toast('Pause removed')},
 scolor:d=>{state.setupForm.color=d.id;render()},splen:d=>{state.setupForm.pinLength=+d.id;state.setupForm.pin='';state.setupForm.pin2='';render()},
};

document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;tapped=t;tappedAt=Date.now();if(A[a]){if(a!=='scrim')e.stopPropagation();if(t.tagName==='BUTTON'&&t.closest('form'))e.preventDefault();A[a](t.dataset,e)}});
document.addEventListener('submit',async e=>{e.preventDefault();const form=e.target.dataset.form;
 if(form==='setup'){const f=state.setupForm;if(f.pin!==f.pin2){f.err='The two PINs don’t match.';return render()}
  try{f.err='';const d=await api('setup',{token:f.token,household:f.household,passphrase:f.passphrase,name:f.name,color:f.color,pinLength:f.pinLength,pin:f.pin,personal:f.personal,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Chicago'});if(d){state.setupForm=null;state.tab='admin';state.admin='members';render();toast('Your household is ready. Add your family next.')}}
  catch(err){f.err=err.message;render()}}
 if(form==='join'){const f=state.joinForm;try{f.err='';const d=await api('join',{passphrase:f.passphrase,personal:f.personal});if(d){state.joinForm=null;render()}}catch(err){f.err=err.message;f.passphrase='';render()}}});
document.addEventListener('input',e=>{const el=e.target;
 if(el.dataset.s&&state.setupForm){state.setupForm[el.dataset.s]=el.type==='checkbox'?el.checked:el.value}
 if(el.dataset.j&&state.joinForm){state.joinForm[el.dataset.j]=el.type==='checkbox'?el.checked:el.value}
 if(el.dataset.f&&state.editor){state.editor.draft[el.dataset.f]=el.type==='number'?+el.value:el.value;if(el.dataset.f==='min'){const im=document.getElementById('impact');if(im)im.innerHTML=impactRows(weeklyLoad(),draftLoad())}}
 if(el.dataset.rule&&state.editor){state.editor.draft.rule[el.dataset.rule]=(el.type==='number'||el.tagName==='SELECT')?+el.value:el.value}
 if(el.dataset.sub!==undefined&&state.editor)state.editor.draft.subs[+el.dataset.sub]=el.value;
 if(el.dataset.m&&state.sheet?.draft)state.sheet.draft[el.dataset.m]=el.type==='number'?+el.value:el.value;
 if(el.hasAttribute('data-search')){state.search=el.value;const pos=el.selectionStart;render();const s=document.querySelector('[data-search]');s.focus();s.setSelectionRange(pos,pos)}});
document.addEventListener('change',e=>{const el=e.target;if(el.hasAttribute&&el.hasAttribute('data-freshok')&&state.sheet){state.sheet.ok=el.checked;renderLayer();return}
 if(el.dataset&&el.dataset.bwho&&state.board){const c=chores.find(x=>x.id===el.dataset.bwho);const cur=state.board.draft[c.id]||(state.board.draft[c.id]={});cur.who=el.value;render();return}
 if(el.type==='checkbox'&&el.dataset.s&&state.setupForm)state.setupForm[el.dataset.s]=el.checked;
 if(el.type==='checkbox'&&el.dataset.j&&state.joinForm)state.joinForm[el.dataset.j]=el.checked;
 if(el.id==='hn'&&el.value.trim()&&el.value.trim()!==household.name)act('household_save',{name:el.value.trim()}).then(r=>r&&toast('Saved'));
 if(el.hasAttribute&&el.hasAttribute('data-photo')){const f=el.files&&el.files[0];if(!f||!state.sheet?.draft)return;state.sheet.photoBusy=true;renderLayer();
  const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{const n=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=320;c.getContext('2d').drawImage(img,(img.naturalWidth-n)/2,(img.naturalHeight-n)/2,n,n,0,0,320,320);URL.revokeObjectURL(url);if(state.sheet?.draft){state.sheet.draft.photo=c.toDataURL('image/jpeg',.85);state.sheet.photoBusy=false;renderLayer()}};
  img.onerror=()=>{URL.revokeObjectURL(url);if(state.sheet)state.sheet.photoBusy=false;renderLayer();toast('Couldn’t read that photo. Try a JPEG or PNG.')};img.src=url;return}
 if(el.dataset.reassign){act('chore_reassign',{id:el.dataset.reassign,who:el.value}).then(r=>r&&toast(`${esc(chore(el.dataset.reassign).name)} now belongs to ${esc(memOr(el.value).name)} from today on`))}});
document.addEventListener('keydown',e=>{const tg=e.target;if((e.key==='Enter'||e.key===' ')&&tg.matches&&tg.matches('div[data-a][tabindex]')){e.preventDefault();tg.click();return}
 if(state.pin){if(/^[0-9]$/.test(e.key))pinKey(e.key);else if(e.key==='Backspace')pinKey('del');else if(e.key==='Escape'){state.pin=null;renderLayer()}}else if(e.key==='Escape'&&state.sheet){state.sheet=null;renderLayer()}});
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(state.me)touch()},{passive:true}));
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(fixSeps,120)});
addEventListener('online',()=>{state.online=true;refresh(true)});addEventListener('offline',()=>{state.online=false;render()});
/* keep shared screens fresh without keeping them unlocked */
const idle=()=>state.boot==='ready'&&!state.sheet&&!state.pin&&!state.editor&&!state.busy&&!(document.activeElement&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
setInterval(()=>{if(document.visibilityState==='visible'&&idle())refresh(true)},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&idle())refresh(true)});
try{const t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch{}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
addEventListener('DOMContentLoaded',()=>api('state').then(()=>render()).catch(e=>{app.innerHTML=`<div class="boot"><div class="bootcard"><h1>Can’t reach Homebase</h1><p>${esc(e.message)}</p><button class="btn pri big" onclick="location.reload()">Try again</button></div></div>`}));
render();
