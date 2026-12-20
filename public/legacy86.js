// Seat histories and the memory drone belong to the simulation. A recording
// contains only positions that a commander can know about. The drone is a
// telemetry marker, never a scout, a target, or an extra population slot.
import {D,canHit,detected,visible} from './sim.js'
import {labReady} from './astra.js'
import {worldSize} from './world.js'
import {localUnit86,nearby86} from './local86.js'
import {stress86,risk86} from './cover86.js'

const officers=['Iltani','Naram','Aya']
const milestones=new Set(['commissioned','promotion','fallen','recovered','archived','reconstruction','restored','lost'])
const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const round=n=>Math.round(n*10000)/10000
const seconds=t=>Math.ceil(Math.max(0,t)/10)+'s'
export const READ86=20, RECORDING86=120
const workTicks=150
// An officer must actually be here. An embarked officer, a memory in the
// archive and the drone itself offer no help. Lessons fade while in command.
const lessonTime=600
export function memory86(s,h){
 const lesson=h?.lesson86
 if(!lesson||h.phase==='lost')return 0
 return Math.max(0,lessonTime+lesson.at-(h.phase==='active'?s.tick:h.fellAt))
}
export function officer86(s,e){
 if(!(s.initiative>=4)||e.embarked||e.hp<=0)return 0
 const h=s.chronicle?.[e.p]
 if(h?.phase!=='active'||e.id===h.id||!memory86(s,h))return 0
 const u=localUnit86(s,h.id)
 if(!u||u.p!==e.p||u.hp<=0||u.embarked||squared(u,e)>64)return 0
 return (.4+.15*h.rank)*memory86(s,h)/lessonTime*(1-squared(u,e)/96)
}
export function volunteer86(s,e){
 if(!(s.initiative>=3))return null
 const h=s.chronicle?.[e.p],r=h?.screen86
 return r?.id===e.id&&h.phase==='rescue'&&r.until>=s.tick&&available(s,e)&&
   (r.start===s.tick-1||e.action86?.kind==='rescue')?r:null
}
const notice=new Set([...milestones,'evade','shelter','withdraw','stalled','regroup'])
export const decisions86=new Set(['evade','shelter','withdraw','regroup','cover','screen','rejoin','rescue','screened','stoodDown','rescueFailed'])

// A call sign is earned on a real decision. Use the seat's own unit number
// to distinguish namesakes without consuming randomness or storing a roster.
const names=['Ari','Tala','Sol','Ines','Mira','Jin','Rami','Vera','Noor','Oren','Uma','Kai','Anya','Leo','Zola','Sami']
export function callSign86(h,id){
 return id===h.id?h.name:names[id%names.length]+' '+id
}
function witness(s,p,h,row){
 if(!row.id)return
 const u=localUnit86(s,row.id)
 if(!u||u.p!==p)return
 if(row.kind!=='kill'){
  row.actor=callSign86(h,u.id)
  if(h.returned&&h.id===u.id)row.restored=true
  if(row.kind==='loss'||row.kind==='rescueFailed'||row.kind==='stoodDown')return
  u.served86=p
  if(row.kind==='withdraw'&&u.notes86?.p===p&&u.notes86.break>s.tick-120)return
 }
 // Learn only from the officer's own action or a companion within earshot.
 // Compare real positions, never the destination or the victim of a shot.
 const officer=h.phase==='active'&&localUnit86(s,h.id)
 if(!officer||officer.p!==p||officer.hp<=0||officer.embarked||squared(u,officer)>64)return
 h.lesson86={kind:row.kind,at:s.tick,actor:callSign86(h,u.id)}
}
// Prefer story beats over routine HUD traffic. Trim individual streams as
// well so a rapid run of keyboard orders cannot bury a combat record.
function append(h,event){
 const list=h.history
 if(!milestones.has(event.kind)){
  const last=list.at(-1)
  if(last?.kind===event.kind&&last.unit===event.unit&&last.cmd===event.cmd&&last.role===event.role&&last.actor===event.actor&&last.why===event.why&&
    event.tick===last.tick&&squared(last,event)<9&&
    (event.kind!=='order'||last.id!==event.id&&last.target===event.target&&squared(last,event)===0)){
   event.count=(last.count||1)+(event.count||1)
   list.pop()
  }
  if(event.kind==='order'&&h.orders>=18&&list.at(-1)===last){
   list.splice(list.findIndex(v=>v.kind==='order'),1)
  }
 }
 if(list.length>=64)list.splice(list.findIndex(v=>!milestones.has(v.kind)),1)
 list.push(event)
 // History is capped and order logging happens on commands, never per frame.
 if(event.kind==='order'||list.length>=64){
  h.orders=0
  for(const row of list)if(row.kind==='order')h.orders++
 }
}
export function record86(s,p,kind,at,extra){
 const h=s.chronicle[p]
 const row={tick:s.tick,kind,x:at.x,y:at.y,unit:at.type||h.type,id:at.id||h.id,...extra}
 if(s.initiative>=4){
  if(decisions86.has(kind)||kind==='kill')witness(s,p,h,row)
  else if(kind==='loss'&&(at.served86===p||at.id===h.id)){
   row.actor=callSign86(h,row.id)
   if(h.returned&&h.id===at.id)row.restored=true
  }
 }
 append(h,row)
 if(notice.has(kind)||s.initiative&&decisions86.has(kind))s.events.push({type:'legacy',p,...row})
 return row
}

export function init86(s){
 s.legacy86=true
 s.chronicle=s.players.map(({faction},p)=>{
  const eligible=e=>e.p===p&&D[e.type].infantry&&D[e.type].damage
  const officer=s.entities.find(e=>eligible(e)&&D[e.type].faction===faction)||s.entities.find(eligible)
  const {id,type,x,y}=officer,home=s.starts[p]
  const twin=s.players.some((other,i)=>i<p&&other.faction===faction)
  return {name:officers[faction]+(twin?' '+(p+1):''),id,type,rank:1,kills:0,phase:'active',x,y,work:0,returned:false,
   drone:{phase:'escort',x:home.x,y:home.y},history:[],route:[[s.tick,x,y]],orders:0,serial:0}
 })
 for(let p=0;p<s.players.length;p++)record86(s,p,'commissioned',s.chronicle[p],{rank:1})
}

// Record accepted intentions, including the actual decisions of built-in
// opponents. Never attach the raw command, a target ID or an enemy position
// computed from unobserved state.
export function order86(s,c,u,count=1,goal=u,target){
 if(!s.legacy86||!u||u.p!==c.p)return
 const row={unit:c.cmd==='train'?c.type:u.type,id:u.id,count,cmd:c.cmd}
 if(target)row.target=target
 if(c.cmd==='attackMove')row.role='advance'
 else if(c.cmd==='defend')row.role='guard'
 else if(c.cmd==='move')row.role=c.append?'waypoint':'move'
 else if(c.cmd==='research'||c.cmd==='operate')row.branch=c.branch
 record86(s,c.p,'order',goal,row)
}

export function kill86(s,e){
 const h=s.chronicle[e.p]
 if(!h||!h.id||h.id!==e.id)return
 h.kills++
 // A splash behind the fog must never identify the struck unit.
 record86(s,e.p,'kill',h,{rank:h.rank})
 if(h.kills===1||h.kills===3||h.kills===6)record86(s,e.p,'promotion',h,{rank:++h.rank})
}
// Save the shape of the march, including old bends, rather than keeping
// only its final leg. Drop the least significant detour at the point cap.
function trace(s,h,force=false){
 const path=h.route,[t,x,y]=path.at(-1)
 if(t===s.tick||!force&&(s.tick-t<10||(x-h.x)**2+(y-h.y)**2<1))return
 if(path.length>=56){
  let best=Infinity,index=1
  for(let i=1;i<path.length-1;i++){
   const [at,x,y]=path[i]
   if(at===h.fellAt||at===h.restoredAt)continue
   const [,u,v]=path[i-1],[,a,b]=path[i+1]
   const area=Math.abs((x-u)*(b-v)-(y-v)*(a-u))
   if(area<best){best=area;index=i}
  }
  path.splice(index,1)
 }
 path.push([s.tick,h.x,h.y])
}
function lost(s,p,h,role){
 if(h.screen86)release(s,p,h,'rescueFailed',role)
 if(h.tried86)delete h.tried86
 if(h.drone.credits)delete h.drone.credits
 h.phase='lost';h.drone.phase='lost'
 record86(s,p,'lost',h,{role,rank:h.rank})
 h.id=0
}
export function eliminated86(s,p){
 const h=s.chronicle[p]
 if(h.phase!=='lost')lost(s,p,h,'Core lost')
}
function fall(s,p,h,at){
 h.x=at.x;h.y=at.y
 h.fellAt=s.tick;trace(s,h,true)
 record86(s,p,'fallen',h,{rank:h.rank})
 if(h.returned||s.players[p].dead){lost(s,p,h,h.returned?'second loss':'Core lost');return}
 h.phase='rescue';h.id=0
 Object.assign(h.drone,{phase:'outbound',deadline:s.tick+RECORDING86,read:0,contested:false})
}
// When a ship or block goes down, record the passengers at its actual
// position. Their old pre-boarding coordinates may be on another island.
export function removed86(s,e){
 if(e.p<0)return
 const h=s.chronicle[e.p]
 if(!s.players[e.p].dead){
  const escaped=h.after58
  if(escaped&&!escaped.loss&&s.tick-escaped.tick<=100&&(escaped.id===e.id||e.passengers?.some(u=>u.id===escaped.id)))
   escaped.loss={tick:s.tick,x:e.x,y:e.y}
  const a=h.imprint57
  if(a&&!a.loss&&e.hp<=0&&(e.id===a.id||e.passengers?.some(u=>u.id===a.id)))a.loss={tick:s.tick,x:e.x,y:e.y}
  record86(s,e.p,'loss',e,{count:1+(e.passengers?.length||0)})
 }
 if(h.id&&(e.id===h.id||e.passengers?.some(u=>u.id===h.id)))fall(s,e.p,h,e)
}
export function captured86(s,e){
 const h=s.chronicle[e.p]
 if(h.id===e.id){h.x=e.x;h.y=e.y;lost(s,e.p,h,'captured')}
 else record86(s,e.p,'loss',e,{role:'captured'})
}

function fly(d,x,y,pace){
 const dx=x-d.x,dy=y-d.y,length=Math.sqrt(dx*dx+dy*dy)
 if(length<=pace){d.x=x;d.y=y;return true}
 d.x=round(d.x+dx*pace/length);d.y=round(d.y+dy*pace/length)
 return false
}
// Count a copy tick only when this single defender kept the link open.
// Ties go to the first to arrive. The temporary list lives for at most
// READ86 credited ticks and survives saving partway through the upload.
function protect(s,h,u){
 const credits=h.drone.credits??=[]
 let row=credits.find(a=>a.id===u.id)
 if(!row){
  const actor=D[u.type].building?'Post '+u.id:callSign86(h,u.id)
  row={id:u.id,unit:u.type,actor,at:s.tick,x:h.x,y:h.y,unitX:u.x,unitY:u.y,ticks:0}
  credits.push(row)
  if(!D[u.type].building)u.served86=u.p
 }
 row.ticks++
}
// Remember observed AA. Check the last-known ground for clearance,
// never the hidden unit or its power grid. The drone has no sight.
function contested(s,p,h,copy=false){
 const d=h.drone
 const rescue=s.initiative>=3
 let danger=d.hazards?.filter(a=>squared(a,h)<=25&&(!rescue||s.tick-a.seen<RECORDING86)&&!visible(s,p,a.x,a.y)),screen=null,shared=false
 for(const e of s.entities){
  if(e.p<0||e.hp<=0||e.embarked||e.build!==1||squared(e,h)>25)continue
  if(e.p===p){
   const d=D[e.type],pl=s.players[p]
   // Only the owner's power budget is known. A dark emplacement cannot
   // stand in for a soldier, even if the threat was seen by another unit.
   if(d.damage&&(!(s.series>=4)||!d.building||pl.power>=pl.used)){shared=!!screen;screen=e}
   continue
  }
  if(D[e.type].aa&&detected(s,p,e)&&(danger?.length||0)<8)(danger??=[]).push(rescue?{x:e.x,y:e.y,seen:s.tick}:{x:e.x,y:e.y})
 }
 if(danger?.length)d.hazards=danger
 else if(d.hazards)delete d.hazards
 if(copy&&d.hazards&&screen&&!shared)protect(s,h,screen)
 return !!d.hazards&&!screen
}

// Volunteer for a short detour, never change an order. A loaded transport,
// assigned sentry or soldier already carrying out a command cannot volunteer.
function available(s,e){
 const d=D[e.type]
 return e.hp>0&&!e.embarked&&d.speed&&d.damage&&(!d.domain||d.domain==='amphibious')&&
  !d.splash&&!e.passengers?.length&&!e.mission&&!e.post&&!e.watch&&!e.hold86&&
  !e.waypoints?.length&&!(e.commit86>s.tick)&&s.players[e.p].tech?.field?.unit!==e.id&&
  (e.order==='guard'||e.order==='attackMove')
}
function release(s,p,h,kind,why){
 const r=h.screen86,u=localUnit86(s,r.id),own=u?.p===p&&!u.embarked
 if(own&&u.action86?.kind==='rescue'){delete u.action86;delete u.role86;u.rest86=s.tick+12}
 // No coordinates from a captured soldier. The pickup itself is public
 // to this seat, even if sight of the volunteer has been lost.
 const who={id:r.id,unit:r.type,why}
 if(s.initiative>=4)who.actor=callSign86(h,r.id)
 record86(s,p,kind,own?u:h,who)
 delete h.screen86
}
// Estimate exposure over the remaining copy, using only observed weapons
// with range to this approach. Recheck in case a flank opens on the way.
const weapons=(s,p,h)=>nearby86(s,h.x,h.y,17).filter(v=>v.p>=0&&v.p!==p&&
  D[v.type].damage&&v.build===1&&detected(s,p,v))
function approachRisk(u,goal,threats,ticks){
 let risk=0
 for(const v of threats){
  const gun=D[v.type]
  if(!canHit(v,u)||squared(v,goal)>(gun.range+D[u.type].r)**2)continue
  const scale=D[u.type].infantry?gun.light:gun.heavy
  risk+=gun.damage*(scale||1)*Math.ceil(ticks/gun.period)/u.hp
 }
 return risk
}
function relay(s,p,h,danger){
 const d=h.drone,r=h.screen86,left=d.deadline-s.tick-(READ86-d.read)
 if(r){
  const u=localUnit86(s,r.id)
  if(!u||u.p!==p||u.hp<=0)return release(s,p,h,'rescueFailed','Volunteer lost')
  if(!available(s,u)||u.action86?.kind!=='rescue')return release(s,p,h,'stoodDown','Assignment changed')
  const gap=Math.sqrt(squared(u,h))
  if(!d.hazards||!danger&&gap>5)return release(s,p,h,'stoodDown',d.hazards?'Others on station':'Air threat cleared')
  if(u.hp<u.maxHp*.37||stress86(s,u)>=.83)return release(s,p,h,'rescueFailed','Under heavy fire')
  if((s.tick-r.start)%4===0&&approachRisk(u,r,weapons(s,p,h),READ86-d.read)>=.95)
   return release(s,p,h,'rescueFailed','Approach under fire')
  if(gap<=5||gap<r.best-.15){r.best=gap;r.last=s.tick}
  if(s.tick-r.last>=16||left<0)return release(s,p,h,'rescueFailed',left<0?'Too late to copy':'Route blocked')
  return
 }
 if(!danger||left<1||h.tried86?.length>=3||(s.tick-h.fellAt)%4)return
 const near=nearby86(s,h.x,h.y,12),threats=weapons(s,p,h)
 let best,score=Infinity
 for(const u of near){
  if(u.p!==p||!available(s,u)||u.action86||u.shelter86||u.rest86>s.tick||
    h.tried86?.includes(u.id)||u.hp<u.maxHp*.55||stress86(s,u)>=.58)continue
  const gap=Math.sqrt(squared(u,h))
  if(gap<=5||gap>12)continue
  const ticks=Math.ceil((gap-4.5)*10/D[u.type].speed)
  if(ticks>left)continue
  const x=round(h.x+4.15*(u.x-h.x)/gap),y=round(h.y+4.15*(u.y-h.y)/gap)
  const risk=approachRisk(u,{x,y},threats,READ86-d.read)
  const price=ticks+risk*35+stress86(s,u)*18
  if(risk>=.85||price>=score)continue
  score=price
  best={id:u.id,type:u.type,x,y,start:s.tick,last:s.tick,best:gap,until:d.deadline-1}
 }
 if(!best)return
 h.screen86=best
 ;(h.tried86??=[]).push(best.id)
 record86(s,p,'rescue',localUnit86(s,best.id),{why:'Anti-air threat at the recording'})
}
function requirement(s,p){
 const pl=s.players[p]
 if(!s.sites.some(q=>q.seen&(1<<p)))return 'Scout an ancient site'
 if(!pl.tech.levels.some(n=>n>=3))return 'Research Epoch III'
 if(!labReady(s,p))return 'Power a Research Centre'
 if(pl.units+pl.queued>=pl.cap)return 'Free one unit slot'
 return ''
}
export function status86(s,p){
 const h=s.chronicle?.[p]
 if(!h)return ''
 const d=h.drone
 if(h.phase==='active')return h.returned?'Reconstructed · back in command':'Drone in formation'
 if(h.phase==='lost')return h.history.findLast(e=>e.kind==='lost')?.role||'Signal lost'
 if(h.phase==='rescue'){
  if(d.phase==='inbound')return 'Recording secured · returning to Core'
  const task=h.screen86?(s.initiative>=4?callSign86(h,h.screen86.id):D[h.screen86.type].name)+(d.contested?' approaching':' on rescue duty'):
    d.contested?'Screen the drone':d.read?'Copying memory':'Drone returning for memory'
  return task+' · '+seconds(d.deadline-s.tick)
 }
 const issue=requirement(s,p)
 return 'Mesopotamian archive · '+(issue||(h.work>=workTicks?'Clear space around the Core':'Reconstructing · '+seconds(workTicks-h.work)))
}

// A returning officer can arrive at another open door on the same ring.
// Keep the rally side in peace. Forecast from observed rifles, vehicles and
// marked salvos alone. No knowledge of private cooldowns or power grids.
function returnRisk(s,core,type){
 const p=core.p,t=D[type],u={type,p,id:s.next}
 const seen=s.entities.filter(v=>v.hp>0&&!v.embarked&&v.build===1&&squared(v,core)<=20**2&&
  (v.p===p||detected(s,p,v)))
 const shots=s.salvos.filter(a=>a.p!==p&&a.at>s.tick&&squared(a,core)<8**2)
 const enemies=seen.filter(v=>v.p>=0&&v.p!==p&&canHit(v,u)&&
  squared(v,core)<=(D[v.type].range+t.r+5)**2)
 if(!enemies.length&&!shots.length)return null
 const guns=enemies.sort((a,b)=>squared(core,a)-squared(core,b)||a.id-b.id).slice(0,16)
 const cover=seen.filter(o=>squared(o,core)<9**2)
 return pt=>{
  u.x=pt.x;u.y=pt.y
  let cost=shots.some(a=>squared(a,pt)<=D.artillery.splash**2)?D.artillery.damage:0
  for(const v of guns){
   const d=D[v.type],reach=d.range+t.r
   if(squared(v,pt)>reach**2)continue
   cost+=d.damage*(d.light||1)*risk86(s,v,u,cover)
  }
  return Math.round(cost)
 }
}

export function tick86(s,byID,spawn,freeSpawn){
 const edge=worldSize(s.map)-.64
 for(let p=0;p<3;p++){
  const h=s.chronicle[p],d=h.drone
  if(h.phase==='lost')continue
  if(s.players[p].dead){lost(s,p,h,'Core lost');continue}
  if(h.phase==='active'){
   let u=byID.get(h.id)
   if(!u||u.embarked)u=s.entities.find(e=>e.p===p&&e.passengers?.some(v=>v.id===h.id))
   if(!u||u.hp<=0||u.p!==p)continue
   h.x=u.x;h.y=u.y;trace(s,h)
   if(h.returned)continue
   contested(s,p,h)
   const home=s.starts[p],dx=home.x-u.x,dy=home.y-u.y,k=4.5/Math.max(4.5,Math.sqrt(dx*dx+dy*dy))
   fly(d,round(Math.min(edge,Math.max(.64,u.x+dx*k))),round(Math.min(edge,Math.max(.64,u.y+dy*k))),.68)
   continue
  }
  const core=s.entities.find(e=>e.p===p&&e.type==='core'&&e.hp>0)
  if(!core)continue
  if(h.phase==='rescue'){
   if(d.phase==='outbound'){
    if(s.tick>=d.deadline){lost(s,p,h,'Recording expired');continue}
    const danger=contested(s,p,h,s.series>=4&&Math.sqrt(squared(d,h))<=.48)
    if(s.initiative>=3)relay(s,p,h,danger)
    if(!fly(d,h.x,h.y,.48))continue
    d.contested=danger
    if(!d.contested&&++d.read>=READ86){
     if(h.screen86)release(s,p,h,'screened','Held the pickup during the copy')
     if(h.tried86)delete h.tried86
     const protection=d.credits?.reduce((a,b)=>a.ticks>=b.ticks?a:b)
     if(protection)delete d.credits
     record86(s,p,'recovered',h,protection?{protection}:undefined)
     if(d.hazards)delete d.hazards
     d.phase='inbound'
    }
   }else if(fly(d,core.x,core.y,.68)){
    d.phase='docked';h.phase='archived'
    record86(s,p,'archived',core,{unit:h.type,id:0})
   }
   continue
  }
  if(requirement(s,p))continue
  if(h.phase==='archived'){
   h.phase='reconstruction'
   record86(s,p,'reconstruction',core,{unit:h.type,id:0})
  }
  if(h.work<workTicks){
   if(++h.work<workTicks)continue
  }else if((s.tick+p)%10)continue
  const pt=freeSpawn(s,core,h.type,true,s.series>=4&&returnRisk(s,core,h.type))
  if(!pt)continue
  const u=spawn(s,p,h.type,pt.x,pt.y)
  s.players[p].units++
  if(s.series>=7&&h.homeGuard){
   u.homeUntil=s.tick+200
   delete h.homeGuard
  }
  if(h.lesson86)h.lesson86.at+=s.tick-h.fellAt
  Object.assign(h,{phase:'active',returned:true,id:u.id,x:u.x,y:u.y,restoredAt:s.tick})
  trace(s,h,true)
  record86(s,p,'restored',u,{rank:h.rank,...(u.homeUntil?{role:'Home guard'}:{})})
 }
}
