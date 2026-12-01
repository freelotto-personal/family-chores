/* Homebase: step-by-step "new" flows for chores and rewards, like goals and achievements.
   Creating is a few plain questions; editing keeps the full form (it has every option). */

/* ---------- New chore: what → who → how often → how big ---------- */
const CW_MIN=[5,10,15,20,30,45,60];
function sChoreWiz(){const s=state.sheet,d=s.d,last=4,r=d.rule;
 const top=`<div class="shead"><h3 style="flex:1">New chore</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="gsteps">${[...Array(last)].map((_,i)=>`<i class="${i<s.step?'on':''}"></i>`).join('')}</div>`;
 const nav=(ok,label)=>`<div class="sfoot">${s.step>1?`<button class="btn" data-a="cwback">Back</button>`:''}<span style="flex:1"></span><button class="btn pri" data-a="${s.step===last?'cwsend':'cwnext'}" ${ok?'':'disabled'}>${label||'Next'}</button></div>`;
 if(s.step===1){const q=d.name.trim().toLowerCase(),tpl=TEMPLATES.map((t,i)=>({t,i})).filter(x=>!q||x.t.name.toLowerCase().includes(q)).slice(0,8);
  return top+`<h2 class="gw-q">What’s the chore?</h2>
  <div class="field"><input data-cw="name" value="${esc(d.name)}" maxlength="80" placeholder="e.g. Clean the bathroom sink" style="font-size:18px" autofocus></div>
  <div class="field"><label>Area</label><div class="chips cw-cats">${Object.entries(CATS).map(([k,l])=>`<button class="chip ${d.cat===k?'on':''}" data-a="cwcat" data-id="${k}">${icon(k)}${l}</button>`).join('')}</div></div>
  ${tpl.length?`<div class="field"><label>${q?'Matching templates':'Or start from a template'} <span class="small">(fills in steps and minutes)</span></label><div class="chips cw-tpl">${tpl.map(x=>`<button class="chip ${s.tpl===x.i?'on':''}" data-a="cwtpl" data-id="${x.i}">${icon(x.t.cat)}${esc(x.t.name)}</button>`).join('')}</div></div>`:''}
  ${nav(!!d.name.trim())}`}
 if(s.step===2){const load=weeklyLoad();
  const W=d.whos||[],kids=active().filter(m=>m.role!=='admin').map(m=>m.id),everyone=active().map(m=>m.id),same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  return top+`<h2 class="gw-q">Who does it?</h2><p class="small" style="margin:-6px 0 10px">Pick one person, or several if each of them does it.</p>
  <div class="chips" style="margin-bottom:10px;flex-wrap:wrap">${kids.length>1?`<button class="chip ${same(W,kids)?'on':''}" data-a="cwwhoall" data-id="kids">${icon('users')}All kids</button>`:''}<button class="chip ${same(W,everyone)?'on':''}" data-a="cwwhoall" data-id="all">${icon('users')}Everyone</button></div>
  <div class="gkinds">${active().map(m=>`<button class="gkind cw-who ${W.includes(m.id)?'on':''}" data-a="cwwho" data-id="${m.id}" style="--c:${m.color}" aria-pressed="${W.includes(m.id)}">${av(m,'lg')}<b>${esc(m.name)}</b><small>${load[m.id]||0} of ${m.target||60} min a week now</small></button>`).join('')}</div>
  <p class="small" style="margin-top:12px">${W.length>1?`Each of them gets their own “${esc(d.name)}” to check off.`:'You choose. Homebase never hands out chores on its own.'}</p>${nav(W.length>0)}`}
 if(s.step===3){const days=r.d||[];
  return top+`<h2 class="gw-q">How often?</h2><div class="gkinds">${[['daily','Every day','📅'],['weekly','Some days each week','🗓️'],['biweekly','Every other week','↔️'],['monthly','Once a month','🌙']].map(([k,t,e])=>`<button class="gkind ${r.k===k?'on':''}" data-a="cwkind" data-id="${k}"><span>${e}</span><b>${t}</b></button>`).join('')}</div>
  ${r.k==='weekly'||r.k==='biweekly'?`<div class="field" style="margin-top:14px"><label>On these days</label><div class="daypick">${DS.map((n,i)=>`<button class="${days.includes(i)?'on':''}" data-a="cwday" data-id="${i}" aria-pressed="${days.includes(i)}">${n.slice(0,2)}</button>`).join('')}</div></div>`:''}
  ${r.k==='monthly'?`<div class="field" style="margin-top:14px"><label for="cw-md">On day</label><select id="cw-md" data-cwr="day">${[...Array(31)].map((_,i)=>`<option value="${i+1}" ${+r.day===i+1?'selected':''}>${i+1}${['st','nd','rd'][((i+1)%100>10&&(i+1)%100<14)?3:(i+1)%10-1]||'th'} of the month</option>`).join('')}</select><span class="small">In shorter months it lands on the last day.</span></div>`:''}
  <p class="bdg-sentence" style="font-size:16px;text-align:left;margin:12px 0 0">${esc(d.name)} · ${esc(andList((d.whos&&d.whos.length?d.whos:[d.who]).map(x=>memOr(x).name)))} · ${ruleText(r)}${d.start>TODAY?` · starting ${md(d.start)}`:''}</p>
  ${nav(!((r.k==='weekly'||r.k==='biweekly')&&!days.length))}`}
 return top+`<h2 class="gw-q">How big is it?</h2>
  <div class="field"><label>Minutes</label><div class="chips">${CW_MIN.map(n=>`<button class="chip ${+d.min===n?'on':''}" data-a="cwmin" data-id="${n}">${n} min</button>`).join('')}</div>
  <input type="number" inputmode="numeric" min="1" max="600" data-cw="min" value="${d.min}" style="max-width:120px;margin-top:8px" aria-label="Minutes"></div>
  <div class="field"><label>Difficulty</label><div class="seg">${Object.entries(DIFF).map(([k,l])=>`<button class="${d.diff===k?'on':''}" data-a="cwdiff" data-id="${k}">${l}</button>`).join('')}</div></div>
  <div class="field"><label for="cw-subs">Steps <span class="small">(optional, one per line)</span></label><textarea id="cw-subs" data-cw="subs" rows="4" placeholder="Wipe the mirror&#10;Scrub the sink">${esc(d.subs.join('\n'))}</textarea></div>
  <div class="field"><label for="cw-ins">Instructions <span class="small">(optional)</span></label><input id="cw-ins" data-cw="ins" value="${esc(d.ins)}" placeholder="Anything that helps it get done right"></div>
  <button class="link" data-a="cwmore">More options (start and end dates, if it’s missed)${icon('chev')}</button>
  ${nav(+d.min>0,'Create chore')}`}
const cwDraft=x=>({name:'',cat:'misc',min:10,diff:'easy',ins:'',subs:[],rule:{k:'weekly',d:[dow(TODAY)]},who:(active().find(m=>m.role!=='admin')||active()[0])?.id,flex:true,policy:'keep',start:TODAY,end:'',...(x||{})});
Object.assign(A,{
 /* every "New chore" button opens the steps; the full editor is still one tap away ("More options") */
 newchore:d=>auth(adminOnly,()=>{const who=d&&d.who&&mem(d.who)?d.who:undefined;state.sheet={type:'chorewiz',enter:true,step:1,d:cwDraft(who?{who,whos:[who]}:{}),pickedWho:!!who};renderLayer()},'to add chores'),
 newchoreFull:d=>{const first=active().find(m=>m.role!=='admin')||active()[0];state.editor={id:null,draft:cwDraft(d||{who:first?.id})};state.tab='admin';render();scrollTo(0,0)},
 cwcat:d=>{state.sheet.d.cat=d.id;state.sheet.catSet=true;renderLayer()},
 cwtpl:d=>{const s=state.sheet,t=TEMPLATES[+d.id];Object.assign(s.d,{name:t.name,cat:t.cat,min:t.min,diff:t.diff,subs:[...t.subs]});s.tpl=+d.id;s.catSet=true;renderLayer()},
 cwwho:d=>{const s=state.sheet,W=s.d.whos||[];s.d.whos=W.includes(d.id)?W.filter(x=>x!==d.id):[...W,d.id];s.d.who=s.d.whos[0]||s.d.who;s.pickedWho=s.d.whos.length>0;renderLayer()},
 cwwhoall:d=>{const s=state.sheet,L=active().filter(m=>d.id==='all'||m.role!=='admin').map(m=>m.id);s.d.whos=L;s.d.who=L[0];s.pickedWho=true;renderLayer()},
 cwkind:d=>{const s=state.sheet,r=s.d.rule,base=s.d.start||TODAY;r.k=d.id;if((d.id==='weekly'||d.id==='biweekly')&&!(r.d&&r.d.length))r.d=[dow(base)];if(d.id==='monthly'){r.day=r.day||D(base).getUTCDate();delete r.nth;delete r.weekday}renderLayer()},
 cwday:d=>{const r=state.sheet.d.rule,i=+d.id;r.d=(r.d||[]).includes(i)?r.d.filter(x=>x!==i):[...(r.d||[]),i].sort();renderLayer()},
 cwmin:d=>{state.sheet.d.min=+d.id;renderLayer()},
 cwdiff:d=>{state.sheet.d.diff=d.id;renderLayer()},
 cwnext:()=>{const s=state.sheet;s.step=s.step===1&&s.pickedWho?3:s.step+1;renderLayer()},
 cwback:()=>{const s=state.sheet;s.step--;renderLayer()},
 cwmore:()=>{const d=JSON.parse(JSON.stringify(state.sheet.d));state.sheet=null;renderLayer();A.newchoreFull(d)},
 cwsend:async()=>{const d=state.sheet.d,W=d.whos&&d.whos.length?d.whos:[d.who];if(await act('chore_save',{id:null,chore:{...d,who:W[0],whos:W}})){state.sheet=null;renderLayer();render();toast(W.length>1?`${esc(d.name)} is on ${W.length} schedules.`:`${esc(d.name)} is on ${esc(memOr(W[0]).name)}’s schedule.`)}},
});

/* ---------- New reward: what → who → what earns it → how often ---------- */
function sRewardWiz(){const s=state.sheet,d=s.draft,last=4,fam=d.scope==='family',t=d.trig;
 const top=`<div class="shead"><h3 style="flex:1">New reward</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div><div class="gsteps">${[...Array(last)].map((_,i)=>`<i class="${i<s.step?'on':''}"></i>`).join('')}</div>`;
 const nav=(ok,label)=>`<div class="sfoot">${s.step>1?`<button class="btn" data-a="rzback">Back</button>`:''}<span style="flex:1"></span><button class="btn pri" data-a="${s.step===last?'rzsend':'rznext'}" ${ok?'':'disabled'}>${label||'Next'}</button></div>`;
 if(s.step===1){const types=Object.entries(RW_TYPES).filter(([k])=>k==='money'?cfg().money:cfg().goods);
  const sub={money:'Dollars added to their balance',experience:'Ice cream, a movie night, a trip',privilege:'Stay up late, pick dinner, screen time',item:'Something to buy or give',custom:'Anything else'};
  return top+`<h2 class="gw-q">What’s the reward?</h2><div class="gkinds">${types.map(([k,[l,e]])=>`<button class="gkind ${d.type===k&&s.pickedType?'on':''}" data-a="rztype" data-id="${k}"><span>${e}</span><b>${l}</b><small>${sub[k]}</small></button>`).join('')}</div>
  ${s.pickedType?`<div class="frow" style="margin-top:14px"><div class="field"><label for="rz-name">Name</label><input id="rz-name" data-m="name" value="${esc(d.name)}" maxlength="60" placeholder="${d.type==='money'?'Perfect week bonus':'Family ice cream night'}"></div>
   ${d.type==='money'?`<div class="field" style="max-width:130px"><label for="rz-amt">Amount</label><div class="rw-dollar"><span>$</span><input id="rz-amt" type="number" min="0.25" step="0.25" inputmode="decimal" data-rz="dollars" value="${(d.cents||0)/100}"></div></div>`:''}</div>`:''}
  <button class="link" data-a="rwtpl" style="margin-top:6px">Or start from a ready-made reward${icon('chev')}</button>
  ${nav(s.pickedType&&(d.type!=='money'||d.cents>0))}`}
 if(s.step===2){const kids=active();const opt=(k,e,ti,sb,dis)=>`<button class="gkind ${s.who===k?'on':''}" data-a="rzwho" data-id="${k}" ${dis?'disabled':''}><span>${e}</span><b>${ti}</b><small>${sb}</small></button>`;
  return top+`<h2 class="gw-q">Who can earn it?</h2><div class="gkinds">
  ${opt('children','🧒','Each kid','Every kid earns their own')}${opt('all','🙋','Everyone','Parents too, each their own')}
  ${opt('some','👆','Choose people','Only the people you pick')}${opt('family','🏠','The whole family','Earned once, together',d.type==='money')}</div>
  ${d.type==='money'?'<p class="small" style="margin-top:10px">Money rewards are earned per person, so “the whole family” isn’t an option for money.</p>':''}
  ${s.who==='some'?`<div class="chips" style="margin-top:12px">${kids.map(m=>`<button class="chip ${(d.elig.ids||[]).includes(m.id)?'on':''}" data-a="rweligm" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>`:''}
  ${nav(!!s.who&&!(s.who==='some'&&!(d.elig.ids||[]).length))}`}
 if(s.step===3){const T=TRIGS[d.scope];
  return top+`<h2 class="gw-q">What earns it?</h2><div class="rw-trigs">${T.map(([k,l,sb])=>`<button class="${t.k===k&&s.pickedTrig?'on':''}" data-a="rztrig" data-id="${k}"><b>${l}</b><span>${sb}</span></button>`).join('')}</div>
  ${s.pickedTrig?rwTrigFields(d,false):''}
  ${s.pickedTrig?`<p class="bdg-sentence" style="font-size:16px;text-align:left;margin:12px 0 0">${trigText(t,fam)}</p>`:''}
  ${nav(s.pickedTrig&&!(t.k==='goal'&&!String(t.label||'').trim()))}`}
 const F=FREQS[t.k]||['once'];
 return top+`<h2 class="gw-q">How often, and who approves?</h2>
  <div class="field"><label>How often</label><div class="seg">${F.map(k=>`<button class="${d.freq.k===k?'on':''}" data-a="rwfreq" data-id="${k}">${FREQ_L[k][0]}</button>`).join('')}</div><span class="small">${FREQ_L[d.freq.k]?.[1]||''}</span></div>
  <div class="field"><label>Approval</label><div class="seg"><button class="${d.approval==='auto'?'on':''}" data-a="rwappr2" data-id="auto">Automatic</button><button class="${d.approval==='manual'?'on':''}" data-a="rwappr2" data-id="manual">I approve each one</button></div><span class="small">${d.approval==='auto'?'Approved as soon as it’s earned. Good for streaks and badges.':'Waits for you. Good when the quality of the work matters.'}</span></div>
  <div class="field"><label>How the family sees it</label><div id="rw-prev">${rwPreview()}</div></div>
  <button class="link" data-a="rzmore">More options (description, dates, limits)${icon('chev')}</button>
  ${nav(true,'Add reward')}`}
Object.assign(A,{
 /* "New reward" opens the steps; the full form is one tap away ("More options") */
 rwnew:()=>adminDo(()=>{state.sheet={type:'rwwiz',enter:true,step:1,draft:newReward()};renderLayer()}),
 rztype:d=>{const s=state.sheet,x=s.draft;A.rwk(d);s.pickedType=true;if(!x.name)x.name='';renderLayer()},
 rzwho:d=>{const s=state.sheet,x=s.draft;s.who=d.id;if(d.id==='family'){if(x.scope!=='family')A.rwscope({id:'family'})}else{if(x.scope!=='individual')A.rwscope({id:'individual'});x.elig={k:d.id,ids:d.id==='some'?(x.elig.ids||[]):[]}}s.pickedTrig=false;renderLayer()},
 rztrig:d=>{A.rwtrig(d);state.sheet.pickedTrig=true;renderLayer()},
 rznext:()=>{state.sheet.step++;renderLayer()},
 rzback:()=>{state.sheet.step--;renderLayer()},
 rzmore:()=>{const s=state.sheet;state.sheet={type:'reward',draft:s.draft};renderLayer()},
 rzsend:async()=>{const d=state.sheet.draft;if(!d.name.trim())d.name=d.type==='money'?`${usd(d.cents)} ${trigText(d.trig,d.scope==='family').toLowerCase()}`.slice(0,60):trigText(d.trig,d.scope==='family').slice(0,60);
  if(await act('rw_save',{id:null,reward:d})){state.sheet=null;state.rwTab='rewards';render();toast('Reward added and on. The family can see it now.')}},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||!el.dataset)return;
 if(s.type==='chorewiz'&&el.dataset.cw){const k=el.dataset.cw,d=s.d;
  if(k==='subs')d.subs=el.value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);else if(k==='min')d.min=Math.max(0,Math.round(+el.value||0));else d[k]=el.value;
  if(k==='name'){if(!s.catSet&&typeof impCat==='function')d.cat=impCat(el.value,'');const b=document.querySelector('.sheet [data-a=cwnext]');if(b)b.disabled=!el.value.trim();
   clearTimeout(s.tm);s.tm=setTimeout(()=>{const f=document.activeElement===el;const pos=el.selectionStart;renderLayer();if(f){const n=document.querySelector('[data-cw=name]');if(n){n.focus();n.setSelectionRange(pos,pos)}}},350)}
  if(k==='min'){const b=document.querySelector('.sheet [data-a=cwsend]');if(b)b.disabled=!(d.min>0)}}
 if(s.type==='rwwiz'&&el.dataset.rz==='dollars'){s.draft.cents=Math.round(parseFloat(el.value||0)*100);const b=document.querySelector('.sheet [data-a=rznext]');if(b)b.disabled=!(s.draft.cents>0)}
 if(s.type==='rwwiz'){const p=document.getElementById('rw-prev');if(p)p.innerHTML=rwPreview()}});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(s&&s.type==='chorewiz'&&el.dataset&&el.dataset.cwr){s.d.rule[el.dataset.cwr]=+el.value;renderLayer()}
 if(s&&s.type==='rwwiz'&&el.dataset&&el.dataset.rt)renderLayer()});
