/* Homebase: push notifications on this phone (More › Notifications).
   Each person turns them on for their own phone and picks what they're notified about. On iPhone this only works once Homebase
   is on the Home Screen (iOS 16.4+), and the permission prompt must come from a tap. Tapping a notification opens the right screen. */
let PUSH=null,pushSub;
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const keyBytes=k=>{const s=atob(k.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((k.length+3)%4));return Uint8Array.from(s,c=>c.charCodeAt(0))};
async function pushRefresh(){if(!pushSupported())return;try{const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription();if((s&&s.endpoint)!==(pushSub&&pushSub.endpoint)||pushSub===undefined){pushSub=s;render()}}catch{}}
/* Notification settings live in their own sheet (gear on the Notifications page), so the page is just the notifications.
   They're per person and per phone, so kids reach theirs too. */
const pushMine=()=>pushSub&&PUSH&&(PUSH.eps||[]).includes(pushSub.endpoint);
function pushStatus(){const me=mem(state.me),mine=pushMine();let st,btn='';
 if(!pushSupported())st=isIOS()&&!standalone()?`To get phone alerts on this iPhone, add Homebase to your Home Screen first (Share › <b>Add to Home Screen</b>), then open it from there.`:'This browser can’t show phone alerts.';
 else if(Notification.permission==='denied')st=`Phone alerts are blocked for Homebase on this phone. Turn them on in your phone’s Settings › Notifications › Homebase, then come back.`;
 else if(mine){st=`<b>Phone alerts are on.</b> ${esc(me.name)} gets an alert on this phone for the things below.`;btn=`<button class="btn sm" data-a="pushtest">Send a test</button><button class="btn sm" data-a="pushoff">Turn off</button>`}
 else if(pushSub){st=`This phone gets someone else’s phone alerts. Switch them to ${esc(me.name)}?`;btn=`<button class="btn sm pri" data-a="pushon">Use for ${esc(me.name)}</button>`}
 else{st=`Get phone alerts${me.role==='admin'?' when something needs you':' for reminders, rewards and goals'}. Nothing is sent between 8:30 pm and 7 am.`;btn=`<button class="btn sm pri" data-a="pushon">${icon('bell')}Turn on</button>`}
 return {st,btn,mine}}
function sPushSettings(){if(!state.me||!PUSH||!PUSH.key)return'';const {st,btn,mine}=pushStatus(),cats=PUSH.cats||[],pf=PUSH.prefs||{};
 return `<div class="shead"><h3 style="flex:1">Phone alerts</h3><button class="iconbtn x" data-a="close" aria-label="Close">${icon('x')}</button></div>
 <p class="small" style="margin:0 0 14px">Everything always shows here in the app. Phone alerts also pop up on your lock screen when something happens, even when Homebase is closed.</p>
 <div class="card pushcard"><div class="pc-top"><span class="pc-ic">${icon('bell')}</span><div><b>This phone</b><p class="small">${st}</p>${btn?`<div class="pc-btns">${btn}</div>`:''}</div></div></div>
 ${mine&&cats.length?`<div class="sh"><h2>Send phone alerts for</h2></div><div class="card" style="padding:4px 14px">${cats.map(([k,t,d])=>`<div class="toggle"><div><b>${t}</b>${d?`<span>${d}</span>`:''}</div><button class="sw ${pf[k]?'on':''}" data-a="pushpref" data-id="${k}" aria-pressed="${!!pf[k]}" aria-label="${t}"></button></div>`).join('')}</div>`:''}`}
/* one slim row at the top of the page opens the settings: "Turn on notifications…" until this phone is set up, then "Notifications are on · Settings" */
const pushGear=()=>'';
function pushNudge(){if(!state.me||!PUSH||!PUSH.key)return'';
 const label=pushMine()?`Phone alerts are on · <b>Settings</b>`:pushSupported()&&Notification.permission==='denied'?`Phone alerts are blocked · <b>How to fix</b>`:`Get phone alerts on your lock screen · <b>Set up</b>`;
 return `<button class="addrow pushnudge" data-a="pushsettings">${icon('bell')}${label}</button>`}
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
   const perm=await Notification.requestPermission();if(perm!=='granted'){render();return toast('Phone alerts weren’t allowed. You can change that in your phone’s Settings.')}
   const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
   const want=keyBytes(PUSH.key);if(s&&s.options&&s.options.applicationServerKey&&new Uint8Array(s.options.applicationServerKey).join()!==want.join()){await s.unsubscribe();s=null}
   if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:want});
   if(await act('push_sub',{sub:s.toJSON(),ua:navigator.userAgent.slice(0,120)})){pushSub=s;render();renderLayer();toast('Phone alerts are on 🎉')}
  }catch(e){toast('Couldn’t turn on phone alerts. '+esc(e.message||''))}},
 pushoff:async()=>{try{const s=pushSub;if(s){await act('push_unsub',{endpoint:s.endpoint});await s.unsubscribe()}pushSub=null;render();renderLayer();toast('Phone alerts are off for this phone')}catch{toast('Couldn’t turn them off. Try again.')}},
 pushtest:async()=>{const r=await act('push_test',{});if(r)toast(r.result&&r.result.sent?'Sent. It should arrive in a few seconds.':'Nothing was sent. Try turning notifications off and on again.')},
 pushpref:async d=>{if(await act('push_prefs',{prefs:{[d.id]:!(PUSH.prefs||{})[d.id]}}))renderLayer()},
 pushsettings:()=>{state.sheet={type:'pushset',enter:true};renderLayer()},
});
/* tapping a notification: the app opens at /?go=link, or (if already open) the service worker tells us */
(()=>{const go=new URLSearchParams(location.search).get('go');if(go!==null){history.replaceState(null,'',location.pathname);let n=0;const t=setInterval(()=>{if(state.boot==='ready'||++n>40){clearInterval(t);if(state.boot==='ready')goLink(go)}},250)}
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='go')goLink(e.data.link)})})();
/* the app icon shows how many notifications are unread (where the phone supports it) */
function pushBadge(){try{if(!('setAppBadge' in navigator)||!state.me)return;const n=myNotes().filter(x=>x.unread).length;n?navigator.setAppBadge(n):navigator.clearAppBadge()}catch{}}
