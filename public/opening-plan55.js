// A local instrument for ordinary build orders. No ghost goes into the
// simulation, the save, or the room. Keep the two inside posts first.
import {D,buildIssue,visible} from './sim.js'
import {linked,projection,reservations,reserve} from './site-view55.js'
import {costs,power} from './astra.js'
import {terrainAt} from './world.js'

const round=x=>Math.round(x*1e4)/1e4
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const pitch=2*D.wall.r
export function pieces({centre,angle,wide,gun}){
 const x=Math.cos(angle),y=Math.sin(angle),k=(wide?4:3)*D.wall.r,w=k+pitch
 const at=(t,h=0)=>({type:h?'turret':'wall',x:round(centre.x+t*x-h*y),y:round(centre.y+t*y+h*x)})
 const parts=[at(-k),at(k),at(-w),at(w)]
 if(gun)parts.push(at(w,-2.5))
 return parts
}
export const gap=wide=>(pitch*(wide?3:2)).toFixed(2)
export const price=gun=>4*D.wall.cost+(gun?D.turret.cost:0)

const routeGap=(a,b,pt)=>{
 const dx=b.x-a.x,dy=b.y-a.y
 const t=Math.max(0,Math.min(1,((pt.x-a.x)*dx+(pt.y-a.y)*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(pt.x-a.x-t*dx,pt.y-a.y-t*dy)
}
// Reserve the player's own known legs only. Never walk a rival order or
// predict paths through the unseen world. A gap is geometric clearance.
function routes(own,ore,queue){
 const lines=[],yards=own.filter(e=>e.type==='refinery'&&e.build===1)
 for(const u of own){
  if(u.rally)lines.push([u,u.rally,.6,'Rally route'])
  if(u.type!=='miner'||u.order!=='harvest')continue
  const yard=yards.find(e=>e.id===u.dropOff)||yards.reduce((a,e)=>!a||distance(u,e)<distance(u,a)?e:a,null)
  const deposit=ore[u.deposit]
  if(yard){
   lines.push([u,yard,D.miner.r,'Harvester route'])
   if(deposit)lines.push([deposit,yard,D.miner.r,'Harvester route'])
  }
  if(deposit)lines.push([u,deposit,D.miner.r,'Harvester route'])
 }
 for(const c of queue)if(c.cmd==='rally'||c.cmd==='harvest'){
  for(const e of own)if(e.id===c.id||c.ids?.includes(e.id))lines.push([e,c,.6,'Reserved route'])
 }
 return lines
}

function corridor(v,d){
 const {angle,centre:o}=d,x=Math.sin(angle),y=-Math.cos(angle)
 const a={x:o.x-x,y:o.y-y},b={x:o.x+x,y:o.y+y}
 for(const q of [a,o,b]){
  if(!visible(v,d.p,q.x,q.y))return 'Scout the opening'
  if(terrainAt(v,q.x,q.y)!==0)return 'Move the gap onto dry ground'
 }
 for(const e of v.entities)if(D[e.type].building&&e.type!=='bridge'&&
   routeGap(a,b,e)<D[e.type].r+D.miner.r+.1)return 'Blocked gap · move the plan'
 if(v.rocks.some(e=>routeGap(a,b,e)<e.r+D.miner.r+.1))return 'Rock in gap · move the plan'
 return ''
}
export function surveyOpening(b,d,live=true){
 const {v,own,ore,known}=projection(b,live)
 const {p}=b,me=v.players[p],parts=pieces(d),total=price(d.gun)
 const {queue,issue}=reservations(b,parts.length)
 let money=me.money,spare=me.power-me.used
 const lines=routes(own,ore,queue)
 for(const e of own)if(e.build<1)spare+=Math.min(0,D[e.type].power)
 for(const c of queue){
  if(c.cmd==='build'||c.cmd==='train'){
   money-=D[c.type].cost
   if(c.cmd==='build'){
    spare+=Math.min(0,D[c.type].power)
    reserve(v,p,c)
   }
  }
  if(c.cmd==='research'){
   const level=me.tech.levels[c.branch]+1
   money-=costs[level]||0
   spare-=power[level]||0
  }
 }
 // Neither a pending purchase nor a ghost can confer power, reach, sight
 // or a prerequisite on another piece. A pending sale can remove them.
 if(d.gun)spare+=D.turret.power
 const wait=queue.some(c=>c.cmd==='sell'||c.cmd==='resign'||c.cmd==='deploy'||c.cmd==='unload'&&own.some(u=>u.type==='block'&&c.ids?.includes(u.id)))
 let why=issue||(b.openingTicket?'Checking previous opening':wait?'Wait for previous orders':
  money<total?'Need '+(total-money)+' more credit'+(total-money===1?'':'s'):'')
 for(const cell of parts){
  const r=D[cell.type].r
  const unknown=!known(cell),detail={}
  let problem=unknown?'Scout this site first':buildIssue(v,p,cell.type,cell.x,cell.y,detail)
  if(!problem)for(const [a,z,width,label] of lines)if(routeGap(a,z,cell)<r+width+.1){
   problem=label+' · move the plan';break
  }
  if(!problem&&cell.type==='turret'&&spare<0)problem='Sentry needs '+(-spare)+' more power'
  cell.unknown=unknown
  cell.issue=problem
  why||=problem
  if(!problem)reserve(v,p,cell,detail)
 }
 why||=corridor(v,{...d,p})
 return {parts,why,total,spare}
}

const same=(c,u)=>c.type===u.type&&round(c.x)===u.x&&round(c.y)===u.y
// One local receipt at a time. Observe ordered execution, including across
// two transport batches. Never retry, infer from balance, or rely on a
// surviving last order. If the journal is ambiguous say so.
export function receipt(b,parts,total,report){
 const {s,p}=b,at=s.tick,gen=b.net?._gen
 let next=0,started=0
 const ids=new Set()
 const finish=message=>{b.openingTicket=null;report(message)}
 const uncertain=()=>finish('Check your sites · order result uncertain')
 return orders=>{
  if(s.tick-at>120||b.net?._gen!==gen)return uncertain()
  const builds=orders.filter(c=>c.p===p&&c.cmd==='build')
  for(const c of builds){
   const k=parts.findIndex(q=>same(c,q))
   if(k<0)continue
   if(k!==next||builds.filter(o=>same(o,parts[k])).length!==1)return uncertain()
   const q=parts[next++]
   const rows=s.chronicle?.[p]?.history.filter(r=>r.tick===s.tick&&r.kind==='order'&&
     r.cmd==='build'&&r.unit===q.type&&r.x===q.x&&r.y===q.y)
   if(!rows||rows.length>1)return uncertain()
   if(rows.length===1){
    if(!rows[0].id||ids.has(rows[0].id))return uncertain()
    ids.add(rows[0].id)
    started++
   }else if(s.chronicle[p].history.filter(r=>r.tick===s.tick&&r.kind==='order').length>=18||
     s.entities.some(u=>u.p===p&&same(u,q)))return uncertain()
  }
  if(next===parts.length)finish(started+' of '+total+' sites started'+(started<total?' · review opening':''))
  else if(s.winner!==null||b.me.dead)uncertain()
 }
}
export function sendOpening(b,plan,report){
 if(plan.why||!linked(b)||!b.canIssue())return false
 const sent=[]
 for(const {type,x,y} of plan.parts){
  const c={cmd:'build',type,x,y}
  if(!b.send(c))break
  sent.push(c)
 }
 if(!sent.length)return false
 b.openingTicket=receipt(b,sent,plan.parts.length,report)
 report(sent.length+' of '+plan.parts.length+' orders sent'+(sent.length<plan.parts.length?' · check your sites':''))
 return true
}
