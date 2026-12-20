// One projection for field paint, chart, navigation and the keyboard drawer.
// Actions below are requests. Only the next accepted sim tick can start work.
import {boat,escort} from './campaign-common.js'
import {crossing56,towShortcut} from './relief56.js'
import {missionView} from './campaign.js'
import {siteOf,bankGuide,formats,closing} from './atlas.js'
import {D} from './sim.js'
import {$,esc,time,icon,clamp} from './ui.js'
import {cue} from './sound.js'
const mapped=o=>Number.isFinite(o?.x)&&Number.isFinite(o?.y)
const amber='#ffce8a'
// The first workshop can finish well before the call opens. Show both
// choices without following the wagon into fog or pre-empting a live job.
function firstWorkshop(v,p){
 const t=v.tick,load=v.cargo[0]
 if(t<3000||t>=4140||v.job||v.score.some(Boolean)||load?.p===p)return
 const caller=v.state.groups.some(g=>g.losses)?' Keep a caller at a landing for 07:00.':''
 if(t<3300){
  v.headline='Huda leaves the fork'
  v.detail='Meet her there or select a North patrol. Move sends fighters and available air cover to the exit.'+caller
  v.focus=2;v.due=3300
 }else if(load){
  v.headline='Escort the workshop'
  v.detail='Follow Huda or block North. Ground fighters need three seconds alone within 4½ tiles. Crossfire wrecks the load.'+caller
  v.focus=2;v.due=4140
 }else if(v.signals.some(z=>z.site===2&&z.tick===3300&&z.type==='warn')&&
          !v.signals.some(z=>z.site===2&&z.tick>=3300&&z.type==='fail')){
  v.headline='Scout the north road'
  v.detail='Workshop out of sight. Send a patrol to the fork or the north exit. Follow when you see it.'+caller
  v.focus=3;v.due=4140
 }
}
export function project(b){
 const {s,p}=b,prev=b.observation
 // Commands execute on the next step. A room may have already released
 // more steps than we have drawn. Never promise a network arrival time.
 const released=b.net&&s.campaign?.theatre===0?Math.max(s.tick,b.net.targetTick()):s.tick
 if(prev?.s===s&&prev.tick===s.tick&&prev.p===p&&prev.released===released)return prev.view
 const view=missionView(s,p)
 if(s.series>=7)crossing56(view)
 if(s.series>=8&&view?.theatre===4&&view.job?.action==='reverse'){
  const spur=view.state.direction===1?'Siding':'Pit spur'
  view.job.label=spur+' · Turning'
  view.headline=spur+' · Turn in progress'
  view.detail='The line still leads to the '+spur.toLowerCase()+'. Stay in place. A hit or a move interrupts the turn.'
 }
 if(s.series>=5&&view?.format==='expedition'&&view.theatre===0&&!s.campaign.practice)firstWorkshop(view,p)
 if(view?.theatre===0&&!b.review)for(const a of view.actions){
  if(a.action==='call'&&released>=4320)a.reason='Call window closed at 07:12.'
  if(released>=2999&&['register','relay','clear'].includes(a.action))a.reason='Too late to change the 05:00 register.'
 }
 b.observation={s,p,tick:s.tick,released,view}
 return view
}
export function projectTerrain(b){
 const map=b.bridgeView,v=project(b)
 if(!map||!v||v.theatre<0)return
 // Public route changes invalidate the chart's navigation cache. No hidden
 // cargo, ownership or unit lists are passed to the route preview.
 if(!map.campaign||map.campaign.state.raised!==v.state.raised)map.geom++
 map.campaign={format:v.format,theatre:v.theatre,truce:v.truce,state:v.state}
 if(v.theatre===6&&map.entities.some(o=>o.bridgeIndex===1))map.entities=map.entities.filter(o=>o.bridgeIndex!==1)
}
const actionKey=a=>[a.action,a.site,a.choice].join('-')
const loc=(v,i)=>v.landmarks[i]?.name||v.name
const mobile=b=>b.selected.filter(u=>u.p===b.p&&!D[u.type].building&&!u.embarked&&u.hp>0)
const order=(k,label,cls='',extra='')=>'<button data-work="'+k+'" class="'+cls+'" '+extra+'>'+label+'</button>'
const section=(h,t)=>'<p><b>'+esc(h)+'</b> '+esc(t)+'</p>'
const label=(node,v)=>{if(node.textContent!==v)node.textContent=v}
const left=t=>(Math.max(0,t)/10).toFixed(1)+'s'
const code=i=>String(i+1).padStart(2,'0')
const find=(b,id)=>b.s.entities.find(e=>e.id===id&&e.p===b.p&&e.hp>0)
const sign=(v,i)=>v.theatre===0?['W','E','Y','N','Ⅲ'][i]:v.format==='grand'?'AB'[i]:code(i)
const title=v=>v.theatre>=0?v.title:formats[v.format]
function pin(b,v,i,o){
 // The thumb controls occupy the starboard edge. Keep both berth flags
 // against the inner crane posts on narrow displays.
 const z=b.cam.z
 const dx=b.w<450&&v.theatre===0&&i<2?(i?-.95:.95)*48*z:0
 return {dx,dy:-Math.max(16,o.r*26*z)}
}
const term=(v,b)=>v.job?left(v.job.end-b.s.tick):v.due?time(v.due):''
const headline=v=>v.job?.label||v.headline
// Receipt of the order says nothing about distance. Keep the original
// signal in the simulation and in the recording's dispatch markers.
const radioText=(b,z)=>b.s.series>=5&&z.type==='order'&&z.text==='Escort attached · stay within sight of the load'?
 'Escort ordered · stay close to the load':z.text
const onRoad=v=>v.theatre===0&&(v.focus===2||v.focus===3)
const riverPrompt=(b,v)=>b.practice?.river&&v.state.pulse?
 (b.p===2?(v.score[2]?'Workshop delivered':'Workshop delayed'):v.forecast.find(text=>text.startsWith(b.p?'East ·':'West ·'))):null
const role=(v,i)=>v.theatre===7||v.theatre===8&&i>=2||v.theatre===6&&i>=3?'ship':
 v.theatre===3&&i===0?'Engineer':'patrol'
function point(b,v,i){
 const u=b.dispatchUI
 if(!mapped(v.landmarks[i]))return
 u.mark=i;u.markUntil=b.s.tick+85
 b.focus(v.landmarks[i])
 b.pulse(v.landmarks[i],amber)
}
function close(b,returnFocus=true){
 const u=b.dispatchUI
 if(!u?.open||u.intro)return
 u.open=false;u.shell.hidden=true;u.strip.setAttribute('aria-expanded','false')
 if(returnFocus)u.strip.focus({preventScroll:true})
}
export function openMission(b,i){
 const u=b.dispatchUI,v=project(b)
 if(!u||!v||b.blocked||b.me.dead&&!b.review||b.chartOpen||b.cameraMode||b.ordersOpen||b.arsenal?.open)return
 if(u.open)return close(b)
 b.cancelGesture();b.introInterrupted=true
 u.site=i??v.focus??0;u.page='orders';u.selected=null;u.open=true;u.shell.hidden=false
 u.strip.setAttribute('aria-expanded','true')
 $('help').hidden=true;$('speedMenu').hidden=true
 refresh(b,v,true)
}
export function missionTap(b,pt){
 if(!b.dispatchUI||b.selected.length||b.cameraMode||b.mode)return false
 const v=project(b)
 const z=b.cam.z
 const i=v.landmarks.findIndex((q,i)=>{
  if(!mapped(q))return false
  const {dx,dy}=pin(b,v,i,q)
  return Math.hypot(pt.x-q.x,pt.y-q.y)<Math.max(1.1,.56/z)||
    Math.hypot((pt.x-q.x)*48*z-dx,(pt.y-q.y)*32*z-dy)<(b.touchInput?22:15)
 })
 if(i<0)return false
 openMission(b,i)
 return true
}
function selectAction(b,a){
 const u=b.dispatchUI,free=a.ids
 const picked=mobile(b).filter(e=>free.includes(e.id)).map(e=>e.id)
 const spare=a.action==='escort'?free.filter(id=>!find(b,id)?.watch):free
 u.selected=actionKey(a);u.site=a.site;u.page='crew'
 u.ids=(picked.length?picked:spare.length>=a.min?spare:free).slice(0,a.max)
 u.hasCrew=!!u.ids.length;u.title=a.label
}
function send(b,a,ids){
 const ui=b.dispatchUI
 if(!a||a.reason||ids.length<a.min||ids.length>a.max||ids.some(id=>!a.ids.includes(id))||a.action!=='cancel'&&ui.pending>b.s.tick)return
 const cmd={cmd:'mission',action:a.action,site:a.site,choice:a.choice,ids:ids.slice()}
 if(!b.send(cmd)){ui.notice.textContent='Waiting for the room to accept orders.';return}
 ui.pending=b.s.tick+(b.net?4:1)
 ui.selected=null;ui.page='orders'
 cue('click')
 close(b)
 b.notify(a.label+' · order sent',amber)
}
function pickEscort(b,at,type,north=false){
 // Selecting a crew never moves it, assigns it or reveals the route.
 const v=project(b)
 const landings=north?v.landmarks.slice(0,2):[]
 const idle=b.own().filter(e=>e.hp>0&&D[e.type].speed&&!e.embarked&&!e.mission&&e.id!==b.me.tech?.field?.unit&&
  (!north||!e.watch&&!e.target&&!e.post&&!e.action86&&e.order!=='escort'&&!e.passengers?.length&&e.id!==v.state.relay&&
   !landings.some(q=>Math.hypot(q.x-e.x,q.y-e.y)<=q.r)))
 const channel=b.s.series>=7&&v.theatre===6
 const candidates=idle.filter(e=>channel&&type==='ship'?boat(e)||e.type==='marine':
  channel&&type==='patrol'&&v.state.raised?escort(e)&&!e.passengers?.length:
  type==='ship'?D[e.type].domain==='sea'||e.type==='landing':type==='Engineer'?e.type==='engineer':
  D[e.type].damage&&!e.passengers?.length&&!D[e.type].capacity&&D[e.type].domain!=='air'&&D[e.type].domain!=='sea')
 const distance=e=>Math.hypot(e.x-at.x,e.y-at.y)
 const officer=b.s.chronicle?.[b.p]?.id
 const nearest=(a,b)=>Number(a.id===officer)-Number(b.id===officer)||distance(a)-distance(b)||a.id-b.id
 candidates.sort(nearest)
 // Leave the opposite cape staffed. A single available unit is enough to
 // make a useful post and keep the remaining troops free for the channel.
 const workers=v.theatre===0&&b.s.tick<3000&&candidates.some(e=>e.id!==officer)?candidates.filter(e=>e.id!==officer):candidates
 const spare=v.theatre===8?workers.filter(e=>!v.landmarks.slice(0,2).some(o=>o!==at&&Math.hypot(o.x-e.x,o.y-e.y)<=o.r)):workers
 if(workers.length){
  const pool=spare.length?spare:workers
  const free=pool.filter(e=>!e.watch)
  const group=(free.length?free:pool).slice(0,type==='patrol'&&v.theatre!==8?3:1)
  if(north)group.push(...idle.filter(e=>D[e.type].domain==='air'&&D[e.type].damage).sort(nearest).slice(0,3))
  b.select(group)
 }else if(north)b.notify('No spare fighters. Select a patrol manually to leave a post.')
 else if(channel)b.notify(type==='ship'?'Select an available vessel or Marine.':'Select an available ground fighter.')
 else b.notify(type==='ship'?'Build a Landing Craft at a Dock.':type==='Engineer'?'Train an Engineer in the Barracks.':'Train a ground fighter in the Barracks.')
 return !!candidates.length
}
function act(b,key){
 const u=b.dispatchUI,v=project(b)
 if(!u.open||b.blocked||!v)return
 const [what,arg]=key.split(':'),i=Number(arg)
 const a=v.actions.find(o=>actionKey(o)===u.selected)
 if(what==='begin'){
  u.intro=false
  if(b.p===2){u.site=2;u.page='orders'}else{
   const call=v.actions.find(q=>q.action==='call'&&q.site===b.p)
   if(call)selectAction(b,call)
  }
  b.speed=1;$('tempo').textContent='1×'
 }else if(what==='close')return u.intro?b.pause():close(b)
 else if(what==='danger'||what==='core'){
  close(b);$(what==='core'?'alarmJump':'astraWarning').click();return
 }else if(what==='page'){
  u.page=arg;u.selected=null
 }else if(what==='site')u.site=i
 else if(what==='look'){
  if(v.theatre===7&&v.state.listen&&u.site===0){
   // Fit the ring only on an explicit Look. The usual zoom limits
   // still apply on a narrow field without an active Satellite.
   const fit=Math.min((b.w-22)/96,(b.h-130)/64)/v.state.listen
   if(fit>0&&fit<b.cam.z)b.zoom(fit/b.cam.z)
  }
  close(b);point(b,v,u.site);return
 }else if(b.review||b.me.dead||b.s.winner!=null)return
 else if(what==='hitch'){
  const crew=towShortcut(b,v)
  if(crew&&key===crew.key)return send(b,crew.a,[crew.id])
  u.notice.textContent='Crew changed. Review the latest tow order.'
  return refresh(b,v,true)
 }else if(what==='miner'){
  const miners=b.own().filter(u=>u.type==='miner'&&u.hp>0&&!u.embarked)
  close(b)
  if(!miners.length){b.action('tab:1');b.notify('Train a Harvester at a Refinery.');return}
  const target=miners[(miners.findIndex(x=>x.id===u.miner)+1)%miners.length]
  u.miner=target.id;b.select([target]);b.focus(target);return
 }else if(what==='army'){
  close(b);b.action('army');return
 }else if(what==='north'){
  if(!northOption(b,v))return
  if(!pickEscort(b,v.landmarks[3],'patrol',true))return close(b)
  u.site=3
 }else if(what==='pick'){
  if(!mapped(v.landmarks[u.site]))return
  if(!pickEscort(b,v.landmarks[u.site],role(v,u.site)))return close(b)
 }else if(what==='home'){
  // A player can still manually sail for a nearer dock. A landing craft
  // can return over dry ground. Surface ships need a harbour.
  const ship=find(b,u.ids[0])
  if(!a?.ids.includes(ship?.id)||ship.type!=='landing')return
  const {x,y}=b.s.starts[b.p]
  close(b);b.select([ship]);b.order({x,y},'move',false,'mission');b.focus(ship);return
 }else if(what==='send'){
  if(!mobile(b).length||!mapped(v.landmarks[u.site]))return
  const {x,y}=v.landmarks[u.site]
  close(b);point(b,v,u.site);b.order({x,y},'move',false,'mission')
  return
 }else if(what==='stop'){
  close(b);b.action('stop');return
 }else if(what==='focus'){
  const first=find(b,u.ids[0])
  if(first){close(b);b.focus(first);b.pulse(first,b.color)}
  return
 }else if(what==='choose'){
  const choice=v.actions.find(x=>actionKey(x)===arg)
  if(!choice)return
  if(choice.action==='cancel')return send(b,choice,[])
  selectAction(b,choice)
 }else if(what==='unit'&&a&&a.ids.includes(i)){
  u.ids=u.ids.filter(id=>a.ids.includes(id))
  if(u.ids.includes(i))u.ids=u.ids.filter(id=>id!==i)
  else if(a.max===1)u.ids=[i]
  else if(u.ids.length<a.max)u.ids.push(i)
  else return
  return refresh(b,v,false)
 }else if(what==='issue'&&a&&arg===actionKey(a)&&u.title===a.label){
  return send(b,a,u.ids)
 }
 refresh(b,v,true)
}
const northOption=(b,v)=>b.s.series>=5&&!b.review&&v.format==='expedition'&&onRoad(v)&&
 v.tick>=3000&&!v.job&&v.cargo[0]?.p!==b.p&&mapped(v.landmarks[3])
function travel(b,v,u){
 if(!v.landmarks.length)return !b.review&&v.format==='blitz'?
  '<div class="moveRow">'+order('miner','Find Harvester')+order('army','Select army')+'</div><p>Cycle your Harvesters and check their loads. Use Guard to post a patrol on an exposed route.</p>':''
 const q=v.landmarks[u.site]||v.landmarks[0],chosen=mobile(b)
 const pins=v.landmarks.map((o,i)=>order('site:'+i,'<i>'+sign(v,i)+'</i>'+esc(o.name),'','aria-pressed="'+(u.site===i)+'"')).join('')
 if(!mapped(q))return '<div class="markList">'+pins+'</div><p>Scout this site or wait for the public signal at 06:00.</p>'
 const north=northOption(b,v)
 const note=q.visible?'In sight':'No live sight'
 const air=north&&u.site===3?chosen.filter(e=>D[e.type].domain==='air').length:0
 const kind=role(v,u.site)
 const moves=b.review?'':(chosen.length?
   order('send',(b.route?'Queue':'Move')+' '+chosen.length,'ready')+order('stop','Stop'):'')+
   order('pick','Select '+(b.s.series>=7&&v.theatre===6&&kind==='ship'?'sea escort':kind))
 return '<div class="markList">'+pins+(north?order('north','Select North patrol'):'')+'</div>'+
  '<div class="moveRow">'+order('look',icon('aim',16)+'Look')+moves+'</div>'+
  '<p class="movement">'+esc(q.name)+' · '+note+' · '+(q.r||4)+' tile radius'+
  (air?' · '+(chosen.length-air)+' ground + '+air+' air':chosen.length?' · '+esc(D[chosen[0].type].name)+(chosen.length>1?' +'+(chosen.length-1):''):'')+'</p>'
}
function team(b,v,u){
 const a=v.actions.find(o=>actionKey(o)===u.selected)
 if(!a||u.title!==a.label)return '<p>This order has closed. Check the latest dispatch.</p>'+order('page:orders','Back to orders')
 const eligible=a.ids.filter(id=>find(b,id))
 if(eligible.length&&u.ids.length===0&&!u.hasCrew)u.ids=eligible.slice(0,a.max)
 if(eligible.length)u.hasCrew=true
 const lost=u.ids.some(id=>!eligible.includes(id))
 const reason=a.reason||(lost?'Crew changed. Check their positions.':u.ids.length<a.min?'Choose '+a.min+' eligible crew.':'')
 const crew=eligible.map(id=>{
  const e=find(b,id)
  const member=u.ids.includes(id)
  return order('unit:'+id,esc(D[e.type].name)+' '+id,'','aria-pressed="'+member+'"'+(!member&&a.max>1&&u.ids.length>=a.max?' disabled':''))
 }).join('')
 const issue=order('issue:'+actionKey(a),esc(a.label)+(a.duration?' · '+a.duration/10+'s':''),'ready',reason||u.pending>b.s.tick?'disabled':'')
 const where=v.theatre===0&&a.action==='escort'?'Workshop · north road':loc(v,a.site)
 return '<div class="choiceHeading">'+order('page:orders','‹ Orders')+'<b>'+esc(where)+'</b></div>'+
  '<p>'+esc(a.detail)+'</p>'+
  (a.action==='call'?'<p>Order must arrive between 07:00 and 07:12. '+(b.net?'Send early to allow for room delay. ':'')+'A shove can break the call. The pulse is at 07:30.</p>':'')+
  (a.action==='register'?'<p>Fighters or Engineers on dry ground only. Officers, passengers and crews already listed cannot join.</p>':'')+
  (reason?'<p class="hold">'+esc(reason)+'</p>':'')+
  (eligible.length?'<p class="eligibility">Crew · '+u.ids.filter(id=>eligible.includes(id)).length+' of '+a.max+' chosen</p><div class="crewList">'+crew+'</div>':'')+
  '<div class="moveRow">'+issue+(u.ids.length&&!lost?order('focus','Locate'):'')+'</div>'+
  (a.action==='transmit'&&!lost&&find(b,u.ids[0])?.type==='landing'?order('home','Take the log home · 2 points'):'')+
  (reason&&v.landmarks.length?travel(b,v,u):'')
}
function rehearsalCard(b,v){
 const road=b.p===2
 return '<h3>'+(road?'Take the road':loc(v,b.p)+' · Bring them back')+'</h3><p>'+
  (road?'A workshop leaves the fork at 07:00. Follow it with your escort while the other crews are watching the lamps. The load needs three seconds alone with you.':
   'Your patrol is down. Your escort and caller are in place. Start an eight-second call between 07:00 and 07:12, then hold the landing. The other army may come back too.')+
  '</p><p>Practice begins at 06:54. The pulse checks both banks at 07:30. Your saves and journal stay unchanged.</p>'+order('begin','Begin rehearsal','ready')
}
function notes(v){
 return v.forecast.map(s=>'<p>'+esc(s)+'</p>').join('')
}
function body(b,v,u){
 if(u.intro)return rehearsalCard(b,v)
 const site=siteOf(v)
 if(u.page==='crew')return team(b,v,u)
 if(u.page==='report'){
  return '<h3>Your forecast</h3>'+(notes(v)||'<p>'+esc(v.objective)+'</p>')+
   (v.findings.length?'<h3>Evidence</h3>'+v.findings.map(o=>section(o.title,o.text)).join(''):'')+
   (v.signals.length?'<h3>Radio</h3>'+v.signals.slice().reverse().map(o=>section(time(o.tick),radioText(b,o))).join(''):'')
 }
 if(u.page==='guide'){
  return '<h3>'+esc(site?.crew||formats[v.format])+'</h3><p>'+esc(v.objective)+'</p><p>'+closing+'</p>'+
   (v.theatre===0?bankGuide.map(([h,t])=>section(h,t)).join(''):site?'<p>'+esc(site.summary)+'</p>':'')+
   '<p>Look centres a landmark. Select a patrol here or on the field. Move gives the selected units a destination. Stop them on arrival if the crew needs a steady hand.</p>'
 }
 const offers=v.actions.slice()
 const shortcut=towShortcut(b,v)
 const hitch=shortcut?'<div class="moveRow">'+order(shortcut.key,esc(shortcut.label),'ready')+'</div>':''
 const escort=b.s.series>=7&&v.theatre===6&&v.cargo.length
 const urgency=v.priority||(escort?'escort':null)
 if(urgency)offers.sort((a,b)=>Number(b.action===urgency)-Number(a.action===urgency))
 const road=onRoad(v)&&v.cargo.length>0
 if(road)offers.sort((a,b)=>Number(b.action==='escort')-Number(a.action==='escort'))
 const orders=b.review?'':offers.map(a=>{
  const note=a.reason||a.detail
  return order('choose:'+actionKey(a),'<span>'+esc(a.label)+'</span><small>'+esc(note)+'</small>',a.reason?'unmet':a.action==='cancel'?'release':'choice')
 }).join('')
 const preview=v.theatre===0&&!v.job?v.forecast.slice(0,v.state.groups.length||1).map(t=>'<p>'+esc(t)+'</p>').join(''):''
 const first=v.job||urgency||b.practice?.river||road||v.theatre===0&&offers.some(a=>a.action==='call'&&!a.reason)
 return '<p class="intent">'+esc(v.job?'Hold position. A hit, a move or a shove interrupts the work.':v.detail)+'</p>'+hitch+
  (first?'<div class="requests">'+orders+'</div>':'')+
  (preview?'<div class="forecast">'+preview+'</div>':'')+
  travel(b,v,u)+(!first?'<div class="requests">'+orders+'</div>':'')+
  '<p class="purpose">'+esc(v.objective)+'</p>'
}
function refresh(b,v,changed=false){
 const u=b.dispatchUI
 if(!u.open)return
 if(b.blocked||b.cameraMode||b.chartOpen||b.ordersOpen||b.arsenal?.open||!b.review&&(b.me.dead||b.s.winner!=null)){
  close(b,false);return
 }
 const warning=$('astraWarning'),alarm=$('alarmJump')
 for(const [el,control] of [[warning,u.alert],[alarm,u.alarm]]){
  control.hidden=el.hidden
  if(!el.hidden)label(control,el===alarm?$('alarmText').textContent:el.textContent)
 }
 label(u.head,title(v)+' · '+time(b.s.tick))
 label(u.line,headline(v)+(v.due?' · '+term(v,b):''))
 u.tabs.hidden=u.intro
 u.close.setAttribute('aria-label',u.intro?'Leave rehearsal':'Close mission')
 for(const el of u.tabs.children)el.setAttribute('aria-pressed',String(el.dataset.work==='page:'+u.page))
 // Elimination is public in the roster, even when that Core was never
 // scouted. Keep the seat's points without disclosing a position or HP.
 const score=v.score.map((n,i)=>'<span style="--side:'+b.col(i)+'">'+(i===b.p?'You':'Seat '+(i+1))+
  ' <b>'+esc(n)+'</b>'+(b.s.players[i].dead?' <i>Out</i>':'')+'</span>').join('')+
  (b.s.players.some(pl=>pl.dead)?'<small>Only armies with a Core can win.</small>':'')
 if(u.lastScore!==score){u.lastScore=score;u.score.innerHTML=score}
 const markup=body(b,v,u)
 // While a finger rests on an order keep that physical target in place.
 // Every click still validates the visible verb, crew and tick above.
 if(changed||!u.held&&markup!==u.lastMarkup){
  const old=document.activeElement,had=u.sheet.contains(old),key=old?.dataset?.work
  u.lastMarkup=markup
  const y=changed?0:u.sheet.scrollTop
  u.sheet.innerHTML=markup
  const el=changed?(u.intro?u.sheet.querySelector('[data-work=begin]'):u.sheet):had&&key?Array.from(u.sheet.querySelectorAll('button')).find(e=>e.dataset.work===key&&!e.disabled)||u.sheet:null
  el?.focus({preventScroll:true})
  u.sheet.scrollTop=y
 }
}
export function installMission(b){
 const v=project(b)
 if(!v)return
 const game=$('game')
 const strip=document.createElement('button')
 strip.id='missionStrip';strip.setAttribute('aria-expanded','false');strip.setAttribute('aria-controls','dispatchPanel')
 strip.setAttribute('aria-keyshortcuts','J')
 strip.classList.toggle('rehearsal',!!b.practice?.river)
 strip.innerHTML='<b><i></i><em></em></b><span class="missionCall"></span><strong></strong><kbd>J</kbd>'+icon('menu',17)
 const standings=document.createElement('span')
 standings.className='standings'
 standings.setAttribute('aria-hidden','true')
 standings.innerHTML=v.score.map((_,p)=>'<span style="--side:'+b.col(p)+'"><small></small><em></em><i></i></span>').join('')
 strip.appendChild(standings)
 const shell=document.createElement('div')
 shell.id='missionShell';shell.hidden=true
 shell.innerHTML=`<section id="dispatchPanel" role="dialog" aria-modal="true" aria-labelledby="missionTitle">
  <header><div><small id="missionTitle"></small><b id="nextTask"></b></div>${order('close',icon('close'),'','aria-label="Close mission"')}</header>
  <div class="missionWarnings">${order('danger','','','hidden')}${order('core','','','hidden')}</div>
  <div id="missionScore"></div>
  <div class="missionTabs">${order('page:orders','Orders')}${order('page:report','Forecast')}${order('page:guide','Briefing')}</div>
  <div tabindex="-1" id="missionBody"></div>
 </section>`
 const notice=document.createElement('div')
 notice.id='missionStatus';notice.className='commandReader';notice.setAttribute('role','status');notice.setAttribute('aria-atomic','true')
 const cancel=document.createElement('button')
 cancel.id='missionCancel';cancel.hidden=true;cancel.textContent='Cancel'
 cancel.onclick=()=>{
  const next=project(b),action=next.actions.find(a=>a.action==='cancel')
  if(!b.blocked&&action&&cancel.dataset.job===next.job?.start+'-'+next.job?.action)send(b,action,[])
 }
 game.append(strip,cancel,shell,notice)
 const u=b.dispatchUI={open:false,intro:false,shell,strip,standings,notice,head:$('missionTitle'),line:$('nextTask'),sheet:$('missionBody'),
  alarm:shell.querySelector('[data-work=core]'),alert:shell.querySelector('[data-work=danger]'),tabs:shell.querySelector('.missionTabs'),
  cancel,close:shell.querySelector('[data-work=close]'),score:$('missionScore'),pending:0}
 strip.onclick=()=>openMission(b)
 shell.addEventListener('pointerdown',e=>{
  u.backdrop=e.target===shell
  if(e.target.closest('button'))u.held=e.pointerId
 })
 for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{if(u.held===e.pointerId)u.held=null},{capture:true,signal:b.ctrl.signal})
 window.addEventListener('blur',()=>{u.held=null},{signal:b.ctrl.signal})
 shell.onclick=e=>{
  // A press on a command released outside the panel also fires a click
  // on the common ancestor. Leave the pending choice in place.
  if(e.target===shell)return u.backdrop?close(b):undefined
  const btn=e.target.closest('button[data-work]')
  if(btn&&!btn.disabled)act(b,btn.dataset.work)
 }
 window.addEventListener('keydown',e=>{
  if(!u.open||b.blocked)return
  e.stopImmediatePropagation()
  const k=e.key.toLowerCase()
  if(k==='escape'||k==='j'){
   e.preventDefault()
   if(!e.repeat){if(u.intro){if(k==='escape')b.pause()}else close(b)}
  }else if(k==='tab'){
   const options=[...shell.querySelectorAll('button:not(:disabled)')].filter(el=>el.offsetWidth)
   const i=options.indexOf(document.activeElement)
   e.preventDefault()
   options[i<0&&e.shiftKey?options.length-1:(i+(e.shiftKey?-1:1)+options.length)%options.length]?.focus()
  }
 },{capture:true,signal:b.ctrl.signal})
}
export function dispatchHUD(b){
 const u=b.dispatchUI
 if(!u)return
 const v=project(b),t=b.s.tick
 if(!v)return
 const {strip}=u
 strip.hidden=b.me.dead&&!b.review
 const peace=v.truce>t
 const result=riverPrompt(b,v),prompt=result||headline(v),deadline=result?'':term(v,b)
 label(strip.children[0].firstChild,time(t))
 label(strip.children[0].lastChild,peace?'Truce '+time(Math.ceil((v.truce-t)/10)*10):title(v))
 label(strip.children[1],prompt)
 u.cancel.hidden=strip.hidden||b.review||!v.job
 if(!u.cancel.hidden){
  u.cancel.dataset.job=v.job.start+'-'+v.job.action
  u.cancel.setAttribute('aria-label','Cancel '+v.job.label)
 }
 strip.classList.toggle('working',!u.cancel.hidden)
 if(v.job)strip.style.setProperty('--progress',clamp((t-v.job.start)/(v.job.end-v.job.start),0,1)*100+'%')
 label(strip.children[2],deadline)
 strip.classList.toggle('imminent',v.due>0&&v.due-t<=120)
 // Public mission scores only. Grand already projects ticks into seconds.
 // Keep seat order even as the lead changes, including in replay.
 const scored=!peace&&v.score.some(Boolean),timed=v.format==='grand'
 const hasOut=scored&&b.s.players.some(pl=>pl.dead)
 strip.classList.toggle('scored',scored)
 strip.classList.toggle('hasOut',hasOut)
 let scores=''
 if(scored){
  for(const [i,n] of v.score.entries()){
   const seat='Seat '+(i+1),self=i===b.p,cell=u.standings?.children[i],out=b.s.players[i].dead
   if(cell){
    // Grand can show three five-character times. Keep the tenths place
    // through whole seconds to avoid shifting the row on every tick.
    label(cell.firstChild,self?'You':(timed||hasOut)&&b.w<=390?'S'+(i+1):seat)
    label(cell.children[1],timed?n.toFixed(1):String(n))
    label(cell.lastChild,out?'Out':'')
   }
   scores+=' · '+seat+(self?' (you)':'')+' '+n+(timed?'s':'')+(out?' (out, Core lost)':'')
  }
 }
 const full=title(v)+' · '+time(t)+' · '+prompt+(deadline?' · '+deadline:'')+scores+' · Mission orders'
 if(strip.title!==full){strip.title=full;strip.setAttribute('aria-label',full)}
 if(peace)u.peace=true
 else if(u.peace){u.peace=false;b.notify('Ceasefire over · weapons live',amber)}
 // Coalesce the public departure and the player's tow prompt into one
 // live-region write when a crew is already waiting at the shelter.
 let announce='',towReady=false
 if(u.phase!==prompt){u.phase=prompt;announce=u.phase}
 if(v.priority==='tow'&&!b.review&&!b.blocked&&!b.net?.catchingUp){
  const slot=Math.floor((t-3000)/900)
  if(slot!==u.towSlot){
   u.towSlot=slot
   if(!b.coreWarning)cue('radio')
   towReady=true
  }
 }
 const signal=v.signals.at(-1)
 if(signal&&signal.id!==u.signal){
  const previous=u.signal||0
  u.signal=signal.id
  if(!b.review&&!b.blocked&&!b.net?.catchingUp&&t-signal.tick<4){
   if(!result){
    // Phones show a single alert. Keep the call or delivery audible and
    // visible when a discovery or the 07:00 departure shares its tick.
    const fresh=v.theatre===0?v.signals.filter(z=>z.id>previous&&t-z.tick<4):[signal]
    const main=fresh.findLast(z=>['arm','fail','score','call'].includes(z.type))||
     fresh.findLast(z=>z.type==='warn'&&z.site===(onRoad(v)?2:4))||signal
    const text=radioText(b,main)
    announce=text
    b.notify(text,main.type==='fail'?'#ffb292':amber)
   }
  }
 }
 if(towReady)announce=(announce&&announce!==prompt?announce+'. ':'')+'Tow available. Open Mission and hitch the heater before the tractor leaves.'
 if(announce)u.notice.textContent=announce
 refresh(b,v)
}
export function runRiver(b){
 const v=project(b),i=b.p===2?2:b.p
 b.cam.z=clamp(Math.min(b.w/900,b.h/640),.35,1.25)
 b.focus(v.landmarks[b.p===2?2:4])
 b.dispatchUI.intro=true;b.speed=0
 b.callbacks.afterStep=(s)=>{
  if(s.tick>=b.practice.end||b.me.dead||s.winner!=null)b.practice.score={done:true}
 }
 openMission(b,i)
}
// Known locations only. These small survey flags never encode local
// occupancy. Live machinery and its people were already painted under fog.
export function fieldMarks(c,b,within){
 const u=b.dispatchUI
 if(!u||b.cameraMode)return
 const v=project(b),z=b.cam.z
 if(v.format==='grand')return
 c.save();c.textAlign='center';c.textBaseline='middle'
 if(v.theatre===7&&v.state.listen){
  const o=v.landmarks[0],r=v.state.listen
  if(within(o,48*r+60/z)){
   c.save();c.translate(o.x*48,o.y*32)
   c.beginPath();c.ellipse(0,0,48*r,32*r,0,0,2*Math.PI)
   c.strokeStyle='#8ce6e6eb';c.lineWidth=1.5/z;c.setLineDash([8/z,5/z]);c.stroke()
   c.translate(0,-32*r);c.scale(1/z,1/z)
   c.font='bold 11px Code, monospace'
   const name='Nao · '+r+' tiles',w=c.measureText(name).width+12
   c.fillStyle='#10161cec';c.fillRect(-w/2,-9,w,18)
   c.fillStyle='#9aeeee';c.fillText(name,0,0)
   c.restore()
  }
 }
 for(const [i,o] of v.landmarks.entries()){
  if(!mapped(o)||!within(o))continue
  const active=u.mark===i&&u.markUntil>b.s.tick
  c.save();c.translate(o.x*48,o.y*32)
  if(active||u.open&&u.site===i){
   c.beginPath();c.ellipse(0,0,48*o.r,32*o.r,0,0,2*Math.PI)
   c.strokeStyle='#ffda92cd';c.lineWidth=1.6/z;c.setLineDash([5/z,5/z]);c.stroke();c.setLineDash([])
  }
  const {dx,dy}=pin(b,v,i,o)
  c.scale(1/z,1/z);c.translate(dx,dy)
  const note=active?o.name:sign(v,i)
  c.font='bold 12px Code, monospace'
  const w=c.measureText(note).width+12
  c.fillStyle='#10161cec';c.fillRect(-w/2,-10,w,20)
  c.fillStyle=amber;c.fillRect(-w/2,9,w,1);c.fillText(note,0,0)
  c.restore()
 }
 c.restore()
}
export function mapMarks(c,b,sx,sy,scale,mini){
 if(!b.dispatchUI)return
 const v=project(b)
 if(v.format==='grand')return
 const r=(mini?6:10)*Math.sqrt(scale)
 c.save()
 if(v.route.length){
  c.beginPath();for(const o of v.route)c.lineTo(o.x*sx,o.y*sy)
  c.strokeStyle='#ffcd88cc';c.lineWidth=r*.25;c.setLineDash([r,r*.65]);c.stroke();c.setLineDash([])
 }
 c.font='bold '+Math.round(r*1.46)+'px Code,monospace';c.textAlign='center';c.textBaseline='middle'
 for(const [i,o] of v.landmarks.entries()){
  if(!mapped(o))continue
  const x=o.x*sx,y=o.y*sy
  c.fillStyle='#121417';c.fillRect(x-r*1.25,y-r,r*2.5,r*2)
  c.fillStyle=amber;c.fillText(sign(v,i),x,y)
 }
 for(const o of v.cargo){
  c.beginPath();c.arc(o.x*sx,o.y*sy,r*.85,0,2*Math.PI)
  c.fillStyle=o.p<0?amber:b.col(o.p);c.fill();c.strokeStyle='#15171b';c.lineWidth=r*.24;c.stroke()
 }
 c.restore()
}
