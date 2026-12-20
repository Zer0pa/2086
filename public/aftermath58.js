// One bounded layer for the ground, line-of-fire geometry, and dispersing smoke.
// No unit handles or attacker identities. Tick times and rounded map coordinates
// are serialized, render clocks and spatial accelerators never enter the journal.
import {D,ceasefire,cloaked,setOrder} from './sim.js'
import {terrainAt} from './world.js'
import {forecast58} from './mist55.js'
import {prime61,through61} from './debris61.js'
import {impact57} from './ground57.js'

export const front58=s=>s.series>=9&&s.campaign?.format==='standard'&&s.initiative>=2
const round=x=>Math.round(x*1000)/1000
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const solid=k=>k==='rubble'||k==='wall'||k==='hull'
export function ruin58(s,x,y,r,kind){
 if(!front58(s))return
 const marks=s.ruins58??=[],hard=solid(kind)
 // Consolidate repeat strikes on the same ground. Never let a cosmetic
 // splash erase a useful shield or renew its protective lifetime.
 let replace=-1
 for(let i=0;i<marks.length;i++){
  const m=marks[i]
  if(Math.abs(m.x-x)<.8&&(m.x-x)**2+(m.y-y)**2<.56){
   if(!hard&&solid(m.kind)&&m.born+900>s.tick)return
   if(!hard&&m.kind===kind&&m.born+150>s.tick)return
   replace=i;break
  }
 }
 if(replace<0&&marks.length>=72){
  replace=marks.findIndex(o=>!solid(o.kind)||o.born+900<=s.tick)
  if(replace<0){if(!hard)return;replace=0}
 }
 if(replace>=0)marks.splice(replace,1)
 const m={x:round(x),y:round(y),r:round(r),born:s.tick,kind}
 marks.push(m)
 return m
}
export function haze58(s,x,y,screen=false){
 if(!front58(s))return
 const haze=s.haze58??=[]
 const sky=forecast58(s),wet=sky==='rain'||sky==='snow'
 const life=(screen?155:115)+(wet?-30:sky==='sun'?15:0)
 // Crosswind is shared by both sides and determined by weather and map.
 const dx=wet?.019:.012,dy=(s.seed&2?.006:-.006)
 // Merge at the source instead of stacking overdraw on a single cell.
 const ix=haze.findIndex(o=>(x-o.x)**2+(y-o.y)**2<1)
 if(ix>=0){
  if(!screen&&haze[ix].screen)return
  haze.splice(ix,1)
 }
 if(haze.length>=10)haze.splice(Math.max(0,haze.findIndex(a=>!a.screen)),1)
 haze.push({x:round(x),y:round(y),dx,dy,r:screen?2.1:.98,born:s.tick,until:s.tick+life,screen})
 return s.tick+life
}
export function drift58(s){
 const a=s.haze58
 for(let i=a.length-1;i>=0;--i){
  const h=a[i],left=h.until-s.tick
  if(left<=0){a.splice(i,1);continue}
  h.x=round(h.x+h.dx);h.y=round(h.y+h.dy)
  h.r=round(Math.min(1,left/30)*(h.screen?2.1+.35*Math.min(1,(s.tick-h.born)/30):.98+1.04*Math.min(1,(s.tick-h.born)/26)))
 }
 if(!a.length)delete s.haze58
}
// A rifle flash gives away a retreat. The pocket itself never hides a heavy
// chassis. The detector and proximity tests live alongside ground mist.
export function screened58(s,e){
 if(!s.haze58||!e||e.embarked||e.lastShot>s.tick-25)return false
 const d=D[e.type]
 if(!d?.infantry&&e.type!=='buggy')return false
 for(const h of s.haze58){
  const r=h.r-d.r
  if(r>0&&Math.abs(h.x-e.x)<r&&d2(h,e)<=r*r)return true
 }
 return false
}
export function loss58(s,e){
 if(!front58(s)||e.sold86||e.embarked||e.build<1||e.type==='spire'||e.p>=0&&s.players[e.p].dead&&e.type!=='core')return
 const d=D[e.type]
 if(d.infantry||cloaked(s,e))return
 const water=terrainAt(s,e.x,e.y)!==0
 const kind=water||e.type==='bridge'?'slick':e.type==='wall'?'wall':d.building?'rubble':d.domain==='air'?'ash':'hull'
 const r=Math.min(1.6,Math.max(.6,d.r*(d.building?.78:1)))
 const m=ruin58(s,e.x,e.y,r,kind)
 if(m&&s.series>=12&&kind==='hull'&&(d.damage&&d.hp>=400||e.type==='artillery')){
  m.fuel61=true
  if(e.hot61!=null)prime61(s,m,e.hot61)
 }
 if(kind!=='wall'&&(d.building||e.maxHp>=190))haze58(s,e.x,e.y)
}
// Secondary fragments stop at the nearest intact cross section. Direct hits,
// aircraft and the first victim of a Late Salvo retain their ordinary model.
export function blastScale58(s,at,t){
 if(!front58(s)||!D[t.type].infantry)return 1
 const x=t.x-at.x,y=t.y-at.y,l=x*x+y*y
 if(l<.16)return 1
 let scale=1
 const cut=(o,r,k)=>{
  const a=o.x-at.x,b=o.y-at.y
  if(Math.abs(a)>3.5||Math.abs(b)>3.5)return
  const dot=a*x+b*y
  if(dot<=0||dot>=l||a*a+b*b<r*r*.36)return
  if((a*y-b*x)**2<r*r*l)scale=Math.min(scale,k)
 }
 for(const o of s.entities)if(o!==at&&o.hp>0&&o.build===1&&o.type!=='bridge'&&D[o.type].building)cut(o,D[o.type].r,o.breach61&&through61(o,at)?.8:o.fracture60===2?.64:o.fracture60?.53:.42)
 for(const o of s.rocks)cut(o,o.r,.5)
 if(s.ruins58)for(const m of s.ruins58)if(solid(m.kind)&&m.born+900>s.tick)cut(m,m.r,m.wear59?.825:.65)
 if(scale<1)t.blast58={until:s.tick+15,scale}
 return scale
}

// Resolve once per impact, after all its fragments. The first blast
// shears off the shoulders, the second leaves a passable scorch mark.
// Neither can renew an old ruin or affect the order of the victim list.
export function erode59(s,at,r,by){
 if(!(s.series>=10)||!front58(s))return
 // A blast cuts the Goliath's temporary roadway beneath the footprint.
 // A unit already in transit retains the ordinary five-tick grace period.
 if(s.series>=12&&s.roads?.length){
  for(let i=s.roads.length-1;i>=0;--i)if(d2(s.roads[i],at)<r*r)s.roads.splice(i,1)
 }
 if(!s.ruins58)return
 for(const m of s.ruins58){
  if(!solid(m.kind)||m.born+900<=s.tick||d2(at,m)>=r*r)continue
  if(m.fuel61&&by!=null)prime61(s,m,by)
  if(m.wear59){m.wear59=2;m.kind='scar'}
  else{m.wear59=1;m.r=round(m.r*.8)}
 }
}

export function fieldOrder58(s,u,cmd){
 const p=u?.p,pl=s.players[p],dig=cmd==='dig58'
 if(!front58(s)||!pl||pl.dead||!u||u.hp<=0||u.embarked||u.build!==1||!D[u.type].infantry||dig&&u.type!=='engineer')return
 const wait=dig?'digUntil58':'smokeUntil58'
 let reason=''
 if(ceasefire(s))reason='Wait for the ceasefire to end'
 else if(pl[wait]>s.tick)reason='Ready in '+Math.ceil((pl[wait]-s.tick)/10)+'s'
 else if(terrainAt(s,u.x,u.y)!==0)reason='Choose dry ground'
 else if(dig&&pl.money<75)reason='Earthwork needs 75 credits'
 else if(dig&&!impact57(s,u,true))reason='Too close to another pit'
 else{
  if(dig){pl.money-=75;pl[wait]=s.tick+200}
  else{
   const until=haze58(s,u.x,u.y,true)
   pl[wait]=s.tick+600
   if(s.series>=10&&D[u.type].damage){
    // Leave a player's retreat route intact. Release a stale pursuit or
    // post so the soldier cannot walk back out to answer a distant shot.
    if(u.order!=='move')setOrder(u,'guard')
    u.quiet59=until
   }
  }
 }
 s.events.push({type:'field58',dig,p,id:u.id,x:u.x,y:u.y,reason})
}
