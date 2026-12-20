import {reachOrders} from '../reach-ai.js'
import {horizonOrders,knownSea as seaPassage,observedSea as seaAt,knownLand as landPassage} from '../horizon-ai.js'
import {worldSize} from '../world.js'
import {campaignOrders,detected} from '../sim.js'
// Foundry, "Kiln". A deterministic external player using only UI-equivalent orders.
import {D, visible, canBuild, reason, powerReason} from '../sim.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const centre={x:40,y:40}
const combat=a=>!D[a.type].building&&a.type!=='miner'
const ids=units=>units.map(a=>a.id)
const pt=a=>({x:a.x,y:a.y})
const offset=(o,a,r)=>({x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r})
export function play(s,p,mem){
 if(s.horizon&&s.map===10)return reachOrders(s,p,mem)
 if(s.horizon&&!s.fieldView)return horizonOrders(s,p,mem,v=>play(v,p,mem))
 if(s.fieldView&&!s.expedition&&s.map!==9)return campaignOrders(s,p,mem,true)
 if(s.expedition||s.map===9)return expedition(s,p,mem)
 if(s.extended||s.map>=3)return campaignOrders(s,p,mem,true)
 const me=s.players[p]
 if(me.dead||s.winner!==null)return []
 const t=s.tick,own=s.entities.filter(e=>e.p===p&&e.hp>0),army=own.filter(combat)
 const foes=s.entities.filter(e=>e.p>=0&&e.p!==p&&e.type!=='spire'&&visible(s,p,e.x,e.y))
 const starts=s.starts,home=starts[p],dir=Math.atan2(40-home.y,40-home.x)
 const sp=s.entities.filter(e=>e.type==='spire').sort((a,b)=>dist(a,home)-dist(b,home))
 const incursions=foes.filter(e=>combat(e)&&dist(e,home)<14).sort((a,b)=>dist(a,home)-dist(b,home))
 const stock={}
 let power=0, money=me.money, slots=me.cap-me.units-me.queued
 for(const e of own){
   stock[e.type]=(stock[e.type]||0)+1
   for(const k of e.queue)stock[k]=(stock[k]||0)+1
   power+=D[e.type].power
 }
 const n=k=>stock[k]||0
 const out=[],busy=new Set()
 const push=c=>{if(out.length<10){out.push(c);return true}return false}
 function train(type){
  const fac=own.find(e=>e.type===D[type].producer&&e.build===1&&!e.queue.length&&!busy.has(e.id))
  if(!fac||D[type].cost>money||slots<=0||reason(s,p,type))return false
  if(!push({cmd:'train',id:fac.id,type}))return false
  busy.add(fac.id);slots--;money-=D[type].cost;stock[type]=n(type)+1;return true
 }
 function build(type){
  if(D[type].cost>money||reason(s,p,type))return false
  const turn=type==='turret'?[.61,-.61,0,1.04,-1.04][n(type)%5]:type==='factory'?1.32+1.2*n(type):type==='barracks'?-1.23:type==='refinery'?-1.17:2.5+n(type)*.86
  for(const r of (type==='turret'?[5.4,6.9,4.2,8.2]:[6.3,4.5,8.2])){
   for(let j=0;j<22;j++){
    const loc=offset(home,dir+turn+(j%2?1:-1)*Math.ceil(j/2)*.31,r)
    if(canBuild(s,p,type,loc.x,loc.y)){
      if(!push({cmd:'build',type,...loc}))return false
      money-=D[type].cost;return true
    }
   }
  }
  return false
 }
 if(t===0){
  const fast=army.filter(e=>e.type==='buggy'),walk=army.filter(e=>e.type==='rifle')
  for(const [units,target] of [[fast,sp[0]],[walk,sp[1]]])if(units.length&&target){
   const a=Math.atan2(home.y-target.y,home.x-target.x)
   push({cmd:'attackMove',ids:ids(units),...offset(target,a,2.1)})
  }
 }
 if(!powerReason(s,p)){
  const injured=own.filter(e=>e.build===1&&e.hp<e.maxHp&&e.type!=='spire')
  let best=0,loc
  for(const a of injured){
    const score=injured.reduce((sum,e)=>sum+(dist(a,e)<4.99?Math.min(e.maxHp-e.hp,.45*e.maxHp)*(e.type==='core'?2:1):0),0)
    if(score>best){best=score;loc=a}
  }
  if(best>375&&loc)push({cmd:'ability',...pt(loc)})
 }
 const miners= t<700?5:7
 if(n('miner')<miners)train('miner')
 const priority=()=>{
  if(!n('reactor')||power<0)return 'reactor'
  if(!n('refinery'))return 'refinery'
  if(!n('barracks'))return 'barracks'
  if(!n('factory'))return 'factory'
  if(power<25)return 'reactor'
  if(!n('turret')&&(t>=250||incursions.length))return 'turret'
  if(!n('radar')&&t>=270)return 'radar'
  if(n('refinery')<2&&t>530)return 'refinery'
  if(n('factory')<2&&t>530)return 'factory'
  if(n('turret')<2&&t>570)return 'turret'
  if(n('radar')<3&&slots<7&&me.cap<64)return 'radar'
  if(n('turret')<4&&t>1000&&money>550)return 'turret'
  if(n('factory')<3&&money>1450&&t>1020)return 'factory'
  if(n('refinery')<2&&t>1440&&money>980)return 'refinery'
  if(power<45&&money>900)return 'reactor'
 }
 const next=priority()
 const waiting=next&&!build(next)
 const threat=incursions.length
 if(!waiting||threat){
  for(let j=0;j<n('factory');j++){
   const type= n('tank')<3?'tank':n('artillery')<Math.max(3,n('tank')*.8+n('mech')*.7)?'artillery':n('mech')<n('tank')*.6?'mech':'tank'
   if(!train(type)){
    if(type!=='tank'&&reason(s,p,type).startsWith('Requires'))train('tank')
    break
   }
  }
  if((money>720||threat||t<550||n('rocket')<3)&&n('rocket')+n('rifle')<9)train(n('rifle')*3<n('rocket')?'rifle':'rocket')
 }
 for(const e of own){
  if(D[e.type].building&&e.type!=='spire'&&e.build===1&&!e.repair&&e.hp<e.maxHp*.91&&(e.type==='core'||money>100))push({cmd:'repair',id:e.id})
 }
 const enemyAlive=[0,1,2].filter(i=>i!==p&&!s.players[i].dead)
 const enemyCore=foes.filter(e=>e.type==='core')
 const targeting=enemyCore.find(e=>e.p===mem.enemy)||enemyCore[0]
 const active=army.filter(e=>mem.wave?.includes(e.id)),available=army.filter(e=>!mem.wave?.includes(e.id))
 const close=available.filter(e=>dist(home,e)<18)
 if(threat&&t>=(mem.nextHome||0)){
   const defenders=close.filter(e=>!e.target)
   if(defenders.length)push({cmd:'attackMove',ids:ids(defenders),...pt(incursions[0])})
   mem.nextHome=t+45
 }
 if(targeting){
   const lock=army.filter(e=>e.order!=='attack'&&dist(e,targeting)<D[e.type].range+2.4)
   if(lock.length)push({cmd:'attack',target:targeting.id,ids:ids(lock)})
 }
 if(!enemyAlive.includes(mem.enemy)){
   mem.enemy=enemyAlive.find(i=>i===(p+(s.seed&1?2:1))%3)??enemyAlive[0]
   mem.wave=[];mem.nextWave=t+60
 }
 if(!enemyAlive.length)return out
 const launch= !threat && t>=(mem.nextWave||0)&&(
  (available.length>=22&&available.filter(e=>e.type==='artillery').length>=3)||
  available.length>=27||t>2350&&available.length>=15||t>3700&&available.length>=9)
 if(launch){
  const guard=close.slice(-Math.min(6,Math.floor(close.length*.25)))
  const force=army.filter(e=>(!e.target||dist(e,home)>14)&&!guard.includes(e))
  if(force.length){
   mem.wave=ids(force)
   push({cmd:'attackMove',ids:mem.wave,...pt(starts[mem.enemy])})
   mem.nextWave=t+300
  }
 }else if(t%80===0&&active.length){
  const idle=active.filter(e=>!e.target&&e.order==='guard')
  if(idle.length)push({cmd:'attackMove',ids:ids(idle),...pt(starts[mem.enemy])})
 }
 if(!threat&&!launch&&t>750&&t>=(mem.nextPatrol||0)&&close.length>=4&&me.spires<2){
   const dest=sp.find(e=>e.p!==p&&dist(e,home)<33&&!army.some(a=>dist(a,e)<5))
   if(dest){
    const patrol=close.filter(e=>['rifle','rocket','buggy'].includes(e.type)&&!e.target&&e.order==='guard').slice(0,3)
    if(patrol.length>=2){
     push({cmd:'attackMove',ids:ids(patrol),...offset(dest,dir+Math.PI,1.9)})
     mem.nextPatrol=t+370
    }
   }
 }
 return out
}

// On the archipelago the Foundry contests a nearby Spire with a braced
// mechanised section. A second force advances along the Goliath's road.
// Aircraft stay under the flak screen until there are enough for a sortie.
function expedition(s,p,mem){
 const me=s.players[p],t=s.tick,home=s.starts[p],mid=worldSize(s.map)/2,bearing=Math.atan2(mid-home.y,mid-home.x)
 const alive=[(p+1)%3,(p+2)%3].filter(i=>!s.players[i].dead)
 if(me.dead||s.winner!==null||!alive.length)return []
 const own=s.entities.filter(e=>e.p===p&&e.hp>0)
 const hostile=s.entities.filter(e=>e.p!==p&&e.p>=0&&e.type!=='spire'&&detected(s,p,e))
 const army=own.filter(e=>D[e.type].damage&&!D[e.type].building)
 const foeAtHome=hostile.filter(e=>D[e.type].damage&&dist(home,e)<14)
 const out=[],send=c=>{if(out.length>=10)return false;out.push(c);return true}
 // The same component checks that protect a human player's mixed group
 // also leave a stranded squad in place when a bridge goes down.
 const march=(units,to,cmd='attackMove')=>{
  const reachable=units.filter(e=>D[e.type].domain==='sea'?seaPassage(s,e,to):landPassage(s,e,to))
  return reachable.length&&send({cmd,ids:ids(reachable),...pt(to)})
 }
 const attack=(units,enemy)=>units.length&&send({cmd:'attack',ids:ids(units),target:enemy.id})
 const grid=own.reduce((n,e)=>n+D[e.type].power,0)
 const stock={},n=k=>stock[k]||0
 for(const e of own)for(const k of [e.type,...e.queue])stock[k]=n(k)+1
 const group=k=>own.filter(e=>e.type===k)
 const horizon={x:mid,y:mid},spires=s.entities.filter(e=>e.type==='spire').sort((a,b)=>dist(a,home)-dist(b,home))
 const post=spires[0]
 const roller=alive.filter(i=>s.players[i].spires>=5).sort((i,j)=>s.players[j].spires-s.players[i].spires)[0]
 const priority=spires.filter(e=>e.p!==p).sort((a,b)=>Number(b.p===roller)-Number(a.p===roller))
 const island=priority.find(e=>dist(horizon,e)>47)
 const mine=group('spire').find(e=>s.ore.some(o=>o.amount>=160&&dist(e,o)<7)&&!group('refinery').some(r=>dist(e,r)<10))
 const airRaid=foeAtHome.filter(u=>D[u.type].domain==='air')
 if(airRaid.length>=3)mem.lastRaid=t
 const alert=t-(mem.lastRaid??-2000)<1200
 const busy=new Set()
 let slots=me.cap-me.units-me.queued,money=me.money
 function train(type){
  if(slots<=0||money<D[type].cost||reason(s,p,type))return false
  const fac=own.find(e=>e.type===D[type].producer&&e.build===1&&!e.queue.length&&!busy.has(e.id))
  if(!fac||!send({cmd:'train',id:fac.id,type}))return false
  busy.add(fac.id);slots--;money-=D[type].cost;stock[type]=n(type)+1
  return true
 }
 function site(type,base=home){
  const turn=type==='flak'?[0,Math.PI,2.45,-2.45,2.98,-2.9,1.68,-1.68][n(type)%8]:type==='coil'?(n(type) ? .65 : -.65):type==='refinery'?-1.55:2.6+n(type)*.86
  const radii=type==='dock'?[14.4,12,16.5,18,20]:type==='flak'?[4.1,5.6,7.2,8.3,9.6,10.8]:type==='coil'?[7.2,6,8.4]:[6.5,4.7,8.3,10.5]
  for(const r of radii)for(let k=0;k<32;k++){
   const a=bearing+turn+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/16
   const loc=offset(base,a,r)
   if(canBuild(s,p,type,loc.x,loc.y))return loc
  }
 }
 function plan(){
  if(!n('reactor')||grid<0)return 'reactor'
  if(!n('refinery'))return 'refinery'
  if(!n('barracks'))return 'barracks'
  if(!n('factory'))return 'factory'
  if(grid<28||t>720&&grid<Math.min(65,25+20*n('spire')))return 'reactor'
  if(n('flak')<2)return 'flak'
  if(mine&&n('refinery')<3&&t>=(mem.retryMine||0))return 'refinery'
  if(!n('airfield'))return 'airfield'
  if(!n('radar'))return 'radar'
  if(!n('coil'))return 'coil'
  if(n('flak')<4&&t>380)return 'flak'
  if(n('flak')<5&&t>800&&t>=(mem.retryFlak||0))return 'flak'
  if(!n('dock')&&s.map>=3&&s.map!==5)return 'dock'
  if(n('airfield')<2&&t>175)return 'airfield'
  if(n('coil')<2&&t>1250)return 'coil'
  if(slots<6&&me.cap<64)return 'radar'
  if(n('flak')<(alert?8:7)&&t>1100&&t>=(mem.retryFlak||0))return 'flak'
  if(n('factory')<2&&money>1800)return 'factory'
 }
 if(!powerReason(s,p)){
  const hurt=own.filter(e=>e.hp<e.maxHp&&e.build===1&&e.type!=='spire')
  let best=0,chosen
  for(const u of hurt){
   const value=hurt.reduce((a,b)=>a+(dist(u,b)<4.95?Math.min(.45*b.maxHp,b.maxHp-b.hp)*(b.type==='core'?2:1):0),0)
   if(value>best){best=value;chosen=u}
  }
  // Hold Field Mend for a concerted air raid. Trigger after the Core
  // has taken enough damage for the repair to absorb the second volley.
  const core=group('core')[0]
  if(core&&core.hp<core.maxHp*.62)send({cmd:'ability',...pt(core)})
  else if(!airRaid.length&&(t<550&&best>410||best>2100))send({cmd:'ability',...pt(chosen)})
 }
 const structure=plan()
 const fuel=s.ore.filter(e=>dist(e,home)<13&&e.amount>=150)
 const refineries=group('refinery').filter(e=>e.build===1)
 for(const station of refineries){
  if(n('miner')>=12||dist(station,home)<14||station.queue.length||slots<=0||money<D.miner.cost||reason(s,p,'miner'))continue
  if(group('miner').filter(u=>dist(station,u)<12).length>=3)continue
  if(!s.ore.some(o=>dist(o,station)<12&&o.amount>=160))continue
  if(send({cmd:'train',id:station.id,type:'miner'})){
   busy.add(station.id);slots--;money-=D.miner.cost
  }
 }
 if(n('miner')<12&&group('miner').filter(e=>dist(home,e)<16).length<(fuel.length?5:0)&&n('refinery')&&(n('miner')<3||grid>=0))train('miner')
 if(fuel.length&&t%40===0){
  const lost=s.fieldView?[]:group('miner').filter(e=>dist(home,e)<16&&!e.returning&&e.cargo<100&&s.ore[e.deposit]&&dist(s.ore[e.deposit],home)>15)
  if(lost.length)march(lost,fuel[0],'harvest')
 }
 if(structure){
  const d=D[structure]
  if(money>=d.cost&&!reason(s,p,structure)){
   const pos=site(structure,structure==='refinery'&&n('refinery')&&mine?mine:home)
   if(pos&&send({cmd:'build',type:structure,...pos}))money-=d.cost
   else if(structure==='refinery')mem.retryMine=t+150
   else if(structure==='flak')mem.retryFlak=t+150
  }else if(!foeAtHome.length)money=Math.max(0,money-d.cost)
 }
 // Reserve credits for the next airframe. Cheap units ordered every
 // cycle would otherwise consume the last credits of every delivery.
 const wing=n('fighter')+n('bellwether')
 if(s.map===9&&n('airfield')&&!n('lift')&&island&&t>(mem.dropAgain||0))train('lift')
 if(s.map===9&&n('lift')+n('airfield')>0&&n('rifle')<2&&t<1800)train('rifle')
 if(s.dominion&&n('buggy')<5&&n('factory')&&t%50===0)train('buggy')
 if(n('dock')&&n('radar')&&!n('breaker')&&!mem.fleet&&t>250){
  if(train('breaker'))mem.fleet=true
  else if(!foeAtHome.length)money=Math.max(0,money-1090)
 }
 const jet=()=>train('fighter')
 const hull=()=>train('bellwether')
 const flak=foeAtHome.some(e=>D[e.type].domain==='air')
 if(wing<20){
  if(n('fighter')<4||flak||n('fighter')<n('bellwether')*(t>4200?2:3))jet()
  else if(!hull()&&n('radar')===0)jet()
  if(n('airfield')>=2&&n('fighter')<12&&(n('fighter')<n('bellwether')*(t>4200?2:3)||n('fighter')<4||flak))jet()
  if(wing<(t>4000?18:12)&&n('airfield')>0)money=Math.max(0,money-(wing<4?620:1190))
 }
 if(!n('breaker')&&n('dock')&&t>250)train('breaker')
 if(!n('cutter')&&money>900)train('cutter')
 if(n('goliath')<2)train('goliath')
 if(n('artillery')<5)train('artillery')
 if(n('tank')<4&&money>740)train('tank')
 if(n('guard')+n('rocket')<8&&money>750)train(n('guard')>n('rocket')?'rocket':'guard')
 const damage=own.filter(e=>D[e.type].building&&e.type!=='spire'&&e.build===1&&!e.repair&&e.hp<e.maxHp*.94)
 for(const u of damage.slice(0,2))if(money>75||u.type==='core')send({cmd:'repair',id:u.id})

 if(!alive.includes(mem.foe)||!s.fieldView&&roller!=null&&mem.foe!==roller&&!mem.flight&&t%300===0){
  mem.foe=roller??alive.at(-1);mem.flight=null
  mem.launch=t+40;mem.sortie=t+50;mem.navy=0
 }
 if(s.fieldView&&!s.fieldView.active)return out
 const target=s.fieldView?.target||s.starts[mem.foe]
 const lift=group('lift')[0]
 if(s.map===9&&lift&&t>=10){
  if(mem.airframe!==lift.id){
   mem.board=null;mem.drop=null;mem.airframe=lift.id;mem.dropAgain=t+660
  }
  if(mem.drop){
   if(dist(lift,mem.drop)<2){
    if(lift.passengers.length)send({cmd:'unload',ids:[lift.id]})
    else {mem.drop=null;mem.board=null;march([lift],offset(home,bearing+1,4),'move')}
   }
  }else if(mem.board&&lift.passengers.length&&t>mem.board+60){
   const landing=island||priority[0]||post
   mem.drop=offset(landing,Math.atan2(home.y-landing.y,home.x-landing.x),1.9)
   march([lift],mem.drop,'move')
  }else if(!mem.board&&dist(lift,home)<11&&priority.length){
   const section=army.filter(e=>['rifle','rocket','tank','guard'].includes(e.type)&&dist(e,home)<13&&e.order!=='load').slice(0,3)
   if(section.length){send({cmd:'load',ids:ids(section),target:lift.id});mem.board=t+1}
  }else if(mem.board&&t>mem.board+160)mem.board=null
 }
 const apc=group('anvil')[0]
 if(apc&&post&&!mem.dropped){
  if(!mem.loaded){
   const section=group('guard').slice(0,4)
   if(section.length)send({cmd:'load',ids:ids(section),target:apc.id})
   march(group('buggy'),post,'move')
   mem.loaded=true
  }else if(t>=30&&!mem.riding){
   march([apc],post,'move');mem.riding=t
  }else if(mem.riding&&(dist(post,apc)<2.9||t>mem.riding+130||foeAtHome.length)){
   if(apc.passengers.length)send({cmd:'unload',ids:[apc.id]})
   else mem.dropped=true
  }
 }
 // Keep the air patrol behind the Core between sorties so a rear
 // approach has to pass both interceptors and overlapping flak.
 const cover=group('fighter').filter(e=>dist(e,home)<19&&!mem.flight?.ids.includes(e.id))
 if(airRaid.length){
  const incoming=airRaid.sort((a,b)=>dist(a,home)-dist(b,home)||a.hp-b.hp)[0]
  attack(cover.filter(e=>e.target!==incoming.id),incoming)
 }else if(t%50===0){
  const patrol=offset(home,bearing+Math.PI,6.8)
  march(cover.filter(e=>!e.target&&dist(e,patrol)>4),patrol,'move')
 }
 const defenders=army.filter(e=>dist(e,home)<15&&!e.target&&e.order==='guard'&&e.type!=='fighter')
 if(foeAtHome.length&&t%30===0){
  const threat=foeAtHome.sort((a,b)=>dist(a,home)-dist(b,home))[0]
  march(defenders.filter(e=>D[threat.type].domain!=='air'||D[e.type].aa),threat)
 }
 const sea=army.filter(e=>D[e.type].domain==='sea')
 if(sea.length&&t>=mem.navy){
  // Pick a real, reachable water tile on the enemy coast. Breakers can
  // cut a hostile crossing to open a passage for the rest of the fleet.
  const span=s.entities.find(e=>e.type==='bridge'&&detected(s,p,e)&&dist(e,target)<24&&sea.some(u=>u.type==='breaker'&&dist(u,e)<12))
  if(span)attack(sea,span)
  else{
   const bearing=Math.atan2(home.y-target.y,home.x-target.x)
   let seaGoal
   for(const r of [11.5,13,15,18,21]){
    for(let k=0;k<20;k++){
     const loc=offset(target,bearing+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/10,r)
     if(loc.x<1||loc.y<1||loc.x>=mid*2-1||loc.y>=mid*2-1||!seaAt(s,loc.x,loc.y))continue
     if(seaPassage(s,sea[0],loc)){seaGoal=loc;break}
    }
    if(seaGoal)break
   }
   if(seaGoal)march(sea,seaGoal)
  }
  mem.navy=t+(span?60:200)
 }
 const ground=army.filter(e=>!D[e.type].domain&&e.order!=='load'&&!spires.some(q=>dist(e,q)<4&&e.type!=='goliath'&&e.type!=='artillery'))
 if(s.map===9&&(s.dominion||me.spires<3)&&t>=160&&t>=(mem.push||0)){
  const open=priority.filter(q=>dist(horizon,q)<45&&!army.some(e=>!D[e.type].domain&&dist(e,q)<3.5))
  const recruits=ground.filter(e=>['guard','buggy','rifle','rocket','anvil','tank'].includes(e.type)&&!e.target&&e.order==='guard')
  for(const q of open.slice(0,2)){
   const fast=recruits.sort((a,b)=>dist(a,q)-dist(b,q)).splice(0,2)
   march(fast,offset(q,Math.atan2(home.y-q.y,home.x-q.x),2.15),'move')
  }
  if(open.length&&roller!=null){
   const escort=army.filter(e=>D[e.type].domain==='air'&&!mem.flight?.ids.includes(e.id)&&!e.target)
   march(escort.slice(0,3),open[0])
  }
  mem.push=t+100
 }else if(t>=mem.launch&&(ground.length>=6||t>1000)&&!foeAtHome.length&&t>150){
  const advance=ground.filter(e=>!e.target&&e.order!=='move')
  march(advance,roller!=null&&priority.length?priority[0]:target)
  mem.launch=t+190
 }
 const air=army.filter(e=>D[e.type].domain==='air')
 // A thin stream of individual replacements feeds a fortified position.
 // If two assaults fail, wait for a full formation and vary the direction.
 const mass=(mem.attempts||0)>=2||t>5000
 const wingReady=air.length>=(mass?18:13)||air.length>=9&&slots<=1||air.length>=7&&me.money<200&&t>13500
 if(!mem.flight&&!airRaid.length&&t>=mem.sortie&&wingReady){
  mem.attempts=(mem.attempts||0)+1
  const rear=Math.atan2(target.y-mid,target.x-mid)
  const side=Math.sign((home.y-target.y)*Math.cos(rear)-(home.x-target.x)*Math.sin(rear))||1
  const staging=offset(target,rear+side*(mass?1.17:.66),mid===40?12.4:14)
  const flank=offset(target,rear+side*1.82,19)
  const patrol=alert&&!mass?cover.slice(-3):[]
  const strike=air.filter(e=>!patrol.includes(e))
  mem.flight={start:t,ids:ids(strike),staging}
  march(strike,flank,'move')
  send({cmd:'move',ids:ids(strike),...staging,append:true})
 }
 if(mem.flight){
  const wave=air.filter(e=>mem.flight.ids.includes(e.id))
  const ready=wave.filter(e=>dist(e,mem.flight.staging)<4.6)
  const elapsed=t-mem.flight.start
  if(!wave.length||ready.length>=wave.length*.92||elapsed>(mid===40?350:460)){
   march(wave,target,'move')
   mem.flight=null;mem.sortie=t+170
  }
 }
 const core=hostile.find(e=>e.type==='core'&&e.p===mem.foe)
 if(core)attack(army.filter(e=>!mem.flight?.ids.includes(e.id)&&(e.target!==core.id||e.order!=='attack')&&dist(e,core)<D[e.type].range+(D[e.type].domain==='air'?7:2)),core)
 return out
}
