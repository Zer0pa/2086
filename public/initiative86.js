// Short, local reactions for idle guards and fighting advances. All choices
// are recorded on the unit or its seat, so a save mid-dodge resumes exactly.
// Explicit move, focus fire, hold, stop, loading, field work and waypoint
// sequences belong to the player. A new command clears a reaction at once.
import {D,canGarrison,canHit,cloaked,detected,setOrder,visible} from './sim.js'
import {roadSurface} from './highway.js'
import {bridgesFor,terrainAt,waterAt,worldSize} from './world.js'
import {record86,volunteer86} from './legacy86.js'
import {nearby86,sensed86,localUnit86} from './local86.js'
import {extraction60,emergency59} from './fireline59.js'
import {team58,inReach58} from './cover86.js'
import {adjust59,support58,findCover57,choose86,protected86,screening86,learn86,reviewWithdrawal86,reassess86} from './tactics86.js'

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const q=n=>Math.round(10000*n)/10000
const ground=e=>!D[e.type].domain||D[e.type].domain==='amphibious'
const fighter=e=>e.hp>0&&!e.embarked&&D[e.type].damage&&D[e.type].speed&&ground(e)
const loose=(s,e)=>fighter(e)&&!(s.series>=10&&e.quiet59>s.tick)&&!e.hold86&&!e.watch&&!e.waypoints?.length&&!(e.commit86>s.tick)&&
 (e.order==='guard'||e.order==='attackMove')&&s.players[e.p].tech?.field?.unit!==e.id
// Only the strategic planner asks this. A command from a player is always
// authoritative, even a second command to the very same destination.
export function defer86(s,e,c){
 if(!s.initiative||!e||e.hp<=0||e.embarked)return false
 // A real escape from a marked impact may supersede any local plan.
 if(c.cmd==='move'&&s.salvos.some(a=>a.p!==e.p&&a.at>=s.tick&&dist(e,a)<2.5**2&&dist(c,a)>2.5**2))return false
 if(e.rear61)return true
 if(s.series>=11&&s.players[e.p].ai&&e.notes86?.p===e.p&&e.notes86.fallBack60>s.tick)return true
 if(s.series>=7&&e.homeUntil>s.tick)return true
 return !!(e.shelter86?.until>s.tick||loose(s,e)&&(e.action86?.until>=s.tick||volunteer86(s,e)))
}
function point(s,x,y){
 const end=worldSize(s.map)-.64
 return {x:q(Math.min(end,Math.max(.64,x))),y:q(Math.min(end,Math.max(.64,y)))}
}

// Turn the formation to face the march. Put armour between the objective
// and the supporting guns. Keep the old footprint and formation centre.
export function formation86(s,units,x,y){
 if(units.length<3)return
 const front=[],line=[],guns=[]
 let u=0,v=0
 for(const e of units){
  if(!fighter(e))return
  u+=e.x;v+=e.y
  if(e.type==='artillery')guns.push(e)
  else if(!D[e.type].infantry&&e.type!=='buggy')front.push(e)
  else line.push(e)
 }
 const dx=x-u/units.length,dy=y-v/units.length,d=Math.sqrt(dx*dx+dy*dy)
 if(d<5)return
 const w=Math.ceil(Math.sqrt(units.length)),rows=Math.ceil(units.length/w),slots=new Map()
 let k=0
 for(const row of [front,line,guns])for(const e of row){
  const n=Math.floor(k/w),span=Math.min(w,units.length-n*w)
  const ahead=((rows-1)/2-n)*1.14,side=(k%w-(span-1)/2)*1.14
  const spot=point(s,x+(dx*ahead-dy*side)/d,y+(dy*ahead+dx*side)/d)
  // No knowledge of a distant coast before contact.
  if(D[e.type].domain||!visible(s,e.p,spot.x,spot.y)||!waterAt(s,spot.x,spot.y))slots.set(e.id,spot)
  k++
 }
 return slots
}

// Choose a nearby parallel lane only when it makes forward progress.
// Look no farther than a few already visible tiles. Reusing the same
// short steering point prevents switching sides on successive steps.
export function lane86(s,e,goal,far){
 if(e.order!=='attackMove'||!fighter(e)||far<36||e.waypoints?.length||e.stall>6||e.hold86)return goal
 if(e.lane86&&e.lane86.until>s.tick&&dist(e,e.lane86)>.48**2)return e.lane86
 if(e.lane86)delete e.lane86
 if((s.tick+e.id)%8||roadSurface(s,e.x,e.y))return goal
 const length=Math.sqrt(far),u=(goal.x-e.x)/length,v=(goal.y-e.y)/length
 // Keep one travel lane on a service road rather than steering every
 // member of a broad formation into the same strip of pavement.
 if(e.flank86)return goal
 for(const offset of (e.id%2?[-.92,.92]:[.92,-.92])){
  const a=point(s,e.x+2.9*u-offset*v,e.y+2.9*v+offset*u)
  if(dist(a,goal)>=far||!roadSurface(s,a.x,a.y)||!roadSurface(s,a.x+u,a.y+v))continue
  if(!D[e.type].domain&&waterAt(s,(e.x+a.x)/2,(e.y+a.y)/2))continue
  e.lane86={...a,until:s.tick+12}
  return e.lane86
 }
 return goal
}

function clear(s,e,to){
 const radius=D[e.type].r
 // These samples stay inside this unit's own sight radius. Never reject
 // a sidestep on the strength of a hidden enemy in the collision graph.
 if(!D[e.type].domain)for(let i=1;i<=6;i++){
  if(waterAt(s,e.x+(to.x-e.x)*i/6,e.y+(to.y-e.y)*i/6))return false
 }
 for(const r of s.rocks)if(dist(to,r)<(radius+r.r+.1)**2&&visible(s,e.p,r.x,r.y))return false
 const obstacles=s.initiative?nearby86(s,to.x,to.y,3):s.entities
 for(const b of obstacles)if(b.hp>0&&D[b.type].building&&b.type!=='bridge'&&
   dist(to,b)<(radius+D[b.type].r+.12)**2&&detected(s,e.p,b))return false
 return true
}

function away(s,e,threat,r,accept,score){
 let x=e.x-threat.x,y=e.y-threat.y
 if(x===0&&y===0){x=e.id%2?1:-1;y=e.id%4<2?1:-1}
 const k=r/Math.sqrt(x*x+y*y),u=x*k,v=y*k,side=e.id%2?1:-1
 let best,value=0
 const angles=[0,side,-side,side*1.8,-side*1.8]
 if(score)angles.push(side*6,-side*6)
 for(const off of angles){
  const scale=1/Math.sqrt(1+off*off)
  const at=point(s,e.x+(u-v*off)*scale,e.y+(v+u*off)*scale)
  if(dist(at,e)<=3||dist(at,threat)<=dist(e,threat)||!clear(s,e,at)||accept&&!accept(at))continue
  if(!score)return at
  const gain=score(at)
  if(gain>value){best=at;value=gain}
 }
 return best
}

const duties={screen:'Rear guard',withdraw:'Falling back',rejoin:'Rejoining',rescue:'Drone escort',
 cover:'Taking cover',evade:'Evading',regroup:'Regrouping'}
function react(s,e,kind,at,until){
 e.action86={kind,x:at.x,y:at.y,until}
 if(s.initiative){
  Object.assign(e.action86,{since:s.tick,progress:s.tick,best:dist(e,at)})
  e.action86.why=at.why||(kind==='evade'?'Incoming salvo':'Bridge lost')
  if(s.initiative>=3)e.role86=duties[kind]
 }else e.rest86=until+65
 e.target=null
}
// Each accepted destination reserves its footprint for the next soldier.
// Leave existing tasks in force when there is no safer, reachable spot.
export function orderCover57(s,p,ids){
 let count=0
 const group=s.series>=9&&s.campaign?.format==='standard',moving=[]
 const units=Array.from(new Set(ids),id=>localUnit86(s,id)).filter(e=>e&&e.p===p)
 // Wounded soldiers and those still reloading move first. A stable ID
 // tiebreak keeps box selection and a reversed selection equivalent.
 if(group)units.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||b.cd-a.cd||a.id-b.id)
 for(const e of units){
  if(!fighter(e)||!D[e.type].infantry||e.post||e.mission||e.order==='escort'||
    e.homeUntil>s.tick||e.unfold>s.tick||s.players[p].tech?.field?.unit===e.id)continue
  const at=findCover57(s,e)
  if(!at)continue
  setOrder(e,'guard')
  const travel=Math.ceil(15*Math.sqrt(dist(e,at))/D[e.type].speed)
  react(s,e,'cover',{...at,why:'Ordered · '+at.material},s.tick+travel+60)
  Object.assign(e.action86,at,{ordered57:true})
  if(group){
   const i=moving.findIndex(u=>dist(e,u)<25)
   if(i>=0&&e.hp>e.maxHp*.6&&e.cd<=2&&support58(s,e))e.action86.watch58=moving.splice(i,1)[0].id
   // A third ready weapon can fire once before joining a moving pair.
   else if(s.series>=11&&e.hp>e.maxHp*.6&&e.cd<=1&&
     units.some(u=>u!==e&&u.action86?.since===s.tick&&u.action86.watch58&&dist(e,u)<25)&&
     support58(s,e))e.action86.watch58=e.id
   else moving.push(e)
  }
  record86(s,p,'cover',e,{why:e.action86.why,count:1})
  count++
 }
 return count
}
function incoming(s,e){
 for(const shot of s.salvos){
  if(shot.p===e.p||shot.at<=s.tick||shot.at-s.tick>30||dist(e,shot)>2.1**2)continue
  const to=away(s,e,shot,3.1)
  if(!to||s.salvos.some(a=>a.p!==e.p&&dist(to,a)<=2.1**2))continue
  react(s,e,'evade',to,shot.at)
  record86(s,e.p,'evade',to,{unit:e.type,id:e.id,role:'salvo'})
  return
 }
}

// Keep the whole approach within the infantryman's own sight, including
// for amphibious Marines. A guard must not cross a channel or bridge to
// find cover. Only an explicit garrison order can make that commitment.
export function localCover86(s,e,b){
 if(!canGarrison(e,b)||dist(e,b)>36||!detected(s,e.p,b)||b.hp<=b.maxHp*.4)return false
 for(let i=0;i<=48;i++){
  if(terrainAt(s,e.x+(b.x-e.x)*i/48,e.y+(b.y-e.y)*i/48)!==0)return false
 }
 return true
}
function enterCover(s,e,b,group){
 const plan={anchor:e.anchor,post:e.post||null,until:s.tick+35,group}
 setOrder(e,'garrison',null,b.id)
 e.shelter86=plan
}
export function cancelCover86(e){
 const plan=e.shelter86
 setOrder(e,'guard')
 e.anchor=plan.anchor
 if(plan.post)e.post=plan.post
}
// Count pending direct orders too, including a friendly Engineer still
// marching in from outside this neighbourhood. Enemy orders are private.
function berths(s,p,b){
 const crew=b.passengers.slice()
 for(const u of s.entities)if(u.p===p&&u.order==='garrison'&&u.target===b.id&&u.hp>0)crew.push(u)
 return D.block.capacity-crew.length-(crew.some(u=>u.type==='engineer')?0:1)
}
// A deliberate Guard-area order can position a small fire team indoors
// before contact. Preserve two sentries outdoors, the Engineer's berth,
// and any spaces already claimed by friendly orders on the way in.
export function guard86(s,posted){
 if(posted.length<3||posted[0].post.target!=null)return
 const p=posted[0].p,site=posted[0].post,h=s.chronicle[p]
 const squad=posted.filter(e=>D[e.type].infantry&&fighter(e)&&s.players[p].tech.field?.unit!==e.id)
 if(squad.length<3)return
 if(s.initiative){
  const group=++h.serial
  for(const u of squad)u.post.watch86=group
  if(!arrive(s,squad,group)){
   // Keep only the explicit order and its members, never a hidden building.
   const travel=Math.max(...squad.map(u=>Math.sqrt(dist(site,u))/D[u.type].speed))
   ;(h.approaches??=[]).push({group,ids:squad.map(u=>u.id),until:s.tick+90+Math.ceil(18*travel)})
  }
  return
 }
 let chosen,team,near=16
 for(const b of s.entities){
  if(b.type!=='block'||dist(b,site)>=near||!detected(s,p,b))continue
  const slots=berths(s,p,b)
  if(slots<1)continue
  const first=squad.filter(e=>localCover86(s,e,b))
   .sort((a,c)=>dist(a,b)-dist(c,b)||a.id-c.id)
  if(!first.length)continue
  chosen=b;near=dist(b,site);team=first.slice(0,Math.min(slots,2,squad.length-2))
 }
 if(!chosen)return
 const group=++h.serial
 for(const u of squad){
  u.post.watch86=group
  if(team.includes(u))enterCover(s,u,chosen,group)
 }
 ;(h.musters??=[]).push({group,block:chosen.id,ids:squad.map(u=>u.id)})
}
// Wait for the second entrant to reach a real doorway. Split only the
// survivors still on this exact order. At least two remain outdoors.
function arrive(s,squad,group,expired=false){
 const {p,post:site}=squad[0],h=s.chronicle[p]
 const here=squad.every(u=>dist(u,u.anchor)<2.5)
 if(squad.length>=3&&!expired){
  const blocks=nearby86(s,site.x,site.y,4).filter(b=>b.type==='block'&&detected(s,p,b))
    .sort((a,b)=>dist(a,site)-dist(b,site)||a.id-b.id)
  for(const b of blocks){
   const local=squad.filter(u=>!u.action86&&localCover86(s,u,b))
    .sort((a,c)=>dist(a,b)-dist(c,b)||a.id-c.id)
   if(!local.length)continue
   const n=Math.min(2,squad.length-2,berths(s,p,b))
   if(n<1||local.length<n&&!here)continue
   for(const u of local.slice(0,n))enterCover(s,u,b,group)
   ;(h.musters??=[]).push({group,block:b.id,ids:squad.map(u=>u.id)})
   return true
  }
  if(!here)return false
 }
 for(const u of squad)delete u.post.watch86
 return true
}
function checkPosts(s,p,h,byID){
 const pending=h.approaches
 for(let i=pending.length-1;i>=0;i--){
  const {group,ids,until}=pending[i]
  const squad=ids.map(id=>byID.get(id)).filter(u=>u?.p===p&&u.hp>0&&!u.embarked&&u.post?.watch86===group&&
   s.players[p].tech.field?.unit!==u.id)
  if(!squad.length||arrive(s,squad,group,until<=s.tick))pending.splice(i,1)
 }
 if(!pending.length)delete h.approaches
}
// Two assigned soldiers can reach the door on different ticks. Report
// only real occupants after both have entered, diverted, or been recalled.
function settled(s,p,h,byID){
 for(let i=h.musters.length-1;i>=0;i--){
  const {group,block,ids}=h.musters[i]
  if(ids.some(id=>byID.get(id)?.shelter86?.group===group&&byID.get(id).hp>0))continue
  h.musters.splice(i,1)
  const b=byID.get(block)
  if(!b||b.p!==p||b.hp<=0)continue
  const inside=b.passengers.filter(u=>ids.includes(u.id))
  if(!inside.length)continue
  const outside=ids.filter(id=>{
   const u=byID.get(id)
   return u?.p===p&&u.hp>0&&!u.embarked&&u.post?.watch86===group
  }).length
  record86(s,p,'shelter',b,{id:inside[0].id,unit:inside[0].type,role:'watch',target:'block',count:inside.length,outside})
 }
 if(!h.musters.length)delete h.musters
}

function pressure(s,e){
 let foe,close=Infinity,outnumbered=0,shelter,room=26,support
 const line=[]
 for(const a of s.entities){
  if(a.hp<=0||a.embarked)continue
  const d=dist(a,e)
  if(d>81)continue
  const spec=D[a.type]
  if(a.type==='block'&&D[e.type].infantry&&e.order==='guard'&&!e.post?.watch86&&d<room&&
    (!e.post||dist(e.anchor,a)<16)&&localCover86(s,e,a)){
   shelter=a;room=d
  }
  if(a.p===e.p){
   if(d<=36&&fighter(a))line.push(a)
   if(spec.building&&spec.damage&&a.build===1&&d<49)support=a
  }else if(a.p>=0&&spec.damage&&canHit(a,e)&&d<=(spec.range+2)**2&&detected(s,e.p,a)){
   outnumbered++
   if(d<close){foe=a;close=d}
  }
 }
 if(!foe)return
 // Entrench only on guard duty with a visible, usable shelter. Existing
 // garrison mechanics enforce actual berths, ownership, reach and combat.
 if(shelter&&(e.post||e.hp<=e.maxHp*.62)){
  enterCover(s,e,shelter,0)
  return
 }
 if(line.length>3||outnumbered<=line.length||e.hp>e.maxHp*.55)return
 const ids=[]
 for(const u of line){
  if(!loose(s,u)||u.action86||u.rest86>s.tick||u.post&&dist(u.anchor,u)>9)continue
  const to=away(s,u,foe,u.post?2.8:4.5)
  if(!to)continue
  // Retreat into the firing envelope of a nearby friendly defence where
  // possible. Fallback positions stay close enough to return to the post.
  if(support&&dist(support,to)<dist(u,support)){
   const side=u.id%2===0?.65:-.65
   const cover=point(s,(support.x+to.x)/2+side,(support.y+to.y)/2)
   if(dist(cover,u)<25&&dist(cover,foe)>dist(u,foe)&&clear(s,u,cover))Object.assign(to,cover)
  }
  react(s,u,'withdraw',to,s.tick+34)
  ids.push(u.id)
 }
 if(ids.length)record86(s,e.p,'withdraw',e,{count:ids.length,role:'outnumbered'})
}

const geometry={point,clear,away,localCover86,berths}

// Keep the commanded order, goal and guard anchor intact. Arrival means a
// short firing position, never an indefinite wait or a chase out of cover.
function finish(s,e,failed=false){
 const a=e.action86
 if(failed)learn86(s,e,a,false)
 delete e.action86
 delete e.role86
 e.rest86=s.tick+(failed?6:a.kind==='evade'?4:24)
}
// Cover one short bound. The normal combat path still decides whether a
// shot is legal. A hit, lost contact, interruption or the partner's arrival
// releases the second soldier to move. No shared queue survives an order.
function covering58(s,e,a){
 const lead=localUnit86(s,a.watch58)
 if(!lead||lead.p!==e.p||lead.hp<=0||lead.embarked||lead.action86?.kind!=='cover'||
    lead.action86.arrived||lead.action86.since>a.since||dist(e,lead)>36||
    e.silenced>s.tick||e.unfold>s.tick||e.lastHit>=a.since||s.tick-a.since>=(lead===e?1:6))return false
 const target=support58(s,e)
 if(!target)return false
 e.target=target
 a.progress=s.tick
 return true
}
function proceed(s,e,steer){
 const a=e.action86
 let d=dist(e,a)
 if(s.series>=6&&a.kind==='withdraw'&&D[e.type].infantry&&!a.arrived&&d>.4**2&&
   s.tick>a.since&&(s.tick-a.since)%3===0){
  const exit=reviewWithdrawal86(s,e,a,geometry)
  if(!exit){finish(s,e,true);return false}
  if(exit!==a){
   d=dist(e,exit)
   Object.assign(a,exit,{revised:true,progress:s.tick,best:d})
  }
 }
 if(a.kind==='rescue'){
  if(!volunteer86(s,e)){finish(s,e);return false}
  if(dist(e,s.chronicle[e.p])<4.9**2){a.arrived=true;a.arrival??=s.tick;return false}
  delete a.arrived
 }else{
  if(a.ward||a.ally){
   const friend=localUnit86(s,a.ward||a.ally)
   if(!friend||friend.p!==e.p||friend.hp<=0||friend.embarked||dist(e,friend)>81||
     a.ward&&e.hp<e.maxHp*.45){finish(s,e);return false}
   if((s.tick-a.since)%4===0&&s.tick>a.since){
    if(!clear(s,e,a)){finish(s,e,true);return false}
    if(a.ward&&!screening86(s,e,a,friend)||a.ally&&dist(a,friend)>25){finish(s,e);return false}
   }
  }
  const releasing=!!a.watch58
  if(releasing){
   if(covering58(s,e,a))return false
   delete a.watch58
   e.target=null
  }
  // A faster pursuer can stay in range for the entire retreat. Stop
  // for one normal shot when the weapon is ready, never from concealment.
  // The next tick releases the pause and resumes the original route.
  if(a.kind==='withdraw'&&!a.arrived&&!releasing&&d>.4**2&&team58(s,e)&&e.cd===0&&
     !(e.unfold>s.tick||e.silenced>s.tick||cloaked(s,e))){
   const target=support58(s,e,true)
   if(target){a.watch58=e.id;e.target=target;return false}
  }
  // Check the soldier's actual firing position on arrival. A nominal
  // near miss can lie outside the lip or just beyond weapon range.
  const team=a.kind==='cover'&&team58(s,e)
  // One step short can already be a legal firing position. Stop there
  // only after the live geometry, gun range and friendly spacing agree.
  const settled=team&&!a.arrived&&d>=.04**2&&d<.37**2&&a.lane58&&
   s.tick>a.since&&protected86(s,e,a,true)
  if(settled){a.x=e.x;a.y=e.y}
  const landed=settled||d<(team ? .04 : .4)**2
  const due=(s.tick-a.since)%3===0&&s.tick>a.since
  if(team&&s.series>=10&&a.arrived&&due&&!a.adjusted59){
   const next=adjust59(s,e,a)
   if(next){
    Object.assign(a,next)
    delete a.arrived
    delete a.arrival
    e.target=null
    steer(s,e,a)
    return true
   }
  }
  // Don't abandon a casualty's cover. Release a fit autonomous rifle
  // after a full reload if the firing lane has disappeared.
  if(s.series>=12&&team&&a.arrived&&due&&!a.ordered57&&e.hp>.4*e.maxHp&&
    s.tick-a.arrival>=Math.max(6,D[e.type].period)&&!e.cd&&!support58(s,e)){
   finish(s,e);return false
  }
  if(a.kind==='cover'&&!settled&&(due||releasing||team&&landed&&!a.arrived)&&
    !protected86(s,e,a,team&&(landed||a.arrived))){
   finish(s,e,true);return false
  }
  if(landed){
   if(!a.arrived){
    a.arrived=true
    a.arrival??=s.tick
    // A completed player dash establishes a new guard point. On failure,
    // keep the original anchor instead of walking back into the threat.
    if(a.ordered57)e.anchor={x:e.x,y:e.y}
    learn86(s,e,a,true)
    if(a.kind!=='evade')a.until=Math.min(a.until,s.tick+(a.ordered57?60:a.kind==='cover'?24:12))
   }
   return false
  }
  if(a.arrived&&d<.65**2)return false
  delete a.arrived
  if(d<a.best-.04){a.progress=s.tick;a.best=d}
  if(s.tick-a.progress>=12){finish(s,e,true);return false}
 }
 steer(s,e,a)
 return true
}

// Keep the same action across at most one further leg. Its first
// landing remains observable for a tick before any continuation.
function checkLanding(s,e,a){
 if(!a?.arrived||a.kind!=='withdraw'||!D[e.type].infantry||
    s.tick!==a.arrival+1&&s.tick!==a.until&&!(a.urgent59&&!a.extra&&e.lastHit>=s.tick-1))return
 const next=reassess86(s,e,a,geometry)
 if(!next)return
 if(next.pause){
  a.paused=true
  a.until+=40
  a.why='Watching the route back'
  return
 }
 const best=dist(e,next),travel=Math.ceil(15*Math.sqrt(best)/D[e.type].speed)
 Object.assign(a,next,{extra:true,revised:true,best,since:s.tick,progress:s.tick,until:s.tick+travel+18})
 delete a.arrived
 delete a.arrival
 e.target=null
 record86(s,e.p,'withdraw',e,{why:next.why,count:1,continued:true})
}

function decide(s,e,steer){
 if(s.series>=6)checkLanding(s,e,e.action86)
 if(e.action86&&e.action86.until<s.tick)finish(s,e,!e.action86.arrived)
 if(s.salvos.length&&e.action86?.kind!=='evade')incoming(s,e)
 // A new hit can change the odds before the next scheduled poll or the
 // end of an autonomous dash. Retain player orders and the original goal.
 if(s.series>=10&&team58(s,e)&&(e.lastHit>=s.tick-1||e.hp<=.32*e.maxHp&&(s.tick+e.id)%5===0)){
  const to=emergency59(s,e,geometry)
  if(to){
   if(e.action86)finish(s,e,!e.action86.arrived)
   const travel=Math.ceil(15*Math.sqrt(dist(e,to))/D[e.type].speed)
   react(s,e,to.kind,to,s.tick+travel+18)
   Object.assign(e.action86,to)
   if(s.series>=11)guardBound60(s,e)
   record86(s,e.p,to.kind,e,{why:to.why,count:1})
  }
 }
 if(!e.action86){
  const r=volunteer86(s,e)
  if(r&&r.start===s.tick-1&&!e.post){
   react(s,e,'rescue',{x:r.x,y:r.y,why:'Screening the recording'},r.until)
  }else if(!(e.rest86>s.tick)&&(e.id+s.tick)%5===0&&(s.initiative>=2||s.tick-e.lastHit<=14)){
   const at=choose86(s,e,geometry)
   if(!at)return false
   if(at.kind==='shelter'){enterCover(s,e,at.block,0);return true}
   const travel=Math.ceil(15*Math.sqrt(dist(e,at))/D[e.type].speed)
   react(s,e,at.kind,at,s.tick+travel+18)
   Object.assign(e.action86,at)
   record86(s,e.p,at.kind,e,{why:at.why,count:1})
  }
 }
 return e.action86?proceed(s,e,steer):false
}

export function respond86(s,e,steer){
 if(!loose(s,e)){
  if(s.initiative&&e.action86){delete e.action86;delete e.role86}
  return false
 }
 if(s.initiative)return decide(s,e,steer)
 if(e.action86&&e.action86.until<s.tick)delete e.action86
 if(s.salvos.length&&e.action86?.kind!=='evade')incoming(s,e)
 if(!e.action86&&!(e.rest86>s.tick)&&(e.id+s.tick)%5===0&&s.tick-e.lastHit<=14)pressure(s,e)
 if(e.order==='garrison')return true
 const action=e.action86
 if(!action)return false
 if(dist(e,action)>.36**2)steer(s,e,action)
 return true
}

// On a witnessed collapse the free section nearest each bank falls back
// along the bridge axis. Keep the members on their own bank and leave
// explicit marches and passengers alone.
export function retreat86(s,span){
 const deck=bridgesFor(s.map)[span.bridgeIndex]
 if(!deck)return
 const dx=Math.cos(deck.a),dy=Math.sin(deck.a)
 const groups=[[],[],[]]
 for(const u of s.entities){
  if(D[u.type].domain||!loose(s,u)||u.action86||u.post)continue
  const x=u.x-span.x,y=u.y-span.y,t=x*dx+y*dy,side=y*dx-x*dy
  if(Math.abs(t)>deck.length/2+2.8||Math.abs(side)>deck.width/2+1.2)continue
  if(!visible(s,u.p,span.x,span.y))continue
  const k=t<0?-1:1
  const goal=point(s,u.x+dx*k*3.6-dy*side*.22,u.y+dy*k*3.6+dx*side*.22)
  if(!clear(s,u,goal))continue
  react(s,u,'regroup',goal,s.tick+24)
  if(u.order==='guard')u.anchor=goal
  groups[u.p].push(u)
 }
 for(const group of groups)if(group.length){
  const first=group[0]
  record86(s,first.p,'regroup',first,{role:'bridge',count:group.length})
 }
}

// A destination can be abandoned without the group ever discovering what
// blocked it. Aggregate just the affected friendly IDs, with no reason
// inferred from the live navigation grid or unseen parts of the map.
export function stalled86(s,e){
 const h=s.chronicle[e.p],route=e.squad86
 if(!route)return
 if(s.initiative>=3&&e.goal){
  // Remember the attempted direction here, not a distant obstacle inferred
  // from the pathfinder. Explicit marches always ignore this memory.
  const k=Math.min(1,3.6/Math.sqrt(dist(e,e.goal)))
  learn86(s,e,{kind:'route',x:e.x+k*(e.goal.x-e.x),y:e.y+k*(e.goal.y-e.y)},false)
 }
 const pending=h.stalls??=[]
 let group=pending.find(g=>g.route===route)
 if(!group){
  if(pending.length===16)pending.shift()
  pending.push(group={route,emitAt:s.tick+6,ids:[]})
 }
 if(!group.sent&&!group.ids.includes(e.id))group.ids.push(e.id)
}
export function flushSections86(s,byID){
 for(let p=0;p<3;p++){
  const h=s.chronicle[p]
  if(s.players[p].dead)continue
  if(s.initiative&&h.approaches&&s.tick%4===0)checkPosts(s,p,h,byID)
  if(h.musters)settled(s,p,h,byID)
  if(!h.stalls?.length)continue
  for(const g of h.stalls){
   if(g.sent||g.emitAt>s.tick)continue
   g.sent=true
   const ids=g.ids.filter(id=>{
    const u=byID.get(id)
    return u&&u.p===p&&u.hp>0&&!u.embarked&&u.squad86===g.route
   })
   if(ids.length){
    record86(s,p,'stalled',byID.get(ids[0]),{count:ids.length})
    s.events[s.events.length-1].ids=ids
   }
  }
  while(h.stalls.length&&h.stalls[0].emitAt+180<s.tick)h.stalls.shift()
 }
}

// An AI commander may replace its own march or hold, spending the same
// Smoke cooldown as a player. This runs before any incoming commands.
export function extract60(s,e,command){
 const p=e.p,pl=s.players[p]
 // A fresh hit can close an exit. Reassess once, after there has been
 // time to clear the first arc. Do not strand a soldier in a loop.
 const second=e.notes86?.p===p&&e.notes86.fallBack60>s.tick
 if(!pl.ai||pl.dead||!fighter(e)||second&&!(s.series>=12&&e.hp<=.25*e.maxHp&&
   e.order==='guard'&&e.notes86.fallBack60<=s.tick+50&&!e.notes86.twice61&&!e.action86)||
    e.post||e.watch||e.mission||e.homeUntil>s.tick||
    e.unfold>s.tick||e.quiet59>s.tick||e.waypoints?.length||e.action86?.ordered57||
    pl.tech?.field?.unit===e.id||!['guard','move','attackMove'].includes(e.order)||
    e.action86&&['evade','rescue'].includes(e.action86.kind))return
 const plan=extraction60(s,e,geometry)
 if(!plan)return
 command(s,{p,ids:[e.id],cmd:'move',...plan.to})
 if(plan.smoke&&!(pl.smokeUntil58>s.tick))command(s,{p,id:e.id,cmd:'smoke58'})
 const notes=e.notes86?.p===p?e.notes86:(e.notes86={p})
 notes.fallBack60=s.tick+60
 if(s.series>=12){
  if(second)notes.twice61=true
  else if(notes.twice61)delete notes.twice61
  e.role86='Breaking contact'
 }
 notes.break=s.tick
 guardBound60(s,e)
}

// One fit teammate can hold a live firing lane while a casualty clears
// it. Give up movement for one exchange, never chase a lost contact.
function guardBound60(s,e){
 const near=sensed86(s,e,7)
 if(near.some(u=>u.p===e.p&&(u.action86?.ward===e.id||u.rear61?.aid===e.id)))return
 let guard,soonest=6
 for(const u of near){
  const marcher=s.series>=12&&s.players[e.p].ai&&D[u.type].infantry&&u.order==='move'&&
    !u.waypoints?.length&&!u.rear61&&!u.hold86&&u.cd<=2&&u.hp>0&&!u.quiet59&&
    !(u.notes86?.fallBack60>s.tick)&&s.players[e.p].tech?.field?.unit!==u.id
  if(u===e||u.p!==e.p||!marcher&&!loose(s,u)||u.action86||u.post||u.homeUntil>s.tick||u.mission||
    u.cd>=soonest||u.hp<u.maxHp*.6||u.passengers?.length||D[u.type].splash||
    u.unfold>s.tick||u.silenced>s.tick||cloaked(s,u)||volunteer86(s,u))continue
  if(!near.some(t=>t.p>=0&&t.p!==u.p&&inReach58(u,t)&&inReach58(t,e)))continue
  guard=u
  soonest=u.cd
 }
 if(!guard)return
 if(guard.order==='move'){
  guard.rear61={since:s.tick,aid:e.id}
  guard.role86='Covering a casualty'
  return
 }
 const where={x:guard.x,y:guard.y,why:'Covering a withdrawal'}
 react(s,guard,'screen',where,s.tick+10)
 guard.action86.ward=e.id
 record86(s,e.p,'screen',guard,{why:where.why,count:1})
}
