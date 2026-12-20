// The War room starts at first radar contact in an ordinary paid game.
// The bomber commander still has to see the Core before ordering an attack.
import pinned from './pinned56.js'
import {detected} from './sim.js'
import {intercept56} from './intercept56.js'
const wing=s=>s.entities.filter(e=>e.p===2&&e.type==='bellwether'&&e.hp>0)
export function position(index){
 const {s,opts,start,radius}=structuredClone(pinned[index])
 const core=s.entities.find(e=>e.p===0&&e.type==='core')
 return {s,p:0,opts,practice:{air56:true,index,first:s.tick,end:start+400,radius,core,low:core.maxHp,total:wing(s).length}}
}
export function raidOrders(s,r){
 const orders=[],t=s.tick,u=r.core
 if(!r.attacking&&detected(s,2,u)){
  orders.push({cmd:'attack',p:2,ids:wing(s).map(e=>e.id),target:u.id})
  r.attacking=true
 }
 if(!r.sent&&(r.choice==='early'&&t===r.first+6||r.choice==='late'&&t===r.hit+6)){
  const q=intercept56(s,0)
  orders.push(...q.orders.map(o=>({...o,p:0})))
  r.sent=t;r.pilots=q.count
 }
 if(!r.repair&&t===r.hit){
  orders.push({cmd:'repair',p:0,id:u.id})
  r.repair=t
 }
 return orders
}
export function trackRaid(s,r){
 const hp=Math.max(0,r.core.hp)
 if(hp<r.core.maxHp)r.hit??=s.tick
 r.low=Math.min(r.low,hp)
 r.down=r.total-wing(s).length
 if(!hp||r.down===r.total||s.tick>=r.end||s.winner!==null)r.score={hp}
}
