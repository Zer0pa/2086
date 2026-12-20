// Sight belongs to an observer. The moving bank is shared by both sides,
// but an unblocked flank can still report a contact to the firing line.
import {D} from './sim.js'
import {sight,extendedDetector,virtualEyes} from './astra.js'

const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const light=t=>D[t.type]?.infantry||t.type==='buggy'
const active=s=>s.series>=10&&s.initiative>=2&&s.campaign?.format==='standard'

// Cheap exclusion for the visibility shortcuts in local tactics, the
// commander's projection and event witnesses. No observer sees past 17.
export function potential59(s,t){
 if(!s.haze58||!active(s)||!t||t.embarked||!light(t)||t.lastShot>s.tick-25)return false
 for(const h of s.haze58)if(Math.abs(h.x-t.x)<20&&Math.abs(h.y-t.y)<20)return true
 return false
}

// Clip the ray to the chord actually traversed. The outer wisps have less
// weight. Three tiles of dense smoke break contact. A fading, windblown
// edge can spoil a shot before it can hide a whole silhouette.
export function depth59(s,a,b){
 const x=b.x-a.x,y=b.y-a.y,l=x*x+y*y
 if(l<=6.25||!s.haze58)return 0
 let depth=0
 for(const h of s.haze58){
  const r=h.r,u=h.x-a.x,v=h.y-a.y
  if(h.until<=s.tick||u<Math.min(0,x)-r||u>Math.max(0,x)+r||
    v<Math.min(0,y)-r||v>Math.max(0,y)+r)continue
  const half2=r*r-(u*y-v*x)**2/l
  if(half2<=0)continue
  const length=Math.sqrt(l),centre=(x*u+y*v)/length,half=Math.sqrt(half2)
  const chord=Math.min(length,centre+half)-Math.max(0,centre-half)
  if(chord>0)depth+=chord*half/r*(h.screen?1:.8)*Math.min(1,(h.until-s.tick)/30)
  if(depth>=3)return 1
 }
 return Math.round(depth*1000/3)/1000
}
function pierces(s,u,dd){
 if(dd>36||u.build!==1||u.type==='mole'&&u.walking)return false
 if(dd<=6.25)return true
 if(u.silenced>s.tick)return false
 if(u.type==='radar')return s.players[u.p].used<=s.players[u.p].power
 return D[u.type].detector||s.astra&&extendedDetector(s,u)>4
}
export function contact59(s,p,t,source,inside){
 // Fast path for acquisition and persistent targets. A delayed or shared
 // contact beyond the shooter's sight still needs a real observing eye.
 if(!inside&&source&&!source.embarked&&distance(source,t)<=sight(s,source)**2&&depth59(s,source,t)<1)return true
 for(const u of s.entities){
  if(u.p!==p||u.hp<=0||u.embarked||Math.abs(u.x-t.x)>17)continue
  const dd=distance(u,t)
  if(dd>289)continue
  if(pierces(s,u,dd)||!inside&&dd<=sight(s,u)**2&&depth59(s,u,t)<1)return true
 }
 if(!inside&&s.astra)for(const eye of virtualEyes(s,p)){
  if(distance(eye,t)<=eye.r**2&&depth59(s,eye,t)<1)return true
 }
 return false
}

// Only direct fire against a mobile ground target. A muzzle flash, close
// observer or functioning detector gives a clean fix. A large silhouette
// stays visible. An ally seeing around a cloud cannot clear the gun's ray.
export function smokeScale59(s,e,t){
 const d=D[t.type],from=D[e.type].domain
 if(!active(s)||!s.haze58||d.building||d.domain&&d.domain!=='amphibious'||
    from==='air'||from==='sea'||e.type==='artillery'||light(t)&&t.lastShot>s.tick-25)return 1
 const depth=depth59(s,e,t)
 if(!depth)return 1
 for(const u of s.entities)if(u.p===e.p&&u.hp>0&&!u.embarked&&pierces(s,u,distance(u,t)))return 1
 return 1-Math.round(depth*(light(t)?40:20))/100
}
