// A withdrawal is one real movement order. Only the rear guard may delay
// departure, for at most one legal shot. Each new direct order releases it.
import {D,canHit,ceasefire,cloaked,detected,fire,setOrder} from './sim.js'
import {fieldOrder58,front58} from './aftermath58.js'
import {danger61} from './debris61.js'
import {terrainAt} from './world.js'
import {nearby86,localUnit86} from './local86.js'

const dd=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const armed=u=>D[u.type].damage
// Even one shot costs a movement tick. Never volunteer to linger inside
// a visible secondary blast, a fuel fire or a marked Salvo.
const exposed=(s,u,manual)=>manual&&s.falls61&&danger61(s,u,u)||s.salvos.some(q=>q.p!==u.p&&dd(q,u)<2.5**2)
const free=(s,u,p)=>u.p===p&&u.hp>0&&u.build===1&&!u.embarked&&D[u.type].infantry&&
 !u.mission&&u.order!=='escort'&&s.players[p].tech?.field?.unit!==u.id
const roster=ids=>Array.isArray(ids)&&ids.length&&ids.length<=8&&ids.every(id=>Number.isInteger(id)&&id>0)

export function smokeParty61(s,c,u){
 if(!roster(c.ids)||!c.ids.includes(u.id)||!free(s,u,c.p))return
 fieldOrder58(s,u,'smoke58')
 const event=s.events.at(-1)
 if(event?.type!=='field58'||event.id!==u.id||event.reason)return
 const until=s.haze58.at(-1).until
 let count=0
 for(const t of s.entities){
  if(!c.ids.includes(t.id)||!free(s,t,c.p)||!armed(t))continue
  // An existing Move remains in force, even on the tick before the bank.
  // Do not suppress unrelated squads or cancel a teammate's waypoints.
  if(t.rear61)delete t.rear61
  if(t!==u&&t.order!=='move')setOrder(t,'guard')
  t.quiet59=until
  count++
 }
 event.quietCount61=count
}

// Choose a threatened friendly inside the current footprint. A launch from
// open water cannot spend Smoke. Prefer a bank shielding several movers.
function carrier(s,team,guard){
 let best,score=-1
 for(const u of team){
  if(u===guard||terrainAt(s,u.x,u.y)!==0)continue
  let value=0
  for(const v of team)if(v!==guard&&dd(u,v)<(2.1-D[v.type].r)**2)
   value+=1+(1-v.hp/v.maxHp)+(v.lastShot>s.tick-25?0:.5)
  if(value>score){best=u;score=value}
 }
 return best
}
function contact(s,u,ward){
 let best,value=-1
 for(const t of nearby86(s,u.x,u.y,D[u.type].range+3)){
  if(t.p<0||t.type==='bridge'||t.p===u.p||!canHit(u,t)||dd(t,u)>(D[u.type].range+D[t.type].r)**2||!detected(s,u.p,t))continue
  if(ward&&(!canHit(t,ward)||dd(t,ward)>(D[t.type].range+D[ward.type].r)**2))continue
  const grade=(canHit(t,u)?2:0)+(t.type==='block'?1:0)+1/(1+dd(t,u))
  if(grade>value){value=grade;best=t}
 }
 return best
}
function rearGuard(s,team){
 if(team.length<2||ceasefire(s))return
 let best,score=-1
 for(const u of team){
  if(!armed(u)||u.hp<.55*u.maxHp||u.cd>4||u.silenced>s.tick||u.unfold>s.tick||
    exposed(s,u,true)||!contact(s,u))continue
  const value=u.hp/u.maxHp-.08*u.cd+.02*D[u.type].range
  if(value>score){best=u;score=value}
 }
 return best
}
export function withdraw61(s,c,command){
 if(s.series<12||!front58(s)||!roster(c.ids)||typeof c.cover!=='boolean'||typeof c.smoke!=='boolean')return
 const team=s.entities.filter(u=>c.ids.includes(u.id)&&free(s,u,c.p)).sort((a,b)=>a.id-b.id)
 if(!team.length)return
 const guard=c.cover?rearGuard(s,team):null
 const lead=c.smoke&&!ceasefire(s)&&!(s.players[c.p].smokeUntil58>s.tick)&&carrier(s,team,guard)
 const ids=team.map(u=>u.id)
 command(s,{p:c.p,cmd:'move',x:c.x,y:c.y,ids})
 if(lead)fieldOrder58(s,lead,'smoke58')
 const smoke=!!lead&&s.events.at(-1)?.type==='field58'&&!s.events.at(-1).reason
 const until=smoke?s.haze58.at(-1).until:s.tick+20
 for(const u of team)if(armed(u)){
  if(u===guard){
   delete u.quiet59
   u.rear61={since:s.tick,until}
   u.role86='Covering fire'
  }else{
   u.quiet59=Math.max(u.quiet59||0,until)
   u.role86='Silent withdrawal'
  }
 }
 const u=lead||team[0]
 s.events.push({type:'withdraw61',p:c.p,id:u.id,x:u.x,y:u.y,tx:c.x,ty:c.y,count:team.length,
  gun:guard?.id||0,smoke,requested:c.smoke,cover:c.cover})
}

// No cached target. A retreating enemy, a new screen, an impact or a
// teammate's earlier shot can all turn an attempted bound into a move.
export function coverShot61(s,u,targets){
 const a=u.rear61
 const ward=a.aid&&localUnit86(s,a.aid)
 const t=(!a.aid||ward&&ward.p===u.p&&ward.hp>0&&!ward.embarked&&!cloaked(s,u))&&
  s.tick-a.since<4&&!(u.lastHit>=a.since||u.silenced>s.tick||u.unfold>s.tick||
  ceasefire(s)||exposed(s,u,!a.aid))&&contact(s,u,ward)
 if(t&&u.cd>0)return true
 if(t){
  deliver(s,u,t,targets)
 }
 if(a.until){u.quiet59=a.until;u.role86='Falling back'}
 else delete u.role86
 delete u.rear61
 return !!t
}

function deliver(s,u,t,targets){
 u.a=Math.round(Math.atan2(t.y-u.y,t.x-u.x)*10000)/10000
 fire(s,u,t,targets)
}
// A retreating AI soldier can stop for a real shot once clear of Smoke.
// Stay at the rally point until released, instead of chasing a pursuer.
// Human Move and Smoke, including inherited orders on handover, stay quiet.
export function rally61(s,u,targets){
 if(u.action86||u.order!=='move'&&u.order!=='guard')return false
 const holding=u.order==='guard',notes=u.notes86
 if(holding&&(u.lastHit>=s.tick-12||s.salvos.length))return false
 if(u.cd||u.unfold>s.tick||u.silenced>s.tick||ceasefire(s)||cloaked(s,u))return holding
 if((s.tick+u.id)%3!==0||!holding&&s.tick-notes.break<3||
   s.salvos.some(q=>q.p!==u.p&&dd(q,u)<2.5**2))return holding
 const t=contact(s,u)
 if(!t)return holding
 if(!holding&&(D[t.type].speed<=D[u.type].speed||!canHit(t,u)||dd(t,u)>(D[t.type].range+D[u.type].r)**2))return false
 delete u.quiet59
 deliver(s,u,t,targets)
 return true
}
