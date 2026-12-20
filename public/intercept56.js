// A single decision gives ordinary focus-fire orders. A player can accept
// the risk of pursuit or leave the home wing on automatic guard. Do not
// pre-assign unseen reinforcements, steal a post or spend pending pilots.
import {D,detected,truceTicks} from './sim.js'
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
export function intercept56(s,p,pending=[]){
 const off={count:0,orders:[]}
 if(!(s.series>=7)||s.campaign?.format!=='standard'||s.winner!==null||truceTicks(s)||
    !pending||!s.players[p]||s.players[p].dead)return off
 const core=s.entities.find(e=>e.p===p&&e.type==='core'&&e.hp>0)
 if(!core)return off
 const foes=s.entities.filter(e=>e.type==='bellwether'&&e.p!==p&&e.p>=0&&e.hp>0&&
  !e.embarked&&distance(e,core)<=20**2&&detected(s,p,e))
 if(!foes.length)return off
 const pilots=s.entities.filter(e=>e.p===p&&D[e.type].domain==='air'&&D[e.type].aa&&e.hp>0&&
  e.build===1&&!e.embarked&&distance(e,core)<=12**2&&e.order==='guard'&&
  !e.post&&!e.hold86&&!e.watch&&!e.goal&&!e.mission&&!e.action86&&!e.waypoints?.length&&
  !e.queue?.length&&!(e.commit86>s.tick)&&!(e.silenced>s.tick)&&
  !pending.some(c=>c.id===e.id||c.unit===e.id||c.ids?.includes(e.id)))
 const count=pilots.length
 // Four or more pilots per flight when the wing is large enough. Bounded
 // groups leave room for other commands in the same twelve-order upload.
 const flights=Math.min(foes.length,5,Math.max(1,Math.floor(count/4)))
 const orders=[]
 foes.sort((a,b)=>distance(a,core)-distance(b,core)||a.id-b.id)
 for(let i=0;i<flights&&pilots.length;i++){
  const target=foes[i]
  pilots.sort((a,b)=>distance(a,target)-distance(b,target)||a.id-b.id)
  const ids=pilots.splice(0,Math.ceil(pilots.length/(flights-i))).map(u=>u.id)
  orders.push({cmd:'attack',ids,target:target.id})
 }
 return {count,orders}
}
