/* Homebase: push notifications on this phone (More › Notifications).
   Each person turns them on for their own phone and picks what buzzes. On iPhone this only works once Homebase
   is on the Home Screen (iOS 16.4+), and the permission prompt must come from a tap. Tapping a notification opens the right screen. */
let PUSH=null,pushSub;
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const keyBytes=k=>{const s=atob(k.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((k.length+3)%4));return Uint8Array.from(s,c=>c.charCodeAt(0))};
async function pushRefresh(){if(!pushSupported())return;try{const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription();if((s&&s.endpoint)!==(pushSub&&pushSub.endpoint)||pushSub===undefined){pushSub=s;render()}}catch{}}
function pushCard(){if(!state.me||!PUSH||!PUSH.key)return'';const me=mem(state.me),mine=pushSub&&(PUSH.eps||[]).includes(pushSub.endpoint);
 let st,btn='';
 if(!pushSupported())st=isIOS()&&!standalone()?`To get notifications on this iPhone, add Homebase to your Home Screen first (Share › <b>Add to Home Screen</b>), then open it from there.`:'This browser can’t show notifications.';
 else if(Notification.permission==='denied')st=`Notifications are blocked for Homebase on this phone. Turn them on in your phone’s Settings › Notifications › Homebase, then come back.`;
 else if(mine){st=`<b>On for this phone.</b> ${esc(me.name)} gets a buzz for the things below.`;btn=`<button class="btn sm" data-a="pushtest">Send a test</button><button class="btn sm" data-a="pushoff">Turn off</button>`}
 else if(pushSub){const other=true;st=`This phone gets someone else’s notifications. Switch them to ${esc(me.name)}?`;btn=`<button class="btn sm pri" data-a="pushon">Use for ${esc(me.name)}</button>`}
 else{st=`Get a buzz on this phone${me.role==='admin'?' when something needs you':' for reminders, rewards and goals'}. Nothing is sent between 8:30 pm and 7 am.`;btn=`<button class="btn sm pri" data-a="pushon">${icon('bell')}Turn on</button>`}
 const cats=PUSH.cats||[],pf=PUSH.prefs||{};
 return `<div class="card pushcard"><div class="pc-top"><span class="pc-ic">${icon('bell')}</span><div><b>Notifications on this phone</b><p class="small">${st}</p>${btn?`<div class="pc-btns">${btn}</div>`:''}</div></div>
 ${mine?`<details class="pc-prefs" ${state.pushOpen?'open':''}><summary data-a="pushprefsopen">What buzzes</summary>${cats.map(([k,t,d])=>`<div class="toggle"><div><b>${t}</b>${d?`<span>${d}</span>`:''}</div><button class="sw ${pf[k]?'on':''}" data-a="pushpref" data-id="${k}" aria-pressed="${!!pf[k]}" aria-label="${t}"></button></div>`).join('')}</details>`:''}</div>`}
/* where a tapped notification goes */
function goLink(link){link=String(link||'');
 if(link.startsWith('occ:')&&occs[link.slice(4)])return A.open({id:link.slice(4)});
 if(link.startsWith('goal:')&&typeof A.goalnote==='function')return A.goalnote({id:link.slice(5)});
 if(link==='admin')return A.atab({id:'overview'});
 if(link==='rewards'&&A.rwpage)return A.rwpage({id:state.me});
 if(link==='achievements'){state.tab='achievements';state.achFor=null;return render()}
 if(link==='mine'){state.tab='mine';state.member=null;render();return scrollTo(0,0)}
 state.tab='notifications';render()}
Object.assign(A,{
 pushon:async()=>{try{
   const perm=await Notification.requestPermission();if(perm!=='granted'){render();return toast('Notifications weren’t allowed. You can change that in your phone’s Settings.')}
   const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
   const want=keyBytes(PUSH.key);if(s&&s.options&&s.options.applicationServerKey&&new Uint8Array(s.options.applicationServerKey).join()!==want.join()){await s.unsubscribe();s=null}
   if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:want});
   if(await act('push_sub',{sub:s.toJSON(),ua:navigator.userAgent.slice(0,120)})){pushSub=s;render();toast('Notifications are on for this phone 🎉')}
  }catch(e){toast('Couldn’t turn on notifications. '+esc(e.message||''))}},
 pushoff:async()=>{try{const s=pushSub;if(s){await act('push_unsub',{endpoint:s.endpoint});await s.unsubscribe()}pushSub=null;render();toast('Notifications are off for this phone')}catch{toast('Couldn’t turn them off. Try again.')}},
 pushtest:async()=>{const r=await act('push_test',{});if(r)toast(r.result&&r.result.sent?'Sent. It should arrive in a few seconds.':'Nothing was sent. Try turning notifications off and on again.')},
 pushpref:async d=>{state.pushOpen=true;await act('push_prefs',{prefs:{[d.id]:!(PUSH.prefs||{})[d.id]}})},
 pushprefsopen:()=>{state.pushOpen=!state.pushOpen},
});
/* tapping a notification: the app opens at /?go=link, or (if already open) the service worker tells us */
(()=>{const go=new URLSearchParams(location.search).get('go');if(go!==null){history.replaceState(null,'',location.pathname);let n=0;const t=setInterval(()=>{if(state.boot==='ready'||++n>40){clearInterval(t);if(state.boot==='ready')goLink(go)}},250)}
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='go')goLink(e.data.link)})})();
/* the app icon shows how many notifications are unread (where the phone supports it) */
function pushBadge(){try{if(!('setAppBadge' in navigator)||!state.me)return;const n=myNotes().filter(x=>x.unread).length;n?navigator.setAppBadge(n):navigator.clearAppBadge()}catch{}}
