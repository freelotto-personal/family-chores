/* Homebase: spreadsheet import for setting up chores (Admin › Chores › Import spreadsheet).
   Reads a CSV in the browser, lets a parent review it, optionally suggests a fair split of unassigned chores,
   and sends the result to the server in one 'chore_import' action. Nothing is saved until the parent presses Import.
   The suggestion is a one-time setup aid: it never rotates or reassigns chores afterwards. */
const TEMPLATE_CSV=`Chore,Family Member,Day,Frequency,Minutes,Difficulty,Category,Notes
Clean the bathroom,Ava,Saturday,Weekly,30,Medium,Bathroom,Use the blue spray on the glass
Wipe the mirror,,,,,,,
Scrub the sink,,,,,,,
Clean the toilet,,,,,,,
Take out the trash,Leo,Mon/Thu,Weekly,10,Easy,Garbage,
Load the dishwasher,,,Daily,10,Easy,Kitchen,
Feed the dog,Ava,,Daily,5,Easy,Pets,Half a scoop morning and night
Vacuum the living room,,Wednesday,Every other week,20,Medium,Living,
Mow the lawn,,Saturday,Weekly,45,Hard,Outdoors,
Fold and put away laundry,,,Weekly,15,Easy,Laundry,
Make your bed,Leo,Every day,,5,Easy,Bedroom,
Clean the garage,Dad,First Saturday,Monthly,60,Hard,,
`;
const IMP_DAYS={mon:0,tue:1,wed:2,thu:3,fri:4,sat:5,sun:6};
const IMP_CATS={kitchen:/kitchen|dish|counter|pantry|fridge|stove|oven|coffee|appliance|table|microwave|lunch/i,bathroom:/bath|toilet|shower|tub|mirror|sink/i,laundry:/laundry|clothes|fold|towel|sheets/i,
 outdoors:/lawn|yard|rake|leaves|snow|shovel|car|garden|weed|mow|deck|patio/i,pets:/dog|cat|pet|feed|litter|fish|hamster|walk the/i,garbage:/trash|garbage|recycl|compost/i,
 bedroom:/bed|bedroom/i,living:/vacuum|dust|living|tv|fireplace|stair|hall|floor|mop|sweep|couch|window/i,maint:/fix|filter|garage|basement|gym|repair|gutter/i};
const impCat=(name,given)=>{const g=String(given||'').toLowerCase().replace(/[^a-z]/g,'');const k=Object.keys(CATS).find(c=>c===g||CATS[c].toLowerCase().startsWith(g)&&g.length>2);if(k)return k;return Object.keys(IMP_CATS).find(c=>IMP_CATS[c].test(name))||'misc'};
const impMin=(name,given)=>{const n=Math.round(Number(String(given||'').replace(/[^0-9.]/g,'')));if(n>0)return Math.min(600,n);
 return /deep clean|garage|basement|clean (the )?kitchen|mow/i.test(name)?45:/^clean|vacuum|mop|scrub/i.test(name)?20:/take out|feed|water|make (your |the )?bed|wipe/i.test(name)?5:15};
function impCsv(text){const rows=[];let row=[],cell='',q=false;text=String(text).replace(/^﻿/,'');
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(q){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')q=false;else cell+=ch}
  else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}else cell+=ch}
 if(cell||row.length){row.push(cell);rows.push(row)}
 return rows.map(r=>r.map(c=>c.trim())).filter(r=>r.some(Boolean))}
/* "Mon/Thu", "Monday, Wednesday", "Weekdays", "Every day", "First Saturday", "Last Friday", "15th" */
function impWhen(day,freq){const f=String(freq||'').toLowerCase(),d=String(day||'').toLowerCase().trim(),warn=[];
 const days=[...d.matchAll(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*/g)].map(m=>IMP_DAYS[m[1]]);
 const every=/every ?day|daily/.test(d)||/^daily/.test(f);
 if(/month/.test(f)){const nth=/last/.test(d)?-1:/second|2nd/.test(d)?2:/third|3rd/.test(d)?3:/fourth|4th/.test(d)?4:1;const num=d.match(/^(\d{1,2})(st|nd|rd|th)?$/);
  if(num)return{rule:{k:'monthly',day:Math.min(31,+num[1])}};if(days.length)return{rule:{k:'monthly',nth,weekday:days[0]}};return{rule:{k:'monthly',day:1},warn:'no day given, set to the 1st'}}
 if(every)return{rule:{k:'daily'}};
 let set=days;if(/weekday/.test(d))set=[0,1,2,3,4];else if(/weekend/.test(d))set=[5,6];
 if(d&&!set.length)warn.push(`couldn’t read the day “${day}”`);
 const k=/other|bi.?week|fortnight/.test(f)?'biweekly':'weekly';
 return{rule:k==='biweekly'?{k,d:[...new Set(set)],anchor:monday(TODAY)}:{k,d:[...new Set(set)]},warn:warn.join(', ')}}
function impParse(text,fileName){const rows=impCsv(text);if(!rows.length)throw new Error('That file is empty.');
 const head=rows[0].map(h=>h.toLowerCase());const col=(...names)=>head.findIndex(h=>names.some(n=>h.startsWith(n)));
 const c={name:col('chore','task','name'),who:col('family','member','person','who','assigned'),day:col('day','days','when'),freq:col('freq','how often','repeat'),
  min:col('min','time'),diff:col('diff','effort'),cat:col('cat','room','area'),notes:col('note','instruction','details')};
 if(c.name<0)throw new Error('The first row needs a “Chore” column. Download the template to see the layout.');
 const out=[];const warns=[];
 rows.slice(1).forEach((r,i)=>{const g=k=>c[k]>=0?(r[c[k]]||''):'';const name=g('name');if(!name)return;
  const rest=['who','day','freq','min','diff','cat','notes'].some(k=>g(k));
  if(!rest&&out.length){out[out.length-1].subs.push(name.slice(0,80));return} // a row with only a chore name is a step of the chore above
  const w=impWhen(g('day'),g('freq'));if(w.warn)warns.push(`Row ${i+2} (${name}): ${w.warn}`);
  const min=impMin(name,g('min')),dg=g('diff').toLowerCase();
  out.push({key:'r'+i,name:name.slice(0,80),src:g('who'),who:null,rule:w.rule,min,diff:/hard/.test(dg)?'hard':/med/.test(dg)?'medium':/easy/.test(dg)?'easy':min>=40?'hard':min>=20?'medium':'easy',
   cat:impCat(name,g('cat')),ins:g('notes').slice(0,2000),subs:[]})});
 if(!out.length)throw new Error('No chores found. Put one chore per row under the “Chore” column.');
 return{file:fileName,rows:out,warns,map:{},pool:active().filter(m=>m.role!=='admin').map(m=>m.id),mode:'add',from:'today',rebalance:false}}
/* match the names in the file to family members (exact name, then first-name match); anything else is mapped by hand */
function impMatch(I){const names=[...new Set(I.rows.map(r=>r.src).filter(Boolean))];
 for(const n of names){if(I.map[n]!==undefined)continue;const k=n.toLowerCase().trim();const m=active().find(m=>m.name.toLowerCase()===k)||active().find(m=>m.name.toLowerCase().split(' ')[0]===k.split(' ')[0]);I.map[n]=m?m.id:''}
 I.rows.forEach(r=>{if(r.src&&I.map[r.src]&&!r.touched)r.who=I.map[r.src]})}
const impWeekly=r=>(r.min||0)*perWeek(r.rule.k==='weekly'&&!r.rule.d.length?{k:'weekly',d:[0]}:r.rule);
/* A fair split: biggest chores first, each to whoever is furthest under their weekly target. Days are filled in where the file left them blank. */
function impSuggest(I,shuffle){const pool=active().filter(m=>I.pool.includes(m.id));if(!pool.length)return toast('Pick at least one person to share the chores');
 const load={},count={};pool.forEach(m=>{load[m.id]=0;count[m.id]=0});
 const todo=I.rows.filter(r=>I.rebalance||!r.who||!active().some(m=>m.id===r.who));
 I.rows.filter(r=>!todo.includes(r)&&load[r.who]!==undefined).forEach(r=>{load[r.who]+=impWeekly(r);count[r.who]++});
 const jit=()=>shuffle?1+Math.random()*0.25:1;
 todo.sort((a,b)=>impWeekly(b)*jit()-impWeekly(a)*jit()).forEach(r=>{const best=pool.map(m=>({m,s:(load[m.id]+impWeekly(r))/Math.max(15,m.target||60)*jit()+count[m.id]*0.001})).sort((a,b)=>a.s-b.s)[0].m;
  r.who=best.id;r.touched=true;load[best.id]+=impWeekly(r);count[best.id]++});
 impFillDays(I);render();toast(`Suggested a split of ${plural(todo.length,'chore')}. Change anything you like before importing.`)}
function impFillDays(I){const dl={};active().forEach(m=>dl[m.id]=[0,0,0,0,0,0,0]);
 I.rows.forEach(r=>{if(!r.who||!dl[r.who])return;const ds=r.rule.k==='daily'?[0,1,2,3,4,5,6]:r.rule.d||[];ds.forEach(i=>dl[r.who][i]+=r.min)});
 I.rows.filter(r=>(r.rule.k==='weekly'||r.rule.k==='biweekly')&&!r.rule.d.length&&r.who&&dl[r.who]).forEach(r=>{const l=dl[r.who];const i=l.indexOf(Math.min(...l));r.rule={...r.rule,d:[i]};r.autoDay=true;l[i]+=r.min})}
function vImport(){const I=state.imp;
 if(!I.rows)return head('Import chores from a spreadsheet','Set up a whole chore list at once.','imp" data-id="close')+`<div class="card imp-start">
  <ol class="imp-steps"><li><b>Download the template</b> and fill it in with a spreadsheet app (Excel, Numbers, Google Sheets).</li><li><b>One chore per row.</b> To add steps, put each step on its own row underneath with only the Chore column filled in.</li><li><b>Leave Family Member blank</b> for chores you’d like Homebase to suggest a fair split for. Leave Day blank to have a day suggested.</li><li><b>Save it as CSV</b> and choose it below. You’ll review everything before it’s saved.</li></ol>
  <div class="imp-btns"><button class="btn" data-a="imptpl">${icon('copy')}Download the template</button><label class="btn pri">${icon('plus')}Choose a CSV file<input type="file" accept=".csv,text/csv,text/plain" data-impfile hidden></label></div>
  <p class="small" style="margin:12px 0 0">Columns: Chore (required), Family Member, Day (Mon, Mon/Thu, Weekdays, Every day, First Saturday, 15th), Frequency (Daily, Weekly, Every other week, Monthly), Minutes, Difficulty, Category, Notes.</p></div>`;
 const act=active(),unk=Object.entries(I.map).filter(([,v])=>!v),missing=I.rows.filter(r=>!r.who),noDay=I.rows.filter(r=>(r.rule.k==='weekly'||r.rule.k==='biweekly')&&!r.rule.d.length);
 const load={};act.forEach(m=>load[m.id]=0);I.rows.forEach(r=>{if(load[r.who]!==undefined)load[r.who]+=impWeekly(r)});const mx=Math.max(60,...act.map(m=>Math.max(load[m.id],m.target||60)));
 let h=head('Review your import',`${plural(I.rows.length,'chore')}${I.rows.some(r=>r.subs.length)?` · ${plural(I.rows.reduce((t,r)=>t+r.subs.length,0),'step')}`:''} from ${esc(I.file)}`,'imp" data-id="close');
 if(I.warns.length)h+=`<div class="banner" style="align-items:flex-start">${icon('alert')}<div>${I.warns.slice(0,5).map(esc).join('<br>')}${I.warns.length>5?`<br>…and ${I.warns.length-5} more`:''}</div></div>`;
 if(Object.keys(I.map).length)h+=`<div class="card"><div class="sh" style="margin:0 0 8px"><h2 style="font-size:17px">Names in your file</h2></div>${Object.keys(I.map).map(n=>`<div class="toggle"><div><b>${esc(n)}</b><span>${plural(I.rows.filter(r=>r.src===n).length,'chore')}</span></div><select data-impmap="${esc(n)}"><option value="">Not matched yet</option>${act.map(m=>`<option value="${m.id}" ${I.map[n]===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></div>`).join('')}</div>`;
 h+=`<div class="card" style="margin-top:12px"><div class="sh" style="margin:0 0 6px"><h2 style="font-size:17px">Suggest a fair split</h2></div><p class="small" style="margin:0 0 10px">${missing.length?`${plural(missing.length,'chore')} ${missing.length===1?'has':'have'} nobody yet. `:''}Homebase can share chores out by each person’s weekly minutes target. It’s only a suggestion: change anything before you import, and it never changes chores later.</p>
  <div class="chips">${act.map(m=>`<button class="chip ${I.pool.includes(m.id)?'on':''}" data-a="imppool" data-id="${m.id}">${av(m)}${esc(m.name)}</button>`).join('')}</div>
  <div class="toggle"><div><b>Also rebalance chores that already have someone</b><span>Off keeps the names from your file</span></div><button class="sw ${I.rebalance?'on':''}" data-a="impreb" aria-pressed="${I.rebalance}"></button></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn pri" data-a="impsug">Suggest a split</button>${I.rows.some(r=>r.touched)?`<button class="btn" data-a="impsug" data-id="shuffle">Try another</button>`:''}</div></div>`;
 h+=`<div class="sh"><h2>Weekly minutes</h2><span class="meta">Against each person’s target</span></div><div class="card imp-load">${act.map(m=>`<div class="imp-l"><span>${av(m)}${esc(m.name)}</span><div class="bar"><i style="width:${load[m.id]/mx*100}%;background:${m.color}"></i><b style="left:${(m.target||60)/mx*100}%"></b></div><em class="${load[m.id]>(m.target||60)*1.15?'over':''}">${Math.round(load[m.id])}<small>/${m.target||60}</small></em></div>`).join('')}</div>`;
 h+=`<div class="sh"><h2>Chores</h2><span class="meta">${missing.length?`<b style="color:var(--late)">${missing.length} without a person</b>`:'Everyone has chores'}</span></div><div class="list">${I.rows.map(r=>{const m=mem(r.who),days=r.rule.k==='daily'?[0,1,2,3,4,5,6]:r.rule.d||[],fixed=r.rule.k==='monthly';
  return `<div class="bdrow ${!r.who||(!fixed&&!days.length)?'bad':''}" style="--c:${m?m.color:'var(--line)'}"><div class="bdname"><b>${esc(r.name)}</b><span class="small">${r.min} min · ${CATS[r.cat]||'Other'}${r.subs.length?` · ${plural(r.subs.length,'step')}`:''}${r.rule.k==='biweekly'?' · every other week':''}${fixed?` · ${ruleText(r.rule)}`:''}${r.autoDay?' · day suggested':''}</span></div>
  <div class="bdctl">${fixed?'':`<div class="bddays">${DS.map((d,i)=>`<button class="${days.includes(i)?'on':''}" data-a="impday" data-id="${r.key}" data-d="${i}" aria-pressed="${days.includes(i)}" aria-label="${DL[i]}">${d[0]}</button>`).join('')}</div>`}
  <select data-impwho="${r.key}" aria-label="Who does ${esc(r.name)}"><option value="">Nobody yet</option>${act.map(x=>`<option value="${x.id}" ${x.id===r.who?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="iconbtn" data-a="impdel" data-id="${r.key}" aria-label="Leave ${esc(r.name)} out">${icon('x')}</button></div></div>`}).join('')}</div>`;
 const cur=chores.filter(c=>c.status==='active').length,blocked=missing.length||noDay.length;
 h+=`<div class="bdbar imp-bar"><div class="seg"><button class="${I.mode==='add'?'on':''}" data-a="impmode" data-id="add">Add to current</button><button class="${I.mode==='replace'?'on':''}" data-a="impmode" data-id="replace">Replace current</button></div>
  <div class="seg"><button class="${I.from==='today'?'on':''}" data-a="impfrom" data-id="today">From today</button><button class="${I.from==='next'?'on':''}" data-a="impfrom" data-id="next">From next Monday</button></div>
  <span class="small">${blocked?`<b style="color:var(--late)">${missing.length?plural(missing.length,'chore')+' need a person':''}${missing.length&&noDay.length?' · ':''}${noDay.length?plural(noDay.length,'chore')+' need a day':''}</b>`:I.mode==='replace'&&cur?`Your ${plural(cur,'current chore')} will be archived (history is kept).`:`Ready to import ${plural(I.rows.length,'chore')}.`}</span>
  <button class="btn pri" data-a="impgo" ${blocked?'disabled':''}>Import ${I.rows.length}</button></div>`;
 return h}
Object.assign(A,{
 imp:d=>auth(adminOnly,()=>{if(d.id==='close'){state.imp=null;render();return}state.imp={};state.admin='chores';render();scrollTo(0,0)},'to import chores'),
 imptpl:()=>{const blob=new Blob([TEMPLATE_CSV],{type:'text/csv'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='homebase-chores-template.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('Template downloaded')},
 imppool:d=>{const p=state.imp.pool;state.imp.pool=p.includes(d.id)?p.filter(x=>x!==d.id):[...p,d.id];render()},
 impreb:()=>{state.imp.rebalance=!state.imp.rebalance;render()},
 impsug:d=>impSuggest(state.imp,d.id==='shuffle'),
 impday:d=>{const r=state.imp.rows.find(x=>x.key===d.id),i=+d.d;let days=r.rule.k==='daily'?[0,1,2,3,4,5,6]:[...(r.rule.d||[])];days=days.includes(i)?days.filter(x=>x!==i):[...days,i].sort();
  r.rule=days.length===7&&r.rule.k==='daily'?{k:'daily'}:r.rule.k==='biweekly'?{...r.rule,d:days}:{k:'weekly',d:days};r.autoDay=false;render()},
 impdel:d=>{const I=state.imp;I.rows=I.rows.filter(x=>x.key!==d.id);render()},
 impmode:d=>{state.imp.mode=d.id;render()},
 impfrom:d=>{state.imp.from=d.id;render()},
 impgo:async()=>{const I=state.imp;const chores_=I.rows.map(r=>({name:r.name,who:r.who,rule:r.rule,min:r.min,diff:r.diff,cat:r.cat,ins:r.ins,subs:r.subs}));
  const res=await act('chore_import',{chores:chores_,mode:I.mode,from:I.from});if(!res)return;
  state.imp=null;state.admin='chores';render();scrollTo(0,0);toast(`Imported ${plural(res.result.count,'chore')}. They’re on the schedule from ${relLow(res.result.from)==='today'?'today':longDay(res.result.from)}.`)},
});
document.addEventListener('change',e=>{const el=e.target,I=state.imp;if(!I)return;
 if(el.hasAttribute('data-impfile')){const f=el.files&&el.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{try{state.imp=impParse(rd.result,f.name);impMatch(state.imp);render();scrollTo(0,0)}catch(err){toast(esc(err.message))}};rd.onerror=()=>toast('Couldn’t read that file.');rd.readAsText(f);return}
 if(el.dataset.impmap!==undefined){I.map[el.dataset.impmap]=el.value;I.rows.forEach(r=>{if(r.src===el.dataset.impmap){r.who=el.value||null;r.touched=false}});impFillDays(I);render();return}
 if(el.dataset.impwho){const r=I.rows.find(x=>x.key===el.dataset.impwho);r.who=el.value||null;r.touched=true;impFillDays(I);render()}});
