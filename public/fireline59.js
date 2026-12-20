// Standard infantry under direct pressure. Forecast a short exchange from
// visible types and positions, not enemy orders, upgrades or weapon timers.
import {D,armoured,braced,canHit,cloaked} from './sim.js'
import {inReach58,withdrawalField86} from './cover86.js'
import {sensed86} from './local86.js'

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const hostile=(u,e)=>u.p>=0&&u.p!==e.p&&u.build===1&&canHit(u,e)
function shot(u,e){
 const d=D[u.type],t=D[e.type]
 const kind=t.building?'structure':t.domain==='air'?'air':t.infantry?'light':armoured(e)?'heavy':'other'
 return d.damage*(d[kind]??1)
}

// Prefer an exit from several arcs at once. The first few steps count too.
// A route across a fresh firing arc or another soldier's reserved landing
// is never an escape. No part of a marked Salvo or water may be crossed.
function exits(s,e,near,guns,field){
 return to=>{
  let gain=0
  for(const u of guns){
   const reach=D[u.type].range+D[e.type].r
   const here=Math.sqrt(dist(e,u)),there=Math.sqrt(dist(to,u))
   const dx=to.x-e.x,dy=to.y-e.y
   const t=Math.min(1,Math.max(0,((u.x-e.x)*dx+(u.y-e.y)*dy)/(dx*dx+dy*dy)))
   const closest=(e.x+t*dx-u.x)**2+(e.y+t*dy-u.y)**2
   if(here>reach){
    if(closest<=reach*reach)return -Infinity
    continue
   }
   if(closest<Math.min(here,3)**2-.01)return -Infinity
   const out=there>reach
   const risk=field.exposure(u,e)
   const end=out?0:field.exposure(u,{...to,id:e.id,p:e.p,type:e.type})
   const dps=shot(u,e)/D[u.type].period
   gain+=dps*(risk-end+.08*(there-here))
  }
  return gain>=0&&field.clear(to)?gain:-Infinity
 }
}
export function exitScore59(s,e,near){
 return exits(s,e,near,near.filter(u=>hostile(u,e)),withdrawalField86(s,e,near))
}

export function emergency59(s,e,geo){
 const a=e.action86
 if(e.post||e.homeUntil>s.tick||e.unfold>s.tick||a&&(a.ordered57||!['cover','screen','rejoin'].includes(a.kind)))return
 if(e.notes86?.p===e.p&&(s.tick-e.notes86.break<55||e.notes86.failed?.kind==='withdraw'&&s.tick-e.notes86.failed.tick<24))return
 const near=sensed86(s,e,10),guns=near.filter(u=>hostile(u,e))
 const live=guns.filter(u=>inReach58(u,e))
 if(!live.length||cloaked(s,e))return
 const field=withdrawalField86(s,e,near)
 let foe,danger=0,peak=0
 for(const u of live){
  const volley=shot(u,e)*field.exposure(u,e)*(braced(s,e)?.75:1)
  const loss=volley*Math.max(1.3,14/D[u.type].period)
  danger+=loss
  if(loss>peak){peak=loss;foe=u}
 }
 // A visible group need not be concentrating every weapon on this man.
 // Keep a useful siege, a capture and an immediate finish in progress.
 if(peak+.5*(danger-peak)<e.hp||e.hp>.72*e.maxHp&&peak<e.hp)return
 // Repeated warnings should not send the same soldier running. A new
 // hit from overwhelming fire can justify an earlier break.
 if(e.notes86?.p===e.p&&s.tick-e.notes86.break<110&&!(e.lastHit>e.notes86.break&&peak>=e.maxHp))return
 // One faster pursuer already in mutual range can keep up for an
 // entire bound. Keep the normal fire-and-move drill against that threat.
 if(live.length===1&&D[foe.type].speed>D[e.type].speed&&inReach58(e,foe)&&
   D[e.type].range+D[foe.type].r>=D[foe.type].range+D[e.type].r)return
 if(near.some(u=>u.type==='spire'&&u.captureP===e.p&&dist(u,e)<3.7**2||
   u.type==='core'&&dist(u,e)<7**2&&(u.p===e.p?s.tick-u.lastHit<=30:u.hp<.35*u.maxHp&&inReach58(e,u))))return
 let help=0
 for(const u of near)if(u.p===e.p&&inReach58(u,foe)&&u.build===1&&
   !(u.silenced>s.tick||u.unfold>s.tick||u.quiet59>s.tick||u.action86&&!u.action86.arrived)&&
   !(D[u.type].building&&s.players[e.p].used>s.players[e.p].power)&&u.cd<=4){
  help+=shot(u,foe)*field.exposure(u,foe)
 }
 if(help>=foe.hp&&live.length===1)return
 const score=exits(s,e,near,guns,field)
 const to=geo.away(s,e,foe,4.5,null,score)||geo.away(s,e,foe,2.2,null,score)
 if(to)return {...to,kind:'withdraw',urgent59:true,request:'screen',why:'Under concentrated fire'}
}

// Pick a retreat behind a teammate who can engage a pursuer. We know that
// an enemy occupies a visible block, never which weapons are inside it.
export function extraction60(s,e,geo){
 const near=sensed86(s,e,10)
 const occupied=u=>u.type==='block'&&u.p>=0&&u.p!==e.p
 const guns=near.filter(u=>hostile(u,e)||occupied(u))
 const radius=u=>(occupied(u)?D.block.r+D.rocket.range:D[u.type].range)+D[e.type].r
 let foe,peak=0
 for(const u of guns){
  const d=Math.sqrt(dist(e,u))
  if(d>radius(u)+.35)continue
  const risk=(occupied(u)?3:shot(u,e)/D[u.type].period)/(d+1)
  if(risk>peak){peak=risk;foe=u}
 }
 if(!foe||near.some(u=>u.type==='core'&&u.p===e.p&&dist(e,u)<49&&s.tick-u.lastHit<=30||
   u.type==='spire'&&u.captureP===e.p&&u.capture>=.8&&dist(e,u)<3.7**2))return
 if(guns.length===1&&e.cd<=1&&inReach58(e,foe)&&shot(e,foe)>=foe.hp)return
 const field=withdrawalField86(s,e,near)
 if(s.series>=12&&e.hp>.35*e.maxHp){
  // Anticipate the next exchange after first contact. Count a second
  // overlapping gun at half weight, without reading an enemy cooldown.
  let worst=0,sum=0
  for(const u of guns)if(dist(e,u)<=radius(u)**2){
   const risk=(occupied(u)?42:shot(u,e)*Math.max(1,15/D[u.type].period))*field.exposure(u,e)
   sum+=risk
   worst=Math.max(worst,risk)
  }
  if((sum+worst)*.5<e.hp)return
 }
 const team=near.filter(u=>u!==e&&u.p===e.p&&u.hp>u.maxHp*.35&&u.build===1&&canHit(u,foe)&&
  !(u.silenced>s.tick||u.unfold>s.tick||u.quiet59>s.tick||u.action86&&!u.action86.arrived||
    D[u.type].building&&s.players[e.p].used>s.players[e.p].power))
 const score=to=>{
  let gain=0
  for(const u of guns){
   const dx=to.x-e.x,dy=to.y-e.y
   const t=Math.min(1,Math.max(0,((u.x-e.x)*dx+(u.y-e.y)*dy)/(dx*dx+dy*dy)))
   const closest=(e.x+t*dx-u.x)**2+(e.y+t*dy-u.y)**2
   const r=radius(u),here=Math.sqrt(dist(e,u)),there=Math.sqrt(dist(to,u))
   if(closest<Math.min(here,3)**2-.01||here>r&&closest<=r*r)return -Infinity
   if(here<=r+.35){
    let relief=there>r?1+.1*(there-r):.12*(there-here)
    if(s.series>=12&&here<=r){
     // Price the exposed part of the approach, not just the endpoint.
     const at={...to,id:e.id,p:e.p,type:e.type}
     const exit=there>r?(r-here)/(there-here):1
     const protection=there>r?1:1-field.exposure(u,at)
     relief+=.48*protection-.32*exit
    }
    gain+=(occupied(u)?3:shot(u,e)/D[u.type].period)*relief
   }
  }
  let help=0
  for(const u of team)if(dist(u,to)<36&&dist(u,foe)<dist(to,foe))
    help=Math.max(help,(inReach58(u,foe)?1.65:1)/(1+.06*dist(u,to)))
  return gain>0&&field.clear(to)?gain*(1+help):-Infinity
 }
 const to=geo.away(s,e,foe,5.6,null,score)||geo.away(s,e,foe,3.1,null,score)
 // A fresh flash delays concealment. Save the screen for a quiet
 // escape, or to prevent walking right back into a fixed garrison.
 if(to)return {to,smoke:occupied(foe)||!(e.lastShot>s.tick-15)}
}
