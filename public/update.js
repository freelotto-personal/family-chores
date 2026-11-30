/* Homebase: refresh itself after an update, without closing the app.
   Each deploy stamps /version.json. The app checks it when it comes back on screen and about once a minute while open.
   When it changes, the app reloads, but never mid-tap: it waits until no sheet or editor is open and nobody is typing.
   If someone stays busy, a small "Update ready" bar lets them refresh when they like. The current screen is kept. */
(()=>{let base=null,pending=false,bar=null;
 const busy=()=>!!(state.sheet||state.editor||state.board||state.imp||state.pin)||['INPUT','TEXTAREA','SELECT'].includes((document.activeElement||{}).tagName);
 let going=false;
 const reload=()=>{if(going)return;going=true;try{sessionStorage.setItem('hb-where',JSON.stringify({tab:state.tab,member:state.member,admin:state.admin,achFor:state.achFor,y:scrollY}))}catch{}
  if(bar){bar.querySelector('span').textContent='Refreshing…';bar.querySelector('button').classList.add('working')}
  // never wait long on the service worker (iPhone can stall here); reload either way, then force a fresh load if that didn't take
  const go=()=>{location.reload();setTimeout(()=>location.replace('/?r='+Date.now()),2500)};
  let done=false;const once=()=>{if(!done){done=true;go()}};setTimeout(once,800);
  try{navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{}).finally(once):once()}catch{once()}};
 const showBar=()=>{if(bar)return;bar=document.createElement('div');bar.className='updbar';bar.innerHTML='<span>Homebase was updated</span><button type="button">Refresh</button>';const btn=bar.querySelector('button');btn.addEventListener('click',reload);btn.addEventListener('touchend',e=>{e.preventDefault();reload()});document.body.appendChild(bar)};
 const tryNow=()=>{if(!pending)return;if(busy())showBar();else reload()};
 async function check(){if(document.visibilityState!=='visible')return;try{const r=await fetch('/version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;
  if(base===null){base=v;return}if(v&&v!==base&&v!=='dev'){pending=true;tryNow()}}catch{}}
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
 addEventListener('focus',check);
 setInterval(check,60000);
 setInterval(()=>{if(pending&&!busy())reload()},3000); // once the sheet closes or typing stops
 // after an update reload, put the person back where they were
 let n=0;const back=setInterval(()=>{if(typeof state==='undefined'||++n>40){clearInterval(back);return}if(state.boot!=='ready')return;clearInterval(back);check();
  try{const w=JSON.parse(sessionStorage.getItem('hb-where')||'null');sessionStorage.removeItem('hb-where');if(w&&w.tab){Object.assign(state,{tab:w.tab,member:w.member||null,admin:w.admin||state.admin,achFor:w.achFor||null});render();setTimeout(()=>scrollTo(0,w.y||0),50)}}catch{}},250);
})();
