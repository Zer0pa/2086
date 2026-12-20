import {recall55} from './recall55.js'
import {pending55} from './site-view55.js'
import {D,detected,truceTicks,visible} from './sim.js'

// A ring is a warning distance, never a no-fly zone. Last-seen silhouettes
// in the view must pass the same current detection test as a new order.
export function watchCore(b,own,write){
 const s=b.s,left=truceTicks(s)
 if(left&&(!(s.series>=6)||left>200))return
 const core=own.find(u=>u.type==='core'),radius=left?20:12
 let air,land,ad=Infinity,ld=Infinity
 if(core)for(const u of b.known||[]){
  if(u.p<0||u.p===b.p||u.hp<=0||u.embarked||!D[u.type].damage||D[u.type].airOnly)continue
  const d=Math.hypot(u.x-core.x,u.y-core.y)
  if(d>(s.series>=6&&D[u.type].domain==='air'?20:radius)||!detected(s,b.p,u))continue
  if(D[u.type].domain==='air'){if(d<ad){air=u;ad=d}}
  else if(d<ld){land=u;ld=d}
 }
 const threat=air||land
 b.airAlert=!!air
 b.threat=threat&&{x:threat.x,y:threat.y}
 const underFire=!left&&b.lastAlert?.unit==='core'&&b.t<=b.mapAlarmUntil
 const screen=core?.shield55>s.tick
 const staging=left&&s.series>=8&&!b.practice&&!b.review&&!b.me.dead&&b.assist?recall55(s,b.p,pending55(b)).count:0
 b.staging57=staging
 const warning=core&&(screen||b.threat||underFire||staging)
 if(staging&&!b.threat){
  write('alarmText',staging+' away · Truce '+Math.ceil(left/10)+'s ›')
  const msg='Ceasefire ending. Choose Recall to bring idle fighters back to the Core.'
  if(b.warnText!==msg)write('threatStatus',msg)
  b.warnText=msg
 }else if(warning){
  const lead=screen?'Core shield · '+Math.ceil((core.shield55-s.tick)/10)+'s':left?(air?'Aircraft':'Rivals')+' near Core · '+Math.ceil(left/10)+'s':(air?'Air raid':'Core')+' · '+Math.ceil(100*core.hp/core.maxHp)+'% HP'
  write('alarmText',lead+' · Defend ›')
  const msg=screen?'Emergency shield. Damage reduced by 75 percent for four seconds. Choose Defend.':left?(air?'Enemy aircraft':'Rivals')+' near Core. Ceasefire ending. Choose Defend.':(air?'Air raid. ':'')+'Core threatened. Choose Defend for repairs or emergency defence.'
  if(b.warnText!==msg)write('threatStatus',msg)
  b.warnText=msg
 }else if(b.coreWarning){
  if(b.lastAlert)write('alarmText',D[b.lastAlert.unit].name+' under attack')
  write('threatStatus','')
  b.warnText=''
 }
 b.coreWarning=!!warning
}

export function interceptCall(b,ev){
 if(b.review||b.me.dead||b.p!==ev.p&&b.p!==ev.by||b.t<b.nextIntercept)return
 b.nextIntercept=b.t+4
 b.notify(b.p===ev.by?'Flak interrupted a Veil burst':'Flak cut our Veil’s second strike',b.p===ev.by?b.color:'#ffad7c',2)
}

// A witnessed cast gives a minimum interval, never an enemy readiness feed.
// Missing Radar, power and later casts outside sight cannot be inferred.
export function noteMend(b,ev){
 const {s,p}=b
 if(!(s.series>=7)||s.campaign?.format!=='standard'||b.review||b.practice||b.me.dead||
    ev.type!=='ability'||ev.faction!==1||ev.p===p||ev.p<0||ev.mistSeen!=null&&!(ev.mistSeen&(1<<p))||
    !visible(s,p,ev.x,ev.y))return false
 b.mendSeen??={}
 b.mendSeen[ev.p]=s.tick
 return true
}
export function mendWindow(b,e){
 if(!e||e.type!=='core'||e.p===b.p||e.memory||b.review||b.practice||b.me.dead)return 0
 const at=b.mendSeen?.[e.p]
 if(!Number.isInteger(at)||b.s.tick<at||b.s.tick>=at+900||!detected(b.s,b.p,e))return 0
 return Math.ceil((at+900-b.s.tick)/10)
}
