import {observe61} from './stories61.js'
import {decide61,change61,swap61} from './chapters61.js'
import {airShadow60} from './units/seventh.js'
import {scatter60} from './air60.js'
import {observe59} from './observer59.js'
import {mark59,setup59,clean59,branch59,direct59,caption59,subject59} from './lens59.js'
import {screened58} from './aftermath58.js'
import {warm58,ground58,smoke58,dangerView61,fallView61,breachView61} from './aftermath-view58.js'
import {remember57} from './fieldnotes57.js'
import {groundView57,exchange57,frame57,partner58} from './ground-view57.js'
import {callSign86} from './legacy86.js'
import {watchCore,interceptCall,noteMend,mendWindow} from './watch55.js'
import {intercept56} from './intercept56.js'
import {recall55} from './recall55.js'
import {project,projectTerrain,installMission,missionTap,openMission,dispatchHUD,fieldMarks} from './dispatch.js'
import {recordEvidence} from './evidence.js'
import {digWorld} from './excavation.js'
import {sampleFormation} from './formation-history.js'
import {witness55,replayStory55,recentLoss55} from './story55.js'
import {unitStory,fieldButtons,guardChoice,signal86,markDispatch,radio86,posture86} from './service-record.js'
import {launchOrders,panel as ordersPanel,showOrders,chooseOrder,closeOrders,menuKey,
 canTarget,tacticalModes,tacticalLabel,tacticalOrder,planBar,launchRoute,knownRouteMap} from './orders.js'
import {drawInfantry,markerScore} from './recognition.js'
import {legacyView,postureView86,wreckView86} from './legacy-view.js'
import {areaButton,areaHint,startArea,traceArea,commitArea,insideArea,drawArea} from './area-select.js'
import {assembly} from './works.js'
import {drawOcean} from './ocean.js'
import {drawSeam} from './valley.js'
import {sunlight} from './fronts.js'
import {pockets,misted} from './mist55.js'
import {forecast,daylight,cloudLayers,groundBanks,chartBanks,inMist} from './sky55.js'
import {adapt,foundations,names,landLayer,sheet} from './prometheus.js'
import {progress} from './expansion.js'
import {knownSites,pending55,reservations} from './site-view55.js'
import {stationed,towns} from './town55.js'
import {townBrief,townChange,terrainHint,clearTownTip} from './town-ui55.js'
import {survey,showLimit,placementView,siteBar,offersOpening,findClearing,assistSite,offerDefence} from './sites.js'
import {chordDown,chordMove,chordUp,controlScheme,direct,feedback,lesson,installHelp,speedMenu,controlHTML} from './controls.js'
import {spireName} from './strategy.js'
import {sight,virtualEyes} from './astra.js'
import {installArsenal,arsenalHUD,openResearch,setResearch,weaponOrder,siteClick,techStatus,techEvent,fieldSites,fieldShots,mapSites,equipment} from './arsenal-ui.js'
import * as sim from './sim.js'
import {drawEntity,matchesSheet,remains,ART_BOUNDS as bounds} from './art.js'
import {makeTerrain,terrainMaterial,drawOre} from './terrain.js'
import {cue,tension} from './sound.js'
import {Effects} from './fx.js'
import {esc,$,col,teamColors,clamp,time,icon,mark,btn,ib,brand} from './ui.js'
const {D,createGame,FACTIONS,MAPS,reason,step,visible}=sim
import {worldSize,wetMap,terrainAt,waterAt,bridgesFor,drawSea,drawBridges} from './world.js'
// Called on the audio cadence for at most two already visible movers.
const surface=(s,e)=>terrainAt(s,e.x,e.y)||(sim.onRoad(s,e)?3:0)
const tierOne=[['marine','tide'],['guard','anvil'],['scout','ghost']]
const tierTwo=[
 ['carrier','shrike','hail','peregrine'],
 ['goliath','coil','breaker','bellwether'],
 ['veil','undertow','blade','mole']
]
const signatures=['shrike','goliath','mole']
const roles={
 carrier:'Fleet carrier',shrike:'Interceptor',hail:'Rotary defence',peregrine:'Amphibious hover',
 goliath:'Landship',coil:'Arc defence',breaker:'Icebreaker',bellwether:'Heavy airship',
 veil:'Stealth wing',undertow:'Submarine',blade:'Beam defence',mole:'Mobile factory'
}
const tactics={
 guard:'Stop for 1.5s to brace and take 25% less damage.',
 marine:'Cross open water to claim unguarded Spires.',
 scout:'Move ahead of the column to reveal cloaked units.',
 carrier:'Launch Shrikes here. Damaged Shrikes can return for repairs.',
 shrike:'After combat, return to a Halcyon or Airfield for repairs.',
 peregrine:'Cross a shoreline to gain four seconds of speed on land.',
 goliath:'Send troops behind the Goliath. Its road lasts 18 seconds.',
 breaker:'Use Attack on a bridge. Breaker deals double damage to crossings.',
 bellwether:'Escort with Falcons. Bellwether hits surface groups.',
 veil:'Fire, then withdraw for four seconds to recloak.',
 undertow:'Hunt ships and docks. Avoid Radar and Scouts.',
 mole:'Burrow past water and rock. Deploy on land to raise a Factory.',
 coil:'Place near a choke point. Arcs jump between three targets.',
 blade:'Guard a channel with a long-range beam.',
 hail:'Protect the fleet from aircraft and light units.'
}
// Old recordings can still branch to live play. Keep their original shared Marine
// and their smaller research tree when the restored simulation uses the old rules.
const techMask=(s,p)=>s.entities.reduce((bits,e)=>e.p===p&&e.type==='factory'&&e.hp>0&&e.build===1&&
 e.techFaction!=null&&e.techFaction!==s.players[p].faction?bits|1<<e.techFaction:bits,
 s.players[p].tech?.salvage.reduce((bits,kept,i)=>kept?bits|1<<i:bits,0)||0)
function roster(s,p){
 const faction=s.players[p].faction
 const foreign=i=>s.extended?i.flat().filter(t=>D[t]?.producer&&D[t].faction!==faction&&sim.hasTech(s,p,t)):[]
 const legacy=!s.extended
 const satellite=s.astra?['satellite','lab']:s.horizon?['satellite']:[]
 return [
  s.map===10?['reactor','refinery','barracks',...(faction===2?['radar','factory']:['factory','radar']),...satellite,'dock','airfield','turret','flak','wall']:
  ['barracks','reactor','refinery','factory','airfield','dock','radar',...satellite,'turret','flak','wall'],
  [...(legacy?['rifle','rocket','marine']:[...tierOne[faction],'rifle','rocket']),'engineer',...foreign(tierOne),'miner','buggy','tank','lift','fighter','landing','cutter','artillery','mech'],
  legacy?[['carrier','shrike','hail'],['goliath','coil'],['mole','blade']][faction]:[...tierTwo[faction],...foreign(tierTwo)]
 ].map(list=>list.filter(k=>D[k]&&(wetMap(s.map)||k!=='dock'&&D[k].producer!=='dock')))
}
const producers=['refinery','barracks','factory','airfield','dock','carrier']
const isTransport=e=>e.type!=='block'&&D[e.type]?.capacity>0
const isAPC=e=>!!D[e.type]?.apc
const canProduce=(p,t)=>sim.canProduce?.(p,t)??(D[t].producer===p)
const isAir=e=>D[e.type]?.domain==='air'
const dryOrder=e=>!D[e.type]?.domain||D[e.type].domain==='land'
const canEmbark=e=>!D[e.type].building&&(D[e.type].damage>0||e.type==='engineer')&&!isTransport(e)&&(dryOrder(e)||D[e.type].domain==='amphibious')
const quickKeys={attack:'A',stop:'S',move:'M',rally:'R',load:'L',unload:'X',deploy:'E'}
const matchFormation=e=>!D[e.type].building&&e.type!=='miner'
// Extra headroom for long gun barrels is render-only. Keep legacy hit and selection boxes.
const targetBounds={...bounds,tank:[39,36,24],artillery:[44,41,26]}
const itemBounds=k=>targetBounds[k]||[34,35,25]
import * as sprites from './art.js'
let rivals
export async function prepareRivals(){
 if(!rivals)rivals=(await Promise.all([import('./rivals/kestrel.js'),import('./rivals/foundry.js'),import('./rivals/helix.js')])).map(r=>r.play)
}
import {reachSites} from './world.js'
let background=null,job=null
// Local visual preference only. Never put an edition in simulation or save data.
let ember='C'
export function setEmber(value){ember=value==='A'||value==='B'?value:'C';return ember}
const terrainKey=plan=>(plan.map===0?ember:'')+JSON.stringify(plan)
export function landscape(s){
 const xy=({x,y})=>({x,y})
 // Roads and concrete pads lead to every potential landing site, so even
 // the cached terrain cannot distinguish occupied land from vacant sites.
 return {map:s.map,starts:s.map===10?reachSites():s.starts.map(xy),rocks:s.rocks.map(({x,y,r})=>({x,y,r})),
  ore:s.ore.filter(o=>!o.vein).map(xy),entities:s.entities.filter(e=>e.type==='spire').map(({x,y})=>({type:'spire',x,y}))}
}
// Reuse a painting only if every static landmark and collision agrees.
export function prepareTerrain(map,pioneer=false,actual=null){
 if(location.protocol==='file:')return
 const plan=landscape(actual||createGame({map,extended:true,pioneer}))
 const key=terrainKey(plan)
 if(job&&job.key!==key)job.cancel()
 if(background?.key===key)return
 background?.layer?.close?.();background=null
 if(job)return job.ready
 // A prefetch, worker failure and main-thread fallback share one clock.
 // A stalled worker does not disable painting for the next battlefield.
 let worker,release
 const controller=new AbortController()
 const ready=new Promise(resolve=>{release=resolve})
 const timer=setTimeout(()=>finish(null),6500)
 function finish(layer){
  if(job?.ready!==ready){layer?.close?.();return}
  clearTimeout(timer);worker?.terminate();controller.abort()
  // A null result reserves the matching compact painter for launch.
  // Cancellation (undefined) must leave no cache entry.
  if(layer!==undefined)background={key,layer}
  job=null
  release()
 }
 async function direct(){
  worker?.terminate();worker=null
  if(controller.signal.aborted)return
  let material
  try{
   material=await terrainMaterial(map,plan,false,ember,controller.signal)
   if(material?.baked)finish(material.baked)
   else if(!controller.signal.aborted)finish(material?makeTerrain(plan,material):null)
  }catch{finish(null)}
  finally{material?.close?.()}
 }
 job={key,ready,cancel:finish}
 if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')direct()
 else try{
  worker=new Worker(new URL('./painter.js',import.meta.url),{type:'module'})
  worker.onerror=e=>{e.preventDefault();if(worker)direct()}
  worker.onmessage=({data:layer})=>{if(worker)finish(layer);else layer.close?.()}
  worker.postMessage(map===0?{plan,variant:ember}:plan)
 }catch{direct()}
 return ready
}
function terrain(s){
 const plan=landscape(s),key=terrainKey(plan)
 if(background?.key!==key||!background.layer){
  background?.layer?.close?.()
  background=null
  return makeTerrain(plan)
 }
 return background.layer
}
const X=48,Y=32, TAU=2*Math.PI
function ellipse(c,x,y,rx,ry,fill,stroke,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function bar(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function smooth(n){return Math.max(0,Math.min(1,n))}
function layer(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const pcost=n=>Math.round(n).toLocaleString('en-US')
const portraitData=new WeakMap()
export function paintIcon(c,type,color,t){
 if(t==null)portraitData.set(c,{type,color})
 const g=c.getContext('2d'),[w,a,b]=bounds[type]||itemBounds(type),k=Math.min(c.width/(2*w+6),c.height/(a+b+3))
 g.clearRect(0,0,c.width,c.height)
 if(type==='bridge'){
  g.save();g.scale(c.width/154,c.height/120);g.translate(77,60);g.rotate(-.33)
  for(let i of [-1,1])bar(g,36*i-9,12,18,22,'#566268')
  bar(g,-64,-18,128,39,'#87969c');bar(g,-64,-14,128,29,'#263135')
  for(let x=-60;x<60;x+=17)bar(g,x,-1,11,2,'#ffda71')
  if(t!=null){
   const a=(t%2.8)/2.8
   bar(g,128*a-64,-3,7,3,'#fff0bd')
  }
  g.restore();return
 }
 if(!D[type])return
 g.save();g.translate(c.width/2,c.height/2+k*(a-b)/2)
 const angle=t==null?2.42:2.42+.84*Math.sin(t*.7)
 g.scale(k,k);drawEntity(g,{type,p:0,id:1,a:angle,build:1,hp:100,maxHp:100,queue:[],cargo:80},color,t??1);g.restore()
 // A slowly moving key light also reveals the silhouette of fixed structures.
 if(t!=null){
  g.save()
  const x=c.width*(.5+.67*Math.sin(.92*t))
  const light=g.createLinearGradient(x-.34*c.width,0,x+.34*c.width,c.height*.2)
  light.addColorStop(0,'#ffe9bd00');light.addColorStop(.5,'#ffdfac36');light.addColorStop(1,'#ffe9bd00')
  g.globalCompositeOperation='source-atop';g.fillStyle=light;g.fillRect(0,0,c.width,c.height);g.restore()
 }
}
// Keep the strategic preview on the same shoreline as the simulation.
const previewCache=new Map()
function crossing(c,s,e,stroke,width=2){
 const b=bridgesFor(s.map)[e.bridgeIndex]
 if(!b)return
 const dx=Math.cos(b.a)*b.length/2,dy=Math.sin(b.a)*b.length/2
 c.beginPath();c.moveTo(b.x-dx,b.y-dy);c.lineTo(b.x+dx,b.y+dy)
 c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
}
export function previewMap(c,map,pioneer=false){
 const key=map*2+Number(!!pioneer)
 const g=c.getContext('2d')
 if(!MAPS[map])return
 if(!previewCache.has(key)){
  const s=createGame({map,extended:true,pioneer}),m=layer(320,208),a=m.getContext('2d')
  const side=worldSize(map)
  a.scale(m.width/side,m.height/side)
  const ground=['#855739','#566065','#866945','#6f7778','#839aa8','#8e5740','#91a9b4','#657267','#6f7778'][map]||'#626d71'
  bar(a,0,0,side,side,ground)
  if(wetMap(map)){
   const sea=map===7?'#0f4752':map===4||map===6?'#154969':'#112f43'
   const ix=side*2
   for(let j=0;j<ix;j++){
    let start=-1
    for(let i=0;i<=ix;i++){
     const wet=i<ix&&terrainAt(s,i*.5+.25,j*.5+.25)!==0
     if(wet&&start<0)start=i
     if(!wet&&start>=0){
      bar(a,start*.5,j*.5,(i-start)*.5+.35,.85,sea)
      if(start>0)bar(a,start*.5,j*.5,.57,.64,'#a9dfd94d')
      if(i<ix)bar(a,i*.5,j*.5,.57,.64,'#a9dfd94d')
      start=-1
     }
    }
   }
   for(let e of s.entities)if(e.type==='bridge'){crossing(a,s,e,'#29323b',3.8);crossing(a,s,e,'#e5b479',1.75)}
  }
  for(let i=0;i<2800;i++){let n=Math.abs(Math.sin(i*17.8789)*48543.343);bar(a,side*(n%1),side*((n*1073)%1),n%4,n%5,i%3?'#120d0712':'#f3dec70b')}
  for(let o of s.rocks)ellipse(a,o.x,o.y,o.r+.6,o.r+.85,'#242426','#bda889',.28)
  if(map!==10)for(let o of s.ore)ellipse(a,o.x,o.y,.75,1.14,'#6bf9ec')
  for(let e of s.entities)if(e.type==='spire')ellipse(a,e.x,e.y,1.5,2.35,'#ffcc69','#28231b',.6)
  if(map!==10)s.starts.forEach((e,i)=>ellipse(a,e.x,e.y,3,4.7,col(i),'#ffffff',.62))
  previewCache.set(key,m)
 }
 g.drawImage(previewCache.get(key),0,0,c.width,c.height)
}
function commandBar(){
 return `<canvas id="field" aria-label="Battlefield"></canvas>
 <div id="status"><button data-c="home" class="bhome" title="Centre on your core (Space)">${brand}</button>
 ${[['credits','balance','Credits'],['power','grid','Power used / available'],['units','cap','Units / capacity'],['spire','spires','Held spires']].map(([ic,k,l])=>`<div title="${l}">${icon(ic,18)}<span id="${k}"></span></div>`).join('')}
 <div class="spacer"></div><button id="guide" data-a="manual:controls" title="Controls and field manual" aria-label="Controls">?</button><button data-c="tempo" id="tempo" title="Solo speed">1×</button><div id="clock"></div><button data-c="pause" aria-label="Match menu" title="Match menu (P)">${icon('menu')}</button></div>
 <aside id="rail"><div id="mapHead"><span id="mapName"></span><span id="netStatus"></span></div><canvas width="432" height="310" id="map" aria-label="Tactical map" title="Drag to pan · Right-click to order · Shift adds waypoints"></canvas>
 <div id="foes"></div><div id="tabs"><button title="Structures (B)" data-c="tab:0">Build</button><button title="Tier I and shared units (U)" data-c="tab:1">Units</button><button title="Faction arsenal (T)" data-c="tab:2">Tier II</button></div><div id="catalog"></div>
 <button data-c="ability" id="ability"></button></aside>
 <div id="mapControls"><button data-c="army" aria-label="Select army" title="Select army (F)">${icon("units",17)}</button><button data-c="home" title="Command Core">${icon('base',17)}</button><button data-c="in" title="Zoom in">${icon('plus',17)}</button><button data-c="out" title="Zoom out">${icon('minus',17)}</button>${areaButton}</div>
 <div role="status" id="selectionStatus" class="commandReader"></div><div role="alert" id="threatStatus" class="commandReader"></div>
 <div role="status" id="openingStatus" class="commandReader"></div><div role="status" id="squadStatus86" class="commandReader"></div>
 <button id="cinema" data-c="camera" title="Cinematic view · follows your selection (C)" aria-label="Cinematic view" aria-pressed="false"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="13" height="14" rx="2"/><path d="m15 10 7-4v12l-7-4"/></svg><span>Commands</span></button>
 <div id="shot" hidden></div><div id="groups" aria-label="Quick selection"></div>
 <div id="performance" hidden></div><button id="retryPosition" data-a="retry" hidden>Retry position</button><div id="syncNotice" hidden></div><button id="alarmJump" data-c="alarm" hidden title="Go to the last attack (G)">${icon('aim',17)}<span id="alarmText"></span><kbd>G</kbd></button><div id="tips"></div><div id="alerts"></div><div id="selection" hidden></div><div id="mode" hidden></div><div id="help" hidden></div>${controlHTML()}${ordersPanel}`
}
// A second monitor can change DPR without changing the CSS viewport.
function onDprChange(b){
 if(!globalThis.matchMedia)return
 const mq=matchMedia('(resolution: '+(globalThis.devicePixelRatio||1)+'dppx)')
 mq.addEventListener?.('change',()=>{b.size();onDprChange(b)},{once:true,signal:b.ctrl.signal})
}
export class Battle{
 constructor(s,p,prefs,net,callbacks,saved){
  this.side=worldSize(s.map);this.fogScale=this.side===240?3:6
  this.touchInput=controlScheme()==='touch'
  Object.assign(this,{s,p,prefs,net,callbacks,selected:[],groups:saved?.groups||{},pressed:new Set(),input:[],acc:0,speed:1,tab:0,mode:'',mouse:null,drag:null,hover:null,shake:0,hot:0,alerts:[],pulses:[],fx:new Effects(),touches:new Map(),last:performance.now(),t:0,prior:new Map(),nextAlarm:0,explored:saved?.explored||[],fog:layer(this.side*this.fogScale,this.side*this.fogScale),history:layer(this.side*this.fogScale,this.side*this.fogScale),prevSig:'',blocked:false})
  const a=s.starts[p],coast=wetMap(s.map)
  this.cam=saved?.cam||(s.map===10?{x:a.x,y:a.y-1.1,z:1}:{x:a.x+(this.side/2-a.x)*(coast?.115:.057),y:a.y+(this.side/2-a.y)*(coast?.18:.085),z:1})
  const palette=teamColors(s.players)
  this.col=seat=>palette[seat]||'#ffda71'
  this.me=s.players[p];this.color=this.col(p)
  this.review=saved?.review||null
  this.practice=net||this.review?null:saved?.practice
  if(!net&&!this.review&&!this.practice&&Array.isArray(saved?.pending))
   this.input=saved.pending.filter(cmd=>cmd?.p===p)
  this.assist=!!(s.astra&&!this.review&&(net||saved?.opts?.afterAction||!saved||s.series>=6))
  this.tape=saved?.tape||{origin:null,orders:{},clashes:[]}
  observe59(s,this)
  $('game').classList.remove('reviewing','cinema','drill','film59')
  this.tech=techMask(s,p);this.roster=roster(s,p)
  this.reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if(s.series>=9&&s.campaign?.format==='standard'&&s.initiative>=2)warm58()
  this.cameraMode=false;this.introInterrupted=!!saved
  this.terrain=terrain(s)
  this.brains=saved?.brains||[{},{},{}]
  this.known=null;this.synced=!net
  if(this.shroud)this.intel=saved?.intel||{ore:{},spires:{},bridges:{}}
  this.lastAlert=null;this.mapAlarmUntil=0
  $('game').innerHTML=commandBar()
  $('game').style.setProperty('--team',this.color)
  $('tempo').hidden=!!net;this.cv=$('field');this.c=this.cv.getContext('2d',{alpha:false});this.mc=$('map').getContext('2d')
  $('mapName').textContent=MAPS[s.map].name
  this.ctrl=new AbortController()
  sprites.warmSprites?.(this.color,this.ctrl.signal,this.prefs?.quality||"auto")
  $('performance').hidden=!prefs.meter
  if(!this.practice)this.lesson=lesson(this)
  this.size();if(!saved){this.cam.z=clamp(Math.min(this.w/(coast?1100:1060),this.h/(coast?690:645)),this.touchInput?.76:.53,1.3);this.zoom(1)}
  installArsenal(this,paintIcon)
  installMission(this)
  if(this.dispatchUI)$('mapName').textContent=project(this).name
  this.listeners();this.catalog(!this.review&&!s.pioneer&&s.map>=3&&s.tick===0?2:0);this.fogUpdate(true);this.hud(true)
  this.watchCanvases()
  if(this.review)this.setupReview(saved.rescue)
  onDprChange(this)
  this.last=performance.now()
  this.animate=()=>{
   if(this.done)return
   clearTimeout(this.watchdog)
   this.frame(performance.now(),true)
   if(!this.done)this.raf=requestAnimationFrame(this.animate)
  }
  // Some remote displays throttle frame callbacks while the tab is visible.
  // Keep the game and input responsive until regular animation resumes.
  this.pump=()=>{
   if(this.done||document.hidden)return
   this.frame(performance.now(),false)
  }
  this.raf=requestAnimationFrame(this.animate)
 }
 setupReview(rescue=false){
  const tape=this.review
  this.speed=1;this.reviewPaused=false;this.checkpoints=new Map([[this.s.tick,structuredClone(this.s)]])
  $('game').classList.add('reviewing')
  $('tempo').textContent='1×';$('tempo').title='Replay speed'
  const panel=document.createElement('section');panel.id='reviewControls'
  panel.innerHTML=`<strong>War room</strong><div class="reviewSeats">${this.s.players.map((v,i)=>`<button data-c="view:${i}" style="--side:${this.col(i)}">${mark(v.faction,24)}<div>${esc(v.name)}<small id="intel${i}"></small></div></button>`).join('')}</div>
   <div class="reviewTime"><button data-c="toggle" id="toggle" title="Play or pause">${icon('pause',16)}</button><span id="stamp"></span></div>
   <input type="range" min="${this.s.tick}" max="${tape.end}" value="${this.s.tick}" id="seek" aria-label="Replay time" step="1">
   ${(this.s.map===9||this.s.series>=8)&&tape.clashes.length?'<button data-c="broadcast" id="broadcast" title="Follow battles automatically. Pan to release the camera."></button>':''}
   <button data-c="engagement"  id="engagement">${icon('aim',16)} Next clash</button>
   <button data-c="take" id="take" class="primary">${icon('play',16)} Take command</button>
   <button data-c="finishReview">Main menu</button>`
  $('rail').appendChild(panel)
  let range=$('seek')
  range.addEventListener('input',()=>{this.scrubbing=true;this.reviewPaused=true;$('stamp').textContent=time(+range.value)+' / '+time(tape.end)})
  range.addEventListener('change',()=>{this.scrubbing=false;this.seekTo(+range.value)})
  this.reviewSide(this.p,false)
  let first=tape.clashes[0]
  if(rescue){this.reviewPaused=true;this.seekTo(tape.rescue.tick,this.s.starts[tape.rescue.seat])}
  else if(first&&this.s.map!==9&&!tape.history61&&!tape.oren59&&!tape.iltani60&&!tape.landing58)this.seekTo(Math.max(this.s.tick,first.tick-34),first)
  if(tape.landing58){
   this.reviewPaused=true
   this.cam.z=clamp(Math.min(this.w/580,this.h/680),.52,1.48)
   this.focus({x:119.8,y:198.6},true)
  }
  if($('broadcast'))this.setBroadcast(this.s.map===9&&!rescue&&!this.reduced)
  setup59(this)
 }
 setBroadcast(on){
  this.broadcast=on;this.shot=null;this.snap59=on
  const btn=$('broadcast')
  if(!btn)return
  btn.setAttribute('aria-pressed',String(on))
  btn.innerHTML=icon('aim',15)+(on?'Following battles':'Follow battles')
 }
 broadcastFrame(dt){
  if(direct59(this,dt))return
  const s=this.s,stamp=s.tick
  // The replay's shot list comes from real concentrations of fire, captures
  // and collapses. Hard cuts preserve scale when the action crosses the sea.
  const lead=Math.min(40,14*this.speed)
  const shot=this.review.clashes.findLast(a=>a.tick<=stamp+lead)
  if(!shot||this.seekTick!=null||this.scrubbing)return
  const z=clamp(Math.min(this.w/975,this.h/560),.61,1.42)
  if(this.shot!==shot){
   this.shot=shot
   const d=Math.hypot(this.cam.x-shot.x,this.cam.y-shot.y)
   if(d>7||this.reduced||this.reviewPaused){this.cam.x=shot.x;this.cam.y=shot.y;this.cam.z=z*.93}
  }
  if(this.reviewPaused||this.reduced)return
  const ease=1-Math.exp(-dt*3)
  this.cam.x+=(shot.x-this.cam.x)*ease
  this.cam.y+=(shot.y-this.cam.y)*ease
  this.cam.z+=(z*(1+.06*clamp((stamp-shot.tick)/90,0,1))-this.cam.z)*(1-Math.exp(-dt*.52))
 }
 reviewSide(i,centre=true){
  this.p=i;this.me=this.s.players[i];this.color=this.col(i);this.selected=[]
  $('game').style.setProperty('--team',this.color)
  if(centre)this.focus(this.s.starts[i])
  document.querySelectorAll('.reviewSeats button').forEach((b,j)=>b.classList.toggle('chosen',j===i))
  this.lastNames=null;this.lastPower=null;this.hud()
 }
 seekTo(tick,focus=null){
  // Close the takeover window immediately, even before the next HUD frame.
  const take=$('take')
  if(take)take.disabled=true
  this.clip57=this.review.anchor61||null;this.pair57=null;this.snap59=true
  this.seekTick=Math.max(this.review.origin?.tick||0,Math.min(tick,this.review.end))
  let point=this.review.origin?.tick||0
  for(let k of this.checkpoints.keys())if(k>point&&k<=this.seekTick)point=k
  if(this.s.tick>this.seekTick||this.s.tick<point)this.s=structuredClone(this.checkpoints.get(point))
  this.selected=[];this.fx=new Effects();this.pulses=[];this.alerts=[];this.alertUI()
  this.me=this.s.players[this.p];this.prior.clear();this.known=null;this.prevMap=null;this.acc=0;this.nextHud=0
  if(focus)this.focus(focus,true)
 }
 reviewHUD(){
  const s=this.s,r=this.review
  if(!r||!$('stamp'))return
  for(let i=0;i<3;i++){
   const pl=s.players[i]
   if(!r.history61&&!r.oren59&&!r.iltani60)$('intel'+i).textContent=pl.dead?'Eliminated':pcost(pl.money)+' cr · '+pl.units+' units'
  }
  if(!this.scrubbing){
   $('stamp').textContent=time(s.tick)+' / '+time(r.end)
   $('seek').value=this.seekTick??s.tick
  }
  const paused=this.reviewPaused||s.tick>=r.end||s.winner!==null
  if(paused!==this.wasPaused){
   this.wasPaused=paused
   $('toggle').innerHTML=icon(paused?'play':'pause',16)
   $('toggle').setAttribute('aria-label',paused?'Play replay':'Pause replay')
  }
  $('take').disabled=this.me.dead||s.winner!==null||this.seekTick!=null||this.scrubbing
  $('engagement').disabled=!r.clashes.length
  const note=this.clip57
  const caption=caption59(this)||(note&&r.p===this.p&&s.tick>=note.tick-50&&s.tick<note.tick+55?note.actor+' · '+note.title:'')
  // A historical warning can otherwise hide the director's caption.
  if(caption||this.seekTick!=null){$('alarmJump').hidden=true;const warning=$('astraWarning');if(warning)warning.hidden=true}
  $('tips').textContent=this.seekTick!=null?'Finding position…':caption?caption:r.rescue?.seat===this.p&&r.rescue.tick===s.tick&&this.reviewPaused?'Last stand  /  Save '+this.me.name+'  ·  Select Take command':s.winner!==null?(s.winner<0?'Stalemate':s.players[s.winner].name+' won. Rewind to take command.'):replayStory55(this)||'Replay  /  '+$('mapName').textContent
  $('netStatus').textContent='Replay'
 }
 reviewAction(key,k){
  if(key==='path61')change61(this,+k)
  else if(key==='side61')swap61(this)
  else if(key==='plan59')branch59(this,k)
  else if(key==='clean59')clean59(this)
  else if(key==='view')this.reviewSide(+k)
  else if(key==='broadcast'){this.setBroadcast(!this.broadcast)}
  else if(key==='finishReview')this.callbacks.exit()
  else if(key==='take'&&!$('take').disabled){this.reviewPaused=true;this.callbacks.take()}
  else if(key==='toggle'){
   if(this.s.tick>=this.review.end||this.s.winner!==null){this.seekTo(0);this.reviewPaused=false}
   else this.reviewPaused=!this.reviewPaused
  }
  else if(key==='engagement'){
   if(this.review.history61||this.review.oren59||this.review.iltani60||this.review.landing58){
    // A branch change can still be replaying earlier ticks. Advance
    // from the requested moment shown on the scrubber, even on rapid taps.
    const at=this.seekTick??this.s.tick
    const a=this.review.clashes.find(o=>o.tick>at)||this.review.origin
    this.reviewPaused=true;this.seekTo(a.tick)
    if(!this.reduced)this.setBroadcast(true)
    else if(!this.review.iltani60&&!this.review.history61)this.focus(this.review.oren59?(a.tick>=3631?{x:14.6,y:37.3}:{x:27,y:44}):{x:120,y:190},true)
    return true
   }
   const a=this.review.clashes.find(o=>o.tick>this.s.tick+45)||this.review.clashes[0]
   if(a){this.seekTo(a.tick-25,a);this.reviewPaused=false}
  }
  else if(key==='pause'){this.reviewPaused=true;this.callbacks.pause()}
  else return false
  return true
 }
 dispose(){this.portraitObserver?.disconnect();this.done=true;this.cancelGesture();this.observer?.disconnect();clearTimeout(this.watchdog);clearTimeout(this.inspectTimer);this.ctrl.abort();cancelAnimationFrame(this.raf);$('game').replaceChildren();tension(0)}
 inputMode(touch){
  if(this.touchInput===touch||this.done)return
  this.cancelGesture()
  this.touchInput=touch;this.route=false
  // A change of pointer can arrive on the button that is being pressed.
  // Keep that node in place through pointerup so the first click still works.
  const route=$('selection').querySelector?.('[data-c="route"]')
  if(route){route.classList.remove('on');route.setAttribute('aria-pressed','false')}
  this.lastPower=undefined
  this.lesson?.reset(this.prefs.hints,true)
  if(this.mode&&this.mode!=='build')this.setMode(this.mode)
  this.size();this.hud()
 }
 cancelGesture(){
  clearTimeout(this.boxTimer);clearTimeout(this.inspectTimer)
  if(this.mode==='area')this.setMode('')
  this.touches.clear();this.pressed.clear();this.arrowOrders?.clear();this.multi=false
  this.chord=this.drag=this.pinch=this.mouse=this.hover=this.lastID=this.inspecting=null
  this.resetAux?.();this.cancelChart?.()
 }
 size(){
  const r=this.cv.getBoundingClientRect(),ratio=globalThis.devicePixelRatio||1
  if(!r.width||!r.height)return
  // Stable resolution per viewport. Never change density because a fight got busy.
  const cap=Math.max(1.6,Math.sqrt(3200000/(r.width*r.height)))
  const scale=Math.min(ratio,cap)
  const width=Math.round(r.width*scale),height=Math.round(r.height*scale)
  if(this.w===r.width&&this.h===r.height&&this.cv.width===width&&this.cv.height===height)return
  this.cancelGesture()
  this.w=r.width;this.h=r.height;this.dpr=width/r.width;this.scaleY=height/r.height
  if(this.cv.width!==width)this.cv.width=width
  if(this.cv.height!==height)this.cv.height=height
  this.prevMap=null
  this.camLimit()
  this.needsPaint=true
 }
 camLimit(){
  const c=this.cam,mx=Math.min(this.side/2,this.w/2/c.z/X),my=Math.min(this.side/2,this.h/2/c.z/Y)
  c.x=clamp(c.x,mx,this.side-mx);c.y=clamp(c.y,my,this.side-my)
 }
 world(m){return {x:(m.x-this.w/2)/this.cam.z/X+this.cam.x,y:(m.y-this.h/2)/this.cam.z/Y+this.cam.y}}
 screen(o){return {x:(o.x-this.cam.x)*X*this.cam.z+this.w/2,y:(o.y-this.cam.y)*Y*this.cam.z+this.h/2}}
 zoom(f,m){let a=m&&this.world(m);if(f!==1){this.autoZoom=false;if(this.broadcast)this.setBroadcast(false)}
  const fit=Math.max(this.side===240?.10:this.side===120?.18:.26,this.w/(X*this.side),this.h/(Y*this.side))
  // Until the uplink comes online the field camera remains a local view.
  const min=this.mapLocked?Math.max(fit,.42,Math.min(1.25,fit*1.86)):fit
  this.cam.z=clamp(this.cam.z*f,min,this.cameraMode||this.clean59?3.1:2.25)
  if(m){let b=this.world(m);this.cam.x+=a.x-b.x;this.cam.y+=a.y-b.y}this.camLimit()}
 focus(e,scripted=false){if(e){if(this.broadcast&&!scripted)this.setBroadcast(false);this.cam.x=e.x;this.cam.y=e.y;this.camLimit()}}
 // On a narrow screen the selection and movement palette can occupy
 // nearly half the map. Measure only on a deliberate tap. Respect the
 // normal uplink zoom limit and never replace an escort's pending order.
 focusSignal(a){
  const pickup=a.kind==='pickup'
  if(!pickup)this.select([a.at])
  const field=this.cv.getBoundingClientRect()
  let top=0,bottom=this.h,right=this.w
  for(const id of ['missionStrip','alarmJump','groups','selection','mode','mapControls']){
   const r=$(id)?.getBoundingClientRect()
   if(!r?.width||!r.height)continue
   if(id==='mapControls')right=Math.min(right,r.left-field.left)
   else if(id==='missionStrip'||id==='alarmJump')top=Math.max(top,r.bottom-field.top)
   else bottom=Math.min(bottom,r.top-field.top)
  }
  if(bottom-top<80){top=0;bottom=this.h}
  if(right<this.w*.6)right=this.w
  if(pickup)this.zoom(Math.min(1,(right-16)/(10*X*this.cam.z),(bottom-top-12)/(10*Y*this.cam.z)))
  const {x,y}=a.at
  this.focus({x:x+(this.w-right)/(2*X*this.cam.z),y:y+(this.h-bottom-top)/(2*Y*this.cam.z)})
  this.pulse({x,y},this.color)
 }
 own(){return this.s.entities.filter(e=>e.p===this.p)}
 get shroud(){return !!this.s.horizon&&!this.review&&!this.me.dead&&this.s.winner===null}
 get mapLocked(){return this.shroud&&!sim.satelliteOnline(this.s,this.p)}
 linkIssue(){
  if(!this.mapLocked)return ''
  let building=false
  for(const e of this.s.entities)if(e.p===this.p&&e.type==='satellite'&&e.hp>0){
   if(e.build===1)return 'Restore power to the Satellite'
   building=true
  }
  if(building)return 'Satellite under construction'
  // Follow the current facilities. Advanced starts with Radar online.
  let next=this.s.map===10&&this.nextFacility||'satellite',need
  while((need=sim.missing(this.s,this.p,next)))next=need
  if(this.s.entities.some(e=>e.p===this.p&&e.type===next&&e.hp>0&&e.build<1))return D[next].name+' under construction'
  return next==='satellite'?'Build a Satellite · 20 power':'Build '+D[next].name+' first'
 }
 exploredAt(a){
  if(!this.shroud)return true
  const x=Math.floor(a.x),y=Math.floor(a.y)
  return x>=0&&y>=0&&x<this.side&&y<this.side&&!!this.explored[y*this.side+x]
 }
 // A scouting order may enter the dark. Do not give the destination's
 // surface, bridge connections or unobserved objects away in advance.
 canInspect(a){return !this.shroud||visible(this.s,this.p,a.x,a.y)}
 knowsBase(i){
  if(this.shroud)return i===this.p||!!(this.me.cores&(1<<i))
  if(i===this.p||this.review||this.me.dead||this.s.winner!==null||this.s.map!==10)return true
  if(this.s.frontier)return !!(this.me.cores&(1<<i))
  const base=this.s.starts[i]
  return !!this.explored?.[Math.floor(base.y)*this.side+Math.floor(base.x)]
 }
 charted(o){
  if(this.shroud)return !!(o.seen&(1<<this.p))
  return !this.s.frontier||this.review||this.me.dead||this.s.winner!==null||!!(o.seen&(1<<this.p))
 }
 knownAmount(o){return this.intel.ore[this.oreIndex.get(o)]??o.max}
 oreVisible(o){
  if(!this.charted(o))return false
  if(this.shroud)return this.knownAmount(o)>0
  return o.amount>0||this.s.map===10&&!this.review&&!visible(this.s,this.p,o.x,o.y)
 }
 observed(eyes){
  const list=[]
  this.pits57=this.s.craters57?.filter(a=>this.review||visible(this.s,this.p,a.x,a.y))
  const survey=a=>this.review||this.me.dead||this.s.winner!==null||
   (eyes?eyes.some(e=>(e.x-a.x)**2+(e.y-a.y)**2<=e.r*e.r):visible(this.s,this.p,a.x,a.y))
  this.ruins58=this.s.ruins58?.filter(survey)
  this.haze58=this.s.haze58?.filter(survey)
  this.falls61=this.s.falls61?.filter(a=>survey(a)&&(a.kind!=='slab'||survey({x:a.ox,y:a.oy})))
  if(this.s.initiative>=2&&!this.s.ruins58)this.wrecks86=this.s.wrecks86?.filter(w=>w.until>this.s.tick&&(this.review||visible(this.s,this.p,w.x,w.y)))
  for(const unit of this.s.entities){
   // Only reject actors outside every current sight box. Detection still
   // decides circles, stealth and visibility. No box survives this update.
   let nearby=!eyes||unit.p===this.p
   if(!nearby)for(const eye of eyes){
    if(Math.abs(unit.x-eye.x)<=eye.r&&Math.abs(unit.y-eye.y)<=eye.r){nearby=true;break}
   }
   if(nearby&&this.know(unit))list.push(unit)
   else if(unit.type==='spire'){
    if(!this.shroud)list.push({...unit,p:-1,capture:0,captureP:-1})
    else if(this.intel.spires[unit.id])list.push({id:unit.id,x:unit.x,y:unit.y,type:'spire',p:-1,memory:true})
   }
  }
  return list
 }
 know(e){
  if(this.review||e.p===this.p||e.type==='spire'&&!this.shroud&&this.s.map!==10||this.me.dead||this.s.winner!==null)return true
  return sim.detected(this.s,this.p,e)
 }
 find(pt){
  let found=null,best=1.1,bridge=null
  const blend=1-smooth((this.t-(this.blendAt??-1))*10*this.speed)
  for(let e of this.known||this.s.entities.filter(a=>this.know(a))){
   if(e.memory)continue
   if(e.type==='bridge'){
    const b=bridgesFor(this.s.map)[e.bridgeIndex]
    if(b){
     let dx=pt.x-b.x,dy=pt.y-b.y,cs=Math.cos(b.a),sn=Math.sin(b.a)
     if(Math.abs(dx*cs+dy*sn)<=b.length/2&&Math.abs(dy*cs-dx*sn)<=b.width/2)bridge=e
    }
    continue
   }
   const old=this.prior.get(e.id)
   const [w,a,b]=itemBounds(e.type),dx=(pt.x-e.x-(old?(old.x-e.x)*blend:0))*X,dy=(pt.y-e.y-(old?(old.y-e.y)*blend:0))*Y
   const min=(this.touchInput?22:13)/this.cam.z
   const d=(dx/Math.max(w*.91,min))**2+((dy+(a-b)*.43)/Math.max((a+b)*.51,min))**2
   if(!this.cameraMode&&!this.mode&&this.markedInfantry?.has(e)&&!e.embarked&&e.hp>0){
    const score=markerScore(dx,dy,this.cam.z,this.touchInput)-1
    if(score<0&&score<best){best=score;found=e}
   }
   if(d<best){best=d;found=e}
  }
  return found||bridge
 }
 listeners(){
  const on=(a,k,f,opts)=>a.addEventListener(k,f,{...opts,signal:this.ctrl.signal}),cv=this.cv
  on(window,'resize',()=>this.size())
  on(window,'pageshow',()=>{this.last=performance.now();this.size()})
  if(typeof ResizeObserver==='function'){
   this.observer=new ResizeObserver(()=>{if(!this.done)this.size()})
   this.observer.observe(cv)
  }
  if($('game').querySelector)installHelp(this,on)
  on(window,'rift-art-ready',({sheetIndex})=>{
   for(const k of this.roster[this.tab]){
    if(!matchesSheet(k,sheetIndex))continue
    const cv=$('buy-'+k)?.querySelector('canvas')
    if(cv)paintIcon(cv,k,this.color)
   }
   this.prevSig='';this.selectionHUD()
  })
  const interrupt=e=>{
   this.introInterrupted=true
   if(e.type==='pointerdown'&&!e.target.closest?.('#tempo,#speedMenu'))$('speedMenu').hidden=true
  }
  on($('game'),'pointerdown',interrupt);on($('game'),'wheel',interrupt)
  on(window,'blur',()=>{this.cancelGesture();if(!this.net&&!this.blocked&&this.s.winner===null)this.pause()})
  on(window,'keydown',e=>menuKey(this,e),{capture:true})
  on(window,'keydown',e=>this.key(e));on(window,'keyup',e=>{const k=e.key.toLowerCase();this.pressed.delete(k);this.arrowOrders?.delete(k)})
  on($('game'),'contextmenu',e=>e.preventDefault())
  on($('groups'),'contextmenu',e=>{
   const button=e.target.closest('[data-c^="recall:"]')
   if(button&&!this.blocked&&e.button===2)this.assign(button.dataset.c.split(':')[1],[])
  })
  on($('game'),'click',e=>{
   const b=e.target.closest('[data-c]')
   if(this.inspecting===b&&b)return
   if(b&&!this.blocked)this.action(b.dataset.c,e.shiftKey)
  })
  on($('catalog'),'contextmenu',e=>{const a=e.target.closest('[id^="buy-"]');if(a&&!this.touchInput&&e.button===2)this.dropQueue(a.dataset.c.split(':')[1])})
  on($('catalog'),'pointerover',e=>{
   if(e.pointerType!=='mouse')return
   const a=e.target.closest('[id^="buy-"]')
   if(a)this.tip(a.dataset.c.split(':')[1],a)
   else $('help').hidden=true
  })
  on($('catalog'),'focusin',e=>{
   const a=e.target.closest('[id^="buy-"]')
   if(a&&!this.touchInput&&a.matches(':focus-visible'))this.tip(a.dataset.c.split(':')[1],a)
  })
  on($('catalog'),'focusout',()=>{$('help').hidden=true})
  const powerInfo=()=>{let f=FACTIONS[this.me.faction];this.info(f.ability||'Command power',f.abilityDesc||'Requires radar.',sim.powerReason?.(this.s,this.p)||'Ready',$('ability'))}
  on($('ability'),'pointerenter',e=>{if(e.pointerType==='mouse')powerInfo()})
  for(const area of [$('catalog'),$('ability')])on(area,'pointerleave',e=>{if(e.pointerType==='mouse')$('help').hidden=true})
  // A long touch reveals the same production card as a hover, without buying.
  // Cancel the hold if a finger begins scrolling the roster.
  let holding=null
  const stopHold=()=>{clearTimeout(this.inspectTimer);holding=null}
  on($('game'),'pointerdown',e=>{
   stopHold();this.inspecting=null
   if(!direct(e))return
   $('help').hidden=true
   const tile=e.target.closest('#catalog [id^="buy-"], #ability, #groups .squad[data-c^="recall:"]')
   if(!tile||this.blocked)return
   holding=e
   this.inspectTimer=setTimeout(()=>{
    if(this.blocked||!tile.isConnected)return
    this.inspecting=tile
    if(tile.classList.contains('squad')){this.assign(tile.dataset.c.split(':')[1],[]);feedback(this,16)}
    else if(tile.id==='ability')powerInfo()
    else this.tip(tile.dataset.c.split(':')[1],tile)
   },420)
  })
  on($('game'),'pointermove',e=>{if(holding&&Math.hypot(e.clientX-holding.clientX,e.clientY-holding.clientY)>8)stopHold()})
  for(const type of ['pointerup','pointercancel'])on($('game'),type,()=>{
   stopHold()
   if(this.inspecting)this.inspectTimer=setTimeout(()=>{if(!this.done)$('help').hidden=true;this.inspecting=null},2400)
  })
  const pos=e=>{let b=cv.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}}
  on(cv,'wheel',e=>{
   e.preventDefault()
   if(this.blocked||this.drag||this.touches.size)return
   const lines=e.deltaMode===1?16:e.deltaMode===2?this.h:1
   this.mouse=pos(e)
   this.zoom(Math.exp(-clamp(e.deltaY*lines,-150,150)*.0016),this.mouse)
  },{passive:false})
  const fingers=()=>{
   const [a,b]=this.touches.values()
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  on(cv,'pointerdown',e=>{
   if(this.clean59){clean59(this);return}
   if(this.blocked||e.button>2)return
   if(document.activeElement?.closest?.('#game button,#game input'))document.activeElement.blur()
   if(e.button===1)e.preventDefault()
   cv.setPointerCapture(e.pointerId)
   const m=pos(e),pt=this.world(m),touch=direct(e)
   if(touch){
    this.touchInput=true
    chordDown(this,e,m)
    this.touches.set(e.pointerId,m)
    if(this.touches.size>1||this.multi){
     this.multi=true;this.lastID=null;clearTimeout(this.boxTimer)
     if(this.mode==='area')this.setMode('')
     this.drag=this.mouse=null;this.pinch=this.touches.size===2?fingers():null
     return
    }
   }
   this.mouse=m
   if(e.button===2){
    this.lastID=null
    if(this.cameraMode||this.review)return
    if(this.opening?.act)this.opening.act('cancel')
    else if(this.mode)this.setMode('')
    else this.order(pt,'',e.shiftKey)
    return
   }
   const d=this.drag={...m,last:m,pt,touch,pan:this.cameraMode||e.button===1||e.altKey||touch,mid:e.button===1||e.altKey,id:e.pointerId,shift:e.shiftKey,ctrl:e.ctrlKey||e.metaKey}
   this.opening?.down?.(d)
   if(this.mode==='area'&&!d.mid)startArea(d)
   else if(touch&&!this.cameraMode&&(!this.mode||this.mode==='build'&&this.blue==='wall')){
    this.boxTimer=setTimeout(()=>{
     if(this.drag!==d||d.moved||this.touches.size!==1||this.blocked)return
     d.pan=false;d.held=true;this.lastID=null;feedback(this,16)
     if(!this.mode)startArea(d)
    },350)
   }
  })
  on(cv,'pointermove',e=>{
   if(this.blocked)return
   const m=pos(e),d=this.drag
   if(direct(e)){
    if(!this.touches.has(e.pointerId))return
    chordMove(this,e,m)
    this.touches.set(e.pointerId,m)
    if(this.multi){
     if(this.touches.size===2&&!this.chord?.triple){
      const a=this.pinch,p=this.pinch=fingers()
      if(a){
       if(this.cameraMode&&this.trackId)this.track(null)
       this.zoom(p.span/a.span,a)
       this.cam.x-=(p.x-a.x)/X/this.cam.z;this.cam.y-=(p.y-a.y)/Y/this.cam.z
       this.camLimit()
      }
     }
     return
    }
   }
   this.mouse=m
   if(d?.path&&e.pointerId===d.id)traceArea(d,m)
   if(d&&e.pointerId===d.id&&d.pan){
    if(!d.moved&&Math.hypot(m.x-d.x,m.y-d.y)<=(d.touch?9:6))return
    d.moved=true;clearTimeout(this.boxTimer);this.lastID=null
    if(this.cameraMode&&this.trackId)this.track(null)
    this.cam.x-=(m.x-d.last.x)/X/this.cam.z;this.cam.y-=(m.y-d.last.y)/Y/this.cam.z;d.last=m
    this.camLimit()
   }
  })
  for(const name of ['pointercancel','lostpointercapture'])on(cv,name,e=>{
   if(this.touches.has(e.pointerId)||this.drag?.id===e.pointerId)this.cancelGesture()
  })
  on(cv,'pointerleave',()=>{if(!this.drag)this.mouse=null})
  on(cv,'pointerup',e=>{
   clearTimeout(this.boxTimer)
   const open=direct(e)&&chordUp(this,e,pos(e))
   this.touches.delete(e.pointerId)
   if(this.multi){
    if(open){showOrders(this);return}
    if(this.touches.size===0)this.multi=false
    this.pinch=null;this.mouse=null;return
   }
   let d=this.drag;if(!d||e.pointerId!==d.id)return
   this.drag=null
   let m=pos(e),pt=this.world(m),moved=d.moved||Math.hypot(d.x-m.x,d.y-m.y)>(d.touch?9:6)
   if(d.touch)this.mouse=null
   if(this.blocked||d.mid||d.pan&&moved)return
   if(this.opening){this.opening.point?.(d,pt,moved);return}
   if(this.cameraMode){this.track(this.find(pt));return}
   if(d.path&&(moved||this.mode==='area')){
    d.moved=!!moved
    if(!this.mode||this.mode==='area')commitArea(this,d,m)
    return
   }
   if(!moved){
    if(d.held&&!this.mode){const u=this.find(pt);if(u)this.select([u]);return}
    this.click(pt,d.shift,d.ctrl,d.touch);return
   }
   if(this.mode==='build'&&this.blue==='wall'&&(!d.touch||d.held)){
    if(d.touch){this.proposed=pt;this.wallStart=d.pt;feedback(this,9)}
    else this.layWall(d.pt,pt,d.shift)
    return
   }
   this.lastID=null
   if(this.mode)return
   this.select(this.marquee(d,m),d.shift)
  })
  const mini=$('map')
  const miniAction=e=>{
   if(this.mapLocked)return
   const b=mini.getBoundingClientRect(),pt={x:clamp((e.clientX-b.left)*this.side/b.width,0,this.side),y:clamp((e.clientY-b.top)*this.side/b.height,0,this.side)}
   if(e.button===2&&this.mode){this.setMode('');return}
   if(!this.review&&(e.button===2||['attack','move','rally','ability','waypoints','defend','hold','late','silent61','cover61'].includes(this.mode))){
    this.order(pt,this.mode,e.shiftKey,true)
   }else this.focus(pt)
  }
  let scouting=false,pendingMap=null
  this.resetAux=()=>{stopHold();scouting=false;pendingMap=null;$('help').hidden=true;$('speedMenu').hidden=true}
  on(mini,'pointerdown',e=>{
   if(this.blocked)return
   if(this.mapLocked){this.notify(this.linkIssue(),'#efb16a');return}
   scouting=e.button===0&&!['attack','move','rally','ability','waypoints','defend','hold','late','silent61','cover61'].includes(this.mode)
   mini.setPointerCapture(e.pointerId)
   if(direct(e)&&!scouting)pendingMap=e.pointerId
   else miniAction(e)
  })
  on(mini,'pointermove',e=>{if(scouting&&e.buttons===1&&!this.blocked)miniAction(e)})
  on(mini,'pointerup',e=>{
   if(pendingMap===e.pointerId&&!this.blocked)miniAction(e)
   pendingMap=null;scouting=false
  })
  for(const type of ['pointercancel','lostpointercapture'])on(mini,type,()=>{scouting=false;pendingMap=null})
 }
 pause(){closeOrders(this);this.cancelGesture();$('help').hidden=true;this.callbacks.pause()}
 // Keep movement in the same command stream as clicks, including replays
 // and network games. Hold to keep moving, with a bounded order cadence.
 arrowStep(){
  const keys=this.arrowOrders
  if(!keys?.size||this.blocked||this.chartOpen||this.review||this.cameraMode||this.mode||this.me.dead){keys?.clear();return}
  const selected=this.selected.filter(e=>e.p===this.p&&!D[e.type].building&&e.hp>0)
  if(!selected.length){keys.clear();return}
  this.arrowNext=this.t+.32
  const dx=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'))
  const dy=Number(keys.has('arrowdown'))-Number(keys.has('arrowup'))
  if(!dx&&!dy)return
  const span=Math.max(2.6,Math.min(7,Math.sqrt(selected.length)*1.4))/Math.hypot(dx,dy)
  const x=selected.reduce((a,e)=>a+e.x,0)/selected.length
  const y=selected.reduce((a,e)=>a+e.y,0)/selected.length
  const at={x:clamp(x+span*dx,.7,this.side-.7),y:clamp(y+span*dy,.7,this.side-.7)}
  this.order(at,'move',false,'keys')
 }
 key(e){
  if(this.blocked||!this.review&&this.s.winner!==null)return
  const k=e.key.toLowerCase()
  if(this.opening?.key?.(e))return
  if(k==='escape'&&(this.mode==='area'||this.drag?.path)){this.cancelGesture();return}
  if(e.defaultPrevented||e.target?.closest?.('input,select,textarea,[contenteditable=true]')||
     k===' '&&e.target?.closest?.('button'))return
  const mod=e.ctrlKey||e.metaKey||e.altKey&&/^[1-9]$/.test(k)
  if(mod&&!/^[1-9]$/.test(k))return
  if(e.code==='Space'||/^(arrow|[1-9]$)/.test(k))e.preventDefault()
  this.introInterrupted=true
  if(e.repeat)return
  if(k==='y'&&this.arsenal&&!e.altKey){setResearch(this);return}
  if(k==='j'&&this.dispatchUI&&!e.altKey){openMission(this);return}
  if(k==='o'&&!e.altKey){showOrders(this);return}
  if(k.startsWith('arrow')&&!e.shiftKey&&!this.mode&&!this.cameraMode&&!this.review&&!this.chartOpen&&this.selected.some(a=>a.p===this.p&&!D[a.type].building)){
   this.arrowOrders??=new Set();this.arrowOrders.add(k);this.arrowStep();return
  }
  if(k==='escape'&&$('speedMenu').hidden===false){$('speedMenu').hidden=true;return}
  if(this.review&&(k==='h'||this.clean59&&k==='escape')){clean59(this);return}
  if(k==='c'||this.cameraMode&&k==='escape'){this.camera();return}
  if(this.cameraMode&&![' ','p','+','=','-','arrowup','arrowdown','arrowleft','arrowright','a','s','d','w'].includes(k))return
  if(this.cameraMode&&['a','s','d','w'].includes(k)){this.pressed.add(k);return}
  if(!this.review&&k==='t'){this.action('tab:2');return}
  if(!this.review&&['e','l','x'].includes(k)){this.action(({e:'deploy',l:'load',x:'unload'})[k]);return}
  if(k==='i'){$('performance').hidden=!$('performance').hidden;this.perf=null;return}
  if(this.review&&k===' '){this.reviewAction('toggle');return}
  if(this.review&&['b','u','q','f'].includes(k))return
  if(!this.review&&['a','m','r'].includes(k)){
   const first=this.selected[0]
   if(k==='r'&&this.selected.length===1&&first.p===this.p&&first.build===1&&producers.includes(first.type)){this.action('rally');return}
   if(k==='m'&&this.selected.some(a=>a.p===this.p&&!D[a.type].building)){this.action('move');return}
   if(k==='a'&&this.selected.some(a=>a.p===this.p&&!D[a.type].building&&D[a.type].damage)&&!e.shiftKey){this.action('attack');return}
  }
  this.pressed.add(k)
  if(k==='escape'){if(this.mode)this.setMode('');else if(this.selected.length)this.select([]);else this.pause()}
  else if(k==='s'&&this.selected.some(a=>a.p===this.p&&!D[a.type].building)&&!e.shiftKey){this.pressed.delete('s');this.action('stop')}
  else if(k===' '||k==='h')this.action('home')
  else if(k==='b'||k==='u')this.action(k==='b'?'tab:0':'tab:1')
  else if(k==='f')this.action('army')
  else if(k==='g')this.action('alarm')
  else if(k==='p')this.pause()
  else if(k==='q')this.action('ability')
  else if(k==='='||k==='+')this.zoom(1.17)
  else if(k==='-')this.zoom(.86)
  else if(/^[1-9]$/.test(k)){
   if(this.review)return
   if(mod)this.assign(k,this.selected)
   else this.recall(k,e.shiftKey,false)
  }
 }
 camera(){
  const mode=this.cameraMode=!this.cameraMode
  this.introInterrupted=true;this.pressed.clear()
  this.drag=null;this.mouse=null;this.setMode('');$('help').hidden=true
  $('game').classList.toggle('cinema',mode)
  $('cinema').setAttribute('aria-pressed',String(mode))
  $('cinema').setAttribute('aria-label',mode?'Return to commands':'Cinematic view')
  $('cinema').title=mode?'Return to commands (C)':'Cinematic view · follows your selection (C)'
  this.size()
  if(mode){
   this.commandZoom=this.cam.z
   this.track(this.selected[0]||this.nearbySubject())
  }else{
   this.cam.z=this.commandZoom
   this.trackId=null;$('shot').hidden=true
  }
  this.zoom(1)
 }
 nearbySubject(){
  // Start inside the current shot. Do not cut across the map or track hidden units.
  let subject=null,best=-Infinity
  for(const e of this.known||[]){
   if(e.memory)continue
   const pt=this.screen(e)
   if(pt.x<0||pt.x>this.w||pt.y<0||pt.y>this.h)continue
   const a=e.p===this.p&&e.action86
   const story=this.s.series>=9?(a?.kind==='rescue'?8:a?.watch58||a?.ward?5:a?.kind==='withdraw'?3:0)+
    (e.lastShot>this.s.tick-9?3:0)+(e.lastHit>this.s.tick-9?2:0):0
   const score=story+(e.walking?3:0)+(e.p===this.p?1:0)+(D[e.type].faction!=null?1.6:0)
    +(D[e.type].building?0:1)+(e.cd>0?2:0)-Math.hypot(pt.x/this.w-.5,pt.y/this.h-.5)*3
   if(score>best){subject=e;best=score}
  }
  return subject
 }
 track(e){
  this.pair57=null
  this.trackId=e?.id
  this.autoZoom=!!e
  const frame=$('shot'),pl=this.s.players[e?.p]
  const title=e?D[e.type].name:$('mapName').textContent
  const named=e&&this.s.series>=8&&e.p===this.p&&D[e.type].infantry
  const role=named?callSign86(this.s.chronicle[this.p],e.id):e&&(roles[e.type]||pl&&FACTIONS[pl.faction].name)
  frame.style.setProperty('--tone',e?this.col(e.p):this.color)
  frame.innerHTML=(pl?mark(pl.faction,30):'')+`<div><strong>${esc(title)}${role?'<i>/</i>'+esc(role):''}</strong><small>${e?'Select another unit to follow':'Select a unit to follow'} · Drag to pan</small></div>`
  frame.hidden=false
  this.shotUntil=this.t+4.6
 }
 follow(dt){
  if(this.t>=this.shotUntil)$('shot').hidden=true
  if(!this.trackId)return
  const e=this.known.find(a=>a.id===this.trackId)
  if(!e||e.memory){this.track(null);return}
  const c=this.cam,prev=this.prior.get(e.id)||e
  const [rx,up,down]=itemBounds(e.type)
  const blend=1-smooth((this.t-(this.blendAt??-1))*10*this.speed)
  const k=this.reduced?1:1-Math.exp(-5*dt)
  // Track the visual centre, leaving space ahead of moving aircraft and ships.
  // Use exactly the same interpolation as the actor renderer to avoid 10 Hz judder.
  const lead=e.walking&&!this.reduced?Math.min(this.speed*2.6,3.6):0
  const dx=clamp((e.x-prev.x)*lead,-this.w*.13/X/c.z,this.w*.13/X/c.z)
  const dy=clamp((e.y-prev.y)*lead,-this.h*.13/Y/c.z,this.h*.13/Y/c.z)
  const duo=this.pair57&&frame57(this,e,blend)||this.s.series>=9&&partner58(this,e,blend)
  if(duo){
   const pace=1-Math.exp(-3.3*dt)
   c.x+=(duo.x-c.x)*pace;c.y+=(duo.y-c.y)*pace
   c.z+=(duo.z-c.z)*(1-Math.exp(-2.6*dt))
   return
  }
  c.x+=(e.x+(prev.x-e.x)*blend+dx-c.x)*k
  c.y+=(e.y+(prev.y-e.y)*blend+dy-(up-down)*.46/Y-c.y)*k
  if(this.autoZoom){
   const z=clamp(Math.min(this.w*.21/rx,this.h*.52/(up+down)),.8,3.1)
   c.z+=(z-c.z)*(this.reduced?1:1-Math.exp(-2.35*dt))
  }
 }
 // Local input can contain several clicks before the next 100 ms tick.
 // Show only the stock that remains after purchases in that same batch.
 purchasingPower(){
  if(this.net)return this.me.money
  return this.input.reduce((n,c)=>n-(c.cmd==='build'||c.cmd==='train'?D[c.type].cost:0),this.me.money)
 }
 placementPoint(pt){
  const pinned=this.proposed||this.berth
  if(!pt||!pinned||this.mode!=='build'||this.wallStart||this.touchInput&&!this.berth)return pt
  const dx=(pinned.x-pt.x)*X,dy=(pinned.y-pt.y)*Y
  return Math.hypot(dx,dy)*this.cam.z<=(this.blue==='dock'?21:10)?pinned:pt
 }
 placeable(pt){return !survey(this,pt)}
 layWall(start,end,repeat=false){
  if(!this.canIssue())return
  if(this.s.series>=6){this.siteView=null;this.refreshSites=true}
  const plan=this.wallPlan(start,end)
  let placed=0
  for(const at of plan){
   if(!at.ok||!this.send({cmd:'build',type:'wall',x:at.x,y:at.y}))break
   placed++
  }
  if(placed){
   cue('build');this.notify(placed+' × Bulwark · '+pcost(placed*D.wall.cost)+' credits',this.color)
   this.proposed=this.wallStart=null
   if(!repeat)this.setMode('')
  }else this.error(plan[0]?.why||'Insufficient credits')
 }
 confirmSite(shift=false){
  if(this.mode!=='build'||!this.proposed||this.drag||this.touches?.size)return
  const m=this.screen(this.proposed)
  if(m.x<0||m.y<0||m.x>this.w||m.y>this.h){this.error('Centre the site before building.');return}
  if(this.wallStart)this.layWall(this.wallStart,this.proposed,shift)
  else this.construct(this.proposed,shift)
 }
 construct(pt,repeat){
  if(!this.canIssue())return
  if(this.s.series>=6){this.siteView=null;this.refreshSites=true}
  const why=survey(this,pt,{})
  if(why){
   if(assistSite(this,pt,why)){this.notify(why+' · Check the new site, then Build');feedback(this);return}
   this.error(why);return
  }
  if(!this.send({cmd:'build',type:this.blue,x:pt.x,y:pt.y}))return
  this.proposed=this.berth=this.wallStart=null
  this.pulse(pt,this.color);cue('build')
  if(!repeat)this.setMode('')
 }
 wallPlan(start,end){
  const length=Math.hypot(end.x-start.x,end.y-start.y)
  const step=2*D.wall.r
  const count=Math.min(12,1+Math.round(length/step),Math.floor(this.purchasingPower()/D.wall.cost))
  const path=[]
  for(let i=0;i<count;i++){
   const k=length?i*step/length:0
   const x=start.x+k*(end.x-start.x),y=start.y+k*(end.y-start.y)
   const detail={},why=survey(this,{x,y},detail,'wall',path),ok=!why
   path.push({x,y,ok,why,...(detail.ward55?{ward55:detail.ward55}:{})})
   if(!ok)break
  }
  return path
 }
 marquee(d,m){
  const left=Math.min(m.x,d.x),right=Math.max(m.x,d.x),top=Math.min(m.y,d.y),bottom=Math.max(m.y,d.y)
  const blend=1-smooth((this.t-(this.blendAt??-1))*10*this.speed)
  const picked=this.own().filter(e=>{
   if(D[e.type].building||e.hp<=0||e.embarked)return false
   const old=this.prior.get(e.id)||e
   const a=this.screen({x:e.x+(old.x-e.x)*blend,y:e.y+(old.y-e.y)*blend})
   const [r,up,down]=itemBounds(e.type),z=this.cam.z
   // An aircraft's displayed fuselage can be well above its terrain anchor.
   const half=Math.min(16,Math.max(4,r*z*.42)),high=isAir(e)?(up-down)*.66*z:up*.41*z
   if(d.loop)return insideArea(d.path,a.x,a.y-high*.68,Math.min(9,half))||
    insideArea(d.path,a.x,a.y,Math.min(8,half))
   return a.x+half>=left&&a.x-half<=right&&a.y+Math.min(7,down*z*.55)>=top&&a.y-high<=bottom
  })
  // A combat drag through the base must leave the economy running.
  return picked.some(matchFormation)?picked.filter(matchFormation):picked
 }
 assign(k,list){
  const ids=list.filter(e=>e.p===this.p).map(e=>e.id)
  if(ids.length)this.groups[k]=ids
  else delete this.groups[k]
  this.notify('Squad '+k+(ids.length?' assigned · '+ids.length:' cleared'))
  this.groupHUD(this.own())
 }
 recall(k,shift=false,center=true){
  const members=this.own().filter(a=>this.groups[k]?.includes(a.id))
  if(!members.length){this.notify('No units available in squad '+k);return}
  if(!shift&&(center||this.lastGroup===k&&this.t-this.groupTime<.55))this.focus(members[0])
  this.lastGroup=k;this.groupTime=this.t;this.select(members,shift)
 }
 select(arr,add=false){
  if(arr[0]?.type==='block')clearTownTip(this)
  this.arrowOrders?.clear()
  this.setMode('')
  if(!arr.length&&add)return
  if(add&&arr.length&&arr.every(e=>!D[e.type].building))this.selected=[...new Set([...this.selected.filter(e=>e.p===this.p&&!D[e.type].building),...arr.filter(e=>e.p===this.p)])]
  else this.selected=arr
  if(this.route)this.prevSig=''
  this.route=false
  if(arr.length){cue('select',0,arr[0].type);feedback(this,8)}
  if(!this.review&&arr.length===1&&arr[0].p===this.p&&producers.includes(arr[0].type)&&arr[0].build===1){
   this.catalog(arr[0].type==='carrier'?2:1)
   const first=this.roster[this.tab].find(k=>canProduce(arr[0].type,k))
   if(first)$('buy-'+first)?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }
  this.sellID=null;this.hud(true)
 }
 click(pt,shift,ctrl=false,touch=this.touchInput){
  if(this.opening){this.opening.point?.({touch},pt,false);return}
  let e=this.find(pt)
  if(this.mode==='build'){
   pt=this.placementPoint(pt)
   if(touch){
    this.proposed={x:pt.x,y:pt.y};this.wallStart=null
    if(this.s.series>=6){this.siteView=null;this.refreshSites=true}
    const why=survey(this,pt,{})
    if(why&&assistSite(this,pt,why))this.notify(why+' · Check the new site, then Build')
    feedback(this,why?20:9)
   }else this.construct(pt,shift)
   return
  }
  if(this.mode){this.order(pt,this.mode,shift);return}
  if(this.review){this.select(e?[e]:[]);return}
  if(!e&&this.arsenal&&(!touch||!this.selected.length)&&siteClick(this,pt))return
  if(!e&&this.dispatchUI&&missionTap(this,pt))return
  if(e?.p===this.p){
   // With a compatible unit selected, a tap gives the contextual order.
   // A long press still selects the building or transport directly.
   if(touch&&!shift&&this.selected.some(a=>a.p===this.p&&
    (e.type==='refinery'&&a.type==='miner'||sim.canLoad(a,e)||e.type==='block'&&D[a.type].infantry||
     a.type==='engineer'&&this.selected.length===1&&sim.canFortify(a,e)))){
    this.order(pt);return
   }
   if(shift&&this.selected.includes(e)){this.select(this.selected.filter(a=>a!==e));return}
   if((ctrl||this.lastID===e.id&&this.t-this.clickTime<.4)&&!D[e.type].building){
    this.select(this.own().filter(a=>{const q=this.screen(a);return a.type===e.type&&q.x>0&&q.x<this.w&&q.y>0&&q.y<this.h}),shift)
   }else this.select([e],shift)
   this.lastID=e.id;this.clickTime=this.t;return
  }
  this.lastID=null
  if(touch&&this.selected.some(a=>a.p===this.p&&!D[a.type].building))this.order(pt,'',shift)
  else if(!shift)this.select(e?[e]:[])
 }
 order(pt,mode='',append=false,source=false){
  // Directional steps and map taps both target ground, but the keys work
  // independently of the satellite link.
  if(this.review||source===true&&this.mapLocked)return
  if(this.me.dead||!this.canIssue())return
  if(this.arsenal&&(mode==='late'||mode==='hold')){weaponOrder(this,mode,pt);return}
  if(this.touchInput&&this.route&&(!mode||mode==='move'||mode==='attack'))append=true
  const mine=this.selected.filter(e=>e.p===this.p)
  let ids=mine.filter(e=>!D[e.type].building).map(e=>e.id)
  // A pixel on the overview always means the terrain under it. Never target
  // the projected roof of a building according to the main view's zoom.
  const target=source?(!mode||mode==='harvest')&&mine.some(u=>u.type==='miner')?
    this.s.entities.find(o=>o.p===this.p&&o.type==='refinery'&&Math.hypot(o.x-pt.x,o.y-pt.y)<1.7):null:this.find(pt)
  if((tacticalModes.includes(mode)||!mode&&target&&(target.type==='block'||mine.some(u=>u.type==='engineer')))&&
    tacticalOrder(this,pt,mode,target))return
  if(mode==='ability'){
   let err=sim.powerReason?.(this.s,this.p,pt.x,pt.y)
   if(err){this.error(err);return}
   if(!this.send({cmd:'ability',...pt}))return;this.pulse(pt,'#ffd986');cue('attack',0,this.me.faction);this.setMode('');return
  }
  if(mode==='rally'&&mine.length===1&&producers.includes(mine[0].type)){
   if(this.send({cmd:'rally',id:mine[0].id,...pt})){this.pulse(pt,this.color);cue('rally');this.setMode('')}
   return
  }
  if(!ids.length){
   if(mine.length===1&&producers.includes(mine[0].type)){
    if(!this.send({cmd:'rally',id:mine[0].id,...pt}))return
    this.pulse(pt,this.color);cue('rally')
   }
   else this.select([])
   this.setMode('');return
  }
  if(mode==='load'||(!mode&&target?.p===this.p&&isTransport(target)&&mine.some(u=>sim.canLoad?.(u,target)))){
   if(!target||!isTransport(target)||target.p!==this.p){this.error('Choose your APC, Lift or Landing Craft.');return}
   let ready=mine.filter(a=>sim.canLoad(a,target))
   let free=D[target.type].capacity-(target.passengers?.length||0)
   if(!free||!ready.length){this.error(!free?'Transport full.':isAPC(target)?'Only infantry can board an APC.':'Choose land units to board.');return}
   if(this.send({cmd:'load',ids:ready.slice(0,free).map(e=>e.id),target:target.id})){
    const leaving=mine.filter(u=>u!==target).length-Math.min(free,ready.length)
    this.pulse(target,this.color);cue('load');this.select([target])
    this.notify(leaving?`${leaving} left behind · ${ready.length>free?'No free seats':isAPC(target)?'APCs take infantry only':'Ineligible cargo'}`:
     target.type==='landing'?'Boarding ordered. Stay near shore.':target.type==='lift'?'Keep the Lift above land.':'Hold the APC until troops board.')
   }
   return
  }
  const hit=target&&target.p!==this.p&&!(target.type==='block'&&target.p<0)&&target.type!=='spire'&&mode!=='move'&&(target.type==='bridge'?mode==='attack':true)
  if(hit&&sim.ceasefire(this.s)){this.error('Ceasefire · scout or move until weapons go live');return}
  if(hit&&!mine.some(e=>D[e.type].damage&&(isAir(target)?D[e.type].aa:!D[e.type].airOnly))){
   this.error(isAir(target)?'Select anti-air units.':'Select combat units to attack.');return
  }
  const station=target?.type==='refinery'&&target.p===this.p
  const harvesting=(!mode||mode==='harvest')&&mine.some(e=>e.type==='miner')
  const resource=harvesting&&!station&&this.s.ore.find(o=>this.oreVisible(o)&&Math.hypot(pt.x-o.x,pt.y-o.y)<1.6)
  const gather=resource||harvesting&&station
  if(mode==='harvest'&&!gather){this.error('Choose a known flux field or your Refinery.');return}
  if(gather&&station&&target.build<1){this.error('Refinery still under construction.');return}
  const cmd=hit?'attack':gather?'harvest':mode==='attack'||mode!=='move'&&target?.type==='spire'?'attackMove':'move'
  if(gather){
   const at=station?target:resource
   const miners=mine.filter(e=>e.type==='miner')
   const routed=miners.filter(e=>!this.canInspect(at)||!sim.landPassage||sim.landPassage(knownRouteMap(this),e,at))
   if(!routed.length){
    this.error(station?'No land route to that Refinery.':'Isolated mine. Capture its Spire and build a Refinery there.')
    return
   }
   ids=routed.map(e=>e.id)
   if(ids.length!==miners.length)this.notify('Only Harvesters with a land route were redirected.')
   pt={x:at.x,y:at.y}
  }
  if(target?.type==='spire'&&!gather){
   // Approach the near side of the capture ring, even when the enemy is firing.
   const unit=mine.find(matchFormation)||mine[0],a=Math.atan2(unit.y-target.y,unit.x-target.x)
   pt={x:target.x+1.95*Math.cos(a),y:target.y+1.95*Math.sin(a)}
   if(!this.canInspect(pt)||waterAt(knownRouteMap(this),pt.x,pt.y))pt={x:target.x,y:target.y}
  }
  if((cmd==='move'||cmd==='attackMove')&&(wetMap(this.s.map)||project(this)?.theatre===0)&&this.canInspect(pt)){
   const water=waterAt(knownRouteMap(this),pt.x,pt.y)
   const eligible=mine.filter(u=>water?!dryOrder(u):D[u.type].domain!=='sea')
   if(!eligible.length){this.error(water?'Open water. Use a transport.':'Ships need open water.');return}
   const reachable=eligible.filter(e=>{
    if(D[e.type].domain==='sea')return sim.seaPassage(knownRouteMap(this,true),e,pt)
    return !dryOrder(e)||!sim.landPassage||sim.landPassage(knownRouteMap(this),e,pt)
   })
   if(!reachable.length){
    this.error(water?'No open channel. Check the bridges or choose another bay.':'No land route. Use a Lift or Landing Craft.')
    return
   }
   if(reachable.length!==ids.length){
    const excluded=ids.length-reachable.length
    const reason=eligible.length===ids.length?(water?'Channel blocked':'No land route'):water?'Land units need transport':'Ships need water'
    this.notify(excluded+' left in place · '+reason)
    ids=reachable.map(e=>e.id)
   }
  }
  const queued=append&&['move','attackMove'].includes(cmd)
  if(queued&&mine.every(e=>!ids.includes(e.id)||e.waypoints?.length>=8)){this.error('Route full · eight points queued');return}
  if(!this.send({cmd,ids,...pt,target:hit?target.id:undefined,...(queued?{append:true}:{})}))return
  if(queued)this.notify('Waypoint set',this.color)
  this.pulse(pt,cmd.startsWith('attack')?'#ff9d5e':this.color);cue(cmd,0,this.me.faction);this.setMode('')
 }
 async startOpening(){
  if(this.mode!=='build'||this.opening||!offersOpening(this)||this.drag||this.touches.size||!this.canIssue())return
  // Guard the ordinary instant-buy path even during a cold import. A late
  // import cannot reclaim focus after cancellation or a different order.
  const token=this.opening={}
  const mode=$('mode')
  mode.innerHTML='<span role="status">Preparing opening…</span><button data-c="cancel">Cancel</button>'
  try{
   const {startOpening}=await import('./opening55.js')
   if(this.done||this.opening!==token)return
   if(this.blocked||!offersOpening(this)){this.setMode('');return}
   this.opening=startOpening(this)
  }catch{
   if(this.done||this.opening!==token)return
   this.setMode('')
   this.notify('Opening unavailable · select Bulwark for a single wall')
  }
 }
 setMode(m){
  if(this.opening){
   this.opening=null;this.cancelGesture();$('mode').replaceChildren()
  }
  if(this.mode==='area'||m==='area'){
   this.areaStart=null
   $('areaSelect')?.setAttribute?.('aria-pressed',String(m==='area'))
  }
  if(m!=='waypoints'&&this.wayPlan){this.wayPlan=null;this.prevMap=null}
  this.mode=m;this.siteGuide=this.berth=this.proposed=this.wallStart=null;this.lesson?.show()
  const mode=$('mode')
  mode.className=m==='build'?'siteBar':''
  if(m==='area'){
   mode.className='areaBar';mode.hidden=false
   mode.innerHTML='<span role="status">'+areaHint+'</span><button data-c="cancel" aria-label="Cancel area selection">'+icon('close',16)+'</button>'
   return
  }
  if(m==='waypoints'){
   mode.hidden=false;mode.className='wayBar';mode.innerHTML=planBar(this);return
  }
  if(m==='build'){
   clearTownTip(this)
   $('help').hidden=true
   this.resultColor=null;this.outline=null
   mode.hidden=false;mode.innerHTML=siteBar(this)
   return
  }
  let label=tacticalLabel(this,m)||({hold:'Hold shot · mark visible ground',late:'Late Salvo · mark impact in 4s',load:'Choose a highlighted transport',move:'Choose a destination',attack:this.touchInput?'Tap a target or advance to a point':'Click an enemy, a bridge or ground to advance',ability:FACTIONS[this.me.faction].ability,rally:'Set rally point'})[m]
  $('mode').hidden=!m
  if(m)mode.innerHTML=esc(label)+(this.touchInput?'':'<small>Right-click to cancel</small>')+`  <button data-c="cancel" aria-label="Cancel">${icon('close',16)}</button>`
 }
 pulse(pt,color){this.pulses.push({...pt,color,end:this.t+.7})}
 error(m){cue('error');this.notify(m,'#ffb078')}
 notify(text,color='#e7f6fa',duration=3.25){
  this.alerts=this.alerts.filter(m=>m.text!==text&&m.end>this.t).slice(-2)
  this.alerts.push({text,color,end:this.t+duration});this.alertUI()
 }
 alertUI(){$('alerts').innerHTML=this.alerts.map(m=>`<span style="color:${m.color}">${esc(m.text)}</span>`).join('')}
 canIssue(){
  if(this.net&&(this.net.catchingUp||this.net.status!=='online'||this.net.targetTick()-this.s.tick>25||!this.synced)){
   this.error('Waiting for live orders to resume');return false
  }
  return true
 }
 send(c){
  if(this.review||this.me.dead||!this.canIssue())return false
  if(this.net){if(!this.net.send(c))return false}
  else this.input.push({...c,p:this.p})
  this.lesson?.order(c.cmd);feedback(this,14)
  return true
 }
 action(a,shift=false){
  let [key,k]=a.split(':'),e=this.selected[0]
  if(key==='opening'){
   if(k==='draft')return this.startOpening()
   this.opening?.act?.(k)
   return
  }
  if(key==='research'){setResearch(this);return}
  if(this.arsenal&&(key==='late'||key==='hold')){weaponOrder(this,key);return}
  if(key==='mission'){openMission(this);return}
  if(key==='dispatch'){showOrders(this);return}
  if(key==='orders'&&!this.review){chooseOrder(this,a);return}
  if(key==='goRoute'||key==='undoPoint'){launchRoute(this,key);return}
  if(key==='camera'){this.camera();return}
  if(!this.net&&key==='tempo'){speedMenu(this);return}
  if(!this.net&&key==='pace'){
   this.speed=Number(k);$('tempo').textContent=this.speed+'×';$('speedMenu').hidden=true
   feedback(this);return
  }
  if(key==='route'&&!this.review){this.setMode('');this.route=!this.route;this.prevSig='';this.selectionHUD();feedback(this);return}
  if(this.review){
   if(this.reviewAction(key,k))return
   if(!['in','out','home','clear','unitFocus','cancel'].includes(key))return
  }
  if(key==='pause'){this.pause();return}
  if((key==='cancel'||key==='area')&&(this.mode==='area'||this.drag?.path)){
   this.cancelGesture();return
  }
  if(key==='area'&&!this.me.dead&&!this.cameraMode&&!this.practice?.drill){
   this.setMode('area');this.lastID=null;feedback(this)
   return
  }
  if(key==='in'||key==='out'){this.zoom(key==='in'?1.19:.84);return}
  if(key==='home'){if(this.cameraMode)this.track(null);this.focus(this.s.starts[this.p]);return}
  if(key==='tab'){this.catalog(+k);this.setMode('');return}
  if(key==='cancel'){this.setMode('');return}
  if(key==='commitSite'){this.confirmSite(shift);return}
  if(key==='survey'&&this.mode==='build'){
   const at=findClearing(this)
   if(!at){this.error(reason(this.s,this.p,this.blue)||'No clear site nearby. Move units or try another base.');return}
   this.proposed=at;this.wallStart=this.mouse=null;this.focus(at);feedback(this)
   return
  }
  if(key==='army'){this.select(this.own().filter(x=>!D[x.type].building&&D[x.type].damage>0));return}
  if(key==='locate'){
   const fielded=this.own().filter(u=>u.type===k)
   if(!fielded.length)return
   const next=(fielded.findIndex(u=>u.id===this.lastLocated)+1)%fielded.length
   const unit=fielded[next]
   this.lastLocated=unit.id
   this.select(D[k].building?[unit]:fielded,shift)
   this.focus(unit);this.pulse(unit,this.color)
   return
  }
  if(key==='berth'&&this.mode==='build'&&this.blue==='dock'){
   const at=sim.dockSite(this.s.series>=6?knownSites(this):this.s,this.p)
   if(!at){this.error(reason(this.s,this.p,'dock')||'No open berth near the Core. Place a structure closer to the coast.');return}
   this.proposed=this.berth=at;this.mouse=null
   this.focus(at);feedback(this)
   return
  }
  if(key==='assign'){
   const slot=Array.from({length:9},(_,i)=>String(i+1)).find(i=>!this.groups[i]?.some(id=>this.s.entities.some(v=>v.id===id&&v.p===this.p||v.p===this.p&&v.passengers?.some(t=>t.id===id))))
   if(slot)this.assign(slot,this.selected)
   else this.notify(this.touchInput?'Hold a squad number to free a slot.':'Right-click a squad number to free a slot.')
   return
  }
  if(key==='recall'){this.recall(k,shift);return}
  if(key==='outpost'&&this.s.frontier&&e?.type==='spire'&&e.p===this.p){
   this.focus(e);this.action('buy:refinery')
   if(this.mode==='build'&&this.blue==='refinery'){
    const site=findClearing(this,e)
    if(!site){this.error('No room here. Clear units or choose another site.');return}
    this.proposed=site;this.mouse=null;this.focus(site);feedback(this)
   }
   return
  }
  if(key==='harvest'){
   const miners=this.selected.filter(u=>u.type==='miner'&&u.p===this.p)
   if(!miners.length)return
   const refinery=this.own().find(o=>o.type==='refinery'&&o.build===1)
   if(!refinery){this.error('Build a Refinery first.');return}
   // Restart each miner at its own position rather than sending all of
   // them across the battlefield to the first refinery in the list.
   let dispatched=0
   for(const unit of miners){
    const local=this.own().filter(e=>e.type==='refinery'&&e.build===1&&(!sim.landPassage||sim.landPassage(knownRouteMap(this),unit,e))).sort((a,b)=>Math.hypot(a.x-unit.x,a.y-unit.y)-Math.hypot(b.x-unit.x,b.y-unit.y))[0]
    const at=local&&(unit.cargo?local:unit)
    if(at&&this.send({cmd:'harvest',ids:[unit.id],x:at.x,y:at.y}))dispatched++
   }
   if(dispatched){this.setMode('');cue('harvest');this.notify('Harvesters back on duty')}
   if(dispatched<miners.length)this.error('A Harvester needs a local Refinery.')

   return
  }
  if(key==='group'){
   const units=this.groupOrders(k)
   if(!units.length){this.error('No active units in this group.');return}
   this.select(units,shift)
   if(!shift){this.focus(units[0]);this.pulse(units[0],this.color)}
   return
  }
  if(key==='clear'){this.select([]);return}
  if(key==='types'){
   const el=$('selection'),open=el.classList.toggle('types'),btn=el.querySelector('[data-c="types"]')
   btn.textContent=open?'Orders':'Types';btn.setAttribute('aria-pressed',String(open));return
  }
  if(key==='unitFocus'){this.focus(e);return}
  if(key==='signal'){
   const a=signal86(this,this.own())
   if(a?.kind===k)this.focusSignal(a)
   return
  }
  if(key==='homeGuard'){
   if(!guardChoice(this)||!this.canIssue())return
   const queue=pending55(this),enabled=k==='on'
   if(!queue||queue.some(c=>c.cmd==='homeGuard')||enabled===!!this.s.chronicle[this.p].homeGuard)return
   if(this.send({cmd:'homeGuard',enabled})){
    this.notify(enabled?'On return · fire without chasing for 20s':'Normal pursuit on return',this.color)
    this.nextHud=0
   }
   return
  }
  if(key==='interceptAir'){
   if(this.review||this.me.dead||this.practice||e?.p!==this.p||e.type!=='core'||!this.airAlert||!this.canIssue())return
   const q=intercept56(this.s,this.p,pending55(this))
   if(!q.count)return this.notify('No home fighters or visible Bellwethers')
   const {issue}=reservations(this,q.orders.length)
   if(issue)return this.notify(issue)
   let sent=0
   for(const o of q.orders){
    if(!this.send(o))break
    sent+=o.ids.length
   }
   if(sent)this.notify('Intercept ordered · '+sent+(sent===1?' pilot':' pilots'),this.color,2)
   this.selectionHUD()
   return
  }
  if(key==='recallAir'&&!this.review){
   if(e?.p!==this.p||e.type!=='core'||!this.airAlert&&!this.staging57||!this.canIssue())return
   const q=recall55(this.s,this.p,pending55(this))
   if(!q.command)return this.notify(q.reason)
   if(this.send(q.command)){
    this.notify('Recall ordered · '+q.count+(q.count===1?' fighter':' fighters'),this.color,2)
    this.selectionHUD()
   }
   return
  }
  if(key==='alarm'){
   if(this.coreWarning&&!this.review&&!this.me.dead){
    const core=this.own().find(e=>e.type==='core')
    if(core){this.focus(core);this.select([core]);return}
   }
   if(this.lastAlert)this.focus(this.lastAlert)
   else this.notify('No distress signal yet')
   return
  }
  if(key==='subset'){let list=this.selected.filter(u=>shift?u.type!==k:u.type===k);this.select(list);return}
  if(this.me.dead)return
  if(key==='load'){
   if(this.mode==='load'){this.setMode('');return}
   let ships=this.own().filter(isTransport)
   if(!ships.length){this.error(this.s.extended?'Train an APC, Lift or Landing Craft.':'Train a Lift or Landing Craft.');return}
   if(!this.selected.some(u=>ships.some(t=>sim.canLoad(u,t)))){this.error(ships.every(isAPC)?'APCs take infantry only.':'Choose land units to board.');return}
   if(!ships.some(t=>this.boardable(t))){this.error('No free seats for these units.');return}
   this.setMode('load');this.hud();return
  }
  if(key==='unload'){
   const ships=this.selected.filter(u=>u.p===this.p&&u.passengers?.length)
   if(!ships.length){this.error('Transport is empty. Select troops and choose Load.');return}
   if(this.send({cmd:'unload',ids:ships.map(u=>u.id)})){
    cue('unload');this.setMode('')
    this.notify(e?.type==='block'?'Evacuating to open ground.':'Disembarking where ground is clear.',this.color)
   }
   return
  }
  if(key==='deploy'){
   const mole=this.selected.find(u=>u.p===this.p&&u.type==='mole')
   if(!mole){this.error('Select a Mole before deploying.');return}
   const err=sim.deployReason(this.s,mole)
   if(err){this.error(err);return}
   if(this.send({cmd:'deploy',ids:[mole.id]})){
    cue('build');this.setMode('');this.pulse(mole,this.color)
   }
   return
  }
  if(key==='buy'){
   if(!this.canIssue())return
   let err=reason(this.s,this.p,k)
   if(err){this.error(err);return}
   if(D[k].building){
    this.blue=k;this.setMode('build');cue('click')
    if(offersOpening(this)&&document.activeElement===$('buy-wall'))
     $('mode').querySelector?.('[data-c="opening:draft"]')?.focus({preventScroll:true})
    if(this.assist&&D[k].damage&&!(e?.type==='block'&&towns(this.s)&&stationed(e,this.p))){
     const core=this.own().find(u=>u.type==='core')
     if(e===core&&core)this.focus(core)
     offerDefence(this,core)
    }
    if(k==='satellite'&&this.me.power-this.me.used<-D[k].power)this.notify('Satellite needs 20 spare power · add a Reactor','#efb16a')
   }
   else{
    const prod=this.own().filter(x=>canProduce(x.type,k)&&x.build===1)
    const pending=this.net?[]:this.input.filter(c=>c.cmd==='train')
    const shared=pending.filter(c=>prod.some(e=>canProduce(e.type,c.type))).length
    const slots=this.me.cap-this.me.units-this.me.queued-pending.length
    const count=Math.min(shift?5:1,Math.floor(this.purchasingPower()/D[k].cost),slots,prod.reduce((n,u)=>n+6-u.queue.length,0)-shared)
    if(count<1){this.error(this.purchasingPower()<D[k].cost?'Insufficient credits':slots<1?'At capacity':'Queue full');return}
    let sent=0
    for(;sent<count;sent++)if(!this.send({cmd:'train',type:k,id:e?.p===this.p&&canProduce(e.type,k)?e.id:undefined}))break
    if(sent)cue('queue')
    if(sent&&shift)this.notify('Training order · '+sent+' × '+D[k].name,this.color)
   }
  }else if(key==='stop'){this.arrowOrders?.clear();if(this.send({cmd:'stop',ids:this.selected.map(o=>o.id)}))cue('stop');this.setMode('')}
  else if(key==='sell'&&e?.p===this.p){
   if(this.sellID!==e.id||this.sellUntil<this.t){this.sellID=e.id;this.sellUntil=this.t+3;this.notify('Select Sell again to confirm.');return}
   if(this.send({cmd:'sell',id:e.id}))this.select([])
  }else if(key==='repair'&&e?.p===this.p){if(e.hp===e.maxHp)this.notify('Already at full strength');else this.send({cmd:'repair',id:e.id})}
  else if(key==='drop'&&e){this.send({cmd:'cancel',id:e.id})}
  else if(key==='ability'){
   let err=sim.powerReason?.(this.s,this.p)
   if(err||!sim.powerReason)this.error(err||'Build a radar first')
   else this.setMode('ability')
  }else if(['attack','move','rally'].includes(key))this.setMode(key)
  this.hud(true)
 }
 dropQueue(k){
  if(!this.net){
   const index=this.input.findLastIndex(c=>c.cmd==='train'&&c.type===k)
   if(index>=0){this.input.splice(index,1);cue('click');return}
  }
  let a=this.selected.find(e=>e.p===this.p&&e.queue.at(-1)===k)||this.own().find(e=>e.queue.at(-1)===k)
  if(a){if(this.send({cmd:'cancel',id:a.id}))cue('click')}
  else this.notify('Only the last unit in a queue can be cancelled.')
 }
 boardable(transport){
  return isTransport(transport)&&transport.passengers.length<D[transport.type].capacity&&this.selected.some(u=>sim.canLoad(u,transport))
 }


 info(title,desc,note,a){
  const h=$('help')
  h.innerHTML=`<strong>${esc(title)}</strong><p>${esc(desc)}</p><small>${esc(note)}</small>`
  h.hidden=false;h.style.top=clamp(a.getBoundingClientRect().top-15,55,innerHeight-h.offsetHeight-15)+'px'
 }
 tip(k,a){
  const d=D[k]
  const extra=this.s.map===10?({
   reactor:this.me.faction===1?' Repairs nearby armour and structures out of combat.':'',
   radar:this.me.faction===2?' Extends build range to 14 tiles with power.':'',
   miner:this.s.frontier?' At 70% HP or less, hits trigger a return to cover. Resumes after 4s clear.':'',
   refinery:' Activates your Harvester and unlocks Barracks and Dock.',
   airfield:this.me.faction===0?' Available before Radar.':'',
   barracks:' Unlocks the Factory and base defences.'
  })[k]||'':''
  const plans=d.faction!=null&&d.faction!==this.me.faction&&this.s.extended?'Captured '+FACTIONS[d.faction].name+' plans. ':''
  const producer=d.producer?(k==='shrike'?'Halcyon or Airfield':D[d.producer].name):
   k==='satellite'&&this.me.power-this.me.used<-d.power?'Needs 20 spare power to go online':'Choose a site'
  this.info(d.name+'  ·  '+d.cost,plans+d.desc+extra+'  '+d.time+'s'+(d.power?'  /  '+(d.power>0?'+':'')+d.power+' power':'')+'  /  '+sim.maxHealth(this.s,this.p,k)+' HP',reason(this.s,this.p,k)||(producer+(d.building||this.touchInput?'':' · Shift queues up to 5')),a)
 }
 // Use the display loop already driving the field. Refresh only visible
 // portraits, at most two per frame, without measuring layout in combat.
 observePortraits(){
  if(!globalThis.IntersectionObserver||this.reduced)return
  this.portraitObserver??=new IntersectionObserver(items=>{
   for(const {target,isIntersecting} of items){
    if(isIntersecting&&target.isConnected)this.visiblePortraits.add(target)
    else this.visiblePortraits.delete(target)
   }
  })
  this.portraitObserver.disconnect()
  this.visiblePortraits=new Set()
  for(const c of $('game').querySelectorAll('#catalog canvas,#selection canvas'))this.portraitObserver.observe(c)
 }
 animatePortraits(){
  const set=this.visiblePortraits
  if(!set?.size||this.cameraMode||this.chartOpen||this.ordersOpen||this.blocked||document.documentElement.classList.contains('still'))return
  let remaining=2
  for(const cv of set){
   const p=portraitData.get(cv)
   if(!p||this.t<(p.due||0))continue
   p.due=this.t+.1
   paintIcon(cv,p.type,p.color,this.t+p.type.charCodeAt(0)*.17)
   // Rotate serviced canvases to the back, including on slow displays.
   set.delete(cv);set.add(cv)
   if(!--remaining)break
  }
 }
 catalog(i){
  this.tab=i;$('help').hidden=true
  ;[...$('tabs').children].forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',String(j===i))})
  const panel=$('catalog')
  panel.dataset.tab=i
  panel.innerHTML=this.roster[i].map(k=>{
   const d=D[k]
   const foreign=d.faction!=null&&d.faction!==this.me.faction&&this.s.extended
   const label=d.name+' · '+d.cost+' credits. '+(foreign?'Captured '+FACTIONS[d.faction].name+' plans. ':'')+d.desc
   const pair=this.s.extended&&i===1&&tierOne[this.me.faction].includes(k)
   const buy=`<button id="buy-${k}" aria-label="${esc(label)}" data-c="buy:${k}" class="${foreign?'captured':pair?'pair':''}"><canvas width="220" height="134"></canvas><span>${esc(d.name)}</span><small>${pcost(d.cost)}</small>${i===2?`<em>${roles[k]}</em>`:''}<i></i><u></u></button>`
   return i!==2?buy:`<div class="arsenal">${buy}<button hidden id="locate-${k}" data-c="locate:${k}" title="Select and centre · ${esc(d.name)}">${icon('aim',14)}<b></b></button></div>`
  }).join('')
  panel.scrollTop=panel.scrollLeft=0
  for(let k of this.roster[i])paintIcon($('buy-'+k).firstElementChild,k,this.color)
  this.observePortraits()
  this.hud(true)
 }
 groupOrders(group,own=this.own()){
  return own.filter(e=>{
   if(D[e.type].building||e.type==='miner')return false
   if(group==='signature')return e.type===signatures[this.me.faction]
   if(group==='apc')return isAPC(e)
   if(group==='air')return isAir(e)&&D[e.type].damage>0
   if(group==='sea')return D[e.type].domain==='sea'
   if(group==='ground')return (dryOrder(e)||D[e.type].domain==='amphibious')&&D[e.type].damage>0
   return false
  })
 }
 groupHUD(own){
  const groups=$('groups')
  if(this.me.dead||this.review){groups.hidden=true;return}
  const special=D[signatures[this.me.faction]].name
  const list=[['ground','Land'],['air','Air'],['sea','Sea'],['apc','APC'],['signature',special]]
  const html=list.map(([key,name])=>{
   const members=this.groupOrders(key,own)
   return members.length?`<button data-c="group:${key}" class="${members.length===this.selected.length&&members.every(u=>this.selected.includes(u))?'on':''}" title="Select and centre · ${name}">${name}<b>${members.length}</b></button>`:''
  }).join('')
  const squads=Object.keys(this.groups).filter(k=>/^[1-9]$/.test(k)).map(k=>{
   const count=own.filter(u=>this.groups[k].includes(u.id)).length
   return count?'<button class="squad" data-c="recall:'+k+'" title="Squad '+k+' · '+count+' active · Right-click to clear">'+k+'</button>':''
  }).join('')
  const create=this.selected.some(u=>u.p===this.p&&!D[u.type].building)?'<button class="squad" data-c="assign" title="Save selection as a numbered squad · Alt + number">'+icon('plus',14)+'Squad</button>':''
  const stranded=this.stranded?.until>this.t
  const signal=signal86(this,own),rescue=!!signal||guardChoice(this)||!!recentLoss55(this)
  const record=fieldButtons(this,signal)
  const contents=(stranded?record:'')+launchOrders+(!stranded&&rescue?record:'')+
   (this.arsenal?openResearch:'')+(!stranded&&!rescue?record:'')+html+squads+create
  if(contents!==this.lastGroups){
   const focused=groups.contains(document.activeElement)&&document.activeElement.classList.contains('guard56')
   this.lastGroups=contents;groups.innerHTML=contents
   if(focused)groups.querySelector('.guard56,.focus86,.officer86')?.focus({preventScroll:true})
   if(stranded||rescue&&!this.pickup86)groups.scrollLeft=0
  }
  this.pickup86=rescue
 }
 selectionHUD(){
  let sel=this.selected,e=sel[0],box=$('selection')
  box.hidden=!e
  if(!e){this.prevSig='';return}
  const many=sel.length>1,d=D[e.type],own=e.p===this.p
  const reserve=own&&!many&&e.type==='core'&&this.assist&&(this.airAlert||this.staging57)?recall55(this.s,this.p,pending55(this)).count:0
  const home=own&&!many&&e.type==='core'&&this.assist&&this.airAlert&&!this.practice&&this.s.series>=7?
   intercept56(this.s,this.p,pending55(this)).count:0
  let sig=sel.map(v=>v.id+v.type+(v.passengers?.length||0)).join(',')+'/'+e.queue.join(',')+e.repair+(e.build===1)+e.p+this.mode+'/'+reserve+'/'+home
  if(this.prevSig!==sig){
   this.prevSig=sig
   const cb=(k,label,ic)=>`<button data-c="${k}" class="${this.mode===k?'on':''}" aria-label="${label}" title="${label}${quickKeys[k]?' ('+quickKeys[k]+')':''}">${icon(ic||k,16)}<span>${label}</span></button>`
   let acts=''
   if(own&&!this.review&&e.type==='spire'&&this.s.frontier)acts=cb('outpost','Refinery','credits')
   if(own&&!this.review&&e.type!=='spire'){
    if(!d.building){
     const fighters=sel.some(v=>D[v.type].damage>0)
     const engineer=sel.some(u=>u.type==='engineer')
     if(engineer)acts=cb('orders:capture','Capture','aim')+cb('orders:fortify','Fortify','repair')
     acts+=cb('move','Move','flag')+(fighters?cb('attack','Attack','aim'):'')+cb('stop','Stop')
     if(this.arsenal&&sel.some(u=>u.type==='artillery'))acts+=cb('hold','Hold shot','aim')+cb('late','Late Salvo','clock')
     if(this.s.urban&&sel.some(u=>D[u.type].infantry))acts+=cb('orders:garrison','Garrison','base')
     acts+='<button data-c="route" aria-pressed="'+!!this.route+'" class="'+(this.route?'on':'')+'">'+icon('flag',16)+'<span>Route</span></button>'
     if(sel.some(u=>u.type==='miner'))acts+=cb('harvest','Harvest','credits')
     if(sel.some(u=>u.type==='mole'))acts+=cb('deploy','Deploy','base')
     if(sel.some(canEmbark))acts+=cb('load','Load','units')
     if(sel.some(isTransport))acts+=cb('unload','Unload','exit')
     if(!many&&e.type==='carrier'){
      acts+=cb('rally','Rally','flag')+cb('buy:shrike','Shrike','solo')
      if(e.queue.length)acts+=cb('drop','Cancel last','minus')
     }
    }
    else if(e.type==='block'){
     if(towns(this.s)&&stationed(e,this.p))acts=cb('buy:wall','Bulwark · 95','base')+
       cb('buy:turret','Sentry · 460','aim')+cb('buy:flak','Flak · 380','aim')
     if(e.passengers?.length)acts+=cb('unload','Evacuate','exit')
    }
    else if(e.type==='core'&&this.assist){
     acts=cb('repair',e.repair?'Pause repair':'Repair','repair')+
       (home?cb('interceptAir','Intercept '+home,'aim'):'')+
       (reserve?cb('recallAir','Recall '+reserve,'rally'):'')+cb('buy:flak','Flak · 380','aim')+
       cb('buy:turret','Sentry · 460','aim')+cb('buy:reactor','Power · 300','power')+cb('research','Research','book')
    }
    else{
     if(this.arsenal&&(e.type==='core'||e.type==='lab'))acts+=cb('research','Research','book')
     if(producers.includes(e.type)&&e.build===1)acts+=cb('rally','Rally','flag')
     if(e.build===1)acts+=cb('repair',e.repair?'Pause repair':'Repair','repair')
     if(e.type!=='core')acts+=cb('sell','Sell')
     if(e.queue.length)acts+=cb('drop','Cancel last','minus')
    }
   }
   const name=many?(sel.every(a=>a.type===e.type)?sel.length+' × '+d.name:sel.length+' units'):(e.district||d.name)
   box.classList.remove('types')
   box.innerHTML=`<button data-c="unitFocus" title="Centre selection" aria-label="Centre selection"><canvas width="154" height="120"></canvas></button><div class="selDetail"><strong style="color:${this.col(e.p)}">${esc(name)}</strong><small id="selState"></small><div><i id="selHP"></i></div></div><div class="actions">${acts}</div><button data-c="clear" aria-label="Deselect">${icon('close',16)}</button>`
   if(!many&&towns(this.s)&&(e.type==='block'||e.type==='engineer'&&own)){
    const note=document.createElement('div')
    note.id='townBrief55';note.setAttribute('role','note')
    box.append(note)
   }
   paintIcon(box.querySelector('canvas'),e.type,this.col(e.p))
   if(many&&own&&!this.review){
    const types=[...new Set(sel.map(u=>u.type))]
    if(types.length>1){
     const row=document.createElement('div');row.className='subgroup'
     row.innerHTML=types.map(k=>`<button data-c="subset:${k}" title="${D[k].name} · Click to isolate, Shift to remove"><canvas width="76" height="58"></canvas><b>${sel.filter(u=>u.type===k).length}</b></button>`).join('')
     const swap=document.createElement('button')
     swap.dataset.c='types';swap.title='Switch between orders and unit types';swap.textContent='Types'
     swap.setAttribute('aria-pressed','false');box.insertBefore(swap,box.querySelector('.actions'))
     box.insertBefore(row,box.querySelector('[data-c="clear"]'))
     row.querySelectorAll('canvas').forEach((cv,i)=>paintIcon(cv,types[i],this.color))
    }
   }
   this.observePortraits()
  }
  const note=$('townBrief55')
  if(note){
   const msg=townBrief(this,e)
   if(note.textContent!==msg)note.textContent=msg
  }
  let hp=0,max=0;for(let v of sel){hp+=v.hp;max+=v.maxHp}
  let status=pcost(hp)+' / '+pcost(max)+' HP'
  if(!many){
   if(e.type==='spire')status=own&&this.s.frontier?'+10/s · 20 power · 5 slots':e.p===-1?'Neutral':this.s.players[e.p].name
   else if(e.type==='block'&&e.fall60)status=(own?e.passengers.length+' inside · ':'')+'Falls in '+((e.fall60.at-this.s.tick)/10).toFixed(1)+'s'
   else if(e.type==='block')status=e.p<0?'Vacant · 10 + Engineer':own?(e.passengers?.length||0)+' inside · '+Math.round(100*(e.fortify||0))+'% fortified':'Occupied'
   else if(e.build<1)status='Building '+Math.floor(e.build*100)+'%'
   else if(own&&e.queue.length)status=D[e.queue[0]].name+' '+Math.floor(e.progress*100)+'% · '+e.queue.length+' queued'
   else if(own&&isTransport(e))status=(e.passengers?.length||0)+'/'+d.capacity+' aboard'
   else if(own&&e.type==='satellite')status=this.mapLocked?'Offline · restore power':'Online · tactical map linked'
   else if(e.type==='bridge')status=pcost(e.hp)+' HP · Crossing'
   else if(own&&e.type==='mole')status=e.walking?'Burrowing':sim.deployReason(this.s,e)?'Needs open land':'Ready to deploy'
   else if(own&&e.type==='miner')status='Cargo '+Math.round(e.cargo)+' / 160'
   if(own){
    if(e.type==='miner'){
     const canDeliver=this.s.entities.some(a=>a.p===e.p&&a.type==='refinery'&&a.build===1&&a.hp>0&&sim.landPassage(knownRouteMap(this),e,a))
     const job=e.order!=='harvest'?(e.walking?'Moving':'Idle'):!canDeliver?'Needs Refinery':
      e.retreating?'Taking cover':e.returning||e.cargo>=160?'Returning':e.unload?'Unloading':
      e.deposit<0&&this.s.frontier?'Seeking flux':'Harvesting'
     status=(e.bonus?'Gold ':'')+e.cargo+'/160 · '+job
    }
    const special=screened58(this.s,e)?'In smoke':misted(this.s,e)?'In mist':sim.cloaked(this.s,e)?'Cloaked':d.cloak?'Visible '+Math.ceil((e.reveal-this.s.tick)/10)+'s':
     sim.braced(this.s,e)?'Braced':e.boost>this.s.tick?'Rush '+Math.ceil((e.boost-this.s.tick)/10)+'s':
     e.road>this.s.tick?'Road +28%':this.s.horizon&&sim.onRoad(this.s,e)?'Road +20%':e.order==='load'?'Boarding':e.repair?'Repairing':''
    if(special)status=(isTransport(e)?status:pcost(hp)+' HP')+' · '+special
   }
  }
  if(own&&!many&&e.type!=='block'){
   if(e.order==='capture')status='Capturing · '+Math.round((e.captureProgress||0)*100)+'%'
   else if(e.order==='fortify')status='Fortifying'
   else if(e.order==='garrison')status='Moving inside'
   else if(e.post)status='Guarding · '+(e.post.target?'Structure':'Area')
   else if(e.fortify>0)status+=' · '+Math.round(e.fortify*100)+'% fortified'
  }
  if(own&&!many&&this.s.initiative&&d.damage&&!d.building){
   const stance=posture86(this.s,e),node=$('selState')
   const name=stance.actor?d.name+' · '+stance.actor:d.name
   const title=node.previousElementSibling
   if(title.textContent!==name)title.textContent=name
   title.title=name
   node.title=[status,stance.detail].filter(Boolean).join(' · ')
   node.setAttribute('aria-label',node.title)
   if(stance.status)status=stance.status
   if(screened58(this.s,e)&&!status.includes('In smoke'))status='In smoke · '+status
   else if(misted(this.s,e)&&!status.includes('In mist'))status='In mist · '+status
  }
  if(this.arsenal&&own&&!many)status=techStatus(this,e)||status
  if(e.type==='core'&&own&&!many&&this.s.series>=6){
   if(e.shield55>this.s.tick)status='Shield · −75% damage · '+Math.ceil((e.shield55-this.s.tick)/10)+'s'
   else if(e.shield55&&this.s.tick-e.shield55<40)status='Shield spent · '+pcost(hp)+' HP'
  }
  const mend=!many&&mendWindow(this,e)
  if(mend)status=pcost(hp)+' HP · Mend '+mend+'s'
  $('selState').textContent=status
  $('selHP').parentNode.title=pcost(hp)+' / '+pcost(max)+' HP'
  $('selHP').style.width=(hp/max*100)+'%'
  $('selHP').style.backgroundColor=hp/max<.38?'#ff865c':this.col(e.p)
 }
 hud(){
  const s=this.s,pl=this.me,own=this.own()
  const write=(id,v)=>{let el=$(id);if(el.textContent!==v)el.textContent=v}
  write('clock',time(s.tick));write('balance',pcost(pl.money));write('grid',pl.used+' / '+pl.power);write('cap',pl.units+' / '+pl.cap);write('spires',this.shroud?String(pl.spires):pl.spires+' / '+s.entities.filter(e=>e.type==='spire').length)
  $('grid').parentNode.classList.toggle('over',pl.used>pl.power)
  let n=this.net
  write('netStatus',n?(n.status==='online'?(n.catchingUp||n.targetTick()-s.tick>25?'Syncing':n.latency+' ms'):n.status):this.opts?.rivals?'Rivals':'Solo')
  const line=s.players.map((v,i)=>`<div style="color:${this.col(i)}" class="${v.dead?'dead':''}">${mark(v.faction,18)}<span>${esc(v.name)}</span><small>${v.dead?'OUT':i===this.p?'YOU':n?.room?.players[i]?.offline?'OFFLINE':(v.ai||s.crossing||this.opts?.rivals)&&!this.review?'AI':FACTIONS[v.faction].name}</small></div>`).join('')
  if(this.lastNames!==line){$('foes').innerHTML=line;this.lastNames=line}
  this.groupHUD(own);if(!this.dispatchUI)progress(this,own)
  if(s.series>=6)townChange(this,own)
  if(this.arsenal)arsenalHUD(this)
  if(this.tech!=null){
   const bits=techMask(s,this.p)
   if(bits!==this.tech){
    const gained=bits&~this.tech
    this.tech=bits;this.roster=roster(s,this.p)
    if(!this.review)this.notify(gained?'Captured plans · amber cards in Units and Tier II':'Foreign factory plans lost')
    this.catalog(this.tab);return
   }
  }
  for(let k of this.roster[this.tab]){
   let b=$('buy-'+k),q=0,progress=0,active=0
   for(let e of own){if(e.type===k){active++;if(e.build<1){q++;progress=Math.max(progress,e.build)}}
    if(e.queue.length){q+=e.queue.filter(ty=>ty===k).length;if(e.queue[0]===k)progress=Math.max(progress,e.progress)}}
   const why=reason(s,this.p,k)
   if(s.map===10)b.classList.toggle('nextBuild',k===this.nextFacility)
   b.classList.toggle('locked',!!why);b.classList.toggle('placing',this.mode==='build'&&this.blue===k)
   const label=q?'×'+q:''
   if(b.querySelector('i').textContent!==label)b.querySelector('i').textContent=label
   b.querySelector('u').style.width=progress*100+'%'
   if(this.tab===2){
    const locate=$('locate-'+k)
    locate.hidden=!active
    if(active&&locate.querySelector('b').textContent!==String(active)){
     locate.querySelector('b').textContent=active
     locate.setAttribute('aria-label','Select and centre '+D[k].name+' · '+active+' in the field')
    }
   }
  }
  const pow=sim.powerReason(s,this.p),f=FACTIONS[pl.faction]
  if(this.lastPower!==pow){
   this.lastPower=pow
   $('ability').classList.toggle('ready',!pow)
   $('ability').innerHTML=mark(pl.faction,27)+`<div>${f.ability}<small>${pow||(this.touchInput?'Ready':'Ready · Q')}</small></div>`
  }
  const objective=this.prefs.hints&&!this.review&&this.callbacks.hint?.(s,this)
  let hint=''
  if(pl.dead)hint='Core lost  /  Observing the remaining forces'
  else if(objective)hint=objective
  else if(pl.used>pl.power)hint='Low power  /  Add a reactor to restore the grid'
  else if(this.prefs.hints){
   const focus=this.selected[0]
   const single=focus?.p===this.p&&this.selected.length===1
   const ground=single&&s.series>=6?terrainHint(this,focus):''
   const foundry=s.series>=7&&s.map===10&&focus?.p>=0&&s.players[focus.p]?.faction===1&&
    (focus.type==='core'||focus.type==='reactor')&&!focus.memory
   if(single&&focus.quiet59>s.tick)hint='Silent · '+Math.ceil((focus.quiet59-s.tick)/10)+'s · Attack to fire'
   else if(single&&focus.smokeHit59?.until>s.tick)hint='Smoke reduced direct fire by '+Math.round(100*(1-focus.smokeHit59.scale))+'%.'
   else if(focus&&mendWindow(this,focus))hint=foundry?
    'Field Mend spent. Hit the Core within 5s of each strike to stop Reactor healing.':
    'Field Mend spent. Concentrate fire before it recharges. Ordinary repairs can continue.'
   else if(foundry)hint='Powered Foundry Reactors repair nearby structures and armour after 5s out of combat. Range · 8 tiles.'
   else if(ground)hint=ground
   else if(focus?.type==='block'&&towns(s))hint='Inside troops fire from cover. Engineers reinforce the block.'
   else if(focus?.type==='block')hint=focus.p===-1?'Send infantry to occupy this block. An Engineer can fortify it.':single?'Infantry fire from cover. Send an Engineer inside to fortify.':'Occupied city block.'
   else if(single&&focus.type==='factory'&&focus.techFaction!=null&&focus.techFaction!==pl.faction)hint=this.arsenal?
     pl.tech.salvage[focus.techFaction]?'Factory plans retained even if you lose this building.':'Hold the Factory with a powered Research Centre for 60s to keep its plans.':
     FACTIONS[focus.techFaction].name+' plans unlocked while you hold this Factory.'
   else if(single&&this.arsenal&&focus.type==='artillery')hint='Research III to hold a shot. Activate IV at a site to fire a Late Salvo.'
   else if(single&&this.arsenal&&focus.type==='lab')hint='Research III here. Survey a site to unlock IV and operate it to reach V.'
   else if(this.assist&&single&&focus.p===this.p&&focus.type==='core')hint=pl.used>pl.power?'Defences offline · add Power. Repair costs 20 credits/s.':this.staging57?'Recall gathers idle fighters at the Core. Their patrol area will be exposed.':s.series>=7&&this.airAlert?'Intercept commits every listed pilot to pursue visible Bellwethers. Recall brings idle wings back.':s.series>=6?'Flak breaks tight Veil bursts. Recall fighters. Repair costs 20 credits/s.':'Flak targets aircraft. Sentries cover ground. Repair costs 20 credits/s.'
   else if(single&&focus.type==='engineer')hint='Fortify your buildings or capture a rival structure or ground unit at close range.'
   else if(single&&focus.type==='miner'&&s.frontier)hint=focus.retreating?'Taking cover. Mining resumes after four seconds clear of fire.':
    focus.order!=='harvest'?'Select Harvest to resume mining.':(this.touchInput?'Tap':'Right-click')+' flux to mine or a Refinery to deliver. Gold pays 50% more.'
   else if(single&&s.frontier&&focus.type==='spire')hint='Place a Refinery here, then select it to train a local Harvester.'
   else if(!this.touchInput&&single&&focus.type==='miner')hint=focus.order==='harvest'?'Right-click a flux deposit to redirect. Right-click a Refinery to deliver.':'Select Harvest to resume collecting flux.'
   else if(!this.touchInput&&single&&producers.includes(focus.type)&&D[focus.type].building&&focus.build===1)hint='Right-click to set a rally point. Shift-click a unit to queue up to five.'
   else if(!this.touchInput&&focus?.p===this.p&&!D[focus.type].building&&s.tick<200&&!s.crossing)hint='Arrows move · A then click to attack · S stops.'
   else if(focus?.type==='bridge')hint='Break the crossing to stop armour and let ships through.'
   else if(single&&isTransport(focus))hint=focus.passengers?.length?'Move to clear ground, then choose Unload.':isAPC(focus)?'Select infantry, then use Load on this APC.':'Select land troops, then use Load on this transport.'
   else if(single&&tactics[focus.type]&&(s.extended||focus.type==='mole'||focus.type==='marine'))hint=tactics[focus.type]
   else if(focus?.p===this.p&&this.selected.length===1&&focus.type==='carrier')hint='Produce Shrikes here, even at sea.'
   else if(s.map===10&&!own.some(e=>e.type==='reactor'&&e.build===1))hint='Build a Reactor to power your first Refinery.'
   else if(s.map===10&&!own.some(e=>e.type==='refinery'&&e.build===1))hint='Place your Refinery near the turquoise flux beds.'
   else if(!own.some(e=>e.type==='miner'))hint='Train a Harvester to restore flux income.'
   else if(!own.some(e=>e.type==='refinery'))hint='Rebuild your Refinery to collect flux.'
   else if(s.tick<1400&&!own.some(e=>e.type==='barracks'))hint='Choose Barracks and place it near your Core.'
   else if(s.tick<500&&own.some(e=>e.type==='barracks'&&e.build<1))hint='Your Barracks is under construction.'
   else if(s.tick<500&&!own.some(e=>e.type==='factory'))hint='Train Rangers under Units. Add a Factory for vehicles.'
   else if(s.map>=3&&s.tick<170&&!this.selected.length&&this.tab===2)hint='Use the count to find a unit. Choose its card to build more.'
   else if(this.mapLocked&&own.some(e=>e.type==='radar'&&e.build===1))hint=this.linkIssue()+' · unlock the tactical map.'
   else if(this.mapLocked&&(s.dominion||s.tick<520))hint='Scout to uncover terrain. Radar unlocks the Satellite.'
   else if(s.dominion&&s.crownOwner>=0&&s.crownOwner!==this.p)hint='Break the leader’s hold. '+(this.touchInput?'Open Map':'Press V')+' to locate a Spire.'
   else if(s.frontier&&!pl.fields&&s.tick%240<140)hint='Scout beyond the Spires. Gold flux pays 50% more.'
   else if(s.map===10&&sim.ceasefire(s))hint=sim.reachTraits[pl.faction]
   else if(s.map===9&&!pl.spires&&s.tick<520)hint=this.touchInput?'Open Map. Hold a gold Spire with ground troops for 6s.':'Press V. Send ground troops to a gold Spire and hold it for 6s.'
   else if(wetMap(s.map)&&s.tick<310)hint='Attack a bridge to block armour and open a sea route.'
   else if(s.tick<1100&&!pl.spires)hint='Hold a gold Spire for '+(s.map===10&&pl.faction===0?3:6)+' seconds to capture it.'
  }
  write('tips',this.mode&&!(objective&&s.tick<200)?'':hint)
  $('retryPosition').hidden=!(pl.dead&&!this.review&&!n&&this.tape.origin&&this.opts?.takeover)
  if(this.assist&&!pl.dead&&s.winner===null)watchCore(this,own,write)
  const defending=this.coreWarning&&!this.mode&&this.selected.length===1&&this.selected[0].p===this.p&&this.selected[0].type==='core'
  if(s.series>=8){
   const calm=!!this.staging57&&!this.threat
   $('alarmJump').classList.toggle('staging57',calm)
   const hint=calm?'Review idle fighters at the Core (G)':'Go to the last attack (G)'
   if($('alarmJump').title!==hint)$('alarmJump').title=hint
  }
  $('alarmJump').hidden=pl.dead||defending||!this.coreWarning&&(!this.lastAlert||this.t>this.mapAlarmUntil)
  if(n){
   const behind=n.targetTick()-s.tick
   if(!this.synced&&!n.catchingUp&&n.status==='online'&&n.targetTick()>0&&behind<=25)this.synced=true
   const lag=n.catchingUp||n.status!=='online'||behind>25||!this.synced
   if(lag&&this.opening)this.setMode('')
   $('syncNotice').hidden=!lag
   if(lag)write('syncNotice',n.catchingUp?'Restoring match…':n.status!=='online'?'Reconnecting · orders paused':behind>25?'Catching up   '+time(s.tick)+' / '+time(n.targetTick()):'Connecting to match…')
  }
  if(this.alerts.some(a=>a.end<this.t)){this.alerts=this.alerts.filter(a=>a.end>=this.t);this.alertUI()}
  if(this.radio86){
   const call=radio86(this)
   if(call){write('squadStatus86',call.text);cue(call.warning?'radioWarning':'radio')}
  }
  if(s.initiative>=3&&$('rescueClock86'))write('rescueClock86',Math.ceil((s.chronicle[this.p].drone.deadline-s.tick)/10)+'s')
  this.selectionHUD();this.reviewHUD()
  this.callbacks.onHUD?.(s,this)
  this.lesson?.show(own)
  if(this.dispatchUI)dispatchHUD(this)
 }
 // A restored context has empty pixels even when its dimensions are
 // unchanged. Keep all three views covered until every sight layer is back.
 watchCanvases(){
  const options={signal:this.ctrl.signal},lost=new Set()
  const invalidate=()=>{
   this.needsPaint=true;this.prevMap=null;this.nextHud=0
   this.refreshChart?.()
  }
  for(const cv of [this.history,this.fog,this.softHistory,this.mask]){
   if(!cv)continue
   cv.addEventListener?.('contextlost',()=>{
    lost.add(cv);this.fogUnavailable=true;invalidate()
   },options)
   cv.addEventListener?.('contextrestored',()=>{
    lost.delete(cv)
    if(lost.size)return
    this.resetMask=true
    this.fogUpdate(true)
    this.fogUnavailable=false;invalidate()
   },options)
  }
  this.cv.addEventListener?.('contextrestored',()=>{this.landMemo=null;invalidate()},options)
  this.mc.canvas.addEventListener?.('contextrestored',invalidate,options)
  // A procedural fallback may itself be a canvas. An ImageBitmap cannot
  // lose its 2D context and requires no listener.
  this.terrain.addEventListener?.('contextrestored',()=>{
   const image=makeTerrain(landscape(this.s))
   this.terrain.getContext('2d').drawImage(image,0,0,this.terrain.width,this.terrain.height)
   image.width=image.height=1
   this.landMemo=this.thumb=null;invalidate()
  },options)
 }
 // Keep a local, saveable cell history. The current sight mask can never
 // erase the unknown layer, even in placement mode or on the fitted chart.
 reveal(initial=false){
  const h=this.history.getContext('2d'),scale=this.fogScale,size=this.side*scale
  if(initial){
   // Dappled blue-black chart stock. The pattern has no map data in it.
   // Write directly to this surface. A second canvas and createPattern()
   // can trigger a synchronous texture readback during WebKit startup.
   const grain=h.createImageData(size,size),pix=grain.data
   let seed=2089
   for(let i=0;i<pix.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223|0
    const light=seed>>>29
    pix[i]=8+light;pix[i+1]=14+light;pix[i+2]=19+light;pix[i+3]=255
   }
   h.putImageData(grain,0,0)
   // Restore contiguous surveyed runs together on a saved or resumed game.
   for(let i=0;i<this.explored.length;){
    if(!this.explored[i]){i++;continue}
    const start=i
    do{i++}while(i%this.side&&this.explored[i])
    h.clearRect(start%this.side*scale,Math.floor(start/this.side)*scale,(i-start)*scale,scale)
   }
   this.bridgeView={map:this.s.map,geom:0,entities:bridgesFor(this.s.map).map((b,bridgeIndex)=>{
    const record=this.intel.bridges[bridgeIndex]
    return {type:'bridge',x:b.x,y:b.y,bridgeIndex,hp:record?.hp??1,maxHp:record?.maxHp??1,known:!!record}
   })}
   this.dirtyHistory=true
  }
  if(this.dispatchUI)projectTerrain(this)
  const own=this.own(),player=this.s.players[this.p],dark=player.used>player.power
  if(this.s.astra)own.push(...virtualEyes(this.s,this.p))
  h.save();h.globalCompositeOperation='destination-out';h.fillStyle='#000';h.beginPath()
  for(const e of own){
   if(e.hp<=0||e.embarked)continue
   const r=this.s.astra?(e.type?sight(this.s,e):e.r):e.build<1?3:e.type==='radar'&&dark?6:D[e.type].sight
   let changed=initial
   for(let y=Math.max(0,Math.floor(e.y-r));y<Math.min(this.side,e.y+r);y++){
    const sq=r*r-(y+.5-e.y)**2
    if(sq<=0)continue
    const spread=Math.sqrt(sq),end=Math.min(this.side,Math.round(e.x+spread))
    for(let x=Math.max(0,Math.round(e.x-spread));x<end;x++){
     const cell=y*this.side+x
     if(!this.explored[cell]){this.explored[cell]=1;changed=true}
    }
   }
   if(changed){
    this.dirtyHistory=true
    h.moveTo((e.x+r)*scale,e.y*scale)
    h.arc(e.x*scale,e.y*scale,r*scale,0,TAU)
   }
  }
  h.fill();h.restore()
  // Hidden resource depletion or a bridge collapsing behind the line must
  // not update the last observation. Only cache stationary geography.
  // Index ore by its stable map slot, not its identity. Network repair
  // replaces objects and solo saves round-trip through JSON.
  const {ore,spires,bridges}=this.intel
  if(this.oreSource!==this.s.ore){
   this.oreSource=this.s.ore
   this.oreIndex=new Map(this.oreSource.map((o,i)=>[o,i]))
  }
  for(let i=0;i<this.s.ore.length;i++){
   const o=this.s.ore[i]
   if((o.seen&(1<<this.p))&&ore[i]!==o.amount&&this.canInspect(o))ore[i]=o.amount
  }
  // A nearby cell can be explored while the landmark's actual centre
  // is still outside sight. Never infer a discovery from a rounded cell.
  for(const e of this.s.entities)if(e.type==='spire'&&!spires[e.id]&&this.canInspect(e))spires[e.id]=1
  for(const b of this.bridgeView.entities)if(this.canInspect(b)){
   const live=this.s.entities.find(e=>e.type==='bridge'&&e.bridgeIndex===b.bridgeIndex)
   if(!b.known||b.hp!==(live?.hp||0)||b.maxHp!==(live?.maxHp||1)){
    if(!b.known||(b.hp>0)!==(live?.hp>0))this.bridgeView.geom++
    b.known=true;b.hp=live?.hp||0;b.maxHp=live?.maxHp||1
    bridges[b.bridgeIndex]={hp:b.hp,maxHp:b.maxHp}
   }
  }
  return own
 }
 drawShroud(c,h,initial){
  const own=this.reveal(initial),scale=this.fogScale,size=this.side*scale
  const eyes=this.s.astra?[]:undefined
  bar(c,0,0,size,size,'#081521a6')
  if(!this.mask||this.resetMask){
   this.mask??=layer(224,224);this.resetMask=false
   const m=this.mask.getContext('2d'),g=m.createRadialGradient(112,112,0,112,112,112)
   m.clearRect(0,0,224,224)
   g.addColorStop(0,'#000');g.addColorStop(.81,'#000');g.addColorStop(1,'#0000')
   bar(m,0,0,224,224,g)
  }
  c.save();c.globalCompositeOperation='destination-out'
  for(const e of own){
   if(e.hp<=0||e.embarked)continue
   const radius=this.s.astra?(e.type?sight(this.s,e):e.r):e.build<1?3:e.type==='radar'&&this.me.used>this.me.power?6:D[e.type].sight
   eyes?.push({x:e.x,y:e.y,r:radius})
   const x=e.x*scale,y=e.y*scale,r=scale*radius
   c.drawImage(this.mask,x-r,y-r,2*r,2*r)
  }
  c.restore()
  if(this.dirtyHistory){
   this.softHistory??=layer(size,size)
   const edge=this.softHistory.getContext('2d')
   edge.clearRect(0,0,size,size)
   edge.save();edge.filter='blur('+scale+'px)';edge.drawImage(h.canvas,0,0);edge.restore()
   // Feather only inwards. The untouched mask on top keeps unexplored
   // ground opaque even at the outer edges of the world.
   edge.drawImage(h.canvas,0,0)
   this.dirtyHistory=false
  }
  c.drawImage(this.softHistory,0,0)
  return eyes
 }
 fogUpdate(initial=false){
  if(this.fogUnavailable&&!initial){
   if(this.shroud)this.reveal()
   return
  }
  const c=this.fog.getContext('2d'),h=this.history.getContext('2d')
  c.clearRect(0,0,this.side*this.fogScale,this.side*this.fogScale)
  if(this.review||this.me.dead||this.s.winner!==null)return
  if(this.shroud)return this.drawShroud(c,h,initial)
  if(initial){
   bar(h,0,0,this.side*this.fogScale,this.side*this.fogScale,'#051117')
   for(let i=0;i<this.explored.length;i++)if(this.explored[i])h.clearRect(i%this.side*this.fogScale,Math.floor(i/this.side)*this.fogScale,this.fogScale,this.fogScale)
  }
  const own=this.own()
  for(let e of own){
   const r=e.build<1?3:e.type==='radar'&&this.me.used>this.me.power?6:D[e.type].sight
   for(let y=Math.max(0,Math.floor(e.y-r));y<Math.min(this.side,e.y+r);y++){
    const wd=Math.sqrt(r*r-(y+.5-e.y)**2)
    for(let x=Math.max(0,Math.round(e.x-wd));x<Math.min(this.side,Math.round(e.x+wd));x++){
     let i=y*this.side+x;if(!this.explored[i]){this.explored[i]=1;initial=true;h.clearRect(x*this.fogScale,y*this.fogScale,this.fogScale,this.fogScale)}
    }
   }
  }
  bar(c,0,0,this.side*this.fogScale,this.side*this.fogScale,'#09151c84')
  if(initial||!this.softHistory){
   this.softHistory??=layer(this.side*this.fogScale,this.side*this.fogScale)
   const blur=this.softHistory.getContext('2d')
   blur.clearRect(0,0,this.side*this.fogScale,this.side*this.fogScale);blur.filter='blur(4px)';blur.drawImage(this.history,0,0)
  }
  c.save();c.globalAlpha=this.s.frontier?.78:.62;c.drawImage(this.softHistory,0,0);c.globalAlpha=1
  c.globalCompositeOperation='destination-out'
  for(let e of own){
   let x=e.x*this.fogScale,y=e.y*this.fogScale,r=this.fogScale*(e.build<1?3:e.type==='radar'&&this.me.used>this.me.power?6:D[e.type].sight)
   if(!this.mask||this.resetMask){
    this.mask??=layer(264,264);this.resetMask=false
    const m=this.mask.getContext('2d'),g=m.createRadialGradient(132,132,120*.81,132,132,132)
    m.clearRect(0,0,264,264)
    g.addColorStop(0,'#000');g.addColorStop(1,'#0000');bar(m,0,0,264,264,g)
   }
   c.drawImage(this.mask,x-r*1.1,y-r*1.1,r*2.2,r*2.2)
  }
  c.restore()
 }
 mini(){
  if(this.mapLocked)return
  const {cam}=this
  const key=[this.s.tick,cam.x,cam.y,cam.z,this.w,this.h,this.selected]
  if(this.prevMap&&!this.pulses.length&&this.t>this.mapAlarmUntil&&key.every((v,i)=>v===this.prevMap[i]))return
  this.prevMap=this.t<this.mapAlarmUntil||this.pulses.length?null:key
  const c=this.mc,w=c.canvas.width,h=c.canvas.height,x=w/this.side,y=h/this.side
  if(!this.thumb){
   const tile=this.thumb=layer(w,h)
   const paint=()=>{const a=tile.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(this.terrain,0,0,w,h)}
   tile.addEventListener?.('contextrestored',()=>{paint();this.prevMap=null},{signal:this.ctrl?.signal})
   paint()
  }
  c.drawImage(this.thumb,0,0)
  if(wetMap(this.s.map)){
   c.save();c.scale(x,y)
   for(let e of this.shroud?this.bridgeView.entities:this.s.entities)if(e.type==='bridge'&&e.hp>0&&(!this.shroud||e.known)){crossing(c,this.s,e,'#182026',3.1);crossing(c,this.s,e,'#facd83',1.2)}
   c.restore()
  }
  chartBanks(c,pockets(this.s),x,y)
  if(this.fogUnavailable)bar(c,0,0,w,h,'#081521')
  else {c.globalAlpha=this.shroud?1:.72;c.drawImage(this.fog,0,0,w,h);c.globalAlpha=1}
  for(let o of this.s.ore)if(this.oreVisible(o))bar(c,o.x*x-2,o.y*y-2,o.rich?6:4,o.rich?6:4,o.rich?'#ffd25b':'#a0e0d8')
  this.s.starts.forEach((a,i)=>{if(this.knowsBase(i)&&!this.s.players[i].dead){c.strokeStyle=this.col(i);c.lineWidth=2.8;c.strokeRect(a.x*x-11,a.y*y-11,22,22)}})
  for(let e of this.known){
   if(e.type==='bridge')continue
   let px=e.x*x,py=e.y*y,n=D[e.type].building?8:5
   if(e.type==='spire'){c.save();c.translate(px,py);c.rotate(.7854);bar(c,-7,-7,14,14,'#101418');bar(c,-5.5,-5.5,11,11,this.col(e.p));c.restore()}
   else bar(c,px-n/2,py-n/2,n,n,this.col(e.p))
  }
  // One route stays legible on the small map even when the entire army is selected.
  const leader=this.selected.find(e=>e.p===this.p&&(this.wayPlan?.length||e.goal||e.rally||e.post))
  if(leader){
   const path=this.wayPlan?.length?this.wayPlan:leader.post?[leader.post]:[leader.goal||leader.rally,...(leader.waypoints||[])]
   const tint=leader.order?.startsWith('attack')?'#ffab72':this.color
   c.save();c.strokeStyle=tint;c.lineWidth=2.6;c.setLineDash([6,4])
   c.beginPath();c.moveTo(leader.x*x,leader.y*y)
   for(const a of path)c.lineTo(a.x*x,a.y*y)
   c.stroke();c.setLineDash([])
   for(const a of path)ellipse(c,a.x*x,a.y*y,4.5,4.5,'#0c1b22',tint,2.5)
   c.restore()
  }
  for(const e of this.selected){
   const r=this.selected.length>8?4:7
   ellipse(c,e.x*x,e.y*y,r,r,null,'#fff',2)
  }
  for(const pulse of this.pulses){
   const life=pulse.end-this.t
   if(life<=0||life>.7||pulse.label)continue
   const r=4+13*life
   ellipse(c,pulse.x*x,pulse.y*y,r,r,null,pulse.color,2.5)
  }
  if(this.lastAlert&&this.t<this.mapAlarmUntil){
   const r=(this.t*1.15)%1
   ellipse(c,this.lastAlert.x*x,this.lastAlert.y*y,12+r*28,12+r*28,null,'#ff825a',4*(1-r)+1)
  }
  if(this.arsenal)mapSites(c,this,x,y,1,true)
  let a=this.world({x:0,y:0})
  c.strokeStyle='#fff';c.lineWidth=2.4;c.strokeRect(a.x*x,a.y*y,this.w/this.cam.z/X*x,this.h/this.cam.z/Y*y)
 }


 event(ev){
  if(!this.review&&ev.mistSeen!=null&&!(ev.mistSeen&(1<<this.p)))return
  if(ev.type==='withdraw61'){
   if(ev.p===this.p&&!this.review){
    const move=ev.gun?'Rear guard covering':ev.cover?'No covering shot · silent':'Silent withdrawal'
    this.notify(move+' · '+ev.count+(ev.smoke?' · Smoke deployed':ev.requested?' · Smoke unavailable':''),'#a0f5d0',3)
   }
   return
  }
  if(ev.type==='slab61'||ev.type==='cook61'||ev.type==='glance61'||ev.type==='fracture60'&&this.s.series>=12){
   // The fragment must have a visible path of its own. Its parent shot
   // must also have reached the effect layer through the normal fog checks.
   const glance=ev.type==='glance61'
   const known=this.review||visible(this.s,this.p,ev.x,ev.y)&&(!glance||
    visible(this.s,this.p,ev.sx,ev.sy)&&visible(this.s,this.p,ev.tx,ev.ty))
   if(known){
    const pt=this.screen(ev)
    if(pt.x>-65&&pt.y>-90&&pt.x<this.w+65&&pt.y<this.h+90){
     this.fx.push(ev,null,this.s)
     if(ev.type==='cook61'||ev.type==='slab61')cue('explosion',pt.x/this.w*2-1,ev.unit,this.cam.z)
    }
   }
   if(ev.type!=='fracture60')return
  }
  if(ev.type==='field58'){
   if(ev.p===this.p&&!this.review){
    this.notify(ev.reason||(ev.dig?'Earthwork ready · 45s of cover':ev.quietCount61>1?'Smoke · '+ev.quietCount61+' holding fire · Move to withdraw':this.s.series>=10?'Smoke · move quietly or Attack to fire':'Smoke deployed · firing reveals you'),ev.reason?'#ffdc90':'#a0f5d0',3)
    if(!ev.reason)this.pulse(ev,'#a0f5d0')
   }
   return
  }
  if(ev.type==='escape60')return
  if(ev.type==='fracture60'){
   if(ev.p===this.p&&!this.review){
    this.pulse(ev,'#ffad7c')
    this.notify(ev.stage===1?'Roof lost · Evacuate before the block falls':'Collapse in 3s or less · Evacuate now','#ffad7c',3)
   }
   return
  }
  if(ev.type==='saved57')return
  if(ev.type==='takeCover'){
   if(ev.p===this.p&&!this.review){
    const line=ev.truce?'Take cover after the ceasefire':ev.count?ev.count+' of '+ev.total+' moving to cover':'No safer spot against visible fire · orders kept'
    this.notify(line,ev.count?'#a0f5d0':'#ffdc90')
   }
   return
  }
  if(ev.type==='coreShield'){
   if(!this.review&&ev.p===this.p){
    this.pulse(ev,'#a1fafa')
    this.notify('Core shield · 75% less damage for 4s','#a1fafa',3.5)
   }
   return
  }
  if(ev.type==='intercept')return interceptCall(this,ev)
  if(ev.type==='legacy')return unitStory(this,ev)
  if(this.arsenal&&techEvent(this,ev))return
  const own=ev.p===this.p,k=ev.type,pt=this.screen(ev),inView=pt.x>-65&&pt.y>-90&&pt.x<this.w+65&&pt.y<this.h+90,pan=pt.x/this.w*2-1
  if(!this.review&&k==='seized'&&(own||ev.previous===this.p)){
   this.notify(D[ev.unit].name+(own?' captured':' lost to an Engineer'),own?this.color:'#ffad7c')
   this.pulse(ev,own?this.color:'#ffad7c')
   cue(own?'capture':'alarm')
   return true
  }
  if(k==='breach'&&own&&!this.review){
   this.lastAlert={x:ev.x,y:ev.y,unit:ev.unit}
   $('alarmText').textContent='Engineer breaching '+D[ev.unit].name
   this.mapAlarmUntil=this.t+6
   this.pulse(ev,'#ffad7c');cue('alarm')
   return true
  }
  if(k==='reinforced'&&own&&!this.review)this.notify(D[ev.unit].name+' fortified',this.color)
  if(k==='survey'){
   if(!own||this.review||this.me.dead)return
   const sector='ABCDEF'[Math.floor(ev.x/40)]+(1+Math.floor(ev.y/40))
   this.notify('Gold flux in '+sector+' · +50% credits','#ffdc81')
   this.pulse(ev,'#ffcf59')
   return
  }
  if((this.s.map===10||this.shroud)&&!this.review&&!own&&k!=='lost'&&!visible(this.s,this.p,ev.x,ev.y))return
  if(!this.review&&!own&&!['collapsed','lost','capture','ability'].includes(k)&&!visible(this.s,this.p,ev.x,ev.y))return
  if(this.cameraMode&&k==='fire'&&ev.target57)exchange57(this,ev)
  // Visible fire must not trace a shot to an unseen endpoint.
  const trace=inView&&(!this.shroud||k!=='fire'||visible(this.s,this.p,ev.tx,ev.ty))
  if(trace)this.fx.push(ev,this.col(ev.p),this.s)
  const combat=k==='fire'||k==='hit'||k==='explosion'
  const heard=combat?pt.x>=0&&pt.x<this.w&&pt.y>=0&&pt.y<this.h:inView
  if((heard||own||k==='lost')&&(own||!['built','income'].includes(k))){
   let sweep=0
   // A motor may pan only along a fully visible run. Hit events contain
   // the attacker's location too, which must never steer an impact sound.
   if(heard&&trace&&k==='fire'&&!this.reduced&&
      ['rocket','carrier','fighter','shrike','undertow'].includes(ev.unit)){
    const end=this.screen({x:ev.tx,y:ev.ty})
    if(end.x>=0&&end.x<this.w&&end.y>=0&&end.y<this.h&&
       (this.shroud||this.review||visible(this.s,this.p,ev.tx,ev.ty)))sweep=(end.x-pt.x)*2/this.w
   }
   cue(k,heard?pan:0,ev.unit,heard?this.cam.z:0,
    heard&&combat?Math.hypot(ev.x-this.cam.x,ev.y-this.cam.y):0,sweep)
  }
  if(k==='income'&&own)this.pulses.push({x:ev.tx,y:ev.ty,end:this.t+1.5,label:'+'+ev.amount,color:'#adffed'})
  if(k==='fire'||k==='hit')this.hot=Math.min(1,this.hot+.12)
  if(!this.review&&k==='hit'&&own&&(D[ev.unit]?.building||ev.unit==='miner')){
    if(this.t>=this.nextAlarm||ev.unit==='core'&&this.lastAlert?.unit!=='core'){
     this.lastAlert={x:ev.x,y:ev.y,unit:ev.unit}
     $('alarmText').textContent=D[ev.unit].name+' under attack'
     this.mapAlarmUntil=this.t+10
     if(ev.unit!=='core')cue('alarm') // The director grades Core damage on every hit.
     this.nextAlarm=this.t+6
    }
  }
  if(k==='ability'){
    const observed=noteMend(this,ev)
    this.notify(this.s.players[ev.p].name+'   /   '+FACTIONS[ev.faction].ability+(observed?' spent · 90s recharge':''),this.col(ev.p))
    this.fx.ring(ev.x*X,ev.y*Y,ev.faction===0?113:215,this.col(ev.p),1.2)
    if(ev.faction===2){this.fx.blast(ev.x*X,ev.y*Y,2.1,true);cue('explosion',inView?pan:0,'tank')}
    cue(['tailwind','mend','bloom'][ev.faction],inView?pan:0)
  }
  if(k==='explosion'&&inView&&this.prefs.shake&&!this.reduced)this.shake=Math.max(this.shake,(D[ev.unit].building?6:1.7)*(this.touchInput?.22:.7))
  if(k==='built'&&own&&D[ev.unit].building){
   if(ev.unit==='satellite'&&this.mapLocked)this.notify('Satellite built · restore power to link the map','#efb16a')
   else if(ev.unit!=='satellite')this.notify(D[ev.unit].name+' online',this.color)
  }
  if(k==='capture')this.notify(own&&this.s.frontier?'Spire secured · select it to place a Refinery':this.s.players[ev.p].name+' captured '+spireName(this.s,ev.id),this.col(ev.p))
  if(k==='collapsed')this.notify('Bridge lost · sea route open','#ffd38d')
  if(k==='deploy'&&own)this.notify('Mole deploying · forward factory',this.color)
  if(k==='loaded'&&own)this.notify(ev.unit==='block'?'Garrison in position':'Troops aboard',this.color)
  if(k==='unloaded'&&own)this.notify(ev.unit==='block'?'Block evacuated':'Troops disembarked',this.color)
  if(k==='lost')this.notify(this.s.players[ev.p].name+' eliminated',this.col(ev.p))
  return true
 }
 update(dt){
  const {s,net}=this
  let i=0
  if(!net&&!this.blocked&&!this.reviewPaused&&this.seekTick==null)this.acc+=Math.min(.35,dt)*10*this.speed
  const target=net?net.targetTick():(this.seekTick??Math.min(this.filming61?.end??this.review?.end??Infinity,s.tick+Math.floor(this.acc)))
  if(!net)this.acc%=1
  const backlog=(net||this.seekTick!=null)&&target>s.tick+2,deadline=backlog?performance.now()+8:Infinity
  while(s.tick<target&&s.winner===null&&i++<120){
   if(i>1&&backlog&&performance.now()>=deadline)break
   if(target===s.tick+1){
    this.prior.clear();for(let e of this.shroud?this.known||[]:s.entities)if(!D[e.type].building)this.prior.set(e.id,{x:e.x,y:e.y})
    const drone=s.chronicle?.[this.p]?.drone
    if(drone)this.prior.set('drone',{x:drone.x,y:drone.y})
    // Preserve elapsed fractional tick across frames, including 120 Hz displays.
    this.blendAt=this.t-(!net&&this.seekTick==null?this.acc/(10*this.speed):0)
   }
   this.callbacks?.beforeOrders?.()
   const orders=this.review?this.review.orders[s.tick]||[]:net?net.commandsAt(s.tick):this.input.splice(0)
   if(!this.review&&!net&&this.opts?.rivals&&s.tick%10===0){
    for(let j=0;j<3;j++)if(j!==this.p&&!s.players[j].dead){
     const policy=rivals[s.players[j].faction]
     for(const cmd of policy(s,j,this.brains[j]))orders.push(s.initiative?{...cmd,p:j,routine:true}:{...cmd,p:j})
    }
   }
   if(!net&&!this.review)this.callbacks.beforeStep?.(s,this,orders)
   if(!this.review&&orders.length)this.tape.orders[s.tick]=orders
   if(this.review?.history61)decide61(this)
   step(s,orders);net?.report(s)
   if(s.legacy86)witness55(this)
   if(s.series>=8)remember57(this)
   if(s.series>=10)mark59(this)
   if(s.series>=12&&!net&&!this.review)observe61(this,orders)
   this.openingTicket?.(orders)
   if(this.dispatchUI&&!this.review&&!this.practice&&(s.tick%10===0||s.winner!==null)){
    markDispatch(this,project(this));recordEvidence(this)
   }
   if(s.legacy86&&(s.tick%100===0||!this.tape.formation))sampleFormation(this)
   if(s.tick<target&&this.shroud)this.reveal()
   if(!net)this.callbacks.afterStep?.(s,this)
   if(this.review){
    if(s.tick%400===0&&this.checkpoints.size<90)this.checkpoints.set(s.tick,structuredClone(s))
   }else if(s.tick-(this.tape.clashes.at(-1)?.tick??-900)>365){
    const ev=s.events.find(e=>(e.type==='fire'||e.type==='ability')&&(e.mistSeen==null||e.mistSeen&(1<<this.p)))
    if(ev)this.tape.clashes.push({tick:s.tick,x:ev.x,y:ev.y})
   }
   if(target-s.tick<3){
    const events=s.events.filter(ev=>this.event(ev))
    if(!this.review&&events.length)this.callbacks.onEvents?.(s,events,this)
   }
   if((this.review?.history61?.at===s.tick&&this.review.history61.kind!=='uma')&&this.seekTick==null&&!this.clean59&&!this.filming61){
    this.acc=0;this.reviewPaused=true;this.nextHud=0;break
   }
   if(this.practice?.score)break
   if(!net&&!this.review&&!this.practice&&s.tick%200===0)this.callbacks.save()
  }
  if(this.review&&this.seekTick!=null&&(s.tick>=this.seekTick||s.winner!==null)){
   this.seekTick=null
   if((this.review.iltani60||this.review.history61)&&this.reduced)direct59(this,0,true)
  }
  if(i||!this.known||this.me!==s.players[this.p]){
   const hadSelection=this.selected.length
   this.me=s.players[this.p]
   const eyes=this.fogUpdate()
   this.syncLink?.()
   this.known=this.observed(eyes)
   this.selected=this.selected.map(a=>this.known.find(b=>b.id===a.id&&!b.memory)).filter(Boolean)
   // Never retain a captured unit in a mixed force or let an enemy
   // invalidate contextual orders for the remaining friendly members.
   if(this.selected.length>1&&!this.review)this.selected=this.selected.filter(e=>e.p===this.p)
   if(this.ordersOpen&&(this.me.dead||s.winner!==null||hadSelection&&!this.selected.length))closeOrders(this)
   if(this.me.dead&&this.mode||hadSelection&&!this.selected.length&&['move','attack','rally','load',...tacticalModes].includes(this.mode))this.setMode('')
  }
  if(!this.nextHud||this.t>=this.nextHud){this.hud();this.nextHud=this.t+.09;tension(this.hot)}
  this.hot=Math.max(0,this.hot-dt*.14)
  if(this.arrowOrders?.size&&this.t>=this.arrowNext)this.arrowStep()
  const c=this.cam,m=this.mouse,key=this.pressed
  const pan=(a,b,edge)=>key.has(a)||key.has(b)||!this.touchInput&&this.prefs.edge&&m&&!this.drag&&edge?1:0
  if(!this.blocked){
   if(!this.cameraMode&&!this.review&&!this.introInterrupted)this.callbacks.onCameraFrame?.(this,dt)
   const dx=pan('d','arrowright',m?.x>this.w-9)-pan('a','arrowleft',m?.x<9)
   const dy=pan('s','arrowdown',m?.y>this.h-9)-pan('w','arrowup',m?.y<9)
   if(this.broadcast){
    if(dx||dy||this.drag?.pan||this.cameraMode)this.setBroadcast(false)
    else this.broadcastFrame(dt)
   }
   if(this.cameraMode){
    if((dx||dy)&&this.trackId)this.track(null)
    this.follow(dt)
   }
   c.x+=dx*715*dt*this.prefs.pan/c.z/X
   c.y+=dy*715*dt*this.prefs.pan/c.z/Y
  }
  this.zoom(1)
  this.hover=m&&!this.cameraMode&&(!this.mode||this.mode==='attack'||this.mode==='load'||tacticalModes.includes(this.mode))&&(!this.drag||this.drag.pan||this.drag.touch)?this.find(this.world(m)):null
  let cursor=this.mode?'crosshair':this.drag?.pan?'grabbing':this.cameraMode?'grab':this.hover?'pointer':'default'
  if(!this.review&&!this.cameraMode&&m&&!this.touchInput&&!this.drag){
   const pt=this.world(m),subject=this.hover
   if(this.mode==='build'&&!this.opening&&!this.placeable(this.placementPoint(pt)))cursor='not-allowed'
   else if(this.mode==='load')cursor=subject?.p===this.p&&this.boardable(subject)?'copy':'not-allowed'
   else if(!this.mode&&subject&&this.selected.some(e=>e.p===this.p&&!D[e.type].building)){
    if(subject.p===this.p&&this.boardable(subject))cursor='copy'
    else if(subject.p>=0&&subject.p!==this.p&&subject.type!=='spire')cursor='crosshair'
   }
  }
  if(this.cv.style.cursor!==cursor)this.cv.style.cursor=cursor
 }
 render(dt){
  const {c,s,cam,selected,hover,mouse,w,h,dpr}=this,z=cam.z,pt=mouse&&this.placementPoint(this.world(mouse))
  c.setTransform(dpr,0,0,this.scaleY||dpr,0,0)
  c.save()
  this.shake*=Math.exp(-11*dt)
  if(this.shake<.01)this.shake=0 // Stop subpixel jitter from invalidating idle terrain.
  c.translate(w/2+(Math.random()-.5)*this.shake,h/2+(Math.random()-.5)*this.shake);c.scale(z,z);c.translate(-cam.x*X,-cam.y*Y)
  // Crop before scaling, keeping a gutter for shake and interpolation.
  const tx=Math.max(0,Math.floor(cam.x*X-w/2/z-22)),ty=Math.max(0,Math.floor(cam.y*Y-h/2/z-22))
  const tw=Math.min(this.side*X-tx,Math.ceil(w/z+46)),th=Math.min(this.side*Y-ty,Math.ceil(h/z+46))
  // A larger field uses a denser logical grid per background pixel. Actors,
  // surf, bridges, targeting, fog and controls still use native coordinates.
  const level=this.detail??2
  const k=this.terrain.width/(this.side*X)
  landLayer(this,tx,ty,tw,th,k,level)
  if(wetMap(s.map)){
   const waterView={x:tx,y:ty,w:tw,h:th,z,level,reduced:this.reduced}
   c.save();drawSea(c,s,this.reduced?0:this.t,waterView)
   drawOcean(c,s,this.t,waterView);drawBridges(c,this.shroud?this.bridgeView:s,this.t);c.restore()
  }
  const sky=forecast(s),banks=pockets(s),skyTime=this.reduced?0:this.t
  const sharedLight=level&&scatter60&&z>.41
  if(!sharedLight){
   if(sky!=='sun')sunlight(c,sheet,s.map,skyTime,tx,ty,tw,th,z,level)
   if(sky)daylight(c,sky,tx,ty,tw,th)
  }else if(sky&&z<.55){
   // Fade the far-view sky tint as the pressure field comes into focus.
   const opacity=c.globalAlpha
   c.globalAlpha=opacity*(.55-z)/.14
   daylight(c,sky,tx,ty,tw,th)
   c.globalAlpha=opacity
  }
  const within=(e,pad=130)=>Math.abs(e.x-cam.x)*X<w/2/z+pad&&Math.abs(e.y-cam.y)*Y<h/2/z+pad
  digWorld(c,this,within,project(this))
  for(let o of s.ore)if(within(o,85)&&this.charted(o)){const seam=this.shroud?{...o,amount:this.knownAmount(o)}:s.map===10&&!this.review&&!visible(s,this.p,o.x,o.y)?{...o,amount:o.max}:o
   c.save();c.translate(o.x*X,o.y*Y)
   if(!drawSeam(c,seam,this.t,this.reduced))drawOre(c,seam,this.reduced?0:this.t)
   c.restore()}
  const building=this.mode==='build'
  if(banks.length)groundBanks(c,banks,within,z,skyTime)
  if(!this.review&&!this.me.dead){
   if(this.fogUnavailable)bar(c,tx,ty,tw,th,'#081521')
   else {
    if(building&&!this.shroud)c.globalAlpha=.78
    c.drawImage(this.fog,tx*this.fogScale/X,ty*this.fogScale/Y,tw*this.fogScale/X,th*this.fogScale/Y,tx,ty,tw,th)
    c.globalAlpha=1
   }
  }
  if(sky)cloudLayers(c,this,sky,level,0)
  if(this.arsenal)fieldSites(c,this,within)
  if(this.dispatchUI)fieldMarks(c,this,within)
  const ring=(e,r,col,fill=null,lw=1.4)=>ellipse(c,e.x*X,e.y*Y,r*X,r*Y,fill,col,lw/z)
  if(building)showLimit(c,this)
  if(!building&&!this.cameraMode){
   const lead=selected.find(e=>e.p===this.p&&e.post)
   if(lead){
    c.setLineDash([7/z,6/z]);ring(lead.post,7,this.color+'bd');c.setLineDash([])
    ring(lead.post,.48,this.color)
   }
   if(this.mode==='defend'&&pt){
    const at=hover&&canTarget(this,'defend',hover)?hover:pt
    ring(at,7,this.color+'b8',this.color+'12');ring(at,.48,this.color)
   }
   if(this.wayPlan?.length&&selected.length){
    c.save();c.lineWidth=2/z;c.strokeStyle='#efb16a';c.setLineDash([7/z,5/z])
    c.beginPath();c.moveTo(selected[0].x*X,selected[0].y*Y)
    for(const at of this.wayPlan)c.lineTo(at.x*X,at.y*Y)
    c.stroke();c.setLineDash([]);c.textAlign='center';c.font='bold '+(12/z)+'px Code,monospace'
    this.wayPlan.forEach((a,i)=>{
     ellipse(c,a.x*X,a.y*Y,10/z,10/z,'#171614','#efb16a',1.5/z)
     c.fillStyle='#fff6e9';c.fillText(i+1,a.x*X,a.y*Y+4/z)
    })
    c.restore()
   }
  }
  const blend=1-smooth((this.t-(this.blendAt??-1))*10*this.speed)
  const things=this.known.filter(e=>within(e,e.type==='bridge'?330:e.type==='spire'?210:140)).sort((a,b)=>Number(isAir(a))-Number(isAir(b))||a.y-b.y)
  foundations(c,things,z,level,s.map)
  this.fx.ground(c,s,things,dt,this.t,{x:tx,y:ty,w:tw,h:th,z,level,building,surface,remains,sky,camera:this.cameraMode,viewer:this.review?-1:this.p})
  for(let i=things.length-1;i>=0&&isAir(things[i]);i--){
   const e=things[i]
   if(e.memory)continue
   const old=this.prior.get(e.id)
   const x=(old?e.x+(old.x-e.x)*blend:e.x)*X,y=(old?e.y+(old.y-e.y)*blend:e.y)*Y
   airShadow60(c,e,this.col(e.p),this.t,x,y,level,this.reduced)
  }
  const historyVisible=this.review||this.me.dead||!this.fogUnavailable
  const age58=s.tick+Math.min(.999,1-blend),animate58=level>0&&!this.reduced,markers58=!this.cameraMode&&!this.clean59&&!building&&selected.some(u=>u.p===this.p&&D[u.type].infantry)
  const ruins58=historyVisible&&this.ruins58?.length
  if(ruins58&&!(s.series>=12))ground58(c,this.ruins58,within,age58,z,animate58,markers58,s.map)
  if(this.pits57?.length)groundView57(c,this.pits57,within,s.tick,z,
   markers58,animate58,s.map)
  // Show the ignition source even when the killing shell left a crater.
  if(ruins58&&s.series>=12)ground58(c,this.ruins58,within,age58,z,animate58,markers58,s.map)
  const falls61=historyVisible&&this.falls61?.length
  if(falls61)dangerView61(c,this.falls61,within,age58,z,animate58,!this.cameraMode&&!this.clean59)
  if(!s.ruins58&&this.wrecks86?.length&&!this.cameraMode)wreckView86(c,this.wrecks86,within,z)
  const record=s.chronicle?.[this.p]
  // Painter order places aircraft last. Pass through the low smoke once
  // before the first aircraft. Never project a hidden actor through it.
  let smokePending=historyVisible&&this.haze58?.length,lightPending=sharedLight
  const showSmoke=markers58||!this.cameraMode&&!this.clean59&&!building&&selected.some(u=>u.p===this.p&&u.type==='buggy')
  let labels=[],officerX,officerY
  for(let e of things){
   if((smokePending||lightPending)&&isAir(e)){
    if(smokePending)smoke58(c,this.haze58,within,age58,z,animate58,showSmoke,this.cameraMode)
    if(lightPending)sunlight(c,scatter60,s.map,skyTime,tx,ty,tw,th,z,level,sky)
    smokePending=lightPending=false
   }
   const d=D[e.type],team=this.col(e.p),sel=!building&&!this.cameraMode&&selected.includes(e),over=e===hover,spire=e.type==='spire',own=e.p===this.p
   const [rx,up]=itemBounds(e.type),old=this.prior.get(e.id)
   let x=(old?e.x+(old.x-e.x)*blend:e.x)*X,y=(old?e.y+(old.y-e.y)*blend:e.y)*Y
   if(record&&own&&record.id===e.id&&e.hp>0&&!e.embarked){officerX=x;officerY=y}
   if(e.type==='bridge'){
    if(sel||over||this.mode==='attack'){
     const b=bridgesFor(s.map)[e.bridgeIndex]
     if(b){
      c.save();c.translate(b.x*X,b.y*Y);c.scale(1,Y/X);c.rotate(b.a)
      const w=b.width*X/2,l=b.length*X/2
      c.setLineDash([11/z,5/z]);c.beginPath()
      for(const sign of [-1,1]){c.moveTo(-l,w*sign);c.lineTo(l,w*sign)}
      c.strokeStyle='#071318bf';c.lineWidth=5/z;c.stroke()
      c.strokeStyle=this.mode==='attack'?'#ff9b62':'#ffe4a0';c.lineWidth=2.5/z;c.stroke()
      c.restore()
     }
    }
    if(!this.cameraMode&&!this.clean59&&!building&&(over||sel||e.hp<e.maxHp||this.mode==='attack'))labels.push({x,y:y-26/z,e,team,over,spire,rx:55,own})
    continue
   }
   if(e.memory){
    if(!this.cameraMode&&!this.clean59)ring(e,1.1,'#b6b093aa','#25262699')
    continue
   }
   if(spire&&!this.cameraMode&&!this.clean59&&!building){
    c.setLineDash([10,7]);ring(e,3.7,team+'a0',null,1.3);c.setLineDash([])
   }
   if(sel&&own){
    const g=this.mode==='waypoints'?null:e.goal||e.rally||e.post&&e.anchor
    if(g&&(selected.length<=5||e===selected[0])){
     const path=[g,...(e.waypoints||[])]
     c.strokeStyle=this.color+'d8';c.lineWidth=1.4/z;c.setLineDash([6/z,6/z]);c.beginPath();c.moveTo(x,y)
     for(const a of path)c.lineTo(a.x*X,a.y*Y)
     c.stroke();c.setLineDash([])
     path.forEach((a,i)=>{
      ring(a,.26,team)
      if(e===selected[0]&&path.length>1){
       ellipse(c,a.x*X,a.y*Y,9/z,9/z,'#0b2025',team,1/z)
       c.fillStyle='white';c.textAlign='center';c.font=`${11/z}px Code,monospace`;c.fillText(i+1,a.x*X,a.y*Y+4/z)
      }
     })
    }
    if(selected.length===1&&d.range)ring(e,d.range,team+'88')
   }
   if(this.mode&&canTarget(this,this.mode,e))ring(e,d.r+.56,'#efb16a',null,2)
   if(e.type==='core'&&e.shield55>s.tick&&!this.cameraMode){
    ring(e,d.r+.51,'#a5ffffe8','#6de8ee19',2)
    ring(e,d.r+.23,'#b9fff893')
   }
   if(e.type==='block'&&!this.cameraMode&&!this.clean59&&!building&&(e.p===-1||own))ring(e,d.r+.1,e.p<0?'#efb16acc':team+'c8')
   if(this.mode==='load'&&own&&this.boardable(e))ring(e,d.r+1,this.color,null,2)
   c.save();c.translate(x,y)
   if(over||sel||e.build<1&&!building){
    const r=d.r*X+3
    ellipse(c,0,0,r+1,r*.68+1,null,'#081113bf',3/z)
    ellipse(c,0,0,r,r*.68,null,over?'white':team,1.8/z)
   }
   if(e.build<1)c.globalAlpha=.39+e.build*.57
   drawEntity(c,e,team,this.t,s,level,z,x,y,age58)
   if(e.breach61)breachView61(c,e,z,!this.cameraMode&&!this.clean59)
   if(own&&s.initiative&&!this.cameraMode&&!this.clean59&&!building&&!d.building&&d.damage)postureView86(c,s,e,d.r,z,sel,team)
   if(banks.length&&own&&!this.review&&!this.cameraMode&&!this.clean59&&!building&&e.hp>0&&misted(s,e))inMist(c,d.r,z)
   if(this.arsenal&&!this.cameraMode&&!this.clean59&&!building&&e.p>=0)equipment(c,this,e,up,team,sel)
   if(d.building&&e.build<1)assembly(c,e,this.t,level,z,rx,up,this.reduced)
   if(level>0&&!this.reduced&&z>.65&&e.build>=1&&!building)this.fx.exhaust(c,e,this.t,level)
   if(z<.49&&!this.cameraMode&&!spire&&!d.building){
    c.globalAlpha*=smooth((.49-z)/.10)
    const rr=(sel?4.5:3.2)/z
    c.translate(0,isAir(e)?-36:0)
    if(isAir(e)||d.domain==='sea')c.rotate(Math.PI/4)
    c.fillStyle=team;c.strokeStyle=sel?'#fff':'#061217';c.lineWidth=1.25/z
    if(isAir(e)||d.domain==='sea'){bar(c,-rr,-rr,rr*2,rr*2,team);c.strokeRect(-rr,-rr,rr*2,rr*2)}
    else ellipse(c,0,0,rr,rr,team,sel?'white':'#061217',1.25/z)
   }
   c.restore()
   if(!this.cameraMode&&!this.clean59&&!building&&(over||sel||e.build<1||(!spire&&e.hp<e.maxHp)||e.capture>0||own&&(e.queue.length||e.captureProgress>0||e.fortify>0&&e.fortify<1))){
    labels.push({x,y:y-up-6/z,e,team,over,spire,rx,own})
   }
  }
  if(smokePending)smoke58(c,this.haze58,within,age58,z,animate58,showSmoke,this.cameraMode)
  if(lightPending)sunlight(c,scatter60,s.map,skyTime,tx,ty,tw,th,z,level,sky)
  if(falls61&&animate58)fallView61(c,this.falls61,within,age58,z)
  this.fx.draw(c,dt)
  if(sky)cloudLayers(c,this,sky,level,1)
  if(!this.cameraMode&&!this.clean59&&(!this.review||z<1.35))drawInfantry(c,this,things,D,bounds,blend,z)
  if(this.review)subject59(this,c)
  if(record&&!this.clean59)legacyView(c,this,record,within,blend,officerX,officerY)
  for(let {x,y,e,team,over,spire,rx,own} of labels){
   const ww=clamp(rx*1.32*z,26,88)/z,hh=3.3/z
   const meter=(r,color)=>{bar(c,x-ww/2-1/z,y-1/z,ww+2/z,hh+2/z,'#071015ed');bar(c,x-ww/2,y,ww*smooth(r),hh,color);y-=hh+3/z}
   if(spire){if(e.capture>0)meter(e.capture,this.col(e.captureP))}
   else{
    if(e.build<1)meter(e.build,'#fdc46f')
    else if(own&&e.queue.length)meter(e.progress,'#ffdc85')
    meter(e.hp/e.maxHp,e.hp/e.maxHp>.45?team:'#ff704d')
    if(own&&e.captureProgress>0)meter(e.captureProgress,'#efb16a')
    if(own&&e.fortify>0)meter(e.fortify,'#9be4d4')
   }
   if(over){
    const right=!this.mode&&!this.review&&!this.touchInput&&selected.some(a=>a.p===this.p&&!D[a.type].building)
    const action=!right?'':canTarget(this,'garrison',e)?'Right-click to garrison':selected.length===1&&canTarget(this,'fortify',e)?'Right-click to fortify':selected.length===1&&canTarget(this,'capture',e)?'Right-click to capture':e.type==='bridge'?'A + click to break':spire?'Right-click to capture':own&&this.boardable(e)?'Right-click to board':!own&&e.p>=0?'Right-click to attack':''
    const title=e.type==='bridge'&&this.mode==='attack'?'Break crossing · open channel':
     this.mode==='load'&&own&&isTransport(e)?D[e.type].name+'   '+(D[e.type].capacity-e.passengers.length)+' free seats':
     (own||e.p<0?'':s.players[e.p].name+'  /  ')+D[e.type].name+(spire?'':('   '+Math.ceil(e.hp)+' HP'))
    const txt=action?D[e.type].name+'  ·  '+action:title
    c.font=`bold ${13/z}px Ink,sans-serif`;c.textAlign='center'
    const bw=c.measureText(txt).width+16/z
    x=clamp(x,cam.x*X-w/(2*z)+bw/2+3/z,cam.x*X+w/(2*z)-bw/2-3/z)
    y=Math.max(y,cam.y*Y-h/(2*z)+24/z)
    bar(c,x-bw/2,y-18/z,bw,20/z,'#081418dc');c.fillStyle='#fff';c.fillText(txt,x,y-4/z)
   }
  }
  this.pulses=this.pulses.filter(m=>m.end>this.t)
  if(!this.cameraMode&&!this.clean59&&!building)for(let m of this.pulses){
   let r=m.end-this.t
   c.save();c.globalAlpha=smooth(r*3)
   if(m.label){
    c.font=`bold ${14/z}px Ink,sans-serif`;c.textAlign='center';c.fillStyle=m.color;c.shadowColor='#000';c.shadowBlur=4
    c.fillText(m.label,m.x*X,m.y*Y-(140-28*r)/z)
   }else ring(m,(.22+r*.86)/z,m.color,null,2)
   c.restore()
  }
  if(building){
   if(this.opening)this.opening.draw?.(c)
   else placementView(c,this,pt)
  }else if(pt&&this.mode==='ability'){
   const color=sim.powerReason(s,this.p,pt.x,pt.y)?'#ff6949':this.color
   let aim=pt
   if(this.me.faction===0){
    let best=5
    for(let e of this.own())if(e.type==='core'||e.type==='spire'){
     let r=Math.hypot(e.x-pt.x,e.y-pt.y)
     if(r<=best){aim=e;best=r}
    }
   }
   const radius=[2.5,5,4.5][this.me.faction]
   ring(aim,radius,'#06111acd',null,4)
   ring(aim,radius,color,null,2)
   ring(aim,.17,color,null,1.6)
  }
  if(this.arsenal&&!this.clean59)fieldShots(c,this,pt)
  if(!this.cameraMode)this.callbacks?.drawTrial?.(c)
  c.restore()
  const d=this.drag
  if(d?.held&&!d.moved&&mouse&&Math.hypot(mouse.x-d.x,mouse.y-d.y)<=9){
   c.save();c.lineWidth=2.5;c.strokeStyle=this.color
   for(const sx of [-1,1])for(const sy of [-1,1]){
    c.beginPath();c.moveTo(d.x+sx*19,d.y+sy*30);c.lineTo(d.x+sx*30,d.y+sy*30);c.lineTo(d.x+sx*30,d.y+sy*19);c.stroke()
   }
   c.restore()
  }
  if(d?.path||this.areaStart)drawArea(c,this,d,mouse)
  else if(d&&!d.pan&&mouse&&!this.mode&&Math.hypot(mouse.x-d.x,mouse.y-d.y)>6){
   const dx=mouse.x-d.x,dy=mouse.y-d.y
   c.strokeStyle='#031119b0';c.lineWidth=3.5;c.strokeRect(d.x,d.y,dx,dy);c.strokeStyle=this.color;c.lineWidth=1.3;c.strokeRect(d.x,d.y,dx,dy)
   const targets=this.marquee(d,mouse)
   if(targets.length){
    const left=clamp(mouse.x+10,5,w-55),top=clamp(mouse.y+10,5,h-26)
    bar(c,left,top,44,21,'#061116e8')
    c.fillStyle=this.color;c.font='bold 13px Code,monospace';c.textAlign='center';c.fillText('×'+targets.length,left+22,top+15)
   }
  }
  if(!this.cameraMode&&!this.clean59)this.mini()
 }
 frame(now,display){
  const dt=clamp((now-this.last)/1000,0,.5);this.last=now
  if(document.hidden)return
  if(!this.blocked||this.net||!this.known||this.needsPaint){
   const meter=$('performance'),measure=!meter.hidden,begin=performance.now()
   adapt(this,dt,display)
   this.t+=dt;this.update(dt)
   const after=measure?performance.now():0
   // The tactical overlay updates at simulation cadence. Keep the darkened
   // background moving at 10 Hz and restore full cadence on the closing frame.
   const overlay=this.chartOpen||this.arsenal?.open
   if(!overlay||this.needsPaint||this.t>=(this.nextChartPaint||0)){
    if(display)this.animatePortraits()
    this.render(overlay?Math.min(.14,this.t-(this.lastPaint??this.t)):dt)
    this.lastPaint=this.t;this.nextChartPaint=this.t+.1;this.needsPaint=false
   }
   this.workMs=performance.now()-begin
   if(measure){
    const a=this.perf??={at:now,count:0,update:0,draw:0,samples:[]}
    a.samples.push(dt*1000)
    a.count++;if(display)a.callbacks=(a.callbacks||0)+1;a.update+=after-begin;a.draw+=performance.now()-after
    if(now-a.at>=1000){
     a.samples.sort((x,y)=>x-y)
     const p95=a.samples[Math.floor(.95*a.samples.length)]
     meter.textContent=`${this.touchInput?'Touch':'Mouse'} · ${names[this.detail]} · ${this.cv.width}×${this.cv.height} · ${Math.round((a.callbacks||0)*1000/(now-a.at))} Hz · p95 ${Math.round(p95)} ms · sim ${(a.update/a.count).toFixed(1)} ms · draw ${(a.draw/a.count).toFixed(1)} ms`
     this.perf=null
    }
   }
  }else this.perf=null
  if(this.practice?.score){this.done=true;this.callbacks.finishTrial();return}
  if(!this.review&&this.s.winner!==null){this.done=true;this.callbacks.result();return}
  if(!this.review&&this.me.dead&&!this.defeatShown&&(!this.net||this.synced)){
   this.defeatShown=true;this.callbacks.eliminated?.()
  }
  if(!this.done&&typeof window.setTimeout==='function'&&(!this.blocked||this.net))this.watchdog=window.setTimeout(this.pump,display?110:Math.max(10,40-(performance.now()-now)))
 }
}


// Run the same local sight survey while reconstructing a private position.
// A one-pixel scratch surface suffices. The real battle paints its own fog.
export function rewindSurvey(opts,target){
 let view
 return (data,p,initial)=>{
  const {s,brains}=data
  if(initial){
   data.explored??=[]
   data.intel??={ore:{},spires:{},bridges:{}}
   view=Object.assign(Object.create(Battle.prototype),{s,p,me:s.players[p],side:worldSize(s.map),fogScale:1,
    history:layer(1,1),intel:data.intel,explored:data.explored})
  }
  view.reveal(initial)
  // Rivals keep their memory outside the simulation. Revisit each decision
  // to advance it, discarding orders in favour of the original recording.
  if(opts.rivals&&s.tick<target&&s.tick%10===0)for(let j=0;j<3;j++){
   if(j!==p&&!s.players[j].dead)rivals[s.players[j].faction](s,j,brains[j])
  }
 }
}
