/* PREVIEW ONLY. Never deployed. Stands in for the Worker so the real app.js + rewards.js can run with sample data.
   The reward numbers here are hand-made sample data, not the real engine. */
(()=>{
const S=JSON.parse(JSON.stringify(BASE));const today=S.household.today;
const byName=n=>S.members.find(m=>m.name===n);const [dad,mom,vivi,ella,vince]=['Dad','Mom','Vivi','Ella','Vince'].map(byName);
const PINS={'1111':dad,'2222':mom,'3333':vivi,'4444':ella,'5555':vince};
let me=null;S.members.forEach(m=>{m.email=null});S.log=[];S.notes=[];S.household.personal=false;S.household.name='The Demo Family';
const st=(streak,best,perfect,total,ontime,hours,months)=>({streak,best,perfect,total,ontime,hours,months,team:3,early:6});
S.stats={[dad.id]:st(2,6,14,212,93,61,2),[mom.id]:st(7,9,20,340,98,96,3),[vivi.id]:st(3,5,9,87,95,22,1),[ella.id]:st(1,4,7,64,90,16,1),[vince.id]:st(6,6,8,71,92,19,1)};
S.fam={streak:3,best:5,perfect:9};
// two one-time chores to show chore rewards
const add=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const monday=s=>{const d=new Date(s+"T00:00:00Z");return add(s,-((d.getUTCDay()+6)%7))};
const oneoff=(id,name,cat,min,who,date,claimable)=>({id,kind:'oneoff',name,cat,min,diff:'medium',ins:'',subs:[],rule:{k:'once',date},who,flex:true,policy:'keep',status:'active',start:date,end:'',claimable,required:false});

S.chores.push(oneoff('car','Wash the car','outdoors',45,null,today,true),oneoff('garage','Clean the garage','maint',90,vince.id,add(today,1),false));
S.occs.push({id:'occ-garage',cid:'garage',orig:add(today,1),due:add(today,1),who:vince.id,origWho:vince.id,status:'open',subs:[],snap:null,at:null,doneDate:null,by:null,onTime:null,vol:true,returned:null,pending:null,hist:[],version:1});
S.occs.push({id:'occ-car-1',cid:'car',orig:'2026-11-28',due:'2026-11-28',who:vivi.id,origWho:vivi.id,status:'done',subs:[],snap:null,at:'2:40 pm',doneDate:'2026-11-28',by:vivi.id,onTime:true,vol:true,returned:null,pending:null,hist:[],version:2});
let k=0;S.occs.filter(o=>o.due===today).forEach(o=>{if(k++%2===0&&o.status==='open'){o.status='done';o.subs=o.subs.map(()=>1);o.at='9:'+String(10+k*7).padStart(2,'0')+' am';o.doneDate=today;o.by=o.who;o.onTime=true}});

const R={on:true,cfg:{money:true,goods:true,indiv:true,family:true,bonus:true,notes:true,peersAvail:true,peersEarned:true,peersMoney:false,onChores:true,upcoming:true,approval:'smart'},budget:4000,goal:{r10:{[vince.id]:14}}};
const kids={k:'children'};
R.list=[
 {id:'r1',type:'money',name:'Perfect week bonus',emoji:'⭐',cents:200,scope:'individual',elig:kids,trig:{k:'week'},freq:{k:'period'},approval:'auto',status:'active',start:'2026-11-01'},
 {id:'r2',type:'money',name:'Four-week streak',emoji:'🔥',cents:500,scope:'individual',elig:kids,trig:{k:'streak',n:4},freq:{k:'every'},approval:'auto',status:'active',start:'2026-11-01'},
 {id:'r3',type:'money',name:'Century Club',emoji:'💯',cents:1000,scope:'individual',elig:{k:'all'},trig:{k:'badge',badge:'c100'},freq:{k:'once'},approval:'auto',status:'active',start:'2026-11-01'},
 {id:'r4',type:'money',name:'Wash the car',emoji:'🚗',cents:500,scope:'individual',elig:{k:'some',ids:[vivi.id,ella.id,vince.id]},trig:{k:'chore',chore:'car'},freq:{k:'each'},approval:'manual',status:'active',start:'2026-11-01',showOnChore:true},
 {id:'r5',type:'money',name:'Clean the garage',emoji:'🧰',cents:1500,scope:'individual',elig:{k:'some',ids:[vince.id]},trig:{k:'chore',chore:'garage'},freq:{k:'once'},approval:'manual',status:'active',start:'2026-11-20',showOnChore:true},
 {id:'r6',type:'privilege',name:'Choose the family movie',emoji:'🎬',scope:'individual',elig:kids,trig:{k:'month'},freq:{k:'period'},approval:'auto',status:'active',start:'2026-10-01'},
 {id:'r10',type:'item',name:'New basketball',emoji:'🏀',scope:'individual',elig:{k:'some',ids:[vince.id]},trig:{k:'goal',n:20,label:'Help with 20 yard jobs'},freq:{k:'once'},approval:'auto',status:'active',start:'2026-10-15'},
 {id:'r7',type:'experience',name:'Family ice cream night',emoji:'🍦',scope:'family',trig:{k:'fam_streak',n:4},freq:{k:'every'},approval:'auto',status:'active',start:'2026-10-01',desc:'Dairy Queen, everyone picks a Blizzard'},
 {id:'r8',type:'experience',name:'Water park weekend',emoji:'🌊',scope:'family',trig:{k:'fam_total',n:12},freq:{k:'once'},approval:'auto',status:'active',start:'2026-09-01',desc:'A Saturday at the indoor water park'},
 {id:'r9',type:'experience',name:'Family getaway',emoji:'🏕️',scope:'family',trig:{k:'fam_total',n:25},freq:{k:'once'},approval:'auto',status:'active',start:'2026-09-01',desc:'A weekend at the lake cabin next summer'},
 {id:'r11',type:'money',name:'Holiday helper',emoji:'🎄',cents:300,scope:'individual',elig:kids,trig:{k:'count',n:40,count:'all'},freq:{k:'once'},approval:'auto',status:'paused',start:'2026-11-25'},
];
const aw=(id,rid,to,earned,status,why,x={})=>{const r=R.list.find(r=>r.id===rid);return {id,rid,to,name:r.name,type:r.type,emoji:r.emoji,cents:r.cents||0,earned,status,why,hist:[{at:earned,text:'Earned'},...(status!=='pending'?[{at:earned,text:r.approval==='auto'?'Approved automatically':'Approved',by:r.approval==='auto'?null:dad.id}]:[])],...x}};
R.awards=[
 aw('a1','r2',vince.id,'2026-11-17','approved','4 perfect weeks in a row, Oct 20 to Nov 16'),
 aw('a6','r1',vince.id,'2026-11-16','approved','Perfect week of Nov 9'),
 aw('a5','r1',vivi.id,'2026-11-16','approved','Perfect week of Nov 9'),
 aw('a2','r1',vivi.id,'2026-11-23','approved','Perfect week of Nov 16'),
 aw('a3','r1',ella.id,'2026-11-23','approved','Perfect week of Nov 16'),
 aw('a4','r1',vince.id,'2026-11-23','approved','Perfect week of Nov 16'),
 aw('a7','r4',vivi.id,'2026-11-28','pending','Finished Wash the car on Sat, Nov 28',{occ:'occ-car-1'}),
 aw('a8','r6',ella.id,'2026-11-03','approved','Perfect month: October'),
 aw('a9','r7','family','2026-11-03','fulfilled','4 perfect family weeks in a row, Oct 6 to Nov 2',{fulfilled:'2026-11-08',note:'Dairy Queen after church'}),
 aw('a10','r1',ella.id,'2026-11-09','review','Perfect week of Nov 2',{flag:'A chore from the week of Nov 2 was reopened, so that week is no longer perfect.'}),
];
R.awards.find(a=>a.id==='a9').hist.push({at:'2026-11-08',text:'Received',by:mom.id});
R.awards.find(a=>a.id==='a10').hist.push({at:'2026-11-15',text:'Paid'},{at:'2026-11-27',text:'Flagged: week no longer perfect'});
const led=(to,at,kind,cents,text,by,award)=>({id:'l'+Math.random().toString(36).slice(2),to,at,kind,cents,text,by,award});
const older=[];[['2026-08-18',vivi],['2026-08-25',vivi],['2026-09-08',vivi],['2026-09-15',vivi],['2026-09-22',vivi],['2026-10-06',vivi],['2026-10-13',vivi],['2026-10-20',vivi],['2026-10-27',vivi],['2026-09-15',vince],['2026-10-13',vince],['2026-10-27',vince]].forEach(([d,w])=>older.push(led(w.id,d,'award',200,'Perfect week bonus',null)));
older.push(led(vivi.id,'2026-08-31','payment',-400,'Payment · cash',dad.id),led(vivi.id,'2026-09-30','payment',-600,'Payment · cash',mom.id),led(vivi.id,'2026-10-14','bonus',500,'Bonus · helped at the garage sale',mom.id),led(vivi.id,'2026-10-31','payment',-1300,'Payment · Venmo',dad.id),led(vince.id,'2026-10-31','payment',-600,'Payment · cash',dad.id));
R.ledger=[...older,
 led(vince.id,'2026-11-16','award',200,'Perfect week bonus',null,'a6'),led(vince.id,'2026-11-17','award',500,'Four-week streak',null,'a1'),
 led(vince.id,'2026-11-22','payment',-700,'Payment · cash',dad.id),led(vince.id,'2026-11-23','award',200,'Perfect week bonus',null,'a4'),
 led(vivi.id,'2026-11-16','award',200,'Perfect week bonus',null,'a5'),led(vivi.id,'2026-11-23','award',200,'Perfect week bonus',null,'a2'),
 led(vivi.id,'2026-11-25','bonus',300,'Bonus · raked leaves with Dad',dad.id),
 led(ella.id,'2026-11-09','award',200,'Perfect week bonus',null,'a10'),led(ella.id,'2026-11-15','payment',-200,'Payment · Venmo',mom.id),
 led(ella.id,'2026-11-23','award',200,'Perfect week bonus',null,'a3'),
];
const idem=new Set();let seq=100;
const handled=(name)=>S.notes.forEach(n=>{if(n.to==='admins'&&/needs you/.test(n.text)&&n.text.includes(name))n.unread=false});
const goalHandled=id=>S.notes.forEach(n=>{if(n.link==='goal:'+id&&n.kind==='goalidea')n.unread=false});
const note=(to,kind,text,link=null)=>S.notes.unshift({id:'n'+(++seq),to,kind,text,link,trade:null,unread:true,when:'Just now'});
// sample notifications, newest first (what the real build sends)
S.notes.push(
 {id:'s1',to:'admins',kind:'reward',link:'admin',text:'<b>A reward needs you:</b> Vivi finished <b>Wash the car</b> ($5, needs your OK).',trade:null,unread:true,when:'Yesterday · 2:41 pm'},
 {id:'s2',to:vince.id,kind:'reward',text:'<b>Dad</b> paid you <b>$7.00</b>.',trade:null,unread:false,when:'Sun, Nov 22 · 6:05 pm'},
 {id:'s3',to:'admins',kind:'info',text:'<b>Weekly recap, Nov 16–22:</b> perfect weeks for Vivi, Ella and Vince. 3 rewards earned ($6). Owed now: Vivi $4, Ella $2, Vince $9.',trade:null,unread:false,when:'Mon, Nov 23 · 7:00 am'},
 {id:'s4',to:vince.id,kind:'reward',text:'<b>You earned it!</b> Four-week streak · <b>$5</b> added to your balance.',trade:null,unread:false,when:'Tue, Nov 17 · 7:02 am'},
 {id:'s5',to:ella.id,kind:'reward',text:'<b>You earned it!</b> Choose the family movie is ready to use.',trade:null,unread:false,when:'Tue, Nov 3 · 7:01 am'});

function progFor(r,who){const s=who==='family'?null:S.stats[who];const t=r.trig,n=t.n;const hint=(left,w)=>left===1?`One more ${w}!`:`${left} more ${w}s`;
 switch(t.k){
  case'streak':{const v=r.freq.k==='every'?s.streak%n:Math.min(s.streak,n);return{v,n,weeks:[...Array(v)].map(()=>'perfect').concat('track'),label:`${v} of ${n} weeks`,hint:hint(n-v,'perfect week')}}
  case'fam_streak':{const v=r.freq.k==='every'?S.fam.streak%n:Math.min(S.fam.streak,n);return{v,n,weeks:[...Array(v)].map(()=>'perfect').concat('track'),label:`${v} of ${n} weeks`,hint:hint(n-v,'perfect family week')}}
  case'perfect_total':return{v:Math.min(s.perfect,n),n,label:`${s.perfect} of ${n} perfect weeks`};
  case'fam_total':return{v:Math.min(S.fam.perfect,n),n,label:`${S.fam.perfect} of ${n} perfect family weeks`,hint:n-S.fam.perfect<=3?'Almost there!':'Every perfect week counts. A missed one never erases progress.'};
  case'week':{const L=S.occs.filter(o=>o.who===who&&o.orig>='2026-11-23'&&o.orig<=today&&!o.vol&&o.status!=='excused');const d=L.filter(o=>o.status==='done'&&o.onTime!==false).length;return{v:d,n:L.length||1,label:`${d} of ${L.length} chores this week`,hint:d===L.length?'Perfect so far!':'Finish them all by Sunday'}}
  case'month':return{v:who===vivi.id?3:who===ella.id?2:who===vince.id?3:1,n:4,label:`${who===ella.id?2:3} of 4 weeks perfect in November`,hint:'Counted after the month ends'};
  case'badge':return{v:Math.min(s.total,100),n:100,label:`${s.total} of 100 chores`,hint:s.total>=100?'Earned':`${100-s.total} to go`};
  case'count':return{v:Math.min(s.total%n,n),n,label:`${s.total%n} of ${n} chores`};
  case'goal':{const v=(R.goal[r.id]||{})[who]||0;return{v,n,label:`${v} of ${n}`,hint:esc2(t.label)}}
 }return null}
const esc2=s=>s||'';
function elig(r,mid){const e=r.elig||{k:'all'},m=S.members.find(x=>x.id===mid);return r.scope==='family'||e.k==='all'||(e.k==='children'&&m.role!=='admin')||(e.k==='some'&&(e.ids||[]).includes(mid))}
function payload(){const admin=me&&me.role==='admin',c=R.cfg;
 const canMoney=mid=>c.money&&(admin||(me&&me.id===mid)||(me&&c.peersMoney));
 const money={},paidMap={};
 for(const m of S.members.filter(m=>m.role!=='admin')){const L=R.ledger.filter(e=>e.to===m.id);const bal=L.reduce((s,e)=>s+e.cents,0);
  const pend=R.awards.filter(a=>a.to===m.id&&a.type==='money'&&a.status==='pending').reduce((s,a)=>s+a.cents,0);
  const earned=L.filter(e=>e.cents>0).reduce((s,e)=>s+e.cents,0)+L.filter(e=>e.kind==='adjust'&&e.cents<0).reduce((s,e)=>s+e.cents,0);
  const paid=-L.filter(e=>e.kind==='payment').reduce((s,e)=>s+e.cents,0);paidMap[m.id]=paid;
  if(canMoney(m.id))money[m.id]={balance:bal,pending:pend,earned,paid}}
 const awards=R.awards.map(a=>({...a})).sort((a,b)=>a.earned<b.earned?-1:1);
 for(const id in paidMap){let left=paidMap[id];for(const a of awards.filter(a=>a.to===id&&a.type==='money'&&['approved','review'].includes(a.status))){a.paid=Math.min(a.cents,Math.max(0,left));left-=a.paid}}
 const visAw=awards.filter(a=>admin||a.to==='family'||(me&&me.id===a.to)||c.peersEarned).filter(a=>a.type!=='money'||canMoney(a.to)||admin);
 const list=R.list.filter(r=>admin||r.status==='active').map(r=>({...r,earned:R.awards.filter(a=>a.rid===r.id).length}));
 const prog={};for(const r of list){if(r.trig.k==='chore')continue;prog[r.id]={};if(r.scope==='family')prog[r.id].family=progFor(r,'family');else S.members.filter(m=>elig(r,m.id)).forEach(m=>prog[r.id][m.id]=progFor(r,m.id))}
 return{on:R.on,cfg:c,list:R.on||admin?list:[],awards:visAw,money,ledger:admin?R.ledger:R.ledger.filter(e=>me&&e.to===me.id),prog,budget:admin?{cents:R.budget,ahead:1800}:null}}
// sample goals: Vivi reads and plays basketball, Ella practices piano, Vince has suggested one
(()=>{const id=n=>S.members.find(q=>q.name===n).id,V=id('Vivi'),E=id('Ella'),X=id('Vince'),ws=monday(today);S.goals=[
  {id:'g1',kind:'read',who:V,name:'Read',emoji:'📚',unit:'min',target:120,ask:'What are you reading?',status:'active',created:add(ws,-84),pauses:[]},
  {id:'g2',kind:'sport',who:V,name:'Basketball practice',emoji:'🏀',unit:'session',target:3,smin:45,ask:'What did you work on?',status:'active',created:add(ws,-21),pauses:[]},
  {id:'g3',kind:'music',who:E,name:'Practice piano',emoji:'🎹',unit:'min',target:100,ask:'What did you work on?',status:'active',created:add(ws,-35),pauses:[]},
  {id:'g5',kind:'sport',who:E,name:'Soccer practice',emoji:'⚽',unit:'session',target:3,smin:60,ask:'What did you work on?',status:'ended',created:add(ws,-91),ended:add(ws,-17),pauses:[]},
  {id:'g6',kind:'learn',who:E,name:'Learn Spanish',emoji:'🗣️',unit:'session',target:2,smin:15,ask:'What did you learn?',status:'active',created:add(ws,-35),pauses:[]},
  {id:'g4',kind:'learn',who:X,name:'Learn about space',emoji:'🔭',unit:'session',target:2,smin:20,ask:'What did you learn?',why:'I want to know how black holes work',status:'pending',created:today,by:X,pauses:[]}];
 S.notes.unshift({id:'ng4',to:'admins',kind:'goalidea',text:'<b>Vince</b> suggested a goal: <b>Learn about space</b> · “I want to know how black holes work”',link:'goal:g4',trade:null,unread:true,when:'Just now'});
 const L=[],lg=(gid,d,amt,note,by)=>L.push({id:'gl'+L.length,gid,date:d,amt,note:note||'',by,at:L.length});
 const books=['Hatchet, chapters 1–3','Hatchet: he made fire!','Finished Hatchet','Started The Wild Robot','Roz learned to talk to the animals','Finished The Wild Robot','Wonder, chapter 1','Wonder: Auggie’s first day'];
 for(let w=6;w<=12;w++){const s=add(ws,-7*w);lg('g1',add(s,1),40,books[(12-w)%books.length],V);lg('g1',add(s,4),w===9?25:50,'',V);lg('g1',add(s,6),w===9?20:35,'',V)}
 for(let w=3;w<=13;w++){const s=add(ws,-7*w);[1,3,5].forEach((d,i)=>(w!==8||i<2)&&lg('g5',add(s,d),1,i===0&&w%3===0?['Corner kicks','Passing drills','Scrimmage, scored a goal!'][w%3]:'',E))}
 lg('g6',add(ws,-30),1,'Colors and numbers to 20',E);lg('g6',add(ws,-28),1,'Ordering food: quiero tacos',E);
 for(let w=1;w<=5;w++){const s=add(ws,-7*w);lg('g1',add(s,1),40,'',V);lg('g1',add(s,3),45,'',V);lg('g1',add(s,5),w===4?20:45,'',V);lg('g3',add(s,0),35,'',E);lg('g3',add(s,2),35,'',E);lg('g3',add(s,4),w<3?35:20,'',E)}
 for(let w=1;w<=2;w++){const s=add(ws,-7*w);lg('g2',add(s,1),1,'',V);lg('g2',add(s,3),1,'',V);lg('g2',add(s,5),1,'',V)}
 const past=d=>d<=today;[[0,30,'Wonder, chapter 5'],[1,25,'Finished chapter 6!'],[2,20,'']].forEach(([i,n,t])=>past(add(ws,i))&&lg('g1',add(ws,i),n,t,V));
 past(add(ws,1))&&lg('g2',add(ws,1),1,'Free throws, 7 of 10 in a row',V);past(add(ws,0))&&lg('g3',add(ws,0),30,'Left hand on the Minuet',E);
 S.glogs=L;
 S.badges.push({k:'gb1',name:'Bookworm',emoji:'📚',scope:'person',stat:'gmin',gkind:'read',n:1000},{k:'gb2',name:'Practice makes progress',emoji:'🏀',scope:'person',stat:'gses',gkind:'sport',n:50},{k:'gb3',name:'All in, same week',emoji:'🤝',scope:'family',stat:'fgsame',n:1});
 Object.assign(S.measures,{gmin:{scope:'person',label:'Goal minutes'},gses:{scope:'person',label:'Goal sessions'},gweeks:{scope:'person',label:'Weeks a goal was hit'},gstreak:{scope:'person',label:'Goal streak'},fgsame:{scope:'family',label:'Every kid hits a goal the same week'}})})();
function state(){return{...S,notes:me?S.notes.filter(n=>n.to===me.id||(n.to==='admins'&&me.role==='admin')):[],me:me?{id:me.id,name:me.name,role:me.role}:null,rewards:R.on||(me&&me.role==='admin')?payload():{on:false,cfg:R.cfg,list:[],awards:[],money:{},ledger:[],prog:{}},household:{...S.household,version:++seq}}}
const err=(m,code=400)=>({__s:code,error:m});
function action(a){const admin=me&&me.role==='admin';if(!me)return err('Enter your PIN first.',401);
 const need=()=>{if(!admin)throw err('Only a parent can do that.',403)};const find=id=>R.awards.find(x=>x.id===id);const hist=(x,text)=>(x.hist=x.hist||[]).push({at:today,text,by:me.id});
 try{switch(a.type){
  case'notes_read':S.notes.forEach(n=>{if(n.to===me.id)n.unread=false});break;
  case'goal_log':{const g=S.goals.find(q=>q.id===a.gid);if(!(admin||me.id===g.who))return err('Only they or a parent can log this.',403);
   const ws=monday(today),sum=()=>S.glogs.filter(l=>l.gid===g.id&&l.date>=ws).reduce((t,l)=>t+l.amt,0),was=sum();
   S.glogs.push({id:'gl'+(++seq),gid:g.id,date:a.date||today,amt:+a.amt,note:a.note||'',by:me.id,at:Date.now()});
   const tot=()=>S.glogs.filter(l=>l.gid===g.id).reduce((t,l)=>t+l.amt,0),LAD={min:[100,250,500,1000,2500,5000,10000],session:[10,25,50,100,250,500]}[g.unit]||[];
   {const after=tot(),before=after-(+a.amt),hit=LAD.filter(n=>before<n&&after>=n).at(-1);if(hit){const kid=S.members.find(q=>q.id===g.who),lab=g.unit==='min'?`${hit.toLocaleString()} minutes`:`${hit} sessions`;
    note(g.who,'goal',`🏅 New milestone: <b>${lab}</b> of ${g.name.toLowerCase()}!`,'goal:'+g.id);note('admins','goal',`🏅 <b>${kid.name}</b> reached <b>${lab}</b> of ${g.name.toLowerCase()}.`,'goal:'+g.id)}}
   if(was<g.target&&sum()>=g.target){const kid=S.members.find(q=>q.id===g.who);note(g.who,'goal',`🎉 You met your <b>${g.name}</b> goal this week!`,'goal:'+g.id);
    note('admins','goal',`<b>${kid.name}</b> met their <b>${g.name}</b> goal this week (${sum()} of ${g.target}).`,'goal:'+g.id)}
   if(a.note&&me.id===g.who)note('admins','goalnote',`<b>${me.name}</b> on ${g.name}: “${a.note}”`,'goal:'+g.id);return{}}
  case'goal_unlog':{S.glogs=S.glogs.filter(l=>l.id!==a.id);return{}}
  case'goal_save':{const d=a.goal,f={name:d.name,emoji:d.emoji,unit:d.unit,target:+d.target,smin:+d.smin||0,ask:d.ask};
   if(d.id){const g=S.goals.find(q=>q.id===d.id);const approve=g.status==='pending'&&admin;if(approve)goalHandled(g.id);Object.assign(g,f,approve?{status:'active',created:today}:{});
    if(approve)note(g.who,'goal',`${me.name} said yes to your goal <b>${g.name}</b> (with a few changes). Let’s go!`,'goal:'+g.id);return{}}
   const g={id:'g'+(++seq),who:d.who,kind:d.kind||'other',...f,why:d.why||'',status:admin?'active':'pending',created:today,by:me.id,pauses:[]};S.goals.push(g);
   if(admin)note(g.who,'goal',`${me.name} added a goal for you: <b>${g.name}</b>, ${g.target} ${g.unit==='min'?'minutes':'sessions'} a week.`,'goal:'+g.id);
   else note('admins','goalidea',`<b>${me.name}</b> suggested a goal: <b>${g.name}</b>${g.why?` · “${g.why}”`:''}`,'goal:'+g.id);return{}}
  case'goal_decide':{need();const g=S.goals.find(q=>q.id===a.gid);goalHandled(g.id);if(a.ok){g.status='active';g.created=today;note(g.who,'goal',`${me.name} said yes to your goal <b>${g.name}</b>! 🎉`,'goal:'+g.id)}
   else{g.status='removed';note(g.who,'goal',`${me.name} wants to talk about your goal idea <b>${g.name}</b> first.`,null)}return{}}
  case'goal_pause':{need();const g=S.goals.find(q=>q.id===a.gid);if(a.until){g.status='paused';g.until=a.until;g.pauses=[...(g.pauses||[]),{from:today,to:a.until}];note(g.who,'goal',`<b>${g.name}</b> is paused for now. Your streak is safe.`,'goal:'+g.id)}
   else{g.status='active';const p=(g.pauses||[]).at(-1);if(p)p.to=add(today,-1);delete g.until;note(g.who,'goal',`<b>${g.name}</b> is back on. Welcome back!`,'goal:'+g.id)}return{}}
  case'goal_remove':{need();const g=S.goals.find(q=>q.id===a.gid);g.status='ended';g.ended=today;return{}}
  case'badge_save':{need();const b=a.badge;if(!b.name)return err('Give it a name');const ms=S.measures[b.stat];const nb={...b,scope:ms.scope,n:+b.n};const i=S.badges.findIndex(x=>x.k===b.k);
   if(i>=0)S.badges[i]=nb;else{nb.k='b'+(++seq);S.badges.push(nb)}for(const id in S.bv)S.bv[id][nb.k]=S.bv[id][nb.k]||Math.min(nb.n,3);if(nb.stat==='every'){S.fev=S.fev||{};const kids=S.members.filter(q=>q.active&&(nb.who==='all'||q.role!=='admin'));S.fev[nb.k]={r:kids.length-1,t:kids.length,d:null,ok:kids.slice(1).map(q=>q.id)}}if(nb.scope==='family')S.fbv[nb.k]=S.fbv[nb.k]||1;return{}}
  case'badge_delete':{need();S.badges=S.badges.filter(b=>b.k!==a.k);return{}}
  case'badge_move':{need();const i=S.badges.findIndex(b=>b.k===a.k),st=a.dir==='up'?-1:1;let j=i+st;while(j>=0&&j<S.badges.length&&S.badges[j].scope!==S.badges[i].scope)j+=st;if(j>=0&&j<S.badges.length)[S.badges[i],S.badges[j]]=[S.badges[j],S.badges[i]];return{}}
  case'chore_import':{need();if(a.mode==='replace')S.chores.forEach(c=>{if(c.kind==='recurring'&&c.status==='active')c.status='archived'});
   for(const c of a.chores)S.chores.push({id:'imp'+(++seq),kind:'recurring',name:c.name,cat:c.cat,min:c.min,diff:c.diff,ins:c.ins,subs:c.subs,rule:c.rule,who:c.who,flex:true,policy:'keep',status:'active',start:today,end:'',claimable:false,required:false});
   return{count:a.chores.length,from:a.from==='next'?add(today,1):today}}
  case'chore_bulk':{need();for(const ch of a.changes){const c=S.chores.find(q=>q.id===ch.id);if(ch.rule)c.rule=ch.rule;if(ch.who)c.who=ch.who}return{from:a.from==='today'?today:add(today,1),count:a.changes.length}}
  case'rw_settings':need();if(a.key==='on')R.on=a.value;else if(a.key==='budget')R.budget=a.value;else R.cfg[a.key]=a.value;break;
  case'rw_save':{need();const d=a.reward;const r={...d};delete r.dollars;if(a.id){const i=R.list.findIndex(x=>x.id===a.id);R.list[i]={...R.list[i],...r,id:a.id}}else R.list.push({...r,id:'r'+(++seq),status:'active'});break}
  case'rw_status':need();R.list.find(x=>x.id===a.id).status=a.status;break;
  case'rw_decide':{need();const x=find(a.id);if(x.to===me.id)throw err('You can’t approve your own reward.',403);if(x.status!=='pending')throw err('Already decided.',409);handled(x.name);x.status=a.approve?'approved':'declined';x.decided=today;x.decidedBy=me.id;if(a.note)x.note=a.note;
   if(x.to!=='family'&&R.cfg.notes)note(x.to,'reward',a.approve?`<b>${me.name}</b> approved <b>${x.name}</b>${x.type==='money'?` · $${x.cents/100} added to your balance`:''}.`:`<b>${me.name}</b> didn’t approve <b>${x.name}</b>${a.note?`: “${a.note}”`:'.'}`);hist(x,a.approve?'Approved':'Declined'+(a.note?': '+a.note:''));if(a.approve&&x.type==='money')R.ledger.push(led(x.to,today,'award',x.cents,x.name,null,x.id));break}
  case'rw_return':{need();const x=find(a.id);x.status='canceled';hist(x,'Chore returned for a redo');break}
  case'rw_review':{need();const x=find(a.id);handled(x.name);x.status='approved';hist(x,'Reviewed: kept');break}
  case'rw_pay':{need();if(idem.has(a.idem))break;const bal=R.ledger.filter(e=>e.to===a.to).reduce((s,e)=>s+e.cents,0);if(a.cents>bal)throw err('That’s more than is owed.',409);idem.add(a.idem);R.ledger.push(led(a.to,a.date,'payment',-a.cents,'Payment'+(a.note?` · ${a.note}`:''),me.id));break}
  case'rw_adjust':{need();if(idem.has(a.idem))break;idem.add(a.idem);R.ledger.push(led(a.to,a.date,a.kind,a.cents,(a.kind==='bonus'?'Bonus':'Correction')+` · ${a.note}`,me.id));if(a.award){const x=find(a.award);x.status='reversed';hist(x,'Taken back with a correction')}break}
  case'rw_manual':{need();if(idem.has(a.idem))break;idem.add(a.idem);const id='m'+(++seq);const x={id,rid:null,to:a.to,name:a.rtype==='money'?'Bonus from '+me.name:a.name,type:a.rtype,emoji:a.rtype==='money'?'💵':({experience:'🎉',privilege:'⭐',item:'🎁',custom:'✨'})[a.rtype],cents:a.cents,earned:today,status:'approved',why:a.why||'Given by '+me.name,hist:[{at:today,text:'Given',by:me.id}]};R.awards.push(x);if(a.rtype==='money')R.ledger.push(led(a.to,today,'award',a.cents,x.name,me.id,id));break}
  case'rw_request':{const x=find(a.id);if(x.to!==me.id&&!admin)throw err('Only '+(S.members.find(q=>q.id===x.to)||{}).name+' can use this one.',403);if(x.status!=='approved'||x.requested)break;x.requested=today;hist(x,'Asked to use it');break}
  case'rw_fulfill':{need();const x=find(a.id);handled(x.name);x.status='fulfilled';x.requested=null;x.fulfilled=a.date;if(a.note)x.note=a.note;hist(x,'Received');break}
  case'rw_plan':{need();const x=find(a.id);handled(x.name);x.planned=a.date;if(a.note)x.note=a.note;hist(x,'Planned for '+a.date);break}
  case'complete':{const o=S.occs.find(x=>x.id===a.id);if(!o||o.status!=='open')throw err('Already done.',409);if(me.id!==o.who&&!admin)throw err('Only '+(S.members.find(m=>m.id===o.who)||{}).name+' or a parent can do that.',403);
   Object.assign(o,{status:'done',subs:o.subs.map(()=>1),doneDate:today,at:new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).toLowerCase(),by:me.id,onTime:o.returned?(o.onTime!==false&&today<=add(o.orig,6-((new Date(o.orig+'T00:00:00Z').getUTCDay()+6)%7))):today<=o.due,returned:null,returnedBy:null});
   for(const r of R.list.filter(r=>r.status==='active'&&r.trig.k==='chore'&&r.trig.chore===o.cid&&elig(r,o.who))){
    // Same award row as the first try (one per to-do): a redo brings a canceled award back instead of creating a second one.
    const prev=R.awards.find(x=>x.occ===o.id&&x.rid===r.id);
    if(prev){if(prev.status==='canceled'){prev.status=r.approval==='auto'?'approved':'pending';prev.to=o.who;prev.earned=today;prev.why='Redid '+r.name+' today';hist(prev,'Chore redone');if(prev.status==='pending')note('admins','reward',`<b>A reward needs you:</b> ${me.name} redid <b>${r.name}</b> (${prev.type==='money'?'$'+prev.cents/100+', ':''}needs your OK).`,'admin');if(prev.status==='approved'&&prev.type==='money')R.ledger.push(led(o.who,today,'award',prev.cents,prev.name,null,prev.id))}continue}const x=aw('n'+(++seq),r.id,o.who,today,r.approval==='auto'?'approved':'pending','Finished '+r.name+' today',{occ:o.id});R.awards.push(x);if(x.status==='approved')R.ledger.push(led(o.who,today,'award',x.cents,x.name,null,x.id))}
   return{completed:true,onTime:true}}
  case'uncomplete':{const o=S.occs.find(x=>x.id===a.id);Object.assign(o,{status:'open',doneDate:null,at:null,by:null,onTime:null});R.awards.filter(x=>x.occ===o.id&&x.status==='pending').forEach(x=>{x.status='canceled';hist(x,'Chore reopened')});break}
  case'return':{need();const o=S.occs.find(q=>q.id===a.id);if(!o||o.status!=='done')throw err('Only completed chores can be sent back.',409);Object.assign(o,{status:'open',doneDate:null,at:null,by:null,subs:o.subs.map(()=>0),returned:String(a.reason).slice(0,120),returnedBy:me.id});note(o.who,'redo',`<b>${me.name}</b> sent back <b>${(S.chores.find(c=>c.id===o.cid)||{}).name||'a chore'}</b>: “${a.reason}”`,'occ:'+o.id);
   R.awards.filter(x=>x.occ===o.id&&['pending','approved'].includes(x.status)).forEach(x=>{if(x.status==='approved'&&x.type==='money')R.ledger.push(led(x.to,today,'reversal',-x.cents,x.name+' · chore sent back',me.id,x.id));x.status='canceled';hist(x,'Chore sent back: '+a.reason)});break}
  case'claim':{const c=S.chores.find(x=>x.id===a.id);const r=R.list.find(r=>r.trig.chore===c.id&&r.status==='active');if(r&&!elig(r,me.id))throw err('This one is only for '+r.elig.ids.map(id=>S.members.find(m=>m.id===id).name).join(', ')+'.',403);
   c.who=me.id;c.claimable=false;S.occs.push({id:'occ-car-'+(++seq),cid:c.id,orig:today,due:today,who:me.id,origWho:me.id,status:'open',subs:[],snap:null,at:null,doneDate:null,by:null,onTime:null,vol:true,returned:null,pending:null,hist:[],version:1});break}
  default:throw err('This part of the app isn’t wired up in the preview. Rewards screens are.',400)}}
 catch(e){if(e.__s)return e;throw e}return{ok:true}}
const json=(o,code)=>Promise.resolve(new Response(JSON.stringify(o),{status:code||o.__s||200,headers:{'content-type':'application/json'}}));
window.fetch=(url,opt={})=>{const p=String(url).replace(/^.*\/api\//,'');const body=opt.body?JSON.parse(opt.body):{};
 if(p.startsWith('state'))return json(state());
 if(p==='unlock'){const m=PINS[body.pin];if(!m)return json({error:'That PIN didn’t match. Try again.'},401);me=m;return json(state())}
 if(p==='lock'){me=null;return json(state())}
 if(p==='action'){const r=action(body);if(r.__s)return json({error:r.error},r.__s);return json({...state(),result:r})}
 return json({error:'Not available in the preview.'},404)};
})();
