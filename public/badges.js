/* Homebase: Admin › Achievements. Parents add, edit, remove and reorder achievements.
   Adding starts with a gallery of ready-made ideas; "Make your own" reads as a sentence ("Every kid has a 4-week streak").
   The list is saved on the server (households.badge_cfg); progress and earned dates are worked out there too. */
const BADGE_EMOJI=['🌟','⭐','✨','🏅','🏆','🥇','🎖️','👑','💯','🔥','⚡','🚀','🎯','💪','🙌','👏','🤝','❤️','🌈','☀️','🌅','🌙','📅','⏰',
 '🧹','🧽','🧺','🧼','🪣','🍽️','🛏️','🚮','♻️','🌱','🌻','🍂','❄️','🐶','🐱','🐠','🦄','🐝','🎉','🎈','🍕','🍦','🎮','📚'];
/* Who earns it: the first words of the sentence. Each maps to how it's stored (scope, and for "every": who counts). */
const BWHO={each:{t:'Each person',scope:'person'},kids:{t:'Every kid',scope:'family',every:'kids'},all:{t:'Everyone',scope:'family',every:'all'},fam:{t:'The family',scope:'family'}};
const whoOf=b=>b.scope!=='family'?'each':b.stat==='every'?(b.who==='all'?'all':'kids'):'fam';
/* Plain-language phrases. {n} is the number; {area} and {chore} come from the pickers. "more" ones sit lower in the list. */
const PH={total:{p:'finishes {n} chores',u:'chores',e:'🧹'},ontime:{p:'finishes {n} chores on time',u:'chores',e:'✅'},perfect:{p:'has {n} perfect weeks in total',one:'has a perfect week',o:'has … perfect weeks in total',u:'perfect weeks',e:'⭐'},
 best:{p:'has {n} perfect weeks in a row',o:'has … perfect weeks in a row',u:'weeks in a row',e:'🔥'},months:{p:'has {n} perfect months',one:'has a perfect month',u:'perfect months',e:'📅'},cat:{p:'finishes {n} {area} chores',o:'finishes … chores in one area',u:'chores',e:'🧽'},
 chore:{p:'does “{chore}” {n} times',one:'does “{chore}” once',o:'does one chore … times',u:'times',e:'🎯'},hours:{p:'helps for {n} hours',one:'helps for an hour',u:'hours',e:'⏰'},
 early:{p:'finishes {n} chores a day early',u:'chores',e:'🌅',more:1},team:{p:'makes {n} trades or bonus chores',u:'trades or bonus chores',e:'🤝',more:1},
 ftotal:{p:'finishes {n} chores together',u:'chores',e:'🏆'},fhours:{p:'helps for {n} hours together',u:'hours',e:'⏰'},fperfect:{p:'has {n} perfect family weeks in total',one:'has a perfect family week',o:'has … perfect family weeks in total',u:'perfect weeks',e:'🌟'},
 fbest:{p:'has {n} perfect family weeks in a row',o:'has … perfect family weeks in a row',u:'weeks in a row',e:'🔥'},
 gmin:{p:'logs {n} minutes of {gkind}',o:'logs … minutes of a kind of goal',u:'minutes',e:'📚',goal:1},gses:{p:'logs {n} {gkind} sessions',o:'logs … sessions of a kind of goal',u:'sessions',e:'🏀',goal:1},
 gweeks:{p:'meets a goal {n} weeks in total',one:'meets a goal for a week',o:'meets a goal … weeks in total',u:'weeks',e:'🎯',goal:1},gstreak:{p:'meets a goal {n} weeks in a row',o:'meets a goal … weeks in a row',u:'weeks in a row',e:'🔥',goal:1},
 gfin:{p:'finishes {n} finish goals',one:'finishes a finish goal',o:'finishes … finish goals',u:'goals',e:'🏁',goal:1},gfint:{p:'finishes {n} finish goals on time',one:'finishes a goal by its date',o:'finishes … goals on time',u:'goals',e:'⏱️',goal:1},
 fgsame:{p:'has every kid hit a goal in the same week {n} times',one:'has every kid hit a goal in the same week',u:'weeks',e:'🤝',goal:1}};
const PERSON_STATS=['best','perfect','ontime','months','cat','chore','total','hours','early','team','gmin','gses','gstreak','gweeks','gfin','gfint'],FAM_STATS=['ftotal','fhours','fbest','fperfect','fgsame'];
const goalsOn=()=>typeof GOALS!=='undefined'&&!!GOALS;
const sideOf=b=>typeof isGoalBadge==='function'&&isGoalBadge(b)?'goals':'chores';
/* Chores | Goals pill tabs, used in the admin list, the ideas window and the editor */
const sideTabs=(cur,act_)=>goalsOn()?`<div class="seg bdg-side" role="tablist">${[['chores','🧹 Chores'],['goals','🌱 Goals']].map(([k,t])=>`<button role="tab" class="${cur===k?'on':''}" aria-selected="${cur===k}" data-a="${act_}" data-id="${k}">${t}</button>`).join('')}</div>`:'';
const innerStat=b=>b.stat==='every'?b.of:b.stat;
const phrase=b=>{const k=innerStat(b),ph=PH[k];if(!ph)return'';const n=Number(b.n||0);
 return (n===1&&ph.one?ph.one:ph.p).replace('{n}',n.toLocaleString()).replace('{area}',(CATS[b.cat]||'Other').toLowerCase()).replace('{chore}',esc(b.chore||'…')).replace('{gkind}',(typeof GKLABEL!=='undefined'&&GKLABEL[b.gkind])||'…').replace(/\ba (?=(8|11-|18-|8\d))/,'an ')};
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
  {g:'goal',name:'Finisher',emoji:'🏁',scope:'person',stat:'gfin',n:1,why:'For finishing a book, a class or a project.'},
  {g:'goal',name:'Right on time',emoji:'⏱️',scope:'person',stat:'gfint',n:1,why:'Finished by the finish date.'},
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
/* ---------- Make your own, step by step: who → for what → how many → name it ---------- */
const BW_WHO={each:'Everyone earns their own badge',kids:'Earned when the last kid gets there',all:'Earned when everyone, parents too, gets there',fam:'Counted for the whole family together'};
const BW_PRE={best:[4,8,12],perfect:[1,5,10],ontime:[25,50,100],months:[1,3,6],cat:[10,25,50],chore:[10,25,50],total:[25,100,250],hours:[10,25,50],early:[5,10,25],team:[3,5,10],
 ftotal:[100,500,1000],fhours:[25,50,100],fperfect:[1,4,12],fbest:[2,4,8],gmin:[500,1000,2500],gses:[10,25,50],gweeks:[4,10,26],gstreak:[4,8,12],gfin:[1,3,5],gfint:[1,3,5],fgsame:[1,4,10]};
const BW_TILE={best:['Perfect weeks in a row','A streak: no missed chores, week after week'],perfect:['Perfect weeks in total','Added up over time; they don’t need to be in a row'],
 ontime:['Chores done on time','Counted over time'],months:['Perfect months','Every week of the month perfect'],cat:['Chores in one area','Like kitchen or laundry'],chore:['One chore, many times','Like “Feed Monty” 50 times'],
 total:['Chores done','Every chore counts'],hours:['Hours of help','Minutes of chores, added up'],early:['Chores done early','Finished at least a day before'],team:['Trades and bonus chores','Helping out beyond their list'],
 ftotal:['Chores done together','Everyone’s chores added up'],fhours:['Hours of help together','Everyone’s minutes added up'],fperfect:['Perfect family weeks in total','Added up; don’t need to be in a row'],fbest:['Perfect family weeks in a row','A family streak'],
 gmin:['Minutes on a kind of goal','Like reading or music'],gses:['Sessions on a kind of goal','Like sports or learning'],gweeks:['Weeks a goal was met, in total','Added up over time'],gstreak:['Weeks a goal was met, in a row','A goal streak'],gfin:['Finish goals finished','Books read, classes done, projects built'],gfint:['Finish goals done on time','Finished by the finish date'],fgsame:['Every kid meets a goal the same week','Different goals, one celebration']};
function sBadgeWiz(){const s=state.sheet,d=s.d,side=d.side||'chores',who=whoOf(d),k=innerStat(d),last=4;
 const top=`<div class="shead"><h3 style="flex:1">New ${side==='goals'?'goal':'chore'} achievement</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="gsteps">${[...Array(last)].map((_,i)=>`<i class="${i<s.step?'on':''}"></i>`).join('')}</div>`;
 const nav=(ok,label)=>`<div class="sfoot">${s.step>1?`<button class="btn" data-a="bwback">Back</button>`:''}<span style="flex:1"></span><button class="btn pri" data-a="${s.step===last?'bwsend':'bwnext'}" ${ok?'':'disabled'}>${label||'Next'}</button></div>`;
 if(s.step===1)return top+`<h2 class="gw-q">Who earns it?</h2><div class="gkinds bw-who">${Object.entries(BWHO).map(([w,x])=>`<button class="gkind ${s.picked&&w===who?'on':''}" data-a="bwwho" data-id="${w}"><span>${{each:'🙋',kids:'🧒',all:'👨‍👩‍👧‍👦',fam:'🏠'}[w]}</span><b>${x.t}</b><small>${BW_WHO[w]}</small></button>`).join('')}</div>`;
 if(s.step===2){const stats=(who==='fam'?FAM_STATS:PERSON_STATS).filter(x=>!!PH[x].goal===(side==='goals'));
  return top+`<h2 class="gw-q">${BWHO[who].t}… for what?</h2><div class="gkinds">${stats.map(x=>`<button class="gkind" data-a="bwwhat" data-id="${x}" ${s.picked2&&x===k?'aria-pressed="true"':''}><span>${PH[x].e}</span><b>${BW_TILE[x][0]}</b><small>${BW_TILE[x][1]}</small></button>`).join('')}</div>${nav(s.picked2,'Next')}`}
 if(s.step===3){const pre=BW_PRE[k]||[1,5,10],labels=['Easy','A stretch','Big goal'],ph=PH[k]||{};
  const counted=who==='each'||who==='fam'?[]:active().filter(m=>who==='all'||m.role!=='admin'),key=x=>String(x||'').replace(/^Redo:\s*/i,'').trim().toLowerCase();
  const without=k==='chore'&&d.chore?counted.filter(m=>!chores.some(c=>c.status==='active'&&c.who===m.id&&key(c.name)===key(d.chore))).map(m=>m.name):[];
  const names=[...new Set([...chores,...vols].map(c=>c.name.replace(/^Redo:\s*/i,'')))].sort((x,y)=>x.localeCompare(y));
  const need=(k==='chore'&&!d.chore);
  return top+`<h2 class="gw-q">How many?</h2>
  ${k==='cat'?`<div class="field"><label for="bw-cat">Which area</label><select id="bw-cat" data-bw="cat">${Object.entries(CATS).map(([c,l])=>`<option value="${c}" ${c===d.cat?'selected':''}>${l}</option>`).join('')}</select></div>`:''}
  ${k==='chore'?`<div class="field"><label for="bw-ch">Which chore</label><select id="bw-ch" data-bw="chore"><option value="">Pick a chore</option>${names.map(n=>`<option ${n===d.chore?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`:''}
  ${k==='gmin'||k==='gses'?`<div class="field"><label for="bw-gk">Which kind of goal</label><select id="bw-gk" data-bw="gkind">${(k==='gmin'?GKMIN:GKSES).map(x=>`<option value="${x}" ${x===d.gkind?'selected':''}>${GKLABEL[x][0].toUpperCase()+GKLABEL[x].slice(1)}</option>`).join('')}</select></div>`:''}
  <div class="gpre">${pre.map((n,i)=>`<button class="gkind ${+d.n===n?'on':''}" data-a="bwpre" data-id="${n}"><b>${labels[i]}</b><span class="small">${n.toLocaleString()} ${esc(ph.u||'')}</span></button>`).join('')}</div>
  <div class="field" style="max-width:160px;margin-top:12px"><label for="bw-n">Or exactly</label><input id="bw-n" type="number" inputmode="numeric" min="1" max="100000" data-bw="n" value="${d.n||''}"></div>
  ${without.length?`<div class="banner">${icon('alert')}<span>${esc(andList(without))} ${without.length===1?'doesn’t':'don’t'} have this chore right now, so they can’t get there until they do.</span></div>`:''}
  <p class="bdg-sentence" style="font-size:16px;text-align:left;margin:12px 0 0">${measureText(d)}.</p>${nav(+d.n>0&&!need,'Next')}`}
 const e=d.emoji||PH[k]?.e||'🏅';
 return top+`<h2 class="gw-q">Name it</h2><div class="bdg-top"><div class="bdg-prev"><div class="badge on" style="--c:var(--sun)"><span class="medal"><span class="bemo">${esc(e)}</span></span><b>${esc(d.name||autoName(d))}</b></div></div><p class="bdg-sentence">${measureText(d)}.</p></div>
  <div class="field"><label for="bf-name">Name <span class="small">(optional)</span></label><input id="bf-name" data-bf="name" value="${esc(d.name||'')}" maxlength="40" placeholder="${esc(autoName(d))}"></div>
  <details class="gemo-pick"><summary>Change emoji</summary><div class="bdg-grid" style="margin-top:8px">${BADGE_EMOJI.map(x=>`<button class="${x===e?'on':''}" data-a="bwemo" data-id="${x}" aria-label="${x}">${x}</button>`).join('')}</div></details>
  ${nav(true,'Add achievement')}`}
/* A name for when the parent doesn't type one: short and readable on a badge. */
function autoName(d){const k=innerStat(d),n=Number(d.n||0),N=n.toLocaleString(),who=whoOf(d),pre=who==='kids'?'Every kid: ':who==='all'?'Everyone: ':'';
 const core=k==='best'?`${N}-week streak`:k==='fbest'?`${N}-week family streak`:k==='chore'?`${d.chore||'Chore'} ×${N}`:k==='cat'?`${N} ${(CATS[d.cat]||'').toLowerCase()} chores`
  :k==='hours'||k==='fhours'?`${N} hours of help`:k==='perfect'||k==='fperfect'?(n===1?'Perfect week':`${N} perfect weeks`):k==='months'?(n===1?'Perfect month':`${N} perfect months`)
  :k==='gmin'?`${N} min of ${GKLABEL[d.gkind]||'goals'}`:k==='gses'?`${N} ${GKLABEL[d.gkind]||''} sessions`:k==='gweeks'?`Goal hit ${N} weeks`:k==='gstreak'?`${N}-week goal streak`:k==='gfin'?(+d.n===1?'Finisher':`${N} goals finished`):k==='gfint'?(+d.n===1?'Right on time':`${N} finished on time`):k==='fgsame'?'All in, same week'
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
 bdgown:d=>{const g=d.id==='goals';state.sheet={type:'badgewiz',step:1,enter:true,d:g?{k:'',side:'goals',scope:'person',stat:'gmin',gkind:'read',n:1000,emoji:'',name:'',cat:'kitchen',chore:''}:{k:'',side:'chores',scope:'family',stat:'every',of:'best',who:'kids',n:4,emoji:'',name:'',cat:'kitchen',chore:''}};renderLayer()},
 bwwho:d=>{const s=state.sheet;setWho(s.d,d.id);s.picked=true;s.picked2=false;s.step=2;renderLayer()},
 bwwhat:d=>{const s=state.sheet,x=s.d;if(x.stat==='every')x.of=d.id;else x.stat=d.id;x.n=(BW_PRE[d.id]||[1,5,10])[1];
  if(d.id==='gmin'&&!GKMIN.includes(x.gkind))x.gkind='read';if(d.id==='gses'&&!GKSES.includes(x.gkind))x.gkind='sport';s.picked2=true;s.step=3;renderLayer()},
 bwpre:d=>{state.sheet.d.n=+d.id;renderLayer()},
 bwemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 bwnext:()=>{state.sheet.step++;renderLayer()},
 bwback:()=>{state.sheet.step--;renderLayer()},
 bwsend:async()=>{const d=state.sheet.d;if(await act('badge_save',{badge:badgeOut(d)})){state.sheet=null;renderLayer();render();toast(`Added ${esc((d.name||'').trim()||autoName(d))}`)}},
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
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badgewiz'||!el.dataset)return;
 if(el.dataset.bw==='n'){s.d.n=el.value.replace(/[^0-9]/g,'');const b=document.querySelector('.sheet [data-a=bwnext]');if(b)b.disabled=!(+s.d.n>0)||(innerStat(s.d)==='chore'&&!s.d.chore);document.querySelectorAll('.gpre .gkind').forEach(x=>x.classList.toggle('on',+x.dataset.id===+s.d.n));const t=document.querySelector('.sheet .bdg-sentence');if(t)t.innerHTML=measureText(s.d)+'.'}
 if(el.dataset.bf==='name'){s.d.name=el.value;const b=document.querySelector('.bdg-top .badge b');if(b)b.textContent=el.value||autoName(s.d)}});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badgewiz'||!el.dataset||!el.dataset.bw||el.tagName!=='SELECT')return;s.d[el.dataset.bw]=el.value;renderLayer()});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf||el.tagName==='SELECT')return;const k=el.dataset.bf;
 s.d[k]=k==='n'?el.value.replace(/[^0-9]/g,''):el.value;bdgPreview()});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf||el.tagName!=='SELECT')return;const k=el.dataset.bf,d=s.d;
 if(k==='what'){if(d.stat==='every')d.of=el.value;else d.stat=el.value;if(el.value==='gmin'&&!GKMIN.includes(d.gkind))d.gkind='read';if(el.value==='gses'&&!GKSES.includes(d.gkind))d.gkind='sport';const dflt={gmin:1000,gses:50,gweeks:10,gstreak:8,gfin:1,gfint:1,fgsame:1,best:4,perfect:4,months:1,ontime:50,total:50,cat:25,chore:25,hours:10,early:10,team:5,ftotal:500,fhours:50,fperfect:4,fbest:4};d.n=dflt[el.value]||d.n}
 else d[k]=el.value;renderLayer()});
