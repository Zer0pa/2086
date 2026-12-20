// A block has one permanent roof failure and a terminal foundation failure.
// No polling of healthy blocks. The next deadline, damage stage and seat
// credited for the final break travel with the structure in a replay.
import {D,canHit,detected,emit,setOrder} from './sim.js'
import {terrainAt,worldSize} from './world.js'
import {haze58} from './aftermath58.js'
import {breach61,danger61} from './debris61.js'

const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const round=x=>Math.round(x*10000)/10000
export function fracture60(s,b,by,source){
 if(!(s.series>=11)||s.campaign?.format!=='standard'||b.hp<=0||b.p<0||b.fall60)return
 const stage=b.hp<=b.maxHp*.25?2:b.hp<=b.maxHp*.6?1:0
 if(!stage||b.fracture60===stage)return
 b.fracture60=stage
 if(stage===2){
  b.fall60={at:s.tick+30,by}
  b.repair=false
 }
 const face=stage===1&&s.series>=12?breach61(s,b,source,by):null
 emit(s,'fracture60',b,b,{stage,...face})
 if(s.initiative>=2)haze58(s,b.x,b.y)
}

// Sixteen doorways on the first ring. No teleport to an outer ring if a
// cordon, cliff, water or other evacuees block the way. The tie break is
// clockwise after the bearing towards home. A landing uses the real
// collision bodies, but only *detected* guns influence route selection.
const doors=[[1,0],[.9239,.3827],[.7071,.7071],[.3827,.9239]]
 .flatMap(([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]])
export function doorway60(s,b,u){
 const r=D[u.type].r,reach=D.block.r+r+.22,side=worldSize(s.map),p=b.p
 const home=s.starts[p],near=[],guns=[]
 for(const v of s.entities){
  if(v===b||v.hp<=0||v.embarked)continue
  const d=dist(b,v),def=D[v.type]
  if(d<25&&v.type!=='bridge'&&def.domain!=='air'&&!(v.type==='mole'&&v.walking))near.push(v)
  if(v.p>=0&&v.p!==p&&v.build===1&&d<=(def.range+r+reach+.01)**2&&canHit(v,u)&&detected(s,p,v))guns.push(v)
 }
 let best,cost=Infinity
 outer:for(const [dx,dy] of doors){
  const pt={x:round(b.x+dx*reach),y:round(b.y+dy*reach)}
  if(pt.x<.62||pt.y<.62||pt.x>side-.62||pt.y>side-.62)continue
  for(const o of near)if(dist(o,pt)<(D[o.type].r+r+.065)**2)continue outer
  for(const o of s.rocks)if(dist(o,pt)<(o.r+r+.065)**2)continue outer
  // Survey the corridor as well as the endpoint, even for Marines.
  for(let j=1;j<=20;j++)if(terrainAt(s,b.x+dx*reach*j/20,b.y+dy*reach*j/20)!==0)continue outer
  let danger=s.falls61&&danger61(s,u,pt)?300:0
  for(const a of s.salvos)if(a.p!==p&&a.at>s.tick&&dist(a,pt)<=D.artillery.splash**2)danger+=D.artillery.damage
  for(const gun of guns){
   const def=D[gun.type],d=dist(gun,pt)
   if(d<=(def.range+r)**2)danger+=def.damage*(def.light??1)*(1+.5/(1+d))
  }
  // Prefer extra stand-off, then home, in a lull.
  const value=danger+(home?dist(home,pt)*1e-7:0)
  if(value<cost){best=pt;cost=value}
 }
 return best
}

// Run after all strikes and boarding on this tick. A just-escaped soldier
// cannot fire a second time or participate twice in a capture. Leave their
// weapon cooldown and actual health alone. A lethal hit beats any deadline.
export function evacuate60(s,b,byID){
 const {at,by}=b.fall60
 if(s.tick>=at){
  b.hp=0
  if(b.p>=0){s.players[b.p].losses++;s.players[by].kills++}
  return
 }
 const crew=b.passengers
 if(!crew.length||(at-s.tick)%5)return
 // An Engineer holds a second way out. Release the most wounded first.
 const count=crew.some(v=>v.type==='engineer')?2:1
 for(let n=0;n<count&&crew.length;n++){
  let first=crew[0]
  for(const v of crew){
   if(v.type==='engineer'&&first.type!=='engineer')continue
   const d=v.hp*first.maxHp-first.hp*v.maxHp
   if(first.type==='engineer'&&v.type!=='engineer'||d<0||!d&&v.id<first.id)first=v
  }
  const at=doorway60(s,b,first)
  if(!at)break
  crew.splice(crew.indexOf(first),1)
  delete first.embarked
  first.x=at.x;first.y=at.y
  setOrder(first,'guard')
  first.commit86=s.tick+45
  s.entities.push(first);byID.set(first.id,first)
  emit(s,'escape60',b,first,{person:first.id})
 }
}
