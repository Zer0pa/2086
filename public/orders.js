// Selection and route editing stay with the player. A committed trip emits the
// same deterministic movement orders used by a shift-click, a replay and a room.
import {front58} from './aftermath58.js'
import {$,icon,esc,clamp} from './ui.js'
import * as sim from './sim.js'
import {bridgesFor} from './world.js'
import {cue} from './sound.js'
import {feedback} from './controls.js'
const {D}=sim
const mobile=e=>!D[e.type].building&&e.hp>0&&!e.embarked
const deployable=b=>b.own().filter(mobile)
const units=b=>b.selected.filter(e=>e.p===b.p&&mobile(e))
const party61=b=>units(b).filter(u=>D[u.type].infantry&&!u.mission&&u.order!=='escort'&&b.me.tech?.field?.unit!==u.id)
const visible=(b,e)=>{const a=b.screen(e);return a.x>=0&&a.x<b.w&&a.y>=0&&a.y<b.h}
export const tacticalModes=['silent61','cover61','addOne','defend','waypoints','capture','fortify','garrison']
export const launchOrders='<button id="dispatch" data-c="dispatch" aria-haspopup="dialog" aria-keyshortcuts="O" title="Orders · three-finger tap or O">'+icon('aim',16)+'Orders</button>'
export const panel='<div id="orderScreen" hidden><section class="orderPanel" role="dialog" aria-modal="true" aria-labelledby="orderTitle"></section></div>'
const row=(key,text,ic,count='')=>'<button data-c="orders:'+key+'">'+icon(ic,18)+'<span>'+esc(text)+'</span>'+(count===''?'':'<b>'+count+'</b>')+'</button>'
const section=(title,content)=>content?'<div class="orderSection"><strong>'+esc(title)+'</strong><div>'+content+'</div></div>':''
function contents(b){
 const own=deployable(b),active=units(b)
 const combat=active.some(e=>D[e.type].damage)
 const infantry=active.some(e=>D[e.type].infantry)
 const squad=b.s.series>=12&&front58(b.s)?party61(b):[]
 const engineer=active.some(e=>e.type==='engineer')
 const ready=until=>until>b.s.tick?Math.ceil((until-b.s.tick)/10)+'s':''
 const types=[...new Set(active.map(u=>u.type))]
 let title='Orders',main=''
 if(active.length){
  const type=types.includes(b.orderType)?b.orderType:types[0]
  b.orderType=type
  const match=own.filter(e=>e.type===type)
  title=types.length===1?D[type].name+' × '+active.length:active.length+' units'
  const tabs=types.length>1?'<div class="orderTypes">'+types.map(k=>'<button data-c="orders:type:'+k+'" aria-pressed="'+(type===k)+'">'+esc(D[k].name)+'</button>').join('')+'</div>':''
  main=tabs+section('Select · '+D[type].name,
   row('all','All of type','units',match.length)+row('view','In view','full',match.filter(e=>visible(b,e)).length)+
   row('addOne','Add one','plus')+row('assign','New squad','multi'))
  if(squad.length)main+=section('Withdraw · '+(squad.length>8?'first 8':squad.length)+' infantry',
   row('silent61','Silent withdrawal','exit')+row('cover61','Covering fire','aim')+
   '<button data-c="orders:screen61" style="grid-column:1/-1" aria-pressed="'+String(b.screen61!==false)+'">'+icon('clock',18)+
   '<span>Use Smoke if ready</span><b>'+(b.screen61===false?'Off':'On')+'</b></button>')
  main+=section('Orders',
   (combat?row('defend','Guard','base'):'')+row('waypoints','Waypoints','flag')+
   (b.s.series>=8&&b.s.initiative>=2&&b.s.campaign?.format==='standard'&&active.some(u=>D[u.type].infantry&&D[u.type].damage)?row('takeCover','Take cover · up to 8','base'):'')+
   (infantry&&front58(b.s)?row('smoke58',squad.length>1?(squad.length>8?'Smoke · first 8':'Smoke · squad hold fire'):b.s.series>=10?'Smoke · hold fire':'Smoke screen','clock',ready(b.me.smokeUntil58)):'')+
   (engineer&&front58(b.s)?row('dig58','Dig in · 75','repair',ready(b.me.digUntil58)):'')+
   (infantry&&b.s.urban?row('garrison','Garrison','units'):'')+
   (b.s.astra&&active.some(u=>u.type==='artillery')?row('hold','Hold shot','aim')+row('late','Late Salvo','clock'):'')+
   (engineer?row('fortify','Fortify','repair')+row('capture','Capture','aim'):'')+
   (active.some(e=>e.passengers?.length)?row('unload','Unload','exit'):'')+
   row('move','Move','solo')+(combat?row('attack','Attack','aim'):'')+row('stop','Stop','stop')+row('clear','Deselect','close'))
 }else{
  const e=b.selected[0]
  if(e?.p===b.p&&e.type==='block'&&e.passengers?.length){
   title=e.district||D[e.type].name
   main+=section('City block',row('unload','Evacuate','exit',e.passengers.length)+row('unitFocus','Centre','aim'))
  }
  const armed=own.filter(e=>D[e.type].damage)
  main+=section('Select forces',row('army','Army','units',armed.length)+row('screen','Army in view','full',armed.filter(e=>visible(b,e)).length))
  const types=[...new Set(own.map(u=>u.type))]
  main+=section('Select by type',types.map(t=>row('pick:'+t,D[t].name,'solo',own.filter(u=>u.type===t).length)).join(''))
 }
 const squads=Object.keys(b.groups).filter(k=>/^[1-9]$/.test(k)).map(k=>{
  const n=own.filter(u=>b.groups[k].includes(u.id)).length
  return n?row('recall:'+k,'Squad '+k,'multi',n):''
 }).join('')
 if(b.dispatchUI)main=section('Field orders',row('mission','Mission · J','flag')+row('research','Research','book'))+main
 else if(b.s.astra)main+=section('Development',row('research','Research','book'))
 main+=section('Recall',squads)
 return '<div class="orderHeading"><div><small>TACTICAL COMMAND</small><strong id="orderTitle">'+esc(title)+'</strong></div><button aria-label="Close orders" data-c="orders:close">'+icon('close')+'</button></div><div class="orderList">'+main+'</div>'
}
export function showOrders(b){
 if(b.blocked||b.me.dead||b.cameraMode||b.chartOpen||b.arsenal?.open||b.review||b.s.winner!=null)return
 b.cancelGesture()
 b.introInterrupted=true
 b.ordersOpen=true
 b.orderType=null
 const overlay=$('orderScreen')
 overlay.firstElementChild.innerHTML=contents(b)
 overlay.hidden=false
 overlay.onclick=e=>{if(e.target===overlay)closeOrders(b)}
 overlay.firstElementChild.querySelector('button')?.focus({preventScroll:true})
 feedback(b,15)
}
export function closeOrders(b){
 if(!b.ordersOpen)return
 b.ordersOpen=false
 const overlay=$('orderScreen')
 overlay.hidden=true
 overlay.firstElementChild.replaceChildren()
 $('dispatch')?.focus({preventScroll:true})
}
export function menuKey(b,e){
 if(!b.ordersOpen)return
 if(e.key==='Escape'||e.key.toLowerCase()==='o'){e.preventDefault();closeOrders(b)}
 else if(e.key==='Tab'){
  const buttons=[...$('orderScreen').querySelectorAll('button')],index=buttons.indexOf(document.activeElement)
  e.preventDefault();buttons[(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
 }
 // In particular don't let V launch the full chart under this panel.
 e.stopImmediatePropagation()
}
export function chooseOrder(b,action){
 const [,key,arg]=action.split(':')
 if(key==='screen61'){
  b.screen61=b.screen61===false
  const toggle=$('orderScreen').querySelector('[data-c="orders:screen61"]')
  toggle?.setAttribute('aria-pressed',String(b.screen61))
  if(toggle)toggle.querySelector('b').textContent=b.screen61?'On':'Off'
  return
 }
 if(key==='type'){
  b.orderType=arg
  const panel=$('orderScreen').firstElementChild
  panel.innerHTML=contents(b)
  panel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
  return
 }
 closeOrders(b)
 if(key==='close'||b.me.dead||b.s.winner!=null)return
 if(key==='smoke58'||key==='dig58'){
  if(key==='smoke58'&&b.s.series>=12&&front58(b.s)){
   const team=party61(b).slice(0,8)
   if(team.length)b.send({cmd:key,id:team[0].id,...(team.length>1?{ids:team.map(u=>u.id)}:{})})
   else b.error('Select available infantry.')
   return
  }
  const u=units(b).find(e=>key==='dig58'?e.type==='engineer':D[e.type].infantry)
  if(u)b.send({cmd:key,id:u.id})
  return
 }
 if(key==='takeCover'){
  const ids=units(b).filter(u=>D[u.type].infantry&&D[u.type].damage).slice(0,8).map(u=>u.id)
  if(ids.length)b.send({cmd:'takeCover',ids})
  return
 }
 const all=deployable(b)
 if(['view','all','screen','pick','army'].includes(key)){
  const wanted=key==='pick'?arg:b.orderType
  const list=all.filter(e=>(key==='screen'||key==='army'?!!D[e.type].damage:e.type===wanted)&&
    (key!=='screen'&&key!=='view'||visible(b,e)))
  if(!list.length)return b.error(key==='view'||key==='screen'?'No matching units in view.':'No units available.')
  b.select(list)
  if(key==='pick'&&!list.some(e=>visible(b,e)))b.focus(list[0])
  return
 }
 if(key==='recall'){b.recall(arg);return}
 if(key==='research'||key==='mission'){b.action(key);return}
 if(key==='unitFocus'||key==='unload'){if(b.selected.length)b.action(key);return}
 if(!units(b).length)return b.error('Select a unit to issue orders.')
 if(key==='addOne'){
  b.addType=b.orderType
  if(!all.some(e=>e.type===b.addType&&!b.selected.includes(e)))return b.error('All units of this type are already selected.')
 }
 if(tacticalModes.includes(key)){
  if(key==='waypoints')b.wayPlan=[]
  b.route=false;b.prevSig=''
  b.setMode(key);b.selectionHUD();feedback(b)
  return
 }
 b.action(key)
}
export function tacticalLabel(b,m){
 if(m==='cover61'||m==='silent61')return (m==='cover61'?'One covers':'Hold fire')+' · '+(b.screen61===false?'no Smoke':'Smoke if ready')+' · choose exit'
 if(m==='addOne')return 'Choose one more '+D[b.addType].name
 if(m==='defend')return 'Guard ground or a friendly building'
 if(m==='garrison')return 'Choose an open or friendly city block'
 if(m==='fortify')return 'Choose a friendly building to fortify'
 if(m==='capture')return 'Choose a rival building or ground unit'
}
export function planBar(b){
 const count=b.wayPlan.length
 return '<span aria-live="polite">'+(count?'Waypoints '+count+' / 8':'Tap a waypoint')+'</span>'+
 '<button data-c="undoPoint" '+(count?'':'disabled')+'>Undo</button><button data-c="goRoute" '+(count?'':'disabled')+'>Go</button>'+
 '<button data-c="cancel" aria-label="Cancel route">'+icon('close',16)+'</button>'
}
// A route through unscouted ground is a request to explore, not a terrain probe.
// Use last observed decks, never the live simulation, when evaluating a
// route between visible points. Keep unknown crossings open for exploration
// in both domains. The actual simulation still enforces land and sea.
export function knownRouteMap(b,sea=false){
 if(!b.s.legacy86||!b.shroud)return b.s
 const chart=b.bridgeView
 if(!chart)return {map:b.s.map,geom:0,entities:sea?[]:bridgesFor(b.s.map).map((_,bridgeIndex)=>({type:'bridge',bridgeIndex,hp:1}))}
 if(!sea)return chart
 if(!chart.channels||chart.channels.geom!==chart.geom){
  chart.channels={map:chart.map,geom:chart.geom,entities:chart.entities.filter(e=>e.known)}
  if(chart.campaign)chart.channels.campaign=chart.campaign
 }
 return chart.channels
}
const canReach=(b,e,to)=>b.shroud&&!b.canInspect(to)||
 (D[e.type].domain==='sea'?sim.seaPassage(knownRouteMap(b,true),e,to):sim.landPassage(knownRouteMap(b),e,to))
const canTravel=(b,plan)=>units(b).filter(e=>plan.every(pt=>canReach(b,e,pt)))
function planStep(b,pt){
 if(b.wayPlan.length>=8)return b.error('Eight stops planned. Choose Go or Undo.')
 const point={x:clamp(pt.x,.64,b.side-.64),y:clamp(pt.y,.64,b.side-.64)}
 const list=canTravel(b,[...b.wayPlan,point])
 if(!list.length)return b.error('No single unit can reach every stop. Choose another point.')
 b.wayPlan.push(point)
 b.pulse(point,'#efb16a')
 if(list.length!==units(b).length)b.notify(list.length+' units can follow this route')
 b.setMode('waypoints');b.prevMap=null;feedback(b)
}
export function launchRoute(b,key){
 if(b.mode!=='waypoints'||!b.wayPlan?.length||b.review||b.me.dead)return
 if(key==='undoPoint'){b.wayPlan.pop();b.setMode('waypoints');b.prevMap=null;return}
 if(!b.canIssue())return
 const ids=canTravel(b,b.wayPlan).map(v=>v.id)
 if(!ids.length)return b.error('Route no longer accessible. Change the last point.')
 if(b.net?._orders?.length+b.wayPlan.length>96)return b.error('Waiting for earlier orders to reach the room.')
 for(const [i,pt] of b.wayPlan.entries()){
  if(!b.send({cmd:'move',ids,...pt,...(i?{append:true}:{})})){
   if(i){b.error('Connection interrupted after stop '+i);b.setMode('')}
   return
  }
 }
 b.notify(ids.length+' moving · '+b.wayPlan.length+(b.wayPlan.length===1?' waypoint':' waypoints'))
 b.setMode('');cue('move',0,b.me.faction)
}
function issue(b,cmd,ids,pt,target){
 if(!b.send({cmd,ids,...(target?{target:target.id}:{}),...(cmd==='defend'?{x:pt.x,y:pt.y}:{})}))return
 b.pulse(pt,b.color);cue(cmd==='capture'?'captureOrder':cmd);b.route=false;b.setMode('');b.prevSig=''
 const text={defend:'Guarding '+(target?D[target.type].name:'area'),capture:'Capture ordered',fortify:'Fortification ordered',garrison:'Garrison ordered'}
 b.notify(text[cmd]+' · '+ids.length)
}
export function canTarget(b,mode,e,sel=b.selected){
 switch(mode){
 case 'addOne':return e.p===b.p&&e.type===b.addType&&!sel.includes(e)
 case 'defend':return e.p===b.p&&D[e.type].building
 case 'capture':return sel.some(v=>v.p===b.p&&v.type==='engineer'&&sim.canCapture(b.s,v,e))
 case 'fortify':return sel.some(v=>v.p===b.p&&v.type==='engineer'&&sim.canFortify(v,e))
 case 'garrison':return e.type==='block'&&sel.some(v=>v.p===b.p&&sim.canGarrison(v,e))
 default:return false
 }
}
// Return true if the gesture was handled, including an invalid tactical target.
// An invalid order must never fall through to a movement or attack.
export function tacticalOrder(b,pt,mode,target){
 const active=units(b),eng=active.filter(u=>u.type==='engineer')
 if(mode==='silent61'||mode==='cover61'){
  const site={x:clamp(pt.x,.64,b.side-.64),y:clamp(pt.y,.64,b.side-.64)}
  const team=party61(b).slice(0,8)
  if(!team.length||team.some(e=>!canReach(b,e,site)))b.error('Choose ground the whole squad can reach.')
  else if(b.send({cmd:'withdraw61',ids:team.map(e=>e.id),...site,cover:mode==='cover61',smoke:b.screen61!==false})){
   b.pulse(site,b.color);b.setMode('');b.prevSig='';cue('move',0,b.me.faction)
  }
  return true
 }
 if(mode==='addOne'){
  if(target&&canTarget(b,mode,target))b.select([target],true)
  else b.error('Choose another friendly '+D[b.addType].name+'.')
  return true
 }
 if(mode==='waypoints'){planStep(b,pt);return true}
 if(mode==='defend'){
  if(b.shroud&&!target&&!b.exploredAt(pt)){b.error('Scout this area before posting a guard.');return true}
  const asset=target&&canTarget(b,mode,target)?target:null
  const site=asset||{x:clamp(pt.x,.64,b.side-.64),y:clamp(pt.y,.64,b.side-.64)}
  const ids=active.filter(e=>D[e.type].damage&&(asset?.type==='dock'||canReach(b,e,site))).map(v=>v.id)
  if(ids.length)issue(b,'defend',ids,site,asset)
  else b.error('Choose a guard post your combat units can reach.')
  return true
 }
 if(!mode&&target){
  if(target.type==='block'&&(target.p<0||target.p===b.p)&&active.some(e=>D[e.type].infantry))mode='garrison'
  else if(eng.length===active.length&&eng.length){
   if(target.p===b.p&&D[target.type].building&&target.type!=='spire')mode='fortify'
   else if(target.p>=0&&target.p!==b.p&&target.type!=='spire')mode='capture'
  }
 }
 if(mode==='garrison'){
  if(!target||target.type!=='block'||target.p>=0&&target.p!==b.p){b.error('Choose a vacant or friendly city block.');return true}
  const open=D.block.capacity-target.passengers.length
  const reserved=target.passengers.some(v=>v.type==='engineer')?0:1
  const infantry=active.filter(u=>sim.canGarrison(u,target))
  const eligible=infantry.filter(u=>canReach(b,u,target)).sort((a,b)=>Number(b.type==='engineer')-Number(a.type==='engineer'))
  if(infantry.length&&!eligible.length){b.error('No route to that block. Use a transport.');return true}
  const limit=eligible.some(e=>e.type==='engineer')?open:open-reserved
  const ids=eligible.slice(0,Math.max(0,limit)).map(v=>v.id)
  if(ids.length)issue(b,mode,ids,target,target)
  else b.error(open&&reserved?'The last space is reserved for an Engineer.':'Block full or no infantry selected.')
  return true
 }
 if(mode==='fortify'||mode==='capture'){
  const ids=target?eng.filter(v=>mode==='capture'?sim.canCapture(b.s,v,target):sim.canFortify(v,target)).map(v=>v.id):[]
  if(ids.length&&target.type!=='dock'&&!eng.some(e=>canReach(b,e,target)))b.error('No land route for the Engineer. Use a transport.')
  else if(ids.length)issue(b,mode,ids,target,target)
  else b.error(mode==='fortify'?'Choose a finished friendly building with room for more armour.':sim.ceasefire(b.s)?'Capture is unavailable during the ceasefire.':'Choose a visible rival structure or ground unit.')
  return true
 }
 return false
}
