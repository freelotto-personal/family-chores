/* The rewards store: things a kid is saving for.
   A parent pastes a product link (the app fills in the photo, name and price); kids can suggest one too.
   When their balance covers it, they redeem it: the price comes off their balance and a parent buys it outside the app.
   Kids never see the outbound link; only parents get "Buy it". We never take payments. */
let STORE=[],CASHQ=[];
const storeOn=()=>typeof rwOn==='function'&&rwOn()&&cfg().money;
const storeFor=id=>STORE.filter(x=>x.for===id);
const storeBal=id=>((rw&&rw.money&&rw.money[id])||{}).balance||0;
const stUsd=c=>'$'+(c/100).toFixed(2).replace(/\.00$/,'');
const stEmoji=()=>'🛍️';
const stImg=(it,cls='')=>it.img?`<img class="st-img ${cls}" src="${esc(it.img)}" alt="" loading="lazy" data-e="${stEmoji(it)}">`:`<span class="st-img st-ph ${cls}">${stEmoji(it)}</span>`;
// a photo that won't load becomes the emoji
document.addEventListener('error',e=>{const t=e.target;if(t&&t.matches&&t.matches('img.st-img')){const s=document.createElement('span');s.className=t.className+' st-ph';s.textContent=t.dataset.e||'🛍️';t.replaceWith(s)}},true);

/* parents: what needs doing (ideas to approve, redeemed things to buy) */
const storeQueue=()=>storeOn()&&state.me&&isAdmin(state.me)?STORE.filter(x=>x.status==='idea'||x.status==='redeemed'):[];

/* one item: photo, name, price, how close they are, and what can be done with it */
function stCard(it,id){const me=state.me,adm=me&&isAdmin(me),mine=me===it.for,bal=storeBal(it.for),m=mem(it.for),left=it.cents-bal,pct=Math.max(0,Math.min(100,bal/it.cents*100));
 const sub=[esc(it.site||''),`<b>${stUsd(it.cents)}</b>`].filter(Boolean).join(' · ');
 let body='',btns='';
 if(it.status==='active'){
  body=`<div class="st-bar"><i style="width:${pct}%;background:${m.color}"></i></div><div class="small">${left<=0?`<b class="st-ok">${mine?'You have':`${esc(m.name)} has`} enough!</b>`:`${stUsd(bal>0?bal:0)} saved · <b>${stUsd(left)} to go</b>`}</div>`;
  if(left<=0&&(mine||adm))btns+=`<button class="btn sm pri" data-a="storeredeem" data-id="${it.id}">${state.stSure===it.id?`Tap again to spend ${stUsd(it.cents)}`:'🛍️ Redeem'}</button>`;
  if(adm)btns+=`<button class="btn sm" data-a="storeedit" data-id="${it.id}">Edit</button>`}
 else if(it.status==='idea'){body=`<div class="small">${adm?`${esc(m.name)} wants to save for this`:'Waiting for a parent to say yes'}${it.why?` · “${esc(it.why)}”`:''}</div>`;
  btns=adm?`<button class="btn sm pri" data-a="storeok" data-id="${it.id}">Add it</button><button class="btn sm" data-a="storeedit" data-id="${it.id}">Change it first</button><button class="btn sm" data-a="storeno" data-id="${it.id}">Not now</button>`
   :mine?`<button class="btn sm" data-a="storeedit" data-id="${it.id}">Edit</button>`:''}
 else if(it.status==='redeemed'||it.status==='ordered'){const ord=it.status==='ordered';
  body=`<div class="small">${ord?`📦 Ordered ${md(it.ordered)}`:`🛍️ Redeemed ${md(it.redeemed)}`} · ${adm?(ord?'mark it delivered when it arrives':'your turn to buy it'):(ord?'on its way':'waiting for a parent to buy it')}</div>`;
  if(adm){btns=(it.url?`<a class="btn sm ${ord?'':'pri'}" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Buy it ↗</a>`:'')
   +(ord?`<button class="btn sm pri" data-a="storedone" data-id="${it.id}">Delivered</button>`:`<button class="btn sm" data-a="storeord" data-id="${it.id}">Mark ordered</button><button class="btn sm" data-a="storedone" data-id="${it.id}">Already have it</button>`)
   +`<button class="btn sm" data-a="storerefund" data-id="${it.id}">${state.stSure==='r'+it.id?`Tap again to refund ${stUsd(it.cents)}`:'Refund'}</button>`}}
 else if(it.status==='done')body=`<div class="small">🎉 Got it ${md(it.done)}</div>`;
 return `<div class="card st-card st-${it.status}" style="--c:${m.color}">${stImg(it)}<div class="st-body"><b class="st-name">${esc(it.name)}</b><span class="small">${sub}</span>${body}${btns?`<div class="gq">${btns}</div>`:''}</div></div>`}

/* the store on a kid's rewards page (theirs, or any kid's for parents) */
function storeSection(id){if(!storeOn()||!state.me)return'';const adm=isAdmin(state.me),mine=state.me===id;if(!adm&&!mine)return'';const m=mem(id);if(!m||m.role==='admin')return'';
 const L=storeFor(id),act=L.filter(x=>x.status==='active').sort((a,b)=>a.cents-b.cents),ideas=L.filter(x=>x.status==='idea'),out=L.filter(x=>x.status==='redeemed'||x.status==='ordered'),done=L.filter(x=>x.status==='done');
 const add=`<button class="link" data-a="storeadd" data-id="${id}">${icon('plus')}${adm?'Add':'I want something'}</button>`;
 let h=`<div class="sh"><h2>Saving for</h2>${add}</div>`;
 if(!L.length)return h+`<div class="card st-empty"><span class="st-img st-ph">🛍️</span><div><b>${mine?'Is there something you want?':`What is ${esc(m.name)} saving for?`}</b><p class="small">${mine?'Add it here (paste a link to it). A parent says yes, and you can watch your money get closer.':'Paste a product link. When the balance covers it, they redeem it and you buy it.'}</p><button class="btn sm pri" data-a="storeadd" data-id="${id}">${mine?'Add something':'Add to the store'}</button></div></div>`;
 return h+`<div class="st-list">${[...out,...act,...ideas].map(it=>stCard(it,id)).join('')}</div>${done.length?`<div class="small st-got">Got: ${done.slice(-4).map(x=>esc(x.name)).join(' · ')}</div>`:''}`}

/* a small "saving for" strip on the kid's own page: the thing they're closest to */
function storeStrip(id){if(!storeOn()||!state.me||(state.me!==id&&!isAdmin(state.me)))return'';const L=storeFor(id).filter(x=>x.status==='active');if(!L.length)return'';
 const bal=storeBal(id),it=L.slice().sort((a,b)=>(b.cents<=bal)-(a.cents<=bal)||a.cents-b.cents)[0],m=mem(id),pct=Math.max(0,Math.min(100,bal/it.cents*100));
 return `<button class="card st-strip" data-a="rwpage" data-id="${id}" style="--c:${m.color}">${stImg(it,'sm')}<span class="st-body"><span class="small">Saving for</span><b>${esc(it.name)}</b><span class="st-bar"><i style="width:${pct}%;background:${m.color}"></i></span></span><span class="st-left">${bal>=it.cents?'<b class="st-ok">Ready!</b>':`<b>${stUsd(it.cents-bal)}</b><small>to go</small>`}</span></button>`}

/* cashing out (when the family allows it): kids ask, a parent pays and hands it over */
const cashOn=()=>storeOn()&&cfg().cashout!==false;
function cashBtn(id){if(!cashOn()||state.me!==id||isAdmin(state.me))return'';const bal=storeBal(id),q=CASHQ.find(x=>x.for===id);
 if(q)return `<div class="st-cashq">💵 You asked to cash out <b>${stUsd(q.cents)}</b> · waiting for a parent</div>`;
 return bal>=100?`<button class="btn sm st-cashbtn" data-a="cashask">💵 Ask to cash out</button>`:''}
function cashCard(q){const m=mem(q.for),bal=storeBal(q.for);return `<div class="card st-card" style="--c:${m.color}"><span class="st-img st-ph">💵</span><div class="st-body"><b class="st-name">${esc(m.name)} wants to cash out ${stUsd(q.cents)}</b><span class="small">Balance ${stUsd(bal)} · asked ${md(q.at)}</span><div class="gq"><button class="btn sm pri" data-a="cashpay" data-id="${q.id}">Paid ${stUsd(q.cents)}</button><button class="btn sm" data-a="cashno" data-id="${q.id}">Not now</button></div><span class="small">Tap Paid once you’ve handed it over. It comes off their balance.</span></div></div>`}
const cashQueue=()=>cashOn()&&state.me&&isAdmin(state.me)?CASHQ:[];
function sCashAsk(){const s=state.sheet,bal=storeBal(state.me);
 return `<div class="shead"><h3 style="flex:1">Ask to cash out</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <p class="small" style="margin-top:0">You have <b>${stUsd(bal)}</b>. A parent gets your ask and pays you.</p>
 <div class="field"><label>How much?</label><div class="chips" style="flex-wrap:wrap">${[...new Set([500,1000,bal].filter(c=>c>=100&&c<=bal))].map(c=>`<button class="chip ${+s.cents===c?'on':''}" data-a="cashamt" data-id="${c}">${c===bal?`All of it (${stUsd(c)})`:stUsd(c)}</button>`).join('')}</div>
 <input style="margin-top:8px;max-width:150px" type="number" inputmode="decimal" min="1" step="0.01" data-cash="1" value="${s.cents?s.cents/100:''}" placeholder="Other amount"></div>
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="cashsend">Send to a parent</button></div>`}
/* add or change an item */
function sStoreAdd(){const s=state.sheet,d=s.d,adm=isAdmin(state.me),m=mem(d.for);
 return `<div class="shead"><h3 style="flex:1">${s.id?'Edit item':adm?`Add to ${esc(m.name)}’s store`:'Something I want'}</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <div class="field"><label for="st-url">Product link</label><div class="st-look"><input id="st-url" data-st="url" type="url" inputmode="url" value="${esc(d.url)}" placeholder="Paste the link from the store’s website"><button class="btn sm" data-a="stlook" ${s.looking?'disabled':''}>${s.looking?'Looking…':'Fill in'}</button></div>
   <span class="small">${s.looked===false?'Couldn’t read that page. Type the name and price below.':s.looked?'Filled in from the page. Check the price.':'We’ll fill in the photo, name and price. Some stores (like Amazon) don’t share them, so you may need to type them.'}</span></div>
   ${d.img&&adm?`<div class="st-prev">${`<img class="st-img" src="${esc(d.img)}" alt="" data-e="🛍️">`}</div>`:''}
   <div class="field"><label for="st-name">What is it?</label><input id="st-name" data-st="name" value="${esc(d.name)}" maxlength="80" placeholder="e.g. Gray zip-up sweatshirt"></div>
   <div class="field" style="max-width:160px"><label for="st-price">Price ($)</label><input id="st-price" data-st="dollars" type="number" inputmode="decimal" min="1" step="0.01" value="${esc(d.dollars)}" placeholder="45"></div>
 ${!adm?`<div class="field"><label for="st-why">Why do you want it? <span class="small">(optional)</span></label><input id="st-why" data-st="why" value="${esc(d.why||'')}" maxlength="140" placeholder="e.g. It’s for gym class"></div>`:''}
 ${s.id&&adm?`<button class="btn danger" style="margin-top:6px" data-a="stremove">${s.sure?'Tap again to remove it':'Remove from store'}</button>`:''}
 <div class="sfoot"><span style="flex:1"></span><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-a="stsave">${s.id?'Save':adm?'Add it':'Ask a parent'}</button></div>`}

Object.assign(A,{
 cashask:()=>{state.sheet={type:'cashask',enter:true,cents:storeBal(state.me)};renderLayer()},
 cashamt:d=>{state.sheet.cents=+d.id;renderLayer()},
 cashsend:async()=>{const c=Math.round(+state.sheet.cents);if(!(c>=100))return toast('Ask for at least $1');if(await act('store_cashreq',{cents:c})){state.sheet=null;render();toast('Sent! A parent will pay you.')}},
 cashpay:async d=>{if(await act('store_cashpay',{id:d.id}))toast('Recorded as paid')},
 cashno:async d=>{if(await act('store_cashno',{id:d.id}))toast('Okay, not now')},
 storeadd:d=>{const adm=isAdmin(state.me),who=adm?d.id:state.me;state.sheet={type:'store',enter:true,d:{for:who,kind:'item',url:'',name:'',dollars:'',img:'',site:'',why:''}};renderLayer()},
 storeedit:d=>{const it=STORE.find(x=>x.id===d.id);if(!it)return;
  state.sheet={type:'store',enter:true,id:it.id,d:{for:it.for,kind:'item',url:it.url||'',name:it.name,dollars:String(it.cents/100),img:'',imgKeep:true,site:it.site||'',why:it.why||''}};renderLayer()},
 stlook:async()=>{const s=state.sheet,d=s.d;if(!d.url.trim())return toast('Paste the product link first');s.looking=true;renderLayer();
  try{const r=await api('action',{type:'store_preview',url:d.url.trim()});const p=r.result||r;s.looking=false;
   if(p&&p.found){if(p.name)d.name=p.name;if(p.cents)d.dollars=String(p.cents/100);if(p.img){d.img=p.img;d.imgKeep=false}d.site=p.site||'';d.url=p.url||d.url;s.looked=true}else s.looked=false}
  catch(e){s.looking=false;s.looked=false;toast(esc(e.message))}renderLayer()},
 stsave:async()=>{const s=state.sheet,d=s.d,adm=isAdmin(state.me);
  const name=d.name.trim(),cents=Math.round(+d.dollars*100);
  if(!name)return toast('Give it a name');if(!(cents>=100))return toast('Enter a price of at least $1');
  const item={id:s.id,for:d.for,kind:'item',name,cents,url:d.url.trim()||null,site:d.site,why:d.why};
  if(!s.id||!d.imgKeep)item.img=d.img||null; // otherwise leave it out: the saved photo stays
  if(await act('store_save',{item})){state.sheet=null;render();toast(s.id?'Saved':adm?`Added to ${esc(mem(d.for).name)}’s store`:'Sent to a parent')}},
 stremove:async()=>{const s=state.sheet;if(!s.sure){s.sure=true;return renderLayer()}if(await act('store_remove',{id:s.id})){state.sheet=null;render();toast('Removed')}},
 storeredeem:async d=>{if(state.stSure!==d.id){state.stSure=d.id;render();renderLayer();setTimeout(()=>{if(state.stSure===d.id){state.stSure=null;render()}},5000);return}
  state.stSure=null;const it=STORE.find(x=>x.id===d.id);if(await act('store_redeem',{id:d.id})){toast(`🛍️ Redeemed ${esc(it.name)}! A parent will get it for you.`);if(typeof celebrate==='function')celebrate(mem(it.for).color)}},
 storeok:async d=>{if(await act('store_decide',{id:d.id,ok:true}))toast('Added to the store')},
 storeno:async d=>{if(await act('store_decide',{id:d.id,ok:false}))toast('Okay, not now')},
 storeord:async d=>{if(await act('store_ordered',{id:d.id}))toast('Marked ordered')},
 storedone:async d=>{if(await act('store_done',{id:d.id}))toast('🎉 Marked delivered')},
 storerefund:async d=>{const k='r'+d.id;if(state.stSure!==k){state.stSure=k;render();setTimeout(()=>{if(state.stSure===k){state.stSure=null;render()}},5000);return}state.stSure=null;if(await act('store_cancel',{id:d.id}))toast('Refunded to their balance')},
});
document.addEventListener('input',e=>{const el=e.target,s=state.sheet;if(s&&s.type==='cashask'&&el.dataset&&el.dataset.cash){s.cents=Math.round(+el.value*100);return}if(!s||s.type!=='store'||!el.dataset||!el.dataset.st)return;s.d[el.dataset.st]=el.value;if(el.dataset.st==='url'){s.looked=undefined}});
// pasting a product link fills it in right away
document.addEventListener('paste',e=>{const el=e.target,s=state.sheet;if(!s||s.type!=='store'||!el.dataset||el.dataset.st!=='url')return;setTimeout(()=>{s.d.url=el.value;if(/^https?:\/\//.test(el.value.trim()))A.stlook()},30)});
