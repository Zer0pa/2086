// Expedition is a match rule on the existing 10 Hz battlefield. All mutable
// information belongs to the replay. The notebook is an output only.
import {D,createGame,setOrder,visible} from './sim.js'
import {THEATRES} from './campaign-data.js'
import {inside,xy,d2,alive,worker,boat,escort,chart,notes,holder,found,action,signal,broadcast,
 finding,available,start,valid,release,cancel,findUnit,escortOffer,publicCargo,seconds,clock} from './campaign-common.js'
import {riverActions,nominate,riverTick,riverView,prepareRehearsal} from './campaign-river.js'
import {localStart,localActions,localComplete,localTick,localView} from './campaign-sites.js'
export {ticket} from './campaign-river.js'
export {paceAt} from './campaign-sites.js'

export function settings(format,theatre,truce){
 if(!['expedition','blitz','grand'].includes(format))format='standard'
 if(format!=='expedition')theatre=-1
 else if(!Number.isInteger(theatre)||!THEATRES[theatre])theatre=0
 truce=format==='blitz'||format==='standard'&&truce===900?900:2700
 return {format,theatre,truce}
}
const crew=()=>({job:null,groups:[],relay:0,findings:[],signals:[],serial:0,receipt:[]})
function intersects(o,line,r){
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y
  const t=Math.min(1,Math.max(0,((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy)))
  if(inside(o,{x:a.x+t*dx,y:a.y+t*dy},r))return true
 }
 return false
}
function protectedGround(s,o,r){
 const c=chart(s)
 if(!c)return false
 if(s.campaign.theatre===0&&o.x+r>37&&o.x-r<43&&o.y+r>14&&o.y-r<60)return true
 if(c.landmarks.some(q=>inside(o,q,r+Math.min(3.2,q.r))))return true
 if(c.bays&&c.landmarks.slice(0,2).some(q=>Math.abs(o.x-q.x)<2.6+r&&c.bays.some(y=>Math.abs(o.y-y)<r+1)))return true
 return [c.route,c.bypass,c.road,...(c.approaches||[])].some(line=>line&&intersects(o,line,r+1.35))
}
export function reserveLane(s,o,r){
 return s.campaign?.format==='expedition'&&protectedGround(s,o,r)
}
// Each starting patrol is already out surveying, about thirteen tiles
// from the first job. No bonus statistics or extra troops. The boat
// replaces the forward ground party on sites approached by water.
const posts=[
 [[36.5,47.5],[19.5,42.5],[36.5,22.5]],
 [[31.5,43.5],[26.5,15.5],[44.5,29.5]],
 [[32.5,27.5],[45.5,43.5],[18.5,39.5]],
 [[43.5,43.5],[17.5,50.5],[33.5,29.5]],
 [[48.5,45.5],[31.5,46.5],[44.5,23.5]],
 [[48.5,45.5],[29.5,43.5],[48.5,24.5]],
 [[37.5,42.5],[28.5,16.5],[44.5,25.5]],
 [[60.5,65.5],[39.5,49.5],[60.5,44.5]],
 [[57.5,51.5],[50.5,32.5],[74.5,48.5]],
 [[26.5,54.5],[36.5,29.5],[44.5,44.5]]
]
function postSurvey(s,p){
 const m=s.campaign
 // The old west launch contested Egypt's last bend without ever moving.
 // All three now start equally far from departure, clear of both towpaths.
 const [x,y]=s.series>=5&&m.theatre===1&&p===1?[20.5,21.5]:posts[m.theatre][p]
 const own=s.entities.filter(e=>e.p===p)
 const boat=own.find(e=>e.type==='landing')
 const party=boat?[boat]:own.filter(e=>e.type==='buggy'||e.type==='engineer')
 for(const u of party){
   u.x=x;u.y=y
   if(u.type==='engineer'){
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(terrainAt(s,x+dx,y+dy)!==0)continue
      u.x=x+dx;u.y=y+dy;break
     }
   }
   setOrder(u,'guard')
   u.patrol=true
 }
}
export function layOut(s,spawn,freeSpawn,practice){
 const m=s.campaign
 if(m.format==='standard')return
 Object.assign(m,{end:m.format==='blitz'?6000:m.format==='grand'?18000:m.theatre===0?7200:9000,
   crews:Array.from({length:3},crew),score:[0,0,0],hold:[0,0,0],state:{},cargo:null})
 if(m.format!=='expedition')return
 // Keep production, starting forces, Spire count and both research grounds.
 // Relocate a conflicting Spire rather than throwing away its income.
 if(m.theatre===6)s.entities=s.entities.filter(e=>e.bridgeIndex!==1)
 const protectedSite=(o,r)=>protectedGround(s,o,r)
 s.rocks=s.rocks.filter(o=>!protectedSite(o,o.r))
 s.ore=s.ore.filter(o=>!protectedSite(o,.35))
 s.entities=s.entities.filter(e=>e.type!=='block'||!protectedSite(e,D.block.r))
 for(const sp of s.entities.filter(e=>e.type==='spire'&&protectedSite(e,D.spire.r))){
   const q=relocate(s,sp)
   if(q){sp.x=q.x;sp.y=q.y}
 }
 for(let p=0;p<3;p++){
  const home=s.entities.find(e=>e.p===p&&e.type==='core')
  const types=['engineer']
  if([1,6,7,8].includes(m.theatre))types.push('landing')
  for(const type of types){
    const pt=freeSpawn(s,home,type,true)
    if(pt)spawn(s,p,type,pt.x,pt.y)
  }
  if(!practice)postSurvey(s,p)
 }
 if(m.theatre!==0)localStart(s)
}
import {terrainAt} from './world.js'
function relocate(s,sp){
 for(let r=3;r<=30;r++)for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  const q={x:Math.round(sp.x+r*Math.cos(a))+.5,y:Math.round(sp.y+r*Math.sin(a))+.5}
  if(q.x<3||q.x>77||q.y<3||q.y>77||protectedGround(s,q,1.1))continue
  if(s.entities.some(o=>o!==sp&&inside(q,o,D[o.type].r+2.6)))continue
  if(s.ore.some(o=>inside(q,o,2))||s.rocks.some(o=>inside(q,o,o.r+2)))continue
  if(s.sites.some(o=>inside(q,o,4.5)))continue
  if(terrainAt(s,q.x,q.y)!==0)continue
  let ok=true
  for(let j=0;j<12;j++)if(terrainAt(s,q.x+1.25*Math.cos(j*Math.PI/6),q.y+1.25*Math.sin(j*Math.PI/6))!==0){ok=false;break}
  if(ok)return q
 }
}
export function rehearsal({faction=0,seat=0,seed=1729}={}){
 const players=Array.from({length:3},(_,p)=>({ai:p!==seat,faction:(faction+p+3-seat)%3}))
 return createGame({players,seed,series:2,format:'expedition',theatre:0,practice:true})
}
export function preparePractice(s,spawn){
 if(s.campaign?.theatre===0)prepareRehearsal(s,spawn)
}

function actions(s,p){
 const m=s.campaign,h=notes(s,p),out=[]
 if(s.players[p].dead||s.winner!==null||m.format!=='expedition')return out
 if(h.job){
  const j=h.job
  return [action('cancel','Cancel '+j.label,'Release the team now. Unfinished work is lost.',j.site)]
 }
 if(m.theatre===0)riverActions(s,p,out)
 else localActions(s,p,out)
 if(m.cargo&&![2,4,7].includes(m.theatre)){
   const site=m.theatre===8?3:Math.max(0,chart(s).landmarks.findIndex(q=>inside(q,m.cargo)))
   // A Landing Craft may follow the ferry. On the raised road only
   // armed ground escorts can take custody of the lorry.
   const lorry=s.series>=7&&m.theatre===6&&m.cargo.type==='lorry'
   const offer=escortOffer(s,p,site,!lorry&&[1,6,8].includes(m.theatre))
   if(offer)out.push(offer)
 }
 if(!found(s,p,'lead')){
   const landmarks=chart(s).landmarks
   const team=available(s,p,landmarks[0],e=>worker(e)||boat(e))
   out.push(action('survey','File a reading','Keep a scout still here for three seconds. A lead survives defeat.',0,team,{duration:30}))
 }
 return out
}

// The menu and executor use the same range, clock, ownership and role
// predicates. Supplying an invalid member never silently swaps in a new one.
export function missionOrder(s,c){
 const {p,action,site,choice=0,ids=[]}=c,m=s.campaign
 if(m?.format!=='expedition'||!Array.isArray(ids)||ids.length>160||!s.players[p]||s.players[p].dead)return
 const a=actions(s,p).find(o=>o.action===action&&o.site===(site??o.site)&&o.choice===choice)
 if(!a||a.reason||ids.length<a.min||ids.length>a.max||new Set(ids).size!==ids.length||!ids.every(id=>a.ids.includes(id)))return
 if(action==='cancel'){cancel(s,p);return}
 if(action==='escort'){
   for(const id of ids)setOrder(findUnit(s,id),'escort')
   signal(s,p,'order','Escort attached · stay within sight of the load',a.site)
   return
 }
 if(m.theatre===0)nominate(s,p,a,ids)
 if(a.duration){
  start(s,p,a,ids)
  if(action!=='call')signal(s,p,'order',a.label+' · '+seconds(a.duration),a.site)
 }
}
export function follow(s,e,steer){
 const t=s.campaign?.cargo
 if(!t||t.p!==e.p&&!visible(s,e.p,t.x,t.y)){
   setOrder(e,'guard')
   return false
 }
 const target=t.type==='barge'&&!D[e.type].domain?{x:e.x<30?26:35,y:t.y}:t
 if(!inside(target,e,target===t?2.5:.8)){steer(s,e,target);return true}
 e.anchor=xy(e)
 return false
}

function lead(s,p){
 const [title,text]=[
  ['A cut in the sill','Huda found grooves where a gate would throttle the flow. A bridge, a lock or both? She sent a rubbing to Mariam.'],
  ['Dry channels','Mariam traced the same stepped throat under dry sand. The low mark predates the lift. Did the river once run uphill?'],
  ['Twelve returns','Pema watched a column move on. Twelve traces stayed on the glacier. Can a second pass separate ice echoes from metal?'],
  ['Winter receipt','Zebo found the return manifest already signed. It names a pilot from Bhutan, but the cipher belongs to an Iraqi yard.'],
  ['A third groove','Tariro traced a worn cable groove below the shaft floor. It runs the other way, towards the solar workshops.'],
  ['Cold fire','Luz mapped two bands of scorch marks that face away from the mirrors. A counterweight in Egypt carries the same pitting.'],
  ['A late bell','Inês heard a single bell after the last roof drowned. Did the flooded tower ring, or did a cable relay a different note?'],
  ['Two impressions','Nao held two ceramic strips to the sun. The same date stands above two different hull numbers. Someone repaired one of the stamps.'],
  ['The idle drum','Liv heard a cable drum winding with its clutch out. A second line disappears south beneath the headland.'],
  ['The spare bunk','Sol checked out one coat. The relief manifest still lists two. A bell sewn into one cuff matches the drowned harbour.']
 ][s.campaign.theatre]
 finding(s,p,'lead',title,text)
}
function evidence(s){
 // Conditions are real observations. Completing IV or V research alone
 // never implies that a crew has worked an excavation.
 for(const event of s.events){
  if(!['research','activation'].includes(event.type))continue
  const n=event.level,p=event.p
  if(n>=4&&event.type!=='activation'||n<=3&&event.type!=='research')continue
  const field=chart(s),name=field.crew.split(' · ')[0],where=field.landmarks[0].name
  const texts=[
   ['I · A repair',name+' filed a repair order for '+where+'. A cut cable, a cracked case and grit inside the seal.'],
   ['II · The detour','The escort plotted a second approach to '+where+' before '+name+' sent the route sheet.'],
   ['III · Two good clocks','Both clocks passed the bench test. At '+where+' they disagree by the length of a single radio call.'],
   ['IV · Beneath the works','Under the modern footing at '+field.name+', a crew exposed dressed stone. A second line of lamps shines through its joints.'],
   ['V · An answer','When the two sites came online, a third line answered from beyond the chart. '+name+' asked whether the old war ever ended.']
  ]
  const [title,text]=texts[n-1]
  finding(s,p,'epoch'+n,title,text)
 }
}

function grandTick(s){
 const m=s.campaign,t=s.tick
 const site=t>=6000&&t<10800?0:t>=13200&&t<18000?1:-1
 if(site>=0){
   const p=holder(s,s.sites[site],6)
   if(p>=0)m.score[p]++
 }
 if(t===6000||t===13200)broadcast(s,'warn','Hold site '+(site?'B':'A')+' · the clock is live',site)
}
function finish(s){
 const m=s.campaign
 let winner=-1,score=-1,hold=-1
 for(let p=0;p<3;p++)if(!s.players[p].dead){
  const a=m.score[p],b=m.hold[p]
  if(a>score||a===score&&b>hold){winner=p;score=a;hold=b}
  else if(a===score&&b===hold)winner=-1
 }
 s.winner=winner
 s.victory=m.format
}
export function missionTick(s,spawn){
 const m=s.campaign
 if(m.format==='standard')return
 if(m.format==='grand')grandTick(s)
 if(m.format==='expedition'){
   for(let p=0;p<3;p++){
    const h=notes(s,p),j=h.job
    if(!j||j.action==='call')continue
    if(!valid(s,p,j)){cancel(s,p);continue}
    if(s.tick>=j.end){
     release(s,p)
     if(j.action==='survey')lead(s,p)
     else localComplete(s,p,j)
    }
   }
   if(m.practice)for(const pl of s.players)pl.tech.eyes.push({x:40,y:37,r:15},{x:31,y:23,r:11})
   if(m.theatre===0)riverTick(s,spawn)
   else localTick(s)
   evidence(s)
 }
 if(s.tick>=m.end)finish(s)
}

function modes(s,p,v){
 if(v.format==='blitz'){
   Object.assign(v,{name:'Blitz',title:'Supply raid',headline:s.tick<900?'Build a second supply line':'Raid the supply line',
     detail:'Each haul of 80 flux or more earns one point after 01:30. Destroy an enemy Harvester for three.',
     objective:'Epochs I–II. Lead at 10:00 or destroy the other Cores. Ties draw.',due:s.tick<900?900:6000})
 }else{
   const i=s.tick<10800?0:1,open=i===0?6000:13200,end=i===0?10800:18000
   Object.assign(v,{name:'Grand',title:'Two fronts',focus:i,headline:(s.tick<open?'Reach':'Hold')+' site '+(i?'B':'A'),
     detail:'Keep a ground fighter alone within six tiles. A scores 10:00–18:00 and B scores 22:00–30:00.',
     objective:'Most uncontested seconds at 30:00 wins. Cores win immediately. Ties draw.',
     due:s.tick<open?open:end,score:v.score.map(n=>n/10)})
   // Keep the underlying sites hidden until the survey or public signal.
   v.landmarks=s.sites.map((a,k)=>({name:'Site '+(k?'B':'A'),r:6,
    ...(s.tick>=3600||a.seen&(1<<p)?xy(a):{x:null,y:null}),visible:visible(s,p,a.x,a.y)}))
 }
 return v
}
// Only public chart data, one's own register and personally observed records
// cross this boundary. Copies cannot be used as handles into simulation state.
export function missionView(s,p){
 const m=s?.campaign
 if(!m||m.format==='standard'||!Number.isInteger(p)||!s.players[p])return null
 const field=chart(s),h=notes(s,p)
 const v={format:m.format,theatre:m.theatre,truce:m.truce,tick:s.tick,end:m.end,
  score:m.score.slice(),signals:h.signals.map(z=>({...z})),findings:h.findings.map(f=>({...f})),
  actions:actions(s,p),forecast:[],state:{},focus:0,due:m.end,landmarks:[],route:[],cargo:[]}
 if(!field)return modes(s,p,v)
 const {name,title,summary,objective,crew}=field
 Object.assign(v,{name,title,summary,objective,crew,headline:field.landmarks[0].name,detail:summary,
  landmarks:field.landmarks.map(q=>({...q,visible:visible(s,p,q.x,q.y)})),route:field.route.map(xy)})
 if(m.cargo&&(m.cargo.p===p||visible(s,p,m.cargo.x,m.cargo.y)))v.cargo.push(publicCargo(m.cargo))
 if(m.theatre===0)riverView(s,p,v)
 else localView(s,p,v)
 if(h.job){
   const {label,action,start,end,site}=h.job
   v.job={label,action,start,end,site}
   v.focus=site;v.due=end;v.headline=label+' · '+seconds(end-s.tick)
   v.detail='Hold position. Movement or a hit interrupts the work.'
 }
 return v
}
