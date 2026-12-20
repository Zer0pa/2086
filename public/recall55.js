// A single ordinary attack-move, offered only from a live local observation.
// Recompute on click using pending55(b), including submitted room commands.
import {D,canHit,detected,truceTicks} from './sim.js'

export function recall55(s,p,pending=[]){
 const disabled=reason=>({count:0,command:null,reason})
 if(!(s.series>=6&&s.campaign?.format==='standard')||s.winner!==null||
    !s.players[p]||s.players[p].dead||truceTicks(s)>200)return disabled('No active air threat')
 const core=s.entities.find(e=>e.p===p&&e.type==='core'&&e.hp>0)
 const range=e=>(e.x-core.x)**2+(e.y-core.y)**2
 // A readiness check before weapons go live. Availability and destination
 // depend solely on friendly positions, orders, time and the Core.
 const assembly=s.series>=8&&truceTicks(s)>0
 if(!core||!assembly&&!s.entities.some(e=>e.p>=0&&e.p!==p&&e.hp>0&&!e.embarked&&D[e.type].domain==='air'&&
    canHit(e,core)&&range(e)<=400&&detected(s,p,e)))return disabled('No active air threat')
 if(!pending)return disabled('Waiting for orders')
 const ids=[]
 for(const u of s.entities){
  if(u.p!==p||u.hp<=0||u.build!==1||u.embarked||D[u.type].domain!=='air'||!D[u.type].aa||range(u)<=49||
     u.order!=='guard'||u.target!=null||u.post||u.hold86||u.watch||u.goal||u.mission||u.action86||u.walking||
     u.waypoints?.length||u.queue?.length||u.cd>0||u.commit86>s.tick||u.silenced>s.tick||
     pending.some(c=>c.id===u.id||c.unit===u.id||c.ids?.includes(u.id)))continue
  ids.push(u.id)
 }
 if(!ids.length)return disabled('No idle fighters away from the Core')
 return {count:ids.length,command:{cmd:'attackMove',ids,x:core.x,y:core.y},reason:''}
}
