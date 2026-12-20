// Bounded local decisions. A contact must be detected now. A warning or
// remembered setback can change caution, never supply a target or a route.
import {D,armoured,canHit} from './sim.js'
import {exitScore59} from './fireline59.js'
import {sensed86} from './local86.js'
import {shift59,team58,inReach58,cover86,validCover86,risk86,stress86,withdrawalField86} from './cover86.js'
import {officer86} from './legacy86.js'

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const cap=x=>Math.min(1,Math.max(0,x))
const fraction=e=>cap(e.hp/e.maxHp)
const contacts=(s,e)=>sensed86(s,e,10)
const fresh=(s,t,life)=>t==null?0:cap(1-(s.tick-t)/life)
const lessons=e=>e.notes86?.p===e.p?e.notes86:null

// At most one outcome of each kind per soldier. The points describe
// their own attempts, never what might be waiting beyond sight.
export function learn86(s,e,at,success){
 if(!(s.initiative>=3))return
 const notes=lessons(e)??(e.notes86={p:e.p})
 // Getting out alive does not make a back-and-forth route a good one.
 if(success&&at.kind==='withdraw'){notes.break=s.tick;return}
 notes[success?'safe':'failed']={kind:at.kind,x:at.x,y:at.y,tick:s.tick}
}
function memory(s,e,near,foe){
 const notes=lessons(e)
 if(notes){
  if(!fresh(s,notes.safe?.tick,120))delete notes.safe
  if(!fresh(s,notes.failed?.tick,120))delete notes.failed
  if(!fresh(s,notes.break,120))delete notes.break
  if(!fresh(s,notes.report,30))delete notes.report
  if(!notes.safe&&!notes.failed&&!notes.report&&!notes.break)delete e.notes86
 }
 if(foe&&(fresh(s,e.lastHit,15)||stress86(s,e)>.16)){
  const own=lessons(e)??(e.notes86={p:e.p})
  own.report=s.tick
 }
 // A report is a warning, never a target. Listeners don't rebroadcast it.
 let heard=0
 for(const a of near)if(a!==e&&a.p===e.p&&dist(e,a)<36)
  heard=Math.max(heard,fresh(s,lessons(a)?.report,30))
 return Math.max(fresh(s,e.casualty86,90),heard*.65)
}
function preferKnown(s,e,at){
 const notes=lessons(e)
 if(!notes)return 0
 const weight=a=>a?fresh(s,a.tick,120)*cap(1-dist(at,a)/6):0
 return .1*weight(notes.safe)-.45*weight(notes.failed)
}

// Estimate the next exchange. Do not inspect an opponent's grid, orders,
// cooldowns or research. A stationary gun outside its arc adds no support.
function force(s,p,a,b){
 const gun=D[a.type],target=D[b.type]
 if(!gun.damage||a.build<1||!canHit(a,b))return 0
 if(a.p===p&&(a.silenced>s.tick||a.unfold>s.tick||gun.building&&s.players[p].used>s.players[p].power))return 0
 const gap=Math.sqrt(dist(a,b))-gun.range-target.r
 const reach=gap<=0?1:gun.speed?cap(1-gap/(gun.speed*1.1)):0
 if(!reach)return 0
 const kind=target.domain==='air'?'air':target.building?'structure':target.infantry?'light':armoured(b)?'heavy':'other'
 const readiness=a.p===p&&a.action86&&!a.action86.arrived ? .3 : 1
 const durability=Math.min(1.65,Math.sqrt(a.maxHp/160))
 return reach*readiness*(.3+.7*fraction(a))*durability*gun.damage*(gun[kind]??1)/gun.period
}

function contact(s,e,near){
 let foe,peak=0,incoming=0
 for(const a of near)if(a.p!==e.p&&a.p>=0){
  const harm=force(s,e.p,a,e)
  if(!harm)continue
  incoming+=harm
  const risk=harm/(2+Math.sqrt(dist(a,e)))
  if(risk>peak||risk===peak&&a.id<foe.id){peak=risk;foe=a}
 }
 return {foe,incoming}
}

function strength(s,e,near,foe,incoming){
 let friendly=0,help,aid=0,close=0
 for(const a of near)if(a.p===e.p){
  const reach=force(s,e.p,a,foe)
  if(!reach)continue
  const d=Math.sqrt(dist(a,e))
  const support=reach*(1-.065*d)
  friendly+=support
  if(e!==a&&d<6)close+=support
  if(D[a.type].building&&d<=7&&support>aid){aid=support;help=a}
 }
 const risk=risk86(s,foe,e,near)
 const stress=stress86(s,e)
 const ratio=incoming*risk/(incoming*risk+friendly+.1)
 const hit=cap(1-(s.tick-e.lastHit)/18)||0
 const resolve=officer86(s,e)
 const pressure=cap(.55*ratio+.27*(1-fraction(e))+.11*hit+.27*stress+.07/(1+close)
   -.2*(1-risk)-.11*resolve)
 return {pressure,help,stress,hit,resolve}
}

function claimed(s,e,near,at){
 return near.some(u=>u!==e&&u.p===e.p&&u.action86?.until>=s.tick&&
  dist(at,u.action86)<(D[e.type].r+D[u.type].r+.08)**2)
}
function position(s,e,near,at,geo){
 return (!e.post||dist(e.anchor,at)<9)&&!claimed(s,e,near,at)&&geo.clear(s,e,at)&&
  !s.salvos.some(a=>a.p!==e.p&&dist(at,a)<2.1**2)&&
  !near.some(u=>u!==e&&D[u.type].speed&&D[u.type].domain!=='air'&&dist(at,u)<(D[e.type].r+D[u.type].r+.06)**2)
}

// One mobile, healthy soldier can cover a gun or a comrade breaking
// contact. An active claim belongs to its living holder, not to a roster.
function screen(s,e,near,foe,geo,resolve){
 if(e.type==='artillery'||!canHit(e,foe)||fraction(e)<.58||stress86(s,e)>=.58)return
 let best,value=0
 for(const ward of near){
  if(ward.p!==e.p||ward===e||dist(e,ward)>25)continue
  const wounded=ward.action86?.request==='screen',gun=ward.type==='artillery'
  const moving=ward.squad86&&ward.squad86===e.squad86&&ward.walking&&D[ward.type].infantry&&armoured(e)
  if(!wounded&&!gun&&!moving||!canHit(foe,ward))continue
  if(near.some(a=>a.p===e.p&&a.action86?.ward===ward.id&&a.action86.until>=s.tick))continue
  const length=Math.sqrt(dist(foe,ward))
  if(length<2||length>D[foe.type].range+2.5)continue
  const ahead=D[ward.type].r+D[e.type].r+.75
  const at=geo.point(s,ward.x+(foe.x-ward.x)*ahead/length,ward.y+(foe.y-ward.y)*ahead/length)
  const travel=Math.sqrt(dist(at,e))
  if(travel>3.5||dist(at,foe)>(D[e.type].range+D[foe.type].r)**2||!position(s,e,near,at,geo))continue
  const score=(wounded ? .8 : gun ? .75 : .67)+.06*resolve+.05*!!armoured(e)-.03*travel+preferKnown(s,e,at)
  if(score<=value)continue
  value=score
  best={...at,ward:ward.id,score,why:wounded?'Covering a withdrawal':gun?'Protecting the gun':'Shielding the advance'}
 }
 return best
}

// Avoid drifting off a guard post or following stale contact coordinates.
// A separated survivor can join a real friendly position, preferably an
// armoured vehicle or a veteran still here, then resume the old mission.
function rejoin(s,e,near,foe,geo,warning,resolve){
 if(e.post||!(warning||fresh(s,e.lastHit,40)||stress86(s,e)>.12))return
 const friends=near.filter(u=>u.p===e.p&&u!==e&&D[u.type].speed&&D[u.type].damage&&
  (!D[u.type].domain||D[u.type].domain==='amphibious'))
 if(friends.some(u=>dist(e,u)<3.5**2))return
 let best,value=0
 for(const a of friends){
  if(a.action86?.kind==='withdraw'||a.action86?.kind==='rejoin'||fraction(a)<.5)continue
  const d=Math.sqrt(dist(e,a)),k=Math.min(4.3,d-1.55)/d
  const at=geo.point(s,e.x+(a.x-e.x)*k,e.y+(a.y-e.y)*k)
  if(d>8||foe&&dist(at,foe)<dist(e,foe)||!position(s,e,near,at,geo))continue
  const score=.53+.14*warning+.18*(1-fraction(e))+.07*!!armoured(a)+.06*(e.squad86&&e.squad86===a.squad86?1:0)
    +(a.id===s.chronicle[e.p].id ? .2 : 0)*resolve-.01*(d-4)+preferKnown(s,e,at)
  if(score<=value)continue
  value=score
  best={...at,ally:a.id,score,why:'Separated from the line'}
 }
 return best
}

// Compare the firing arcs the squad can actually see. A straight run
// away from the nearest gun can take a wounded soldier into a crossfire.
function withdrawalScore(s,e,near){
 const field=withdrawalField86(s,e,near)
 const threats=near.filter(t=>t.p>=0&&t.p!==e.p&&canHit(t,e)&&t.build===1)
 const risk=(x,y)=>{
  const at={id:e.id,p:e.p,type:e.type,x,y}
  let danger=0
  for(const t of threats){
   const damage=force(s,e.p,t,at)
   if(!damage)continue
   const d=dist(t,at)
   if(d<Math.min(dist(e,t),2.7**2))return Infinity
   const reach=D[t.type].range+D[e.type].r
   danger+=damage*field.exposure(t,at)*(d<=reach*reach?1:.25)*(1+2/(1+Math.sqrt(d)))
  }
  return danger
 }
 const here=risk(e.x,e.y)
 return at=>{
  if(!field.clear(at)||risk((at.x+e.x)/2,(at.y+e.y)/2)>here*1.05)return -Infinity
  return here-risk(at.x,at.y)
 }
}
// Re-evaluate a changed flank without learning a hidden pursuer's position.
// At most one diversion. Keep the original deadline, duty and player goal.
export function reviewWithdrawal86(s,e,a,geo){
 const near=contacts(s,e),score=a.urgent59?exitScore59(s,e,near):withdrawalScore(s,e,near)
 if(score(a)>=0)return a
 if(a.extra)return {x:e.x,y:e.y,why:'Route changed'}
 if(a.revised)return
 const {foe,incoming}=contact(s,e,near)
 if(foe)return fallback(s,e,foe,strength(s,e,near,foe,incoming).help,near,geo,score)
}

function fallback(s,e,foe,help,near,geo,score){
 // A post or advance onto a Spire is a commitment to the capture. Prefer
 // an exit inside the ring unless badly hurt and a longer step clears fire.
 const goal=e.post||e.goal
 const ring=goal&&near.find(b=>b.type==='spire'&&dist(b,e)<3.7**2&&dist(goal,b)<4.2**2&&b.captureP===e.p)
 const arc=(D[foe.type].range+D[e.type].r)**2
 const open=a=>!s.salvos.some(v=>v.p!==e.p&&dist(a,v)<2.1**2)&&
  (!e.post||dist(a,e.anchor)<9)&&(!ring||dist(a,ring)<3.45**2||fraction(e)<.3&&dist(a,foe)>arc)&&
  !claimed(s,e,near,a)&&preferKnown(s,e,a)>-.12
 if(s.series>=6&&D[e.type].infantry)score??=withdrawalScore(s,e,near)
 const to=geo.away(s,e,foe,e.post?2.7:4.5,open,score)||((ring||score)&&geo.away(s,e,foe,1.9,open,score))
 if(!to)return
 if(help&&dist(help,to)<dist(e,help)){
  // Use a shoulder of a working gun, leaving its approach open.
  const r=D[help.type].r+D[e.type].r+.44,len=Math.sqrt(dist(foe,help))
  const u=(help.x-foe.x)/len,v=(help.y-foe.y)/len
  const side=e.id%2===0?1:-1
  for(const t of [side,-side]){
   const at=geo.point(s,help.x+r*(.5*u-t*v),help.y+r*(.5*v+t*u))
   const dx=at.x-e.x,dy=at.y-e.y
   const f=cap(((help.x-e.x)*dx+(help.y-e.y)*dy)/dist(at,e))
   if((help.x-e.x-f*dx)**2+(help.y-e.y-f*dy)**2<(r-.32)**2)continue
   if(dist(at,e)<25&&dist(at,foe)>dist(e,foe)+4&&geo.clear(s,e,at)&&open(at)&&(!score||score(at)>=score(to)*.9))
    return {...at,why:'Under supporting fire'}
  }
 }
 return {...to,why:'Outgunned'}
}

// Recheck both the landing and the way back. A gun behind the squad
// only counts if it can reach this type of opponent. Do not consult a
// rival's target, order, power, cooldown or a remembered enemy position.
export function reassess86(s,e,a,geo){
 const near=contacts(s,e),leaving=s.tick===a.until
 const direct=contact(s,e,near)
 let risk=direct
 if(!risk.foe&&leaving){
  const goal=e.goal||e.anchor,d=Math.sqrt(dist(e,goal))
  if(d<.5)return
  const f=Math.min(1,2.5/d)
  risk=contact(s,{...e,x:e.x+(goal.x-e.x)*f,y:e.y+(goal.y-e.y)*f},near)
 }
 const {foe,incoming}=risk
 const loss=fresh(s,e.casualty86,45),hit=fresh(s,e.lastHit,18)
 if(!(a.extra||e.lastHit>=a.since||stress86(s,e)>.1||loss))return
 const duty=e.post||near.some(u=>u.type==='spire'&&u.captureP===e.p&&dist(u,e)<3.7**2||
   u.type==='core'&&dist(e,u)<7**2&&(u.p===e.p?fresh(s,u.lastHit,30):fraction(u)<.35&&canHit(e,u)))
 if(foe){
  const {pressure,help}=strength(s,e,near,foe,incoming)
  const air=D[foe.type].domain==='air'
  let support=0
  for(const u of near)if(u.p===e.p&&u!==e&&dist(e,u)<=49&&
    (air?D[u.type].aa:armoured(u)||armoured(foe)&&D[u.type].heavy>1)&&
    dist(u,foe)<=(D[u.type].range+D[foe.type].r)**2)support+=force(s,e.p,u,foe)
  if(pressure+.14*loss+.08*hit<.46+.26*cap(support/incoming)+.21*!!duty)return
  if(!a.extra&&direct.foe){
   const to=fallback(s,e,foe,help,near,geo)
   if(to)return {...to,why:air?'Exposed to aircraft':loss?'Nearby losses':'Still under fire'}
  }
 }
 // A badly hurt, unsupported survivor can wait through a single exchange
 // at the firing position. Do not delay capture or a direct defence.
 if(leaving&&!duty&&!a.paused&&(foe||fraction(e)<.64||loss))return {pause:true}
}

function shelter(s,e,near,geo){
 if(!D[e.type].infantry||e.order!=='guard'||e.post?.watch86)return
 let best,range=26
 for(const b of near)if(b.type==='block'&&dist(e,b)<range&&(!e.post||dist(e.anchor,b)<16)&&
    geo.localCover86(s,e,b)&&geo.berths(s,e.p,b)>0){range=dist(e,b);best=b}
 return best
}

// Continuing the current order is always a candidate. Alternatives must
// beat it, and the winning position is committed for a short interval.
export function choose86(s,e,geo){
 const near=contacts(s,e)
 const {foe,incoming}=contact(s,e,near)
 const linked=s.initiative>=3,warning=linked?memory(s,e,near,foe):0
 let best,score=.59
 function prefer(kind,value,at){
  if(!at||value<=score)return
  best={...at,kind};score=value
 }
 if(linked){
  const resolve=officer86(s,e)
  const regroup=rejoin(s,e,near,foe,geo,warning,resolve)
  if(regroup)prefer('rejoin',regroup.score,regroup)
  const safe=lessons(e)?.safe
  if(foe&&!(safe?.kind==='screen'&&fresh(s,safe.tick,70))){
   const hold=screen(s,e,near,foe,geo,resolve)
   if(hold)prefer('screen',hold.score,hold)
  }
 }
 if(!foe)return best
 const {pressure,help,stress,hit}=strength(s,e,near,foe,incoming)
 const danger=cap(pressure+.11*warning)
 if((e.post||fraction(e)<.7||stress>=.58)&&(hit||stress)){
  const block=shelter(s,e,near,geo)
  if(block)prefer('shelter',.71+.24*fraction(block)-.015*Math.sqrt(dist(e,block)),{block})
 }
 const retreat=danger-.19*fresh(s,lessons(e)?.break,120)
 if(retreat>score&&(hit||stress>=.52||warning>.4&&fraction(e)<.7)&&(!e.post||dist(e.anchor,e)<9))
   prefer('withdraw',retreat,fallback(s,e,foe,help,near,geo))
 const team=team58(s,e)
 const live=team&&inReach58(foe,e)&&inReach58(e,foe)
 if(s.initiative>=2&&(live||danger>.3&&(hit||stress>.08||warning||e.order==='attackMove'))){
  const spot=cover86(s,e,foe,near)
  if(spot){
   const value=.28+.43*spot.score+.27*danger+.1*stress+preferKnown(s,e,spot)
   // The quick sidestep during a reload has a low opportunity cost.
   const quick=spot.lane58&&dist(e,spot)<=(D[e.type].speed*.1*Math.max(2,e.cd))**2
   prefer('cover',value+(quick ? .08 : 0),{...spot,why:stress>=.58?'Pinned down':'Exposed to fire'})
   if(best?.kind==='cover'&&team&&fraction(e)>.6&&inReach58(e,foe)){
    const first=near.find(u=>u.p===e.p&&u!==e&&dist(e,u)<25&&u.action86?.kind==='cover'&&
     !u.action86.arrived&&!u.action86.watch58&&inReach58(u,foe,u.action86))
    // A self reference grants only the current shot before moving.
    if(first&&e.cd<=2)best.watch58=first.id
    else if(!e.cd)best.watch58=e.id
   }
  }
 }
 if(linked&&best?.kind==='withdraw')best.request='screen'
 return best
}

// Reacquire from the live neighbourhood every tick. A support assignment
// stores a friendly ID only and never authorises firing at a lost contact.
export function support58(s,e,pursuit=false){
 const near=contacts(s,e),{foe}=contact(s,e,near)
 if(s.series>=12&&!pursuit&&foe&&!inReach58(e,foe)&&team58(s,e))
  return near.find(t=>t.p>=0&&t.p!==e.p&&inReach58(e,t)&&inReach58(t,e))?.id??null
 if(!foe||!inReach58(e,foe))return null
 if(pursuit&&!(D[foe.type].speed>D[e.type].speed&&inReach58(foe,e)))return null
 return foe.id
}

export function findCover57(s,e){
 const near=contacts(s,e),{foe}=contact(s,e,near)
 return foe&&cover86(s,e,foe,near)
}

export function protected86(s,e,a,standing=false){
 const near=contacts(s,e),{foe}=contact(s,e,near)
 return validCover86(s,e,foe,a,near,standing?e:a)
}

export function screening86(s,e,a,ward){
 return contacts(s,e).some(u=>u.p>=0&&u.p!==e.p&&canHit(e,u)&&canHit(u,ward)&&
  dist(ward,u)<(D[u.type].range+2.5)**2&&dist(a,u)<(D[e.type].range+D[u.type].r)**2&&
  dist(a,u)<dist(ward,u))
}

export function adjust59(s,e,a){
 const near=contacts(s,e)
 return shift59(s,e,contact(s,e,near).foe,a,near)
}
