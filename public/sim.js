import {withdraw61,smokeParty61,coverShot61,rally61} from './withdraw61.js'
import {narrow59} from './observer59.js'
import {loss58,screened58,drift58,front58,fieldOrder58,blastScale58,erode59} from './aftermath58.js'
import {contact59,potential59,smokeScale59} from './vapour59.js'
import {scoreSpires} from './race56.js'
import {settings,layOut,preparePractice,missionOrder,missionTick,reserveLane,follow,ticket,paceAt} from './campaign.js'
import {THEATRES} from './campaign-data.js'
import {initAstra,observeSites,tickAstra,researchOrder,operatorAt,virtualEyes,sight,extendedDetector,hiddenRun,travel,plateHit,harvestPlan} from './astra.js'
import {salvoOrder,salvoAct,salvoTick} from './salvo.js'
import {surveyFields} from './coasts/reach.js'
import {surveyFrontier,chooseFlux} from './survey.js'
import {reachOrders} from './reach-ai.js'
import {horizonOrders,knownLand,surveyedDock} from './horizon-ai.js'
import {roadSurface} from './highway.js'
import {postGuard} from './post-guard.js'
import {impact57,expire57} from './ground57.js'
import {callSign86,init86,order86,record86,kill86,removed86,captured86,eliminated86,tick86} from './legacy86.js'
import {resetLocal86,localUnit86} from './local86.js'
import {exposure86,shock86,loss86,blast86} from './cover86.js'
import {extract60,orderCover57,defer86,formation86,lane86,guard86,localCover86,cancelCover86,respond86,retreat86,stalled86,flushSections86} from './initiative86.js'
import {districts} from './districts.js'
import {settle61,through61} from './debris61.js'
import {fracture60,evacuate60,doorway60} from './collapse60.js'
import {misted} from './mist55.js'
import {towns,townIssue,districtReach} from './town55.js'
import * as geography from "./world.js"
import {newMaps,waterAt,seaAt,terrainAt,bridgesFor} from './world.js'
// Riftline. The same 100 ms steps run in live play, offline skirmish and replay.
// No wall clock, viewport, ambient random numbers or player-local state here.
export const FACTIONS = [
  { name:'Kestrel', ability:'Tailwind', abilityDesc:'Deploy three Skimmers at your Core or a captured Spire. Requires three open slots.', desc:'All units move 18% faster. Cut supply lines and claim distant spires.' },
  { name:'Foundry', ability:'Field Mend', abilityDesc:'Restore 45% health to friendly units and finished structures within 5 tiles.', desc:'Units and buildings have 16% more health. Hold ground under pressure.' },
  { name:'Helix', ability:'Ion Bloom', abilityDesc:'Strike a visible area within 4.5 tiles for 235 damage to units and 115 to structures.', desc:'Harvesters deliver 15% more credits. Fund a larger industrial base.' }
]
export const MAPS = [
  { name:'Ember Basin', desc:'Open approaches and three outlying spires. Room to flank on every side.' },
  { name:'Glass Strait', desc:'Broken ridges shelter the central spire. Watch the narrow crossings.' },
  { name:'Vesper Reach', desc:'Rich outer fields and a contested centre. Protect your supply routes.' },
  ...newMaps
]
function building(name,desc,cost,hp,r,sight,time,power,requires=[],combat={}) {
  return {name,desc,cost,hp,r,sight,time,power,requires,building:true,range:0, ...combat}
}
function unit(name,desc,cost,hp,r,sight,time,speed,range,damage,period,producer,requires=[],mods={}) {
  return {name,desc,cost,hp,r,sight,time,speed,range,damage,period,producer,requires:[producer,...requires],building:false,power:0,...mods}
}
export const D={
  core:building('Command Core','Your last line of defence. Lose the core and you are eliminated.',0,4100,1.85,12,0,15),
  reactor:building('Reactor','Supplies 80 power. Keep enough reserve for defences and production.',300,780,1.14,6,6,80),
  refinery:building('Refinery','Processes flux. Train harvesters here to open a second supply line.',650,1350,1.55,8,10,-20,['reactor']),
  barracks:building('Barracks','Trains Rangers and Lancers. Multiple barracks can train in parallel.',400,1050,1.32,7,7,-15,['reactor']),
  factory:building('Factory','Builds vehicles and APCs. Add Radar for advanced units.',800,1550,1.55,8,14,-35,['barracks']),
  turret:building('Sentry','Automatic defence. Goes offline when demand exceeds power.',460,845,.92,9,8,-20,['barracks'],{range:7.9,damage:28,period:7}),
  lab:building('Research Centre','Powers experimental designs, charges field cells and decodes captured Factory plans. Open Research to choose a branch.',840,900,1.34,9,18,-25,['radar']),
  satellite:building('Satellite','Links your explored terrain to the minimap and tactical map. Requires power. Unseen forces stay hidden.',640,800,1.06,9,15,-20,['radar']),
  radar:building('Radar','Scans a wide area, adds 15 unit slots and unlocks advanced vehicles.',640,820,1.06,17,11,-25,['factory']),
  spire:building('Flux Spire','Hold within 3.7 tiles for 6 seconds. Grants 10 credits/sec, 20 power and 5 slots.',0,1e4,1.08,10,0,20),
  block:building('City Block','Shelter ten infantry and an extra Engineer. Troops fire from cover. Unload before the block falls.',0,1500,1.34,10,0,0,[],{capacity:11}),
  engineer:unit('Engineer','Fortifies friendly buildings. Captures enemy structures and ground units at close range. Unarmed.',280,120,.30,8,7,2.55,0,0,0,'barracks',[],{infantry:true}),
  miner:unit('Harvester','Collects flux and returns it to the nearest refinery automatically.',440,430,.59,7,10,2.05,0,0,0,'refinery'),
  rifle:unit('Ranger','Fast, affordable infantry. Good against unarmoured targets.',110,115,.28,7,4,2.55,4.7,10,6,'barracks',[],{light:1.35,heavy:.41,structure:.55}),
  rocket:unit('Lancer','Infantry that counters armoured vehicles. Vulnerable up close.',200,125,.31,8,6,2.15,6.2,35,14,'barracks',[],{light:.45,heavy:1.55,structure:.95}),
  buggy:unit('Skimmer','Fast scout. Raids harvesters and intercepts infantry.',265,250,.46,11,6,3.75,5.1,14,5,'factory',[],{light:1.6,heavy:.53,structure:.48}),
  tank:unit('Bastion','Armoured front line. Effective against vehicles and buildings.',480,540,.57,8,10,1.95,6.4,48,14,'factory',[],{light:.56,heavy:1.1,structure:1.05}),
  artillery:unit('Tempest','Long-range siege unit. Area damage. Protect with a forward screen.',660,265,.55,8,14,1.63,10.5,86,26,'factory',['radar'],{light:.73,heavy:.78,structure:2,splash:1.8}),
  mech:unit('Atlas','Heavy assault walker. Slow and durable, with a rapid attack cycle.',890,890,.55,9,17,1.68,6.7,45,9,'factory',['radar'],{light:1.04,heavy:1.12,structure:1.12}),
  wall:building('Bulwark','Cheap armoured barrier. Place adjacent segments to close a gap.',95,1140,.54,4,3,0,['reactor']),
  flak:building('Flak','Shared anti-air emplacement. Fires only at aircraft.',380,620,.88,11,7,-12,['barracks'],{range:9.25,damage:36,period:6,airOnly:true,aa:true}),
  dock:building('Dock','Launch Cutters and landing craft. Add Radar to build your flagship.',570,1190,1.46,10,9,-18,['barracks'],{domain:'sea'}),
  airfield:building('Airfield','Launch Falcons and Lifts. Add Radar for faction aircraft.',690,990,1.56,10,12,-22,['barracks']),
  hail:building('Hailstorm','Rapid rotary defence against aircraft and light forces. Weaker against armour.',740,900,1.06,12,11,-28,['radar'],{faction:0,range:9.5,damage:16,period:2,aa:true,air:1.38,heavy:.46,light:1.32}),
  coil:building('Storm Coil','Chain arcs jump between up to three nearby surface targets.',790,1070,1.05,10,12,-32,['radar'],{faction:1,range:8.4,damage:99,period:14,chain:2}),
  blade:building('Lightblade','Focused long-range beam strikes ships and armour. Slow recharge.',820,830,1.01,12,12,-34,['radar'],{faction:2,range:10.7,damage:165,period:23,light:.55,heavy:1.34}),
  bridge:building('Bridge','Order a direct attack to break the crossing and let ships through.',0,1080,1.3,0,0,0),
  marine:unit('Marine','Amphibious infantry. Cross water and capture distant Spires.',180,139,.31,9,5,2.42,5.35,19,7,'barracks',[],{domain:'amphibious',faction:0,light:1.21,heavy:.59,structure:.95}),
  guard:unit('Guard','Heavy infantry. Brace after 1.5s at rest to take 25% less damage.',185,178,.33,8,6,2,5.6,22,8,'barracks',[],{faction:1,brace:true,light:1.14,heavy:.7,structure:.8}),
  scout:unit('Scout','Fast reconnaissance infantry. Spots cloaked enemies across its full sight radius.',155,105,.29,12,5,3.4,5.2,14,6,'barracks',[],{faction:2,detector:true,light:1.36,heavy:.51,structure:.68}),
  tide:unit('Tide APC','Amphibious carrier for four infantry. Ferry a squad across open water.',410,444,.63,10,9,3.8,5.65,15,6,'factory',[],{faction:0,domain:'amphibious',capacity:4,apc:true,light:1.48,heavy:.58,structure:.54}),
  anvil:unit('Anvil APC','Carries four infantry. Braces after 1.5s at rest, taking 25% less damage.',470,620,.66,9,10,2.6,6,23,8,'factory',[],{faction:1,capacity:4,apc:true,brace:true,light:1.25,heavy:.74,structure:.6}),
  ghost:unit('Ghost APC','Cloaked land carrier for four infantry. Move quietly. Firing reveals it for 4s.',415,355,.6,10,9,4.6,5.6,19,6,'factory',[],{faction:2,capacity:4,apc:true,cloak:true,light:1.27,heavy:.56,structure:.63}),
  peregrine:unit('Peregrine','Amphibious hover tank. Leaving the water grants 4s of extra speed.',715,570,.67,10,13,3.6,7.2,53,12,'factory',['radar'],{faction:0,domain:'amphibious',light:.78,heavy:1.15,structure:.97}),
  bellwether:unit('Bellwether','Armoured airship. Heavy blasts strike clusters on land and sea. Needs an escort.',1190,770,1.08,11,22,2.28,7.85,119,22,'airfield',['radar'],{faction:1,domain:'air',splash:2.2,light:.8,heavy:1.02,structure:1.3}),
  breaker:unit('Breaker','Heavy icebreaker. Blasts surface formations and deals double damage to bridges.',1090,1250,1.06,12,19,2.48,11.7,114,20,'dock',['radar'],{faction:1,domain:'sea',splash:1.88,light:.62,heavy:1.24,structure:1.14}),
  veil:unit('Veil','Twin strikes against air and surface targets. Cloaks 4s after firing.',815,360,.72,12,15,6.15,7.5,57,17,'airfield',['radar'],{faction:2,domain:'air',cloak:true,twin:true,aa:true,air:.88,light:.63,heavy:1.1,structure:1.27}),
  undertow:unit('Undertow','Submarine. Hunts ships and strikes the coast. Cloaks 4s after firing.',945,725,.85,13,16,3.48,11.4,104,17,'dock',['radar'],{faction:2,domain:'sea',cloak:true,heavy:1.57,structure:1.15,light:.51}),
  cutter:unit('Cutter','Patrol vessel. Engages air and surface threats.',540,539,.72,11,10,3.16,9.7,46,10,'dock',[],{domain:'sea',aa:true,air:1.19}),
  landing:unit('Landing Craft','Carries six land units through shallow and deep water.',410,486,.74,8,9,3.78,0,0,0,'dock',[],{domain:'amphibious',capacity:6}),
  lift:unit('Lift','Unarmed tiltrotor. Load four land units, fly to open ground and unload.',460,330,.65,9,9,5.4,0,0,0,'airfield',[],{domain:'air',capacity:4}),
  fighter:unit('Falcon','Multirole aircraft. Flies over cliffs and water. Vulnerable to flak.',570,253,.52,11,12,5.85,6.7,29,8,'airfield',[],{domain:'air',aa:true,air:1.32,structure:1.08}),
  shrike:unit('Shrike','Fast interceptor. Repairs near a friendly Halcyon or Airfield after 3s out of combat.',690,303,.57,12,13,6.78,7.2,29,6,'airfield',['radar'],{domain:'air',aa:true,air:1.51,structure:1.07,faction:0}),
  carrier:unit('Halcyon','Mobile carrier. Select to launch new Shrikes while at sea.',1240,1370,1.24,13,21,2.22,11,62,14,'dock',['radar'],{domain:'sea',aa:true,structure:1.18,faction:0}),
  goliath:unit('Goliath','Twin volleys. Leaves a road for 18s, speeding troops that follow it.',1250,1420,.88,10,22,1.38,8.35,84,21,'factory',['radar'],{faction:1,heavy:1.1,light:.7,splash:1.46,twin:true}),
  mole:unit('Mole','Burrows across water and rock. Deploy on open land to open a forward Factory.',995,670,.73,7,19,3.12,0,0,0,'factory',['radar'],{domain:'burrow',faction:2})
}
for(const type of ['rifle','rocket','marine','guard','scout'])D[type].infantry=true
const foot=['marine','guard','scout'],apcs=['tide','anvil','ghost']
const wings=['shrike','bellwether','veil'],fleets=['carrier','breaker','undertow']
const newTroops=['guard','scout',...apcs,'peregrine','bellwether','breaker','veil','undertow']
D.rocket.aa=true
D.mech.aa=true
D.turret.aa=true
D.barracks.desc='Trains Engineers, Rangers, Lancers and your faction infantry.'
D.radar.desc='Unlock faction technology, gain 15 unit slots and expose cloaked units.'
export const structures=['reactor','refinery','barracks','factory','turret','radar','wall','flak','dock','airfield','hail','coil','blade','satellite','lab']
export const troops=['miner','rifle','rocket','buggy','tank','artillery','mech','marine','cutter','landing','lift','fighter','shrike','carrier','goliath','mole',...newTroops,'engineer']
const PI=Math.PI
const finite=Number.isFinite
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const q=x=>Math.round(x*10000)/10000
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const distance=(a,b)=>Math.sqrt(d2(a,b))
const heading=(a,b)=>q(Math.atan2(b.y-a.y,b.x-a.x))
const sizeOf=s=>geography.worldSize(s.map)
const middle=s=>({x:sizeOf(s)/2,y:sizeOf(s)/2})
const point=(s,x,y)=>({x:q(clamp(x,.64,sizeOf(s)-.64)),y:q(clamp(y,.64,sizeOf(s)-.64))})
const near=(o,list,ok)=>{let b=Infinity,r=null;for(const a of list){let z=d2(a,o);if(z<b&&(!ok||ok(a))){b=z;r=a}}return r}
const home=(s,p)=>s.entities.find(e=>e.p===p&&e.type==='core'&&e.hp>0)
const have=(s,p,type)=>s.entities.some(e=>e.p===p&&e.hp>0&&e.build===1&&e.type===type)
const complete=(s,p)=>s.players[p].used<=s.players[p].power
const mobile=e=>!D[e.type].building
const military=e=>mobile(e)&&D[e.type].damage>0
const flight=e=>D[e.type].domain==='air'
const ocean=s=>s.map>=3&&s.map!==5||s.campaign?.theatre===0
const ground=e=>!D[e.type].domain||D[e.type].domain==='amphibious'
export const canProduce=(producer,type)=>D[type]?.producer===producer||(producer==='carrier'&&type==='shrike')
export const canLoad=(e,ship)=>!!e&&!!ship&&ship.type!=='block'&&e.p===ship.p&&D[ship.type]?.capacity>0&&(military(e)||e.type==='engineer')&&ground(e)&&!D[e.type].capacity&&(!D[ship.type].apc||!!D[e.type].infantry)
export const canHit=(e,t)=>!!D[e.type].damage&&t.type!=='spire'&&!(t.type==='block'&&t.p<0)&&!(t.type==='mole'&&t.walking)&&(flight(t)?D[e.type].aa:!D[e.type].airOnly)
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
// A shell landing in mist must not turn into a free scout. Record
// witnesses at impact, before a loss removes the actor from the field.
function witnesses(s,u){
  let mask=0
  for(let p=0;p<3;p++)if(detected(s,p,u))mask|=1<<p
  return mask
}
export function emit(s,type,e,t=e,extra={},origin=e){
  const ev={type,p:e.p,unit:e.type,x:e.x,y:e.y,tx:t.x,ty:t.y,id:e.id,...extra}
  if(s.series>=6){
    if(misted(s,origin)||s.haze58&&(screened58(s,origin)||potential59(s,origin)))ev.mistSeen=witnesses(s,origin)
    if(type==='fire'&&(misted(s,t)||s.haze58&&(screened58(s,t)||potential59(s,t))))ev.mistSeen=(ev.mistSeen??7)&witnesses(s,t)
  }
  s.events.push(ev)
}
export function maxHealth(s,p,type){
  const hp=s.frontier&&type==='miner'?780:D[type].hp
  return Math.round(hp*(s.players[p]?.faction===1?1.16:1))
}
function spawn(s,p,type,x,y,ready=true) {
  const def=D[type], maxHp=maxHealth(s,p,type)
  const e={id:s.next++,p,type,x:q(x),y:q(y),hp:ready?maxHp:Math.round(maxHp*.22),maxHp,a:heading({x,y},middle(s)),target:null,queue:[],progress:0,build:ready?1:0,cd:0}
  if(def.capacity)e.passengers=[]
  if(def.building){
    e.repair=false;e.rally=null;s.geom++
    if(type==='spire'){e.captureP=-1;e.capture=0}
  }else{
    e.walking=false;e.order='guard';e.goal=null;e.anchor={x:e.x,y:e.y}
    if(type==='miner'){e.cargo=0;e.order='harvest';e.deposit=-1}
  }
  s.entities.push(e)
  return e
}
function totals(s){
  for(const pl of s.players){pl.power=0;pl.used=pl.tech?.job?.power||0;pl.spires=0;pl.units=0;pl.cap=28;pl.queued=0}
  for(const e of s.entities){
    const pl=s.players[e.p];if(!pl||e.hp<=0)continue
    if(mobile(e)){pl.units+=1+(e.passengers?.length||0);pl.queued+=e.queue.length;continue}
    if(e.type==='block')pl.units+=e.passengers.length
    if(e.build<1)continue
    pl.queued+=e.queue.length
    const t=D[e.type]
    if(t.power>0)pl.power+=t.power;else pl.used-=t.power
    if(e.type==='spire')pl.spires++
    pl.cap=Math.min(64,pl.cap+(e.type==='radar'?15:e.type==='spire'?5:0))
  }
}
export const PEACE=1800
export const truceTicks=s=>Math.max(0,(s.campaign?.truce??(s.horizon?2700:s.map===10?PEACE:0))-s.tick)
export const ceasefire=s=>truceTicks(s)>0
export const satelliteOnline=(s,p)=>!!s.players[p]&&complete(s,p)&&have(s,p,'satellite')
export const reachTraits=[
 'Marines cross open water and your troops claim Spires in 3s. Build an Airfield before Radar.',
 'Powered Reactors repair nearby armour and buildings within 8 tiles after 5s out of combat.',
 'Build Radar after Barracks to extend construction to 14 tiles. Scouts detect cloaked units.'
]
// Standing buildings determine access. Build the dependency list once per
// faction so repeated UI, prediction and production checks agree.
const chains=FACTIONS.map((_,faction)=>{
  const tree={barracks:['refinery'],dock:['refinery'],airfield:[faction===0?'factory':'radar'],radar:[faction===2?'barracks':'factory']}
  const cache={}
  function chain(t){
    if(cache[t])return cache[t]
    const deps=tree[t]||D[t].requires
    return cache[t]=[...new Set(deps.flatMap(k=>[k,...chain(k)]))]
  }
  for(const k of [...structures,...troops])chain(k)
  return cache
})
export function prerequisites(s,p,type){
  return s.map===10?chains[s.players[p].faction][type]:D[type].requires
}
export function missing(s,p,type){
  for(const need of prerequisites(s,p,type))if(!have(s,p,need)&&!(type==='shrike'&&need==='airfield'&&have(s,p,'carrier')))return need
  return ''
}
export function industry(s,p,type){
  if(s.map!==10)return ''
  const absent=missing(s,p,type)
  return absent?'Requires '+D[absent].name:!complete(s,p)?'Restore power':''
}
// Store new-edition bridge bearings at the same precision as unit headings.
// Raw atan2 values can differ in the last bit between JS engines.
function reachSetup(s){
  const layout=geography.reachLayout(s.seed,s.horizon)
  s.pioneer=s.extended=s.expedition=true;s.roads=[]
  s.ore=layout.ore.map(o=>({...o,max:o.amount}))
  s.rocks=layout.rocks.map(o=>({...o}))
  bridgesFor(10).forEach(({x,y,a},i)=>{const e=spawn(s,-1,'bridge',x,y);e.a=s.initiative?q(a):a;e.bridgeIndex=i})
  for(let p=0;p<3;p++){
    const {x,y}=layout.starts[p],pl=s.players[p]
    const [u,v]=[[0,-1],[.8660254,.5],[-.8660254,.5]][p]
    const put=(k,f,t)=>spawn(s,p,k,x+u*f-v*t,y+v*f+u*t)
    pl.money=3600
    s.starts.push({x,y})
    put('core',0,0);put('miner',1.35,6.65)
    put(foot[pl.faction],3,-1);put(foot[pl.faction],3.25,.12)
  }
  for(const a of layout.spires)spawn(s,-1,'spire',a.x,a.y)
  totals(s)
  if(s.frontier){
    surveyFields(s.seed,s.ore)
    for(const pl of s.players){pl.cores=0;pl.fields=0}
    surveyFrontier(s,D)
  }
}
function setup(s){
  if(s.map===10)return reachSetup(s)
  const vectors = [[0,-1],[.8660254,.5],[-.8660254,.5]]
  if(s.map===1) for(const v of vectors){v[0]=-v[0];v[1]=-v[1]}
  if(s.map===2) for(const v of vectors){const t=v[0];v[0]=v[1];v[1]=-t}
  const centre=sizeOf(s)/2,crown=s.map===9?geography.crownLayout():null
  const rel=(p,r,t=0)=>point(s,centre-vectors[p][0]*r-vectors[p][1]*t,centre-vectors[p][1]*r+vectors[p][0]*t)
  const ore=(o,amount)=>{if(!ocean(s)||terrainAt(s,o.x,o.y)===0)s.ore.push({...o,amount,max:amount})}
  if(ocean(s))bridgesFor(s.map).forEach(({x,y,a},i)=>{
    const e=spawn(s,-1,'bridge',x,y);e.a=s.initiative?q(a):a;e.bridgeIndex=i
  })
  const base=crown?44:s.map===1?29:28
  for(let p=0;p<3;p++){
    const pos=(f,t)=>rel(p,base-f,t)
    const put=(type,f,t)=>{const o=pos(f,t);spawn(s,p,type,o.x,o.y)}
    s.starts.push(pos(0,0))
    put('core',0,0);put('reactor',.35,-4.2);put('refinery',.65,4.25)
    const faction=s.players[p].faction
    const infantry=s.pioneer?foot[faction]:'rifle'
    put('miner',1.35,6.65);put(infantry,3,-1);put(infantry,3.25,.12);put('buggy',3.35,-2.6)
    if(s.pioneer)put(apcs[faction],5.1,.65)
    for(const [f,t] of [[1,8.6],[2.4,9.15],[-.45,9.2],[1,10.5],[-1.7,10.35]]) ore(pos(f,t),2400)
    for(const [f,t] of [[5.3,-8.5],[4.15,-9.6],[5.95,-10.2]])ore(pos(f,t),1900)
    if(s.map>=3&&!s.pioneer){
      put('barracks',-3.64,1.8);put('reactor',-3.9,-1.9);put('reactor',-3.3,-5.4)
      put('factory',3.83,-5.7);put('radar',-3.2,5.62);put('airfield',.75,-8.36)
      put('flak',3.88,4.82);put(['hail','coil','blade'][s.players[p].faction],6.28,-2.8)
      const squad=s.extended?foot[faction]:'marine'
      put(squad,5.2,.95);put(squad,5.75,1.6);put('rocket',4.9,2)
      if(s.extended){
        put(apcs[faction],4.75,-.63)
        if(faction===0)put('peregrine',7.95,.32)
        else put(wings[faction],3.8,-9)
      }
      put('lift',-2.3,-7.7);put('fighter',1.2,-6.7);put('tank',5.9,3.89)
      if(s.players[p].faction===0){put('shrike',3.3,-7.7);put('shrike',3.8,-9)}
      else if(s.players[p].faction===1)put('goliath',7.95,.32)
      else {put('mole',7.95,.32);put('artillery',7.95,2.4)}
      s.players[p].money=4350
    }
    if(crown)continue
    const sp=rel(p,-(s.map===1?13:15.8))
    spawn(s,-1,'spire',sp.x,sp.y)
    for(const [r,t] of [[-18.5,2],[-19.2,3.6],[-20.2,2.2]])ore(rel(p,r,t),2800)
    if(s.map===2)for(const [r,t]of [[-28,-2],[-29,-.5],[-30,-2.3]])ore(rel(p,r,t),3000)
    ore(rel(p,4),3200);ore(rel(p,5.35,1.2),3200)
  }
  if(crown){
    for(const sp of crown.spires)spawn(s,-1,'spire',sp.x,sp.y)
    for(const o of crown.ore)ore({x:o.x,y:o.y},o.amount)
    s.rocks.push(...crown.rocks)
  }
  if(!crown&&s.map!==0)spawn(s,-1,'spire',40,40)
  const rocksets=[
    [[19,5,1.55],[17.7,6.9,1.05],[14.3,-4.4,2.15],[13.5,-6.4,1.24],[8.6,3.8,1.15],[-23,0,2.25],[-24.5,-2.2,1.3],[32,14.5,2.1],[33,-13.4,2.55],[-32,7,2.2],[-31,9,1.6],[-33,-11,2.6],[-34,-14,1.9]],
    [[19,4,2.05],[18.3,6.5,1.7],[17.5,8.55,1.25],[13,-4.4,2.1],[13.2,-1.5,1.65],[12.1,1,1.35],[8.75,5.6,1.9],[7.3,7.5,1.15],[-23.4,1.6,2.2],[-24,-1.25,1.85],[-24.7,-3.85,1.35],[32,14.7,1.9],[33,-15.5,2.5],[-32,8,2.6],[-33,11,1.7],[-34,-9.5,2.15],[-35,-12,1.45]],
    [[17,-6,2.6],[18,-8.6,1.4],[14.8,4.75,2.05],[13,6.3,1.65],[11.6,7.8,1.05],[9.6,-3.4,1.7],[8.5,-5.6,1.15],[-21.3,-4,2.15],[-21.2,-6.8,1.7],[-26,6,2.85],[-28.5,7.7,1.9],[34,14,2.5],[33,-13,1.9],[-34,-9,2.5],[-34,-12,1.5]]
  ]
  if(!crown)for(let p=0;p<3;p++)for(const [r,t,sz]of rocksets[s.map%3]){
    const a=rel(p,r,t)
    if(ocean(s)&&(terrainAt(s,a.x,a.y)!==0||!footprint(s,a,sz,false)))continue
    if(a.x<1||a.x>79||a.y<1||a.y>79||s.ore.some(o=>d2(a,o)<(sz+.95)**2)||s.entities.some(e=>d2(a,e)<(sz+D[e.type].r+1.8)**2))continue
    if(s.rocks.some(b=>d2(b,a)<(.57*(sz+b.r))**2))continue
    s.rocks.push({...a,r:sz})
  }
  if(ocean(s)&&!s.pioneer)for(let p=0;p<3;p++)startFleet(s,p)
  totals(s)
}
export function createGame({map=0,players=[],difficulty=1,seed=1729,extended=false,pioneer=false,expedition=false,dominion=false,frontier=true,urban=false,horizon=false,astra=false,legacy86=false,
 series,format,theatre,truce,practice=false,initiative=4,spireRace=false}={}){
  const rules=Number.isInteger(series)&&series>=1&&series<=12?settings(format,theatre,truce):null
  // Only new commands opt into revised dispatch and opponent rules.
  if(rules&&series>=2)rules.revision=2
  if(rules){
   legacy86=true
   if(rules.format!=='standard')dominion=false
   if(rules.format==='expedition'){map=THEATRES[rules.theatre].map;pioneer=true}
  }
  const s={tick:0,map:MAPS[map]?(+map):0,seed:seed>>>0,rng:seed>>>0,difficulty:[0,1,2].includes(difficulty)?difficulty:1,
    next:1,geom:0,players:[],entities:[],ore:[],rocks:[],starts:[],events:[],winner:null}
  for(let i=0;i<3;i++){
    const pl=players[i]||{}
    s.players.push({name:pl.name||['Commander','Vega','Rook'][i],ai:pl.ai??(i!==0),faction:FACTIONS[pl.faction]?+pl.faction:i,
      money:2600,cooldown:0,power:0,used:0,kills:0,dead:false,income:0,losses:0,spires:0,units:0,cap:28,queued:0,
      wave:[1400,990,750][s.difficulty]+i*27,raids:0,scout:0})
  }
  // No extra fields in legacy games. Recorded matches also verify the JSON digest.
  if(legacy86===true)astra=true
  if(horizon===true||astra===true){s.horizon=true;extended=expedition=urban=frontier=true}
  if(s.map===10&&frontier)s.frontier=true
  if(series>=7&&series<=12&&(s.map===10||s.map===0)&&rules?.format==='standard'&&spireRace===true&&!practice)s.spireRace=[0,0,0]
  if(dominion===true&&s.map===9){s.dominion=true;s.crownOwner=-1;s.crownTicks=0}
  if(expedition===true||s.map===9)s.expedition=true
  if(extended===true||s.map===9){s.extended=true;s.pioneer=pioneer===true;s.roads=[]}
  if(rules)s.campaign=rules
  // Earlier rooms, saves and rehearsals keep their shape and rules.
  if(rules&&series>=4&&!practice)s.series=series
  if(rules&&series>=3&&!practice&&Number.isInteger(initiative)&&initiative>0&&initiative<=4)s.initiative=initiative
  setup(s)
  if(s.horizon&&!s.frontier){
    for(const o of s.ore)o.seen=0
    for(const pl of s.players){pl.cores=0;pl.fields=0}
    surveyFrontier(s,D)
  }
  // Legacy journals omit the flag and retain their exact IDs and geography.
  if(urban===true){
    s.urban=true
    for(const {x,y,district} of districts(s.map))spawn(s,-1,'block',x,y).district=district
  }
  if(astra===true)initAstra(s)
  if(rules&&rules.format!=='standard'){
    layOut(s,spawn,freeSpawn,practice===true)
    if(rules.format==='expedition'){
      if(practice===true)preparePractice(s,spawn)
      observeSites(s)
      surveyFrontier(s,D,sight,virtualEyes)
      totals(s)
    }
  }
  if(legacy86===true)init86(s)
  return s
}
// Ordinary observers have at most a two-tile mast bonus or 16 site
// sight. The independent synthetic eyes below can have a larger radius.
const sightBound=Math.max(16,...Object.values(D).map(d=>d.sight+2))
export function visible(s,p,x,y){
  if(!s.players[p]||s.players[p].dead||s.winner!==null)return true
  for(const e of s.entities)if(e.p===p&&e.hp>0&&(!s.horizon||!e.embarked)){
    const dx=x-e.x
    if(dx>sightBound||dx< -sightBound)continue
    const r=s.astra?sight(s,e):e.build<1?3:e.type==='radar'&&!complete(s,p)?6:D[e.type].sight
    if(dx**2+(y-e.y)**2<=r*r)return true
  }
  if(s.astra)for(const eye of virtualEyes(s,p))if((x-eye.x)**2+(y-eye.y)**2<=eye.r**2)return true
  return false
}
// Terrain visibility and unit detection are separate. Proximity, a Scout
// or a powered Radar can reveal an otherwise cloaked unit. The same rule
// is used for manual orders, persistent targets, AI, fog and the minimap.
function covert(s,e){
  return !!(s.extended&&(D[e.type].cloak||s.astra&&hiddenRun(s,e))&&!(e.reveal>s.tick))
}
export function cloaked(s,e){
  return covert(s,e)||s.series>=6&&misted(s,e)||!!s.haze58&&screened58(s,e)
}
export function braced(s,e){
  return !!(s.extended&&D[e.type].brace&&e.brace>=15)
}
function spotted(s,p,e,source){
  const mist=s.series>=6&&misted(s,e)
  const smoke=s.haze58&&screened58(s,e)
  if(s.haze58&&potential59(s,e)){
    if(!contact59(s,p,e,source,smoke))return false
    if(smoke)return true
  }
  if(!mist&&!smoke&&!covert(s,e))return true
  for(const u of s.entities){
    if(u.p!==p||u.hp<=0||u.embarked||u.build!==1||u.type==='mole'&&u.walking)continue
    const r=D[u.type].detector||u.type==='radar'&&complete(s,p)?D[u.type].sight:s.astra?extendedDetector(s,u):4
    if(d2(u,e)<=(smoke?Math.min(36,r>4?r*r:6.25):mist?Math.min(49,r*r):r*r))return true
  }
  return false
}
export function detected(s,p,e){
  if(!e)return false
  if(e.p===p||!s.players[p]||s.players[p].dead||s.winner!==null)return true
  if(e.type==='mole'&&e.walking)return false
  // The bank test already checks every observer's own sight.
  if(s.haze58&&potential59(s,e)&&!misted(s,e))return contact59(s,p,e,null,screened58(s,e))
  return visible(s,p,e.x,e.y)&&spotted(s,p,e)
}
// An occupied foreign Factory makes its original plans available to the
// whole production network. Prerequisites, unit caps and costs still apply.
export function hasTech(s,p,type){
  const t=D[type],f=t?.faction
  if(!t||!s.players[p])return false
  if(f==null||s.players[p].faction===f||!s.extended&&type==='marine')return true
  return !!t.producer&&(s.players[p].tech?.salvage[f]||s.entities.some(e=>e.type==='factory'&&e.techFaction===f&&e.p===p&&e.hp>0&&e.build===1))
}
export function reason(s,p,type){
  const pl=s.players[p],t=D[type]
  if(!pl||pl.dead||s.winner!==null)return 'Command offline'
  if(type==='lab'&&!s.astra||type==='satellite'&&!s.horizon)return 'Unavailable'
  if(!structures.includes(type)&&!troops.includes(type))return 'Unavailable'
  if(!s.extended&&newTroops.includes(type))return 'Extended rules only'
  if(!hasTech(s,p,type))return 'Exclusive to '+FACTIONS[t.faction].name
  if((!ocean(s)||s.campaign?.theatre===0)&&(type==='dock'||t.producer==='dock'))return 'Requires a coastal map'
  const absent=missing(s,p,type)
  if(absent)return 'Requires '+D[absent].name
  if(s.map===10&&t.producer&&!complete(s,p))return 'Restore power'
  if(t.producer){
    if(pl.units+pl.queued>=pl.cap)return pl.cap>=64?'Unit limit':'At capacity · build Radar'
    if(!s.entities.some(e=>e.p===p&&canProduce(e.type,type)&&e.build===1&&e.queue.length<6&&e.hp>0))return 'Queue full'
  }
  if(pl.money<t.cost)return 'Need '+(t.cost-pl.money)+' credits'
  return ''
}
// The simulation and the site survey use exactly the same geometry. A plain
// boolean test observes the same fog rules without allocating feedback objects.
export function buildReach(type,anchor,s,p,site){
  if(site?.ward55)return 0
  if(anchor==='block')return site?districtReach(s,p,site,type):0
  return type==='dock'?15:anchor==='radar'&&s?.map===10&&s.players[p].faction===2&&complete(s,p)?14:anchor==='turret'||anchor==='wall'?5.5:8.5
}
export function canBuild(s,p,type,x,y){
  return !buildIssue(s,p,type,x,y)
}
export function buildIssue(s,p,type,x,y,detail){
  if(detail){detail.blocker=null;detail.bridge=false;if(s.series>=6)delete detail.ward55}
  if(!structures.includes(type)||!finite(x)||!finite(y))return 'Invalid site'
  const why=reason(s,p,type)
  if(why)return why
  if(s.horizon&&!visible(s,p,x,y))return 'Scout this site first'
  const r=D[type].r,a={x,y}
  if(reserveLane(s,a,r))return 'Leave the crew route clear'
  if(s.astra&&s.sites.some(o=>o&&d2(a,o)<(r+3)**2))return 'Leave the research ring clear'
  if(x<r+.5||x>sizeOf(s)-.5-r||y<r+.5||y>sizeOf(s)-.5-r)return 'Too close to map edge'
  if(ocean(s)&&!footprint(s,a,r,type==='dock',detail)){
    if(detail?.bridge)return 'Bridge in the way'
    return type==='dock'?'Needs open water':'Needs dry land'
  }
  let linked=false
  // Check range first. An out-of-range survey must never locate a hidden base.
  const local=towns(s)
  if(s.map===10||local){
    linked=s.entities.some(e=>e.p===p&&e.hp>0&&e.build===1&&!mobile(e)&&!e.ward55&&e.type!=='block'&&
      d2(e,a)<=buildReach(type,e.type,s,p)**2)
    if(!linked){
      if(!local)return 'Outside build range'
      const issue=townIssue(s,p,type,a,detail)
      if(issue)return issue
      linked=true
    }
  }
  for(const e of s.entities)if(e.hp>0){
    const ds=d2(e,a)
    if(flight(e)||e.type==='bridge')continue
    const moving=mobile(e),gap=moving?.15:type==='wall'&&e.type==='wall'?-.18:
      s.fieldView&&s.campaign?.format==='expedition'&&e.p===p?1.9:.8
    if(ds<(r+D[e.type].r+gap)**2){
      if(!detail||!detected(s,p,e))return 'Site occupied'
      detail.blocker={x:e.x,y:e.y,r:D[e.type].r+gap}
      return moving?D[e.type].name+' in the way':'Too close to '+D[e.type].name
    }
    if(!linked&&!moving&&e.p===p&&e.build===1&&ds<=buildReach(type,e.type,s,p)**2)linked=true
  }
  if(!linked)return 'Outside build range'
  for(const e of s.rocks)if(d2(e,a)<(e.r+r+.55)**2){
    if(s.horizon&&detail&&!visible(s,p,e.x,e.y))return 'Site occupied'
    if(detail)detail.blocker={x:e.x,y:e.y,r:e.r+.55}
    return 'Rock outcrop'
  }
  for(const e of s.ore)if(d2(e,a)<(r+.9)**2){
    if(s.horizon&&detail&&!visible(s,p,e.x,e.y))return 'Site occupied'
    if(detail)detail.blocker={x:e.x,y:e.y,r:.9}
    return 'Flux deposit'
  }
  return ''
}

// Test the centre and all twelve points around the actual ground footprint.
function footprint(s,a,r,sea,detail){
  const expected=sea?1:0
  for(let i=-1;i<12;i++){
    const ang=i*PI/6
    const x=i<0?a.x:a.x+r*Math.cos(ang),y=i<0?a.y:a.y+r*Math.sin(ang)
    const k=terrainAt(s,x,y)
    if(k===expected)continue
    if(detail){detail.bridge=k===2;detail.blocker={x,y,r:.16}}
    return false
  }
  return true
}
export function dockSite(s,p){
  const core=home(s,p),toward=heading(core,middle(s))
  // Prefer deep, navigable mouths to small inland pools. A dock has to
  // leave room for a ship to clear the hull in at least one direction.
  let best=null,score=-Infinity
  for(const r of [14.2,15,16.5,13.6,18,19.5,21]){
    for(let i=0;i<48;i++){
      const a=toward+(i%2?1:-1)*Math.ceil(i/2)*PI/24
      const pos=point(s,core.x+r*Math.cos(a),core.y+r*Math.sin(a))
      if(!canBuild(s,p,'dock',pos.x,pos.y))continue
      let q=-r*1.3-i*.1
      for(let k=0;k<16;k++){
        const dx=Math.cos(k*PI/8),dy=Math.sin(k*PI/8)
        for(const extent of [2,3.8,5.2,7.5,11,14]){
          const x=pos.x+extent*dx,y=pos.y+extent*dy
          if(x<1||y<1||x>sizeOf(s)-1||y>sizeOf(s)-1||!seaAt(s,x,y))break
          q+=1
        }
      }
      if(q>score){score=q;best=pos}
    }
  }
  return best
}
function startFleet(s,p){
  const berth=dockSite(s,p)
  if(!berth)return
  const dock=spawn(s,p,'dock',berth.x,berth.y)
  const ship=s.extended?fleets[s.players[p].faction]:s.players[p].faction===0?'carrier':'cutter'
  for(const type of [ship,'landing']){
    const at=freeSpawn(s,dock,type)
    if(at)spawn(s,p,type,at.x,at.y)
  }
}
// Transports keep embarked units outside the active world. They continue to
// count against the population cap, and survive save/restore with their IDs.
function deploySite(s,e){
  const r=D.factory.r
  if(terrainAt(s,e.x,e.y)!==0)return null
  for(let i=0;i<49;i++){
    const a=i*2.4,dr=.48*Math.sqrt(i)
    const at=point(s,e.x+dr*Math.cos(a),e.y+dr*Math.sin(a))
    if(at.x<r+.5||at.x>sizeOf(s)-.5-r||at.y<r+.5||at.y>sizeOf(s)-.5-r||!footprint(s,at,r,false))continue
    if(s.rocks.some(o=>d2(o,at)<(o.r+r+.5)**2)||s.ore.some(o=>d2(o,at)<(r+.8)**2))continue
    if(s.entities.some(o=>o!==e&&!flight(o)&&o.type!=='bridge'&&d2(o,at)<(D[o.type].r+r+(mobile(o)?.12:.8))**2))continue
    return at
  }
  return null
}
export function deployReason(s,e){
  return !e||e.type!=='mole'||e.hp<=0?'Select a Mole':deploySite(s,e)?'':'Move to clear, open land'
}
function deploy(s,e){
  const at=deploySite(s,e)
  if(!at)return
  emit(s,'deploy',e,at)
  const f=spawn(s,e.p,'factory',at.x,at.y,false)
  // The rig is consumed. Retain its ID so the selection follows the new factory.
  f.id=e.id;f.deployed=true
  if(s.astra&&s.players[e.p].faction===2&&s.players[e.p].tech.levels[1]>=3)f.plate=60
  s.entities.splice(s.entities.indexOf(e),1)
  totals(s)
}
function embark(s,e,ship){
  if(!canLoad(e,ship)||ship.hp<=0||ship.passengers.length>=D[ship.type].capacity){setOrder(e,'guard');return}
  if(d2(e,ship)>2.5**2){steer(s,e,ship);return}
  setOrder(e,'guard');e.walking=false;e.embarked=true
  ship.passengers.push(e)
  emit(s,'loaded',ship,e)
}
function unload(s,ship){
  for(const e of ship.passengers.slice()){
    const at=ship.fracture60?doorway60(s,ship,e):freeSpawn(s,ship,e.type,true)
    if(!at)continue
    ship.passengers.splice(ship.passengers.indexOf(e),1)
    delete e.embarked
    e.x=at.x;e.y=at.y;setOrder(e,'guard')
    if(s.legacy86)e.commit86=s.tick+45
    s.entities.push(e);emit(s,'unloaded',ship,e)
  }
  if(ship.type==='block'&&!ship.passengers.length&&!ship.fall60){
    ship.p=-1;ship.repair=false;s.geom++
  }
}
function mobility(s,c){
  if(!Array.isArray(c.ids))return
  const wanted=new Set(c.ids)
  const ship=s.entities.find(e=>e.id===c.target&&e.hp>0&&e.p===c.p)
  for(const e of s.entities.filter(e=>e.p===c.p&&e.hp>0&&wanted.has(e.id))){
    if(c.cmd==='deploy'&&e.type==='mole'){deploy(s,e);if(s.legacy86&&e.hp>0&&!s.entities.includes(e))order86(s,c,e)}
    if(c.cmd==='unload'&&D[e.type].capacity){
      const count=e.passengers.length
      if(s.legacy86&&count)order86(s,c,e,count)
      unload(s,e)
    }
    if(c.cmd==='load'&&canLoad(e,ship)&&ship.passengers.length<D[ship.type].capacity){
      setOrder(e,'load',null,ship.id)
      if(s.legacy86)order86(s,c,e,1,ship,ship.type)
    }
  }
}

// A block is a shelter, never a transport. The eleventh berth is reserved
// so a full squad can still call in an Engineer.
export function canGarrison(e,b){
  if(!e||!D[e.type]?.infantry||e.embarked||e.hp<=0||b?.type!=='block'||b.hp<=0||b.fall60||b.p>=0&&b.p!==e.p)return false
  const crew=b.passengers,capacity=D.block.capacity
  return crew.length<capacity&&(crew.length<capacity-1||e.type==='engineer'||crew.some(u=>u.type==='engineer'))
}
export function canFortify(e,b){
  return e?.type==='engineer'&&e.hp>0&&!!b&&e.p===b.p&&b.hp>0&&b.build===1&&
    !!D[b.type]?.building&&b.type!=='spire'&&b.type!=='bridge'&&!b.fall60&&!(b.fortify>=1)
}
export function canCapture(s,e,t){
  if(e?.type!=='engineer'||e.hp<=0||e.embarked||!t||t.p<0||e.p===t.p||t.hp<=0||t.build!==1||
    t.embarked||t.passengers?.length||ceasefire(s)||!detected(s,e.p,t))return false
  if(!mobile(t))return t.type!=='core'&&t.type!=='spire'&&t.type!=='block'&&t.type!=='bridge'
  return (ground(t)||t.type==='mole'&&!t.walking)&&!waterAt(s,t.x,t.y)
}
function fieldOrder(s,c){
  if(!Array.isArray(c.ids))return
  const t=s.entities.find(o=>o.id===c.target&&o.hp>0)
  if(!t||!detected(s,c.p,t))return
  const wanted=new Set(c.ids)
  for(const e of s.entities){
    if(e.p!==c.p||e.hp<=0||!wanted.has(e.id)||e.embarked)continue
    if(c.cmd==='garrison'?!canGarrison(e,t):c.cmd==='fortify'?!canFortify(e,t):!canCapture(s,e,t))continue
    // A direct order to enter the same block promotes tentative shelter to
    // a human commitment. The local risk check must no longer cancel it.
    if(e.order===c.cmd&&e.target===t.id&&!(s.initiative&&e.shelter86))continue
    setOrder(e,c.cmd,null,t.id)
    if(s.legacy86)order86(s,c,e,1,t,t.type)
    if(c.cmd==='capture')e.breachOwner=t.p
  }
}
// One crew's work per tick, whether protected inside or sent to the wall.
// Award only the new plating, never a fraction of the damage already taken.
function reinforce(s,b){
  if(b.fortify>=1||b.fortifiedAt===s.tick)return
  b.fortifiedAt=s.tick
  b.foundationHp??=b.maxHp
  b.fortifyTicks=(b.fortifyTicks||0)+1
  b.fortify=q(b.fortifyTicks/300)
  const next=Math.round(b.foundationHp*(1+b.fortifyTicks/600))
  b.hp+=next-b.maxHp;b.maxHp=next
  if(b.fortify===1)emit(s,'reinforced',b)
}
function seize(s,e,t){
  const previous=t.p
  if(s.campaign){ticket(s,t,true);ticket(s,e,true)}
  if(s.legacy86)captured86(s,t)
  if(s.astra)for(const k of ['watch','mast','shield','donor','refit','rush','siteSight','expire','silenced','tunnel','transit','pace','plating','fitter','bench','waitFlag','flag','plate','unfold','linkUntil','lightPlate'])delete t[k]
  // The former player recovers paid, unfinished orders. Nothing queued
  // by that player may emerge as a free unit for the capturing side.
  for(const type of t.queue)s.players[previous].money+=D[type].cost
  t.queue=[];t.progress=0;t.target=null;t.p=e.p
  if(mobile(t)){
    setOrder(t,t.type==='miner'?'harvest':'guard')
    t.walking=false
  }else{
    if(t.type==='factory')t.techFaction??=s.players[previous].faction
    t.repair=false;t.rally=null;s.geom++
  }
  // Retire the Engineer through the same end-of-step pass as boarding.
  // No explosion, corpse, or duplicate ID in a restored match.
  e.embarked=true
  emit(s,'seized',t,e,{previous})
}
// The shared flow grid allows space for vehicles. In the last few tiles
// infantry can fit through a narrower passage between adjacent buildings.
// Aim for a visible part of the perimeter without changing contact range.
function fieldApproach(s,e,t,reach){
  if(d2(e,t)>(reach+4)**2)return false
  const domain=domainOf(e),radius=D[e.type].r+.015
  const obstacles=navigation(s,domain).obstacles,angle=heading(t,e)
  for(const offset of [0,-.35,.35,-.7,.7,-1.05,1.05]){
    const dest=point(s,t.x+(reach-.1)*Math.cos(angle+offset),t.y+(reach-.1)*Math.sin(angle+offset))
    if(d2(t,dest)>reach**2)continue
    const dx=dest.x-e.x,dy=dest.y-e.y,length2=dx*dx+dy*dy
    if(length2<.000001)continue
    let clear=true
    for(const o of obstacles){
      const u=clamp(((o.x-e.x)*dx+(o.y-e.y)*dy)/length2,0,1)
      if(u>0&&(e.x+u*dx-o.x)**2+(e.y+u*dy-o.y)**2<(o.r+radius)**2){clear=false;break}
    }
    if(!clear)continue
    if(ocean(s)&&domain==='land'){
      const n=Math.ceil(Math.sqrt(length2)*10)
      for(let i=1;i<=n;i++)if(waterAt(s,e.x+dx*i/n,e.y+dy*i/n)){clear=false;break}
    }
    if(clear){moveFree(s,e,dest);return true}
  }
  return false
}
function fieldWork(s,e,t){
  const occupy=e.order==='garrison',capture=e.order==='capture'
  if(e.shelter86&&(e.shelter86.until<=s.tick||!localCover86(s,e,t))){cancelCover86(e);return}
  if(!t||(occupy?!canGarrison(e,t):capture?t.p!==e.breachOwner||!canCapture(s,e,t):!canFortify(e,t))){
    setOrder(e,'guard');return
  }
  const reach=D[t.type].r+D[e.type].r+(occupy?.86:.66)
  if(d2(e,t)>reach**2){
    if(capture){e.contact=0;e.captureProgress=0}
    if(!fieldApproach(s,e,t,reach)){
      if(e.shelter86)cancelCover86(e)
      else walkTo(s,e,t)
    }
    return
  }
  e.a=heading(e,t)
  if(occupy){
    if(t.p<0){t.p=e.p;s.geom++}
    if(e.shelter86&&!e.shelter86.group)record86(s,e.p,'shelter',t,{unit:e.type,id:e.id,target:'block',role:'guard'})
    setOrder(e,'guard');e.embarked=true
    t.passengers.push(e);emit(s,'loaded',t,e)
    return
  }
  if(capture){
    const duration=mobile(t)?30:50
    e.contact=(e.contact||0)+1;e.captureProgress=q(e.contact/duration)
    if(e.contact===1)emit(s,'breach',t,e,{attacker:e.id})
    if(e.contact>=duration)seize(s,e,t)
    return
  }
  reinforce(s,t)
  if(t.fortify>=1)setOrder(e,'guard')
}
function defendBlock(s,b,targets){
  if(b.p<0||b.fall60)return
  const radius=b.fracture60&&!b.breach61?D.block.r*.5:D.block.r
  for(const u of b.passengers){
    if(u.type==='engineer'){reinforce(s,b);continue}
    if(u.cd>0)u.cd--
    if(u.cd>0||ceasefire(s))continue
    // Use the real weapon and its anti-air, damage and cooldown rules.
    // Positions along the front wall spread muzzle flashes across the face.
    const range=radius+D[u.type].range
    // Bound by the largest possible footprint before any contact tests.
    // Preserve the original entity order and strict tie break.
    let t=null,best=Infinity
    const reach=range+maxHitRadius
    for(const a of targets){
      if(Math.abs(a.x-b.x)>reach||a.p<0||a.p===b.p||a.hp<=0||a.embarked)continue
      const r2=d2(b,a)
      if(b.breach61&&through61(b,a)&&r2>(D[u.type].range+D[a.type].r+D.block.r*.5)**2)continue
      if(r2<best&&r2<=(range+D[a.type].r)**2&&canHit(u,a)&&detected(s,b.p,a)){t=a;best=r2}
    }
    if(!t)continue
    const angle=heading(b,t)+((u.id%7)-3)*.21
    u.x=q(b.x+Math.cos(angle)*radius*.8);u.y=q(b.y+Math.sin(angle)*radius*.8)
    u.a=heading(u,t)
    fire(s,u,t,targets)
  }
}
function domainOf(e){
  return D[e.type].domain||'land'
}
function allowed(s,domain,x,y){
  if(domain==='sea')return seaAt(s,x,y)
  if(domain==='land')return !waterAt(s,x,y)
  return true
}
export function onRoad(s,e){
  if(!s.horizon||!D[e.type]?.speed)return false
  const domain=D[e.type].domain
  return (!domain||domain==='amphibious')&&roadSurface(s,e.x,e.y)
}
export function moveRate(s,e){
  let rate=D[e.type].speed*(s.players[e.p].faction===0?.118:.10)
  if(s.campaign?.format==='expedition')rate*=paceAt(s,e)
  if(!s.extended)return rate
  if(s.astra){
    if(e.plate&&!e.lightPlate&&!(e.expire<=s.tick))rate*=.85
    return rate*Math.max(travel(s,e),e.boost>s.tick?1.5:e.road>s.tick?1.28:onRoad(s,e)?1.2:1)
  }
  if(e.boost>s.tick)return rate*1.5
  if(e.road>s.tick)return rate*1.28
  if(onRoad(s,e))return rate*1.2
  return rate
}
function moveFree(s,e,dest){
  const dx=dest.x-e.x,dy=dest.y-e.y,dd=dx*dx+dy*dy
  if(dd<.000001)return
  const step=moveRate(s,e)
  const k=Math.min(1,step/Math.sqrt(dd))
  e.x=q(e.x+dx*k);e.y=q(e.y+dy*k);e.a=q(Math.atan2(dy,dx));e.walking=true
}
function seaSteer(s,e,dest,domain){
  const nav=navigation(s,domain),width=nav.width,start=Math.floor(e.y)*width+Math.floor(e.x)
  const dx=dest.x-e.x,dy=dest.y-e.y,d=Math.hypot(dx,dy)
  // Allow a clear straight path first. A field around a blocked destination
  // leads units to the closest navigable shoreline or bridge approach.
  let straight=true
  if(s.map===10&&d>1.25){
    // A quarter-tile inlet may fit between the current unit and the
    // first long-range sample. Check the actual next step as well.
    const step=moveRate(s,e)/d
    straight=allowed(s,domain,q(e.x+dx*step),q(e.y+dy*step))
  }
  for(let i=1,n=Math.ceil(d*1.6);straight&&i<=n;i++){
    const x=e.x+dx*i/n,y=e.y+dy*i/n
    if(nav.blocked[Math.floor(y)*width+Math.floor(x)]||!allowed(s,domain,x,y)){straight=false;break}
  }
  if(straight||d<1.25)return moveFree(s,e,dest)
  const field=flow(nav,dest,start)
  if(field[start]===0)return moveFree(s,e,dest)
  const choices=nav.neighbors.subarray(start<<3,(start<<3)+nav.degree[start])
  // After three seconds without progress, steer around friendly traffic
  // at a bottleneck. Keep the shared flow field independent of the convoy.
  const convoy=s.frontier&&domain==='land'&&e.goal===dest&&e.stall>=30&&d>6?
    s.entities.filter(u=>Math.abs(u.x-e.x)<4&&u!==e&&u.p===e.p&&mobile(u)&&!flight(u)&&d2(u,e)<16):null
  let score=Infinity,target=null
  for(const k of choices){
    const x=k%width+.5,y=Math.floor(k/width)+.5
    let value=field[k]*3.5+Math.hypot(x-dest.x,y-dest.y)+.23*((x-e.x)**2+(y-e.y)**2)
    if(convoy)for(const u of convoy){
      const clearance=D[e.type].r+D[u.type].r+.2
      value+=7*Math.max(0,clearance-Math.hypot(x-u.x,y-u.y))
    }
    if(value>=score)continue
    // A coarse coast cell may contain dry ground at both centres and a
    // narrow water sliver in between. Prefer the next usable neighbour.
    let clear=true
    for(let k=1;k<=8;k++)if(!allowed(s,domain,e.x+(x-e.x)*k/8,e.y+(y-e.y)*k/8)){clear=false;break}
    if(clear){target={x,y};score=value}
  }
  moveFree(s,e,target||dest)
}

// Occupancy and shared destination fields are derived entirely from static footprints.
// A restored simulation lazily recreates them. Updating a building invalidates the fields.
// Land and sea share the same sampled shoreline. Store an 8-bit direction
// mask per cell, indexed by the original neighbour order. A new structure
// invalidates its collision layer only. A bridge collapse changes the coast.
const tideCache=new Map()
function shoreline(s,width,directions){
  let mask=0
  for(const e of s.entities)if(e.type==='bridge'&&e.hp>0)mask|=1<<e.bridgeIndex
  const key=s.map+"|"+mask+(s.campaign?.format==='expedition'?'|'+s.campaign.theatre+'|'+Number(!!s.campaign.state?.raised):'')
  let tide=tideCache.get(key)
  if(tide)return tide
  const count=width*width
  const wet=new Uint8Array(count),land=new Uint8Array(count),sea=new Uint8Array(count)
  // An intact bridge replaces its underlying water. Resolve it once on the
  // quarter-tile chart instead of scanning entities for every edge sample.
  if(s.map===10){
    const fine=new Uint8Array(count*16),stride=width*4
    const zones=geography.coastZones(s.map),depth=geography.coastGrid(s.map)
    for(let i=0;i<fine.length;i++){
      const k=zones[i]
      fine[i]=k<2?k:!((mask>>(k-2))&1)&&depth[i]<0?1:0
    }
    for(let y=0,i=0;y<width;y++){
      let c=(4*y+2)*stride+2
      for(let x=0;x<width;x++,c+=4)wet[i++]=fine[c]
    }
    // E, S and SE hit the centre once and three quarter points twice.
    // SW rounds negative x down and therefore has seven distinct samples.
    const se=stride+1,sw=stride-1
    for(let y=0,i=0;y<width;y++){
      let c=(4*y+2)*stride+2
      for(let x=0;x<width;x++,c+=4,i++){
        const w=wet[i],rule=w?sea:land,j=i+width
        if(x+1<width&&wet[i+1]===w&&fine[c+1]===w&&fine[c+2]===w&&fine[c+3]===w){
          rule[i]|=1;rule[i+1]|=4
        }
        if(y+1===width)continue
        if(wet[j]===w&&fine[c+stride]===w&&fine[c+2*stride]===w&&fine[c+3*stride]===w){
          rule[i]|=2;rule[j]|=8
        }
        if(x+1<width&&wet[j+1]===w&&fine[c+se]===w&&fine[c+2*se]===w&&fine[c+3*se]===w){
          rule[i]|=16;rule[j+1]|=64
        }
        if(x&&wet[j-1]===w&&fine[c-1]===w&&fine[c+sw]===w&&fine[c+sw-1]===w&&
           fine[c+2*sw]===w&&fine[c+2*sw-1]===w&&fine[c+3*sw]===w&&fine[c+3*sw-1]===w){
          rule[i]|=32;rule[j-1]|=128
        }
      }
    }
  }else{
    for(let i=0;i<count;i++)wet[i]=+waterAt(s,i%width+.5,Math.floor(i/width)+.5)
    // Each connecting segment is symmetric, including the seven samples.
    for(let i=0;i<count;i++){
      const ix=i%width,iy=Math.floor(i/width)
      for(const n of [0,1,4,5]){
        const j=i+directions[n],dx=j%width-ix
        if(j>=count||Math.abs(dx)>1||wet[i]!==wet[j])continue
        const dy=Math.floor(j/width)-iy
        let k=1
        for(;k<8;k++)if(+waterAt(s,ix+.5+dx*k/8,iy+.5+dy*k/8)!==wet[i])break
        if(k===8){
          const rule=wet[i]?sea:land
          rule[i]|=1<<n
          rule[j]|=1<<(n+2)
        }
      }
    }
  }
  if(tideCache.size>=6)tideCache.delete(tideCache.keys().next().value)
  tide={wet,land,sea}
  tideCache.set(key,tide)
  return tide
}
const maps=new WeakMap()
function navigation(s,domain='land'){
  if(!maps.has(s))maps.set(s,new Map())
  const layers=maps.get(s)
  let nav=layers.get(domain)
  if(nav&&nav.geom===s.geom&&nav.terrain===s.rocks)return nav
  const width=sizeOf(s),count=width*width,binWidth=width/4
  const directions=[1,width,-1,-width,width+1,width-1,-width-1,1-width]
  const obstacles=s.rocks.concat(s.entities.filter(e=>!mobile(e)&&e.type!=='bridge').map(e=>({p:e.p,x:e.x,y:e.y,r:D[e.type].r})))
  const blocked=new Uint8Array(count),bins=Array.from({length:binWidth*binWidth},()=>[])
  for(const o of obstacles){
    const r=o.r+.68
    for(let y=Math.max(0,Math.floor(o.y-r));y<width&&y<=o.y+r;y++)
      for(let x=Math.max(0,Math.floor(o.x-r));x<width&&x<=o.x+r;x++)
        if((x+.5-o.x)**2+(y+.5-o.y)**2<r*r)blocked[y*width+x]=1
    for(let y=Math.max(0,Math.floor((o.y-r)/4));y<binWidth&&y*4<=o.y+r;y++)
      for(let x=Math.max(0,Math.floor((o.x-r)/4));x<binWidth&&x*4<=o.x+r;x++)bins[y*binWidth+x].push(o)
  }
  const tide=ocean(s)&&domain!=='amphibious'?shoreline(s,width,directions):null
  const coast=tide?.[domain],water=domain==='sea'?1:0
  if(tide)for(let i=0;i<count;i++)if(tide.wet[i]!==water)blocked[i]=1
  // Construction changes the paths through the footprint and its adjacent
  // ring only. Reuse the rest of the 57,600-cell graph on The Long Reach.
  const prior=s.map===10&&nav?.tide===tide?nav:null
  const neighbors=prior?.neighbors||new Uint16Array(count*8),degree=prior?.degree||new Uint8Array(count)
  const connect=i=>{
    const mask=coast&&!blocked[i]?coast[i]:255
    const x=i%width,south=i+width,north=i-width
    const east=x+1<width,west=x>0
    const e=east&&!blocked[i+1],s=south<count&&!blocked[south]
    const w=west&&!blocked[i-1],n=north>=0&&!blocked[north]
    // Keep the original direction order. A diagonal needs one open flank,
    // irrespective of the coast mask on the two cardinal edges.
    const start=i<<3
    let end=start
    if(e&&(mask&1))neighbors[end++]=i+1
    if(s&&(mask&2))neighbors[end++]=south
    if(w&&(mask&4))neighbors[end++]=i-1
    if(n&&(mask&8))neighbors[end++]=north
    if((mask&16)&&east&&south<count&&(e||s)&&!blocked[south+1])neighbors[end++]=south+1
    if((mask&32)&&west&&south<count&&(w||s)&&!blocked[south-1])neighbors[end++]=south-1
    if((mask&64)&&west&&north>=0&&(w||n)&&!blocked[north-1])neighbors[end++]=north-1
    if((mask&128)&&east&&north>=0&&(e||n)&&!blocked[north+1])neighbors[end++]=north+1
    degree[i]=end-start
  }
  let changed=!prior
  if(prior){
    for(let i=0;i<count;i++)if(blocked[i]!==prior.blocked[i]){
      changed=true
      connect(i)
      for(const delta of directions){
        const j=i+delta
        if(j>=0&&j<count&&Math.abs(i%width-j%width)<=1)connect(j)
      }
    }
  }else for(let i=0;i<count;i++)connect(i)
  // One shared budget for every land, water and amphibious destination.
  // Retain a domain's fields if only another domain's graph changed.
  const pool=s.map===10?(layers.pool??=new Map()):null
  const offset=pool?(domain==='sea'?count:domain==='amphibious'?2*count:0):0
  if(pool&&changed)for(const key of pool.keys())if(key>=offset&&key<offset+count)pool.delete(key)
  nav={width,binWidth,geom:s.geom,terrain:s.rocks,blocked,neighbors,degree,bins,obstacles,
    tide,fields:pool||new Map(),offset,queue:prior?.queue}
  layers.set(domain,nav);return nav
}
function flow(nav,goal,start){
  const width=nav.width
  const key=Math.floor(goal.y)*width+Math.floor(goal.x),index=key+nav.offset
  let dist=nav.fields.get(index)
  const large=width===240
  if(dist&&(!large||dist.radius===Infinity||dist[start]<dist.radius))return dist
  const required=large&&start!==undefined&&!nav.blocked[start]?start:-1
  const minimum=dist?dist.radius*2:10
  if(!dist&&nav.fields.size>=(large?224:256)){
    const oldest=nav.fields.keys().next().value
    if(large)dist=nav.fields.get(oldest)
    nav.fields.delete(oldest)
  }
  dist??=new Int16Array(width*width)
  dist.fill(32000)
  // High-index cells in the 240 × 240 theatre exceed signed 16-bit range.
  const fifo=nav.queue??=new Uint16Array(width*width)
  let head=0,tail=0
  const gx=key%width,gy=Math.floor(key/width)
  for(let r=0;r<16&&!tail;r++){
    for(let y=Math.max(0,gy-r);y<=Math.min(width-1,gy+r);y++)
      for(let x=Math.max(0,gx-r);x<=Math.min(width-1,gx+r);x++){
        const i=y*width+x
        if(!nav.blocked[i]){dist[i]=0;fifo[tail++]=i}
      }
  }
  // Stop after visiting the origin plus its complete ring of neighbours.
  // Rebuild only if another unit sharing this goal starts farther away.
  if(large)dist.radius=Infinity
  while(head<tail){
    const i=fifo[head++], nd=dist[i]+1, end=(i<<3)+nav.degree[i]
    if(required!==-1&&nd>minimum&&nd>dist[required]+2){
      dist.radius=nd-1
      break
    }
    for(let n=i<<3;n<end;n++){
      const j=nav.neighbors[n]
      if(dist[j]>nd){dist[j]=nd;fifo[tail++]=j}
    }
  }
  nav.fields.set(index,dist);return dist
}
// A new structure can leave a narrow lane between a refinery and a Core.
// Only stopped harvesters need this higher-resolution search. They may hug
// friendly structures, but terrain and opposing buildings remain solid.
function escapeLane(nav,e,dest){
  const scale=4,w=scale*nav.width,size=w*w
  const start=Math.round(e.y*scale)*w+Math.round(e.x*scale)
  const prev=nav.prev ??= new Int32Array(size),fifo=nav.fifo ??= new Int32Array(size)
  prev.fill(0)
  for(const o of nav.obstacles){
    const r=(o.r+(o.p===e.p ? .19 : .615))*scale,x=o.x*scale,y=o.y*scale
    for(let row=Math.max(0,Math.ceil(y-r));row<w&&row<=y+r;row++)
      for(let col=Math.max(0,Math.ceil(x-r));col<w&&col<=x+r;col++)
        if((col-x)**2+(row-y)**2<r*r)prev[row*w+col]=-1
  }
  const steps=[1,w,-1,-w,w+1,w-1,-w+1,-w-1]
  let head=0,tail=1,best=start,minimum=d2(e,dest)
  const stop=dest.type==='refinery'?2.48**2:.7**2
  fifo[0]=start;prev[start]=start
  while(head<tail){
    const i=fifo[head++],x=i%w,y=Math.floor(i/w)
    const score=(x/scale-dest.x)**2+(y/scale-dest.y)**2
    if(score<minimum){minimum=score;best=i;if(score<stop)break}
    for(const step of steps){
      const j=i+step,col=j%w,row=Math.floor(j/w)
      if(prev[j]!==0||col<3||col>w-3||row<3||row>w-3)continue
      if(col!==x&&row!==y&&prev[i+col-x]===-1&&prev[j+x-col]===-1)continue
      prev[j]=i;fifo[tail++]=j
    }
  }
  const path=[]
  for(let i=best;i!==start;i=prev[i])path.push({x:i%w/scale,y:Math.floor(i/w)/scale})
  return path.reverse().slice(0,70)
}
function harvestRoute(s,e,dest){
  const lane=e.lane
  if(lane){
    if(lane.geom===s.geom&&lane.x===dest.x&&lane.y===dest.y&&s.tick<lane.until){
      while(lane.path.length&&d2(e,lane.path[0])<.21**2)lane.path.shift()
      if(lane.path.length)return lane.path[0]
    }
    delete e.lane;delete e.probe
  }
  const last=e.probe
  if(!last||last.x!==dest.x||last.y!==dest.y||s.tick-last.tick>=16){
    e.probe={x:dest.x,y:dest.y,px:e.x,py:e.y,tick:s.tick}
    if(last&&s.tick-last.tick===16&&last.x===dest.x&&last.y===dest.y&&(e.x-last.px)**2+(e.y-last.py)**2<1){
      const path=escapeLane(navigation(s),e,dest)
      if(path.length){
        e.lane={x:dest.x,y:dest.y,geom:s.geom,path,until:s.tick+70}
        return path[0]
      }
    }
  }
  return dest
}
// A coarse tile can be closed even when the space between two buildings
// admits a real infantry or landing craft footprint. Search a *local*
// half-tile patch only after a measured stall. Preserve the coast, every
// physical obstacle radius and the unit's original destination.
function localLane(s,e,dest,domain){
  const nav=navigation(s,domain)
  const radius=D[e.type].r+.035
  const side=49,mid=24,center=mid*(side+1),count=side*side
  const bound=s.series>=11&&s.campaign?.format==='standard'?nav.width-.65:79.35
  const prev=nav.finePrev??=new Int16Array(count)
  const fifo=nav.fineQueue??=new Int16Array(count)
  prev.fill(0)
  const gx=e.x-mid*.5,gy=e.y-mid*.5
  for(const o of nav.obstacles){
    const r=o.r+radius,x=o.x-gx,y=o.y-gy
    if(x+r<0||x-r>side*.5||y+r<0||y-r>side*.5)continue
    for(let j=Math.max(0,Math.ceil(2*(y-r)));j<side&&j*.5<=y+r;j++)
      for(let i=Math.max(0,Math.ceil(2*(x-r)));i<side&&i*.5<=x+r;i++)
        if((i*.5-x)**2+(j*.5-y)**2<r*r)prev[i+j*side]=-1
  }
  const field=flow(nav,dest)
  let head=0,tail=1,best=center,lowest=Infinity
  fifo[0]=center;prev[center]=center
  const steps=[1,side,-1,-side,side+1,side-1,-side+1,-side-1]
  while(head<tail){
    const i=fifo[head++],col=i%side,row=i/side|0,x=gx+col*.5,y=gy+row*.5
    const k=(x|0)+(y|0)*nav.width
    if(field[k]<32000){
      const cost=field[k]+.05*((x-dest.x)**2+(y-dest.y)**2)
      if(cost<lowest){lowest=cost;best=i}
      if(field[k]===0)break
    }
    for(const off of steps){
      const j=i+off,c=j%side,r=j/side|0
      if(prev[j]!==0||Math.abs(c-col)>1)continue
      const xx=gx+.5*c,yy=gy+.5*r
      if(xx<.65||yy<.65||xx>bound||yy>bound)continue
      if(c!==col&&r!==row&&(prev[i+c-col]===-1||prev[j+col-c]===-1))continue
      if(!allowed(s,domain,xx,yy)||!allowed(s,domain,(xx+x)*.5,(yy+y)*.5))continue
      prev[j]=i;fifo[tail++]=j
    }
  }
  const path=[]
  for(let i=best;i!==center;i=prev[i])path.push({x:q(gx+(i%side)*.5),y:q(gy+(i/side|0)*.5)})
  return path.reverse().slice(0,48)
}
function unstick(s,e,dest,domain){
 const ramp=e.ramp
 if(ramp){
   if(s.tick<ramp.until&&d2(dest,ramp)<16&&ramp.geom===s.geom){
     while(ramp.path.length&&d2(e,ramp.path[0])<.17**2)ramp.path.shift()
     if(ramp.path.length){moveFree(s,e,ramp.path[0]);return true}
   }
   delete e.ramp
 }
 const probe=e.trial
 if(!probe){e.trial={x:e.x,y:e.y,at:s.tick+16};return false}
 if(probe.at>s.tick)return false
 const stuck=d2(e,probe)<1&&d2(e,dest)>9
 e.trial={x:e.x,y:e.y,at:s.tick+(stuck?45:16)}
 if(!stuck)return false
 const path=localLane(s,e,dest,domain)
 if(!path.length)return false
 e.ramp={x:dest.x,y:dest.y,geom:s.geom,until:s.tick+120,path}
 moveFree(s,e,path[0])
 return true
}
function steer(s,e,dest){
  const domain=domainOf(e)
  if(domain==='air'||domain==='burrow')return moveFree(s,e,dest)
  // Resolve a stalled pickup against real hull and infantry footprints.
  // Limit the half-tile search to an observed stall, never to every mover.
  const ferry=s.map===10&&s.series>=11&&s.campaign?.format==='standard'&&(e.type==='landing'||e.order==='load'&&dest.type==='landing')
  if((ferry||s.campaign?.format==='expedition')&&unstick(s,e,dest,domain))return
  if(ocean(s))return seaSteer(s,e,dest,domain)
  if(e.type==='miner'&&e.order==='harvest')dest=harvestRoute(s,e,dest)
  const nav=navigation(s),width=nav.width,start=Math.floor(e.y)*width+Math.floor(e.x),coord={x:dest.x,y:dest.y}
  let dx=coord.x-e.x,dy=coord.y-e.y,dd=dx*dx+dy*dy
  if(dd<.000001)return
  // Straight-line steering keeps open ground fluid. Flow fields bend around ridges.
  if(dd>1.7){
    const ax=Math.min(e.x,coord.x)-3.6,bx=Math.max(e.x,coord.x)+3.6
    const ay=Math.min(e.y,coord.y)-3.6,by=Math.max(e.y,coord.y)+3.6
    for(const o of nav.obstacles){
      if(o.x<ax||o.x>bx||o.y<ay||o.y>by)continue
      const t=((o.x-e.x)*dx+(o.y-e.y)*dy)/dd
      if(t<=0||t>=1)continue
      if((e.x+t*dx-o.x)**2+(e.y+t*dy-o.y)**2>(o.r+D[e.type].r+.085)**2)continue
      const field=flow(nav,dest),choices=nav.neighbors.subarray(start<<3,(start<<3)+nav.degree[start])
      let best=Infinity,j=-1
      for(const k of choices){
        const px=k%width+.5,py=Math.floor(k/width)+.5
        const score=field[k]*2+Math.sqrt((px-coord.x)**2+(py-coord.y)**2)+.18*((px-e.x)**2+(py-e.y)**2)
        if(score<best){best=score;j=k}
      }
      if(j>=0&&field[start]!==0&&field[j]<32000){
        dx=j%width+.5-e.x;dy=Math.floor(j/width)+.5-e.y;dd=dx*dx+dy*dy
      }
      break
    }
  }
  if(dd<.000001)return
  const step=moveRate(s,e)
  const scale=Math.min(1,step/Math.sqrt(dd))
  e.x=q(e.x+dx*scale);e.y=q(e.y+dy*scale)
  e.a=q(Math.atan2(dy,dx));e.walking=true
}
// A returning harvester needs to cross the approach lane of outbound ones.
// Weight equally loaded peers equally, independent of their spawn order.
const inbound=e=>e.order==='harvest'&&(e.cargo>=160||e.returning||e.retreating)?1:0
// A single synchronous collision sweep owns these scratch positions.
// Full precision, same pair order. Each previous pair has already updated
// the next mover by the time it reaches the outer loop.
let sweepX=new Float64Array(128),sweepY=new Float64Array(128)
function separate(s,movers){
  const nav=navigation(s),n=movers.length
  if(n>sweepX.length){
    sweepX=new Float64Array(n*2)
    sweepY=new Float64Array(n*2)
  }
  const xs=sweepX,ys=sweepY
  for(let i=0;i<n;i++){xs[i]=movers[i].x;ys[i]=movers[i].y}
  for(let i=0;i<movers.length;i++){
    const a=movers[i], ar=D[a.type].r
    let ax=xs[i],ay=ys[i]
    for(let j=i+1;j<n;j++){
      const dx=xs[j]-ax
      if(dx>2.6||dx< -2.6)continue
      const dy=ys[j]-ay
      if(dy>2.6||dy< -2.6)continue
      const b=movers[j]
      const r=ar+D[b.type].r+.06,dd=dx*dx+dy*dy
      if(dd>=r*r||flight(a)!==flight(b)||a.type==='mole'&&a.walking||b.type==='mole'&&b.walking)continue
      const d=Math.sqrt(dd),k=.39*(r-d)/(d||1),xx=d?dx*k:r*.36,yy=d?dy*k:0
      const am=a.type==='miner',bm=b.type==='miner'
      const factor=am&&bm?1+.75*(inbound(b)-inbound(a)):am ? .5 : bm ? 1.5 : 1
      ax-=xx*factor;ay-=yy*factor;xs[j]+=xx*(2-factor);ys[j]+=yy*(2-factor)
    }
    a.x=ax;a.y=ay
  }
  for(const e of movers){
    let x=clamp(e.x,.62,sizeOf(s)-.62),y=clamp(e.y,.62,sizeOf(s)-.62)
    const radius=D[e.type].r
    if(!flight(e)&&e.type!=='mole')for(const o of nav.bins[Math.floor(y/4)*nav.binWidth+Math.floor(x/4)]){
      const dx=x-o.x,dy=y-o.y,dd=dx*dx+dy*dy,r=o.r+(e.lane&&e.p===o.p ? .19 : radius+.015)
      if(dd>=r*r)continue
      const k=r/(Math.sqrt(dd)||1)
      x=o.x+(dd===0?r:dx*k);y=o.y+dy*k
    }
    x=q(clamp(x,.62,sizeOf(s)-.62));y=q(clamp(y,.62,sizeOf(s)-.62))
    const domain=domainOf(e)
    if(ocean(s)&&!allowed(s,domain,x,y)){
      if(allowed(s,domain,x,e.lastY))y=e.lastY
      else if(allowed(s,domain,e.lastX,y))x=e.lastX
      else {x=e.lastX;y=e.lastY}
    }
    e.x=x;e.y=y
  }
}
export function setOrder(e,cmd,goal=null,target=null){
  if(e.rear61)delete e.rear61
  if(e.quiet59&&cmd!=='move')delete e.quiet59
  if(e.homeUntil)delete e.homeUntil
  if(e.mission)delete e.mission
  if(e.ramp)delete e.ramp
  if(e.trial)delete e.trial
  if(e.shelter86)delete e.shelter86
  if(e.action86)delete e.action86
  if(e.role86)delete e.role86
  if(e.section86!=null)delete e.section86
  if(e.hold86)delete e.hold86
  if(e.commit86)delete e.commit86
  if(e.lane86)delete e.lane86
  if(e.flank86)delete e.flank86
  if(e.squad86)delete e.squad86
  if(e.watch)delete e.watch
  if(e.post)delete e.post
  if(e.captureProgress!=null){delete e.captureProgress;delete e.contact}
  if(e.breachOwner!=null)delete e.breachOwner
  if(e.retreating)delete e.retreating
  if(e.dropOff)delete e.dropOff
  if(e.lane)delete e.lane
  if(e.probe)delete e.probe
  if(e.waypoints?.length)e.waypoints=[]
  e.order=cmd;e.goal=goal;e.target=target;e.anchor={x:e.x,y:e.y};e.stall=0;e.closest=100000
  if(e.type==='miner'&&cmd==='harvest'){e.deposit=-1;e.unload=0}
}
function credit(s,p,n){
  s.players[p].money+=n;s.players[p].income+=n
}
// Value travels with the cargo. Changing orders, losing a deposit or
// switching refineries never converts normal flux into a premium load.
export function harvestValue(s,e){
  return Math.round((e.cargo+(s.frontier?e.bonus||0:0))*(s.players[e.p].faction===2?1.15:1))
}
function gather(s,e,yards){
  if(s.astra)harvestPlan(s,e)
  const local=a=>!s.expedition||!ocean(s)||landPassage(s,e,a)
  const canDeliver=x=>x.type==='refinery'&&x.p===e.p&&x.hp>0&&x.build===1&&local(x)
  // Honour an explicit delivery target until it falls, the route closes
  // or the driver takes fire and needs the nearest cover instead.
  let station
  if(e.dropOff){
    if(!e.retreating)station=s.entities.find(x=>x.id===e.dropOff&&canDeliver(x))
    if(!station){delete e.dropOff;e.goal=null}
  }
  station??=near(e,yards,canDeliver)
  if(!station)return
  if(inbound(e)){
    if(d2(station,e)>2.63**2)steer(s,e,station)
    else{
      if(e.lane)delete e.lane
      if(e.probe)delete e.probe
      // Bank a partial load once. An empty vehicle can also seek cover.
      if(e.cargo||!e.retreating){
        if(s.campaign?.format==='blitz'&&!ceasefire(s)&&e.cargo>=80)s.campaign.score[e.p]++
        const amount=harvestValue(s,e)
        credit(s,e.p,amount);emit(s,'income',e,station,{amount})
        if(s.frontier)e.bonus=0
        if(e.dropOff){delete e.dropOff;e.goal=null}
        e.cargo=0;e.returning=false;e.deposit=-1;e.unload=7
      }else if(e.unload>0)e.unload--
      if(e.retreating&&s.tick-e.lastHit>=40)delete e.retreating
    }
    return
  }
  if(e.unload>0){e.unload--;return}
  let o=s.ore[e.deposit]
  if(!o||o.amount<1||!local(o)||(s.frontier||s.horizon)&&!(o.seen&(1<<e.p))){
    if(e.goal&&!local(e.goal))e.goal=null
    o=s.frontier||s.horizon?chooseFlux(s,e,station,local):near(e.goal||e,s.ore,a=>a.amount>=160&&local(a))||near(e.goal||e,s.ore,a=>a.amount>=60&&local(a))
    if(!o){
      if(s.frontier||s.horizon)e.deposit=-1
      if(e.cargo)e.returning=true
      return
    }
    e.deposit=s.ore.indexOf(o)
  }
  if(d2(e,o)>1.02**2)steer(s,e,o)
  else{
    if(e.lane)delete e.lane
    if(e.probe)delete e.probe
    const n=Math.min(4,o.amount,160-e.cargo)
    if(o.rich)e.bonus=(e.bonus||0)+n*.5
    e.cargo+=n;o.amount-=n;e.a=heading(e,o)
    if(o.amount<=0){e.deposit=-1;e.returning=e.cargo>=100}
  }
}
function freeSpawn(s,e,type,strict=false,forecast=null){
  const goal=e.rally||middle(s),a=heading(e,goal),r=D[e.type].r+D[type].r+.28
  let preferred,loss=Infinity
  let best=null,maxClearance=-Infinity
  for(let i=0;i<(ocean(s)||strict?96:24);i++){
    // A forecast may choose another clear door, never a more distant ring.
    if(preferred&&i%24===0)break
    const angle=a+(i%2===0?-1:1)*Math.ceil(i/2)*PI/12
    const rd=r+Math.floor(i/24)*.74
    const pt=point(s,e.x+rd*Math.cos(angle),e.y+rd*Math.sin(angle))
    if(!allowed(s,D[type].domain||'land',pt.x,pt.y))continue
    if(d2(pt,e)<(r-.15)**2)continue
    let clear=1
    for(const o of s.rocks)clear=Math.min(clear,distance(pt,o)-o.r-D[type].r)
    for(const u of s.entities)if(u.id!==e.id&&u.hp>0&&u.type!=='bridge')clear=Math.min(clear,distance(pt,u)-D[u.type].r-D[type].r-(mobile(u)?0:1))
    if(D[type].domain==='sea'){
      if(!footprint(s,pt,D[type].r,true))clear-=1
      else if(seaAt(s,pt.x+Math.cos(angle)*3,pt.y+Math.sin(angle)*3))clear+=.5
      const cell={x:Math.floor(pt.x)+.5,y:Math.floor(pt.y)+.5}
      if(!seaAt(s,cell.x,cell.y)||distance(e,cell)<D[e.type].r+.69)clear-=1.5
    }
    if(clear>maxClearance){maxClearance=clear;best=pt}
    if(clear>=(D[type].domain==='sea'?.53:.18)){
      if(!forecast)break
      const cost=forecast(pt)
      if(cost<loss){loss=cost;preferred=pt}
      if(!loss)break
    }
  }
  if(preferred)return preferred
  if(strict&&maxClearance<-.09)return null
  if(ocean(s)&&!best)return null
  return best||point(s,e.x,e.y+r)
}
function work(s,e){
  const pl=s.players[e.p],d=D[e.type],scale=complete(s,e.p)||e.type==='reactor'?1:.37
  if(e.build<1){
    const before=e.build
    e.build=Math.min(1,q(e.build+scale/(d.time*10)))
    if(e.build>.999)e.build=1
    e.hp=Math.min(e.maxHp,e.hp+Math.round(e.maxHp*e.build*.78)-Math.round(e.maxHp*before*.78))
    if(e.build===1){emit(s,'built',e);totals(s)}
    return
  }
  if(e.repair&&e.hp<e.maxHp&&pl.money>=2&&e.type!=='spire'){
    const healing=Math.min(e.maxHp-e.hp,e.type==='core'?3:4)
    e.hp+=healing;pl.money-=2
    if(e.hp>=e.maxHp)e.repair=false
  }
  if(s.urban&&e.queue.length){
    // Losing the last captured Factory of a given nation must not strand
    // paid orders in other facilities or leave their unit slots reserved.
    for(let i=e.queue.length-1;i>=0;i--){
      const type=e.queue[i]
      if(D[type].faction==null||hasTech(s,e.p,type))continue
      pl.money+=D[type].cost;pl.queued--;e.queue.splice(i,1)
      if(i===0)e.progress=0
    }
  }
  if(e.queue.length&&pl.units<pl.cap){
    const type=e.queue[0],t=D[type]
    if(s.map===10&&industry(s,e.p,type))return
    e.progress=q(e.progress+scale/(t.time*10))
    if(e.progress>=.999){
      const pos=freeSpawn(s,e,type)
      if(!pos){e.progress=1;return}
      let u=spawn(s,e.p,type,pos.x,pos.y)
      e.progress=0;e.queue.shift();pl.units++;pl.queued--
      if(e.rally)setOrder(u,type==='miner'?'harvest':'attackMove',{...e.rally})
      emit(s,'built',u)
    }
  }
}

const anchorAt=(s,p,a)=>near(a,s.entities,o=>o.p===p&&o.hp>0&&(o.type==='core'||o.type==='spire')&&d2(o,a)<=25)
const mendable=(e,p)=>e.p===p&&!e.fall60&&e.hp>0&&e.hp<e.maxHp&&e.build===1&&e.type!=='spire'
export function powerReason(s,p,x,y){
  const pl=s.players[p]
  if(!pl||pl.dead||s.winner!==null)return 'Command offline'
  if(ceasefire(s))return 'Ceasefire · '+Math.ceil(truceTicks(s)/10)+'s'
  if(!have(s,p,'radar'))return 'Requires Radar'
  if(s.map===10&&missing(s,p,'radar'))return 'Restore '+D[missing(s,p,'radar')].name
  if(!complete(s,p))return 'Restore power'
  if(pl.cooldown>0)return 'Recharging · '+Math.ceil(pl.cooldown/10)+'s'
  if(pl.faction===0&&pl.cap-pl.units-pl.queued<3)return 'Needs 3 open slots'
  if(x===undefined&&y===undefined)return ''
  if(!finite(x)||!finite(y)||x<0||y<0||x>sizeOf(s)||y>sizeOf(s))return 'Outside battlefield'
  if(pl.faction===0&&!anchorAt(s,p,{x,y}))return 'Target your Core or Spire'
  if(pl.faction===1&&!s.entities.some(e=>mendable(e,p)&&d2(e,{x,y})<=25))return 'Target damaged allies'
  if(pl.faction===2&&!visible(s,p,x,y))return 'Target visible terrain'
  return ''
}
function ability(s,p,x,y){
  if(!finite(x)||!finite(y)||powerReason(s,p,x,y))return
  const pl=s.players[p],f=pl.faction
  const a=f===0?anchorAt(s,p,{x,y}):{x:q(x),y:q(y)}
  pl.cooldown=900
  emit(s,'ability',{x:a.x,y:a.y,p,type:'radar',id:a.id||0},a,{faction:f})
  if(f===0){
    for(let i=0;i<3;i++){
      const pos=freeSpawn(s,a,'buggy')
      if(!pos)continue
      const u=spawn(s,p,'buggy',pos.x,pos.y)
      emit(s,'built',u)
    }
    totals(s)
  }else if(f===1){
    for(const e of s.entities)if(mendable(e,p)&&d2(e,a)<=25){
      e.hp=Math.min(e.maxHp,e.hp+Math.round(.45*e.maxHp))
      if(e.hp===e.maxHp)e.repair=false
    }
  }else{
    if(s.initiative>=2)blast86(s,a,4.5,p,true)
    if(s.series>=8)impact57(s,a)
    if(s.series>=10)erode59(s,a,4.5,p)
    for(const e of s.entities)if(e.p!==p&&e.p!==-1&&e.type!=='spire'&&e.hp>0&&d2(e,a)<=20.25){
      takeHit(s,e,mobile(e)?235:115)
      if(e.type==='block')fracture60(s,e,p,a)
      emit(s,'hit',e,a,{attacker:0})
      if(e.hp<=0){if(s.campaign?.format==='blitz'&&e.type==='miner')s.campaign.score[p]+=3;pl.kills++;s.players[e.p].losses++}
    }
  }
}
function useAbility(s,p,army){
  if(powerReason(s,p))return
  const pl=s.players[p],f=pl.faction
  if(f===0){
    const a=near(middle(s),s.entities,o=>o.p===p&&(o.type==='core'||o.type==='spire'))
    if(a)ability(s,p,a.x,a.y)
    return
  }
  const targets=s.entities.filter(e=>f===1?mendable(e,p):e.p!==p&&e.p>=0&&e.type!=='spire'&&e.hp>0&&visible(s,p,e.x,e.y))
  let best=0,location
  for(const t of targets){
    let score=0
    for(const o of targets)if(d2(o,t)<=(f===1?25:20.25))score+=f===1?Math.min(o.maxHp-o.hp,.45*o.maxHp):Math.min(o.hp,mobile(o)?235:115)
    if(score>best){best=score;location=t}
  }
  if(best>=(f===1?500:330)&&location)ability(s,p,location.x,location.y)
}
// This boundary is only used by the local commander and recorded Rivals.
// Network orders are constructed by the room service, which strips unknown
// fields. An explicit human command always takes the ordinary path.
function strategic(s,c){
  if(s.initiative&&c){
    const wait=id=>{
      const u=localUnit86(s,id)
      return u&&u.p===c.p&&defer86(s,u,c)
    }
    if(c.cmd==='operate'){
      const id=c.unit??operatorAt(s,c.p,c.site)?.id
      if(id!=null&&wait(id))return
    }
    if(Array.isArray(c.ids)){
      const ids=c.ids.filter(id=>!wait(id))
      if(c.ids.length&&!ids.length)return
      if(c.ids.length!==ids.length)c={...c,ids}
    }else if(c.id!=null&&wait(c.id))return
  }
  command(s,c)
}
function command(s,c){
  if(!c||!Number.isInteger(c.p)||c.p<0||c.p>2)return
  const {p,cmd,type,x,y,id}=c,pl=s.players[p]
  if(pl.dead)return
  if(cmd==='smoke58'||cmd==='dig58'){
    if(front58(s)&&Number.isInteger(id)){
      const u=s.entities.find(t=>t.id===id&&t.p===p)
      if(u&&s.series>=12&&cmd==='smoke58'&&c.ids!==undefined)smokeParty61(s,c,u)
      else if(u){
        fieldOrder58(s,u,cmd)
        if(u.rear61&&cmd==='smoke58'&&u.quiet59>s.tick)delete u.rear61
      }
    }
    return
  }
  if(cmd==='takeCover'){
    if(s.series>=8&&s.campaign?.format==='standard'&&s.initiative>=2&&Array.isArray(c.ids)&&c.ids.length<=8){
      const count=ceasefire(s)?0:orderCover57(s,p,c.ids)
      s.events.push({type:'takeCover',p,count,total:c.ids.length,truce:ceasefire(s)})
    }
    return
  }
  if(cmd==='homeGuard'){
    // This order belongs to the seat, never a unit selected by the client.
    // Set the requested state so a delayed packet can't toggle it twice.
    const h=s.chronicle?.[p]
    if(s.series>=7&&typeof c.enabled==='boolean'&&h&&!h.returned&&
       (h.phase==='archived'||h.phase==='reconstruction')){
      if(c.enabled)h.homeGuard=true
      else delete h.homeGuard
    }
    return
  }
  if(cmd==='mission'){missionOrder(s,c);return}
  const valid=finite(x)&&finite(y)&&x>=0&&x<=sizeOf(s)&&y>=0&&y<=sizeOf(s)
  if(cmd==='withdraw61'){if(valid)withdraw61(s,c,command);return}
  if(s.astra){
    if(cmd==='research'||cmd==='cancelResearch'||cmd==='operate'){
      const before=pl.tech.job,field=pl.tech.field
      researchOrder(s,c)
      if(s.legacy86&&(before!==pl.tech.job||field!==pl.tech.field)){
        const u=field!==pl.tech.field?s.entities.find(v=>v.id===pl.tech.field.unit):home(s,p)
        if(u)order86(s,c,u)
      }
      return
    }
    if(cmd==='salvo'){
      if(salvoOrder(s,c)&&s.legacy86)order86(s,c,s.entities.find(v=>v.id===id),1,c)
      return
    }
  }
  if(cmd==='resign'){const core=home(s,p);if(core)core.hp=0;return}
  if(cmd==='ai'){pl.ai=true;return}
  if(cmd==='ability'){
    const prior=pl.cooldown
    ability(s,p,x,y)
    if(s.legacy86&&pl.cooldown!==prior)order86(s,c,home(s,p),1,c)
    return
  }
  if(cmd==='load'||cmd==='unload'||cmd==='deploy'){mobility(s,c);return}
  if(cmd==='capture'||cmd==='fortify'||cmd==='garrison'){fieldOrder(s,c);return}
  if(cmd==='build'){
    const detail=towns(s)?{}:null
    if(buildIssue(s,p,type,x,y,detail))return
    pl.money-=D[type].cost
    const site=spawn(s,p,type,x,y,false)
    if(detail?.ward55)site.ward55=detail.ward55
    if(s.legacy86)order86(s,c,site)
    return
  }
  if(cmd==='train'){
    if(!troops.includes(type)||reason(s,p,type))return
    const t=D[type]
    let factory=null
    for(const u of s.entities){
      if(u.p!==p||u.hp<=0||!canProduce(u.type,type)||u.build<1||u.queue.length>=6)continue
      if(u.id===id){factory=u;break}
      if(!factory||u.queue.length<factory.queue.length)factory=u
    }
    if(!factory)return
    pl.money-=t.cost;factory.queue.push(type);pl.queued++
    if(s.legacy86)order86(s,c,factory)
    return
  }
  if(['move','attackMove','attack','stop','harvest','defend'].includes(cmd)){
    if(!Array.isArray(c.ids))return
    const ids=new Set(c.ids)
    const units=s.entities.filter(e=>e.p===p&&mobile(e)&&ids.has(e.id)&&e.hp>0)
    if(!units.length)return
    if(cmd==='stop'){
      for(const e of units){setOrder(e,'guard');if(s.legacy86)e.hold86=true}
      if(s.legacy86)order86(s,c,units[0],units.length)
      return
    }
    if(cmd==='attack'){
      if(ceasefire(s))return
      const t=s.entities.find(e=>e.id===c.target&&e.hp>0&&e.type!=='spire'&&e.p!==p&&(e.p>=0||e.type==='bridge'))
      if(!t||!(s.extended?detected(s,p,t):visible(s,p,t.x,t.y)))return
      for(const e of units)if(canHit(e,t)){
        setOrder(e,'attack',point(s,t.x,t.y),t.id)
        if(s.legacy86){e.hold86=true;order86(s,c,e,1,t,t.type)}
      }
      return
    }
    if(!valid)return
    if(cmd==='defend'){
      const posted=s.legacy86?[]:null
      const assign=posted?(e,cmd)=>{posted.push(e);setOrder(e,cmd)}:setOrder
      postGuard(s,c,units,{D,setOrder:assign,point,allowed,domainOf})
      if(posted?.length){
        order86(s,c,posted[0],posted.length,posted[0].post)
        guard86(s,posted)
      }
      return
    }
    const w=Math.ceil(Math.sqrt(units.length)),h=Math.ceil(units.length/w)
    const formation=s.legacy86&&cmd==='attackMove'&&!c.append?formation86(s,units,x,y):null
    const squad=s.legacy86?++s.chronicle[p].serial:0
    let committed=0,lead
    for(let k=0;k<units.length;k++){
      const e=units[k],goal=formation?.get(e.id)||point(s,x+(k%w-(w-1)/2)*1.14,y+(Math.floor(k/w)-(h-1)/2)*1.14)
      if(c.append===true&&(cmd==='move'||cmd==='attackMove')&&e.goal&&
        (e.order==='move'||e.order==='attackMove'||e.order==='attack')){
        const route=e.waypoints ??= []
        if(route.length<8){
          route.push({x:goal.x,y:goal.y,cmd})
          if(s.legacy86){committed++;lead??=e}
        }
        continue
      }
      if(e.type==='miner'&&cmd==='harvest'){
        if(s.expedition&&!landPassage(s,e,{x,y}))continue
        setOrder(e,'harvest',point(s,x,y))
        const yard=s.entities.find(o=>o.p===p&&o.type==='refinery'&&d2(o,{x,y})<4&&(!s.frontier||o.hp>0&&o.build===1))
        e.returning=e.cargo>=160||!!yard&&e.cargo>0
        if(s.frontier&&yard&&e.cargo)e.dropOff=yard.id
      }else setOrder(e,cmd==='harvest'?'attackMove':cmd,goal)
      if(s.legacy86){
        committed++;lead??=e
        e.squad86=squad;e.commit86=s.tick+20
        if(formation&&units.length>4&&k%3===2)e.flank86=true
      }
    }
    if(lead)order86(s,c,lead,committed,c)
    return
  }
  const e=s.entities.find(a=>a.p===p&&a.id===id&&a.hp>0&&(!mobile(a)||a.type==='carrier'&&['cancel','rally'].includes(cmd)))
  if(!e||e.type==='spire')return
  if(e.type==='block'&&(cmd!=='repair'||e.fall60))return
  if(s.legacy86&&(cmd==='rally'&&valid||cmd==='repair'&&e.build>=1||cmd==='cancel'&&e.queue.length||cmd==='sell'&&e.type!=='core')){
    order86(s,c,e,1,cmd==='rally'?c:e)
    if(cmd==='sell')e.sold86=true
  }
  if(cmd==='rally'&&valid)e.rally=point(s,x,y)
  if(cmd==='repair'&&e.build>=1)e.repair=e.hp<e.maxHp?!e.repair:false
  if(cmd==='cancel'&&e.queue.length){
    const t=e.queue.pop();pl.money+=D[t].cost;pl.queued--
    if(!e.queue.length)e.progress=0
  }
  if(cmd==='sell'&&e.type!=='core'){
    pl.money+=Math.floor(D[e.type].cost*(e.build<1?.86:.55)*Math.min(1,e.hp/e.maxHp+.78*(1-e.build)))
    for(const t of e.queue)pl.money+=D[t].cost
    e.queue=[];e.hp=0;totals(s)
  }
}

function capture(s,e,movers){
  let side=-1,lead
  for(const u of movers)if(Math.abs(u.x-e.x)<=3.7&&d2(u,e)<=3.7**2&&u.hp>0&&military(u)&&ground(u)&&!(u.unfold>s.tick)){
    if(side!==-1&&u.p!==side){side=-2;break}
    side=u.p
    lead??=u
  }
  if(side<0||side===e.p){
    if(side!==-2)e.capture=Math.max(0,q(e.capture-.024))
    if(!e.capture)e.captureP=-1
    return
  }
  if(e.captureP!==side){e.capture=0;e.captureP=side}
  e.capture=q(e.capture+1/(s.map===10&&s.players[side].faction===0?30:60))
  if(e.capture>=1||s.map===10&&e.capture>=.999){
    e.capture=0;e.captureP=-1;const previous=e.p;e.p=side
    emit(s,'capture',e,e,{previous});totals(s)
    if(s.series>=8&&s.campaign?.format==='standard'&&lead&&e.type==='spire'){
      const h=s.chronicle[side],a=h.imprint57
      // A second *different* site joins the fragments. Trading the same
      // Spire back and forth cannot manufacture the second discovery.
      if(!a||a.site!==e.id&&!a.second){
        const fragment={tick:s.tick,site:e.id,x:e.x,y:e.y,id:lead.id,actor:callSign86(h,lead.id)}
        if(!a)h.imprint57=fragment
        else a.second=fragment
      }
    }
  }
}
// Shared by damage and automatic targeting. A Dock is a building, even
// though it shares the sea domain with the ships it launches.
const armour=new Set(['tank','mech','artillery','goliath','peregrine','cutter','carrier','breaker','undertow'])
export const armoured=t=>D[t.type].apc||armour.has(t.type)
const frontierCombat=s=>s.map===10&&s.frontier
// Reject distant candidates before expensive domain, cloak and targeting checks.
// Keep entity and tie-break order unchanged for recorded and shared matches.
const maxHitRadius=Math.max(...Object.values(D).map(t=>t.r))
function acquire(s,e,targets){
  // A rifle holding its position cannot pursue an attractive target.
  // Prefer a legal shot to tracking a more valuable unit outside reach.
  const fixed=s.series>=11&&e.action86&&(e.action86.arrived||e.action86.watch58)&&D[e.type].infantry&&front58(s)
  const d=D[e.type], reach=d.building||e.homeUntil>s.tick?d.range:Math.max(d.range,d.sight)
  const frontier=frontierCombat(s)
  const span=reach+maxHitRadius,bound=span**2
  let best=1e5,choice=null
  for(const a of targets){
    const dx=e.x-a.x
    if(dx>span||dx< -span||a.p===e.p||a.hp<=0)continue
    const dist=dx**2+(e.y-a.y)**2
    if(dist>bound||dist>=(best+5)**2||a.embarked||a.type==='bridge')continue
    const dt=D[a.type]
    if(dist>(reach+dt.r)**2||!canHit(e,a))continue
    if(dist>d.sight**2&&!visible(s,e.p,a.x,a.y))continue
    if(s.extended&&!spotted(s,e.p,a,e))continue
    const range=Math.sqrt(dist)-dt.r
    let score=range
    if(dt.building&&a.type!=='turret'&&a.type!=='core')score+=5
    if(a.type==='miner')score+=e.type==='buggy'?-1.6:1.2
    if(e.type==='artillery'&&dt.building)score-=3.0
    if(s.extended){
      if(dt.building&&dt.damage&&a.type!=='turret')score-=4
      if(e.type==='shrike'&&flight(a))score-=2.5
      if(e.type==='undertow'&&dt.domain==='sea')score-=3
      if(e.type==='veil'&&(a.type==='flak'||a.type==='radar'))score-=3.5
    }
    if(e.type==='rocket'&&(a.type==='tank'||frontier&&armoured(a)))score-=1.5
    if(frontier&&range<=d.range){
      if(e.type==='blade'&&armoured(a))score-=2
      if((e.type==='hail'||e.type==='fighter'||e.type==='cutter')&&flight(a))score-=2
    }
    if(range>d.range)score+=fixed?24:3.2
    score+=a.hp/a.maxHp
    if(score<best){choice=a;best=score}
  }
  return choice
}
function takeHit(s,t,amount){
  if(s.astra&&t.plate)amount=plateHit(s,t,amount)
  // Store the exclusive expiry even when spent. Repair, save and replay
  // cannot rearm it. The threshold-crossing shot still lands at full cost.
  if(s.series>=6&&t.type==='core'&&s.campaign.format==='standard'&&amount>0){
    if(t.shield55>s.tick)amount=Math.max(1,Math.round(amount*.25))
    else if(t.shield55==null&&s.tick>=s.campaign.truce&&s.tick<s.campaign.truce+300&&
            t.hp>t.maxHp*.75&&t.hp-amount<=t.maxHp*.75&&t.hp>amount){
      t.shield55=s.tick+40
      emit(s,'coreShield',t,t,{until:t.shield55})
    }
  }
  t.hp-=amount;t.lastHit=s.tick
  // React to new hits only, so a fresh player order overrides the retreat.
  if(s.frontier&&t.type==='miner'&&t.order==='harvest'&&t.hp>0&&t.hp<=t.maxHp*.7){
    t.retreating=true;t.deposit=-1
  }
}
// Damage multipliers for new Long Reach matches. Read the original stats
// for every unspecified matchup and for older saves and recordings.
const frontierWeapons={
  guard:{light:1,heavy:.4,buggy:.8},
  anvil:{light:1.05,heavy:.58,buggy:.85},
  tank:{light:.72},
  peregrine:{light:1.12,heavy:1.45,buggy:1.2},
  goliath:{light:.51,heavy:1,buggy:.9,splashScale:.25},
  carrier:{light:1.25,heavy:1.5},
  breaker:{splashScale:.3},
  undertow:{naval:2.08}
}
export function harm(s,e,t,scale=1,direct=false){
  const d=D[e.type],a=D[t.type]
  const cover=scale,plated=!!t.plate
  const category=flight(t)?'air':a.building?'structure':a.infantry?'light':armoured(t)?'heavy':'other'
  if(s.extended){
    if(e.type==='breaker'&&t.type==='bridge')scale*=2
    if(e.type==='shrike'&&a.building)scale*=.78
    if(braced(s,t))scale*=.75
  }
  const weapon=frontierCombat(s)?frontierWeapons[e.type]:null
  const target=category==='heavy'&&a.domain==='sea'?'naval':t.type
  const weight=weapon?.[target]??weapon?.[category]??d[category]??1
  if(direct&&t.breach61&&!through61(t,e))scale*=.95
  const amount=Math.max(1,Math.round(d.damage*weight*scale))
  takeHit(s,t,amount)
  if(t.type==='block')fracture60(s,t,e.p,e)
  if(s.series>=12&&d.splash&&t.hp<=0&&!a.building&&front58(s))t.hot61=e.p
  if(direct&&s.series>=8&&s.campaign?.format==='standard'&&a.infantry&&t.p>=0&&t.hp>0&&
    cover<1&&!plated&&t.cover86?.scale===cover&&(s.series>=10||!s.chronicle[t.p].saved57)){
    const saved=Math.max(1,Math.round(d.damage*weight*(braced(s,t)?.75:1)))-amount
    if(saved>=t.hp){
      const h=s.chronicle[t.p]
      if(s.series>=10&&h.saved57)narrow59(s,t)
      else{
      h.saved57=s.tick
      if(s.series>=9)h.after58={id:t.id,actor:callSign86(h,t.id),tick:s.tick}
      s.events.push({type:'saved57',p:t.p,actor:callSign86(h,t.id),x:t.x,y:t.y,material:t.cover86.kind,saved,hp:t.hp})
      }
    }
  }
  if(s.initiative>=2)shock86(s,e,t,amount)
  if(t.hp<=0&&t.p>=0){
    if(s.campaign?.format==='blitz'&&t.type==='miner'&&e.p!==t.p&&!ceasefire(s))s.campaign.score[e.p]+=3
    s.players[e.p].kills++;s.players[t.p].losses++
    if(s.legacy86)kill86(s,e)
  }
}
// A real Flak impact breaks the second shot of a detected Veil in
// the burst for one gun cycle. Keep the pilot's command, first shot
// and normal reload. A separated run can still deliver both strikes.
function interrupt(s,u,targets){
  for(const gun of targets){
    const burst=gun.flakBurst
    if(!burst||burst.until<=s.tick||burst.p!==u.p||gun.p!==burst.by||gun.hp<=0||gun.build!==1||
       gun.silenced>s.tick||!complete(s,gun.p)||d2(u,burst)>3.6**2||
       d2(u,gun)>(D.flak.range+D.veil.r)**2||!detected(s,gun.p,u)||!detected(s,u.p,gun))continue
    u.burst=false
    u.cd=D.veil.period
    emit(s,'intercept',u,u,{by:gun.p})
    return true
  }
}
export function fire(s,e,t,targets){
  const d=D[e.type]
  if(s.series>=10&&(e.quiet59>s.tick||s.haze58&&potential59(s,t)&&!spotted(s,e.p,t,e)))return
  if(s.series>=6&&e.type==='veil'&&e.burst&&interrupt(s,e,targets))return
  if(s.extended){
    if(d.cloak)e.reveal=s.tick+40
    if(s.astra||s.map===10||e.type==='shrike'||front58(s))e.lastShot=s.tick
  }
  if(s.series>=9&&d.infantry){
    const a=s.chronicle?.[e.p]?.after58
    if(a&&a.id===e.id&&!a.fired&&s.tick-a.tick<=100)a.fired={tick:s.tick,x:e.x,y:e.y}
  }
  emit(s,'fire',e,t,s.series>=8?{targetType:t.type,target57:t.id}:s.map>=3||s.extended?{targetType:t.type}:{});emit(s,'hit',t,e,{attacker:e.id})
  if(d.twin&&!e.burst){e.burst=true;e.cd=3}
  else {if(e.burst)e.burst=false;e.cd=d.period}
  let direct=s.initiative>=2?exposure86(s,e,t):1
  if(s.haze58&&s.series>=10){
    const scale=smokeScale59(s,e,t)
    if(scale<1){t.smokeHit59={until:s.tick+12,scale};direct*=scale}
    else if(t.smokeHit59)delete t.smokeHit59
  }
  harm(s,e,t,direct,true)
  if(s.series>=8&&e.type==='artillery'&&mobile(t)&&ground(t))impact57(s,t)
  if(s.series>=6&&e.type==='flak')e.flakBurst={x:t.x,y:t.y,p:t.p,by:e.p,until:s.tick+d.period}
  if(d.chain&&t.type!=='bridge'){
    const struck=new Set([t]);let from=t
    for(let i=0;i<d.chain;i++){
      const hit=near(from,targets,u=>!struck.has(u)&&u.p>=0&&u.p!==e.p&&u.hp>0&&!u.embarked&&canHit(e,u)&&d2(from,u)<=12.25&&(!s.extended||spotted(s,e.p,u)))
      if(!hit)break
      emit(s,'fire',{...e,x:from.x,y:from.y},hit,{targetType:hit.type,chain:true},from)
      emit(s,'hit',hit,from,{attacker:e.id});harm(s,e,hit,i?.38:.64)
      struck.add(hit);from=hit
    }
  }
  if(d.splash){
    const weapon=frontierCombat(s)?frontierWeapons[e.type]:null
    const scale=weapon?.splashScale??.42
    for(const a of targets)if(a.p!==e.p&&a!==t&&a.hp>0&&!a.embarked&&a.type!=='bridge'&&canHit(e,a)&&d2(a,t)<d.splash*d.splash)harm(s,e,a,s.series>=9?scale*blastScale58(s,t,a):scale)
    if(s.series>=10&&!flight(t))erode59(s,t,d.splash,e.p)
  }
}
function nextWaypoint(s,e){
  const squad=e.squad86
  if(!e.waypoints?.length){
    const quiet=e.quiet59
    setOrder(e,'guard')
    if(quiet>s.tick)e.quiet59=quiet
    if(squad)e.squad86=squad
    return
  }
  const [head,...pending]=e.waypoints
  setOrder(e,head.cmd,point(s,head.x,head.y))
  if(squad){e.squad86=squad;e.commit86=s.tick+20}
  e.waypoints=pending
}
function walkTo(s,e,goal){
  if(!goal||d2(e,goal)<.32**2){nextWaypoint(s,e);return}
  const old=d2(e,goal)
  // A detour around a collapsed span may lead away from the goal for
  // much longer than ten seconds. Measure remaining path, not just range.
  let left=old
  if(s.expedition&&ocean(s)&&['land','sea','amphibious'].includes(domainOf(e))&&old>3){
    const nav=navigation(s,domainOf(e))
    const here=Math.floor(e.y)*nav.width+Math.floor(e.x),remaining=flow(nav,goal,here)[here]
    if(remaining<32000)left=remaining*2+old/(nav.width*nav.width*2)
    if(e.routeGeom!==s.geom){e.closest=1e6;e.routeGeom=s.geom}
  }
  if(left<(e.closest||1e6)-.015){e.closest=left;e.stall=0}
  else e.stall=(e.stall||0)+1
  // Allow the rear of a long column to wait for its front to clear a bridge.
  const limit=s.frontier&&domainOf(e)==='land'&&old>36?170:100
  if(e.stall>limit||e.stall>14&&old<3){
    if(s.legacy86&&old>=3)stalled86(s,e)
    nextWaypoint(s,e);return
  }
  steer(s,e,s.legacy86?lane86(s,e,goal,old):goal)
}
function act(s,e,targets,byID,yards){
  const d=D[e.type]
  if(e.type==='block'){defendBlock(s,e,targets);return}
  if(e.homeUntil<=s.tick)delete e.homeUntil
  if(e.type==='flak'&&s.series>=6&&e.flakBurst?.until<=s.tick)delete e.flakBurst
  if(e.cd>0)e.cd--
  if(!d.building){
    e.walking=false
    if(e.rear61&&coverShot61(s,e,targets))return
    if(s.series>=12&&e.notes86?.fallBack60>s.tick&&e.notes86.p===e.p&&
      s.players[e.p].ai&&front58(s)&&rally61(s,e,targets))return
    if(e.quiet59){
      if(e.quiet59<=s.tick)delete e.quiet59
      else if(e.order==='guard')return
    }
    if(e.mission||e.order==='escort'&&follow(s,e,steer))return
    if(s.astra&&e.watch&&salvoAct(s,e,targets))return
    if(e.type==='miner'&&e.order==='harvest'){gather(s,e,yards);return}
    if(e.order==='load'){embark(s,e,byID.get(e.target));return}
    if(e.order==='capture'||e.order==='fortify'||e.order==='garrison'){fieldWork(s,e,byID.get(e.target));return}
    if(e.order==='move'||!military(e)&&e.order==='attackMove'){walkTo(s,e,e.goal);return}
    if(!military(e))return
    if(s.legacy86&&!ceasefire(s)&&respond86(s,e,steer))return
  }else if(!d.range||!complete(s,e.p)||e.build!==1){e.target=null;return}
  if(ceasefire(s)||e.unfold>s.tick||e.silenced>s.tick){
    e.target=null
    if(e.action86?.arrived||e.action86?.watch58)return
    if(!d.building&&e.order==='attackMove')walkTo(s,e,e.goal)
    else if(e.post&&d2(e,e.anchor)>2.25)steer(s,e,e.anchor)
    return
  }
  let t=e.target!=null?byID.get(e.target):null
  if(t&&(t.hp<=0||t.p===e.p||t.embarked||!canHit(e,t)))t=null
  if(t&&d2(e,t)>d.sight*d.sight&&!visible(s,e.p,t.x,t.y))t=null
  if(t&&s.extended&&!spotted(s,e.p,t,e)){
    // Don't turn a lost contact into a blind advance at its last position.
    if(e.order==='attack'&&potential59(s,t)){nextWaypoint(s,e);return}
    t=null
  }
  // On home watch a returning officer can shoot and take cover, but
  // a retreating scout can't pull them out of position. Direct orders win.
  if(t&&e.homeUntil>s.tick&&d2(e,t)>(d.range+D[t.type].r)**2)t=null
  if(t&&e.order==='guard'&&d2(e,e.anchor)>7**2&&d2(e,t)>(d.range+D[t.type].r)**2)t=null
  if(!t&&e.order==='attack')e.order='attackMove'
  // A soldier reaching a firing position should not wait an extra poll.
  if(((s.tick+e.id)%4===0||e.action86?.arrival===s.tick)&&e.order!=='attack'&&
    !(e.action86?.kind==='withdraw'&&e.action86.watch58)){
    const newTarget=acquire(s,e,targets)
    if(newTarget)t=newTarget
  }
  e.target=t?.id??null
  if(t){
    const inRange=d2(e,t)<=(d.range+D[t.type].r)**2
    if(inRange){
      e.a=heading(e,t)
      if(e.cd<=0)fire(s,e,t,targets)
      return
    }
    if(e.action86?.arrived||e.action86?.watch58)return
    if(!d.building){
      if(e.order==='escort'){e.target=null;return}
      if(e.order==='guard'&&d2(e,e.anchor)>7**2){e.target=null;steer(s,e,e.anchor);return}
      if(e.order==='attack')e.goal=point(s,t.x,t.y)
      steer(s,e,t)
    }
    return
  }
  if(d.building||e.action86?.arrived||e.action86?.watch58)return
  if(e.order==='attackMove')walkTo(s,e,e.goal)
  else if(e.order==='guard'&&d2(e,e.anchor)>2.25)steer(s,e,e.anchor)
}
// Resolve terrain effects after separation, so a unit pushed back by a
// shoreline cannot gain the boost for a crossing it never completed.
function fieldEffects(s,movers){
  const roads=s.roads
  let expired=0
  while(expired<roads.length&&roads[expired].until<=s.tick)expired++
  if(expired)roads.splice(0,expired)
  for(const e of movers){
    if(e.hp<=0)continue
    if(D[e.type].brace)e.brace=e.walking?0:Math.min(15,(e.brace||0)+1)
    if(e.type==='peregrine'&&e.walking&&ocean(s)&&waterAt(s,e.lastX,e.lastY)&&!waterAt(s,e.x,e.y)){
      e.boost=s.tick+40
      emit(s,'rush',e)
    }
    if(e.type==='goliath'&&e.walking&&(!e.track||d2(e,e.track)>=1)){
      e.track={x:e.x,y:e.y}
      roads.push({p:e.p,x:e.x,y:e.y,a:e.a,until:s.tick+180})
      emit(s,'road',e)
    }
    if(e.type==='shrike'&&e.hp<e.maxHp&&s.tick%10===0&&s.tick-Math.max(e.lastShot??-30,e.lastHit??-30)>=30){
      const base=near(e,s.entities,u=>u.p===e.p&&u.hp>0&&u.build===1&&(u.type==='carrier'||u.type==='airfield')&&d2(e,u)<=25)
      if(base){
        e.hp=Math.min(e.maxHp,e.hp+18)
        emit(s,'service',e,base)
      }
    }
  }
  if(roads.length)for(const e of movers){
    if(!ground(e)||e.type==='goliath'||e.hp<=0)continue
    // A brief grace period smooths the gaps between adjacent track marks.
    for(let i=roads.length-1;i>=0;i--)if(roads[i].p===e.p&&d2(roads[i],e)<=1.5**2){e.road=s.tick+5;break}
  }
}
function cleanup(s,byID){
  let changed=false
  for(let p=0;p<3;p++){
    const pl=s.players[p]
    if(pl.dead||home(s,p))continue
    pl.dead=true
    if(s.legacy86)eliminated86(s,p)
    for(const e of s.entities)if(e.p===p){
      if(e.type==='core')emit(s,'lost',e)
      if(e.type==='spire'){e.p=-1;e.capture=0;e.captureP=-1}
      else if(e.type==='block'&&e.hp>0){e.p=-1;e.passengers=[];e.repair=false;s.geom++}
      else e.hp=0
    }
  }
  for(const e of s.entities){
    if(e.fall60&&e.hp>0)evacuate60(s,e,byID)
    if(e.hp>0)continue
    changed=true;emit(s,'explosion',e)
    if(s.campaign)ticket(s,e)
    if(s.series>=9)loss58(s,e)
    if(s.initiative>=2&&!e.sold86)loss86(s,e)
    if(s.legacy86&&!e.sold86)removed86(s,e)
    if(e.type==='block'&&e.p>=0)s.players[e.p].losses+=e.passengers.length
    if(!mobile(e))s.geom++
    if(e.type==='bridge'){
      emit(s,'collapsed',e)
      for(const u of s.entities)if(u.hp>0&&mobile(u)&&domainOf(u)==='land'&&waterAt(s,u.x,u.y)){
        // Route survivors to the nearest bank. Never leave units walking on water.
        let bank=null
        for(let j=1;j<=18&&!bank;j++)for(const dir of [-1,1]){
          const x=q(u.x+Math.cos(e.a)*j*dir),y=q(u.y+Math.sin(e.a)*j*dir)
          if(!waterAt(s,x,y)){bank=point(s,x,y);break}
        }
        if(bank){u.x=bank.x;u.y=bank.y;setOrder(u,'guard')}
      }
      if(s.legacy86)retreat86(s,e)
    }
  }
  if(changed)s.entities=s.entities.filter(e=>e.hp>0)
  const live=s.players.filter(e=>!e.dead)
  if(live.length<2)s.winner=live.length?s.players.indexOf(live[0]):-1
  totals(s)
}

// AI uses the same cost, production, group move and placement APIs as a player.
function site(s,p,type,index){
  const main=home(s,p),dir=heading(main,middle(s)),turret=type==='turret'
  const side=[-.52,.65,0,1.42,-1.38][index%5]
  const aim=dir+(turret?side:Math.PI*.52+random(s)*Math.PI)
  for(let i=0;i<60;i++){
    const a=aim+(i%2?1:-1)*Math.ceil(i/2)*.29
    const r=(turret?[7.55,5.9,4.8]:[5.2,7.45,4.45])[Math.floor(i/20)]
    const goal=point(s,main.x+Math.cos(a)*r,main.y+Math.sin(a)*r)
    if(canBuild(s,p,type,goal.x,goal.y))return goal
  }
  return null
}
// Seventh Day doctrines use only public starting positions and visible targets.
// Rival games record these decisions as commands. Ordinary opponents retain
// their small planning memory in the deterministic state for shared games.
export function campaignOrders(s,p,mem,rival=false){
  if(s.horizon&&!s.fieldView)return horizonOrders(s,p,mem,v=>campaignOrders(v,p,mem,rival))
  const me=s.players[p],main=home(s,p),level=rival?3:s.difficulty,t=s.tick
  if(!main||me.dead||s.winner!==null)return []
  const own=s.entities.filter(e=>e.p===p&&e.hp>0)
  const men=own.filter(military)
  const foes=[(p+1)%3,(p+2)%3].filter(i=>!s.players[i].dead)
  if(!foes.length)return []
  if(!foes.includes(mem.foe)){
    mem.foe=foes[(s.seed&1)%foes.length]
    mem.assault=0
  }
  const target=s.fieldView?.target||s.starts[mem.foe],f=me.faction
  const stock=Object.create(null),group=type=>own.filter(e=>e.type===type)
  const count=k=>stock[k]||0
  for(const e of own)for(const type of [e.type,...e.queue])stock[type]=count(type)+1
  const commands=[]
  const send=c=>{if(commands.length<10)commands.push(c)}
  const march=(list,pt,cmd='attackMove')=>{if(list.length&&pt)send({cmd,ids:list.map(e=>e.id),x:pt.x,y:pt.y})}
  const visibleFoes=s.entities.filter(e=>e.p!==p&&e.p>=0&&e.hp>0&&e.type!=='spire'&&(s.extended?detected(s,p,e):visible(s,p,e.x,e.y)))
  const enemy=visibleFoes.find(e=>e.p===mem.foe&&e.type==='core')
  const threat=near(main,visibleFoes,u=>military(u)&&d2(main,u)<180)
  if(!powerReason(s,p)&&level>0&&t>350){
    let goal
    if(f===0)goal=near(target,own,u=>u.type==='spire')||main
    if(f===1)goal=own.find(u=>u.hp<.6*u.maxHp&&mendable(u,p)&&own.filter(v=>mendable(v,p)&&d2(v,u)<=25).length>=2)
    if(f===2){
      // Choose the most valuable visible cluster rather than a single scout.
      let score=0
      for(const u of visibleFoes){
        const value=visibleFoes.reduce((a,v)=>a+(d2(v,u)<=20.25?Math.min(v.hp,mobile(v)?235:115):0),0)
        if(value>score){goal=u;score=value}
      }
      if(score<300)goal=null
    }
    if(goal)send({cmd:'ability',x:goal.x,y:goal.y})
  }
  // Keep supply lines running. Pending orders spend this budget immediately.
  let money=me.money,room=me.cap-me.queued-me.units
  const train=(type,station=null)=>{
    if(room<=0||money<D[type].cost||reason(s,p,type))return false
    const b=station||own.find(e=>canProduce(e.type,type)&&e.build===1&&!e.queue.length)
    if(!b||b.build<1||b.queue.length)return false
    send({cmd:'train',type,id:b.id});money-=D[type].cost;room--;return true
  }
  if(count('miner')<[2,3,4,5][level]+(s.extended&&f===2&&level>0?1:0))train('miner')
  const defense=['hail','coil','blade'][f]
  const grid=me.power-me.used+own.reduce((n,e)=>n+(e.build<1?D[e.type].power:0),0)
  // A Pioneer opening has no tech or standing navy. Reserve the cost of
  // the next link in the build order so infantry never starve construction.
  const plan=s.extended?(
    !count('reactor')||grid<0?'reactor':!count('refinery')?'refinery':!count('barracks')?'barracks':
    !count('factory')?'factory':grid<34?'reactor':!count('radar')?'radar':
    ocean(s)&&s.campaign?.theatre!==0&&!count('dock')&&(!s.fieldView||t>=(mem.retryDock||0))?'dock':!count('airfield')?'airfield':
    !count(defense)?defense:!count('flak')?'flak':
    level>0&&!count('turret')&&t>650?'turret':room<=3&&me.cap<64?'radar':null
  ):!count('reactor')?'reactor':!count('refinery')?'refinery':!count('barracks')?'barracks':
    me.power-me.used<15&&!own.some(e=>e.type==='reactor'&&e.build<1)?'reactor':
    !count('airfield')?'airfield':!count('factory')?'factory':!count('radar')?'radar':
    !count(defense)?defense:!count('flak')?'flak':ocean(s)&&!count('dock')?'dock':
    level>0&&!count('turret')&&t>600?'turret':room<=3&&me.cap<64?'radar':null
  if(plan&&money>=D[plan].cost&&!reason(s,p,plan)){
    let where
    if(plan==='dock'){
      where=s.fieldView?surveyedDock(s,p,main):dockSite(s,p)
      if(s.fieldView&&!where)mem.retryDock=t+400
    }
    else{
      const angle=heading(main,middle(s))+(D[plan].range?.24:PI)
      for(let i=0;i<65;i++){
        const a=angle+(i%2?1:-1)*Math.ceil(i/2)*.26
        const r=[7.9,5.1,9.5][Math.floor(i/24)]
        const pt=point(s,main.x+Math.cos(a)*r,main.y+Math.sin(a)*r)
        if(canBuild(s,p,plan,pt.x,pt.y)){where=pt;break}
      }
    }
    if(where){send({cmd:'build',type:plan,...where});money-=D[plan].cost}
  }else if(s.extended&&plan&&!threat){
    money=Math.max(0,money-D[plan].cost)
  }
  if(level>0&&t<4300){
    const repair=own.find(e=>!mobile(e)&&e.type!=='spire'&&e.build===1&&!e.repair&&e.hp<e.maxHp*.65)
    if(repair&&money>=240)send({cmd:'repair',id:repair.id})
  }
  // Air and amphibious forces keep island attacks viable after a bridge falls.
  const cutoff=!s.fieldView&&ocean(s)&&s.entities.filter(e=>e.type==='bridge'&&e.hp>0).length<bridgesFor(s.map).length
  if(s.extended&&men.length<[22,35,47,54][level]){
    const wing=wings[f],ship=fleets[f],inf=foot[f]
    const airLift=t>1950||cutoff
    const hold=(type,producer=null)=>{
      if(train(type,producer))return true
      if(!threat)money=Math.max(0,money-D[type].cost)
      return false
    }
    // Each doctrine fields an air wing, then alternates it with siege,
    // including a forward factory for Helix. Spend no income off the books.
    const naval=ocean(s)&&have(s,p,'dock')&&have(s,p,'radar')
    if(naval&&!count(ship)&&!mem.launched){
      if(hold(ship))mem.launched=true
    }else if(count(ship))mem.launched=true
    // A slow airship or stealth strike wing needs a fighter screen.
    const aircraft=count(wing)+count('fighter')
    if(have(s,p,'airfield')&&have(s,p,'radar')&&aircraft<(airLift?10:f===0?4:5)){
      const escort=f===1&&count(wing)>count('fighter')
      const plane=escort?'fighter':wing
      const carrier=own.find(e=>e.type==='carrier'&&!e.queue.length)
      if(airLift||count(plane)===0)hold(plane,carrier)
      else train(plane,carrier)
    }
    if(naval&&!count(ship)&&!count('cutter')&&money>1100)train(ship)
    if(naval&&count(ship)&&!count('cutter')&&money>1550)train('cutter')
    for(const factory of group('factory').sort((a,b)=>Number(!!b.deployed)-Number(!!a.deployed))){
      if(factory.queue.length||factory.build!==1)continue
      if(!have(s,p,'radar')){if(threat)train('tank',factory);continue}
      const signature=['peregrine','goliath','mole'][f]
      if(count(signature))mem.signature=true
      if(!mem.signature&&t>460&&!threat){
        if(hold(signature,factory))mem.signature=true
        continue
      }
      if(cutoff&&!factory.deployed&&f!==0&&!threat)continue
      const siege=count('artillery')<Math.min(6,1+men.length/6)
      if(f===0&&count('peregrine')<(cutoff?10:3))train('peregrine',factory)
      else if(f===1&&count('goliath')<3&&money>=1250)train('goliath',factory)
      else if(siege)train('artillery',factory)
      else train(f===2&&money>970?'mech':'tank',factory)
    }
    if(money>=155&&(!cutoff||f===0||threat)){
      const wantAA=count('rocket')<Math.max(2,count(inf)*.38)
      train(wantAA&&!cutoff?'rocket':inf)
    }
  }else if(!s.extended&&men.length<[22,35,47,54][level]){
    const reinforceAir=t>2550||cutoff
    const air=f===0?'shrike':'fighter'
    const airGoal=reinforceAir?10:f===0?6:3
    if(reinforceAir&&count(air)<airGoal&&count('airfield')){
      if(!train(air)&&!threat)money=Math.max(0,money-D[air].cost)
    }
    if(ocean(s)&&!count('carrier')&&!count('cutter')&&money>1000)train(f===0&&money>1350?'carrier':'cutter')
    if(!reinforceAir&&count(air)<airGoal&&money>=700)train(air)
    if(!cutoff||money>1600){
      for(const fac of group('factory')){
        const spec=f===1&&count('goliath')<3&&money>=D.goliath.cost?'goliath':
          count('artillery')<Math.min(6,2+men.length/5)?'artillery':f===2&&money>1200?'mech':'tank'
        train(spec,fac)
      }
    }
    if(money>=210){
      const wantAA=count('rocket')<Math.max(2,count('marine')*.38)
      train(wantAA&&!cutoff?'rocket':'marine')
    }
  }
  if(s.fieldView&&!s.fieldView.active)return commands
  // Send a mechanised section to the contested Spire. If it can't reach
  // the objective, dismount at the first bank rather than wasting the squad.
  const apc=s.extended&&own.find(e=>e.type===apcs[f])
  if(apc&&!mem.unloaded){
    if(!mem.loaded){
      const cargo=men.filter(e=>e.type===foot[f]).slice(0,4)
      if(cargo.length)send({cmd:'load',ids:cargo.map(e=>e.id),target:apc.id})
      mem.loaded=true
    }else if(!mem.drop&&apc.passengers.length&&t>[170,85,55,40][level]){
      const center=near(middle(s),s.entities,e=>e.type==='spire')
      if(center){
        mem.drop=point(s,center.x,center.y)
        march([apc],center,'move')
      }
    }else if(mem.drop&&(d2(apc,mem.drop)<=3.5**2||!apc.walking||threat||t>320)){
      if(apc.passengers.length)send({cmd:'unload',ids:[apc.id]})
      else mem.unloaded=true
    }
  }
  // A fleet can isolate an opponent's bridgehead. Only breach a visible
  // span in range of our ships when an enemy ground column is approaching.
  if(s.extended&&ocean(s)&&t>520&&level>0&&!mem.breach){
    const span=near(target,s.entities,b=>b.type==='bridge'&&b.hp>0&&visible(s,p,b.x,b.y)&&
      visibleFoes.filter(u=>military(u)&&domainOf(u)==='land'&&d2(b,u)<36).length>=2)
    if(span){
      const boats=men.filter(e=>domainOf(e)==='sea'&&d2(e,span)<(D[e.type].range+D.bridge.r)**2)
      if(boats.length){
        send({cmd:'attack',ids:boats.map(e=>e.id),target:span.id})
        mem.breach=span.id
      }
    }
  }
  const mole=own.find(e=>e.type==='mole')
  if(mole&&t>(s.extended&&level===0?620:170)){
    // A flank rather than the front door keeps a deployed factory alive.
    const wing=heading(target,middle(s))+PI*.51
    const impact=point(s,target.x+Math.cos(wing)*9.7,target.y+Math.sin(wing)*9.7)
    if(!mem.drilling){march([mole],impact,'move');mem.drilling=true}
    else if(!deployReason(s,mole)&&d2(mole,impact)<12){
      send({cmd:'deploy',ids:[mole.id]})
    }
  }
  const lift=own.find(e=>e.type==='lift')
  if(lift){
    if(!mem.lift&&t<50){
      const cargo=men.filter(e=>e.type==='rifle'||e.type==='tank'||e.type==='rocket').slice(0,4)
      if(cargo.length)send({cmd:'load',ids:cargo.map(e=>e.id),target:lift.id})
      mem.lift=1
    }else if(mem.lift===1&&t>[s.extended?940:620,360,240,210][level]&&lift.passengers.length){
      const reach=heading(target,middle(s))-PI*.54
      mem.lz=point(s,target.x+Math.cos(reach)*10.15,target.y+Math.sin(reach)*10.15)
      march([lift],mem.lz,'move');mem.lift=2
    }else if(mem.lift===2&&d2(lift,mem.lz)<16){
      send({cmd:'unload',ids:[lift.id]})
      if(!lift.passengers.length)mem.lift=3
    }
  }
  if(threat){
    const local=men.filter(e=>e.order!=='load'&&d2(e,main)<220&&!e.target&&canHit(e,threat))
    march(local,threat)
  }
  if(t>=(mem.scout||0)&&!threat&&t>[150,75,35,20][level]){
    const spire=near(main,s.entities,e=>e.type==='spire'&&e.p!==p&&!men.some(m=>d2(m,e)<12)&&(!s.expedition||f===0||knownLand(s,main,e)))
    if(spire){
      const free=men.filter(e=>e.order==='guard'&&(s.extended?e.type===foot[f]||e.type==='buggy':e.type==='marine'))
      march(free.slice(0,2),spire)
    }
    mem.scout=t+360
  }
  if(enemy){
    const focussed=men.filter(e=>d2(e,enemy)<(D[e.type].range+(flight(e)?6:2.6))**2&&e.target!==enemy.id)
    if(focussed.length)send({cmd:'attack',target:enemy.id,ids:focussed.map(e=>e.id)})
  }
  if(t>=(mem.assault||0)&&t>[s.extended?1090:770,440,330,265][level]){
    const ready=men.filter(e=>e.order!=='load'&&(!e.target||e.order==='guard'||t>3200)&&(!threat||d2(e,main)>196))
    if(ready.length>=3||t>1800){
      const squad=ready.filter(e=>e.order!=='attack')
      // Mass the fast wing and bring it in from the rear. A lone fighter
      // trickling into a coil of flak forever cannot break a drawn game.
      if(t>2000){
        const wings=squad.filter(e=>flight(e))
        const offshore=e=>s.extended?D[e.type].domain==='amphibious':e.type==='marine'
        const flank=squad.filter(e=>!flight(e)&&offshore(e))
        const land=squad.filter(e=>!flight(e)&&!offshore(e))
        if(wings.length>=7||!count('airfield')||room<3){
          const theta=heading(target,middle(s))+PI*.76
          const rally=point(s,target.x+Math.cos(theta)*14,target.y+Math.sin(theta)*14)
          march(wings,rally,'move')
          if(wings.length)send({cmd:'move',ids:wings.map(e=>e.id),x:target.x,y:target.y,append:true})
        }
        if(flank.length>=7||room<3||cutoff)march(flank,target)
        march(land,target)
      }else march(squad,target)
      mem.assault=t+[600,390,290,215][level]
    }
  }
  if(s.dominion&&!threat&&t>120&&t>=(mem.rallySpire||0)){
    const wanted=s.entities.filter(e=>e.type==='spire'&&e.p!==p&&
      !men.some(u=>ground(u)&&d2(u,e)<10))
    const leader=s.crownOwner
    if(leader!==p){
      const ready=men.filter(u=>ground(u)&&!u.target&&u.order!=='load'&&
        !own.some(e=>e.type==='spire'&&d2(u,e)<13&&e.capture>0))
      const front=near(main,wanted,e=>(leader<0||e.p===leader)&&(f===0||knownLand(s,main,e)))||
        near(main,wanted,e=>knownLand(s,main,e))
      if(front){
        const squad=ready.filter(u=>knownLand(s,u,front)).sort((a,b)=>d2(a,front)-d2(b,front)).slice(0,leader>=0?6:3)
        march(squad,front,'move')
      }
    }
    mem.rallySpire=t+(leader>=0?90:[290,200,140,120][level])
  }
  return commands
}

// Keep a field squad on the move. Detach at most two soldiers at a
// scouted roadside block, then send a paid Engineer to reinforce it or
// the base. Never inspect an unseen enemy or a hidden garrison.
function urbanPatrol(s,p){
  const pl=s.players[p]
  if(pl.dead||!home(s,p))return
  const own=s.entities.filter(e=>e.p===p&&e.hp>0)
  const blocks=s.entities.filter(b=>b.type==='block'&&b.hp>0&&detected(s,p,b))
  const controlled=blocks.filter(b=>b.p===p)
  const troops=own.filter(e=>D[e.type].infantry&&military(e))
  const posted=controlled.reduce((n,b)=>n+b.passengers.length,0)
  if(posted<5&&troops.length>=3&&!troops.some(e=>e.order==='garrison')){
    for(const e of troops){
      if(e.mission||e.target||e.order!=='guard'&&e.order!=='attackMove'||e.post||e.waypoints?.length)continue
      const b=near(e,blocks,t=>d2(e,t)<=100&&t.passengers.length<2&&canGarrison(e,t)&&
        (domainOf(e)==='amphibious'||s.horizon||landPassage(s,e,t)))
      if(b){strategic(s,{p,cmd:'garrison',ids:[e.id],target:b.id});break}
    }
  }
  const crew=own.find(e=>e.type==='engineer')
  if(!crew){
    if(pl.money>=640&&pl.units+pl.queued<pl.cap-1&&
       !own.some(e=>e.queue.includes('engineer')||e.passengers?.some(u=>u.type==='engineer'))&&
       own.some(e=>e.type==='barracks'&&e.build===1&&e.queue.length<=1)&&
       (controlled.length||have(s,p,'factory')))strategic(s,{p,cmd:'train',type:'engineer'})
    return
  }
  if(crew.mission||crew.order!=='guard'&&crew.order!=='fortify')return
  const send=(cmd,t)=>strategic(s,{p,cmd,ids:[crew.id],target:t.id})
  const victim=near(crew,s.entities,t=>t.p>=0&&t.p!==p&&d2(crew,t)<=25&&canCapture(s,crew,t)&&
    (!D[t.type].damage||!t.walking&&t.hp<t.maxHp*.45))
  if(victim){send('capture',victim);return}
  const post=near(crew,controlled,b=>d2(crew,b)<22**2&&canGarrison(crew,b)&&canFortify(crew,b)&&(s.horizon||landPassage(s,crew,b)))
  if(post){send('garrison',post);return}
  if(crew.order==='guard'){
    const structure=near(crew,own,b=>d2(crew,b)<14**2&&b.type!=='dock'&&canFortify(crew,b)&&(s.horizon||landPassage(s,crew,b)))
    if(structure)send('fortify',structure)
  }
}
function think(s,p){
  if(s.map===10){
    if(!s.players[p].dead)for(const c of reachOrders(s,p,s.players[p].plan??={}))strategic(s,{...c,p})
    return
  }
  if(s.horizon||s.extended||s.map>=3){
    const mem=s.players[p].plan??={}
    for(const c of campaignOrders(s,p,mem))strategic(s,{...c,p})
    return
  }
  const pl=s.players[p],main=home(s,p),level=s.difficulty
  if(!main||pl.dead)return
  const own=s.entities.filter(e=>e.p===p&&e.hp>0)
  const army=own.filter(military)
  if(level>0&&s.tick>(level===1?1300:900))useAbility(s,p,army)
  const stock=Object.create(null)
  for(const u of own){
    stock[u.type]=(stock[u.type]||0)+1
    for(const t of u.queue)stock[t]=(stock[t]||0)+1
    if(!mobile(u)&&u.type!=='spire'&&!u.repair&&u.hp<u.maxHp*.75&&u.build===1&&pl.money>180&&level!==0)strategic(s,{cmd:'repair',id:u.id,p})
  }
  const count=t=>stock[t]||0
  let plan='',towers=count('turret')
  if(!count('reactor'))plan='reactor'
  else if(!count('refinery'))plan='refinery'
  else if(!count('barracks'))plan='barracks'
  else if(pl.power-pl.used<20&&!own.some(e=>e.type==='reactor'&&e.build<1))plan='reactor'
  else if(!count('factory'))plan='factory'
  else if(!towers)plan='turret'
  else if(!count('radar')&&s.tick>500)plan='radar'
  else if(s.tick>1200&&towers<1+level&&pl.money>670)plan='turret'
  else if(s.tick>1600&&count('factory')<2&&pl.money>1700)plan='factory'
  else if(s.tick>2800&&count('radar')<2&&pl.units+pl.queued>=pl.cap-3)plan='radar'
  if(plan&&!reason(s,p,plan)){
    const pt=site(s,p,plan,stock[plan]||0)
    if(pt)strategic(s,{p,cmd:'build',type:plan,...pt})
  }
  const miners=[2,3,4][level]
  if(count('miner')<miners&&(!count('miner')||s.tick>(count('miner')-1)*450+35)&&!reason(s,p,'miner')){
    strategic(s,{cmd:'train',p,type:'miner'})
  }
  const keep=plan?Math.min(520,D[plan].cost):0
  const defender=near(main,s.entities,e=>e.p>=0&&e.p!==p&&e.hp>0&&military(e)&&d2(main,e)<13**2)
  const maxArmy=[23,37,55][level]
  if(army.length<maxArmy&&pl.money>keep&&s.tick>25){
    const cycle=['rifle','rocket','rifle','rocket','rocket']
    if(count('barracks')&&count('rifle')+count('rocket')<7+Math.floor(army.length*.38)&&
       (!count('factory')||pl.money>keep+365||defender||army.length<4)){
      const type=cycle[Math.floor(random(s)*cycle.length)]
      if(own.some(u=>u.type==='barracks'&&u.queue.length<1))strategic(s,{cmd:'train',type,p})
    }
    if(count('factory')&&pl.money>=keep+265&&own.some(u=>u.type==='factory'&&u.queue.length<1)){
      const roll=random(s),advanced=have(s,p,'radar')
      let type='tank'
      if(advanced&&count('artillery')<Math.max(1,Math.floor(army.length/5)))type='artillery'
      else if(advanced&&roll<.32&&pl.money>890)type='mech'
      else if(roll>.84&&count('buggy')<3)type='buggy'
      if(!reason(s,p,type))strategic(s,{cmd:'train',type,p})
    }
  }
  if(defender){
    for(const e of army)if(d2(e,main)<18**2&&!e.target)setOrder(e,'attackMove',point(s,defender.x,defender.y))
  }
  if(s.tick>pl.scout&&s.tick>[540,250,180][level]&&!defender){
    const outpost=near(main,s.entities,e=>e.type==='spire'&&e.p!==p&&!army.some(u=>d2(e,u)<12))
    if(outpost&&army.length>3){
      const patrol=army.filter(u=>u.order==='guard'&&d2(u,main)<16**2&&u.type!=='artillery').sort((a,b)=>d2(a,outpost)-d2(b,outpost))
      const n=Math.min(patrol.length,level===0?1:level===1?2:3)
      for(let i=0;i<n;i++)setOrder(patrol[i],'attackMove',point(s,outpost.x+1.85-i*.3,outpost.y+i*.46))
    }
    pl.scout=s.tick+480+Math.floor(random(s)*240)
  }
  if(s.tick>=pl.wave){
    const enemies=s.players.map((player,i)=>({player,i})).filter(k=>k.i!==p&&!k.player.dead)
    const opponent=enemies.find(k=>k.i===((p+1+pl.raids%2)%3))||enemies[0]
    if(!opponent)return
    const enemy=home(s,opponent.i)
    if(!enemy)return
    const wave=army.filter(u=>!u.target&&(u.order==='guard'||d2(u,main)<14**2))
    if(wave.length>=3||army.length>=8){
      const target=pl.raids%3===1?near(enemy,s.entities,z=>z.p===opponent.i&&z.type==='refinery')||enemy:enemy
      const escort=level===0?1:2
      for(const e of wave.slice(0,Math.max(3,wave.length-escort))){
        const pt=point(s,target.x+(random(s)-.5)*2.7,target.y+(random(s)-.5)*2.7)
        setOrder(e,'attackMove',pt)
      }
      pl.raids++
      pl.wave=s.tick+[810,585,455][level]+Math.floor(random(s)*105)
    }else pl.wave=s.tick+110
  }
}
export function step(s,commands=[]){
  s.events=[]
  if(s.winner!==null)return s
  s.tick++
  if(s.craters57)expire57(s)
  if(s.haze58)drift58(s)
  for(const pl of s.players)if(pl.cooldown>0)pl.cooldown--
  if(s.series>=11&&front58(s))for(const e of s.entities){
    if(e.lastHit===s.tick-1&&e.hp>0&&e.hp<=(s.series>=12?.62:.35)*e.maxHp&&D[e.type].infantry&&s.players[e.p]?.ai)
      extract60(s,e,command)
  }
  if(Array.isArray(commands))for(const c of commands){
    if(s.initiative&&c?.routine===true)strategic(s,c)
    else command(s,c)
  }
  for(let p=0;p<3;p++)if(s.players[p].ai&&(s.tick+p*5)%15===1){
    think(s,p)
    if(s.urban&&!s.campaign?.practice)urbanPatrol(s,p)
  }
  if(s.tick%10===0){
    for(const o of s.ore)o.amount=Math.min(o.max,o.amount+2)
    for(let p=0;p<3;p++)if(!s.players[p].dead)credit(s,p,5+s.players[p].spires*10)
  }
  if(s.map===10&&s.tick%10===0&&!ceasefire(s)){
    for(let p=0;p<3;p++)if(s.players[p].faction===1&&complete(s,p)){
      const yards=s.entities.filter(e=>e.p===p&&e.type==='reactor'&&e.hp>0&&e.build===1)
      for(const e of s.entities)if(mendable(e,p)&&!D[e.type].infantry&&!flight(e)&&s.tick-Math.max(e.lastShot??0,e.lastHit??0)>=50&&yards.some(b=>d2(b,e)<=64)){
        e.hp=Math.min(e.maxHp,e.hp+Math.ceil(e.maxHp*.012))
      }
    }
  }
  const movers=[],spires=[],yards=[],byID=new Map(),targets=s.entities.slice()
  for(const e of targets){
    byID.set(e.id,e)
    // Stable references in entity order. Recheck owners, health, completion
    // and reachability at delivery time, including same-tick captures.
    if(e.type==='refinery')yards.push(e)
    if(e.type==='bridge'||e.type==='block'&&e.p<0)continue
    if(e.type==='carrier'&&e.hp>0)work(s,e)
    if(e.type==='spire')spires.push(e)
    else if(mobile(e))movers.push(e)
    else if(e.hp>0)work(s,e)
  }
  if(s.initiative)resetLocal86(s)
  if(ocean(s))for(const e of movers){e.lastX=e.x;e.lastY=e.y}
  for(const e of targets)if(e.hp>0&&e.type!=='spire'&&e.type!=='bridge')act(s,e,targets,byID,yards)
  const active=movers.filter(e=>!e.embarked)
  if(active.length!==movers.length)s.entities=s.entities.filter(e=>!e.embarked)
  separate(s,active)
  if(s.extended)fieldEffects(s,active)
  if(s.astra&&s.salvos.length)salvoTick(s)
  if(s.falls61)settle61(s,takeHit)
  for(const e of spires)capture(s,e,active)
  cleanup(s,byID)
  if(s.astra&&s.winner===null)tickAstra(s)
  if(s.legacy86&&s.winner===null){
    tick86(s,byID,spawn,freeSpawn)
    flushSections86(s,byID)
  }
  if(s.campaign&&s.winner===null){missionTick(s,spawn);if(s.campaign.theatre===0&&s.tick===4500)totals(s)}
  if(s.frontier||s.horizon)surveyFrontier(s,D,s.astra?sight:null,s.astra?virtualEyes:null)
  if(s.spireRace)scoreSpires(s)
  if(s.dominion&&s.winner===null&&!ceasefire(s)){
    const leader=s.players.findIndex(pl=>pl.spires>=6)
    if(s.crownOwner!==leader){s.crownOwner=leader;s.crownTicks=0}
    if(leader>=0&&++s.crownTicks>=900){s.winner=leader;s.victory='dominion'}
  }
  return s
}

// Preview a sailing order against public terrain only. This private cache never
// inspects units or bases hidden by fog and never touches simulation state.
const seaCharts=new WeakMap()
export function seaPassage(s,ship,to){
  if(!ocean(s)||!seaAt(s,to.x,to.y))return false
  if(distance(ship,to)<1.25)return true
  if(s.map===10){
    const chart=reachChart(s,'sea'),from=zone(chart,ship)
    return !!from&&from===zone(chart,to)
  }
  const decks=s.entities.filter(e=>e.type==='bridge'&&e.hp>0)
  const mask=decks.reduce((v,e)=>v|(1<<e.bridgeIndex),0)|(s.campaign?.state?.raised?1<<28:0)
  let chart=seaCharts.get(s)
  if(!chart||chart.mask!==mask){
    const nav=navigation({map:s.map,campaign:s.campaign,rocks:[],geom:0,entities:decks},'sea')
    chart={mask,nav}
    seaCharts.set(s,chart)
  }
  const nav=chart.nav,field=flow(nav,point(s,to.x,to.y))
  const from=Math.floor(ship.x)+nav.width*Math.floor(ship.y)
  return field[from]<32000||nav.neighbors.subarray(from<<3,(from<<3)+nav.degree[from]).some(i=>field[i]<32000)||false
}

// Public, static land components use only island boundaries and intact decks.
// They also stop a harvester from picking a deposit beyond a severed crossing.
const landCharts=new WeakMap()
// Many ships can share a route preview, including every AI candidate port.
// Label both navigable surfaces directly from the sampled edge masks, without
// allocating neighbours or distance fields for arbitrary pointer positions.
function reachChart(s,domain){
  const cache=domain==='sea'?seaCharts:landCharts
  const prior=cache.get(s)
  const decks=prior&&prior.geom===s.geom?prior.decks:s.entities.filter(e=>e.type==='bridge')
  let mask=0
  for(const e of decks)if(e.hp>0)mask|=1<<e.bridgeIndex
  if(prior&&prior.mask===mask){prior.geom=s.geom;prior.decks=decks;return prior}
  const width=sizeOf(s),directions=[1,width,-1,-width,width+1,width-1,-width-1,1-width]
  const tide=shoreline(s,width,directions),bits=tide[domain],wet=domain==='sea'?1:0
  const maps=tide.components??={}
  if(!maps[domain]){
    const zones=new Uint16Array(bits.length),stack=new Uint16Array(bits.length)
    let label=0
    for(let i=0;i<zones.length;i++)if(!zones[i]&&tide.wet[i]===wet){
      zones[i]=++label
      let top=1;stack[0]=i
      while(top){
        const j=stack[--top]
        let edges=bits[j]
        while(edges){
          const d=31-Math.clz32(edges&-edges),k=j+directions[d]
          edges&=edges-1
          if(zones[k])continue
          if(d>=4){
            const dx=(d===4||d===7)?1:-1
            if(tide.wet[j+dx]!==wet&&tide.wet[k-dx]!==wet)continue
          }
          zones[k]=label;stack[top++]=k
        }
      }
    }
    maps[domain]=zones
  }
  const chart={zones:maps[domain],width,mask,geom:s.geom,decks}
  cache.set(s,chart)
  return chart
}
function landChart(s){
  if(s.map===10)return reachChart(s,'land')
  let chart=landCharts.get(s)
  if(chart&&chart.geom===s.geom)return chart
  const decks=s.entities.filter(e=>e.type==='bridge'&&e.hp>0)
  const mask=decks.reduce((m,e)=>m|1<<e.bridgeIndex,0)|(s.campaign?.state?.raised?1<<28:0)
  if(chart&&chart.mask===mask){chart.geom=s.geom;return chart}
  const nav=navigation({map:s.map,campaign:s.campaign,rocks:[],geom:0,entities:decks})
  const zones=new Int16Array(nav.blocked.length),stack=[]
  let id=0
  for(let i=0;i<zones.length;i++)if(!nav.blocked[i]&&!zones[i]){
    zones[i]=++id;stack.push(i)
    while(stack.length){
      const j=stack.pop()
      for(let k=j<<3,end=k+nav.degree[j];k<end;k++){const v=nav.neighbors[k];if(!zones[v]){zones[v]=id;stack.push(v)}}
    }
  }
  chart={zones,width:nav.width,mask,geom:s.geom}
  landCharts.set(s,chart)
  return chart
}
function zone(chart,a){
  const {zones,width}=chart
  const x=clamp(Math.floor(a.x),0,width-1),y=clamp(Math.floor(a.y),0,width-1),i=x+y*width
  if(zones[i])return zones[i]
  let zone=0,dist=2.3
  for(let b=Math.max(0,y-1);b<=Math.min(y+1,width-1);b++)for(let c=Math.max(0,x-1);c<=Math.min(x+1,width-1);c++){
    const label=zones[c+b*width],dd=(c+.5-a.x)**2+(b+.5-a.y)**2
    if(label&&dd<dist){zone=label;dist=dd}
  }
  return zone
}
export function landPassage(s,unit,to){
  if(!ocean(s)||unit.type&&domainOf(unit)!=='land')return true
  if(waterAt(s,to.x,to.y))return false
  const chart=landChart(s),origin=zone(chart,unit)
  return !!origin&&zone(chart,to)===origin
}
