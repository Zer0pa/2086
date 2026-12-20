// The departure slots and skiff route are public. All cargo-specific
// prompts start from the observer's mission report. Never poll the world
// to decide if an unseen load is inside a work site.
import {clock} from './campaign-common.js'
import {pending55} from './site-view55.js'
import {D} from './sim.js'

export function crossing56(v){
 if(!v||v.job||v.format!=='expedition')return
 const {tick:t,state:d,actions,cargo}=v
 const load=cargo[0]
 if(v.theatre===6){
  if(d.switchAt)return
  const road=load?load.type==='lorry':d.raised
  v.focus=road?(d.returnTrip?1:0):(d.returnTrip?4:3)
  const from=v.landmarks[v.focus].name,to=v.landmarks[road?(d.returnTrip?0:1):(d.returnTrip?3:4)].name
  const follow=actions.find(a=>a.action==='escort')
  v.headline=(road?'Lorry':'Ferry')+' to '+to
  v.detail=(load?'':'Stage at '+from+'. ')+(road?
   'Keep a ground fighter within 4½ tiles of the lorry. Boats cannot take custody.':
   'Keep a Landing Craft, ship or Marine in the water within 4½ tiles of the ferry.')
  if(load){
   v.detail+=' Hold alone for 3s to take custody. Crossfire stops the load.'
   if(follow){
    follow.detail=road?'Follow with a ground fighter or empty armed APC. Move or Stop to release.':'Select a vessel or Marine to follow. Move or Stop to release them.'
    if(road&&follow.reason)follow.reason='Follow needs a ground fighter or empty armed APC. Move a loaded APC alongside manually.'
   }
  }else v.detail+=' Departures alternate ends. Use the south winch to switch routes.'
  return
 }
 if(v.theatre!==9)return
 const tow=actions.find(a=>a.action==='tow')
 const heat=actions.find(a=>a.action==='heat')
 const slot=3000+Math.max(0,Math.ceil((t-3000)/900))*900
 const storm=slot+90
 if(heat)heat.detail='Keep a crew here for up to 60s of heat. A tractor nearby stores up to 8s of warmth. Both options use the same fuel.'
 if(tow)tow.detail='Hitch in 3s for up to 40s of heat on the road. The shelter stays cold. Send a separate fighter to follow.'
 if(d.towing||v.headline==='Work interrupted')return
 if(!load&&slot<v.end&&slot>t&&slot-t<=300){
  v.focus=0;v.due=slot
  v.headline='Stage a crew'
  v.detail='Tractor at '+clock(slot)+' · whiteout at '+clock(storm)+'. '+(d.heat?
   'Shelter lit. Guard the cab while it warms. Fuel returns at '+clock(d.restock)+'.':
   t<d.restock?'Stop a crew at the shelter. Fuel returns at '+clock(d.restock)+'.':
   'Stop a crew at the shelter. Save fuel to tow on arrival, or light the shelter to warm the cab. Fuel takes 65s to return.')
  return
 }
 if(!load||d.heat||load.warm)return
 const at=v.landmarks[0]
 if((load.x-at.x)**2+(load.y-at.y)**2>at.r**2)return
 v.focus=0
 const onset=3000+Math.floor((t-3000)/900)*900+90
 if(t<onset)v.due=onset
 const warn=t<onset?'Whiteout at '+clock(onset)+'. ':d.whiteout?'Whiteout · cold costs 10 HP/s. ':''
 if(t<d.restock){
  v.headline='Fuel in transit';v.due=d.restock
  v.detail=warn+'Both options share fuel. Resupply at '+clock(d.restock)+'. Guard the tractor while you wait.'
 }else if(tow&&!tow.reason){
  v.headline='Tow available'
  v.detail=warn+'Hitch before the tractor leaves. Keep the crew still for 3s. A hit interrupts work.'
  v.priority='tow'
 }else if(tow){
  v.headline='Stop a crew'
  v.detail=warn+'Stop an Engineer or ground fighter at the shelter for 3s to hitch the heater. Keep a separate escort.'
 }
}

// Offer a shortcut only for a specific unassigned crew. A held pointer
// cannot silently transfer to a new volunteer or a later shipment.
export function towShortcut(b,v){
 if(b.review||b.practice||b.me.dead||b.s.winner!==null||v?.priority!=='tow'||b.dispatchUI?.pending>b.s.tick)return
 const a=v.actions.find(q=>q.action==='tow'&&!q.reason)
 if(!a)return
 const queue=pending55(b)
 if(!queue||queue.some(c=>c.cmd==='mission'))return
 const candidates=b.s.entities.filter(e=>e.p===b.p&&a.ids.includes(e.id)&&e.hp>0&&
   e.id!==b.s.chronicle?.[b.p]?.id&&!e.mission&&!e.post&&!e.watch&&!e.walking&&!e.target&&
   !e.action86&&!e.waypoints?.length&&!e.passengers?.length&&!e.embarked&&e.order==='guard'&&
   !queue.some(c=>c.id===e.id||c.unit===e.id||c.ids?.includes(e.id)))
 const u=candidates.find(e=>e.type==='engineer')||candidates[0]
 if(u)return {a,id:u.id,key:'hitch:'+u.id+'-'+Math.floor((v.tick-3000)/900),label:'Tow now · '+D[u.type].name+' '+u.id+' · 3s'}
}
