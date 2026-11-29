/* Homebase: Admin › Achievements. Parents add, edit, remove and reorder achievements and pick each one's emoji.
   The list is saved on the server (households.badge_cfg); progress and earned dates are worked out there too. */
const BADGE_EMOJI=['🌟','⭐','✨','🏅','🏆','🥇','🎖️','👑','💯','🔥','⚡','🚀','🎯','💪','🙌','👏','🤝','❤️','🌈','☀️','🌅','🌙','📅','⏰',
 '🧹','🧽','🧺','🧼','🪣','🍽️','🛏️','🚮','♻️','🌱','🌻','🍂','❄️','🐶','🐱','🐠','🦄','🐝','🎉','🎈','🍕','🍦','🎮','📚'];
const MUNIT={total:['chore done','chores done'],ontime:['chore done on time','chores done on time'],early:['chore done a day early','chores done a day early'],hours:['hour of help','hours of help'],
 perfect:['perfect week','perfect weeks'],months:['perfect month','perfect months'],team:['trade or bonus chore','trades or bonus chores'],ftotal:['chore done together','chores done together'],
 fhours:['hour of help together','hours of help together'],fperfect:['perfect family week','perfect family weeks']};
const measureText=b=>{if(b.stat==='every')return everyText(b);if(!MEASURES[b.stat])return'';const n=Math.max(0,Math.round(Number(b.n||0))),N=n.toLocaleString();
 return b.stat==='cat'?`${N} ${(CATS[b.cat]||'Other').toLowerCase()} chore${n===1?'':'s'} done`:b.stat==='chore'?`“${esc(b.chore||'a chore')}” done ${n===1?'once':N+' times'}`
  :b.stat==='best'?`${N}-week streak of perfect weeks`:b.stat==='fbest'?`${N}-week family streak`:`${N} ${(MUNIT[b.stat]||['',''])[n===1?0:1]}`};
const badgeRewards=k=>rw&&rw.list?rw.list.filter(r=>r.status!=='archived'&&r.trig&&r.trig.badge===k):[];
function vBadgeAdmin(){const per=BADGES.filter(b=>b.scope!=='family'),fam=BADGES.filter(b=>b.scope==='family');
 const row=(b,i,l)=>{const used=badgeRewards(b.k);return `<div class="row bdg-row" data-a="bdgedit" data-id="${b.k}" tabindex="0" role="button" style="--c:var(--sun)"><span class="bdg-emo">${esc(b.emoji)}</span><div class="rbody"><div class="rname">${esc(b.name)}</div><div class="rmeta">${measureText(b)}${b.d&&!measureText(b).toLowerCase().includes(b.d.toLowerCase())?` · ${esc(b.d)}`:''}${b.stat==='every'&&FEV[b.k]?` · ${FEV[b.k].d?'earned':`${FEV[b.k].r} of ${FEV[b.k].t} there`}`:''}${used.length?` <span class="tag rw">${rwEmoji(used[0])} Reward: ${esc(used[0].name)}</span>`:''}</div></div>
  <div class="bdg-mv"><button class="iconbtn" data-a="bdgmove" data-id="${b.k}" data-dir="up" ${i===0?'disabled':''} aria-label="Move ${esc(b.name)} up">${icon('chev')}</button><button class="iconbtn dn" data-a="bdgmove" data-id="${b.k}" data-dir="down" ${i===l.length-1?'disabled':''} aria-label="Move ${esc(b.name)} down">${icon('chev')}</button></div></div>`};
 return `<p class="small" style="margin:0 0 12px">Achievements show on everyone’s Achievements page. Change the name, emoji or how many it takes at any time; progress is recounted from past chores, so a badge can be earned (or un-earned) right away.</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="btn pri" data-a="bdgnew" data-id="person">${icon('plus')}New badge</button><button class="btn" data-a="bdgnew" data-id="family">${icon('plus')}New family milestone</button></div>
 <div class="sh"><h2>Personal badges</h2><span class="meta">${per.length} · each person earns these</span></div><div class="list">${per.map(row).join('')||'<div class="empty"><b>No personal badges</b></div>'}</div>
 <div class="sh"><h2>Family milestones</h2><span class="meta">${fam.length} · earned together</span></div><div class="list">${fam.map(row).join('')||'<div class="empty"><b>No family milestones</b></div>'}</div>
 <div style="margin-top:20px"><button class="btn" data-a="bdgreset">${state.bdgReset?'Tap again to restore the standard set':'Restore the standard achievements'}</button></div>`}
function sBadge(){const s=state.sheet,d=s.d,isNew=!BADGES.some(b=>b.k===d.k),ms=Object.entries(MEASURES).filter(([,m])=>m.scope===d.scope);
 const names=[...new Set([...chores,...vols].map(c=>c.name.replace(/^Redo:\s*/i,'')))].sort((a,b)=>a.localeCompare(b));
 const used=d.k?badgeRewards(d.k):[],inner=d.stat==='every'?d.of:d.stat;
 const FAIR=['perfect','best','ontime','months','cat','chore','total','hours','early','team'],pms=FAIR.filter(k=>MEASURES[k]&&MEASURES[k].scope==='person');
 const counted=active().filter(m=>d.who==='all'||m.role!=='admin'),key=s=>String(s||'').replace(/^Redo:\s*/i,'').trim().toLowerCase();
 const without=d.stat==='every'&&inner==='chore'&&d.chore?counted.filter(m=>!chores.some(c=>c.status==='active'&&c.who===m.id&&key(c.name)===key(d.chore))).map(m=>m.name):[];
 return `<div class="shead"><h3 style="flex:1">${isNew?(d.scope==='family'?'New family milestone':'New badge'):'Edit achievement'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="bdg-prev"><div class="badge on" style="--c:${d.scope==='family'?'var(--sun)':'var(--accent,#3b6fe0)'}"><span class="medal"><span class="bemo">${esc(d.emoji||'🏅')}</span></span><b>${esc(d.name||'Name')}</b><small>${measureText(d)}</small></div></div>
 <div class="field"><label>Emoji</label><div class="bdg-grid">${BADGE_EMOJI.map(e=>`<button class="${e===d.emoji?'on':''}" data-a="bdgemo" data-id="${e}" aria-label="${e}" aria-pressed="${e===d.emoji}">${e}</button>`).join('')}</div>
  <input data-bf="emoji" value="${esc(d.emoji||'')}" maxlength="16" placeholder="Or type any emoji" aria-label="Your own emoji" style="margin-top:8px;max-width:180px"></div>
 <div class="field"><label for="bf-name">Name</label><input id="bf-name" data-bf="name" value="${esc(d.name||'')}" maxlength="40" placeholder="e.g. Laundry legend"></div>
 ${used.length?'':`<div class="field"><label>Who earns it</label><div class="seg"><button class="${d.scope!=='family'?'on':''}" data-a="bdgscope" data-id="person">Each person</button><button class="${d.scope==='family'?'on':''}" data-a="bdgscope" data-id="family">The whole family</button></div></div>`}
 <div class="frow"><div class="field"><label for="bf-stat">What it counts</label><select id="bf-stat" data-bf="stat">${ms.map(([k,m])=>`<option value="${k}" ${k===d.stat?'selected':''}>${m.label}</option>`).join('')}</select></div>
  ${d.stat==='every'?`<div class="field"><label for="bf-of">Reaches what</label><select id="bf-of" data-bf="of">${pms.map(k=>`<option value="${k}" ${k===d.of?'selected':''}>${MEASURES[k].label}</option>`).join('')}</select></div>`:''}
  <div class="field" style="max-width:130px"><label for="bf-n">How many</label><input id="bf-n" data-bf="n" type="number" inputmode="numeric" min="1" max="100000" value="${d.n||''}"></div></div>
 ${d.stat==='every'?`<div class="field"><label>Who has to get there</label><div class="seg"><button class="${d.who!=='all'?'on':''}" data-a="bdgwho" data-id="kids">Every kid</button><button class="${d.who==='all'?'on':''}" data-a="bdgwho" data-id="all">Everyone, parents too</button></div><span class="small">Kids see how many are there, not who’s left. Once earned, it stays earned, even if someone joins later.</span></div>`:''}
 ${inner==='cat'?`<div class="field"><label for="bf-cat">Which area</label><select id="bf-cat" data-bf="cat">${Object.entries(CATS).map(([k,l])=>`<option value="${k}" ${k===d.cat?'selected':''}>${l}</option>`).join('')}</select></div>`:''}
 ${inner==='chore'?`<div class="field"><label for="bf-chore">Which chore</label><select id="bf-chore" data-bf="chore"><option value="">Pick a chore</option>${names.map(n=>`<option ${n===d.chore?'selected':''}>${esc(n)}</option>`).join('')}</select><span class="small">Counts every time a chore with this name is done, by anyone it’s assigned to.</span>${without.length?`<div class="banner" style="margin-top:8px">${icon('alert')}<span>${esc(andList(without))} ${without.length===1?'doesn’t':'don’t'} have this chore right now, so they can’t get there until they do. Homebase never hands chores out on its own.</span></div>`:''}</div>`:''}
 <div class="field"><label for="bf-d">Short description (optional)</label><input id="bf-d" data-bf="d" value="${esc(d.d||'')}" maxlength="80" placeholder="Shown under the badge"></div>
 ${used.length?`<p class="small">The reward <b>${esc(used[0].name)}</b> is earned with this badge, so it stays a personal badge and can’t be removed until that reward is archived.</p>`:''}
 <div class="sfoot">${isNew||used.length?'':`<button class="btn danger" data-a="bdgdel">${s.del?'Tap again to remove':'Remove'}</button>`}<span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="bdgsave">${isNew?'Add':'Save'}</button></div>`}
Object.assign(A,{
 bdgnew:d=>{state.sheet={type:'badge',enter:true,d:{k:'',scope:d.id==='family'?'family':'person',stat:d.id==='family'?'ftotal':'total',n:d.id==='family'?100:10,emoji:'🌟',name:'',cat:'kitchen',chore:'',d:'',of:'best',who:'kids'}};renderLayer()},
 bdgedit:d=>{const b=BADGES.find(x=>x.k===d.id);if(!b)return;state.sheet={type:'badge',enter:true,d:{cat:'kitchen',chore:'',d:'',of:'best',who:'kids',...b}};renderLayer()},
 bdgemo:d=>{state.sheet.d.emoji=d.id;renderLayer()},
 bdgwho:d=>{state.sheet.d.who=d.id;renderLayer()},
 bdgscope:d=>{const s=state.sheet.d;s.scope=d.id;if(MEASURES[s.stat]?.scope!==d.id)s.stat=d.id==='family'?'ftotal':'total';renderLayer()},
 bdgsave:async()=>{const d=state.sheet.d;const r=await act('badge_save',{badge:d});if(r){state.sheet=null;renderLayer();render();toast(BADGES.some(b=>b.k===d.k)?'Saved. Everyone’s progress is recounted.':'Achievement added')}},
 bdgdel:async()=>{const s=state.sheet;if(!s.del){s.del=true;renderLayer();return}if(await act('badge_delete',{k:s.d.k})){state.sheet=null;renderLayer();render();toast('Achievement removed')}},
 bdgmove:async(d,e)=>{if(e)e.stopPropagation();await act('badge_move',{k:d.id,dir:d.dir})},
 bdgreset:async()=>{if(!state.bdgReset){state.bdgReset=true;render();setTimeout(()=>{state.bdgReset=false;render()},4000);return}state.bdgReset=false;if(await act('badge_reset',{}))toast('Standard achievements restored')},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf)return;const k=el.dataset.bf;
 s.d[k]=k==='n'?el.value.replace(/[^0-9]/g,''):el.value;
 const p=document.querySelector('.bdg-prev');if(p){const t=document.createElement('div');t.innerHTML=`<div class="badge on" style="${p.firstElementChild.getAttribute('style')}"><span class="medal"><span class="bemo">${esc(s.d.emoji||'🏅')}</span></span><b>${esc(s.d.name||'Name')}</b><small>${measureText(s.d)}</small></div>`;p.replaceChildren(t.firstElementChild)}});
document.addEventListener('change',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='badge'||!el.dataset||!el.dataset.bf)return;if(el.tagName==='SELECT'){const k=el.dataset.bf;s.d[k]=el.value;if(k==='stat'&&el.value==='every'&&!BADGES.some(b=>b.k===s.d.k&&b.stat==='every')){s.d.of=s.d.of||'best';s.d.n=4}renderLayer()}});
