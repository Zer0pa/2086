import {campaignOrders} from '../sim.js'
// Kestrel's Flux Circuit. A player-level policy using only public and visible information.
import {reachOrders} from '../reach-ai.js'
import {horizonOrders,knownSea as seaPassage,observedSea as seaAt} from '../horizon-ai.js'
import {wetMap,worldSize} from '../world.js'
import {D,reason,visible,canBuild,powerReason,detected} from '../sim.js'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const polar=(base,r,a)=>({x:base.x+Math.cos(a)*r,y:base.y+Math.sin(a)*r})
const nearest=(a,list)=>[...list].sort((u,v)=>distance(u,a)-distance(v,a))[0]
const heading=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const middle={x:40,y:40}
const fighter=e=>!D[e.type].building&&e.type!=='miner'
const ids=group=>group.map(e=>e.id)
export function play(s,p,mem){
 if(s.horizon&&s.map===10)return reachOrders(s,p,mem)
 if(s.horizon&&!s.fieldView)return horizonOrders(s,p,mem,v=>play(v,p,mem))
 if(s.fieldView&&!s.expedition&&s.map!==9)return campaignOrders(s,p,mem,true)
 if(s.expedition||s.map===9)return archipelago(s,p,mem)
 if(s.extended||s.map>=3)return campaignOrders(s,p,mem,true)
 const me=s.players[p],t=s.tick,own=s.entities.filter(v=>v.p===p)
 const core=own.find(e=>e.type==='core')
 if(!core||me.dead||s.winner!==null)return []
 const out=[],send=o=>{if(out.length<10)out.push(o)}
 const spires=s.entities.filter(e=>e.type==='spire').sort((a,b)=>distance(a,core)-distance(b,core))
 const enemies=s.entities.filter(e=>e.p!==p&&e.p>=0&&e.type!=='spire'&&visible(s,p,e.x,e.y))
 const team=own.filter(fighter),around=enemies.filter(e=>fighter(e)&&distance(core,e)<16)
 const rivalIdx=(s.seed&1?[(p+2)%3,(p+1)%3]:[(p+1)%3,(p+2)%3]).filter(i=>!s.players[i].dead)
 if(!rivalIdx.length)return []
 if(!rivalIdx.includes(mem.foe))mem.foe=rivalIdx[0]
 const foe=mem.foe,enemy=s.starts[foe],angle=heading(core,middle)
 const group=type=>own.filter(e=>e.type===type)
 const stock=type=>group(type).length+own.reduce((n,b)=>n+b.queue.filter(y=>y===type).length,0)
 const has=type=>group(type).some(v=>v.build===1)
 let money=me.money,slots=me.cap-me.units-me.queued
 const power=own.filter(e=>e.build<1).reduce((n,e)=>n+D[e.type].power,me.power-me.used)
 const train=(type,producer)=>{
   if(slots<1||money<D[type].cost||reason(s,p,type))return
   const station=producer||group(D[type].producer).find(e=>e.queue.length===0&&e.build===1)
   if(!station)return
   send({cmd:'train',id:station.id,type});slots--;money-=D[type].cost
 }
 const build=(type,a,site=core,r=5.9)=>{
   if(money<D[type].cost||reason(s,p,type))return false
   for(let j=0;j<78;j++){
    const at=polar(site,[r,7.6,4.5][Math.floor(j/26)],a+(j%2?1:-1)*Math.ceil((j%26)/2)*.25)
    if(canBuild(s,p,type,at.x,at.y)){
     send({cmd:'build',type,...at});money-=D[type].cost;return true
    }
   }
   return false
 }
 function march(list,pt,mode='attackMove'){
   if(list.length)send({cmd:mode,ids:ids(list),x:pt.x,y:pt.y})
 }
 const focus=(list,z)=>{if(list.length&&z)send({cmd:'attack',ids:ids(list),target:z.id})}
 if(!powerReason(s,p)){
   const a=around.length>2?core:nearest(enemy,spires.filter(e=>e.p===p))||core
   send({cmd:'ability',x:a.x,y:a.y});slots-=3
 }
 if(!stock('reactor'))build('reactor',angle+3.1)
 else if(!stock('refinery'))build('refinery',angle+1.45)
 else if(!stock('barracks'))build('barracks',angle+.58)
 else if(power<0)build('reactor',angle+Math.PI)
 else if(!stock('factory'))build('factory',angle-.43)
 else if(!stock('radar'))build('radar',angle+2.6)
 else if(power<31)build('reactor',angle-2.66)
 else if(stock('turret')<2)build('turret',angle+[.73,-.65,0][stock('turret')],core,6.25)
 else if(stock('factory')<2&&money>=800)build('factory',angle+2)
 else if(stock('barracks')<2&&stock('factory')>=3&&money>=550)build('barracks',angle-2.07)
 else if(slots<=7&&me.cap<64&&stock('radar')<4)build('radar',angle+1.8)
 else if(stock('factory')<3&&money>=1000)build('factory',angle-.9)
 else if(stock('turret')<3&&money>=720)build('turret',angle+.01,core,8.1)
 else if(stock('refinery')<2&&t>=1250&&money>=860)build('refinery',angle-1.27,core,6.8)
 for(const e of own.filter(e=>D[e.type].building&&e.type!=='spire'&&!e.repair&&e.hp<e.maxHp*.9&&e.build===1).slice(0,2))send({cmd:'repair',id:e.id})
 if(stock('miner')<6+(has('radar')?2:0))train('miner')
 // Distribute deliveries between separate nearby sources. Don't redirect loaded harvesters.
 mem.miner??={}
 const nodes=s.ore.filter(n=>distance(n,core)<14&&visible(s,p,n.x,n.y)&&n.amount>200)
 for(const miner of group('miner')){
   if(mem.miner[miner.id]||miner.cargo>0||!nodes.length)continue
   const ref=nearest(miner,group('refinery'))
   if(!ref)continue
   const ranked=nodes.slice().sort((a,b)=>distance(ref,a)-distance(ref,b))
   const index=Object.keys(mem.miner).length%Math.min(4,ranked.length)
   const ore=ranked[index];mem.miner[miner.id]=1
   march([miner],ore,'harvest')
 }
 for(const f of group('factory').filter(e=>e.build===1&&!e.queue.length)){
   const siege=has('radar')&&stock('artillery')<Math.max(3,stock('tank')*1.8+1)
   train(siege?'artillery':has('radar')&&stock('tank')>=2&&stock('mech')<=4?'mech':'tank',f)
 }
 for(const b of group('barracks').filter(e=>e.build===1&&!e.queue.length)){
   if(!stock('radar')&&money<850||!stock('factory')&&money<980)continue
   if(stock('rocket')+stock('rifle')<6||money>1100)train(stock('rifle')*1.8<=stock('rocket')?'rifle':'rocket',b)
 }
 if(t===0){
  const f=team.filter(u=>u.type==='rifle'),scouts=group('buggy')
  const first=spires[0],other=spires[1]
  march(scouts,polar(first,2,heading(first,core)))
  march(f,polar(other,2,heading(other,core)))
  mem.next=1340;mem.raiders=[]
  return out
 }
 if(!mem.next)mem.next=1340
 mem.raiders??=[]
 // Once deployed, the fast skimmer group diverts toward the ore patch.
 if(t>=500&&me.cooldown>0&&t>=(mem.raidNext||0)){
   const scouts=group('buggy')
   if(scouts.length>=4){
     mem.raiders=ids(scouts);mem.raidNext=t+760;mem.raidEnd=t+270
     const refSide=polar(enemy,8.5,heading(enemy,middle)+Math.PI/2)
     march(scouts,refSide,'move')
   }
 }
 if(t>mem.raidEnd||around.length>3)mem.raiders=[]
 const scout=team.filter(e=>mem.raiders.includes(e.id))
 const victim=nearest(enemy,enemies.filter(e=>e.p===foe&&e.type==='miner'))
 if(scout.length&&victim&&scout.some(e=>e.target!==victim.id))focus(scout,victim)
 let army=team.filter(e=>!mem.raiders.includes(e.id))
 if(around.length&&army.length){
   const threat=nearest(core,around)
   const local=army.filter(e=>distance(e,core)<23)
   if(around.length>local.length||core.hp<core.maxHp*.85) march(army.filter(e=>!e.target),threat)
   else if(t%30===0)march(local.filter(e=>!e.target),threat)
 }
 if(t>=mem.next&&(army.length>=10||army.length>=5&&t>mem.next+240)&&around.length<4){
   march(army,enemy);mem.next=t+550;mem.offense=t
 }else if(t>150&&t%140===0&&t<mem.next-90&&around.length<3){
   const free=army.filter(e=>e.order==='guard'&&!e.target&&distance(e,core)<14&&['rifle','buggy'].includes(e.type))
   const unclaimed=spires.find(sp=>sp.p!==p&&!army.some(a=>distance(a,sp)<4))
   if(unclaimed&&free.length>=1)march(free.slice(0,2),polar(unclaimed,2,heading(unclaimed,core)))
 }
 const target=enemies.find(e=>e.p===foe&&e.type==='core')
 if(target){
    const siege=army.filter(e=>e.type==='artillery'&&distance(e,target)<15&&e.target!==target.id)
    focus(siege,target)
    const near=army.filter(e=>distance(e,target)<9&&e.target!==target.id)
    if(target.hp<1500||near.length>=7)focus(near,target)
 }
 return out
}

// Kestrel opens on several islands at once. Keep the air wing together until
// a fleet can screen it or there are enough aircraft to attack from the rear.
function archipelago(s,p,m){
 const width=worldSize(s.map),middle={x:width/2,y:width/2}
 const me=s.players[p],t=s.tick,ours=s.entities.filter(u=>u.p===p&&u.hp>0)
 const core=ours.find(u=>u.type==='core')
 if(!core||me.dead||s.winner!==null)return []
 const group=type=>ours.filter(e=>e.type===type)
 const held=type=>ours.some(e=>e.type===type&&e.build===1)
 const stock={}
 for(const u of ours)for(const k of [u.type,...u.queue])stock[k]=(stock[k]||0)+1
 const count=k=>stock[k]||0
 const foeIds=[(p+1)%3,(p+2)%3].filter(i=>!s.players[i].dead)
 if(!foeIds.length)return []
 // Sweep the outer arc counterclockwise in a last-Core game. In Dominion,
 // reassess the visible Spire lead between sorties without splitting the wing.
 if(!foeIds.includes(m.foe)||(!s.fieldView&&s.dominion&&!m.fly?.length&&t>0&&t%400===0)){
  const holdings=i=>s.entities.filter(e=>e.type==='spire'&&e.p===i).length
  const best=s.dominion?foeIds.sort((a,b)=>holdings(b)-holdings(a))[0]:foeIds.at(-1)
  if(!foeIds.includes(m.foe)||holdings(best)>holdings(m.foe)){
   m.foe=best
   m.fly=[];m.sortie=0;m.wave=0;m.shipGoal=null
  }
 }
 const enemy=s.fieldView?.target||s.starts[m.foe],face=heading(core,middle)
 const known=s.entities.filter(e=>e.p>=0&&e.p!==p&&e.type!=='spire'&&detected(s,p,e))
 const objective=known.find(e=>e.p===m.foe&&e.type==='core')
 const anchors=ours.filter(e=>e.type==='core'||e.type==='refinery'||e.type==='miner'&&distance(core,e)<13)
 const threats=known.filter(e=>fighter(e)&&D[e.type].damage&&anchors.some(a=>distance(a,e)<(a===core?16:13)))
 const spires=s.entities.filter(e=>e.type==='spire').sort((a,b)=>distance(a,core)-distance(b,core))
 const orders=[],send=o=>{if(orders.length<12)orders.push(o)}
 const travel=(list,pos,cmd='attackMove',append=false)=>{
  if(list.length&&pos)send({cmd,ids:ids(list),x:pos.x,y:pos.y,...(append?{append:true}:{})})
 }
 const shoot=(list,e)=>{
  const ready=list.filter(u=>u.target!==e.id||u.order!=='attack')
  if(ready.length)send({cmd:'attack',ids:ids(ready),target:e.id})
 }
 let budget=me.money,slots=me.cap-me.units-me.queued
 const train=(type,b=group(D[type].producer).find(u=>u.build===1&&!u.queue.length))=>{
  if(!b||b.build!==1||b.queue.length||slots<=0||budget<D[type].cost||reason(s,p,type))return false
  send({cmd:'train',id:b.id,type});budget-=D[type].cost;slots--;stock[type]=count(type)+1;return true
 }
 const grid=ours.reduce((a,u)=>a+D[u.type].power,0)
 const coast=wetMap(s.map),rush=threats.length>2
 const def=group('hail').length+group('flak').length
 // In a three-way Core battle, secure the nearest island and keep a screen
 // at home. An early rush to five Spires invites both rivals to attack.
 // Only initialise a new plan at the opening. A saved 4.0 commander keeps
 // its original orders, as do historical matches and Dominion.
 if(t===0&&s.urban&&s.map===9&&!s.dominion&&!s.fieldView)m.protectCore=true
 // At the unit limit, idle Skimmers on distant islands can prevent
 // replacement aircraft from launching. Bring them into the late siege.
 const committed=m.protectCore&&t>=18000&&slots<=0
 const defence=m.protectCore&&!committed&&foeIds.length===2
 const contest=!committed&&!defence&&s.map===9&&(s.dominion||me.spires<4)
 const outpost=spires.find(sp=>sp.p===p&&distance(middle,sp)>45&&distance(core,sp)<55)
 const localMines=group('refinery').filter(u=>distance(u,core)<18)
 const islandMines=group('refinery').filter(u=>distance(u,core)>=18)
 const develop=outpost&&!islandMines.length&&count('airfield')&&t>390&&!rush
 const plan=!count('reactor')||grid<0?'reactor':!localMines.length?'refinery':!count('barracks')?'barracks':
   !count('factory')?'factory':grid<23?'reactor':!count('radar')?'radar':!count('airfield')?'airfield':
   !def?'flak':!count('hail')?'hail':count('flak')<2?'flak':develop?'refinery':
   count('airfield')<2?'airfield':coast&&!count('dock')&&t>850?'dock':slots<=6&&me.cap<64?'radar':
   count('hail')<2&&t>620?'hail':count('flak')<4&&t>840?'flak':count('barracks')<2&&budget>1150?'barracks':null
 const build=(type,base,dir,radii)=>{
  for(const radius of radii)for(let i=0;i<26;i++){
   const pos=polar(base,radius,dir+(i%2?1:-1)*Math.ceil(i/2)*.245)
   if(canBuild(s,p,type,pos.x,pos.y)){
    send({cmd:'build',type,...pos});budget-=D[type].cost;return true
   }
  }
  return false
 }
 if(!powerReason(s,p)){
  const base=rush?core:nearest(middle,group('spire').filter(q=>distance(q,middle)<40))||core
  send({cmd:'ability',x:base.x,y:base.y});slots-=3
 }
 if(group('miner').filter(u=>distance(core,u)<17).length<6&&count('miner')<10&&(t<1600||!count('miner')))train('miner',localMines[0])
 if(islandMines.length&&group('miner').filter(u=>distance(islandMines[0],u)<12).length<4&&count('miner')<11)train('miner',islandMines[0])
 if(plan){
  if(!reason(s,p,plan)&&budget>=D[plan].cost){
   const angle=plan==='flak'?face+[1,-1.7,3,0][count('flak')]:plan==='hail'?face+(!count('hail')?-.55:2.65):face+Math.PI
   if(plan==='dock')build(plan,core,face,[14.2,13.2,15,16.5,18])
   else if(plan==='refinery'&&develop&&localMines.length)build(plan,outpost,heading(outpost,middle),[3.8,4.25,5.35])
   else build(plan,core,angle,D[plan].range?[4.9,6.1,3.85,7.9]:[6.8,5.2,8.15,4.1,9.6])
  }else if(!rush)budget-=D[plan].cost
 }
 const injured=ours.filter(e=>D[e.type].building&&e.type!=='spire'&&!e.repair&&e.hp<e.maxHp*.95&&e.build===1)
 for(const u of injured.slice(0,2))send({cmd:'repair',id:u.id})
 const aircraft=ours.filter(e=>['shrike','fighter'].includes(e.type))
 const industry=ours.filter(e=>['airfield','carrier'].includes(e.type))
 if(held('radar')&&held('dock')&&!count('carrier')&&!m.launched&&t>400&&aircraft.length>=3){
  if(train('carrier'))m.launched=true
  else if(!rush)budget-=D.carrier.cost
 }else if(count('carrier'))m.launched=true
 // Leave a pair of marines to contest a landing while the aircraft cover the post.
 if(contest&&count('marine')<13&&t>180)train('marine')
 if(held('radar')&&count('shrike')<23){
  for(const site of industry){
   if(!site.queue.length&&site.build===1&&!train('shrike',site)&&!rush)budget-=D.shrike.cost
  }
 }
 if(held('radar')&&count('peregrine')<6&&budget>820)train('peregrine')
 if(count('cutter')<2&&budget>1600)train('cutter')
 if((budget>860||rush||count('rocket')<3)&&(count('marine')<9||count('rocket')<5)){
  for(const b of group('barracks').filter(u=>!orders.some(o=>o.id===u.id&&o.cmd==='train')))train(count('rocket')<Math.max(2,count('marine')*.5)?'rocket':'marine',b)
 }
 if(s.fieldView&&!s.fieldView.active)return orders
 // Send the fast and amphibious units down different routes to divide the defence.
 if(t===0){
  const central=nearest(middle,spires),flanks=spires.filter(u=>u!==central)
  if(s.map===9){
   const outer=flanks.filter(u=>distance(middle,u)>45)
   const inner=flanks.filter(u=>Math.abs(distance(middle,u)-30)<2)
   travel(group('tide'),outer[0],'move')
   if(!defence)travel(group('peregrine'),outer[1],'move')
   if(!defence)group('marine').forEach((u,i)=>travel([u],inner[i],'move'))
   travel(group('buggy'),flanks[0],'move')
   return orders
  }
  travel([...group('tide'),...group('peregrine')],central,'move')
  group('marine').forEach((u,i)=>travel([u],flanks[i]||central,'move'))
  travel(group('buggy'),central)
  return orders
 }
 const intercept=nearest(core,threats.filter(e=>e.type==='bellwether'))||nearest(core,threats.filter(e=>D[e.type].domain==='air'||D[e.type].domain==='sea'))||nearest(core,threats)
 const land=ours.filter(u=>fighter(u)&&D[u.type].damage&&(!D[u.type].domain||D[u.type].domain==='amphibious'))
 const vessels=ours.filter(u=>D[u.type].domain==='sea'&&D[u.type].damage)
 const wing=aircraft.filter(e=>m.fly.includes(e.id))
 const reserve=aircraft.filter(e=>!m.fly.includes(e.id))
 if(intercept){
  const cover=land.filter(e=>distance(e,core)<16&&(D[intercept.type].domain!=='air'||D[e.type].aa))
  if(distance(core,intercept)<14)shoot(cover,intercept)
  shoot(reserve,intercept)
 }
 if(wing.length&&objective)shoot(wing.filter(u=>!u.waypoints?.length||u.order!=='move'),objective)
 if(wing.length&&t-m.sortie>260&&!objective)m.fly=[]
 const escort=reserve.filter(u=>u.hp>.65*u.maxHp)
 // Commit the full wing when the first rival falls. The navy stays active
 // throughout. Break a three-way stalemate after thirteen minutes.
 if(!wing.length&&!rush&&(!m.protectCore||!intercept)&&(!defence||t>7800)&&(escort.length>=17||t>4400&&escort.length>=14||t>9000&&escort.length>=11)){
  // Approach from the rear, away from the defences at the bridgehead.
  const away=heading(middle,enemy),side=m.foe===(p+1)%3?-1:1
  const clip=u=>({x:Math.min(width-2,Math.max(2,u.x)),y:Math.min(width-2,Math.max(2,u.y))})
  const flank=clip(polar(enemy,21,away+side*1.42))
  const rear=clip(polar(enemy,11,away))
  m.fly=ids(escort);m.sortie=t
  travel(escort,flank,'move');travel(escort,rear,'move',true);travel(escort,enemy,'move',true)
 }else if(!intercept&&t%50===0){
  const airfield=group('airfield')[0]||core
  travel(reserve.filter(e=>distance(e,airfield)>4),airfield,'move')
 }
 if(t%100===0&&vessels.length){
  if(!m.shipGoal){
   const sites=[]
   for(let i=0;i<32;i++){
    const loc=polar(enemy,11.4,heading(enemy,core)+i*.1963)
    if(loc.x>=1&&loc.y>=1&&loc.x<width-1&&loc.y<width-1&&seaAt(s,loc.x,loc.y))sites.push(loc)
   }
   m.shipGoal=sites.sort((a,b)=>distance(a,core)-distance(b,core)).find(loc=>seaPassage(s,vessels[0],loc))||null
  }
  if(m.shipGoal)travel(vessels.filter(e=>!e.target),m.shipGoal)
 }
 if(objective)shoot([...vessels,...land].filter(e=>distance(e,objective)<D[e.type].range+2.2),objective)
 if(!rush&&contest&&t>=130&&t%60===0){
  const free=land.filter(u=>!u.target&&u.order==='guard'&&!spires.some(q=>distance(u,q)<3.75))
  const open=spires.filter(q=>q.p!==p&&!land.some(u=>distance(u,q)<3.7||u.goal&&distance(u.goal,q)<3.7))
  const contested=spires.find(q=>q.p===p&&q.capture>0)
  for(const q of open.slice(0,3)){
   const available=free.filter(u=>D[u.type].domain==='amphibious'||distance(middle,q)<40).sort((a,b)=>distance(a,q)-distance(b,q))
   const squad=available.slice(0,q.p===-1?1:2)
   for(const unit of squad)free.splice(free.indexOf(unit),1)
   travel(squad,polar(q,1.85,heading(q,core)),'move')
  }
  if((contested||open.length)&&reserve.length>=5)travel(escort.slice(-4),contested||open[0])
 }
 if(!defence&&!rush&&!contest&&t>=Math.max(m.wave,650)){
  const ready=land.filter(e=>!e.target&&(committed||!spires.some(u=>distance(e,u)<3.7)))
  if(ready.length>=5||t>1900){travel(ready,enemy);m.wave=t+300}
 }
 return orders
}
