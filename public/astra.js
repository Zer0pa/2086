// Match-local research. No user profile, browser clock or external inventory.
import {D,visible,detected} from './sim.js'
export const epochs=['','Conventional','Autonomous','Experimental','Recovered','Transcendent']
export const costs=[0,120,200,320,440,640],power=[0,0,5,5,10,10]
export const floors=[0,0,1200,2400,3600,4800],times=[0,100,200,300,400,600]
const path=(name,...entries)=>({name,nodes:entries.map(([name,desc])=>({name,desc}))})
export const branches=[
 [path('Verification',
   ['Mast','Stationary Marines and Skimmers gain 2 tiles of sight after 2s. Move to lower the mast.'],
   ['Cross-check','A raised mast detects cloaked units within 7 tiles. Aircraft and ships can verify contacts at the same distance.'],
   ['Parallax','Pair two raised masts within 6 tiles to scan 13 tiles from their midpoint. Move either to break the link.'],
   ['Glass bed','Leave a fixed eye at the site for 8s. It sees the ring even if your crew withdraws.'],
   ['Open hearing','Both sites give every commander live sight within 6 tiles for 12s.']),
  path('Passage',
   ['Rendezvous','Stop a Skimmer for 2s. One nearby ground escort gains 15% speed for 4s. The flag resets after 10s.'],
   ['Handoff','A moving Tide or Skimmer can pass the same boost to a nearby escort without stopping.'],
   ['Quiet run','Moving Tide and Peregrine hide from distant observers 4s after their last shot. Scouts, Radar and close units still detect them.'],
   ['Remembered tread','The first three friendly ground units in the ring gain 15% speed for 4s.'],
   ['Open road','All ground units travel 25% faster in either ring for 12s. Enemies can use both routes.'])],
 [path('Moving works',
   ['Bolt-on plate','Armour stopped by a Factory or Dock for 6s takes a 60 HP plate. It slows movement 15% until broken.'],
   ['Tool drone','An Engineer can plate adjacent stationary armour in 4s. A broken plate needs 20s to refit.'],
   ['Rolling repair','A moving Goliath plates nearby armour on its trail in 4s. Keep the column together.'],
   ['Casting bed','The first two friendly armoured vehicles in the ring get weightless 80 HP plates until the field ends.'],
   ['Common stock','Each site plates the first two armoured vehicles through, friend or foe. Plates expire with the field.']),
  path('Connected defence',
   ['Coupler','A damaged turret can borrow a 70 HP plate from a second defence within 8 tiles. The donor falls silent for 8s.'],
   ['Trip switch','Pair defences on the first hit instead of at half health. A light attack can bait the switch.'],
   ['Catch ring','A coupled defence catches one delayed salvo within 5 tiles in its first 6s. Direct attacks pass through.'],
   ['Empty socket','The site intercepts one delayed salvo in its ring while a powered friendly defence is online.'],
   ['Ceiling','Each site catches two delayed salvos aimed into its ring for any side. Ordinary rounds still land.'])],
 [path('Adaptive industry',
   ['Short load','Harvesters bank half loads when credits fall below 400. Short trips carry only what was mined.'],
   ['Shuttle','A loaded Harvester returns early on detecting a nearby threat. A decoy can interrupt a haul.'],
   ['Portable bench','Park an empty Harvester beside a damaged friendly machine. After 4s it repairs 6 HP per second while stationary.'],
   ['Shift exchange','Friendly Harvesters in the ring extend sight to 16 tiles. Moving away ends the boost.'],
   ['Open workshop','A stationary empty Harvester in either ring repairs nearby machinery for all sides, 18 HP per second.']),
  path('Variable escort',
   ['Folding shell','A Bastion ordered to move at least 10 tiles folds for 20% more speed. It needs 3s to fire on arrival.'],
   ['Guide arm','A friendly Ghost or Scout within 5 tiles shortens unfolding to 1s.'],
   ['Tunnel collar','A moving Mole guides nearby folded Bastions at 35% more speed and deploys its Factory with a 60 HP plate.'],
   ['Borrowed shell','Ground units on move orders inside the ring travel 30% faster. Weapons need 2s to unfold.'],
   ['Right of passage','Move orders give any side 40% extra ground speed through either site. Weapons and Spire capture stay offline for 2s.'])]
]
// Clear land between the home sectors. Each pair was checked against the
// actual bridge network, ore, ridges, districts and starting footprints.
const pads=[[30,45,49,45],[39,49,48,35],[45,30,45,49],[30,45,49,45],[39,29,50,45],[30,45,49,45],[30,45,49,45],[35,41,58,50],[30,45,49,44],[41,70,65,54],[95,117,145,137]]
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const good=e=>e.hp>0&&!e.embarked
const has=(s,p,type)=>s.entities.some(e=>e.p===p&&e.type===type&&e.hp>0&&e.build===1)
const online=(s,p)=>s.players[p].power>=s.players[p].used
const side=b=>b===0||b===1
const ground=e=>!!D[e.type].speed&&(!D[e.type].domain||D[e.type].domain==='amphibious')
const at=(s,p,f,b)=>s.players[p]?.faction===f?s.players[p].tech?.levels[b]||0:0
export function initAstra(s){
 s.astra=true
 const [x,y,u,v]=pads[s.map]
 s.sites=[{x:x+.5,y:y+.5,seen:0},{x:u+.5,y:v+.5,seen:0}]
 s.salvos=[];s.windows=[]
 for(const pl of s.players)pl.tech={levels:[0,0],proof:[false,false],job:null,cell:0,used:false,field:null,salvage:[false,false,false],decode:[0,0,0],eyes:[]}
 if(s.campaign?.format!=='expedition')observeSites(s)
}
export const labReady=(s,p)=>!!s.astra&&online(s,p)&&has(s,p,'lab')
export const siteKnown=(s,p,i)=>!!s.sites?.[i]&&(s.tick>=3600||!!(s.sites[i].seen&(1<<p)))
export function projectAstra(s,v,p){
 if(!s.astra)return
 v.astra=true
 v.sites=s.sites.map((q,i)=>siteKnown(s,p,i)?{x:q.x,y:q.y,seen:q.seen&(1<<p)}:null)
 v.windows=s.windows.filter(w=>w.level===5||w.p===p||w.sites.some(i=>visible(s,p,s.sites[i].x,s.sites[i].y))).map(w=>({p:w.p,branch:w.branch,level:w.level,faction:w.faction,start:w.start,end:w.end,sites:w.sites.slice(),spent:w.spent.map((a,k)=>k===p&&a)}))
 v.salvos=s.salvos.map(({x,y,p,at,level})=>({x,y,p,at,level}))
}
export function observeSites(s){
 for(const [i,q] of s.sites.entries())if(q.seen!==7)for(let p=0;p<3;p++){
  if(q.seen&(1<<p)||s.players[p].dead||!visible(s,p,q.x,q.y))continue
  q.seen|=1<<p
  s.events.push({type:'surveySite',p,x:q.x,y:q.y,site:i})
 }
}
const fmt=t=>Math.floor(t/600)+':'+String(t/10%60).padStart(2,'0')
function facilities(s,p,n){
 const req=n===1?'barracks':n===2?'radar':'lab'
 if(!has(s,p,req))return 'Build '+D[req].name
 if(!online(s,p))return 'Restore power'
 return ''
}
export function techIssue(s,p,branch){
 const pl=s.players[p],t=pl?.tech
 if(!t||!side(branch)||pl.dead||s.winner!=null)return 'Research offline'
 const n=t.levels[branch]+1
 if(s.campaign?.format==='blitz'&&n>2)return 'Blitz ends at Epoch II'
 if(n>5)return 'Complete'
 if(n===5&&t.levels[1-branch]===5)return 'Other final design chosen'
 if(t.job)return 'Research in progress'
 const why=facilities(s,p,n)
 if(why)return why
 if(n===4&&!s.sites.some(q=>q&&(q.seen&(1<<p))))return 'Scout an ancient site'
 if(n===5&&!t.proof[branch])return 'Operate IV at a site first'
 if(s.tick<floors[n])return 'Available at '+fmt(floors[n])
 if(pl.power-pl.used<power[n])return 'Need '+power[n]+' spare power'
 if(pl.money<costs[n])return 'Need '+(costs[n]-pl.money)+' credits'
 return ''
}
export function jobIssue(s,p){
 const j=s.players[p]?.tech?.job
 return j?facilities(s,p,j.level):''
}
export function operatorAt(s,p,site,u){
 const q=s.sites?.[site]
 if(!q)return
 const eligible=e=>e.p===p&&!e.mission&&good(e)&&ground(e)&&(D[e.type].damage||e.type==='engineer')&&dist(e,q)<=16
 return u?eligible(u)?u:undefined:s.entities.find(eligible)
}
export function fieldIssue(s,p,site,branch,u,level){
 const t=s.players[p]?.tech,q=s.sites?.[site]
 if(!t||s.players[p].dead||s.winner!=null||!side(branch)||!side(site))return 'Offline'
 if(!q||!(q.seen&(1<<p)))return 'Scout this site'
 if(t.levels[branch]<4)return 'Research IV first'
 if(t.field)return 'Operation in progress'
 if(!labReady(s,p))return 'Power a Research Centre'
 if(t.cell<300)return 'Cell charging'
 const n=level??(t.levels[branch]===5&&!t.used?5:4)
 if(n!==4&&n!==5||n>t.levels[branch])return 'Design unavailable'
 if(n===5&&t.used)return 'Invitation spent'
 if(s.windows.some(w=>w.end>s.tick&&(w.level===5||n===5||w.sites.includes(site))))return 'Site in use'
 if(!operatorAt(s,p,site,u))return 'Move a ground unit into the ring'
 if(s.entities.some(e=>e.p>=0&&e.p!==p&&good(e)&&ground(e)&&D[e.type].damage&&dist(e,q)<=16&&detected(s,p,e)))return 'Site contested'
 return ''
}
export function researchOrder(s,c){
 const {p,branch,cmd,site}=c,pl=s.players[p],t=pl.tech
 if(cmd==='research'&&!techIssue(s,p,branch)){
  const level=t.levels[branch]+1
  t.job={branch,level,cost:costs[level],work:0,total:times[level],power:power[level]}
  pl.money-=costs[level];pl.used+=power[level]
 }else if(cmd==='cancelResearch'&&t.job){
  const j=t.job
  pl.money+=Math.floor(j.cost*(j.total-j.work)/j.total)
  pl.used-=j.power;t.job=null
 }else if(cmd==='operate'){
  const u=c.unit==null?operatorAt(s,p,site):s.entities.find(e=>e.id===c.unit)
  if(!u||fieldIssue(s,p,site,branch,u,c.level))return
  const level=c.level??(t.levels[branch]===5&&!t.used?5:4)
  t.field={site,branch,unit:u.id,work:0,level}
  s.events.push({type:'operation',p,x:u.x,y:u.y,...t.field})
 }
}
function operation(s,p,t,f){
 const {unit,site,branch,level}=t.field,u=s.entities.find(e=>e.id===unit),q=s.sites[site]
 // The order must retain the original operator continuously. Do not
 // substitute a nearby unit if the first one is killed, loaded or captured.
 t.field=null
 const reason=u?fieldIssue(s,p,site,branch,u,level):'Crew lost'
 if(reason||u.walking||u.lastHit===s.tick){
  s.events.push({type:'aborted',p,site,branch,level,x:q.x,y:q.y})
  return
 }

 t.field=f
 if(++f.work<30)return
 const start=s.tick+(level===5?80:0)
 s.windows.push({p,branch,faction:s.players[p].faction,level,sites:level===5?[0,1]:[site],start,end:start+(level===5?120:80),spent:[false,false,false],slots:level===4&&s.players[p].faction===1&&branch===1?[1,1]:[2,2],served:[]})
 if(level===5)t.used=true
 else t.proof[branch]=true
 t.field=null;t.cell=0
 s.events.push({type:'activation',p,site,branch,level,x:q.x,y:q.y})
}
export function tickAstra(s){
 if(s.windows.length&&s.windows.some(w=>w.end<=s.tick))s.windows=s.windows.filter(w=>w.end>s.tick)
 observeSites(s)
 for(let p=0;p<3;p++){
  const pl=s.players[p],t=pl.tech
  if(pl.dead)continue
  const j=t.job
  if(j&&!jobIssue(s,p)&&++j.work>=j.total){
   t.levels[j.branch]=j.level;t.job=null;pl.used-=j.power
   s.events.push({type:'research',p,branch:j.branch,level:j.level})
  }
  const ready=labReady(s,p)
  if(ready&&!j&&pl.used<pl.power&&t.cell<300)t.cell++
  // Power loss pauses decoding. Loss of all matching Factories breaks
  // continuity, even when the laboratory is already offline.
  for(let f=0;f<3;f++)if(f!==pl.faction&&!t.salvage[f]&&(ready||t.decode[f])){
    if(s.entities.some(e=>e.p===p&&e.type==='factory'&&e.techFaction===f&&e.hp>0&&e.build===1)){
     if(ready&&++t.decode[f]===600){
      t.salvage[f]=true;s.events.push({type:'decoded',p,faction:f})
     }
    }else t.decode[f]=0
  }
  if(t.field)operation(s,p,t,t.field)
 }
 updateSystems(s)
}
const empty=[]
export const virtualEyes=(s,p)=>s.players[p]?.tech?.eyes||empty
export function sight(s,e){
 if(e.build<1)return 3
 if(e.type==='radar'&&!online(s,e.p))return 6
 return e.siteSight>s.tick?16:D[e.type].sight+(e.mast>=20?2:0)
}
export function extendedDetector(s,e){
 return at(s,e.p,0,0)>=2&&(e.mast>=20||D[e.type].domain==='air'||D[e.type].domain==='sea')?7:4
}
export const hiddenRun=(s,e)=>(e.type==='tide'||e.type==='peregrine')&&e.walking&&at(s,e.p,0,1)>=3&&s.tick-(e.lastShot??-40)>=40
export const folding=(s,e)=>e.type==='tank'&&at(s,e.p,2,1)>0&&e.order==='move'&&e.goal&&dist(e.anchor,e.goal)>=100
export function travel(s,e){
 const speed=e.transit>s.tick?e.pace:folding(s,e)?(e.tunnel>s.tick?1.35:1.2):e.rush>s.tick?1.15:1
 return speed
}
export function plateHit(s,e,amount){
 if(!e.plate||e.expire<=s.tick)return amount
 const blocked=Math.min(e.plate,amount)
 e.plate-=blocked
 if(!e.plate)e.refit=s.tick+200
 return amount-blocked
}
export function harvestPlan(s,e){
 const level=at(s,e.p,2,0)
 if(!level||!e.cargo||e.returning||e.retreating)return
 if(e.cargo>=80&&s.players[e.p].money<400)e.returning=true
 else if(level>=2&&s.tick%5===e.id%5&&s.entities.some(a=>a.p>=0&&a.p!==e.p&&good(a)&&D[a.type].damage&&dist(a,e)<=D.miner.sight**2&&detected(s,e.p,a)))e.returning=true
}
export function intercept(s,x,y,p){
 const mark={x,y}
 for(const w of s.windows){
  if(w.faction!==1||w.branch!==1||s.tick<w.start||s.tick>=w.end||w.level===4&&(w.p===p||!online(s,w.p)||!s.entities.some(e=>e.p===w.p&&defence(e))))continue
  for(const i of w.sites)if(w.slots[i]>0&&dist(mark,s.sites[i])<=36){w.slots[i]--;return true}
 }
 const shield=s.entities.find(e=>e.p!==p&&e.shield>s.tick&&good(e)&&online(s,e.p)&&dist(e,mark)<=25&&s.entities.some(u=>u.id===e.donor&&u.p===e.p&&defence(u)))
 if(shield){shield.shield=0;return true}
 return false
}
const defence=e=>D[e.type].building&&D[e.type].damage&&e.type!=='block'&&e.build===1&&e.hp>0
// Systems operate on their real carriers. Short effects use absolute tick
// deadlines and never alter the shared unit catalogue or base combat stats.
const armour=new Set(['tank','mech','artillery','goliath','peregrine','cutter','carrier','breaker','undertow','anvil','ghost','tide'])
const machine=e=>D[e.type].speed&&!D[e.type].infantry
function kestrel(s,p,own,t,a,b){
 let first
 // Parallax grants one eye. Keep each earlier candidate until a valid
 // pair is found, even with an unrelated observer between them. Stable
 // IDs break ties after disembarkation reshuffles the entity array.
 let pairA,pairB
 const masts=s.legacy86&&a>=3?[]:null
 for(const e of own){
  if(a&&(e.type==='marine'||e.type==='buggy')){
   e.mast=e.walking?0:Math.min(20,(e.mast||0)+1)
   if(masts&&e.mast===20){
    for(const other of masts){
     const u=other.id<e.id?other:e,v=u===e?other:e
     if(pairA&&(u.id>pairA.id||u.id===pairA.id&&v.id>=pairB.id))continue
     if(dist(u,v)<=36){pairA=u;pairB=v}
    }
    masts.push(e)
   }else if(a>=3&&e.mast===20&&t.eyes.length===0){
    if(first&&dist(first,e)<=36)t.eyes.push({x:(first.x+e.x)/2,y:(first.y+e.y)/2,r:13})
    else first=e
   }
  }
  if(b&&(e.type==='buggy'&&(b>=2||e.mast>=20||e.waitFlag>=20)||b>=2&&e.type==='tide')&&!(e.flag>s.tick)&&s.tick%5===0){
   const escort=own.find(u=>u!==e&&ground(u)&&D[u.type].damage&&!(u.rush>s.tick)&&dist(u,e)<=2.4**2)
   if(escort){escort.rush=s.tick+40;e.flag=s.tick+100}
  }
  if(!a&&b===1&&e.type==='buggy')e.waitFlag=e.walking?0:Math.min(20,(e.waitFlag||0)+1)
 }
 if(pairA)t.eyes.push({x:(pairA.x+pairB.x)/2,y:(pairA.y+pairB.y)/2,r:13})
}
function foundry(s,p,own,t,a,b){
 const armed=b&&online(s,p)?own.filter(defence):empty
 if(armed.length>1)for(const e of armed){
  if(e.plate||e.linkUntil>s.tick||e.silenced>s.tick||e.lastHit!==s.tick||b<2&&e.hp>e.maxHp/2)continue
  const u=armed.find(u=>u!==e&&!(u.silenced>s.tick||u.linkUntil>s.tick)&&dist(u,e)<=64)
  if(!u)continue
  e.donor=u.id;e.plate=70;e.expire=e.linkUntil=u.silenced=s.tick+80
  if(b>=3)e.shield=s.tick+60
 }
 if(!a)return
 const helpers=own.filter(e=>e.build===1&&(['factory','dock'].includes(e.type)||a>=2&&e.type==='engineer'||a>=3&&e.type==='goliath'))
 for(const e of own){
  if(!armour.has(e.type)||e.plate||e.refit>s.tick)continue
  let helper
  if(helpers.length)helper=helpers.find(u=>u!==e&&(
   u.type==='goliath'?u.walking&&e.walking&&e.road>s.tick&&dist(e,u)<=25:
   !e.walking&&(u.type==='engineer'?!u.walking&&dist(e,u)<=6.25:dist(e,u)<=16&&online(s,p))))
  if(!helper){if(e.plating)e.plating=0;continue}
  if(e.fitter!==helper.id){e.fitter=helper.id;e.plating=0}
  if(++e.plating>=(D[helper.type].building?60:40)){
   e.plating=0;e.plate=60;delete e.lightPlate;delete e.expire
  }
 }
}
function heal(e,n){e.hp=Math.min(e.maxHp,e.hp+n)}
function helix(s,p,own,t,a,b){
 for(const e of own){
  if(b&&folding(s,e)&&e.walking){
   const guided=b>=2&&own.some(u=>(u.type==='ghost'||u.type==='scout')&&dist(e,u)<=25)
   if(b>=3&&own.some(u=>u.type==='mole'&&u.walking&&dist(e,u)<=25))e.tunnel=s.tick+2
   e.unfold=s.tick+(guided?10:30)
  }
  if(a>=3&&e.type==='miner'){
   e.bench=!e.walking&&!e.cargo&&e.order==='guard'?Math.min(40,(e.bench||0)+1):0
   if(e.bench===40&&s.tick%10===0){
    const next=own.find(u=>machine(u)&&u.hp<u.maxHp&&!u.walking&&u!==e&&dist(u,e)<=9)
    if(next)heal(next,6)
   }
  }
 }
}
function fieldSystems(s,crews,w){
 if(w.start>s.tick||w.end<=s.tick)return
 const common=w.level===5
 for(const i of w.sites){
  const q=s.sites[i]
  const inRing=e=>dist(e,q)<=36
  let workshop
  if(common&&w.faction===2&&w.branch===0&&s.tick%10===0)
    workshop=s.entities.find(e=>e.type==='miner'&&good(e)&&!e.walking&&!e.cargo&&e.order==='guard'&&inRing(e))
  for(let p=0;p<3;p++){
   if(!common&&w.p!==p||s.players[p].dead)continue
   if(w.faction===0&&!w.branch){
    s.players[p].tech.eyes.push({x:q.x,y:q.y,r:6})
    continue
   }
   if(w.faction===1&&w.branch)continue
   for(const e of crews[p]){
    if(!machine(e)&&!D[e.type].infantry||!inRing(e))continue
    if(w.faction===0){
     if(!ground(e))continue
     if(common){e.pace=1.25;e.transit=s.tick+2}
     else if(w.served.length<3&&!w.served.includes(e.id)){w.served.push(e.id);e.rush=s.tick+40}
    }else if(w.faction===1){
     if(!e.plate&&w.slots[i]>0&&armour.has(e.type)&&!w.served.includes(e.id)){
      w.served.push(e.id);w.slots[i]--;e.plate=80;e.lightPlate=true;e.expire=w.end
     }
    }else if(!w.branch){
     if(!common&&e.type==='miner')e.siteSight=s.tick+2
     if(workshop&&machine(e)&&e!==workshop&&dist(e,workshop)<=16)heal(e,18)
    }else if(ground(e)&&e.order==='move'){
     e.transit=s.tick+2;e.pace=common?1.4:1.3;e.unfold=s.tick+20
    }
   }
  }
 }
}
function updateSystems(s){
 const crews=[[],[],[]]
 for(const e of s.entities)if(e.p>=0&&good(e)){
  if(e.expire<=s.tick){delete e.plate;delete e.expire;delete e.lightPlate}
  crews[e.p].push(e)
 }
 for(let p=0;p<3;p++){
  const pl=s.players[p],t=pl.tech
  if(t.eyes.length)t.eyes=[]
  const [a,b]=t.levels
  if(pl.dead||!a&&!b)continue
  if(pl.faction===0)kestrel(s,p,crews[p],t,a,b)
  if(pl.faction===1)foundry(s,p,crews[p],t,a,b)
  if(pl.faction===2)helix(s,p,crews[p],t,a,b)
 }
 for(const w of s.windows)fieldSystems(s,crews,w)
}
