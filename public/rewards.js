/* Homebase Rewards: family-facing and admin screens.
   Loaded after app.js and shares its globals (state, A, icon, esc, mem, render…).
   All reward data arrives from the server as state.rewards (see docs/REWARDS.md); this file only displays it
   and sends actions. Nothing here decides who earns what. */
P.gift='<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8c-1.5-3-6-3.5-6-1s4 1 6 1c2 0 6 1.5 6-1s-4.5-2-6 1"/>';
P.coin='<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5V8M12 16v1.5"/>';
const RW_TYPES={money:['Money','💵'],experience:['Experience','🎉'],privilege:['Privilege','⭐'],item:['Item','🎁'],custom:['Custom','✨']};
const rwOn=()=>!!(rw&&rw.on);
const cfg=()=>(rw&&rw.cfg)||{};
const usd=(c,full)=>{const n=(c||0)/100;return (c<0?'−':'')+'$'+(full||n%1?Math.abs(n).toFixed(2):Math.abs(n).toFixed(0))};
const rwEmoji=r=>r.emoji||RW_TYPES[r.type]?.[1]||'🎁';
const rwPrize=r=>r.type==='money'?`${usd(r.cents)}${r.trig?.k==='chore'?' bonus':''}`:esc(r.name);
const isFam=r=>r.scope==='family';
const kindOn=r=>(r.type==='money'?cfg().money:cfg().goods)&&(isFam(r)?cfg().family:cfg().indiv)&&(r.trig?.k!=='chore'||cfg().bonus);
const rwList=()=>rwOn()?(rw.list||[]).filter(r=>r.status==='active'&&kindOn(r)):[];
const eligible=(r,mid)=>{if(isFam(r))return true;const e=r.elig||{k:'all'};const m=mem(mid);if(!m)return false;return e.k==='all'||(e.k==='children'&&m.role!=='admin')||(e.k==='some'&&(e.ids||[]).includes(mid))};
const eligText=r=>{if(isFam(r))return 'The whole family, together';const e=r.elig||{k:'all'};return e.k==='all'?'Everyone, separately':e.k==='children'?'Each child, separately':(e.ids||[]).map(id=>esc(memOr(id).name)).join(', ')||'Nobody yet'};
const prog=(r,who)=>(rw.prog&&rw.prog[r.id]&&rw.prog[r.id][who])||null;
const BADGE_NAMES=()=>Object.fromEntries(BADGES.map(b=>[b.k,b.name]));
function trigText(t,fam){if(!t)return'';const n=t.n;switch(t.k){
 case'streak':return `${n} perfect weeks in a row`;case'perfect_total':return `${n} perfect weeks in total`;
 case'fam_streak':return `${n} perfect family weeks in a row`;case'fam_total':return `${n} perfect family weeks in total`;
 case'week':return t.pct&&t.pct<100?`A week with at least ${t.pct}% done on time`:'A perfect week';
 case'month':return t.pct&&t.pct<100?`A month with at least ${t.pct}% done on time`:'A perfect month';
 case'badge':return `Earning the ${esc(BADGE_NAMES()[t.badge]||'badge')} badge`;
 case'chore':return `Finishing ${esc(chore(t.chore).name)}${t.occ?' (this one time)':''}`;
 case'count':return `${Number(n).toLocaleString()} ${{all:'chores',req:'regular chores',vol:'bonus chores',ontime:'on-time chores'}[t.count||'all']}${fam?' together':''}`;
 case'goal':return esc(t.label||`Goal: ${n}`);default:return''}}
function freqText(r){const f=r.freq||{k:'once'},t=r.trig||{};
 const base=f.k==='once'?'One time':f.k==='every'?`Every ${t.n} ${t.k==='count'?'chores':t.k==='goal'?'steps':'weeks'}`:f.k==='period'?(t.k==='month'?'Every month':'Every week'):'Every time';
 const lim=[f.maxEach?`up to ${f.maxEach}× each`:'',f.maxTotal?`up to ${f.maxTotal}× total`:''].filter(Boolean).join(', ');return base+(lim?` · ${lim}`:'')}
const STATUS={pending:['Waiting for a parent','sun'],approved:['Approved',''],fulfilled:['Received','ok'],declined:['Declined',''],reversed:['Reversed',''],canceled:['Canceled',''],review:['Needs review','late'],paid:['Paid','ok'],part:['Partly paid','sun']};
const awStatus=a=>a.type==='money'&&a.status==='approved'?(a.paid>=a.cents?'paid':a.paid>0?'part':'approved'):a.status;
const stTag=a=>{const k=awStatus(a),[l,c]=STATUS[k]||[k,''];return `<span class="tag ${c}">${k==='part'?`${usd(a.paid)} of ${usd(a.cents)} paid`:l}</span>`};
const awPrize=a=>a.type==='money'?usd(a.cents,true):esc(a.name);
const canMoney=mid=>!!(rw.money&&rw.money[mid]);

/* ---------- shared pieces ---------- */
function dots(weeks,n){const w=(weeks||[]).slice(-n);return `<div class="rw-dots" aria-hidden="true">${[...Array(n)].map((_,i)=>`<i class="${w[i]==='perfect'?'on':w[i]==='track'&&i===w.length-1?'now':''}"></i>`).join('')}</div>`}
function rwCard(r,who,opt={}){const p=prog(r,who)||{v:0,n:r.trig?.n||1},m=who==='family'?null:mem(who);const pctv=p.n?Math.min(1,p.v/p.n):0;
 const showDots=(r.trig.k==='streak'||r.trig.k==='fam_streak')&&p.n<=12;
 return `<div class="rw-card ${opt.big?'big':''} ${r.type==='money'?'':'goods'}" style="--c:${m?m.color:'var(--ink)'}">
 <span class="rw-ic">${r.img?`<img src="${esc(r.img)}" alt="">`:rwEmoji(r)}</span><div class="rw-body">
 <div class="rw-name">${esc(r.name)}${r.type==='money'&&!opt.noAmt?` <span class="tag money">${usd(r.cents)} bonus</span>`:''}</div>
 <div class="rw-what">${trigText(r.trig,isFam(r))}${opt.who&&m?` · ${esc(m.name)}`:''}</div>
 ${showDots?dots(p.weeks,p.n):bar(pctv,'rw-bar')}
 <div class="rw-prog"><b>${p.label||`${Number(p.v).toLocaleString()} of ${Number(p.n).toLocaleString()}`}</b>${p.hint?` · ${esc(p.hint)}`:''}</div>${opt.big&&r.desc?`<div class="rw-desc">${esc(r.desc)}</div>`:''}</div></div>`}
function awRow(a,opt={}){const who=a.to==='family'?null:mem(a.to);
 const when=a.status==='fulfilled'&&a.fulfilled?`Received ${md(a.fulfilled)}`:a.planned&&a.status==='approved'?`Planned for ${md(a.planned)}`:`Earned ${md(a.earned)}`;
 return `<div tabindex="0" role="button" class="rw-aw" data-a="rwaward" data-id="${a.id}"><span class="rw-ic sm">${a.emoji||RW_TYPES[a.type]?.[1]}</span><div class="rbody"><div class="rname">${a.type==='money'?`${esc(a.name)} <span class="tag money">${usd(a.cents)} earned</span>`:esc(a.name)}</div><div class="rmeta">${metaLine([opt.who?(who?`${av(who)}${esc(who.name)}`:'Whole family'):'',when])}${stTag(a)}</div></div>${icon('chev','chev')}</div>`}
const moneyTiles=mid=>{const x=rw.money[mid];return `<div class="tiles rw-money"><div class="tile"><b>${usd(x.balance,1)}</b><span>Owed, not yet paid</span></div><div class="tile"><b>${usd(x.pending,1)}</b><span>Waiting for a parent</span></div><div class="tile"><b>${usd(x.earned,1)}</b><span>Earned all-time</span></div><div class="tile"><b>${usd(x.paid,1)}</b><span>Paid so far</span></div></div>`};

/* ---------- family-facing ---------- */
function rwFamilyHome(){if(!rwOn()||!cfg().upcoming)return'';const L=rwList().filter(isFam);let h='';
 const fresh=(rw.awards||[]).find(a=>a.to==='family'&&a.earned>=add(TODAY,-6)&&!['declined','reversed','canceled'].includes(a.status)&&!rwSeen(a.id));
 if(fresh)h+=`<div class="rw-cele"><span class="rw-ic">${fresh.emoji||'🎉'}</span><div><b>You did it together!</b> The family earned <b>${esc(fresh.name)}</b>.${fresh.planned?` It’s planned for ${longDay(fresh.planned)}.`:''}</div><button class="iconbtn x" data-a="rwseen" data-id="${fresh.id}" aria-label="Dismiss">${icon('x')}</button></div>`;
 if(!L.length)return h;
 h+=`<div class="sh"><h2>Family goals</h2>${L.length>2?`<button class="link" data-a="rwgo" data-id="family">See all${icon('chev')}</button>`:'<span class="meta">Working on these together</span>'}</div><div class="rw-grid">${L.slice(0,2).map(r=>rwCard(r,'family')).join('')}</div>`;return h}
function rwMemberStrip(id){if(!rwOn()||!cfg().upcoming)return'';const L=rwList().filter(r=>!isFam(r)&&r.trig.k!=='chore'&&eligible(r,id)&&(state.me===id||isAdmin(state.me)||cfg().peersAvail));
 const next=L.map(r=>({r,p:prog(r,id)})).filter(x=>x.p&&x.p.v<x.p.n).sort((a,b)=>(b.p.v/b.p.n)-(a.p.v/a.p.n))[0];
 const money=canMoney(id)?rw.money[id]:null;if(!next&&!money)return'';const m=mem(id);
 return `<button class="card rw-strip" data-a="rwpage" data-id="${id}" style="--c:${m.color}">${next?`<span class="rw-ic sm">${rwEmoji(next.r)}</span><div class="rw-body"><div class="rw-what"><b>Next reward:</b> ${esc(next.r.name)}${next.r.type==='money'?` · ${usd(next.r.cents)}`:''}</div>${bar(next.p.v/next.p.n,'rw-bar thin')}<div class="rw-prog">${esc(next.p.label||`${next.p.v} of ${next.p.n}`)}${next.p.hint?` · ${esc(next.p.hint)}`:''}</div></div>`:'<div class="rw-body"></div>'}${money?`<div class="rw-bal"><b>${usd(money.balance,1)}</b><span>${money.pending?`+${usd(money.pending)} waiting`:'to be paid'}</span></div>`:''}${icon('chev','chev')}</button>`}
function rwChoreTags(o){if(!rwOn()||!cfg().onChores)return'';return rwList().filter(r=>r.trig.k==='chore'&&r.trig.chore===o.cid&&(!r.trig.occ||r.trig.occ===o.id)&&eligible(r,o.who)&&r.showOnChore!==false).map(r=>`<span class="tag rw">${rwEmoji(r)} ${rwPrize(r)}</span>`).join('')}
function rwGrabTags(v){if(!rwOn()||!cfg().onChores)return'';const L=rwList().filter(r=>r.trig.k==='chore'&&r.trig.chore===v.id&&r.showOnChore!==false);if(!L.length)return'';
 const only=L.find(r=>(r.elig||{}).k!=='all');return L.map(r=>`<span class="tag rw">${rwEmoji(r)} ${rwPrize(r)}</span>`).join('')+(only?`<span class="tag">Only ${eligText(only)}</span>`:'')}
function rwChoreDetail(o){if(!rwOn()||!cfg().onChores)return'';const L=rwList().filter(r=>r.trig.k==='chore'&&r.trig.chore===o.cid&&(!r.trig.occ||r.trig.occ===o.id)&&r.showOnChore!==false);if(!L.length)return'';
 return L.map(r=>`<div class="rw-detail"><span class="rw-ic sm">${rwEmoji(r)}</span><div><b>${r.type==='money'?`${usd(r.cents)} bonus`:esc(r.name)}</b><span class="small">${eligible(r,o.who)?(r.approval==='manual'?'A parent checks it, then it’s yours.':'Yours as soon as it’s done.'):`Only ${eligText(r)} can earn this one.`}</span></div></div>`).join('')}

/* Achievements: the family part (goals) and the personal part (rewards). */
function rwAchFamily(){if(!rwOn()||!cfg().family)return'';const L=rwList().filter(isFam);const got=(rw.awards||[]).filter(a=>a.to==='family'&&['approved','pending'].includes(a.status));
 if(!L.length&&!got.length)return'';
 return `<div class="sh"><h2>Family rewards</h2><span class="meta">Everyone helps, everyone celebrates</span></div>${L.length?`<div class="rw-grid">${L.map(r=>rwCard(r,'family',{big:true})).join('')}</div>`:''}${got.length?`<div class="grouphead">Earned together, coming up</div><div class="list">${got.map(a=>awRow(a)).join('')}</div>`:''}`}
function rwAchPerson(id){if(!rwOn())return'';const m=mem(id);const mine=state.me===id||isAdmin(state.me);
 const L=cfg().indiv&&(mine||cfg().peersAvail)?rwList().filter(r=>!isFam(r)&&eligible(r,id)):[];
 const aw=(rw.awards||[]).filter(a=>a.to===id);const showAw=mine||cfg().peersEarned;
 const working=L.filter(r=>r.trig.k!=='chore').map(r=>({r,p:prog(r,id)})).filter(x=>x.p&&!(x.p.v>=x.p.n&&(x.r.freq||{}).k==='once'));
 const bonus=L.filter(r=>r.trig.k==='chore');
 const coming=aw.filter(a=>a.status==='pending'||(a.status==='approved'&&a.type!=='money')||(a.type==='money'&&a.status==='approved'&&a.paid<a.cents));
 const got=aw.filter(a=>a.status==='fulfilled'||(a.type==='money'&&a.status==='approved'&&a.paid>=a.cents)).sort((a,b)=>a.earned<b.earned?1:-1);
 if(!working.length&&!bonus.length&&!(showAw&&aw.length)&&!canMoney(id))return'';
 let h=`<div class="sh"><h2>${esc(m.name)}’s rewards</h2><button class="link" data-a="rwpage" data-id="${id}">${canMoney(id)?'Money and history':'Rewards page'}${icon('chev')}</button></div>`;
 if(canMoney(id))h+=moneyTiles(id);
 if(working.length)h+=`<div class="grouphead">Working toward</div><div class="rw-grid">${working.sort((a,b)=>(b.p.v/b.p.n)-(a.p.v/a.p.n)).map(x=>rwCard(x.r,id)).join('')}</div>`;
 if(bonus.length)h+=`<div class="grouphead">Bonus chores with a reward</div><div class="list">${bonus.map(r=>`<div class="rw-aw"><span class="rw-ic sm">${rwEmoji(r)}</span><div class="rbody"><div class="rname">${esc(chore(r.trig.chore).name)} <span class="tag ${r.type==='money'?'money':'rw'}">${rwPrize(r)}</span></div><div class="rmeta">${freqText(r)}${r.approval==='manual'?' · a parent checks it first':''}</div></div></div>`).join('')}</div>`;
 if(showAw&&coming.length)h+=`<div class="grouphead">Earned, coming up <span class="count">${coming.length}</span></div><div class="list">${coming.map(a=>awRow(a)).join('')}</div>`;
 if(showAw&&got.length)h+=`<div class="grouphead">Received</div><div class="list">${got.slice(0,state.rwAll?99:3).map(a=>awRow(a)).join('')}</div>${got.length>3&&!state.rwAll?`<button class="link" style="margin-top:8px" data-a="rwall">Show all ${got.length}${icon('chev')}</button>`:''}`;
 return h}
const rewardFor=b=>rwOn()?rwList().find(r=>r.trig.k==='badge'&&r.trig.badge===b.k):null;
const rwSeen=id=>{try{return (localStorage.getItem('rwseen')||'').split(',').includes(id)}catch{return false}};

/* ---------- admin ---------- */
const RW_TABS=[['overview','Overview'],['queue','Queue'],['rewards','Rewards'],['money','Money'],['owed','Owed'],['history','History'],['settings','Settings']];
function rwAdmin(){const t=state.rwTab||'overview';const q=(rw.awards||[]).filter(a=>a.status==='pending'||a.status==='review').length;
 if(!rw.on&&t!=='settings')return rwOff();
 let h=`<div class="seg rw-tabs">${RW_TABS.map(([k,l])=>`<button class="${t===k?'on':''}" data-a="rwtab" data-id="${k}">${l}${k==='queue'&&q?` <span class="rw-count">${q}</span>`:''}</button>`).join('')}</div><div style="margin-top:14px">`;
 h+=({overview:rwOverview,queue:rwQueue,rewards:rwDefs,money:rwMoney,owed:rwOwed,history:rwHistory,settings:rwSettings}[t]||rwOverview)();return h+'</div>'}
function rwOff(){const owed=(rw.awards||[]).filter(a=>a.type!=='money'&&a.status==='approved');const bal=Object.entries(rw.money||{}).filter(([,x])=>x.balance>0);
 return `<div class="card rw-offcard"><span class="rw-ic">🎁</span><div><h2>Rewards are off</h2><p class="small">Turn them on to set up rewards for streaks, badges, bonus chores and family goals. Nothing changes for the family until you add a reward.</p><button class="btn pri" data-a="rwset" data-id="on">Turn on rewards</button></div></div>
 ${bal.length||owed.length?`<div class="sh"><h2>Still owed</h2><span class="meta">Kept while rewards are off</span></div><div class="list">${bal.map(([id,x])=>`<div class="rw-aw"><span class="rw-ic sm">💵</span><div class="rbody"><div class="rname">${esc(memOr(id).name)} <span class="rw-amt">${usd(x.balance,1)}</span></div><div class="rmeta">Approved, not yet paid</div></div><button class="btn sm" data-a="rwpay" data-id="${id}">Record payment</button></div>`).join('')}${owed.map(a=>awRow(a,{who:true})).join('')}</div>`:''}`}
function rwOverview(){const A2=rw.awards||[],wk=monday(TODAY),mo=TODAY.slice(0,7);const sum=f=>A2.filter(a=>a.type==='money'&&['approved','pending'].includes(a.status)&&f(a)).reduce((s,a)=>s+a.cents,0);
 const unpaid=Object.values(rw.money||{}).reduce((s,x)=>s+x.balance,0),owed=A2.filter(a=>a.type!=='money'&&a.status==='approved'),q=A2.filter(a=>a.status==='pending'||a.status==='review');
 const B=rw.budget;let h='';if(cfg().money&&B&&B.cents){const used=sum(a=>a.earned.slice(0,7)===mo);const over=used>B.cents,near=used>=B.cents*.8;
  h+=`<div class="card rw-budget ${over?'over':near?'near':''}"><div class="mstat"><span>${ML[D(TODAY).getUTCMonth()]} budget</span><b>${usd(used)} of ${usd(B.cents)}</b></div>${bar(used/B.cents)}<div class="small">${over?`${usd(used-B.cents)} over. Earned rewards are still owed; the budget only warns.`:`${usd(B.cents-used)} left this month${B.ahead?` · up to ${usd(B.ahead)} more could be earned by month end`:''}`}</div></div>`}
 h+=`<div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));${h?'margin-top:12px':''}">${cfg().money?`<div class="tile"><b>${usd(unpaid)}</b><span>Approved, unpaid</span></div><div class="tile"><b>${usd(sum(a=>a.earned>=wk))}</b><span>Earned this week</span></div><div class="tile"><b>${usd(sum(a=>a.earned.slice(0,7)===mo))}</b><span>Earned this month</span></div>`:''}<div class="tile ${q.length?'warn':''}"><b>${q.length}</b><span>Waiting on you</span></div><div class="tile"><b>${owed.length}</b><span>Owed, not money</span></div></div>`;
 h+=`<div class="two"><div><div class="sh"><h2>Waiting on you</h2>${q.length?`<button class="link" data-a="rwtab" data-id="queue">Queue${icon('chev')}</button>`:''}</div>${q.length?`<div class="list">${q.slice(0,3).map(a=>awRow(a,{who:true})).join('')}</div>`:'<div class="empty"><b>All caught up</b>Rewards that need your OK show up here.</div>'}
 <div class="sh"><h2>Recently earned</h2><button class="link" data-a="rwtab" data-id="history">History${icon('chev')}</button></div><div class="list">${A2.slice().sort((a,b)=>a.earned<b.earned?1:-1).slice(0,5).map(a=>awRow(a,{who:true})).join('')||'<div class="small">Nothing yet.</div>'}</div></div>
 <div>${cfg().money?`<div class="sh"><h2>Owed by person</h2><button class="link" data-a="rwtab" data-id="money">Money${icon('chev')}</button></div><div class="card" style="padding:4px 16px">${active().filter(m=>rw.money[m.id]).map(m=>{const x=rw.money[m.id];return `<button class="mi" data-a="rwmoneyfor" data-id="${m.id}">${av(m,'lg')}<span>${esc(m.name)}<small>${x.pending?`${usd(x.pending)} waiting for approval`:'Nothing waiting'}</small></span><b class="rw-amtb">${usd(x.balance,1)}</b>${icon('chev','chev')}</button>`}).join('')}</div>`:''}
 <div class="sh"><h2>Family goals</h2></div>${rwList().filter(isFam).length?`<div class="rw-grid" style="grid-template-columns:1fr">${rwList().filter(isFam).map(r=>rwCard(r,'family')).join('')}</div>`:''}${rwList().filter(isFam).length?'':'<div class="small">No family rewards yet.</div>'}</div></div>`;return h}
function rwQueue(){const L=(rw.awards||[]).filter(a=>a.status==='pending'||a.status==='review').sort((a,b)=>a.earned<b.earned?-1:1);
 if(!L.length)return '<div class="empty"><b>Nothing waiting</b>When a reward needs your OK, it appears here. Earning stays separate from paying.</div>';
 return `<div class="list">${L.map(a=>{const m=memOr(a.to),fam=a.to==='family';return `<div class="notif rw-q ${a.status==='review'?'review':''}"><span class="rw-ic sm">${a.emoji||RW_TYPES[a.type][1]}</span><div style="flex:1;min-width:0"><div><b>${fam?'Whole family':esc(m.name)}</b> · ${esc(a.name)}${a.type==='money'?` · <b>${usd(a.cents,1)}</b>`:''}</div><div class="small">${esc(a.why)} · earned ${md(a.earned)}</div>
 ${a.status==='review'?`<div class="rw-flag">${icon('alert')}<span>${esc(a.flag||'Its reason changed after it was paid.')} Nothing was taken back.</span></div><div class="acts2"><button class="btn sm pri" data-a="rwrev" data-id="${a.id}" data-v="keep">Keep it</button>${a.type==='money'?`<button class="btn sm" data-a="rwadj" data-id="${a.to}" data-aw="${a.id}">Take back ${usd(a.cents,1)}</button>`:''}</div>`
 :`<div class="acts2"><button class="btn sm pri" data-a="rwdec" data-id="${a.id}" data-v="approve">Approve</button><button class="btn sm" data-a="rwdec" data-id="${a.id}" data-v="decline">Decline</button>${a.occ?`<button class="btn sm" data-a="rwret" data-id="${a.id}">Return the chore</button>`:''}</div>`}</div></div>`}).join('')}</div>`}
function rwDefs(){const L=(rw.list||[]).filter(r=>state.rwShowArch||r.status!=='archived');
 const grp=s=>L.filter(r=>r.status===s);const rowOf=r=>`<div tabindex="0" role="button" class="row ${r.status!=='active'||!kindOn(r)?'is-muted':''}" data-a="rwedit" data-id="${r.id}" style="--c:var(--ink)"><span class="rw-ic sm">${rwEmoji(r)}</span><div class="rbody"><div class="rname">${esc(r.name)}${r.type==='money'?` <span class="tag money">${usd(r.cents)} bonus</span>`:''}</div><div class="rmeta">${metaLine([eligText(r),trigText(r.trig,isFam(r)),freqText(r),r.approval==='manual'?'Needs your OK':'Automatic'])}${r.status!=='active'?`<span class="tag">${r.status==='paused'?'Paused':'Archived'}</span>`:''}${r.status==='active'&&!kindOn(r)?'<span class="tag">Hidden by settings</span>':''}${r.earned?`<span class="tag ok">Earned ${plural(r.earned,'time')}</span>`:''}</div></div>${icon('chev','chev')}</div>`;
 return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn pri" data-a="rwnew">${icon('plus')}New reward</button><button class="btn" data-a="rwtpl">${icon('copy')}From a template</button><button class="btn" data-a="rwmanual">${icon('gift')}Give a reward now</button></div>
 ${['active','paused','archived'].map(s=>{const g=grp(s);return g.length?`<div class="grouphead">${{active:'Active',paused:'Paused',archived:'Archived'}[s]} <span class="count">${g.length}</span></div><div class="list">${g.map(rowOf).join('')}</div>`:''}).join('')||'<div class="empty"><b>No rewards yet</b>Start from a template. Nothing is switched on until you save it.</div>'}
 ${(rw.list||[]).some(r=>r.status==='archived')?`<button class="link" style="margin-top:12px" data-a="rwarch">${state.rwShowArch?'Hide':'Show'} archived</button>`:''}`}
function rwMoney(){const L=active().filter(m=>rw.money[m.id]);const id=rw.money[state.rwFor]?state.rwFor:L[0]?.id;if(!id)return '<div class="empty"><b>No money rewards yet</b></div>';const m=mem(id);
 const led=(rw.ledger||[]).filter(e=>e.to===id).sort((a,b)=>a.at<b.at?1:-1);
 return `<div class="chips">${L.map(x=>`<button class="chip ${x.id===id?'on':''}" data-a="rwmoneyfor" data-id="${x.id}">${av(x)}${esc(x.name)}</button>`).join('')}</div>
 <div style="margin-top:12px">${moneyTiles(id)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button class="btn pri" data-a="rwpay" data-id="${id}" ${rw.money[id].balance>0?'':'disabled'}>${icon('coin')}Record a payment</button><button class="btn" data-a="rwadj" data-id="${id}">Bonus or correction</button><button class="btn" data-a="rwpage" data-id="${id}">See ${esc(m.name)}’s page</button></div>
 <div class="sh"><h2>${esc(m.name)}’s ledger</h2><span class="meta">Every change is a new line. Nothing is edited.</span></div>
 ${rwLedgerMonths(id,state.rwMonths||3,true)}`}
function rwOwed(){const L=(rw.awards||[]).filter(a=>a.type!=='money'&&a.status==='approved').sort((a,b)=>(a.planned||'9')<(b.planned||'9')?-1:1);
 return L.length?`<div class="list">${L.map(a=>{const w=a.to==='family'?null:mem(a.to);return `<div class="notif"><span class="rw-ic sm">${a.emoji||'🎁'}</span><div style="flex:1;min-width:0"><div><b>${esc(a.name)}</b> · ${w?esc(w.name):'Whole family'}</div><div class="small">Earned ${md(a.earned)}${a.planned?` · planned for ${longDay(a.planned)}`:' · no date yet'}</div><div class="acts2"><button class="btn sm pri" data-a="rwful" data-id="${a.id}">Mark received</button><button class="btn sm" data-a="rwplan" data-id="${a.id}">${a.planned?'Change date':'Plan a date'}</button></div></div></div>`}).join('')}</div>`:'<div class="empty"><b>Nothing owed</b>Earned experiences, privileges and items wait here until they happen.</div>'}
function rwHistory(){const f=state.rwHist||{who:'all',st:'all'};const L=(rw.awards||[]).filter(a=>(f.who==='all'||a.to===f.who)&&(f.st==='all'||awStatus(a)===f.st||(f.st==='open'&&['pending','review'].includes(a.status)))).sort((a,b)=>a.earned<b.earned?1:-1);
 return `<div class="chips"><button class="chip ${f.who==='all'?'on':''}" data-a="rwhf" data-k="who" data-id="all">Everyone</button><button class="chip ${f.who==='family'?'on':''}" data-a="rwhf" data-k="who" data-id="family">Family</button>${active().map(m=>`<button class="chip ${f.who===m.id?'on':''}" data-a="rwhf" data-k="who" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>
 <div class="chips">${[['all','All'],['open','Needs you'],['paid','Paid'],['approved','Approved'],['fulfilled','Received'],['declined','Declined'],['reversed','Reversed']].map(([k,l])=>`<button class="chip ${f.st===k?'on':''}" data-a="rwhf" data-k="st" data-id="${k}">${l}</button>`).join('')}</div>
 <div class="list" style="margin-top:8px">${L.map(a=>awRow(a,{who:true})).join('')||'<div class="empty"><b>Nothing matches</b></div>'}</div>`}
function rwSettings(){const c=cfg();const tg=(k,t,d,dis)=>`<div class="toggle ${dis?'is-muted':''}"><div><b>${t}</b><span>${d}</span></div><button class="sw ${c[k]?'on':''}" data-a="rwset" data-id="${k}" aria-label="${t}" aria-pressed="${!!c[k]}" ${dis?'disabled':''}></button></div>`;const off=!rw.on;
 return `<div class="card" style="padding:4px 16px">${`<div class="toggle"><div><b>Rewards</b><span>${rw.on?'On. Turning off hides rewards everywhere and keeps every record.':'Off. The app looks exactly as it does without rewards.'}</span></div><button class="sw ${rw.on?'on':''}" data-a="rwset" data-id="on" aria-pressed="${rw.on}"></button></div>`}</div>
 <div class="two"><div><div class="sh"><h2>What kinds</h2></div><div class="card" style="padding:4px 16px">${tg('money','Money rewards','Amounts, balances and payments',off)}${tg('goods','Experiences, privileges and items','Outings, extra screen time, a new book',off)}</div>
 <div class="sh"><h2>Who</h2></div><div class="card" style="padding:4px 16px">${tg('indiv','Individual rewards','Each person earns their own',off)}${tg('family','Family rewards','Shared goals, earned once for everyone',off)}${tg('bonus','Bonus-chore rewards','A reward for finishing a specific chore',off)}</div>
 <div class="sh"><h2>Approvals</h2></div><div class="card"><div class="field" style="margin:0"><label>New rewards start as</label><div class="seg">${[['smart','Automatic for milestones, your OK for chores'],['manual','Always your OK']].map(([k,l])=>`<button class="${c.approval===k?'on':''}" data-a="rwappr" data-id="${k}" ${off?'disabled':''}>${l}</button>`).join('')}</div></div></div></div>
 <div><div class="sh"><h2>What kids can see</h2></div><div class="card" style="padding:4px 16px">${tg('peersAvail','Each other’s rewards in progress','',off)}${tg('peersEarned','Each other’s earned rewards','',off)}${tg('peersMoney','Each other’s money','Off: only you and the person, after their PIN',off)}${tg('onChores','Rewards on chore cards','Shows “$5 bonus” before the chore is done',off)}${tg('upcoming','Upcoming rewards on dashboards','Family goals on Home, next reward on each page',off)}${tg('notes','Reward notifications','In the app’s notifications',off)}</div>
 <div class="sh"><h2>Monthly money budget</h2></div><div class="card"><div class="field" style="margin:0"><label for="rw-b">Optional. Only warns, never holds rewards back.</label><input id="rw-b" type="number" min="0" step="1" inputmode="numeric" placeholder="No budget" value="${rw.budget&&rw.budget.cents?rw.budget.cents/100:''}" ${off||!c.money?'disabled':''}></div></div></div></div>`}

/* ---------- sheets ---------- */
const RW_TPL=[
 {tn:'Perfect week bonus',ts:'$2 each perfect week',r:{type:'money',name:'Perfect week bonus',emoji:'⭐',cents:200,scope:'individual',elig:{k:'children'},trig:{k:'week'},freq:{k:'period'},approval:'auto'}},
 {tn:'Four-week streak',ts:'$5 every 4 perfect weeks in a row',r:{type:'money',name:'Four-week streak',emoji:'🔥',cents:500,scope:'individual',elig:{k:'children'},trig:{k:'streak',n:4},freq:{k:'every'},approval:'auto'}},
 {tn:'Bonus chore',ts:'$5 each time a chore is done',r:{type:'money',name:'Bonus chore',emoji:'🧽',cents:500,scope:'individual',elig:{k:'children'},trig:{k:'chore'},freq:{k:'each'},approval:'manual'}},
 {tn:'Badge bonus',ts:'$10 for the 100-chores badge',r:{type:'money',name:'Century Club',emoji:'💯',cents:1000,scope:'individual',elig:{k:'all'},trig:{k:'badge',badge:'c100'},freq:{k:'once'},approval:'auto'}},
 {tn:'Family ice cream night',ts:'Every 4 perfect family weeks in a row',r:{type:'experience',name:'Family ice cream night',emoji:'🍦',scope:'family',trig:{k:'fam_streak',n:4},freq:{k:'every'},approval:'auto'}},
 {tn:'Family movie night',ts:'Every 2 perfect family weeks in a row',r:{type:'experience',name:'Family movie night',emoji:'🍿',scope:'family',trig:{k:'fam_streak',n:2},freq:{k:'every'},approval:'auto'}},
 {tn:'Big family adventure',ts:'After 25 perfect family weeks in total',r:{type:'experience',name:'Family getaway',emoji:'🏕️',scope:'family',trig:{k:'fam_total',n:25},freq:{k:'once'},approval:'auto'}},
];
const TRIGS={individual:[['streak','Streak','Perfect weeks in a row'],['perfect_total','Perfect weeks','In total, any order'],['week','Weekly','A perfect (or nearly) week'],['month','Monthly','A perfect (or nearly) month'],['badge','Badge','When a badge is earned'],['chore','Chore','Finishing a specific chore'],['count','Chore count','A number of chores done'],['goal','Goal','Progress you update by hand']],
 family:[['fam_streak','Streak','Perfect family weeks in a row'],['fam_total','Perfect weeks','In total, any order'],['count','Chore count','Chores done together'],['goal','Goal','Progress you update by hand']]};
const FREQS={streak:['once','every'],perfect_total:['once','every'],fam_streak:['once','every'],fam_total:['once','every'],count:['once','every'],goal:['once','every'],week:['period'],month:['period'],badge:['once'],chore:['each','once']};
const FREQ_L={once:['One time','Earned once, then done'],every:['Every milestone','Again at each new milestone (4, 8, 12…)'],period:['Every period','Once per qualifying week or month'],each:['Every time','Each time the chore is done']};
function newReward(base){const d=JSON.parse(JSON.stringify(base||{type:'money',name:'',emoji:'',cents:500,scope:'individual',elig:{k:'children'},trig:{k:'streak',n:4},freq:{k:'once'}}));
 d.desc=d.desc||'';d.start=d.start||TODAY;d.end=d.end||'';d.showOnChore=d.showOnChore!==false;d.trackFrom=d.trackFrom||'new';
 if(!d.approval)d.approval=cfg().approval==='manual'||d.trig.k==='chore'?'manual':'auto';if(d.trig.k==='chore'&&!d.trig.chore){const c=vols.find(v=>v.status==='active')||chores.find(c=>c.status==='active');d.trig.chore=c?.id}return d}
function sReward(){const s=state.sheet,d=s.draft,locked=s.locked,fam=d.scope==='family';const T=TRIGS[d.scope],F=FREQS[d.trig.k]||['once'];
 const seg=(a,cur,opts,dis)=>`<div class="seg">${opts.map(([k,l])=>`<button class="${cur===k?'on':''}" data-a="${a}" data-id="${k}" ${dis?'disabled':''}>${l}</button>`).join('')}</div>`;
 const t=d.trig;let trigFields='';
 if(['streak','perfect_total','fam_streak','fam_total'].includes(t.k))trigFields=`<div class="field"><label for="rw-n">How many weeks</label><input id="rw-n" type="number" min="1" max="104" data-rt="n" value="${t.n||4}" ${locked?'disabled':''}></div>`;
 if(t.k==='week'||t.k==='month')trigFields=`<div class="field"><label for="rw-p">Counts when at least this much is done on time</label><select id="rw-p" data-rt="pct" ${locked?'disabled':''}>${[[100,'100%, a perfect '+(t.k==='week'?'week':'month')],[95,'95%'],[90,'90%'],[80,'80%']].map(([v,l])=>`<option value="${v}" ${(t.pct||100)===v?'selected':''}>${l}</option>`).join('')}</select><span class="small">Weeks are judged after Sunday ends, using the same rules as streaks. Excused chores don’t count.</span></div>`;
 if(t.k==='badge')trigFields=`<div class="field"><label for="rw-bd">Which badge</label><select id="rw-bd" data-rt="badge" ${locked?'disabled':''}>${BADGES.map(b=>`<option value="${b.k}" ${t.badge===b.k?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>`;
 if(t.k==='chore'){const opts=[...vols.filter(v=>v.status==='active').map(v=>[v.id,`${v.name} (one-time${v.by?` · ${memOr(v.by).name}`:' · up for grabs'})`]),...chores.filter(c=>c.status==='active').map(c=>[c.id,`${c.name} · ${memOr(c.who).name}`])];
  trigFields=`<div class="field"><label for="rw-ch">Which chore</label><select id="rw-ch" data-rt="chore" ${locked?'disabled':''}>${opts.map(([v,l])=>`<option value="${v}" ${t.chore===v?'selected':''}>${esc(l)}</option>`).join('')}</select><span class="small">The chore stays as it is; nothing is copied. If it’s traded, the reward follows whoever finishes it, if they’re eligible.</span></div>`}
 if(t.k==='count')trigFields=`<div class="frow"><div class="field"><label for="rw-n">How many chores</label><input id="rw-n" type="number" min="1" data-rt="n" value="${t.n||100}" ${locked?'disabled':''}></div><div class="field"><label for="rw-c">Which chores count</label><select id="rw-c" data-rt="count" ${locked?'disabled':''}>${[['all','All done chores'],['req','Regular chores only'],['vol','Bonus chores only'],['ontime','On-time only']].map(([v,l])=>`<option value="${v}" ${(t.count||'all')===v?'selected':''}>${l}</option>`).join('')}</select></div></div>`;
 if(t.k==='goal')trigFields=`<div class="frow"><div class="field"><label for="rw-gl">What’s the goal</label><input id="rw-gl" data-rt="label" placeholder="Finish 5 house projects" value="${esc(t.label||'')}"></div><div class="field"><label for="rw-n">Target</label><input id="rw-n" type="number" min="1" data-rt="n" value="${t.n||5}" ${locked?'disabled':''}></div></div><span class="small">You’ll tap +1 on the reward when progress is made.</span>`;
 return `<div class="shead"><div style="flex:1"><h3>${s.id?'Edit reward':'New reward'}</h3><p class="small" style="margin:2px 0 0">${s.id?'Changes apply from now on. Rewards already earned keep their terms.':'Nothing is switched on until you save.'}</p></div><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div>
 <div class="field"><label>1 · Kind of reward</label>${seg('rwk',d.type,Object.entries(RW_TYPES).filter(([k])=>k==='money'?cfg().money:cfg().goods).map(([k,[l,e]])=>[k,`${e} ${l}`]),locked)}</div>
 <div class="frow"><div class="field"><label for="rw-name">2 · Name</label><input id="rw-name" data-m="name" value="${esc(d.name)}" placeholder="${d.type==='money'?'Four-week streak':'Family ice cream night'}" maxlength="60"></div><div class="field"><label for="rw-em">Emoji</label><input id="rw-em" data-m="emoji" value="${esc(d.emoji)}" placeholder="${RW_TYPES[d.type][1]}" maxlength="4"></div></div>
 ${d.type==='money'?`<div class="field"><label for="rw-amt">3 · Amount</label><div class="rw-dollar"><span>$</span><input id="rw-amt" type="number" min="0.25" step="0.25" inputmode="decimal" data-m="dollars" value="${(d.cents||0)/100}"></div>${s.id&&s.earned?'<span class="small">A new amount applies to rewards earned from now on.</span>':''}</div>`:''}
 <div class="field"><label for="rw-desc">Description <span class="small">(optional)</span></label><input id="rw-desc" data-m="desc" value="${esc(d.desc)}" placeholder="${fam?'We’ll pick a Saturday together':'Paid on Sundays'}"></div>
 <div class="field"><label>4 · Who can earn it</label>${seg('rwscope',d.scope,[['individual','Each person'],['family','The whole family, together']],locked)}${fam?'<span class="small">Earned once for everyone, never once per person.</span>':`<div class="seg" style="margin-top:8px">${[['children','All children'],['all','Everyone'],['some','Choose people']].map(([k,l])=>`<button class="${d.elig.k===k?'on':''}" data-a="rwelig" data-id="${k}">${l}</button>`).join('')}</div>${d.elig.k==='some'?`<div class="chips" style="margin-top:8px">${active().map(m=>`<button class="chip ${(d.elig.ids||[]).includes(m.id)?'on':''}" data-a="rweligm" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>`:''}${d.elig.k==='children'?`<span class="small">${active().filter(m=>m.role!=='admin').map(m=>esc(m.name)).join(', ')}. Pick “Choose people” to give older and younger kids different rewards.</span>`:''}`}</div>
 <div class="field"><label>5 · What earns it</label>${locked?`<div class="rw-lock">${icon('lock')}<span>${trigText(t,fam)} · locked because it’s been earned. Use <b>Duplicate</b> to change the rule.</span></div>`:`<div class="rw-trigs">${T.map(([k,l,sub])=>`<button class="${t.k===k?'on':''}" data-a="rwtrig" data-id="${k}"><b>${l}</b><span>${sub}</span></button>`).join('')}</div>`}</div>
 ${trigFields}
 <div class="field"><label>6 · How often</label>${seg('rwfreq',d.freq.k,F.map(k=>[k,FREQ_L[k][0]]),locked)}<span class="small">${FREQ_L[d.freq.k]?.[1]||''}${d.freq.k==='every'&&t.k.includes('streak')?'. A missed week starts a new streak, and milestones count again from there.':''}</span></div>
 ${d.freq.k!=='once'?`<div class="frow"><div class="field"><label for="rw-me">Limit per person <span class="small">(optional)</span></label><input id="rw-me" type="number" min="1" data-rf="maxEach" value="${d.freq.maxEach||''}" placeholder="No limit" ${fam?'disabled':''}></div><div class="field"><label for="rw-mt">Limit for the household</label><input id="rw-mt" type="number" min="1" data-rf="maxTotal" value="${d.freq.maxTotal||''}" placeholder="No limit"></div></div>`:''}
 <div class="frow"><div class="field"><label for="rw-st">7 · Starts</label><input id="rw-st" type="date" data-m="start" value="${d.start}"></div><div class="field"><label for="rw-en">Ends <span class="small">(optional)</span></label><input id="rw-en" type="date" data-m="end" value="${d.end}"></div></div>
 ${!s.id&&['streak','perfect_total','fam_streak','fam_total','count'].includes(t.k)?`<div class="field"><label>Progress already made</label>${seg('rwtrack',d.trackFrom,[['new','Start counting from today'],['existing','Count it']])}<span class="small">${d.trackFrom==='existing'?'Someone already on a 6-week streak would earn an 8-week reward in 2 weeks. Milestones already passed are not paid.':'Nobody is paid for progress made before today.'}</span></div>`:''}
 <div class="field"><label>8 · Approval</label>${seg('rwappr2',d.approval,[['auto','Automatic'],['manual','I approve each one']])}<span class="small">${d.approval==='auto'?'Approved as soon as it’s earned. Good for streaks and badges.':'Waits in your queue. Good when the quality of the work matters.'}</span></div>
 ${t.k==='chore'?`<div class="toggle"><div><b>Show on the chore card</b><span>Kids see the reward before they start</span></div><button class="sw ${d.showOnChore?'on':''}" data-a="rwshow" aria-pressed="${d.showOnChore}"></button></div>`:''}
 <div class="field" style="margin-top:14px"><label>9 · Preview <span class="small">(how the family sees it)</span></label><div id="rw-prev">${rwPreview()}</div></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri big" data-a="rwsave">${s.id?'Save changes':'Save and turn on'}</button>${s.id?`<button class="btn" data-a="rwdup">${icon('copy')}Duplicate</button><button class="btn" data-a="rwstatus" data-id="${s.status==='paused'?'active':'paused'}">${icon('pause')}${s.status==='paused'?'Resume':'Pause'}</button><button class="btn danger" data-a="rwstatus" data-id="${s.status==='archived'?'active':'archived'}">${icon('archive')}${s.status==='archived'?'Restore':'Archive'}</button>`:''}</div>`}
function rwPreview(){const d=state.sheet.draft;const r={...d,name:d.name||(d.type==='money'?'Your reward':'Family treat'),id:'_p'};const who=d.scope==='family'?'family':(d.elig.k==='some'?d.elig.ids[0]:active().find(m=>m.role!=='admin')?.id)||'family';
 const n=d.trig.n||1;const fake={v:Math.max(0,Math.min(n-1,Math.round(n*.75))),n,label:'',hint:''};if(d.trig.k==='streak'||d.trig.k==='fam_streak'){fake.weeks=[...Array(fake.v)].map(()=>'perfect').concat('track');fake.label=`${fake.v} of ${n} weeks`;fake.hint=n-fake.v===1?'One more perfect week!':`${n-fake.v} more perfect weeks`}
 if(d.trig.k==='chore'){const c=chore(d.trig.chore);return `<div class="row" style="--c:${memOr(who).color};cursor:default"><span class="cico">${icon(c.cat||'misc')}</span><div class="rbody"><div class="rname">${esc(c.name)}</div><div class="rmeta">${c.min||15} min${d.showOnChore?` <span class="tag rw">${rwEmoji(r)} ${rwPrize(r)}</span>`:''}</div></div></div>`}
 if(['week','month','badge'].includes(d.trig.k)){fake.v=d.trig.k==='badge'?87:3;fake.n=d.trig.k==='badge'?100:d.trig.k==='week'?5:4;fake.label=d.trig.k==='week'?'3 of 5 chores this week':d.trig.k==='month'?'3 of 4 weeks this month':'87 of 100 chores'}
 const save=rw.prog;rw.prog={_p:{[who]:fake}};const h=rwCard(r,who,{big:d.scope==='family'});rw.prog=save;return h}
function sRwTemplates(){return `<div class="shead"><h3 style="flex:1">Start from a template</h3><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div><p class="small" style="margin-top:-6px">A template only fills in the form. You can change anything before saving.</p><div class="list">${RW_TPL.filter(x=>x.r.type==='money'?cfg().money:cfg().goods).map((x,i)=>`<button class="row" data-a="rwusetpl" data-id="${RW_TPL.indexOf(x)}" style="--c:var(--ink);text-align:left"><span class="rw-ic sm">${x.r.emoji}</span><div class="rbody"><div class="rname">${x.tn}</div><div class="rmeta">${x.ts}</div></div>${icon('chev','chev')}</button>`).join('')}</div>`}
function sRwPay(){const s=state.sheet,m=memOr(s.to),x=rw.money[s.to];const d=s.draft;
 return `<div class="shead"><h3 style="flex:1">${s.adj?'Bonus or correction':'Record a payment'} · ${esc(m.name)}</h3><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div>
 <div class="tiles" style="margin-bottom:14px"><div class="tile"><b>${usd(x.balance,1)}</b><span>Owed now</span></div><div class="tile"><b>${usd(x.pending,1)}</b><span>Waiting for approval</span></div></div>
 ${s.adj?`<div class="field"><label>Type</label><div class="seg">${[['bonus','Bonus (+)'],['add','Correction (+)'],['sub','Correction (−)']].map(([k,l])=>`<button class="${d.kind===k?'on':''}" data-a="rwadjk" data-id="${k}">${l}</button>`).join('')}</div></div>`:''}
 <div class="frow"><div class="field"><label for="rw-pa">Amount</label><div class="rw-dollar"><span>$</span><input id="rw-pa" type="number" min="0.01" step="0.01" inputmode="decimal" data-m="dollars" value="${d.dollars||''}" placeholder="${s.adj?'5.00':(x.balance/100).toFixed(2)}"></div></div><div class="field"><label for="rw-pd">Date</label><input id="rw-pd" type="date" data-m="date" value="${d.date}"></div></div>
 <div class="field"><label for="rw-pn">${s.adj?'Reason (required)':'Note (optional)'}</label><input id="rw-pn" data-m="note" value="${esc(d.note||'')}" placeholder="${s.adj?'Extra help with the garage':'Cash, Sunday'}"></div>
 ${s.adj?'':`<p class="small">Payments come off the oldest rewards first. You can’t record more than is owed. Use a correction for anything else.</p>`}
 <button class="btn pri big" data-a="rwpaysave">${s.adj?'Add to ledger':'Record payment'}</button>`}
function sRwManual(){const d=state.sheet.draft;return `<div class="shead"><h3 style="flex:1">Give a reward now</h3><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div>
 <div class="field"><label>For</label><div class="chips">${active().map(m=>`<button class="chip ${d.to===m.id?'on':''}" data-a="rwmto" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}${cfg().family?`<button class="chip ${d.to==='family'?'on':''}" data-a="rwmto" data-id="family">Whole family</button>`:''}</div></div>
 <div class="field"><label>Kind</label><div class="seg">${Object.entries(RW_TYPES).filter(([k])=>k==='money'?cfg().money&&d.to!=='family':cfg().goods).map(([k,[l,e]])=>`<button class="${d.type===k?'on':''}" data-a="rwmtype" data-id="${k}">${e} ${l}</button>`).join('')}</div></div>
 ${d.type==='money'?`<div class="field"><label for="rw-ma">Amount</label><div class="rw-dollar"><span>$</span><input id="rw-ma" type="number" min="0.25" step="0.25" data-m="dollars" value="${d.dollars||''}" placeholder="5"></div></div>`:`<div class="field"><label for="rw-mn">What</label><input id="rw-mn" data-m="name" value="${esc(d.name||'')}" placeholder="Stay up 30 minutes late"></div>`}
 <div class="field"><label for="rw-mr">Why <span class="small">(they’ll see this)</span></label><input id="rw-mr" data-m="why" value="${esc(d.why||'')}" placeholder="Helping your sister with the dishes without being asked"></div>
 <button class="btn pri big" data-a="rwmsave">Give reward</button>`}
function sRwAward(){const a=(rw.awards||[]).find(x=>x.id===state.sheet.id);if(!a)return '<p>This reward is gone.</p>';const admin=state.me&&isAdmin(state.me);const w=a.to==='family'?null:mem(a.to);
 return `<div class="shead"><span class="rw-ic">${a.emoji||RW_TYPES[a.type][1]}</span><div style="flex:1"><h3>${esc(a.name)}${a.type==='money'?` · ${usd(a.cents,1)}`:''}</h3><div class="small">${w?esc(w.name):'Whole family'} · ${stTag(a)}</div></div><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div>
 <div class="card" style="padding:12px 16px;margin-bottom:12px"><div class="small">Why</div><b>${esc(a.why)}</b>${a.note?`<div class="small" style="margin-top:6px">Note: ${esc(a.note)}</div>`:''}</div>
 ${admin&&a.status==='review'?`<div class="rw-flag" style="margin-top:0">${icon('alert')}<span>${esc(a.flag||'Its reason changed after it was paid.')} Nothing has been taken back. You decide.</span></div><div class="acts2" style="margin-top:12px"><button class="btn pri" data-a="rwrev" data-id="${a.id}">Keep it</button>${a.type==='money'?`<button class="btn" data-a="rwadj" data-id="${a.to}" data-aw="${a.id}">Take back ${usd(a.cents,1)}</button>`:''}</div><p class="small" style="margin-top:8px">${a.type==='money'?`“Take back” adds a correction to ${esc(w?w.name:'their')}’s money history. Their balance can go below zero only if you choose this.`:'Keeping it just records that you reviewed it.'}</p>`:''}<div style="height:14px"></div><div class="rw-hist">${(a.hist||[]).map(h=>`<div><i></i><span><b>${esc(h.text)}</b><span class="small">${md(h.at)}${h.by?` · ${esc(memOr(h.by).name)}`:''}</span></span></div>`).join('')}</div>
 ${admin?`<div class="acts2" style="margin-top:14px">${a.status==='pending'?`<button class="btn pri" data-a="rwdec" data-id="${a.id}" data-v="approve">Approve</button><button class="btn" data-a="rwdec" data-id="${a.id}" data-v="decline">Decline</button>`:''}${a.status==='approved'&&a.type!=='money'?`<button class="btn pri" data-a="rwful" data-id="${a.id}">Mark received</button><button class="btn" data-a="rwplan" data-id="${a.id}">${a.planned?'Change date':'Plan a date'}</button>`:''}${a.status==='approved'&&a.type==='money'&&a.paid<a.cents?`<button class="btn pri" data-a="rwpay" data-id="${a.to}">Record payment</button>`:''}</div>`:''}`}
function sRwDate(){const s=state.sheet;return `<div class="shead"><h3 style="flex:1">${s.ful?'Mark as received':'Plan a date'}</h3><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div><div class="field"><label for="rw-dt">${s.ful?'When did it happen?':'When is it planned?'}</label><input id="rw-dt" type="date" data-m="date" value="${s.draft.date}"></div><div class="field"><label for="rw-dn">Note <span class="small">(optional)</span></label><input id="rw-dn" data-m="note" value="${esc(s.draft.note||'')}" placeholder="${s.ful?'Dairy Queen after church':'Saturday afternoon'}"></div><button class="btn pri big" data-a="rwdatesave">Save</button>`}
function rwSheet(s){return {rwledger:sRwLedger,reward:sReward,rwtpl:sRwTemplates,rwpay:sRwPay,rwmanual:sRwManual,rwaward:sRwAward,rwdate:sRwDate}[s.type]?.()||''}

/* ---------- actions ---------- */
const openSheet=(o)=>{state.sheet={enter:true,...o};renderLayer()};
const adminDo=(fn)=>auth(adminOnly,fn,'to manage rewards');
Object.assign(A,{
 rwgo:d=>{state.tab='achievements';state.member=null;if(d.id!=='family')state.achFor=d.id;render();scrollTo(0,0);if(d.id==='family')requestAnimationFrame(()=>document.querySelector('.rw-famsec')?.scrollIntoView({block:'start'}))},
 rwseen:d=>{try{localStorage.setItem('rwseen',[(localStorage.getItem('rwseen')||''),d.id].join(','))}catch{}render()},
 rwall:()=>{state.rwAll=!state.rwAll;render()},
 rwaward:d=>openSheet({type:'rwaward',id:d.id}),
 rwtab:d=>{state.tab='admin';state.admin='rewards';state.rwTab=d.id;render()},
 rwmoneyfor:d=>{state.rwTab='money';state.rwFor=d.id;render()},
 rwhf:d=>{state.rwHist={...(state.rwHist||{who:'all',st:'all'}),[d.k]:d.id};render()},
 rwarch:()=>{state.rwShowArch=!state.rwShowArch;render()},
 rwset:d=>adminDo(async()=>{const v=d.id==='on'?!rw.on:!cfg()[d.id];if(await act('rw_settings',{key:d.id,value:v}))toast(d.id==='on'?(v?'Rewards are on. Add your first reward when you’re ready.':'Rewards are off. Every record is kept.'):'Saved')}),
 rwappr:d=>adminDo(async()=>{if(await act('rw_settings',{key:'approval',value:d.id}))toast('Saved')}),
 rwnew:()=>adminDo(()=>openSheet({type:'reward',draft:newReward()})),
 rwtpl:()=>adminDo(()=>openSheet({type:'rwtpl'})),
 rwusetpl:d=>{state.sheet={type:'reward',draft:newReward(RW_TPL[+d.id].r)};renderLayer()},
 rwedit:d=>adminDo(()=>{const r=rw.list.find(x=>x.id===d.id);openSheet({type:'reward',id:r.id,status:r.status,locked:!!r.earned,earned:r.earned,draft:newReward(r)})}),
 rwk:d=>{const x=state.sheet.draft;x.type=d.id;if(d.id==='money'&&x.scope==='family'){x.scope='individual';x.trig={k:'streak',n:4}}renderLayer()},
 rwscope:d=>{const x=state.sheet.draft;x.scope=d.id;x.trig=d.id==='family'?{k:'fam_streak',n:4}:{k:'streak',n:4};x.freq={k:'once'};if(d.id==='family'&&x.type==='money')x.type='experience';renderLayer()},
 rwelig:d=>{const x=state.sheet.draft;x.elig={k:d.id,ids:d.id==='some'?(x.elig.ids||[]):[]};renderLayer()},
 rweligm:d=>{const e=state.sheet.draft.elig;e.ids=e.ids.includes(d.id)?e.ids.filter(i=>i!==d.id):[...e.ids,d.id];renderLayer()},
 rwtrig:d=>{const x=state.sheet.draft;x.trig={k:d.id,n:{count:100,goal:5,week:0,month:0}[d.id]??4};if(d.id==='badge')x.trig.badge='c100';x.freq={k:FREQS[d.id][0]};x.approval=d.id==='chore'?'manual':(cfg().approval==='manual'?'manual':'auto');if(d.id==='chore')Object.assign(x,{trig:newReward({...x,trig:{k:'chore'}}).trig});renderLayer()},
 rwfreq:d=>{state.sheet.draft.freq={...state.sheet.draft.freq,k:d.id};renderLayer()},
 rwtrack:d=>{state.sheet.draft.trackFrom=d.id;renderLayer()},
 rwappr2:d=>{state.sheet.draft.approval=d.id;renderLayer()},
 rwshow:()=>{state.sheet.draft.showOnChore=!state.sheet.draft.showOnChore;renderLayer()},
 rwsave:async()=>{const s=state.sheet,d=s.draft;if(!d.name.trim())return toast('Give the reward a name');if(d.type==='money'&&!(d.cents>0))return toast('Enter an amount');if(d.elig.k==='some'&&!d.elig.ids.length&&d.scope!=='family')return toast('Pick at least one person');
  if(await act('rw_save',{id:s.id||null,reward:d})){state.sheet=null;state.rwTab='rewards';render();toast(s.id?'Saved. Rewards already earned keep their terms.':'Saved and on. The family can see it now.')}},
 rwdup:()=>{const d=JSON.parse(JSON.stringify(state.sheet.draft));d.name+=' (copy)';state.sheet={type:'reward',draft:d,dupOf:state.sheet.id};renderLayer();toast('Duplicated. Change the rule, then save. You can archive the old one after.')},
 rwstatus:async d=>{const s=state.sheet;if(await act('rw_status',{id:s.id,status:d.id})){state.sheet=null;render();toast(d.id==='archived'?'Archived. Earned rewards and history are kept.':d.id==='paused'?'Paused. Nothing new is earned until you resume.':'Back on')}},
 rwdec:d=>adminDo(async()=>{const a=rw.awards.find(x=>x.id===d.id);if(await act('rw_decide',{id:d.id,approve:d.v==='approve'})){if(state.sheet?.type==='rwaward')state.sheet=null;render();toast(d.v==='approve'?`Approved${a.type==='money'?`. ${usd(a.cents,1)} added to ${esc(memOr(a.to).name)}’s balance`:''}.`:'Declined. The chore stays done.')}}),
 rwret:d=>adminDo(async()=>{if(await act('rw_return',{id:d.id})){render();toast('Chore sent back. The reward comes back when it’s redone.')}}),
 rwrev:d=>adminDo(async()=>{if(await act('rw_review',{id:d.id,keep:true})){if(state.sheet?.type==='rwaward')state.sheet=null;render();toast('Kept. Noted in the history.')}}),
 rwpay:d=>adminDo(()=>openSheet({type:'rwpay',to:d.id,draft:{date:TODAY,dollars:'',note:''}})),
 rwadj:d=>adminDo(()=>{const a=d.aw&&rw.awards.find(x=>x.id===d.aw);openSheet({type:'rwpay',adj:true,to:d.id,aw:d.aw,draft:{kind:a?'sub':'bonus',date:TODAY,dollars:a?(a.cents/100).toFixed(2):'',note:a?`Taking back: ${a.name} (${a.why})`:''}})}),
 rwadjk:d=>{state.sheet.draft.kind=d.id;renderLayer()},
 rwpaysave:async()=>{const s=state.sheet,d=s.draft;const c=Math.round(parseFloat(d.dollars||0)*100);if(!(c>0))return toast('Enter an amount');if(s.adj&&!(d.note||'').trim())return toast('Add a reason for the ledger');
  if(!s.adj&&c>rw.money[s.to].balance)return toast(`That’s more than the ${usd(rw.money[s.to].balance,1)} owed. Use a correction instead.`);
  if(await act(s.adj?'rw_adjust':'rw_pay',{to:s.to,cents:s.adj&&d.kind==='sub'?-c:c,kind:s.adj?(d.kind==='bonus'?'bonus':'adjust'):'payment',date:d.date,note:d.note,award:s.aw||null,idem:s.idem||(s.idem=crypto.randomUUID())})){state.sheet=null;render();toast(s.adj?'Added to the ledger':`Payment of ${usd(c,1)} recorded`)}},
 rwmanual:()=>adminDo(()=>openSheet({type:'rwmanual',draft:{to:active().find(m=>m.role!=='admin')?.id,type:cfg().goods?'privilege':'money',dollars:'',name:'',why:''}})),
 rwmto:d=>{const x=state.sheet.draft;x.to=d.id;if(d.id==='family'&&x.type==='money')x.type='experience';renderLayer()},
 rwmtype:d=>{state.sheet.draft.type=d.id;renderLayer()},
 rwmsave:async()=>{const d=state.sheet.draft;if(d.type==='money'&&!(parseFloat(d.dollars)>0))return toast('Enter an amount');if(d.type!=='money'&&!(d.name||'').trim())return toast('Say what the reward is');
  if(await act('rw_manual',{to:d.to,type:d.type,cents:Math.round(parseFloat(d.dollars||0)*100),name:d.name,why:d.why,idem:state.sheet.idem||(state.sheet.idem=crypto.randomUUID())})){state.sheet=null;render();celebrate(memOr(d.to).color||'#F5C33B');toast(`Given to ${d.to==='family'?'the whole family':esc(memOr(d.to).name)}`)}},
 rwful:d=>adminDo(()=>openSheet({type:'rwdate',ful:true,id:d.id,draft:{date:TODAY,note:''}})),
 rwplan:d=>adminDo(()=>{const a=rw.awards.find(x=>x.id===d.id);openSheet({type:'rwdate',ful:false,id:d.id,draft:{date:a.planned||add(TODAY,6),note:''}})}),
 rwdatesave:async()=>{const s=state.sheet;if(!s.draft.date)return toast('Pick a date');if(await act(s.ful?'rw_fulfill':'rw_plan',{id:s.id,date:s.draft.date,note:s.draft.note})){state.sheet=null;render();toast(s.ful?'Marked as received':'Date saved')}},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||!s.draft)return;
 if(el.dataset.m==='dollars'&&s.type==='reward')s.draft.cents=Math.round(parseFloat(el.value||0)*100);
 if(el.dataset.rt){s.draft.trig[el.dataset.rt]=el.type==='number'||['pct'].includes(el.dataset.rt)?+el.value:el.value}
 if(el.dataset.rf){s.draft.freq[el.dataset.rf]=el.value?+el.value:null}
 if(s.type==='reward'){const p=document.getElementById('rw-prev');if(p)p.innerHTML=rwPreview()}});
document.addEventListener('change',e=>{if(e.target.id==='rw-b'){const v=Math.round(parseFloat(e.target.value||0)*100);act('rw_settings',{key:'budget',value:v||0}).then(r=>r&&toast(v?'Budget saved':'Budget removed'))}});

/* ---------- personal Rewards page (state.tab 'rewards') ---------- */
// Who the page is for: the person it was opened for, else whoever is unlocked, else the first child.
const rwPageFor=()=>[state.rwPage,state.me].find(id=>id&&mem(id))||active().find(m=>m.role!=='admin')?.id;
function rwHeaderChip(){if(!rwOn()||!state.me||!canMoney(state.me)||isAdmin(state.me))return'';const x=rw.money[state.me];
 return `<button class="rw-chip" data-a="rwpage" data-id="${state.me}" aria-label="Your rewards: ${usd(x.balance,1)} to be paid"><span class="rw-chip-e" aria-hidden="true">🎉</span><b>${usd(x.balance,1)}</b></button>`}
function vRewards(){const id=rwPageFor();const m=id&&mem(id);if(!m||!rwOn())return head('Rewards','')+'<div class="empty"><b>Rewards are off</b></div>';
 const mine=state.me===id||isAdmin(state.me),see=mine||cfg().peersAvail,seeAw=mine||cfg().peersEarned;
 const L=cfg().indiv&&see?rwList().filter(r=>!isFam(r)&&eligible(r,id)):[];
 const working=L.filter(r=>r.trig.k!=='chore').map(r=>({r,p:prog(r,id)})).filter(x=>x.p&&!(x.p.v>=x.p.n&&(x.r.freq||{}).k==='once')).sort((a,b)=>(b.p.v/b.p.n)-(a.p.v/a.p.n));
 const next=working[0],rest=working.slice(1);
 const bonus=L.filter(r=>r.trig.k==='chore');
 const aw=seeAw?(rw.awards||[]).filter(a=>a.to===id):[];
 const coming=aw.filter(a=>a.status==='pending'||(a.status==='approved'&&(a.type!=='money'||a.paid<a.cents))).sort((a,b)=>a.earned<b.earned?1:-1);
 const got=aw.filter(a=>a.status==='fulfilled'||(a.type==='money'&&a.status==='approved'&&a.paid>=a.cents)).sort((a,b)=>a.earned<b.earned?1:-1);
 const money=canMoney(id)?rw.money[id]:null;const fams=cfg().family?rwList().filter(isFam):[];
 const back=state.rwBack||'achievements';
 let h=head(`${esc(m.name)}’s rewards`,mine?'Keep it up!':'Rewards and progress',`tab" data-t="${back}`);
 // hero
 h+=`<div class="card rw-hero" style="--c:${m.color}"><div class="rw-hero-main">${av(m,'xl')}<div>${money?`<div class="rw-big">${usd(money.balance,1)}</div><div class="rw-hero-l">Earned, ready to be paid${money.pending?` · <b>+${usd(money.pending,1)}</b> waiting for a parent`:''}</div>`
  :`<div class="rw-big sm">${plural(aw.filter(a=>!['declined','reversed','canceled'].includes(a.status)).length,'reward')} earned</div><div class="rw-hero-l">${cfg().money&&!state.me?'Enter your PIN to see your money.':next?`Next up: ${esc(next.r.name)}`:'Keep going. Every perfect week counts.'}</div>`}</div></div>
  ${money?`<div class="rw-hero-stats"><div><b>${usd(money.earned,1)}</b><span>Earned all-time</span></div><div><b>${usd(money.paid,1)}</b><span>Paid so far</span></div><div><b>${got.length+coming.filter(a=>a.status==='approved').length}</b><span>Rewards earned</span></div></div>`
  :(cfg().money&&!state.me&&m.role!=='admin'?`<button class="btn pri" data-a="unlock">${icon('unlock')}Enter ${esc(m.name)}’s PIN</button>`:'')}</div>`;
 const left=[],right=[];
 if(next)left.push(`<div class="sh"><h2>Up next</h2></div>${rwCard(next.r,id,{big:true})}`);
 if(rest.length)left.push(`<div class="sh"><h2>Also working toward</h2></div><div class="rw-grid">${rest.map(x=>rwCard(x.r,id)).join('')}</div>`);
 if(bonus.length)left.push(`<div class="sh"><h2>Bonus chores</h2><span class="meta">Extra jobs with a reward</span></div><div class="list">${bonus.map(r=>{const c=chore(r.trig.chore);const v=vols.find(x=>x.id===c.id);const grab=v&&!v.by&&v.claimable;const mineTo=v&&v.by===id;
  return `<div class="rw-aw" style="cursor:default"><span class="rw-ic sm">${rwEmoji(r)}</span><div class="rbody"><div class="rname">${esc(c.name)} <span class="tag ${r.type==='money'?'money':'rw'}">${rwPrize(r)}</span></div><div class="rmeta">${metaLine([c.min?`${c.min} min`:'',grab?'Up for grabs':mineTo?`Yours · ${relLow(v.date)}`:v&&v.by?`${esc(memOr(v.by).name)} has it`:freqText(r),r.approval==='manual'?'a parent checks it first':''])}</div></div>${grab&&state.online?`<button class="btn sm" data-a="claim" data-id="${v.id}">${icon('hand')}Claim</button>`:''}</div>`}).join('')}</div>`);
 if(fams.length)left.push(`<div class="sh"><h2>Family goals</h2><button class="link" data-a="rwgo" data-id="family">All${icon('chev')}</button></div><div class="rw-grid">${fams.slice(0,2).map(r=>rwCard(r,'family')).join('')}</div>`);
 if(coming.length)right.push(`<div class="sh"><h2>Coming to you</h2></div><div class="list">${coming.map(a=>awRow(a)).join('')}</div>`);
 if(money){const led=(rw.ledger||[]).filter(e=>e.to===id).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);let run=0;const rows=led.map(e=>({...e,run:run+=e.cents})).reverse();
  right.push(`<div class="sh"><h2>Money history</h2></div><div class="card rw-ledger">${rows.length?`<table><thead><tr><th>Date</th><th>What</th><th class="num">Amount</th><th class="num">Balance</th></tr></thead><tbody>${rows.slice(0,5).map(e=>`<tr><td>${md(e.at)}</td><td>${esc(e.kind==='payment'?`Paid by ${memOr(e.by).name}`:e.text)}</td><td class="num ${e.cents<0?'neg':''}">${e.cents>0?'+':''}${usd(e.cents,1)}</td><td class="num bal">${usd(e.run,1)}</td></tr>`).join('')}</tbody></table>`:'<div class="small" style="padding:14px">No money yet. Your first reward will show up here.</div>'}</div>${rows.length>5?`<button class="link" data-a="rwledger" data-id="${id}">Full history · ${plural(rows.length,'entry').replace('entrys','entries')}${icon('chev')}</button>`:''}`)}
 if(got.length)right.push(`<div class="sh"><h2>Received</h2></div><div class="list">${got.slice(0,state.rwAll?99:4).map(a=>awRow(a)).join('')}</div>${got.length>4&&!state.rwAll?`<button class="link" style="margin-top:8px" data-a="rwall">Show all ${got.length}${icon('chev')}</button>`:''}`);
 if(!left.length&&!right.length)left.push('<div class="empty" style="margin-top:20px"><b>No rewards yet</b>When a parent adds rewards, they’ll show up here.</div>');
 return h+`<div class="two rw-two"><div>${left.join('')}</div><div>${right.join('')}</div></div>`}
Object.assign(A,{
 rwpage:d=>{state.rwBack=['family','mine','schedule','achievements','admin'].includes(state.tab)?state.tab:'achievements';state.rwPage=d.id||state.me;state.tab='rewards';state.member=null;state.rwAll=false;render();scrollTo(0,0)},
 rwallled:()=>{state.rwAllLed=true;render()},
});

/* Money history, grouped by month. The server sends recent months with the state and older ones on request
   (GET /api/ledger?member=&before=YYYY-MM), so the app never loads a child's whole history at once. */
function rwLedgerMonths(id,n,admin){const led=(rw.ledger||[]).filter(e=>e.to===id).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);let run=0;const rows=led.map(e=>({...e,run:run+=e.cents})).reverse();
 if(!rows.length)return '<div class="card"><div class="small">Nothing yet.</div></div>';
 const months=[...new Set(rows.map(e=>e.at.slice(0,7)))];const show=months.slice(0,n);
 const label=k=>`${ML[+k.slice(5,7)-1]} ${k.slice(0,4)}`;
 return show.map(k=>{const L=rows.filter(e=>e.at.slice(0,7)===k);const inn=L.filter(e=>e.cents>0).reduce((t,e)=>t+e.cents,0),out=-L.filter(e=>e.kind==='payment').reduce((t,e)=>t+e.cents,0);
  return `<div class="rw-month"><div class="rw-mhead"><b>${label(k)}</b><span>${inn?`<span class="pos">+${usd(inn,1)} earned</span>`:''}${out?`<span>${usd(out,1)} paid</span>`:''}</span></div><div class="card rw-ledger"><table><tbody>${L.map(e=>`<tr><td>${md(e.at)}</td><td>${esc(e.kind==='payment'&&!admin?`Paid by ${memOr(e.by).name}`:e.text)}${admin&&e.by&&e.kind!=='payment'?`<span class="small"> · ${esc(memOr(e.by).name)}</span>`:''}</td><td class="num ${e.cents<0?'neg':''}">${e.cents>0?'+':''}${usd(e.cents,1)}</td><td class="num bal">${usd(e.run,1)}</td></tr>`).join('')}</tbody></table></div></div>`}).join('')
 +(months.length>n?`<button class="btn" style="margin-top:12px;width:100%" data-a="rwmore">Show earlier months</button>`:`<div class="small" style="text-align:center;margin-top:12px">That’s everything since ${label(months.at(-1))}.</div>`)}
function sRwLedger(){const id=state.sheet.id,m=memOr(id),x=rw.money[id];return `<div class="shead"><h3 style="flex:1">${esc(m.name)}’s money history</h3><button class="iconbtn x" data-a="scrim" aria-label="Close">${icon('x')}</button></div>
 ${x?`<div class="small" style="margin:-6px 0 12px">Balance now <b style="color:var(--ink)">${usd(x.balance,1)}</b> · earned all-time ${usd(x.earned,1)} · paid ${usd(x.paid,1)}</div>`:''}${rwLedgerMonths(id,state.rwMonths||3,isAdmin(state.me))}`}
Object.assign(A,{rwledger:d=>{state.rwMonths=3;openSheet({type:'rwledger',id:d.id})},rwmore:()=>{state.rwMonths=(state.rwMonths||3)+3;state.sheet?renderLayer():render()}});
