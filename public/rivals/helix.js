import {reachOrders} from '../reach-ai.js'
import {horizonOrders,knownSea as seaPassage,observedSea as seaAt,knownLand as landPassage} from '../horizon-ai.js'
import {worldSize,wetMap} from '../world.js'
import {campaignOrders} from '../sim.js'
// Helix economic opening with a forward research wing.
import {D,visible,detected,deployReason,canBuild,reason,powerReason} from '../sim.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const pi=Math.PI
const loc=(a,r,t)=>({x:a.x+r*Math.cos(t),y:a.y+r*Math.sin(t)})
const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const sortBy=(a,score)=>[...a].sort((a,b)=>score(a)-score(b))
export function play(s,p,mem){
 if(s.horizon&&s.map===10)return reachOrders(s,p,mem)
 if(s.horizon&&!s.fieldView)return horizonOrders(s,p,mem,v=>play(v,p,mem))
 if(s.fieldView&&!s.expedition&&s.map!==9)return campaignOrders(s,p,mem,true)
 if(s.expedition||s.map===9)return shadowWing(s,p,mem)
 if(s.extended||s.map>=3)return campaignOrders(s,p,mem,true)
 let me=s.players[p],base=s.starts[p],tick=s.tick
 if(me.dead||s.winner!==null)return []
 const out=[],my=s.entities.filter(e=>e.p===p),army=my.filter(e=>!D[e.type].building&&e.type!=='miner')
 const enemies=s.entities.filter(e=>e.p>=0&&e.p!==p&&e.type!=='spire'&&visible(s,p,e.x,e.y))
 const threatened=sortBy(enemies.filter(e=>!D[e.type].building&&e.type!=='miner'&&dist(e,base)<14),e=>dist(e,base))
 const spires=sortBy(s.entities.filter(e=>e.type==='spire'),e=>dist(e,base))
 const totals={},count=k=>totals[k]||0
 let cash=me.money, power=me.power-me.used, slots=me.cap-me.units-me.queued
 let front=dir(base,{x:40,y:40})
 for(const e of my){
  if(e.build<1)power+=D[e.type].power
  for(const k of [e.type,...e.queue])totals[k]=count(k)+1
 }
 const order=(a,b,cmd='attackMove')=>{
   if(!a.length)return
   let ids=a.map(e=>e.id)
   out.push(cmd==='attack'?{cmd,ids,target:b.id}:{cmd,ids,x:b.x,y:b.y})
 }
 if(!powerReason(s,p)&&enemies.length){
   let target=null,best=0
   for(const e of enemies){
    let value=enemies.reduce((a,b)=>a+(dist(e,b)<=4.5?(D[b.type].building?22:Math.min(235,b.hp)+(b.hp<=235?80:0)):0),0)
    if(value>best){best=value;target=e}
   }
   if(best>455||threatened.length&&best>270)out.push({cmd:'ability',x:target.x,y:target.y})
 }
 function build(type,at=base,angle=front+pi,r=6.3){
  if(reason(s,p,type)||cash<D[type].cost)return false
  for(const k of [r,4.9,7.9,6.1])for(let i=0;i<40;i++){
   const a=loc(at,k,angle+(i%2?1:-1)*Math.ceil(i/2)*.155)
   if(canBuild(s,p,type,a.x,a.y)){
    out.push({cmd:'build',type,...a});cash-=D[type].cost;totals[type]=count(type)+1;return true
   }
  }
  return false
 }
 function train(type,factory,reserve=0){
  if(!factory||factory.build<1||factory.queue.length||slots<1||cash<D[type].cost+reserve||reason(s,p,type))return false
  cash-=D[type].cost;slots--;totals[type]=count(type)+1
  out.push({cmd:'train',type,id:factory.id});return true
 }
 let minerCount=tick<1250?5:4
 const ref=my.filter(e=>e.type==='refinery')
 for(let r of ref)if(count('miner')<minerCount)train('miner',r)
 if(!count('reactor')||power<0)build('reactor',base,front+pi-.65)
 else if(!count('refinery'))build('refinery',base,front-pi/2,5)
 else if(!count('barracks'))build('barracks',base,front+pi,4.65)
 else if(!count('factory'))build('factory',base,front+1.1,5.3)
 else if(count('refinery')<2&&tick>140)build('refinery',base,front-1.06,7.45)
 else if(power<36)build('reactor',base,front+pi-.63)
 else if(!count('radar')||slots<6&&me.cap<64)build('radar',base,front-.12,6.35)
 else if(count('turret')<4)build('turret',base,front+[-.41,.34,-1.08,.99][count('turret')],5.7)
 else if(tick>1120&&spires.some(e=>e.p===p&&dist(e,base)<30&&!ref.some(u=>dist(u,e)<10))&&cash>650){
   let spr=spires.find(e=>e.p===p&&dist(e,base)<30&&!ref.some(u=>dist(u,e)<10))
   build('refinery',spr,dir(spr,base),4.5)
  } else if(count('factory')<2||count('factory')<3&&cash>1400)build('factory',base,front-(.9+count('factory')*.25),5.5)
 else if(count('barracks')<2&&cash>850)build('barracks',base,front-1.84,6.25)
 else if(cash>1350&&count('turret')<5)build('turret',base,front+(count('turret')===2?0:count('turret')===3?-1.33:1.33),7.8)
 let reserve=!count('factory')?800:!count('refinery')?650:!count('radar')?400:0
 for(const f of my.filter(e=>e.type==='factory')){
   let first=count('artillery')<=count('mech')+4?'artillery':'mech'
   if(!train(first,f,reserve)&&first==='mech'&&cash<550&&threatened.length)train('tank',f)
 }
 for(const b of my.filter(e=>e.type==='barracks')){
  if(count('rocket')+count('rifle')<12+count('mech')*2||cash>1200)
   train(count('rifle')*2<count('rocket')?'rifle':'rocket',b,threatened.length?0:reserve)
 }
 for(let e of my)if(D[e.type].building&&e.type!=='spire'&&e.hp<e.maxHp*.94&&!e.repair&&e.build===1&&cash>=25&&out.length<6)out.push({cmd:'repair',id:e.id})
 if(tick===0){
   order(army.filter(e=>e.type==='buggy'),spires[1]);order(army.filter(e=>e.type==='rifle'),spires[0])
 }
 if(threatened.length){
  let defenders=army.filter(e=>dist(e,base)<20&&(!e.target||e.order==='guard'))
  if(defenders.length&&tick%20===0)order(defenders,threatened[0])
 }
 if(tick>350 && tick%100===0 && !threatened.length && (tick<830 || (tick>1500&&army.length>6))){
   const near=spires.find(e=>e.p!==p&&dist(e,base)<30&&army.every(b=>dist(e,b)>6))
   if(near)order(army.filter(e=>e.order==='guard'&&dist(e,base)<12&&(e.type==='rifle'||e.type==='rocket')).slice(0,3),near)
 }
 if(tick>850){
  const rivals=[(p+1)%3,(p+2)%3].filter(i=>!s.players[i].dead)
  if(!rivals.length)return out.slice(0,10)
  if(!rivals.includes(mem.enemy)){mem.enemy=rivals.at(s.seed&1?-1:0);mem.wave=0}
  let foe=s.starts[mem.enemy],core=enemies.find(e=>e.p===mem.enemy&&e.type==='core')
  let outside=army.filter(e=>dist(e,base)>=14)
  let idle=army.filter(e=>e.order==='guard'&&!e.target&&dist(e,base)<14)
  if(!threatened.length&&((idle.length>=16&&count('artillery')>=4)||(outside.length>=6&&idle.length>=4)||idle.length>=22||!slots)){
   order(idle,foe)
   mem.wave=tick
  }
  if(core){
   const focused=army.filter(e=>dist(e,core)<13&&e.order!=='attack')
   if(focused.length)order(focused,core,'attack')
  }
  if(tick%70===0){
    let free=outside.filter(e=>!e.target&&e.order==='guard')
    if(free.length>=2||mem.wave)order(free,foe)
  }
 }
 return out.slice(0,10)
}

// Helix fights for the centre while its forward Factory opens a second front.
// All decisions use ordinary orders, public map markers and detected targets.
function shadowWing(s,p,mem){
 const me=s.players[p],tick=s.tick,own=s.entities.filter(e=>e.p===p&&e.hp>0)
 const group=k=>own.filter(e=>e.type===k),base=group('core')[0],side=worldSize(s.map),centre={x:side/2,y:side/2}
 const rivals=[(p+1)%3,(p+2)%3].filter(i=>!s.players[i].dead)
 if(!base||me.dead||!rivals.length||s.winner!==null)return []
 const spires=sortBy(s.entities.filter(e=>e.type==='spire'),e=>dist(base,e))
 const seen=s.entities.filter(e=>e.p>=0&&e.p!==p&&e.type!=='spire'&&detected(s,p,e))
 // Use the visible field and public marker ownership, never a faction name.
 const pressure=i=>spires.filter(e=>e.p===i).length*3+seen.filter(e=>e.p===i&&D[e.type].damage&&dist(e,base)<18).length
 const leaderNow=sortBy(rivals,i=>-pressure(i))[0]
 if(!rivals.includes(mem.foe)||!s.fieldView&&tick%150===0&&!mem.flight?.length&&pressure(leaderNow)>=pressure(mem.foe)+3){
  mem.foe=pressure(leaderNow)>0?leaderNow:rivals.at(-1)
  mem.rig=null;mem.flight=[]
 }
 const out=[],send=c=>{if(out.length<12)out.push(c)}
 const go=(units,a,cmd='attackMove')=>{
  if(!a||!units.length)return
  const ready=units.filter(e=>D[e.type].domain==='sea'?seaPassage(s,e,a):landPassage(s,e,a))
  if(ready.length)send({cmd,ids:ready.map(e=>e.id),x:a.x,y:a.y})
 }
 const hit=(units,a)=>{if(units.length&&a)send({cmd:'attack',ids:units.map(e=>e.id),target:a.id})}
 const point=(a,r,t)=>{
  const v=loc(a,r,t),bound=x=>Math.max(2,Math.min(x,side-2))
  return {x:bound(v.x),y:bound(v.y)}
 }
 const front=dir(base,centre),target=s.fieldView?.target||s.starts[mem.foe]
 const enemy=seen.find(e=>e.p===mem.foe&&e.type==='core')
 const intruders=sortBy(seen.filter(e=>D[e.type].damage&&dist(base,e)<15),e=>dist(e,base))
 const raiders=intruders.filter(e=>D[e.type].domain==='air')
 const threat=raiders[0]||intruders[0]
 if(raiders.length>3)mem.warning=tick+950
 const mid=sortBy(spires,e=>dist(e,centre))[0]||centre
 const wing=own.filter(e=>e.type==='veil'||e.type==='fighter')
 const fleet=own.filter(e=>e.type==='undertow'||e.type==='cutter')
 const defenders=own.filter(e=>D[e.type].damage&&!D[e.type].domain&&!D[e.type].building)
 const stock={},n=k=>stock[k]||0
 let funds=me.money,slots=me.cap-me.units-me.queued,grid=me.power-me.used
 for(const u of own){
  for(const k of [u.type,...u.queue])stock[k]=n(k)+1
  if(u.build<1)grid+=D[u.type].power
 }
 function train(kind,at){
  const b=at||group(D[kind].producer).find(e=>e.build===1&&!e.queue.length)
  if(!b||b.build<1||b.queue.length||slots<=0||funds<D[kind].cost||reason(s,p,kind))return false
  send({cmd:'train',id:b.id,type:kind});funds-=D[kind].cost;slots--;stock[kind]=n(kind)+1
  return true
 }
 function construct(kind,angle,origin=base){
  if(funds<D[kind].cost||reason(s,p,kind))return false
  const radii=kind==='flak'?[3.65,4.9,6.5,7.8]:origin!==base?[4.3,5,6]:kind==='dock'?[14,13,15,17,19,21,11]:[5.8,7.9,4.7,9.9]
  for(const r of radii)for(let i=0;i<36;i++){
   const a=point(origin,r,angle+(i%2?1:-1)*Math.ceil(i/2)*pi/18)
   if(canBuild(s,p,kind,a.x,a.y)){
    send({cmd:'build',type:kind,...a});funds-=D[kind].cost;stock[kind]=n(kind)+1
    return true
   }
  }
  return false
 }
 // Bloom can save the bridgehead or suppress fighter cover during the sortie.
 if(!powerReason(s,p)){
  let goal,top=0
  for(const e of seen){
   let score=0
   for(const u of seen)if(dist(u,e)<4.49){
    const damage=D[u.type].building?115:235
    score+=(Math.min(u.hp,damage)+(u.hp<=damage?110:0))*(D[u.type].aa?1.28:1)
   }
   if(score>top){top=score;goal=e}
  }
  if(goal&&(top>=(tick<330?475:1200)||raiders.length>=3&&top>=640||enemy&&mem.flight?.length&&top>890||base.hp<base.maxHp*.8&&top>260))send({cmd:'ability',x:goal.x,y:goal.y})
 }
 // After a beachhead is secured, mine the island with its own harvesters.
 if(!tick&&s.urban&&s.map===9&&s.dominion)mem.escortSpires=true
 const onCrown=s.map===9,control=onCrown&&(s.dominion||me.spires<4),close=(a,b,r)=>dist(a,b)<=r
 const island=onCrown&&spires.find(e=>e.p===p&&dist(e,centre)>47)
 const remote=e=>island&&close(e,island,11)
 const depot=group('refinery').find(remote)
 const leader=rivals.find(i=>spires.filter(e=>e.p===i).length>=5)
 const urgent=s.dominion&&leader!==undefined
 const priority=sortBy(spires.filter(e=>e.p!==p),e=>dist(e,base)+(urgent&&e.p===leader?-58:0)+(e.p===-1?-9:0))
 for(const refinery of group('refinery')){
  const home=close(base,refinery,16),demand=home?(tick<1600?6:3):4
  const staff=group('miner').filter(e=>close(refinery,e,16)).length
  if(staff<demand&&(!home||tick<1850||n('miner')<2)&&n('miner')<9&&(!threat||!home||tick<1300||!staff&&tick%140===0))train('miner',refinery)
 }
 const airRaid=raiders.length>0
 const naval=wetMap(s.map)
 const plan=!n('reactor')||grid<0?'reactor':!group('refinery').some(e=>close(base,e,16))?'refinery':!n('barracks')?'barracks':
  airRaid&&!n('flak')?'flak':!n('factory')?'factory':grid<36?'reactor':!n('airfield')?'airfield':
  !n('radar')?'radar':n('flak')<2?'flak':n('airfield')<2?'airfield':
  !n('blade')?'blade':n('flak')<(mem.warning>tick?8:tick>800?6:4)?'flak':naval&&!n('dock')?'dock':!onCrown&&n('refinery')<2&&tick>240?'refinery':
  slots<5&&me.cap<64?'radar':n('airfield')<3&&funds>=1500?'airfield':
  n('blade')<2&&funds>1250?'blade':null
 if(island&&!depot&&group('refinery').length<2&&grid>24&&tick>330&&n('radar')&&tick%30===0&&funds>=650)construct('refinery',dir(island,centre),island)
 else if(plan){
  const a=plan==='refinery'?front-1.16:plan==='dock'?front-.4:plan==='blade'?front+.23:
   plan==='flak'?front+[pi,pi+.8,pi-.8,.9,-1.2,pi+.4,pi-.4,0][n('flak')]:front+pi-.85
  if(!construct(plan,a)&&!threat&&(!n('radar')||!n('airfield')))funds-=D[plan].cost
 }
 const mole=group('mole')[0]
 if(mole&&(!s.fieldView||s.fieldView.active)){
  if(!mem.rig||mem.rig.id!==mole.id)mem.rig={id:mole.id,seq:0}
  const rig=mem.rig
  if(rig.goal&&dist(mole,rig.goal)<2.5&&!deployReason(s,mole))send({cmd:'deploy',ids:[mole.id]})
  else if(!rig.goal||!mole.walking||dist(mole,rig.goal)<1){
   const i=rig.seq++
   rig.goal=point(target,[10.5,9.7,11.2,8.4][i%4],dir(target,centre)+1.47+i*.61)
   go([mole],rig.goal,'move')
  }
 }
 const forward=group('factory').find(e=>e.deployed)
 if(s.pioneer&&!forward&&!mole&&!n('mole')&&n('veil')>=3&&!mem.nextRig&&!threat&&tick<1600){
  if(train('mole'))mem.nextRig=tick+1100
  else funds-=D.mole.cost
 }
 // Fly an infantryman to an offshore mine. In Dominion, return for
 // another infantryman whenever a second island is available.
 const lift=group('lift')[0],outpost=onCrown&&priority.find(e=>dist(e,centre)>47)
 if(control&&mem.landing?.done&&tick>mem.landing.at+340)mem.landing=null
 if(control&&!lift&&mem.landing&&tick>mem.landing.at+300)mem.landing=null
 if((!s.fieldView||s.fieldView.active)&&onCrown&&!mem.landing&&outpost&&lift){
  const volunteer=[...group('rifle'),...group('rocket'),...group('scout')].find(e=>close(e,base,14)&&!e.target)
  if(volunteer)mem.landing={at:tick,cargo:volunteer.id,x:outpost.x,y:outpost.y}
 }
 const drop=mem.landing
 if(drop&&!drop.done&&lift&&!lift.passengers.length){
  const unit=own.find(e=>e.id===drop.cargo)
  if(!unit||tick-drop.at>130)mem.landing=null
  else if(unit.order!=='load'||tick%40===0){
   go([lift],unit,'move')
   send({cmd:'load',ids:[unit.id],target:lift.id})
  }
 }
 if(drop&&lift&&lift.passengers.length){
  if(close(lift,drop,1.8)){send({cmd:'unload',ids:[lift.id]});drop.done=true}
  else if(lift.order!=='move')go([lift],drop,'move')
 }
 if(drop?.done&&tick<drop.at+450){
  const soldier=own.find(e=>e.id===drop.cargo)
  if(soldier&&dist(soldier,drop)>3.5&&soldier.order!=='move')go([soldier],drop,'move')
 }
 if(onCrown&&outpost&&!mem.landing&&!n('lift')&&(tick<1080||control&&tick%100===0)&&n('radar')&&n('rocket')>=1&&funds>=490)train('lift')
 else for(const runway of group('airfield'))if(!runway.queue.length&&runway.build===1){
  if(!train('veil',runway)&&(!n('radar')||airRaid))train('fighter',runway)
 }
 if(forward)train('artillery',forward)
 if(control&&priority.length&&n('scout')<6&&(urgent||funds>180)&&n('rocket')>=1&&tick%30===0)train('scout')
 else if(threat&&n('rocket')<10||n('rocket')<3&&funds>400)train('rocket')
 if(n('radar')&&n('veil')<(tick>4100&&!s.dominion?17:7)&&group('airfield').some(e=>e.build===1&&!e.queue.length))funds-=D.veil.cost
 if(!forward&&!mole&&!n('mole')&&n('veil')>=2&&tick>(mem.nextRig||0)&&!threat&&train('mole'))mem.nextRig=tick+1100
 if(naval&&n('undertow')<2&&funds>1040)train('undertow')
 if(funds>=800||threat){
  const home=group('factory').find(e=>!e.deployed)
  if(home)train(n('artillery')>=2?'mech':'artillery',home)
 }
 if(funds>600&&!n('rocket')&&n('scout')<3)train('scout')
 for(const b of own)if(D[b.type].building&&b.build===1&&b.type!=='spire'&&!b.repair&&b.hp<b.maxHp*.91&&funds>60)send({cmd:'repair',id:b.id})
 if(s.fieldView&&!s.fieldView.active)return out
 // Split the Pioneer scouts and keep a sentry on captured objectives.
 const holdSpires=mem.escortSpires&&s.pioneer
 if(!mem.deployed){
  mem.deployed=true
  if(holdSpires){
   go(group('ghost'),mid,'move')
   go(group('buggy'),spires[2],'move')
  }else go([...group('ghost'),...group('buggy')],mid,'move')
  const scouts=group('scout')
  go(scouts.slice(0,1),spires[0],'move')
  go(scouts.slice(1),spires[1],'move')
  go([...group('tank'),...group('rifle').filter(e=>drop?.cargo!==e.id)],mid)
 }
 if(control&&tick>80&&tick%30===0){
  // The gold markers are public even in fog. Use the enemy's lead to decide
  // which routes to contest, without revealing its troops or production.
  const patrol=defenders.filter(e=>(['scout','ghost','buggy'].includes(e.type)||holdSpires&&e.type==='rocket')&&e.id!==drop?.cargo&&!remote(e)&&e.order!=='load')
  const occupied=holdSpires?spires:priority
  const available=patrol.filter(e=>e.order==='guard'&&!e.target&&!occupied.some(a=>close(e,a,3.7)))
  const sites=priority.filter(e=>dist(e,centre)<45&&!patrol.some(u=>close(e,u,3.5)||u.goal&&close(e,u.goal,2.5)))
  for(const objective of sites.slice(0,3)){
   const scout=sortBy(available,u=>dist(u,objective))[0]
   if(!scout)break
   go([scout],objective,'move');available.splice(available.indexOf(scout),1)
  }
 }
 if(tick%50===0&&tick>0){
  const unclaimed=spires.find(e=>e.p!==p&&dist(base,e)<32)
  const patrol=defenders.filter(e=>['scout','ghost','buggy'].includes(e.type)&&!remote(e)&&e.order==='guard'&&!e.target&&spires.every(a=>dist(a,e)>3.7||a.p===p))
  if(unclaimed&&!threat&&!control)go(patrol,unclaimed,'move')
  // Stop in a reachable channel within range of a shoreline, never ask a
  // submarine to move onto a building or cut across an intact bridge.
  const boats=fleet.filter(e=>!e.target&&e.order==='guard')
  if(boats.length){
   const deckCount=s.entities.filter(e=>e.type==='bridge').length
   if(!mem.channel||mem.channel.foe!==mem.foe||mem.channel.deckCount!==deckCount){
    const water=[]
    for(let j=0;j<24;j++){
     const q=point(target,11.9,dir(target,base)+j*pi/12)
     if(seaAt(s,q.x,q.y))water.push(q)
    }
    const aim=sortBy(water,q=>dist(q,boats[0])).find(q=>seaPassage(s,boats[0],q))
    mem.channel={foe:mem.foe,deckCount,aim:aim||null}
   }
   if(enemy)hit(boats,enemy)
   else go(boats,mem.channel.aim)
  }
 }
 if(forward){
  const siege=defenders.filter(e=>dist(e,base)>18&&['artillery','mech'].includes(e.type))
  if(enemy)hit(siege.filter(e=>e.target!==enemy.id),enemy)
  else go(siege.filter(e=>e.order==='guard'&&!e.target),target)
 }
 if(threat&&tick%20===0){
  const defence=defenders.filter(e=>!e.target&&dist(e,base)<13&&e.order!=='load'&&e.id!==drop?.cargo)
  if(seaAt(s,threat.x,threat.y))hit(defence.filter(e=>D[threat.type].domain!=='air'||D[e.type].aa),threat)
  else go(defence,threat)
 }
 // Keep replacements in reserve, so they cannot be consumed in ones and
 // twos. Approach the enemy from the sea opposite the fortified causeway.
 if(!mem.flight)mem.flight=[]
 const aloft=wing.filter(e=>mem.flight.includes(e.id))
 // A late-game fortified airspace requires an entire squadron. Harassing
 // with small groups simply lets the defender repair between passes.
 const siegeSize=tick>4100&&!s.dominion?17:tick>5100?8:tick>2750?11:14
 const reserve=wing.filter(e=>!mem.flight.includes(e.id))
 if(aloft.length){
  if(enemy)hit(aloft.filter(e=>e.target!==enemy.id),enemy)
  else if(tick-mem.depart>320)mem.flight=[]
  else go(aloft.filter(e=>e.order==='guard'),target,'move')
 }
 // Meet the capture team at its next Spire. Aircraft can cover a landing
 // but only troops on the ground can actually take the objective.
 if(mem.escortSpires&&!threat&&priority.length&&reserve.length>=2){
  const exposed=priority.find(a=>defenders.some(e=>close(a,e,7)||e.goal&&close(a,e.goal,3.7)))||priority[0]
  go(reserve.filter(e=>e.order==='guard'&&!e.target&&!close(e,exposed,4)),exposed)
 }else if(!mem.escortSpires&&urgent&&!threat&&priority.some(e=>e.p===leader)&&reserve.length>=2&&reserve.length<10){
  const exposed=priority.find(e=>e.p===leader)
  go(reserve.filter(e=>e.order==='guard'&&!e.target),exposed)
 }else if(!aloft.length&&!airRaid&&reserve.length>=siegeSize){
  const squad=reserve.slice(0,-1)
  mem.flight=squad.map(e=>e.id);mem.depart=tick
  const coast=dir(centre,target),k=mem.foe===(p+1)%3?-1:1
  const gap=point(target,19,coast+k*1.14)
  const rear=point(target,8.5,coast)
  go(squad,gap,'move')
  for(const a of [rear,target])send({cmd:'move',ids:mem.flight,append:true,x:a.x,y:a.y})
 }else if(threat)hit(reserve.filter(e=>e.target!==threat.id),threat)
 else if(tick%40===0)go(reserve.filter(e=>!e.target&&dist(base,e)>6),point(base,3,front+pi),'move')
 if(tick>950&&tick%90===0&&!threat)go(defenders.filter(e=>e.order==='guard'&&!e.target&&['artillery','mech','tank'].includes(e.type)&&dist(e,base)<13),target)
 return out
}
