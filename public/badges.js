/* Homebase: Admin › Achievements. Parents add, edit, remove and reorder achievements.
   Adding starts with a gallery of ready-made ideas; "Make your own" reads as a sentence ("Every kid has a 4-week streak").
   The list is saved on the server (households.badge_cfg); progress and earned dates are worked out there too. */
const BADGE_EMOJI=['🌟','⭐','✨','🏅','🏆','🥇','🎖️','👑','💯','🔥','⚡','🚀','🎯','💪','🙌','👏','🤝','❤️','🌈','☀️','🌅','🌙','📅','⏰',
 '🧹','🧽','🧺','🧼','🪣','🍽️','🛏️','🚮','♻️','🌱','🌻','🍂','❄️','🐶','🐱','🐠','🦄','🐝','🎉','🎈','🍕','🍦','🎮','📚'];
/* Who earns it: the first words of the sentence. Each maps to how it's stored (scope, and for "every": who counts). */
const BWHO={each:{t:'Each person',scope:'person'},kids:{t:'Every kid',scope:'family',every:'kids'},all:{t:'Everyone',scope:'family',every:'all'},fam:{t:'The family',scope:'family'}};
const whoOf=b=>b.scope!=='family'?'each':b.stat==='every'?(b.who==='all'?'all':'kids'):'fam';
/* Plain-language phrases. {n} is the number; {area} and {chore} come from the pickers. "more" ones sit lower in the list. */
const PH={total:{p:'finishes {n} chores',u:'chores',e:'🧹'},ontime:{p:'finishes {n} chores on time',u:'chores',e:'✅'},perfect:{p:'has {n} perfect weeks',one:'has a perfect week',u:'perfect weeks',e:'⭐'},
 best:{p:'has a {n}-week streak',u:'weeks in a row',e:'🔥'},months:{p:'has {n} perfect months',one:'has a perfect month',u:'perfect months',e:'📅'},cat:{p:'finishes {n} {area} chores',o:'finishes … chores in one area',u:'chores',e:'🧽'},
 chore:{p:'does “{chore}” {n} times',one:'does “{chore}” once',o:'does one chore … times',u:'times',e:'🎯'},hours:{p:'helps for {n} hours',one:'helps for an hour',u:'hours',e:'⏰'},
 early:{p:'finishes {n} chores a day early',u:'chores',e:'🌅',more:1},team:{p:'makes {n} trades or bonus chores',u:'trades or bonus chores',e:'🤝',more:1},
 ftotal:{p:'finishes {n} chores together',u:'chores',e:'🏆'},fhours:{p:'helps for {n} hours together',u:'hours',e:'⏰'},fperfect:{p:'has {n} perfect family weeks',one:'has a perfect family week',u:'perfect weeks',e:'🌟'},
 fbest:{p:'has a {n}-week family streak',u:'weeks in a row',e:'🔥'},
 gmin:{p:'logs {n} minutes of {gkind}',o:'logs … minutes of a kind of goal',u:'minutes',e:'📚',goal:1},gses:{p:'logs {n} {gkind} sessions',o:'logs … sessions of a kind of goal',u:'sessions',e:'🏀',goal:1},
 gweeks:{p:'hits a goal {n} weeks',one:'hits a goal for a week',u:'weeks',e:'🎯',goal:1},gstreak:{p:'has a {n}-week goal streak',u:'weeks in a row',e:'🔥',goal:1},
 fgsame:{p:'has every kid hit a goal in the same week {n} times',one:'has every kid hit a goal in the same week',u:'weeks',e:'🤝',goal:1}};
const PERSON_STATS=['best','perfect','ontime','months','cat','chore','total','hours','early','team','gmin','gses','gweeks','gstreak'],FAM_STATS=['ftotal','fhours','fperfect','fbest','fgsame'];
const goalsOn=()=>typeof GOALS!=='undefined'&&!!GOALS;
const sideOf=b=>typeof isGoalBadge==='function'&&isGoalBadge(b)?'goals':'chores';
/* Chores | Goals pill tabs, used in the admin list, the ideas window and the editor */
const sideTabs=(cur,act_)=>goalsOn()?`<div class="seg bdg-side" role="tablist">${[['chores','🧹 Chores'],['goals','🌱 Goals']].map(([k,t])=>`<button role="tab" class="${cur===k?'on':''}" aria-selected="${cur===k}" data-a="${act_}" data-id="${k}">${t}</button>`).join('')}</div>`:'';
const innerStat=b=>b.stat==='every'?b.of:b.stat;
const phrase=b=>{const k=innerStat(b),ph=PH[k];if(!ph)return'';const n=Number(b.n||0);
 return (n===1&&ph.one?ph.one:ph.p).replace('{n}',n.toLocaleString()).replace('{area}',(CATS[b.cat]||'Other').toLowerCase()).replace('{chore}',esc(b.chore||'…')).replace('{gkind}',(typeof GKLABEL!=='undefined'&&GKLABEL[b.gkind])||'…')};
const measureText=b=>`${BWHO[whoOf(b)].t} ${phrase(b)}`;
const badgeRewards=k=>rw&&rw.list?rw.list.filter(r=>r.status!=='archived'&&r.trig&&r.trig.badge===k):[];
const sameBadge=(a,b)=>whoOf(a)===whoOf(b)&&innerStat(a)===innerStat(b)&&+a.n===+b.n&&(a.cat||'')===(b.cat||'')&&String(a.chore||'').toLowerCase()===String(b.chore||'').toLowerCase()&&(a.gkind||'')===(b.gkind||'');

/* ---------- ready-made ideas, built from this family's own chores ---------- */
function badgeIdeas(){const act_=chores.filter(c=>c.status==='active'),has=cat=>act_.some(c=>c.cat===cat);
 const pets=act_.filter(c=>c.cat==='pets').map(c=>c.name),petName=[...pets].sort((a,b)=>pets.filter(x=>x===b).length-pets.filter(x=>x===a).length)[0];
 const L=[
  {g:'kid',name:'Streak squad',emoji:'🔥',scope:'family',stat:'every',who:'kids',of:'best',n:4,why:'Kids cheer each other on instead of competing.'},
  {g:'kid',name:'All-star week',emoji:'⭐',scope:'family',stat:'every',who:'kids',of:'perfect',n:1,why:'An easy first win to celebrate together.'},
  {g:'kid',name:'Perfect month, all of us',emoji:'📅',scope:'family',stat:'every',who:'kids',of:'months',n:1,why:'A big, rare goal. Good for a family outing.'},
  has('laundry')&&{g:'kid',name:'Everyone can do laundry',emoji:'🧺',scope:'family',stat:'every',who:'kids',of:'cat',cat:'laundry',n:10,why:'Every kid learns the job.'},
  has('kitchen')&&{g:'kid',name:'Kitchen crew',emoji:'🍽️',scope:'family',stat:'every',who:'kids',of:'cat',cat:'kitchen',n:25},
  {g:'fam',name:'500 chores together',emoji:'🏆',scope:'family',stat:'ftotal',n:500},
  {g:'fam',name:'50 hours of help',emoji:'⏰',scope:'family',stat:'fhours',n:50},
  {g:'fam',name:'Family streak',emoji:'🔥',scope:'family',stat:'fbest',n:4},
  {g:'each',name:'Right on time',emoji:'✅',scope:'person',stat:'ontime',n:50},
  {g:'each',name:'Helping hands',emoji:'🙌',scope:'person',stat:'hours',n:10},
  petName&&{g:'each',name:'Pet pro',emoji:'🐶',scope:'person',stat:'chore',chore:petName,n:50},
  has('laundry')&&{g:'each',name:'Laundry legend',emoji:'🧺',scope:'person',stat:'cat',cat:'laundry',n:25},
  has('outdoors')&&{g:'each',name:'Yard hero',emoji:'🌱',scope:'person',stat:'cat',cat:'outdoors',n:20},
  {g:'each',name:'Unstoppable',emoji:'🚀',scope:'person',stat:'best',n:26,why:'Half a year of perfect weeks.'},
 ...(goalsOn()?[
  {g:'goal',name:'Bookworm',emoji:'📚',scope:'person',stat:'gmin',gkind:'read',n:1000,why:'For kids with a reading goal.'},
  {g:'goal',name:'Music maker',emoji:'🎵',scope:'person',stat:'gmin',gkind:'music',n:1000},
  {g:'goal',name:'Practice makes progress',emoji:'🏀',scope:'person',stat:'gses',gkind:'sport',n:50},
  {g:'goal',name:'Curious mind',emoji:'🔭',scope:'person',stat:'gses',gkind:'learn',n:25},
  {g:'goal',name:'Goal getter',emoji:'🎯',scope:'person',stat:'gweeks',n:10},
  {g:'goal',name:'All in, same week',emoji:'🤝',scope:'family',stat:'fgsame',n:1,why:'Every kid hits their own goal in the same week. Different goals, one celebration.'}]:[]),
 ].filter(Boolean);
 return L.filter(i=>!BADGES.some(b=>sameBadge(b,i)))}
const BADGE_IDEA_KEY=i=>[i.stat,i.of||'',i.who||'',i.cat||'',i.chore||'',i.gkind||'',i.n].join('~');

/* ---------- Admin › Achievements list ---------- */
function vBadgeAdmin(){const side=goalsOn()?(state.bdgSide||'chores'):'chores',mine=b=>sideOf(b)===side,per=BADGES.filter(b=>b.scope!=='family'&&mine(b)),fam=BADGES.filter(b=>b.scope==='family'&&mine(b));
 const row=(b,i,l)=>{const used=badgeRewards(b.k),x=b.stat==='every'&&FEV[b.k];return `<div class="row bdg-row" data-a="bdgedit" data-id="${b.k}" tabindex="0" role="button" style="--c:var(--sun)"><span class="bdg-emo">${esc(b.emoji)}</span><div class="rbody"><div class="rname">${esc(b.name)}</div><div class="rmeta">${measureText(b)}${x?` · ${x.d?'earned':`${x.r} of ${x.t} there`}`:''}${used.length?` <span class="tag rw">${rwEmoji(used[0])} Reward: ${esc(used[0].name)}</span>`:''}</div></div>
  <div class="bdg-mv"><button class="iconbtn" data-a="bdgmove" data-id="${b.k}" data-dir="up" ${i===0?'disabled':''} aria-label="Move ${esc(b.name)} up">${icon('chev')}</button><button class="iconbtn dn" data-a="bdgmove" data-id="${b.k}" data-dir="down" ${i===l.length-1?'disabled':''} aria-label="Move ${esc(b.name)} down">${icon('chev')}</button></div></div>`};
 return `<p class="small" style="margin:0 0 12px">These show on everyone’s Achievements page. Tap one to change it. Progress is counted from past chores, so a new one can be earned right away.</p>
 ${sideTabs(side,'bdgside')}
 <button class="btn pri" style="margin-top:12px" data-a="bdgadd">${icon('plus')}Add ${side==='goals'?'a goal':'a chore'} achievement</button>
 <div class="sh"><h2>${side==='goals'?'Goal badges':'Chore badges'}</h2><span class="meta">${side==='goals'?'Only for kids with that kind of goal':'Each person earns these'}</span></div><div class="list">${per.map(row).join('')||`<div class="empty"><b>None yet</b>Tap Add to pick from ideas.</div>`}</div>
 <div class="sh"><h2>${side==='goals'?'Family goal milestones':'Family milestones'}</h2><span class="meta">Earned together</span></div><div class="list">${fam.map(row).join('')||'<div class="empty"><b>None yet</b></div>'}</div>
 <div style="margin-top:20px"><button class="btn" data-a="bdgreset">${state.bdgReset?'Tap again to restore the standard set':'Restore the standard achievements'}</button></div>`}

/* ---------- gallery ---------- */
function sBadgeIdeas(){const s=state.sheet,side=goalsOn()?(s.side||'chores'):'chores',I=badgeIdeas().filter(i=>(i.g==='goal')===(side==='goals')),grp=(g,t,sub)=>{const l=I.filter(i=>i.g===g);return l.length?`<div class="sh" style="margin-top:14px"><h2 style="font-size:16px">${t}</h2><span class="meta">${sub}</span></div><div class="bdg-ideas">${l.map(i=>`<button class="bdg-idea" data-a="bdgidea" data-id="${esc(BADGE_IDEA_KEY(i))}"><span class="bdg-emo">${i.emoji}</span><span class="bdg-it"><b>${esc(i.name)}</b><small>${measureText(i)}${i.why?`<br><i>${esc(i.why)}</i>`:''}</small></span><span class="bdg-plus">${icon('plus')}</span></button>`).join('')}</div>`:''};
 return `<div class="shead"><h3 style="flex:1">Add an achievement</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 ${sideTabs(side,'bdgideaside')}
 <button class="btn pri" style="width:100%;margin-top:12px" data-a="bdgown" data-id="${side}">${icon('plus')}Make your own ${side==='goals'?'goal':'chore'} achievement</button>
 <p class="small" style="margin:12px 0 0">Or tap an idea to add it. You can change the name, emoji or number afterwards.</p>
 ${grp('goal','Goal ideas','Only shown to kids with that kind of goal')}${grp('kid','Every kid together','Earned when the last kid gets there')}${grp('fam','The whole family','Counted together')}${grp('each','Each person','Everyone earns their own')}
 ${I.length?'':'<div class="empty"><b>You’ve added all the ideas</b>Make your own above.</div>'}`}

/* ---------- the sentence editor ---------- */
function sBadge(){const s=state.sheet,d=s.d,isNew=!BADGES.some(b=>b.k===d.k),used=d.k?badgeRewards(d.k):[],who=whoOf(d),k=innerStat(d),ph=PH[k]||{};
 const side=d.side||sideOf(d),stats=(who==='fam'?FAM_STATS:PERSON_STATS).filter(x=>!!PH[x].goal===(side==='goals'));
 const counted=who==='each'?[]:active().filter(m=>who==='all'||m.role!=='admin'),key=x=>String(x||'').replace(/^Redo:\s*/i,'').trim().toLowerCase();
 const without=(who==='kids'||who==='all')&&k==='chore'&&d.chore?counted.filter(m=>!chores.some(c=>c.status==='active'&&c.who===m.id&&key(c.name)===key(d.chore))).map(m=>m.name):[];
 const names=[...new Set([...chores,...vols].map(c=>c.name.replace(/^Redo:\s*/i,'')))].sort((a,b)=>a.localeCompare(b));
 const opt=x=>`<option value="${x}" ${x===k?'selected':''}>${PH[x].o||PH[x].p.replace('{n}','…')}</option>`;
 return `<div class="shead"><h3 style="flex:1">${isNew?'Make your own':'Edit achievement'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="bdg-top"><div class="bdg-prev"><div class="badge on" style="--c:var(--sun)"><span class="medal"><span class="bemo">${esc(d.emoji||PH[k]?.e||'🏅')}</span></span><b>${esc(d.name||autoName(d))}</b></div></div>
  <p class="bdg-sentence" aria-live="polite">${measureText(d)}.</p></div>
 ${isNew?sideTabs(side,'bdgeside'):`<span class="tag" style="margin-bottom:10px;display:inline-block">${side==='goals'?'🌱 Goal achievement':'🧹 Chore achievement'}</span>`}
 <div class="field"><label>Who earns it</label><div class="bdg-who">${Object.entries(BWHO).map(([w,x])=>`<button class="chip ${w===who?'on':''}" data-a="bdgwho" data-id="${w}" ${used.length&&w!=='each'?'disabled':''}>${x.t}</button>`).join('')}</div>
  <span class="small">${who==='each'?'Everyone earns their own badge.':who==='fam'?'Counted for the whole family together.':`Earned the day the last ${who==='kids'?'kid':'person'} gets there, then it stays earned. Kids see how many are there, not who’s left.`}</span></div>
 <div class="field"><label for="bf-stat">For what</label><select id="bf-stat" data-bf="what">${stats.filter(x=>!PH[x].more).map(opt).join('')}${stats.some(x=>PH[x].more)?`<optgroup label="More">${stats.filter(x=>PH[x].more).map(opt).join('')}</optgroup>`:''}</select></div>
 <div class="frow">${k==='gmin'||k==='gses'?`<div class="field"><label for="bf-gk">Which kind of goal</label><select id="bf-gk" data-bf="gkind">${(k==='gmin'?GKMIN:GKSES).map(x=>`<option value="${x}" ${x===d.gkind?'selected':''}>${GKLABEL[x][0].toUpperCase()+GKLABEL[x].slice(1)}</option>`).join('')}</select></div>`:''}${k==='cat'?`<div class="field"><label for="bf-cat">Which area</label><select id="bf-cat" data-bf="cat">${Object.entries(CATS).map(([c,l])=>`<option value="${c}" ${c===d.cat?'selected':''}>${l}</option>`).join('')}</select></div>`:''}
  ${k==='chore'?`<div class="field"><label for="bf-chore">Which chore</label><select id="bf-chore" data-bf="chore"><option value="">Pick a chore</option>${names.map(n=>`<option ${n===d.chore?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`:''}
  <div class="field" style="max-width:150px"><label for="bf-n">How many ${esc(ph.u||'')}</label><input id="bf-n" data-bf="n" type="number" inputmode="numeric" min="1" max="100000" value="${d.n||''}"></div></div>
 ${without.length?`<div class="banner">${icon('alert')}<span>${esc(andList(without))} ${without.length===1?'doesn’t':'don’t'} have this chore right now, so they can’t get there until they do. Homebase never hands chores out on its own.</span></div>`:''}
 <div class="field"><label for="bf-name">Name</label><input id="bf-name" data-bf="name" value="${esc(d.name||'')}" maxlength="40" placeholder="${esc(autoName(d))}"></div>
 <div class="field"><label>Emoji</label><div class="bdg-grid">${BADGE_EMOJI.map(e=>`<button class="${e===d.emoji?'on':''}" data-a="bdgemo" data-id="${e}" aria-label="${e}" aria-pressed="${e===d.emoji}">${e}</button>`).join('')}</div>
  <input data-bf="emoji" value="${esc(d.emoji||'')}" maxlength="16" placeholder="Or type any emoji" aria-label="Your own emoji" style="margin-top:8px;max-width:180px"></div>
 ${used.length?`<p class="small">The reward <b>${esc(used[0].name)}</b> is earned with this badge, so it stays a personal badge and can’t be removed until that reward is archived.</p>`:''}
 <div class="sfoot">${isNew||used.length?'':`<button class="btn danger" data-a="bdgdel">${s.del?'Tap again to remove':'Remove'}</button>`}<span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="bdgsave">${isNew?'Add':'Save'}</button></div>`}
/* A name for when the parent doesn't type one: short and readable on a badge. */
function autoName(d){const k=innerStat(d),n=Number(d.n||0),N=n.toLocaleString(),who=whoOf(d),pre=who==='kids'?'Every kid: ':who==='all'?'Everyone: ':'';
 const core=k==='best'?`${N}-week streak`:k==='fbest'?`${N}-week family streak`:k==='chore'?`${d.chore||'Chore'} ×${N}`:k==='cat'?`${N} ${(CATS[d.cat]||'').toLowerCase()} chores`
  :k==='hours'||k==='fhours'?`${N} hours of help`:k==='perfect'||k==='fperfect'?(n===1?'Perfect week':`${N} perfect weeks`):k==='months'?(n===1?'Perfect month':`${N} perfect months`)
  :k==='gmin'?`${N} min of ${GKLABEL[d.gkind]||'goals'}`:k==='gses'?`${N} ${GKLABEL[d.gkind]||''} sessions`:k==='gweeks'?`Goal hit ${N} weeks`:k==='gstreak'?`${N}-week goal streak`:k==='fgsame'?'All in, same week'
  :k==='ontime'?`${N} on time`:k==='early'?`${N} early`:k==='team'?`${N} trades & bonuses`:`${N} chores${who==='fam'?' together':''}`;
 return (pre+core).slice(0,40)}
/* Turn the editor's draft into what the server stores. */
function badgeOut(d){const w=BWHO[whoOf(d)],k=innerStat(d),o={k:d.k||'',name:(d.name||'').trim()||autoName(d),emoji:d.emoji||PH[k]?.e||'🏅',d:d.d||'',n:d.n,cat:d.cat,chore:d.chore,gkind:d.gkind};
 return w.every?{...o,stat:'every',of:k,who:w.every}:{...o,stat:k}}
function setWho(d,w){const x=BWHO[w],k=innerStat(d),goal=(d.side||sideOf(d))==='goals';d.scope=x.scope;
 // remember the personal measure while visiting "The family", so switching back doesn't lose it
 if(PERSON_STATS.includes(k))d._p={k,n:d.n};else if(FAM_STATS.includes(k))d._f={k,n:d.n};
 if(w==='fam'){const fk=FAM_STATS.includes(k)?k:d._f?d._f.k:goal?'fgsame':'ftotal';if(fk!==k)d.n=d._f?d._f.n:goal?1:500;d.stat=fk;delete d.of;delete d.who}
 else{const pk=PERSON_STATS.includes(k)?k:d._p?d._p.k:goal?'gmin':'best';if(pk!==k)d.n=d._p?d._p.n:goal?1000:4;if(pk==='gmin'&&!d.gkind)d.gkind='read';if(x.every){d.stat='every';d.of=pk;d.who=x.every}else{d.stat=pk;delete d.of;delete d.who}}}

Object.assign(A,{
 bdgadd:()=>{state.sheet={type:'badgeideas',enter:true,side:state.bdgSide||'chores'};renderLayer()},
 bdgside:d=>{state.bdgSide=d.id;render()},
 bdgideaside:d=>{state.sheet.side=d.id;renderLayer()},
 bdgeside:d=>{const x=state.sheet.d;x.side=d.id;delete x._p;delete x._f;const w=whoOf(x);
  if(d.id==='goals'){if(w==='fam'){x.stat='fgsame';x.n=1}else{const k='gmin';x.gkind='read';x.n=1000;if(x.stat==='every')x.of=k;else x.stat=k}}
  else{if(w==='fam'){x.stat='ftotal';x.n=500}else{const k='best';x.n=4;if(x.stat==='every')x.of=k;else x.stat=k}}renderLayer()},
 bdgown:d=>{const g=d.id==='goals';state.sheet={type:'badge',enter:true,d:g?{k:'',side:'goals',scope:'person',stat:'gmin',gkind:'read',n:1000,emoji:'',name:'',cat:'kitchen',chore:''}:{k:'',side:'chores',scope:'family',stat:'every',of:'best',who:'kids',n:4,emoji:'',name:'',cat:'kitchen',chore:''}};renderLayer()},
 bdgidea:async d=>{const i=badgeIdeas().find(x=>BADGE_IDEA_KEY(x)===d.id);if(!i)return;const{g,why,...b}=i;
  if(await act('badge_save',{badge:b})){state.sheet=null;renderLayer();render();toast(`Added ${esc(i.name)}. Tap it to change anything.`)}},
 bdgedit:d=>{const b=BADGES.find(x=>x.k===d.id);if(!b)return;state.sheet={type:'badge',enter:true,d:{cat:'kitchen',chore:'',...b}};renderLayer()},
 bdgemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 bdgwho:d=>{setWho(state.sheet.d,d.id);renderLayer()},
 bdgsave:async()=>{const s=state.sheet,isNew=!BADGES.some(b=>b.k===s.d.k);if(await act('badge_save',{badge:badgeOut(s.d)})){state.sheet=null;renderLayer();render();toast(isNew?'Achievement added':'Saved. Progress is recounted.')}},
 bdgdel:async()=>{const s=state.sheet;if(!s.del){s.del=true;renderLayer();return}if(await act('badge_delete',{k:s.d.k})){state.sheet=null;renderLayer();render();toast('Achievement removed')}},
 bdgmove:async d=>{await act('badge_move',{k:d.id,dir:d.dir})},
 bdgreset:async()=>{if(!state.bdgReset){state.bdgReset=true;render();setTimeout(()=>{state.bdgReset=false;render()},4000);return}state.bdgReset=false;if(await act('badge_reset',{}))toast('Standard achievements restored')},
});
/* typing updates the draft and the preview without redrawing the sheet (so the keyboard stays up) */
const bdgPreview=()=>{const s=state.sheet,p=document.querySelector('.bdg-top');if(!s||!p)return;p.querySelector('.bemo').textContent=s.d.emoji||PH[innerStat(s.d)]?.e||'🏅';p.querySelector('.badge b').textContent=s.d.name||autoName(s.d);
 p.querySelector('.bdg-sentence').innerHTML=measureText(s.d)+'.';const nm=document.getElementById('bf-name');if(nm)nm.placeholder=autoName(s.d)};
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf||el.tagName==='SELECT')return;const k=el.dataset.bf;
 s.d[k]=k==='n'?el.value.replace(/[^0-9]/g,''):el.value;bdgPreview()});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf||el.tagName!=='SELECT')return;const k=el.dataset.bf,d=s.d;
 if(k==='what'){if(d.stat==='every')d.of=el.value;else d.stat=el.value;if(el.value==='gmin'&&!GKMIN.includes(d.gkind))d.gkind='read';if(el.value==='gses'&&!GKSES.includes(d.gkind))d.gkind='sport';const dflt={gmin:1000,gses:50,gweeks:10,gstreak:8,fgsame:1,best:4,perfect:4,months:1,ontime:50,total:50,cat:25,chore:25,hours:10,early:10,team:5,ftotal:500,fhours:50,fperfect:4,fbest:4};d.n=dflt[el.value]||d.n}
 else d[k]=el.value;renderLayer()});
