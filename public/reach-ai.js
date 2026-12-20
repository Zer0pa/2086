// Long Reach doctrine. Every decision is a normal, priced player command.
// Persistent scouting reports are part of the match, so they survive replay,
// reconnect and save/load. No opponent spawn points are passed to the planner.
import {D,ceasefire,reason,canBuild,dockSite,deployReason,detected,visible,powerReason} from './sim.js'
import * as world from './world.js'
import {horizonOrders,knownLand as landPassage,surveyedDock} from './horizon-ai.js'

const centre={x:120,y:120}
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const point=(o,a,r)=>({x:Math.round((o.x+Math.cos(a)*r)*1e4)/1e4,y:Math.round((o.y+Math.sin(a)*r)*1e4)/1e4})
const building=e=>D[e.type].building
const air=e=>D[e.type].domain==='air'
const sea=e=>D[e.type].domain==='sea'
const near=(pt,arr)=>arr.slice().sort((a,b)=>d2(pt,a)-d2(pt,b))
const emphasis=[
 ['marine','tide','peregrine','shrike','carrier','hail'],
 ['guard','anvil','goliath','bellwether','breaker','coil'],
 ['scout','ghost','mole','veil','undertow','blade']
]
// Long flights begin near the end of the truce. Taking an exposed Spire
// can still bring the armies into contact well before the first overflight.
const surveyAt=[1720,1700,1540],raidAt=[2580,2300,2070]
const surveyedOre=(s,p)=>s.ore.filter(o=>(o.seen&(1<<p))&&o.rich)

// Keep the ore lane open, the power plant behind the line and weapons on
// the exposed side. Candidates are verified against the current simulation.
function site(s,p,type,base,miners){
 if(type==='dock')return s.fieldView?surveyedDock(s,p,base):dockSite(s,p)
 const ref=type==='refinery',toward=angle(base,centre)
 const ore=ref&&near(base,miners)[0]
 const axis=ore?angle(base,ore):toward+(D[type].range?0:type==='reactor'?Math.PI:type==='radar'?1.1:-1.3)
 // Cover two approaches to the slow airships' home base, using
 // the same paid emplacements available to a human commander.
 const flank=s.frontier&&type==='flak'&&s.players[p].faction===1
 const arcs=flank?s.entities.filter(e=>e.p===p&&e.type==='flak').length:0
 const rings=flank?[5.2,4,6.3,7.8]:ref?(base.type==='spire'?[8.2,7.2,6,4.6]:[5.6,4.6,7.2]):D[type].range?[7.8,6.1,9,5]:[5,7.6,4.3,9.4,11.5]
 for(const r of rings)for(let i=0;i<25;i++){
   const pt=point(base,axis+arcs*2.1+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12.5,r)
   if(!ref&&miners.some(m=>d2(pt,m)<7))continue
   if(canBuild(s,p,type,pt.x,pt.y))return pt
 }
}

// A Spire supplies vision and the build radius. Only spend on a second
// line once the ore has been surveyed and the approach is clear.
function prospect(s,p,home,spires,sight){
 const rich=surveyedOre(s,p)
 for(const anchor of near(home,spires)){
   if(d2(home,anchor)<20**2||sight.some(e=>D[e.type].damage&&d2(anchor,e)<14**2))continue
   const vein=near(anchor,rich).find(o=>d2(anchor,o)<15**2&&landPassage(s,anchor,o))
   if(!vein)continue
   const pos=site(s,p,'refinery',anchor,[vein])
   if(pos&&d2(pos,vein)<8**2&&landPassage(s,pos,vein))return pos
 }
}

// Match reconnaissance to the geography available to a human. Fly or walk
// through plausible harbours. A scout that survived visiting an empty site
// continues to the next. A destroyed scout does not reveal a base by dying.
function recon(s,p,mem,base,army,send){
 const t=s.tick
 if(t<(s.frontier?surveyAt:[1530,1250,1070])[s.difficulty])return
 const candidates=world.reachSites()
 mem.checked??=[]
 for(let i=0;i<candidates.length;i++){
   const q=candidates[i]
   if(!mem.checked.includes(i)&&visible(s,p,q.x,q.y))mem.checked.push(i)
 }
 if(mem.checked.length>=candidates.length)return
 const last=army.find(e=>e.id===mem.scout)
 const planes=army.filter(air)
 const wings=planes.find(e=>e.type==='fighter')||planes[0]
 const relieved=s.frontier&&wings&&last&&!air(last)
 const scout=relieved?wings:last||wings||army.find(e=>['scout','tide','ghost','buggy','marine'].includes(e.type))
 if(!scout)return
 if(last===scout&&last.walking&&!mem.checked.includes(mem.search)&&t<mem.deadline)return
 // Sweep one neighbouring sector at a time. Reserve the home island for last.
 const nearest=candidates.indexOf(near(base,candidates)[0])
 const home=Math.floor(nearest/3),dir=s.seed%2?1:2
 const free=candidates.map((q,i)=>i).filter(i=>!mem.checked.includes(i)&&(!s.frontier||landPassage(s,scout,candidates[i])))
 if(!free.length)return
 const rank=i=>(Math.floor(i/3)-home+3)%3===dir?0:Math.floor(i/3)===home?2:1
 free.sort((i,j)=>rank(i)-rank(j)||d2(scout,candidates[i])-d2(scout,candidates[j]))
 // Losing a scout does not confirm the sector. Inspect another harbour
 // first, then return from another direction. A blocked route counts as
 // a failed attempt too, never as a sighting.
 if(s.frontier&&mem.scout!=null&&!mem.checked.includes(mem.search)){
   const attempts=mem.attempts??={}
   attempts[mem.search]=(attempts[mem.search]||0)+1
   if(last&&last!==scout)send({cmd:'move',ids:[last.id],x:base.x,y:base.y})
 }
 if(s.frontier&&mem.attempts)free.sort((i,j)=>(mem.attempts[i]||0)-(mem.attempts[j]||0))
 const idx=free[0]
 mem.scout=scout.id;mem.search=idx;mem.deadline=t+Math.ceil(18*Math.sqrt(d2(scout,candidates[idx]))/D[scout.type].speed)+90
 const {x,y}=candidates[idx]
 send({cmd:'move',ids:[scout.id],x,y})
 // A late screen of interceptors can deny lone scouts forever. Send an
 // escort on repeat surveys, not a direct attack on a still-hidden Core.
 if(s.frontier&&t>3250&&mem.attempts?.[idx]&&t>=(mem.escort||0)){
   const support=army.filter(e=>e!==scout&&!sea(e)&&!e.target&&e.order==='guard'&&landPassage(s,e,candidates[idx]))
   const airCover=near(scout,support.filter(air)).slice(0,6)
   const patrol=near(candidates[idx],support.filter(e=>!air(e))).slice(0,8)
   for(const team of [airCover,patrol])if(team.length)send({cmd:'attackMove',ids:team.map(e=>e.id),x,y})
   mem.escort=t+260
 }
}

export function reachOrders(s,p,mem,race=!!s.spireRace){
 if(s.horizon&&!s.fieldView)return horizonOrders(s,p,mem,v=>reachOrders(v,p,mem,race))
 const pl=s.players[p],f=pl.faction,t=s.tick,level=s.difficulty,war=!ceasefire(s)
 const own=s.entities.filter(e=>e.p===p&&e.hp>0),home=own.find(e=>e.type==='core')
 if(!home||pl.dead||s.winner!==null)return []
 const [inf,apc,elite,wing,flag,tower]=emphasis[f]
 const commands=[],send=c=>commands.push(c)
 const march=(units,q,cmd='attackMove',append=false)=>{
   if(q&&units.length)send({cmd,ids:units.map(e=>e.id),x:q.x,y:q.y,append})
 }
 const stock=Object.create(null),count=k=>stock[k]||0
 for(const e of own)for(const k of [e.type,...e.queue])stock[k]=count(k)+1
 const men=own.filter(e=>!building(e)&&D[e.type].damage)
 const spires=own.filter(e=>e.type==='spire')
 const sight=s.entities.filter(e=>e.p!==p&&e.p>=0&&e.hp>0&&e.type!=='spire'&&detected(s,p,e))
 const threat=war&&near(home,sight).find(e=>D[e.type].damage&&d2(e,home)<18**2)
 const bases=mem.bases??={}
 for(const e of sight)if(e.type==='core')bases[e.p]={p:e.p,x:e.x,y:e.y}
 if(mem.foe==null||s.players[mem.foe].dead){
   const next=near(home,Object.values(bases).filter(e=>!s.players[e.p].dead))[0]
   mem.foe=next?.p??null
   if(s.frontier&&next)mem.wave=Math.max(mem.wave||raidAt[level],t+140)
 }
 const target=s.fieldView?s.fieldView.active&&s.fieldView.target:bases[mem.foe]
 const grid=pl.power-pl.used+own.reduce((n,e)=>n+(e.build<1?D[e.type].power:0),0)
 let cash=pl.money,room=pl.cap-pl.queued-pl.units
 const busy=new Set()
 function train(type,station){
   if(room<=0||cash<D[type].cost||reason(s,p,type))return false
   const b=station||own.find(e=>e.type===D[type].producer&&e.build===1&&!busy.has(e.id)&&!e.queue.length)
   if(!b||busy.has(b.id)||b.build<1||b.queue.length)return false
   send({cmd:'train',type,id:b.id});busy.add(b.id)
   cash-=D[type].cost;room--;stock[type]=count(type)+1
   return true
 }
 // Reopen a contested route before losing the last Spire. Ferry troops
 // who cannot cross deep water themselves. Only known objectives enter the
 // shortlist. Missions remain committed until arrival, loss or a timeout.
 const relief=s.series>=11&&s.map===10&&s.campaign?.format==='standard'&&s.fieldView?.active&&t>=5200
 if(relief){
   const craft=own.find(u=>u.type==='landing')
   const ready=near(craft||home,men.filter(e=>!D[e.type].domain&&D[e.type].infantry&&!e.target&&!e.post&&!e.mission&&
     e.hp>.55*e.maxHp&&e.id!==pl.tech?.field?.unit&&d2(e,home)<18**2))
   const ferry=mem.ferry60
   const atRisk=spires.length<4&&!threat&&home.hp>home.maxHp*.55
   if(craft&&ferry?.board>t&&ferry.craft===craft.id){
     // Both sides close the distance. A large hull can be stopped by
     // buildings long before it reaches infantry waiting at the Core.
     const waiting=men.filter(u=>ferry.party.includes(u.id))
     if(!waiting.length)ferry.board=t
     else{
       for(const u of waiting)men.splice(men.indexOf(u),1)
       const again=waiting.filter(u=>u.order!=='load'&&!u.target)
       if(again.length)send({cmd:'load',target:craft.id,ids:again.map(u=>u.id)})
     }
   }
   if(ferry&&(!craft||ferry.board<=t)){
     const missed=men.filter(u=>u.order==='load'&&u.target===ferry.craft&&ferry.party.includes(u.id))
     if(missed.length)send({cmd:'stop',ids:missed.map(u=>u.id)})
   }
   if(craft?.passengers.length&&!(ferry?.board>t)){
     const want=ferry?.until>t&&s.entities.find(e=>e.id===ferry.id&&e.type==='spire'&&e.p!==p)
     const dest=want||home
     // Standoff includes both collision radii. A hull cannot reach
     // the centre of a Spire, let alone that of a friendly Core.
     if(d2(craft,dest)<(want?D.spire.r+D.landing.r+.7:8)**2){
       send({cmd:'unload',ids:[craft.id]})
       mem.beach60={until:t+105,ids:craft.passengers.map(u=>u.id),site:want?.id??null}
     }else if(!craft.goal||d2(craft.goal,dest)>1)march([craft],dest,'move')
   }else if(!craft?.passengers.length&&atRisk&&ready.length&&t>=(mem.sail60||0)){
     const goal=near(home,s.entities.filter(q=>q.type==='spire'&&q.p!==p&&d2(home,q)<108**2&&
       !men.some(u=>!air(u)&&d2(q,u)<4**2)&&!sight.some(u=>D[u.type].damage&&d2(q,u)<8**2)))[0]
     if(goal){
       if(!craft){
         if(!count('landing')&&count('dock')&&cash>=700&&train('landing'))mem.sail60=t+180
       }else if(d2(craft,ready[0])>16**2){
         if(!craft.goal||d2(craft.goal,ready[0])>1)march([craft],ready[0],'move')
       }else{
         const party=ready.filter(u=>d2(craft,u)<=16**2).slice(0,3)
         if(d2(craft,ready[0])>2.5**2)march([craft],ready[0],'move')
         send({cmd:'load',target:craft.id,ids:party.map(e=>e.id)})
         mem.ferry60={id:goal.id,until:t+690,craft:craft.id,board:t+90,party:party.map(e=>e.id)}
         mem.sail60=t+480
         for(const e of party)men.splice(men.indexOf(e),1)
       }
     }
   }
   if(mem.beach60?.until>t){
     const site=s.entities.find(e=>e.id===mem.beach60.site&&e.p!==p)
     for(const e of men.slice())if(mem.beach60.ids.includes(e.id)){
       if(site&&d2(e,site)>3.5**2&&e.order==='guard'&&!e.target)march([e],site,'move')
       men.splice(men.indexOf(e),1)
     }
   }
 }
 // If every local objective was lost, fly a small party back over the
 // approach. Use one regular Lift, visible or remembered Spires and normal
 // cargo, movement and production orders. Give the rest of the army its wave.
 if(s.series>=9&&s.map===10&&s.campaign?.format==='standard'&&s.fieldView?.active&&t>=(relief?6300:9000)){
   const lift=own.find(e=>e.type==='lift')
   const objective=!spires.length&&near(home,s.entities.filter(e=>e.type==='spire'&&e.p!==p&&d2(e,home)<54**2&&
     !(relief&&mem.ferry60?.id===e.id&&mem.ferry60.until>t&&own.some(u=>u.type==='landing'&&u.passengers.length))))[0]
   if(mem.drop58?.until>t){
     for(const e of men.slice())if(mem.drop58.ids.includes(e.id))men.splice(men.indexOf(e),1)
   }
   if(lift?.passengers.length){
     const dest=objective||home
     if(d2(lift,dest)<1.4**2){
       send({cmd:'unload',ids:[lift.id]})
       if(objective)mem.drop58={until:t+100,ids:lift.passengers.map(e=>e.id)}
     }
     else if(!lift.goal||d2(lift.goal,dest)>1)march([lift],dest,'move')
   }else if(!(mem.drop58?.until>t)&&objective&&home.hp>home.maxHp*.55){
     const party=near(home,men.filter(e=>D[e.type].infantry&&e.hp>e.maxHp*.5&&!e.post&&!e.mission&&e.id!==pl.tech?.field?.unit&&d2(e,home)<15**2)).slice(0,2)
     if(party.length){
       if(!lift){
         if(!count('lift')&&t>=(mem.lift58||0)&&train('lift'))mem.lift58=t+900
       }else if(d2(lift,party[0])>2**2){
         if(!lift.goal||d2(lift.goal,party[0])>1)march([lift],party[0],'move')
       }else {
         const local=party.filter(e=>d2(lift,e)<=2.5**2)
         send({cmd:'load',ids:local.map(e=>e.id),target:lift.id})
         for(const e of local)men.splice(men.indexOf(e),1)
       }
     }
   }
 }
 const miners=own.filter(e=>e.type==='miner')
 const yards=own.filter(e=>e.type==='refinery')
 const main=s.frontier&&yards.find(b=>d2(home,b)<16**2)
 const remote=s.frontier&&yards.find(b=>b!==main)
 // Harvesters can drift across the boundary between two catchments.
 // Keep a hard total budget, even as the nearest drop-off changes.
 const labour=[2,3,4][level]
 const local=count('miner')-(remote?miners.filter(m=>d2(m,remote)<d2(m,home)).length+remote.queue.length:0)
 if((!s.frontier||main)&&count('miner')<labour+Number(!!remote)&&(!local||local<labour&&t>200+(local-1)*280))train('miner',main)
 const buildOrder=['reactor','refinery','barracks',...(f===2?['radar','factory']:['factory','radar'])]
 if(f===0){buildOrder.splice(4,0,'airfield');buildOrder.push('dock',tower,'flak')}
 if(f===1)buildOrder.push(...(s.frontier?['airfield',tower,'flak','dock']:[tower,'flak','airfield','dock']))
 if(f===2)buildOrder.push('airfield',tower,'dock','flak')
 if(level&&t>1200)buildOrder.push('turret')
 let plan=buildOrder.find(k=>(!count(k)||s.frontier&&k==='refinery'&&!main)&&(k!=='dock'||!mem.retryDock||t>=mem.retryDock))
 // A productive frontier can finance parallel assembly lines. These are
 // genuine new structures, with the same power and construction costs.
 if(s.frontier&&!plan&&f===1&&level&&t>1780&&count('flak')<2)plan='flak'
 if(!plan&&count('airfield')<2&&((t>3550&&cash>1750)||(s.frontier&&f===1&&t>2350&&cash>1050)))plan='airfield'
 if(!plan&&room<=3&&pl.cap<64)plan='radar'
 let outpost
 if(s.frontier&&!plan&&!threat&&main&&room>2&&t>=[1730,1450,1260][level]){
   if(!remote&&t>=(mem.expand||0)&&cash>=1450&&grid>=20){
     outpost=prospect(s,p,home,spires,sight)
     if(outpost)plan='refinery'
     mem.expand=t+(outpost?900:100)
   }else if(remote&&cash>=720&&count('miner')<=labour&&local===count('miner')&&spires.some(e=>d2(e,remote)<9**2)){
     // A nearer common seam can otherwise draw every new Harvester away
     // from the deposit that justified the outpost.
     const vein=near(remote,surveyedOre(s,p)).find(o=>d2(o,remote)<8**2&&landPassage(s,remote,o))
     if(vein&&!remote.rally)send({cmd:'rally',id:remote.id,x:vein.x,y:vein.y})
     train('miner',remote)
   }
 }
 if(grid<0||plan&&grid+D[plan].power<0)plan='reactor'
 if(plan){
   if(!reason(s,p,plan)&&cash>=D[plan].cost){
     const at=outpost||site(s,p,plan,home,miners)
     if(at)send({cmd:'build',type:plan,...at})
     else if(plan==='dock')mem.retryDock=t+540
   }
   cash-=D[plan].cost
 }
 if(level&&cash>180){
   const mend=own.find(e=>building(e)&&e.type!=='spire'&&e.build===1&&!e.repair&&e.hp<e.maxHp*.68)
   if(mend)send({cmd:'repair',id:mend.id})
 }
 // Kestrel seizes offshore Spires, Foundry screens its heavy guns with
 // Guards, Helix opens a second production line near a scouted objective.
 const cutoff=target&&!landPassage(s,home,target)
 const strength=men.length+pl.queued,limit=[19,28,37][level]+(t>=3550?7:0)
 // If armour has filled the normal army budget, commit surplus cash to
 // planes that can bypass a congested bridge. Leave room for the grid.
 const reserve=s.frontier&&strength>=limit&&t>4000&&room>3&&cash>2000
 // After repeated raids, a commander with a majority of the 13 Spires
 // can afford a larger wing. Keep the normal escort and roster escape.
 // If an observed base has resisted eight sorties, stop feeding it
 // isolated aircraft. Save for a coordinated wave, with a smaller
 // threshold for a force losing control of the supply network.
 const regroup=s.series>=12&&s.map===10&&s.campaign?.format==='standard'&&!race&&
   t>=8500&&mem.sorties>=8&&!!target
 const pressure=regroup&&pl.spires>=7||s.series>=10&&s.map===10&&s.campaign?.format==='standard'&&!race&&
   t>18000&&mem.sorties>=12&&pl.spires>=7&&!!target
 if(strength<limit||reserve){
   // Foundry needs a screen of affordable Guards before the first heavy
   // purchases. They can claim the interior while the airships assemble.
   if(s.frontier&&f===1&&t<1450&&count(inf)<6)train(inf)
   if(!mem.carrier&&count('dock')&&count('radar')&&t>1060&&train(flag))mem.carrier=true
   if(count('airfield')&&count('radar')){
     const desired=pressure?24:regroup?18:cutoff||t>3150?[10,14,16][level]:[4,5,6][f]
     for(const port of own.filter(e=>e.type==='airfield')){
       const wings=count(wing)+count('fighter')
       if(wings>=desired)break
       const escort=f===1&&count(wing)>count('fighter')*(s.frontier?2:1)||f===0&&t>3150&&count(wing)>count('fighter')
       // Standard Helix leads with a visible Falcon. On hard, its cloaked
       // Veil can go unnoticed unless a Radar or Scout covers the approach.
       const survey=s.frontier&&f===2&&level<2&&!wings&&!target
       const plane=escort||survey||s.frontier&&f===1&&count('fighter')<(s.series>=12&&!race&&s.campaign?.format==='standard'?2:3)?'fighter':wing
       if(!train(plane,port)&&(wings<2||t>4000&&wings<8))cash-=D[plane].cost
     }
   }
 }
 if(strength<limit){
   const deployed=own.find(e=>e.deployed&&e.type==='factory')
   if(!count(apc)&&t<1500)train(apc)
   const signature=(!count(elite)&&!deployed||f!==2&&count(elite)<[4,2,1][f])&&(!cutoff||f!==1)
   if(signature&&count('radar')&&!train(elite)&&!count(elite))cash-=D[elite].cost
   if((!cutoff||threat||deployed)&&count('radar')){
     const type=count('artillery')<1+Math.floor(men.length/7)?'artillery':f===0?'peregrine':f===1?'tank':'mech'
     train(type,deployed||undefined)
   }
   if(!cutoff||f===0||threat){
     if(count('rocket')<Math.max(2,count(inf)*.5))train('rocket')
     else if(count(inf)<[5,6,4][f])train(inf)
   }
 }
 if(s.fieldView&&!s.fieldView.active)return commands
 if(!target)recon(s,p,mem,home,men,send)
 else if(mem.scout){
   // Return a positive sighting to formation. No camping over the Core
   // with weapons primed on the last tick of the build-up period.
   const observer=men.find(e=>e.id===mem.scout)
   if(observer)march([observer],home,'move')
   mem.scout=null
 }
 // Send one of the first local garrison on a circuit beyond the Spire's
 // sight. Plan the route from public geography, not the rolled seam.
 let patrol
 if(s.frontier&&!war&&!mem.patrolled){
   const local=spires.find(e=>d2(e,home)<42**2)
   if(local)patrol=men.find(e=>e.type===inf&&e.order==='guard'&&d2(e,local)<5**2&&e.id!==mem.scout)
   if(patrol){
     for(let j=0;j<6;j++)march([patrol],point(local,angle(local,centre)+j*Math.PI/3,7.6),'move',j>0)
     march([patrol],local,'move',true)
     mem.patrolled=true
   }
 }
 // Capture income in stages, leaving a garrison at contested objectives.
 if(!threat&&t>=(mem.claim||[225,135,80][level])&&(!war||s.frontier&&!target||t<(mem.wave||0)-110)){
   const guards=men.filter(e=>e!==patrol&&[inf,apc,'buggy'].includes(e.type)&&e.order==='guard'&&!e.target&&e.id!==mem.scout)
   const objectives=near(home,s.entities.filter(e=>e.type==='spire'&&e.p!==p&&!men.some(u=>d2(u,e)<16)))
   // Reclaim an already surveyed deposit before venturing farther afield.
   if(s.frontier){
     const rich=surveyedOre(s,p)
     const surveyed=e=>rich.some(o=>d2(o,e)<15**2)
     objectives.sort((a,b)=>Number(surveyed(b))-Number(surveyed(a)))
   }
   for(const spire of objectives){
     const group=near(spire,guards.filter(e=>landPassage(s,e,spire))).slice(0,2)
     if(!group.length)continue
     const interval=[550,380,310][level]+(s.frontier?[80,-80,0][f]:0)
     march(group,spire);mem.claim=t+interval;break
   }
 }
 if(!war)return commands
 if(level&&!powerReason(s,p)){
   let aim
   if(f===0)aim=near(target||centre,spires)[0]||home
   if(f===1)aim=own.find(u=>u.hp<.55*u.maxHp&&u.type!=='spire'&&u.build===1)
   if(f===2){
     let best=265
     for(const u of sight){
       if(s.frontier&&!mem.sorties&&d2(u,home)>22**2&&!spires.some(e=>d2(e,u)<12**2))continue
       const value=sight.reduce((n,e)=>n+(d2(u,e)<=20.25?Math.min(e.hp,building(e)?115:235):0),0)
       if(value>best){best=value;aim=u}
     }
   }
   if(aim)send({cmd:'ability',x:aim.x,y:aim.y})
 }
 if(threat&&t>=(mem.defend||0)){
   march(men.filter(e=>!sea(e)&&!e.target&&d2(e,home)<22**2&&(!air(threat)||D[e.type].aa)),threat)
   mem.defend=t+60
 }
 if(!target||s.frontier&&t<raidAt[level])return commands
 const mole=own.find(e=>e.type==='mole')
 if(mole){
   const pos=point(target,angle(target,centre),17)
   if(d2(mole,pos)>15&&mole.order==='guard')march([mole],pos,'move')
   else if(d2(mole,pos)<16){
     if(!deployReason(s,mole))send({cmd:'deploy',ids:[mole.id]})
     else march([mole],point(pos,t*.025,3),'move')
   }
 }
 const core=sight.find(e=>e.p===target.p&&e.type==='core')
 // A first sortie tests perimeter and supply lines. Only a sustained
 // assault switches to concentrated fire against the Core itself.
 if(core&&t>[3400,2820,2340][level]){
   const hitters=men.filter(e=>e.target!==core.id&&d2(e,core)<(D[e.type].range+2.2)**2)
   if(hitters.length)send({cmd:'attack',ids:hitters.map(e=>e.id),target:core.id})
 }
 if(t>=(mem.wave||[2190,1920,1800][level])){
   const free=men.filter(e=>!e.target&&(!threat||d2(e,home)>20**2))
   const ready=free.filter(e=>e.order==='guard'||d2(e,home)<16**2)
   const land=ready.filter(e=>!air(e)&&!sea(e)&&landPassage(s,e,target))
   const wingmen=ready.filter(air)
   if(s.frontier&&f===1){
     // Keep a pair on local air defence while the strike group leaves.
     const escort=wingmen.filter(e=>e.type==='fighter'&&d2(e,home)<18**2).slice(0,2)
     for(const e of escort)wingmen.splice(wingmen.indexOf(e),1)
   }
   const navy=ready.filter(sea)
   // Long shipping lanes reward massing forces instead of sending expensive
   // airframes one at a time through the same flak batteries.
   if(land.length>=3||room<=3||t>3600)march(land,target)
   const probe=!mem.sorties
   const committed=s.frontier&&!reserve&&(strength>=limit||t>=5200||f===1&&t>3900)
   // Small raids leave time to repair the Core. In prolonged Brutal games,
   // muster a larger wing after repeated sorties. Keep the home escorts.
   const siege=s.series>=9&&s.map===10&&s.campaign?.format==='standard'&&level===2&&t>=12000&&mem.sorties>=12
   const launch=pressure?(regroup?16:20):regroup?10:siege?12:committed?4:t>3000?9:3
   if(room<=3||wingmen.length>=launch||!regroup&&!pressure&&!siege&&cutoff&&wingmen.length>=4){
     const bearing=angle(target,centre)+(s.frontier&&f===1?2.6:f===2?1.7:-1.1)
     const flank=point(target,bearing,16)
     const squad=probe?wingmen.slice(0,2+level):wingmen
     if(squad.length){
       march(squad,flank,'move')
       march(squad,probe?point(target,bearing,6):target,probe?'attackMove':'move',true)
       mem.sorties=(mem.sorties||0)+1
     }
   }
   if(navy.length)march(navy,target)
   mem.wave=t+[580,430,325][level]
 }
 return commands
}
