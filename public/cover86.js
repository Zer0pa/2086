// Physical cover and short-term pressure. Forecasts use a soldier's sensed
// neighbourhood only. The hit path reads live geometry, never a saved plan.
import {D,canHit,cloaked,detected} from './sim.js'
import {danger61,glance61,through61} from './debris61.js'
import {potential59} from './vapour59.js'
import {terrainAt,worldSize} from './world.js'
import {nearby86,sensed86} from './local86.js'
import {officer86} from './legacy86.js'

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const q=n=>Math.round(10000*n)/10000
const land=d=>!d.domain||d.domain==='amphibious'
const soldier=e=>D[e.type].speed&&D[e.type].damage&&land(D[e.type])
const hulls=new Set(['tank','goliath','mech','peregrine'])
const armour=e=>D[e.type].apc||hulls.has(e.type)
const direct=e=>land(D[e.type])&&e.type!=='artillery'
const radius=o=>o.r??D[o.type].r
const wreck=o=>o.type&&o.r!=null
const material=o=>o.kind||(o.dug?'earthwork':o.crater?'crater':!o.type?'rock':wreck(o)?'wreck':o.type==='wall'?'wall':D[o.type].building?'building':'armour')

// Outcrops are static for the lifetime of a layout. Rebuild on a new chart,
// including restoration from a snapshot. No cache keys enter game state.
const charts=new WeakMap()
function obstacles(s,e,near){
 let chart=charts.get(s.rocks)
 if(!chart||chart.count!==s.rocks.length){
  chart={count:s.rocks.length,bins:new Map()}
  for(const o of s.rocks){
   const cell=Math.floor(o.x/8)+32*Math.floor(o.y/8)
   if(!chart.bins.has(cell))chart.bins.set(cell,[])
   chart.bins.get(cell).push(o)
  }
  charts.set(s.rocks,chart)
 }
 const list=[],reach=Math.min(8,D[e.type].sight)
 const x=Math.floor(e.x/8),y=Math.floor(e.y/8)
 for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
  const bin=chart.bins.get(i+j*32)
  if(bin)for(const o of bin)if(dist(o,e)<=reach*reach)list.push(o)
 }
 for(const a of near)if(a.id!==e.id&&a.hp>0&&!a.embarked&&a.type!=='bridge'&&
   (D[a.type].building||armour(a)))list.push(a)
 for(const o of s.wrecks86||[])if(o.until>s.tick&&dist(o,e)<=reach*reach)list.push(o)
 if(s.ruins58&&D[e.type].infantry)for(const o of s.ruins58){
  if(o.born+900>s.tick&&Math.abs(o.x-e.x)<=reach&&(o.kind==='hull'||o.kind==='wall'||o.kind==='rubble')&&dist(o,e)<=reach*reach)list.push(o)
 }
 if(s.craters57&&D[e.type].infantry)for(const o of s.craters57)if(o.until>s.tick&&dist(o,e)<=reach*reach)list.push(o)
 return list
}

// Project the obstacle onto the shot segment, then intersect its apparent
// width with the target's footprint. A grazing corner shields only part of a
// squad member. The nearer the soldier to the far face, the better the cover.
function shield(from,to,o){
 if(o.crater)return D[to.type].infantry&&dist(o,to)<=o.r*o.r&&dist(from,o)>(o.r+1.5)**2 ? .30 : 0
 const hull=o.type&&!D[o.type].building
 if(o.type&&(o.hp<=0||o.build<1||o.id===from.id||o.id===to.id))return 0
 if(hull&&(!D[to.type].infantry||!wreck(o)&&o.p!==to.p))return 0
 const r=radius(o),size=D[to.type].r,dd=dist(o,to)
 if(dd>(r+size+1.35)**2||dist(o,from)<=r*r)return 0
 const dx=from.x-to.x,dy=from.y-to.y,x=o.x-to.x,y=o.y-to.y
 const l2=dx*dx+dy*dy,dot=x*dx+y*dy
 if(dot<=0||dot>=l2)return 0
 const edge=r+size-Math.abs(x*dy-y*dx)/Math.sqrt(l2)
 if(edge<=0)return 0
 const span=Math.min(1,r/size,edge/(2*size))
 const gap=Math.max(0,Math.sqrt(dd)-r-size-.25)
 return (o.kind==='rubble'?.36:o.kind==='wall'?.34:o.kind==='hull'||wreck(o)?.25:hull?.32:o.breach61&&through61(o,from)?.18:o.fracture60===2?.24:o.fracture60?.36:.48)*span*(1-gap/1.1)*(o.wear59?.5:1)
}
function line(from,to,list,hit){
 if(!direct(from)||!soldier(to)&&to.type!=='engineer')return 1
 let best=0
 for(const o of list){
  const strength=shield(from,to,o)
  if(strength>best){best=strength;if(hit){hit.kind=material(o);hit.obstacle=o}}
 }
 // Ignore sub-percent grazes which would read as a 0% shield in the HUD.
 return best<.01?1:q(1-best)
}

export function risk86(s,shooter,target,near,observer=target){
 if(!(s.initiative>=2)||!direct(shooter)||!soldier(target))return 1
 return line(shooter,target,obstacles(s,observer,near))
}
export function exposure86(s,shooter,target){
 if(!(s.initiative>=2)||!direct(shooter)||!soldier(target)&&!(target.type==='engineer'&&team58(s,target)))return 1
 const list=obstacles(s,target,nearby86(s,target.x,target.y,4.2))
 const hit={},base=line(shooter,target,list,hit)
 const scale=base<1&&s.series>=12&&team58(s,target)?glance61(s,shooter,target,hit.obstacle,base):base
 if(scale<1)target.cover86={kind:hit.kind,until:s.tick+12,scale}
 else if(target.cover86)delete target.cover86
 return scale
}

// Pressure is stored as thousandths. No polling, position history or shooter
// identity. A unit under sustained fire can be suppressed while still fit.
function remaining(s,e){
 const a=e.shock86
 return a?Math.max(0,a.value-11*(s.tick-a.tick)):0
}
export function stress86(s,e){
 return s.initiative>=2?remaining(s,e)/1000:0
}
function pulse(s,e,n,mode){
 // A direct hit supersedes this tick's strongest near miss. Subsequent
 // collateral impacts cannot count the same shell again. Deaths are distinct.
 const previous=e.shock86?.tick===s.tick?e.shock86.ring:0
 if(mode==='near'&&(previous<0||n<=previous))return
 const resolve=s.initiative>=4?1-.25*officer86(s,e):1
 const subtract=mode&&previous>0?previous:0
 const value=remaining(s,e)+Math.round(Math.max(0,n-subtract)*resolve)
 const ring=mode==='hit'?-1:mode==='near'?n:previous
 e.shock86={tick:s.tick,value:Math.min(1000,value),ring}
}
export function shock86(s,shooter,target,amount){
 if(!(s.initiative>=2)||target.p<0||target.p===shooter.p||amount<=0)return
 if(target.hp>0&&soldier(target))pulse(s,target,155+Math.min(340,amount/target.maxHp*1000),'hit')
 // A committed Salvo has its own impact point. Private hits never reveal
 // a hidden attacker to the rest of the squad.
 if(shooter.at!=null)return
 if((target.hp<=0||cloaked(s,shooter)||potential59(s,shooter)||dist(target,shooter)>D[target.type].sight**2)&&!detected(s,target.p,shooter))return
 const blast=D[shooter.type].splash||0,r=blast?blast+1.65:1.85
 for(const u of nearby86(s,target.x,target.y,r)){
  if(u.p!==target.p||u.id===target.id||!soldier(u))continue
  pulse(s,u,Math.round((blast?220:85)*(1-.65*dist(u,target)/(r*r))),'near')
 }
}
// Also called for actual unopposed impacts with no casualties, including a
// marked Salvo which missed. Intercepted rounds never reach this path.
export function blast86(s,point,radius,p,includeCentre=false){
 if(!(s.initiative>=2))return
 const reach=radius+1.65
 for(const e of nearby86(s,point.x,point.y,reach)){
  if(e.p===p||!soldier(e))continue
  const d=dist(e,point)
  if(d>radius*radius)pulse(s,e,Math.round(190-100*d/(reach*reach)),'near')
  else if(includeCentre)pulse(s,e,325,'hit')
 }
}
export function loss86(s,e){
 if(!(s.initiative>=2)||e.sold86||e.hp>0)return
 if(e.type==='bridge'){blast86(s,e,2,-1,true);return}
 if(e.p<0||s.players[e.p].dead||!soldier(e))return
 // A brief, passable infantry screen at the actual site of a lost hull.
 // Keep the field sparse and the lifetime identical to the visible scrap.
 if(!(s.series>=9&&s.campaign?.format==='standard')&&armour(e)&&!cloaked(s,e)&&terrainAt(s,e.x,e.y)===0){
  const {id,p,type,x,y}=e
  s.wrecks86=(s.wrecks86||[]).filter(o=>o.until>s.tick).slice(-15)
  s.wrecks86.push({id,p,type,x,y,r:D[type].r,until:s.tick+100})
 }
 for(const u of nearby86(s,e.x,e.y,5))if(u.p===e.p&&soldier(u)){
  if(s.initiative>=3)u.casualty86=s.tick
  pulse(s,u,Math.round(295-7*dist(e,u)))
 }
}

function clear(s,e,to,list,near){
 if(s.falls61&&danger61(s,e,to))return false
 const r=D[e.type].r,end=worldSize(s.map)-.64
 if(to.x<.64||to.y<.64||to.x>end||to.y>end||e.post&&dist(e.anchor,to)>9)return false
 if(s.salvos.some(a=>a.p!==e.p&&dist(a,to)<=2.1**2))return false
 const dx=to.x-e.x,dy=to.y-e.y,dd=dx*dx+dy*dy
 for(const o of list){
  // A ruin can screen the shot but has no collision hull.
  if(o.crater||o.kind)continue
  const solid=!o.type||D[o.type].building
  if(dist(o,to)<(r+radius(o)+.08)**2)return false
  if(!solid||dd<.04)continue
  const u=((o.x-e.x)*dx+(o.y-e.y)*dy)/dd
  if(u>0&&u<1&&(e.x+u*dx-o.x)**2+(e.y+u*dy-o.y)**2<(r+radius(o)+.04)**2)return false
 }
 for(const a of near){
  if(a.id===e.id||!D[a.type].speed||!land(D[a.type]))continue
  const gap=(r+D[a.type].r+.14)**2
  if(dist(a,to)<gap||a.p===e.p&&a.action86?.until>=s.tick&&dist(a.action86,to)<gap)return false
 }
 // A short dash cannot silently commit even a Marine to a channel or deck.
 for(let i=0;i<=24;i++)if(terrainAt(s,e.x+dx*i/24,e.y+dy*i/24)!==0)return false
 return true
}
// One survey per withdrawal. Share the cover geometry and sight-limited
// obstacle list across candidate lanes and the mid-route check.
export function withdrawalField86(s,e,near){
 const list=obstacles(s,e,near)
 return {
  clear(to){
   if(!clear(s,e,to,list,near))return false
   for(const shot of s.salvos)if(shot.p!==e.p){
    const dx=to.x-e.x,dy=to.y-e.y
    const t=((shot.x-e.x)*dx+(shot.y-e.y)*dy)/(dx*dx+dy*dy)
    if(t>0&&t<1&&(e.x+t*dx-shot.x)**2+(e.y+t*dy-shot.y)**2<=2.1**2)return false
   }
   return true
  },
  exposure:(from,to)=>line(from,to,list)
 }
}
// A sensed contact may be shared by an ally beyond this soldier's sight.
// The observer's own clear view avoids a second team-wide sight search.
function facing(s,e,foe){
 if(!(s.initiative>=2)||!foe||foe.p<0||foe.p===e.p||foe.hp<=0||foe.embarked||foe.build<1)return false
 if(!direct(foe)||!canHit(foe,e)||!soldier(e)||e.hp<=0||e.embarked)return false
 return !cloaked(s,foe)&&!potential59(s,foe)&&dist(e,foe)<=D[e.type].sight**2||detected(s,e.p,foe)
}
// Only new Standard infantry use the coordinated drill. Positions are
// picked from sensed geometry. No rival orders or weapon timers enter it.
export const team58=(s,e)=>s.series>=9&&s.campaign?.format==='standard'&&s.initiative>=2&&D[e.type].infantry
export const inReach58=(e,t,at=e)=>canHit(e,t)&&dist(at,t)<=(D[e.type].range+D[t.type].r)**2

// A straight dash may cut a marked impact or enter a second gun's arc
// even when both ends look safe. Reject the whole chord in that case.
function crosses(e,at,point,r){
 const u=at.x-e.x,v=at.y-e.y
 const f=Math.max(0,Math.min(1,((point.x-e.x)*u+(point.y-e.y)*v)/(u*u+v*v)))
 return (e.x+u*f-point.x)**2+(e.y+v*f-point.y)**2<=r*r
}
function open58(s,e,at,near,foe){
 for(const shot of s.salvos)if(shot.p!==e.p&&crosses(e,at,shot,2.1))return false
 for(const u of near){
  if(u===foe||u.p<0||u.p===e.p||u.build!==1||!canHit(u,e))continue
  const reach=D[u.type].range+D[e.type].r
  if(dist(u,e)>reach*reach&&crosses(e,at,u,reach))return false
 }
 return true
}
// Project the closest entry onto the inside lip. Additional points face
// the threat, with paired shoulders so the second rifle can still fire.
function rim(e,o,u,v){
 const x=e.x-o.x,y=e.y-o.y,d=Math.sqrt(x*x+y*y)||1
 return [[(x*u+y*v)/d,(y*u-x*v)/d],[-.91,.41],[-.91,-.41],[-.5,.86],[-.5,-.86],...pockets]
}
// Probe the rear face and both shoulders of at most six local obstacles.
// The same shot model rates the approach, final protection and return fire.
const pockets=[[0,0],[1,0],[0,1],[0,-1],[-1,0]]
const faces=[[1,0],[.8,.6],[.8,-.6],[.5,.866],[.5,-.866]]
export function cover86(s,e,foe,near){
 if(!facing(s,e,foe)||!near.includes(foe))return null
 const list=obstacles(s,e,near),now=line(foe,e,list)
 const range=(D[e.type].range+D[foe.type].r)**2
 const team=team58(s,e)
 const threats=near.filter(u=>u!==foe&&u.p>=0&&u.p!==e.p&&u.build===1&&canHit(u,e)&&
   dist(e,u)<(D[u.type].range+2)**2).slice(0,3)
 let best=null,tried=0
 for(const o of list){
  const r=o.crater ? (team?o.r-.12:.84) : radius(o)+D[e.type].r+.22
  if(dist(e,o)>(r+3.6)**2||o.build<1||o.walking||o.id===foe.id||
   o.type&&!D[o.type].building&&(!wreck(o)&&o.p!==e.p||!D[e.type].infantry))continue
  const d=Math.sqrt(dist(o,foe))
  if(d<=radius(o)||++tried>6)continue
  const u=(o.x-foe.x)/d,v=(o.y-foe.y)/d
  for(const [a,b] of o.crater?(team?rim(e,o,u,v):pockets):faces){
   const at={x:q(o.x+r*(a*u-b*v)),y:q(o.y+r*(b*u+a*v)),id:e.id,p:e.p,type:e.type}
   const travel=dist(e,at)
   if(travel<(team ? .06 : .42)**2||travel>3.6**2)continue
   if(team&&(o.until!=null||o.kind)){
    const expires=o.until??o.born+900
    if(expires<=s.tick+Math.ceil(13*Math.sqrt(travel)/D[e.type].speed)+2)continue
   }
   const gain=now-1+shield(foe,at,o)
   if(gain<.13||!clear(s,e,at,list,near))continue
   if(team&&!open58(s,e,at,near,foe))continue
   const back=dist(at,foe)<=range&&canHit(e,foe)?line(at,foe,list):0
   const mid={x:(e.x+at.x)/2,y:(e.y+at.y)/2,id:e.id,p:e.p,type:e.type}
   const crossing=line(foe,mid,list)
   let score=.38+.84*gain+.12*back-.048*Math.sqrt(travel)-.14*(crossing-now)
   if(team){
    // Prefer a short covered shot over a longer, slightly safer detour.
    if(back)score+=.22-.03*Math.sqrt(travel)
    if(crossing>now+.1)continue
    // Don't leave contact before either side can fire.
    if(!back&&!inReach58(foe,e)&&!inReach58(e,foe)&&dist(at,foe)>D[e.type].sight**2&&e.hp>e.maxHp*.4)continue
   }
   for(const t of threats)if(dist(at,t)<=(D[t.type].range+D[e.type].r)**2)score-=.07*line(t,at,list)
   if(score>.32&&score>(best?.score||0)){
    best={x:at.x,y:at.y,score:q(score),source:o.id??null,material:material(o)}
    if(team&&back)best.lane58=true
   }
  }
 }
 return best
}
export function validCover86(s,e,foe,action,near,spot=action){
 if(!facing(s,e,foe))return false
 near??=sensed86(s,e,10)
 const list=obstacles(s,e,near),at={x:spot.x,y:spot.y,id:e.id,type:e.type,p:e.p}
 if(team58(s,e)){
  if(action.lane58&&!inReach58(e,foe,at))return false
  if(dist(e,at)>0&&!open58(s,e,at,near,foe))return false
  // When the original shield falls, recheck the same landing against
  // freshly visible debris. No concealed source or new destination.
  if(s.ruins58&&action.source!=null&&!list.some(o=>o.id===action.source)){
   const debris=list.find(o=>o.kind&&o.born>=action.since&&shield(foe,at,o)>.12)
   if(!debris||!clear(s,e,at,list,near))return false
   action.source=null
   action.material=debris.kind
   if(action.ordered57)action.why='Ordered · '+debris.kind
   return true
  }
 }
 return list.some(o=>(o.id??null)===action.source&&(!action.material||action.material===material(o))&&shield(foe,at,o)>.12)&&clear(s,e,at,list,near)
}

// A contact can close and stop between two soldiers' range circles. The
// second rifle may have an equally protected shot a fraction of a tile away.
// Intersect the weapon circle with the current shield. Never extend its life
// or cross another gun's arc to follow a target moving out of the fight.
export function shift59(s,e,foe,a,near){
 if(!facing(s,e,foe)||!canHit(e,foe))return
 const d=Math.sqrt(dist(foe,e)),reach=D[e.type].range+D[foe.type].r
 if(d<=reach||d>reach+.85||!near.some(u=>u.p===e.p&&dist(e,u)<36&&
   (inReach58(foe,u)||inReach58(u,foe))))return
 if(near.some(u=>u.p>=0&&u.p!==e.p&&inReach58(e,u)))return
 const list=obstacles(s,e,near)
 const shields=list.filter(o=>(o.id??null)===a.source&&material(o)===a.material&&shield(foe,e,o)>.12)
 if(!shields.length)return
 const danger=near.filter(u=>u.p>=0&&u.p!==e.p&&u.build===1&&canHit(u,e)&&
   (u===foe||inReach58(u,e))).map(u=>[u,line(u,e,list)])
 const dx=(e.x-foe.x)/d,dy=(e.y-foe.y)/d
 for(const side of [0,.09,-.09,.21,-.21,.4,-.4,.64,-.64]){
  const radial=Math.sqrt((reach-.035)**2-side*side)
  const at={x:q(foe.x+dx*radial-dy*side),y:q(foe.y+dy*radial+dx*side),id:e.id,p:e.p,type:e.type}
  const travel=dist(e,at)
  if(travel>.9**2||!inReach58(e,foe,at))continue
  const arrival=s.tick+Math.ceil(13*Math.sqrt(travel)/D[e.type].speed)
  if(arrival>a.until||!shields.some(o=>(o.until??(o.kind?o.born+900:Infinity))>arrival+2&&shield(foe,at,o)>.12))continue
  const mid={...at,x:(e.x+at.x)/2,y:(e.y+at.y)/2}
  if(danger.some(([u,risk])=>line(u,at,list)>risk||line(u,mid,list)>risk))continue
  if(!clear(s,e,at,list,near)||!open58(s,e,at,near,foe))continue
  if(near.some(u=>u!==e&&D[u.type].speed&&land(D[u.type])&&crosses(e,at,u,D[e.type].r+D[u.type].r+.06)))continue
  return {x:at.x,y:at.y,lane58:true,adjusted59:true,best:travel,progress:s.tick}
 }
}
