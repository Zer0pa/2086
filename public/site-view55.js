// One observer projection for ordinary defences and Opening. Pending
// geometry has no player and cannot contribute range, power or vision.
import {buildIssue,visible,detected} from './sim.js'
import {siteKnown} from './astra.js'

const round=x=>Math.round(x*1e4)/1e4
export function linked(b){
 const n=b.net
 return !n||b.synced&&n.status==='online'&&!n.catchingUp&&n.targetTick()-b.s.tick<=25
}
// The upload may already have left the 96-slot queue but not reached the
// local simulation. The own-seat fence bounds the journal scan to live ticks.
export function reservations(b,count){
 const n=b.net
 if(!n)return {queue:b.input||[],issue:''}
 if(!linked(b)||!Array.isArray(n._orders)||!Number.isInteger(n._urgent)||n._urgent-b.s.tick>30||
    n._batch&&!Array.isArray(n._batch.orders))return {queue:[],issue:'Waiting for room orders'}
 const queue=[]
 for(let t=b.s.tick;t<n._urgent;t++)for(const c of n.commandsAt(t))if(c.p===b.p)queue.push(c)
 queue.push(...n._batch?.orders||[],...n._orders)
 return {queue,issue:n._orders.length+count>96?'Queue full · wait for orders':''}
}
// Consumers that cannot safely act on an uncertain queue get null.
export function pending55(b){
 const {queue,issue}=reservations(b,0)
 return issue?null:queue
}
export function projection(b,live){
 const {s,p}=b
 // HUD snapshots are enough while dragging. Always refresh detection on
 // Confirm, including an obstruction that arrived in this very tick.
 const actors=live||!b.known?s.entities.filter(e=>detected(s,p,e)):b.known
 const entities=actors.filter(e=>!e.memory&&e.hp>0&&!e.embarked&&e.type!=='bridge')
 const own=entities.filter(e=>e.p===p)
 const v={map:s.map,seed:s.seed,series:s.series,tick:s.tick,winner:s.winner,horizon:s.horizon,
  astra:s.astra,extended:s.extended,players:s.players,entities,urban:s.urban,
  starts:s.map===10?[]:s.starts,crossing:s.crossing,
  campaign:b.bridgeView?.campaign||s.campaign}
 entities.push(...(b.bridgeView?.entities||actors.filter(e=>e.type==='bridge')))
 const known=o=>visible(v,p,o.x,o.y)
 // All terrain checks use the local survey. In particular never read an
 // uncharted ring or consult the live state of a bridge outside sight.
 const ore=s.ore.map(o=>o.seen&(1<<p)||known(o)?o:null)
 v.rocks=s.rocks.filter(known)
 v.ore=ore.filter(Boolean)
 v.sites=s.sites?.map((o,i)=>siteKnown(s,p,i)||o&&known(o)?o:null)
 return {v,own,ore,known}
}

export function reserve(v,p,c,details){
 const {x,y,type}=c
 const info=details||{}
 if(!details)buildIssue(v,p,type,x,y,info)
 v.entities.push({x:round(x),y:round(y),type,build:0,p:-1,hp:1,ward55:info.ward55})
}
export function knownSites(b){
 const n=b.net,last=b.siteView
 if(last&&last.tick===b.s.tick&&last.known===b.known&&last.inputs===b.input?.length&&last.orders===n?._orders?.length&&
  last.batch===n?._batch&&last.urgent===n?._urgent)return last.v
 const {v}=projection(b,!!b.refreshSites)
 const {queue}=reservations(b,1)
 for(const c of queue||[])if(c.cmd==='build')reserve(v,b.p,c)
 b.siteView={tick:b.s.tick,known:b.known,inputs:b.input?.length,orders:n?._orders?.length,batch:n?._batch,urgent:n?._urgent,v}
 b.refreshSites=false
 return v
}
