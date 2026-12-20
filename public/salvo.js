import {blastScale58,erode59} from './aftermath58.js'
// The Late Salvo. The mark is a point, never a reference to a target.
// A watch belongs to a live Tempest. A committed round belongs to its
// original seat and survives a move, transport, capture or loss of that gun.
import {impact57} from './ground57.js'
import {D,visible,detected,ceasefire,canHit,fire,harm,emit,setOrder} from './sim.js'
import {worldSize} from './world.js'
import {blast86} from './cover86.js'
import {intercept} from './astra.js'

export const SALVO_DELAY=40
export const SALVO_RING=6
const q=n=>Math.round(n*10000)/10000
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const ready=(s,w,p)=>s.tick>=w.start&&s.tick<w.end&&!w.spent[p]
const offered=(w,p)=>w.level===5||w.level===4&&w.p===p

// Shared uses are restricted to the two sites. Use the more restrictive
// offer first and preserve an overlapping private use for an off-site shot.
// Among equivalent offers spend the first expiry, then the lower seat.
function offer(s,p,mark){
 let best
 for(const w of s.windows){
  if(!ready(s,w,p)||!offered(w,p))continue
  if(w.level===5&&mark&&!w.sites.some(i=>s.sites[i]&&dist(mark,s.sites[i])<=SALVO_RING**2))continue
  if(!best||w.level>best.level||w.level===best.level&&
   (w.end<best.end||w.end===best.end&&w.p<best.p))best=w
 }
 return best
}

// Omitting both coordinates is a UI eligibility check only. The command
// path always requires a complete point and resolves the gun from live state.
export function salvoIssue(s,p,e,x,y,mode){
 if(!s.astra||s.winner!==null||!Number.isInteger(p)||!s.players[p]||s.players[p].dead)return 'Command unavailable'
 if(!e||e.type!=='artillery'||e.p!==p||e.hp<=0||e.embarked||e.build!==1)return 'Select an active Tempest'
 if(ceasefire(s))return 'Wait for the ceasefire to end'
 if(mode==='hold'){
  if(!s.players[p].tech?.levels.some(level=>level>=3))return 'Research Epoch III in either branch'
 }else if(mode==='late'){
  if(!offer(s,p))return 'Requires an unused IV or shared V window'
 }else return 'Choose a salvo order'
 if(e.unfold>s.tick)return 'Wait for the gun to unfold'
 if(e.cd>0)return 'Tempest reloading'
 if(x===undefined&&y===undefined)return ''
 const side=worldSize(s.map)
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>side||y>side)return 'Choose a point on the map'
 const mark={x:q(x),y:q(y)}
 if(dist(e,mark)>D.artillery.range**2)return 'Out of Tempest range'
 if(!visible(s,p,mark.x,mark.y))return 'A friendly unit must see the mark'
 if(mode==='late'&&!offer(s,p,mark))return 'Aim within 6 tiles of an active site'
 return ''
}

export function salvoOrder(s,c){
 if(!Number.isInteger(c?.id)||!Number.isFinite(c.x)||!Number.isFinite(c.y))return false
 const {p,id,mode}=c,e=s.entities.find(u=>u.id===id)
 if(salvoIssue(s,p,e,c.x,c.y,mode))return false
 const x=q(c.x),y=q(c.y)
 setOrder(e,'guard')
 e.a=q(Math.atan2(y-e.y,x-e.x))
 if(mode==='hold'){
  e.watch={p,x,y}
  return true
 }
 const w=offer(s,p,{x,y})
 w.spent[p]=true
 // Commands precede act(), which decrements cooldown once this very tick.
 // From the end of this tick the gun reloads exactly as after ordinary fire.
 e.cd=D.artillery.period+1
 e.lastShot=s.tick
 const shot={p,id,x,y,level:w.level,at:s.tick+SALVO_DELAY}
 s.salvos.push(shot)
 s.events.push({type:'salvo',unit:'artillery',...shot})
 return true
}

const eligible=(gun,t)=>t.p>=0&&t.p!==gun.p&&t.hp>0&&!t.embarked&&canHit(gun,t)

export function salvoAct(s,e,targets){
 const mark=e.watch
 if(!mark)return false
 // Accepted orders clear watch in setOrder. Also cancel after actual
 // displacement, e.g. a push or a change of owner during a simulation step.
 if(mark.p!==e.p||e.order!=='guard'||dist(e,e.anchor)>.25**2||
    dist(e,mark)>D.artillery.range**2||ceasefire(s)){
  delete e.watch
  return false
 }
 if(e.cd>0||e.unfold>s.tick)return true
 const radius=D.artillery.splash**2
 let first,best=Infinity
 for(const t of targets){
  const d=dist(t,mark)
  if(d>radius||d>best||d===best&&t.id>=first.id||!eligible(e,t))continue
  if(dist(e,t)>(D.artillery.range+D[t.type].r)**2||!detected(s,e.p,t))continue
  first=t;best=d
 }
 if(first){
  delete e.watch
  e.a=q(Math.atan2(first.y-e.y,first.x-e.x))
  fire(s,e,first,targets)
 }
 // No target pursuit, ordinary acquisition or second shot this tick.
 return true
}

function land(s,shot){
 const {x,y,p}=shot
 const intercepted=!!intercept(s,x,y,p)
 s.events.push({type:'salvoImpact',unit:'artillery',...shot,intercepted})
 if(intercepted)return
 if(s.series>=8)impact57(s,shot)
 if(s.initiative>=2)blast86(s,shot,D.artillery.splash,p)
 // Keep damage and kill credit on the original side even if its gun
 // changed hands. Do not consult a former target or reveal the shooter.
 const gun={type:'artillery',...shot}
 const radius=D.artillery.splash**2
 let first,best=Infinity
 const hits=[]
 for(const t of s.entities){
  const d=dist(shot,t)
  if(d>radius||!eligible(gun,t))continue
  hits.push(t)
  if(d<best||d===best&&t.id<first.id){first=t;best=d}
 }
 // One full hit and the normal secondary coefficient. Splash is bounded
 // by the telegraphed circle, even when the first hit is at its rim.
 for(const t of hits){
  if(t===first)emit(s,'hit',t,gun,{attacker:shot.id})
  harm(s,gun,t,t===first?1:s.series>=9?.42*blastScale58(s,shot,t):.42)
 }
 if(s.series>=10)erode59(s,shot,D.artillery.splash,p)
}

export function salvoTick(s){
 // Queue order is the accepted simulation command order, retained through
 // save/restore. Resolve only after movement so a last-tick dodge counts.
 const queue=s.salvos
 let keep=0
 for(const shot of queue){
  if(shot.at<=s.tick)land(s,shot)
  else queue[keep++]=shot
 }
 queue.length=keep
}
