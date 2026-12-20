import {missionOrders} from './campaign-ai.js'
import {potential59} from './vapour59.js'
// A commander gets local observations, persistent maps of charted features,
// and ordinary priced orders. The simulation handles movement and collisions.
import {D,visible,detected,cloaked,canBuild,canHit,ceasefire,landPassage,seaPassage,powerReason} from './sim.js'
import {worldSize,terrainAt,seaAt} from './world.js'
import {projectAstra,sight,virtualEyes} from './astra.js'
import {astraOrders} from './astra-ai.js'

const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const air=e=>D[e.type].domain==='air'
const sea=e=>D[e.type].domain==='sea'
const pos=({x,y})=>({x,y})
const point=(size,x,y)=>({x:Math.max(1,Math.min(size-1,x)),y:Math.max(1,Math.min(size-1,y))})
const near=(q,a,b)=>d2(q,a)-d2(q,b)
const gridSize=size=>Math.ceil(size/13)
const cell=(size,n,i)=>({x:(i%n+.5)*size/n,y:(Math.floor(i/n)+.5)*size/n})

// An unexplored route can be attempted, but never ask the pathfinder to
// reveal whether an unseen channel or bridge connects two known locations.
export function knownLand(s,u,q){
 if(!s.fieldView)return landPassage(s,u,q)
 if(!q)return false
 return !!(u.type&&D[u.type].domain)||!visible(s,s.fieldView.p,q.x,q.y)||!seaAt(s,q.x,q.y)
}
export function knownSea(s,u,q){
 if(!s.fieldView)return seaPassage(s,u,q)
 if(s.series>=4&&q&&sea(u)){
  // Starts in a field report are our own Core or a witnessed one.
  if(s.starts.some(a=>a&&d2(a,q)<1)||delayed(s,u,q))return false
 }
 return !!q&&(!visible(s,s.fieldView.p,q.x,q.y)||seaAt(s,q.x,q.y))
}
export function observedSea(s,x,y){
 return (!s.fieldView||visible(s,s.fieldView.p,x,y))&&seaAt(s,x,y)
}

// Match an actual stalled march to the last destination seen on that hull.
// Remember one attempt per living ship. A delay is temporary because a
// crossing can open and ships can get past traffic on a second attempt.
function passages(v,ships,m){
 const last=m.voyages||{},next={}
 for(const u of ships.values()){
  if(u.goal&&(u.order==='move'||u.order==='attackMove')){
   next[u.id]={...pos(u.goal),at:v.tick}
   continue
  }
  const fail=u.notes86?.p===u.p&&u.notes86.failed,trip=last[u.id]
  if(trip&&fail?.kind==='route'&&fail.tick>trip.at&&v.tick-fail.tick<450){
   next[u.id]=trip
   const delays=v.fieldView.delays??={}
   delays[u.id]=trip
  }
 }
 if(ships.size)m.voyages=next
 else delete m.voyages
}
function delayed(v,u,q){
 const trip=v.fieldView.delays?.[u.id]
 return trip&&d2(trip,q)<2.5**2
}

// Sample only visible water within gun range. Unknown channels still
// require a real voyage. Fixed bearings keep the same order across engines.
const bearings=[[1,0],[.924,.383],[.707,.707],[.383,.924]].flatMap(([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]])
// Store only water that was inside friendly sight. The chart is a 16-bit
// mask per positively identified coast. Never sample a hidden tile to fix a
// stale report. Sight is still required by the weapons when a ship arrives.
export function soundings60(view,m,ships,sees){
 const flagship=Array.from(ships.values()).find(e=>e.type!=='cutter'&&D[e.type].damage)
 if(!flagship)return
 const radius=D[flagship.type].range+D.core.r-.2
 for(const q of Object.values(m.bases)){
   if(view.players[q.p].dead)continue
   const key=flagship.type+':'+q.p
   let mask=m.coasts60?.[key]||0
   for(let i=0;i<bearings.length;i++){
     const x=q.x+bearings[i][0]*radius,y=q.y+bearings[i][1]*radius
     if(x<1||y<1||x>239||y>239||!sees(x,y))continue
     if(seaAt(view,x,y))mask|=1<<i
     else mask&=~(1<<i)
   }
   if(mask||m.coasts60?.[key])(m.coasts60??={})[key]=mask
 }
 view.fieldView.coasts60=m.coasts60
}
function firingPoint(v,group,q,sees){
 const end=worldSize(v.map)-1
 const radius=q.type?D[q.type].r:v.starts.some(a=>a&&d2(a,q)<1)?D.core.r:0
 const reach=Math.min(...group.map(u=>D[u.type].range))+radius-.2
 const hull=group[0]
 const coast=v.fieldView.coasts60&&group.length===1?v.starts.findIndex(a=>a&&d2(a,q)<1e-5):-1
 const known=coast<0?0:v.fieldView.coasts60[hull.type+':'+coast]||0
 let best,range=Infinity,i=-1
 for(const [x,y] of bearings){
  i++
  const at={x:q.x+x*reach,y:q.y+y*reach},d=d2(at,group[0])
  if(d>=range||at.x<1||at.y<1||at.x>end||at.y>end)continue
  if(known&&delayed(v,hull,at))continue
  if(sees(at.x,at.y)?seaAt(v,at.x,at.y):known&(1<<i)){best=at;range=d}
 }
 return best
}
function fleetOrders(v,ships,orders,sees){
 const out=[]
 let room=12-orders.length
 for(const o of orders){
  if(!o.ids?.some(id=>ships.has(id))||!['attack','attackMove','move'].includes(o.cmd)){out.push(o);continue}
  const aim=o.cmd==='attack'?v.entities.find(e=>e.id===o.target):o
  if(!aim){out.push(o);continue}
  const support=[]
  const ids=o.ids.filter(id=>{
   const u=ships.get(id)
   if(!u)return true
   if(o.cmd==='attack'){
    if(!canHit(u,aim))return false
    if(d2(u,aim)<=(D[u.type].range+D[aim.type].r)**2)return true
   }
   if(o.cmd==='move'&&v.salvos.some(a=>a.p!==u.p&&a.at>=v.tick&&d2(u,a)<2.5**2&&d2(aim,a)>2.5**2))return true
   // Let an existing voyage either arrive or report its own failure.
   if(o.cmd!=='attack'&&knownSea(v,u,aim))return o.append||u.order!==o.cmd||!u.goal||d2(u.goal,aim)>2.5**2
   if(o.cmd!=='move'&&!u.target&&!delayed(v,u,aim)&&d2(u,aim)>D[u.type].range**2)support.push(u)
   return false
  })
  if(ids.length)out.push(ids.length===o.ids.length?o:{...o,ids})
  if(!support.length||ids.length&&room<=0)continue
  // An out-of-range pursuit also needs a march with a stall timeout.
  const at=o.cmd==='attack'&&observedSea(v,aim.x,aim.y)?pos(aim):firingPoint(v,support,aim,sees)
  if(!at)continue
  const sail=support.filter(u=>!delayed(v,u,at)&&!(u.goal&&d2(u.goal,at)<2.5**2)&&d2(u,at)>1)
  if(sail.length){
   out.push({cmd:'attackMove',ids:sail.map(u=>u.id),...at})
   if(ids.length)room--
  }
 }
 return out
}

export function surveyedDock(s,p,home){
 // Search only the coast this player currently sees. The general dock
 // survey also ranks distant escape routes, which would leak terrain here.
 const side=worldSize(s.map)/2,a=Math.atan2(side-home.y,side-home.x)
 for(const r of [14.2,13,11,15,17,19])for(let i=0;i<44;i++){
   const turn=a+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/22
   const x=home.x+r*Math.cos(turn),y=home.y+r*Math.sin(turn)
   if(visible(s,p,x,y)&&canBuild(s,p,'dock',x,y))return {x,y}
 }
}

// Projection is read-only. Calculate each observer’s live radius once,
// then discard the list before anyone moves, embarks or loses power.
function fieldSight(s,p,own){
 if(!s.initiative||!s.astra)return (x,y)=>visible(s,p,x,y)
 const eyes=[]
 for(const e of own)if(!e.embarked){
  const r=sight(s,e)
  eyes.push(e.x,e.y,r*r)
 }
 for(const e of virtualEyes(s,p))eyes.push(e.x,e.y,e.r*e.r)
 return (x,y)=>{
  for(let i=0;i<eyes.length;i+=3)if((x-eyes[i])**2+(y-eyes[i+1])**2<=eyes[i+2])return true
  return false
 }
}
function observe(s,p,m,own,sees){
 const size=worldSize(s.map),n=gridSize(size),pl=s.players[p]
 const seen=[],ids=new Set()
 for(const e of s.entities){
   if(e.hp<=0||e.p===p)continue
   if(s.initiative&&s.astra){
    if(!sees(e.x,e.y)||e.type==='mole'&&e.walking||(cloaked(s,e)||potential59(s,e))&&!detected(s,p,e))continue
   }else if(!detected(s,p,e))continue
   const item={id:e.id,p:e.p,type:e.type,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,build:e.build}
   if(e.walking)item.walking=true
   if(e.reveal)item.reveal=e.reveal
   if(e.type==='core'&&!m.bases[e.p])m.bases[e.p]={p:e.p,...pos(e),seen:s.tick}
   if(e.type==='spire'||e.type==='bridge'||e.type==='block'){
     if(e.type==='bridge')item.bridgeIndex=e.bridgeIndex
     m.points[e.id]=item;ids.add(e.id)
   }
   seen.push(item)
 }
 for(const e of own)if(e.type==='spire'||e.type==='block')delete m.points[e.id]
 for(const q of Object.values(m.points)){
   if(ids.has(q.id))continue
   if(sees(q.x,q.y))delete m.points[q.id]
   else seen.push(q)
 }
 // Remember deposits and obstacles only once they actually enter sight.
 for(const o of s.ore)if(sees(o.x,o.y)){
   m.fields[o.x+','+o.y]={...pos(o),amount:o.amount,rich:!!o.rich,seen:1<<p}
 }
 for(const r of s.rocks)if(!m.rocks[r.x+','+r.y]&&sees(r.x,r.y))m.rocks[r.x+','+r.y]={...pos(r),r:r.r}
 // Survey a coarse search grid. Every sample lies within a live observer's
 // sight, including the shorter radius of an unfinished or unpowered Radar.
 for(const e of s.astra?own.concat(virtualEyes(s,p)):own){
   if(e.embarked)continue
   const r=s.astra?(e.type?sight(s,e):e.r):e.build<1?3:e.type==='radar'&&pl.used>pl.power?6:D[e.type].sight
   const left=Math.max(0,Math.floor((e.x-r)*n/size)),right=Math.min(n-1,Math.floor((e.x+r)*n/size))
   const top=Math.max(0,Math.floor((e.y-r)*n/size)),bottom=Math.min(n-1,Math.floor((e.y+r)*n/size))
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const i=y*n+x
     if(m.swept[i])continue
     const q=cell(size,n,i)
     const range=d2(q,e)
     if(m.chart[i]==null&&range<=r*r)m.chart[i]=terrainAt(s,q.x,q.y)
     // Mark a sector fully searched only when even its corners were in sight.
     const margin=r-size/n*Math.SQRT1_2
     if(margin>=0&&range<=margin*margin)m.swept[i]=true
   }
 }
 return seen
}

function projection(s,p,m,home,own,sees){
 const seen=observe(s,p,m,own,sees)
 const players=s.players.map((pl,i)=>i===p?pl:{dead:pl.dead,spires:seen.filter(e=>e.p===i&&e.type==='spire').length})
 // Choose a different first opponent around the roster for each seat. Only
 // positive sightings can authorize a strike. Do not infer a Core's position
 // from the seat number, map seed, a lost scout or an opponent's income.
 const live=[(p+1)%3,(p+2)%3].filter(i=>!players[i].dead)
 const priority=m.bases[live[0]]
 const target=priority||m.bases[live[1]]
 const distant=s.map===10&&live.some(i=>!m.bases[i])
 const ready=!!target&&!ceasefire(s)&&s.tick>=Math.max(target.seen+280,(priority?3040:s.map===10?4780:4100)+p*145)
 // A probing section goes first. Leave the main army at home long enough
 // to make the early warning useful, even when the barracks are full.
 const active=ready&&m.probe!=null&&s.tick>=m.probe+450
 const starts=players.map((_,i)=>i===p?pos(home):m.bases[i]&&pos(m.bases[i]))
 const view={
   horizon:true,map:s.map,urban:s.urban,frontier:s.frontier,extended:s.extended,expedition:s.expedition,
   tick:s.tick,players,starts,seed:p+1,difficulty:s.difficulty,winner:s.winner,pioneer:s.pioneer,
   dominion:s.dominion,crownOwner:players.findIndex(pl=>pl.spires>=6),
   rocks:Object.values(m.rocks),ore:Object.values(m.fields),entities:own.concat(seen),
   fieldView:{p,active,ready,distant,target:target||pos(home),scout:distant||!priority&&(!target||s.tick<2640)}
 }
 if(s.campaign){
   const {theatre,format,truce,state}=s.campaign
   view.campaign={theatre,format,truce,state:{raised:!!state?.raised}}
 }
 return view
}

function patrol(v,p,m,home,own,send){
 const t=v.tick,size=worldSize(v.map),n=gridSize(size)
 const turn=Math.atan2(size/2-home.y,size/2-home.x)
 const party=own.filter(e=>!D[e.type].building&&!sea(e)&&(D[e.type].damage||e.type==='lift')&&
   !e.passengers?.length&&!e.embarked&&!e.target&&e.order!=='load'&&e.order!=='garrison')
 const broad=t>=2400+p*35
 const count=broad?(size>150?5:3)+(t>=3150?2:0):t>=80?2:0
 const rank=e=>(air(e)?(broad?100:0):0)+D[e.type].speed+(e.type==='lift'?10:0)
 party.sort((a,b)=>rank(b)-rank(a))
 const reserved=new Set()
 // A local sentry continually inspects a new bearing, leaving the main
 // formation home. An air scout takes over when long surveys begin.
 if(!broad){
   if(t<(m.next||100))return
   m.next=t+155
   const radius=Math.min(size/5,8+Math.floor(t/240))
   const angle=turn+Math.floor(t/155)*2.4
   for(const [i,u] of party.slice(0,count).entries()){
     const a=angle+i*Math.PI
     const q=point(size,home.x+radius*Math.cos(a),home.y+radius*Math.sin(a))
     send([u],'move',q)
   }
   return
 }
 // Leave an observed base immediately. A plane idling over its Core
 // would otherwise open fire on the very first tick after the truce.
 if(!v.fieldView.scout&&m.routes.length){
   send(own.filter(e=>m.routes.some(q=>q?.id===e.id)),'move',home)
   m.routes=[]
 }
 const surveyed=t<3500?m.chart:m.swept
 const taken=new Set()
 for(const q of m.routes)if(q&&surveyed[q.i]==null)taken.add(q.i)
 for(let j=0;v.fieldView.scout&&j<count;j++){
   const old=m.routes[j]
   let u=old&&party.find(e=>e.id===old.id&&!reserved.has(e.id))
   if(!u||!air(u)&&party.some(e=>air(e)&&!reserved.has(e.id)))u=party.find(e=>!reserved.has(e.id))
   if(!u)break
   reserved.add(u.id)
   if(old&&old.id===u.id&&u.walking&&t<old.until&&d2(u,cell(size,n,old.i))>9)continue
   if(old&&surveyed[old.i]==null)m.failed[old.i]=(m.failed[old.i]||0)+1
   // Fan out across unobserved sectors, then sweep adjacent gaps. A failed
   // move is retried later and never treated as evidence of land or a base.
   const a=turn+[0,.72,-.72,1.37,-1.37,2,-2][j]
   const aim=old?u:point(size,home.x+size*Math.cos(a),home.y+size*Math.sin(a))
   let best=Infinity,i=-1
   for(let k=0;k<n*n;k++){
     if(surveyed[k]!=null||taken.has(k))continue
     const q=cell(size,n,k)
     const score=d2(q,aim)+(m.failed[k]||0)*size*size
     if(score<best){best=score;i=k}
   }
   if(i<0)continue
   const q=cell(size,n,i)
   taken.add(i)
   m.routes[j]={i,id:u.id,until:t+75+Math.ceil(14*Math.sqrt(d2(u,q))/D[u.type].speed)}
   send([u],'move',q)
 }
 // Send small sections from the garrison to already observed objectives.
 if(t>=(m.claim||0)){
   const points=v.entities.filter(e=>e.type==='spire'&&e.p!==p&&!Object.values(m.bases).some(b=>d2(b,e)<20**2)&&
     !party.some(u=>d2(e,u)<13||u.goal&&d2(e,u.goal)<9))
   const free=party.filter(e=>!air(e)&&e.order==='guard'&&!reserved.has(e.id)&&!own.some(q=>q.type==='spire'&&d2(q,e)<13))
   for(const q of points.sort((a,b)=>near(home,a,b)).slice(0,2)){
     const section=free.sort((a,b)=>near(q,a,b)).splice(0,2)
     if(section.length)send(section,'move',q)
   }
   m.claim=t+100
 }
}

export function horizonOrders(s,p,mem,policy){
 const own=s.entities.filter(e=>e.p===p&&e.hp>0),home=own.find(e=>e.type==='core')
 if(!home||s.players[p].dead||s.winner!==null)return []
 const m=mem.intel??={bases:{},points:{},rocks:{},fields:{},chart:{},swept:{},routes:[],failed:{}}
 const sees=fieldSight(s,p,own)
 const view=projection(s,p,m,home,own,sees)
 if(s.astra)projectAstra(s,view,p)
 let ships
 if(s.series>=4){
  view.series=s.series
  ships=new Map()
  for(const u of own)if(sea(u)&&!D[u.type].building)ships.set(u.id,u)
  if(ships.size||m.voyages)passages(view,ships,m)
  if(s.series>=11&&ships.size&&s.map===10&&s.campaign?.format==='standard')soundings60(view,m,ships,sees)
 }
 const {active,ready,distant,target}=view.fieldView
 if(active&&mem.foe!=null&&mem.foe!==target.p){
   mem.foe=target.p;mem.fly=[];mem.flight=null;mem.shipGoal=null
 }
 const orders=policy(view)
 const finish=out=>{
  const normal=s.astra?astraOrders(view,p,mem,out):out
  const planned=s.campaign&&s.campaign.format!=='standard'?missionOrders(s,p,mem,normal,view):normal
  return ships?.size?fleetOrders(view,ships,planned,sees):planned
 }
 if(active&&!distant)return finish(orders)
 // Long Reach has room for two air forces to meet without ever surveying
 // the third coast. Keep two aircraft searching after the first contact.
 const survey=distant&&(active||ready)?own.filter(e=>air(e)&&!e.target&&!e.passengers?.length).slice(0,2):own
 const detached=new Set(survey===own?[]:survey.map(e=>e.id))
 // No marching a whole army to a fabricated fallback coordinate. Only
 // production, local defence and deliberate search orders leave this gate.
 const out=active?orders.map(o=>o.ids?{...o,ids:o.ids.filter(id=>!detached.has(id))}:o).filter(o=>!o.ids||o.ids.length):
   orders.filter(o=>['train','build','repair','rally','harvest'].includes(o.cmd))
 const send=(group,cmd,q)=>{
   if(group.length&&out.length<12)out.push({cmd,ids:group.map(e=>e.id),...pos(q)})
 }
 if(!active&&!ceasefire(s)){
   // Kiln saves Field Mend for a Core under sustained fire. Its own
   // proposal can protect home even before it has seen an enemy base.
   if(s.campaign?.revision===2&&view.players[p].faction===1&&home.build===1&&home.hp<home.maxHp*.62){
     // The executor rounds the aim before testing its five-tile radius.
     const round=n=>Math.round(n*10000)/10000
     const mend=orders.find(o=>o.cmd==='ability'&&!powerReason(view,p,o.x,o.y)&&
       d2(home,{x:round(o.x),y:round(o.y)})<=25)
     if(mend)out.unshift(mend)
   }
   const threat=view.entities.find(e=>e.p>=0&&e.p!==p&&D[e.type].damage&&d2(e,home)<17**2&&detected(view,p,e))
   if(threat)send(own.filter(e=>!D[e.type].building&&D[e.type].damage&&(!air(threat)||D[e.type].aa)&&d2(e,home)<18**2),'attackMove',threat)
 }
 if(ready&&m.probe==null&&out.length<12){
   const force=own.filter(e=>!D[e.type].building&&D[e.type].damage&&!sea(e)&&!e.target&&e.order==='guard'&&!detached.has(e.id))
   force.sort((a,b)=>Number(air(b))-Number(air(a))||near(target,a,b))
   send(force.slice(0,3+s.difficulty),'attackMove',target)
   m.probe=s.tick
 }
 patrol(view,p,m,home,survey,send)
 return finish(out)
}
