// Sparse, shared battlefield events. One entry per pending fall, sympathetic
// explosion or patch of burning fuel. A breach has a bearing, never a gun ID.
// Renderers only receive the subset inside today's observed ground.
import {D,braced,detected,emit,visible} from './sim.js'
import {blastScale58,erode59,haze58,ruin58} from './aftermath58.js'
import {forecast58} from './mist55.js'
import {terrainAt,worldSize} from './world.js'
import {shock86} from './cover86.js'

const q=n=>Math.round(n*10000)/10000
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const normal=[[1,0],[.7071,.7071],[0,1],[-.7071,.7071],[-1,0],[-.7071,-.7071],[0,-1],[.7071,-.7071]]
const armed=s=>s.series>=12&&s.initiative>=2&&s.campaign?.format==='standard'
function schedule(s,a){
 const queue=s.falls61??=[]
 // Earlier warnings always stand. No replacing a danger under a moving unit.
 if(queue.length<16){queue.push(a);return true}
}
export function through61(block,from){
 const {nx,ny}=block.breach61,x=from.x-block.x,y=from.y-block.y,dot=x*nx+y*ny
 // A 90-degree sector, including its edges.
 return dot>0&&dot*dot>=.49999*(x*x+y*y)
}
export function breach61(s,b,source,p){
 if(!armed(s)||!source||d2(b,source)<.01)return
 // Avoid creating a compass to a shooter the occupants could not detect.
 // Salvos and Ion Bloom give an impact point, never the launch bearing.
 if(source.type&&source.at==null&&!detected(s,b.p,source))return
 const dx=source.x-b.x,dy=source.y-b.y
 let best=-Infinity,face
 for(const v of normal){
  const dot=dx*v[0]+dy*v[1]
  if(dot>best){best=dot;face=v}
 }
 const [nx,ny]=face
 b.breach61={nx,ny}
 const x=q(b.x+2.27*nx),y=q(b.y+2.27*ny),end=worldSize(s.map)-.8
 if(x>=.8&&y>=.8&&x<=end&&y<=end&&terrainAt(s,x,y)===0){
  const a={x,y,r:.96,kind:'slab',at:s.tick+8,p,ox:b.x,oy:b.y}
  // Never throw masonry through a second building or across a water channel.
  if(!s.entities.some(e=>e.hp>0&&e!==b&&D[e.type].building&&d2(a,e)<(D[e.type].r+.74)**2)&&
   !s.rocks.some(o=>d2(a,o)<(o.r+.74)**2)&&terrainAt(s,b.x+1.8*nx,b.y+1.8*ny)===0)schedule(s,a)
 }
 return {nx,ny}
}
export function prime61(s,m,p){
 if(!m.fuel61||m.born+100<=s.tick||!(p>=0)||!s.players[p])return
 delete m.fuel61
 if(schedule(s,{kind:'cook',x:m.x,y:m.y,p,r:2.2,at:s.tick+18}))m.cook61=true
}
export function danger61(s,e,to){
 if(!s.falls61)return false
 for(const a of s.falls61){
  if(d2(a,e)>100||!visible(s,e.p,a.x,a.y))continue
  const dx=to.x-e.x,dy=to.y-e.y,l=dx*dx+dy*dy
  // Check the point of arrival and the likely spot when the blast lands.
  // Allow an escape already in progress that moves away from the source.
  const travel=Math.max(.001,Math.sqrt(l)),f=Math.min(1,(a.at-s.tick)*D[e.type].speed/(10*travel))
  const before=d2(e,a),after=d2(to,a),r2=a.r*a.r
  if(after<=r2||before>r2&&(e.x+dx*f-a.x)**2+(e.y+dy*f-a.y)**2<=r2)return true
  if(a.kind==='burn'&&before>r2&&l>0){
   const t=Math.min(1,Math.max(0,((a.x-e.x)*dx+(a.y-e.y)*dy)/l))
   if((e.x+dx*t-a.x)**2+(e.y+dy*t-a.y)**2<=r2)return true
  }
 }
 return false
}
// A single radial impulse. Exposure is evaluated before eroding any of the
// cover that caught it. Burning fuel is a smaller ground footprint, with
// one sample per second. No propagation to more fuel or automatic targeting.
function strike(s,a,damage){
 const burn=a.kind==='burn',slab=a.kind==='slab'
 const proxy={type:'artillery',p:-1,at:s.tick}
 for(const e of s.entities){
  const d=D[e.type]
  if(e.hp<=0||e.p<0||e.embarked||d.building||d.domain==='air'||d.domain==='sea'||e.type==='mole'&&e.walking)continue
  const dist=d2(e,a)
  if(dist>a.r*a.r||terrainAt(s,e.x,e.y)!==0)continue
  const resistance=(d.infantry?1:.36)*(braced(s,e)?.75:1)
  const fragments=burn?1:blastScale58(s,a,e)
  const value=burn?8:(slab?38:56)*(1-.65*dist/(a.r*a.r))
  const before=e.hp
  damage(s,e,Math.max(1,Math.round(value*resistance*fragments)))
  const amount=before-e.hp
  if(!amount)continue
  emit(s,'hit',e,a,{attacker:0,debris61:a.kind,amount})
  shock86(s,proxy,e,amount)
  if(e.hp<=0){
   s.players[e.p].losses++
   if(e.p!==a.p)s.players[a.p].kills++
  }
 }
}
export function settle61(s,damage){
 const queue=s.falls61
 for(let i=0;i<queue.length;){
  const a=queue[i]
  if(a.at>s.tick){i++;continue}
  const {kind,x,y}=a
  if(kind!=='burn')s.events.push({type:kind+'61',p:-1,id:0,unit:kind==='slab'?'block':'tank',x,y,tx:x,ty:y})
  strike(s,a,damage)
  if(kind==='slab'){
   // Do not replace a vehicle or useful wall with a falling slab. Existing
   // foundations stay solid. Loose masonry is passable cover, not a new wall.
   if(!s.ruins58?.some(m=>d2(a,m)<.56&&m.born+900>s.tick&&['hull','wall','rubble'].includes(m.kind))&&
     !s.entities.some(e=>e.hp>0&&D[e.type].building&&d2(a,e)<(D[e.type].r+.74)**2)){
    const m=ruin58(s,x,y,.74,'rubble')
    if(m)m.slab61=true
   }
  }else if(kind==='cook'){
   erode59(s,a,a.r)
   haze58(s,x,y)
   const sky=forecast58(s),wet=sky==='rain'||sky==='snow'
   a.kind='burn';a.at=s.tick+10;a.until=s.tick+(wet?20:sky==='sun'?50:40);a.r=1.13
   i++;continue
  }else if(a.at<a.until){
   a.at+=10;i++;continue
  }
  queue.splice(i,1)
 }
 if(!queue.length)delete s.falls61
}
// Only the strongest intervening object can shed the shot. At grazing
// incidence steel diverts more energy than stone. The reflected ray is
// visual only. The protected unit still absorbs the penetrating fraction.
const rounds=new Set(['rifle','marine','scout','guard','buggy','tank','mech','turret','anvil','tide','ghost','peregrine'])
export function glance61(s,from,to,o,scale){
 if(!o||o.crater||o.wear59||o.kind==='rubble'||!rounds.has(from.type))return scale
 const steel=o.kind==='hull'||o.kind==='wall'||o.type==='wall'||o.type&&!D[o.type].building
 if(!steel&&o.type)return scale
 const radius=o.r??D[o.type].r,x=to.x-from.x,y=to.y-from.y,dx=o.x-from.x,dy=o.y-from.y
 const n=Math.sqrt(x*x+y*y)
 if(!n)return scale
 const u=x/n,v=y/n,offset=dx*v-dy*u,fraction=Math.abs(offset)/radius
 if(fraction<.72||fraction>=1)return scale
 const along=dx*u+dy*v-Math.sqrt(Math.max(0,radius*radius-offset*offset))
 if(along<=0||along>=n)return scale
 const a=from.x+u*along,b=from.y+v*along,nx=(a-o.x)/radius,ny=(b-o.y)/radius
 const dot=2*(nx*u+ny*v)
 const x1=q(a),y1=q(b),x2=q(a+1.1*(u-dot*nx)),y2=q(b+1.1*(v-dot*ny))
 // Carry the visibility of the actual shot, including concealed targets.
 const ev=s.events[s.events.length-2]
 if(ev?.type==='fire'&&ev.id===from.id&&ev.target57===to.id){
  s.events.push({type:'glance61',p:from.p,unit:from.type,id:from.id,x:x1,y:y1,tx:x2,ty:y2,sx:from.x,sy:from.y,
   ...(ev.mistSeen==null?{}:{mistSeen:ev.mistSeen})})
 }
 return q(scale*(1-(steel?.32:.17)*(.6+.4*(fraction-.72)/.28)))
}
