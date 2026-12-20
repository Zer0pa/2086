// The nine other sites each own a different physical constraint. A job
// reserves real units in campaign-common. On completion, conditions that
// could have changed (including another commander's work) are checked again.
import {D,visible,setOrder,detected} from './sim.js'
import {waterAt} from './world.js'
import {xy,d2,inside,alive,worker,escort,boat,ground,available,stationed,findUnit,chart,notes,holder,
 action,closest,signal,broadcast,finding,found,award,convoy,travelLine,publicCargo,custody,seconds,clock} from './campaign-common.js'

const mark=(s,i)=>chart(s).landmarks[i]
const watch=(s,p,at,r)=>s.players[p].tech.eyes.push({...xy(at),r})
const wide=(s,at,r)=>{for(let p=0;p<3;p++)watch(s,p,at,r)}
const taking=(s,p,at,r)=>s.entities.some(e=>e.p!==p&&escort(e)&&inside(e,at,r))
const inSea=(s,u)=>boat(u)&&waterAt(s,u.x,u.y)
const listeningRadius=8
const phase=t=>((t-3000)%900+900)%900
const snow=t=>phase(t)>=330&&phase(t)<580
const squall=t=>phase(t)>=90&&phase(t)<410
// The pilot announces the next buoy when the last crossing concludes.
// Rival batteries cannot close all three approaches from one headland.
function pilotLane(s){
 const {cargo,next}=s.campaign,c=chart(s)
 const i=Math.floor(((cargo?.born??next)-3000)/1000)%3
 return i===0?c.route:c.approaches[i-1]
}
const where=(s,h,k)=>h[k]&&findUnit(s,h[k])
const both=e=>boat(e)||escort(e)
function hold(s,e,key){
 setOrder(e,'guard')
 e.mission=key
}
function releaseTeam(s,ids,key){
 for(const id of ids){
  const u=findUnit(s,id)
  if(u?.mission===key)delete u.mission
 }
}
function craft(type,p,path){
 return {type,p,x:path[0].x,y:path[0].y,hp:100,maxHp:100,path:path.map(xy),leg:1}
}
function ready(t,time,what='Next shift'){
 return t>=time?'':what+' · '+seconds(time-t)
}
// Tariro needs at most 28s for the two legs (12 and 13 tiles at .092
// per tick), then a full 16s for a receipt. The deadline depends only
// on public departures, arrivals and the match clock, never on custody.
const turnTicks=40,receiptTicks=160
function lastBrakeStart(m){
 const a=m.cargo
 if(!a)return Infinity
 const lastTurn=Math.min(a.born+820,m.end)-280-receiptTicks
 return Math.min(lastTurn,a.arrived?a.arrived+receiptTicks:Infinity)-turnTicks
}
function breakWork(s,p,site,reason='The other crew took the line'){
 signal(s,p,'fail',reason,site)
}

export function localStart(s){
 const m=s.campaign,d=m.state
 m.next=3000
 switch(m.theatre){
 case 1:Object.assign(d,{gliderUntil:0,recharge:0});break
 case 2:Object.assign(d,{pad:'',nextFlight:2700});break
 case 3:Object.assign(d,{ploughed:false,storm:snow(0),closedUntil:0,permit:'waiting',clearing:false});break
 case 4:Object.assign(d,{direction:1,brake:0});break
 case 5:Object.assign(d,{beam:0,until:0});break
 case 6:Object.assign(d,{raised:false,switchAt:0});break
 case 7:Object.assign(d,{bearings:[],reload:2700});break
 case 8:Object.assign(d,{linked:false});break
 case 9:Object.assign(d,{heat:0,whiteout:squall(0),towing:false,restock:0});break
 }
}
export function localActions(s,p,out){
 const m=s.campaign,h=notes(s,p),d=m.state,t=s.tick
 const offer=(key,label,detail,site,duration,reason='',choice=0,team=available(s,p,mark(s,site)),min=1)=>
   out.push(action(key,label,detail,site,team,{duration,reason,choice,min}))
 switch(m.theatre){
 case 1:
  for(const i of [3,2])offer('glider',i===3?'Survey the old channel':'Survey the towpath',
   'One feeder. The barge stops for 20s. Hold hostile anti-air under the glider for 2s to bring it down.',0,30,
   ready(t,d.recharge,'Feeder charging'),i)
  break
 case 2:{
  const wait=ready(t,h.scanEnd||0,'Drone away')
  offer('cover','Cover the road','Keep the bend in sight for 40s. Pema files twelve unexplained returns.',0,30,wait)
  offer('sweep','Sweep again','Give up the forward watch for 40s to compare the two clocks over the ice.',0,30,wait)
  const closed=d.pad?'Pilot in flight':ready(t,d.nextFlight,'Pad opens')
  offer('guardPad','Guard departure','Hold a crew at departure for a second load. An occupied far pad forces an empty return.',0,40,closed)
  offer('reserve','Leave room to return','Fly a single load. If the far pad closes, keep the return pad empty for a landing.',0,30,closed)
  break
 }
 case 3:{
  const engineers=available(s,p,mark(s,0),e=>e.type==='engineer'&&alive(e))
  offer('crane','Lend a crane','Free the plough. Zebo signs only in clear weather with room to turn. A rival can use the cleared track.',0,50,
   d.clearing?'Plough on the road':d.ploughed?'Road cleared':engineers.length?'':'Stop an Engineer at the shed',0,engineers)
  offer('detour','Use the bypass','Release the delayed tractor on the long road. Troops can still march through the gallery.',0,20,
   d.permit!=='refused'?'Available after a permit refusal':'')
  offer('tug','Power the sentries','The ice breaks, freeing a tug. Shut the gallery for 24s. The tug accelerates the next bypass trip.',4,40,
   ready(t,d.closedUntil,'Gallery shut'))
  break
 }
 case 4:{
  let detail='Turn the loaded skip back. Ground troops at the other end can take the load.'
  let reason=ready(t,d.brake,'Brake locked')
  if(m.revision===2){
   if(!m.cargo&&m.next>=m.end)break
   if(Math.max(t,d.brake)>lastBrakeStart(m))reason='Tariro has committed this load to the '+mark(s,d.direction===1?2:1).name.toLowerCase()
   detail=m.cargo?
    'Turn the skip in 4s. If a crew takes the ore first, the turn stops. The new spur needs a fresh 3s hold.':
    'Set the next skip for the '+mark(s,d.direction===1?1:2).name.toLowerCase()+'. The brake locks for 17s.'
  }
  offer('reverse','Reverse the line',detail,0,turnTicks,reason)
  break
 }
 case 5:
  for(const side of [1,2])offer('mirror',side===1?'Repair west':'Repair east',
   'Repair all machines in that lane for 24s. Glare gives every side a view of the opposite flank.',0,30,
   ready(t,d.until,'Shutters moving'),side)
  break
 case 6:
  offer(d.raised?'lower':'raise',d.raised?'Lower the road':'Raise the road',
   'Eight seconds of warning. The pilot waits for traffic to clear, then cancels an unsafe switch.',0,30,
   d.switchAt?'Pilot is sounding the horn':'')
  break
 case 7:{
  const boats=available(s,p,mark(s,0),e=>inSea(s,e))
  if(!h.log)offer('log','Lift a log',m.revision===2?
   'Broadcast at sea for 1 point. For 2, leave Nao’s '+listeningRadius+'-tile ring with the log and reach your Dock or Core.':
   'Stop a Landing Craft or ship at the float. Bring the strip to your Core or a Dock for two points.',0,30,
   ready(t,h.reload||2700,'Drum turns')||(boats.length?'':'Stop a Landing Craft or ship at sea by the float'),0,boats)
  else{
   const u=where(s,h,'log')
   offer('transmit','Broadcast the log','Take one point now. Rivals get a fixed bearing from the radio buoy for fourteen seconds.',1,20,
    u&&inSea(s,u)&&stationed(u)?'':'Stop the vessel carrying the log at sea',0,u?[u]:[])
  }
  break
 }
 case 8:{
  const pair=[0,1].map(i=>available(s,p,mark(s,i))[0]).filter(Boolean)
  if(!d.linked)offer('link','Link both capes','Commit two crews to light the lane for every fleet. Moving either operator breaks the link.',0,40,
   pair.length===2?'':'Stop one ground crew at each cape',0,pair,2)
  else if(m.link.p===p){
    const u=findUnit(s,m.link.ids[0])
    if(!alive(u))break
    const ferry=closest(s.entities.filter(e=>e.p===p&&e.type==='landing'&&alive(e)&&e.passengers.length<6),u)[0]
    offer('sail','Release a crew','Shut the guide and send the south operator to board your nearest Landing Craft.',0,10,
     !ferry?'Bring an open Landing Craft':!D[u.type].damage&&u.type!=='engineer'?'Choose a ground crew':'',0,[u])
  }
  break
 }
 case 9:{
  const cold=ready(t,d.restock,'Fuel delivery')
  offer('heat','Light the shelter',s.series>=5?
   'Leave a keeper for 60s. Anyone can mend here. The tractor stores up to 8s of warmth nearby.':
   'Leave a keeper with 60s of fuel. Everyone can mend here or escape the whiteout.',0,30,cold)
  offer('tow','Tow the heater','Take 40s of fuel with the tractor, leaving a cold shelter. Whiteout slows unheated troops.',0,30,cold||
   (!m.cargo||!inside(m.cargo,mark(s,0))?'Wait for the tractor at the shelter':''))
  break
 }
 }
}
function fly(s,p,job){
 const m=s.campaign,d=m.state
 if(d.pad||s.tick<d.nextFlight)return breakWork(s,p,0)
 if(taking(s,p,mark(s,0),3))return breakWork(s,p,0,'Pema delayed departure')
 d.pad=job.action==='reserve'?'reserve':'guard'
 const a=convoy(s,'flight',chart(s).route,p)
 a.guard=job.team[0].id
 broadcast(s,'warn','Pema is airborne · keep the far pad clear',2)
}
function readGlacier(s,p,job){
 const h=notes(s,p),sweep=job.action==='sweep'
 h.scanEnd=s.tick+400
 h.scan=sweep?'sweep':'cover'
 h.drone=craft('drone',p,[mark(s,1),mark(s,sweep?3:1)])
 finding(s,p,'lead','Twelve returns','Pema watched the column leave the bend. Twelve traces stayed behind. Her receiver passes its own clock test.',3)
 if(!sweep)finding(s,p,'cover','Pema keeps the road','The upper road is still in view. Twelve stationary echoes went to the rescue station. Pema has saved a second pass for clear weather.',1)
}
function route(s,via){
 const m=s.campaign,d=m.state,truck=m.cargo
 if(!truck)return
 d.permit=via?'bypass':'signed'
 truck.path=(via?chart(s).bypass:chart(s).route).map(xy)
 truck.leg=1
 truck.boost=!!(via&&d.tug)
 if(truck.boost)d.tug=false
 broadcast(s,'switch',via?'Zebo released the driver on the bypass':'Zebo signed the gallery permit',via?3:1)
}
function decide(s){
 const m=s.campaign,d=m.state
 if(!m.cargo||!['waiting','refused'].includes(d.permit))return
 // Zebo's permit depends on physical safety, never the donor's score.
 const turn=s.entities.some(u=>ground(u)&&inside(u,mark(s,2),2))
 if(d.ploughed&&!d.storm&&s.tick>=d.closedUntil&&!turn)return route(s,false)
 if(d.permit==='refused')return
 d.permit='refused'
 m.refusal=s.tick
 broadcast(s,'warn','Zebo withheld the permit · bypass available',0)
 if(m.donor!=null)finding(s,m.donor,'refusal','The driver said no','The plough cleared the pass. Zebo kept the keys. The same refusal stamp appears in a river yard, beside a drawing of a fish.')
}
function unlink(s){
 const m=s.campaign
 if(!m.link)return
 releaseTeam(s,m.link.ids,'beacon')
 m.link=null;m.state.linked=false
 broadcast(s,'switch','Liv cut the guide · lane dark')
}
function operateHeater(s,p,job){
 const m=s.campaign,d=m.state,tow=job.action==='tow'
 if(d.restock>s.tick||tow&&(!m.cargo||!inside(m.cargo,mark(s,0))))return breakWork(s,p,0)
 d.towing=tow;d.heat=tow?400:600;d.restock=s.tick+650
 if(!tow){
  const e=findUnit(s,job.team[0].id)
  m.keeper=e.id
  hold(s,e,'keeper')
 }
 broadcast(s,'switch',tow?'Sol hitched the heater to the tractor':'Sol opened the shelter to every patrol')
 finding(s,p,tow?'tow':'heat',tow?'Last light out':'One warm bunk',tow?
  'Sol towed the heater away. The last window stayed lit. A whiteout can trap light under the glass.':
  'A wet coat was drying by the heater. Nobody signed in. The cuff carries a brass clasp from the canal lift.')
}
export function localComplete(s,p,j){
 const m=s.campaign,d=m.state,h=notes(s,p),t=s.tick,u=findUnit(s,j.team[0].id)
 switch(j.action){
 case 'glider':
  if(d.recharge>t)return breakWork(s,p,0)
  m.air=craft('glider',p,[mark(s,0),mark(s,j.choice),mark(s,1)])
  d.gliderUntil=t+200;d.recharge=t+360
  broadcast(s,'switch','Mariam cut power to the lift for twenty seconds')
  break
 case 'cover':case 'sweep':readGlacier(s,p,j);break
 case 'guardPad':case 'reserve':fly(s,p,j);break
 case 'crane':
  if(d.clearing||d.ploughed)return breakWork(s,p,0)
  d.clearing=true
  m.plough=craft('plough',p,chart(s).route);m.donor=p
  broadcast(s,'order','Zebo sent out the plough · protect the road')
  break
 case 'detour':if(d.permit==='refused')route(s,true);else breakWork(s,p,0);break
 case 'tug':
  if(d.closedUntil>t)return breakWork(s,p,4)
  d.closedUntil=t+240;d.tug=true
  broadcast(s,'switch','Inward guns awake · gallery closed for 24s',4)
  finding(s,p,'tug','Inward guns','The tug moved as the ice cracked. Zebo watched the sentries track the empty court. Were they keeping a road open or a prisoner in?',4)
  break
 case 'reverse':
  if(d.brake>t)return breakWork(s,p,0)
  if(m.revision===2&&m.skipReleased>=j.start)return breakWork(s,p,0,'Skip already released · next direction unchanged')
  d.direction*=-1;d.brake=t+170
  if(m.cargo){
   m.cargo.path.reverse()
   m.cargo.leg=m.cargo.path.length-m.cargo.leg
   m.cargo.arrived=0
   if(m.revision===2){
    m.cargo.claim=0
    m.cargo.contact=-1
   }
  }
  broadcast(s,'switch','Tariro reversed the line · hold '+(d.direction===1?'the siding':'the pit spur'),d.direction===1?2:1)
  finding(s,p,'reverse','Slack cable','One empty cable took the strain before the brake opened. Tariro found a silvered shard in the deeper groove.')
  break
 case 'mirror':
  if(d.until>t)return breakWork(s,p,0)
  d.beam=j.choice;d.until=t+240
  broadcast(s,'switch','Luz lit '+(d.beam===1?'the west lane · glare east':'the east lane · glare west'),d.beam)
  finding(s,p,'mirror','One more roof','Luz traced a drowned skyline across a closed shutter. There is a bell tower where the chart shows open water.',d.beam)
  break
 case 'raise':case 'lower':
  if(d.switchAt||d.raised===(j.action==='raise'))return breakWork(s,p,0)
  d.switchAt=t+80;m.pilot=p
  broadcast(s,'warn',d.raised?'Road dropping · clear the deck in 8s':'Road rising · clear the boat lane in 8s',2)
  break
 case 'log':
  if(t<(h.reload||2700)||!inSea(s,u))return breakWork(s,p,0)
  h.reload=t+450;h.log=u.id
  if(m.revision===2)h.cleared=false
  signal(s,p,'order','Log on '+D[u.type].name+' '+u.id+' · return home or transmit')
  finding(s,p,'log','A date impressed twice','Nao lifted the same date from two ceramic drums. The second impression is deeper. The last column gives a time in Bhutan.')
  break
 case 'transmit':{
  if(h.log!==u.id||!inSea(s,u))return breakWork(s,p,1)
  const buoy=mark(s,1),sector=Math.round(Math.atan2(u.y-buoy.y,u.x-buoy.x)/(Math.PI/4))
  d.bearings.push({...xy(buoy),p,angle:sector*Math.PI/4,until:t+140})
  h.log=0
  award(s,p,1,'Broadcast · bearing for 14s',1)
  finding(s,p,'radio','The missing hour','Nao sent a single time check. A second stamp arrived an hour early. A damaged escapement might have skipped a tooth.',1)
  break
 }
 case 'link':{
  if(d.linked)return breakWork(s,p,0)
  const ids=j.team.map(e=>e.id)
  m.link={p,ids};d.linked=true
  for(const id of ids)hold(s,findUnit(s,id),'beacon')
  broadcast(s,'switch','Both capes linked · every fleet can use the guide')
  finding(s,p,'link','A third tone','Liv muted each cable in turn. One low note remained. A second earth runs south under the ice.')
  break
 }
 case 'sail':{
  const ship=closest(s.entities.filter(e=>e.p===p&&e.type==='landing'&&alive(e)&&e.passengers.length<6),u)[0]
  unlink(s)
  if(ship)setOrder(u,'load',null,ship.id)
  else breakWork(s,p,0,'No open berth')
  break
 }
 case 'heat':case 'tow':operateHeater(s,p,j);break
 }
}

// Departure slots are public, whereas convoy positions and individual
// ship manifests require observation. A slot alone never grants a point.
function departure(s){
 const m=s.campaign,d=m.state,c=chart(s)
 const spawn=(type,path)=>convoy(s,type,path)
 switch(m.theatre){
 case 1:spawn('barge');broadcast(s,'warn','Mariam needs an escort along either towpath');break
 case 3:spawn('tractor');d.permit='waiting';decide(s);break
 case 4:
  spawn('skip',d.direction===1?c.route:c.route.slice().reverse())
  broadcast(s,'warn','Ore on the wire · take the receiving spur',d.direction===1?2:1);break
 case 5:spawn('haul');broadcast(s,'warn','Machine load at the west flats',1);break
 case 6:
  if(s.series>=7){
   const route=d.raised?c.road:c.route
   const reverse=d.returnTrip===true
   spawn(d.raised?'lorry':'ferry',reverse?route.slice().reverse():route)
   const at=d.raised?(reverse?1:0):(reverse?4:3)
   broadcast(s,'warn',(d.raised?'Lorry at ':'Ferry at ')+mark(s,at).name,at)
   break
  }
  spawn(d.raised?'lorry':'ferry',d.raised?c.road:c.route)
  broadcast(s,'warn',d.raised?'Lorry at the south winch':'Ferry at the west buoy',d.raised?0:3);break
 case 8:spawn('pilot',pilotLane(s));broadcast(s,'warn','Liv needs a boat at the Sound',3);break
 case 9:spawn('tractor');broadcast(s,'warn','Sol is loading the relief tractor');break
 }
 m.next=s.tick+(m.theatre===8?1000:900)
}
function glider(s){
 const m=s.campaign,d=m.state,g=m.air,t=s.tick
 if(!g)return
 if(t>=d.gliderUntil){
  if(g.hp>0)finding(s,g.p,'channel','Under the dunes','Mariam compared the glider strip with the lock plan. A second channel runs under the sand and meets a stone hoist.',3)
  m.air=null
  broadcast(s,'switch','Lift power restored')
  return
 }
 // The feeder stays disconnected even if the glider is shot down.
 if(g.hp<=0)return
 const aa=s.entities.some(u=>alive(u)&&u.p!==g.p&&D[u.type].aa&&u.build===1&&inside(u,g,4.5)&&
  (!D[u.type].building||s.players[u.p].power>=s.players[u.p].used))
 if(aa&&s.tick>=m.truce)g.hp-=5
 if(g.hp<=0){signal(s,g.p,'fail','Glider lost over the survey strip',3);return}
 travelLine(g,.215)
 watch(s,g.p,g,8)
}
function glaciers(s){
 const m=s.campaign,d=m.state,t=s.tick,a=m.cargo
 for(let p=0;p<3;p++){
  if(s.players[p].dead)continue
  const h=notes(s,p),ice=mark(s,3)
  // Only the actual Parallax pair has the 13-tile midpoint eye.
  h.pair=s.players[p].tech.eyes.some(e=>e.r===13&&inside(e,ice,13))
  if(h.pair)finding(s,p,'parallax','Two masts agree','The midpoint scan shows the convoy on the move and twelve steady marks. One of them is broadcasting. The link ends as soon as a mast moves.',3)
  if(t>=h.scanEnd){h.drone=null;h.scan=''}
  if(!h.drone)continue
  const sweep=h.scan==='sweep'
  if(sweep&&travelLine(h.drone,.235)){
   finding(s,p,'sweep','Twelve aircraft','From a second angle Pema sees twelve aircraft beneath the glacier, aligned for departure. One is transmitting. Was it triggered by the repair?',3)
   if(t>=h.scanEnd-80)finding(s,p,'reply','Yesterday’s repair','The recorder repeats yesterday’s repair code. Pema wonders if her receiver has been playing its own test tone.',3)
  }
  watch(s,p,h.drone,7.5)
 }
 if(!a)return
 const crew=findUnit(s,a.guard)
 if(!alive(crew)||crew.p!==a.p||!inside(crew,mark(s,0)))a.guard=0
 if(!travelLine(a,.115))return
 const p=a.p
 const blocked=i=>s.entities.some(u=>ground(u)&&inside(u,mark(s,i),mark(s,i).r))
 if(!a.returning&&blocked(2)){
  broadcast(s,'warn','Pema turned back · clear the return pad',4)
  a.returning=true;a.path=[xy(a),xy(mark(s,1)),xy(mark(s,4))];a.leg=1
  return
 }
 if(a.returning&&(blocked(4)||d.pad!=='reserve'))broadcast(s,'fail','Pema diverted · the return berth was unavailable',4)
 else{
  const n=d.pad==='guard'&&a.guard?2:1
  award(s,p,n,a.returning?'Return pad delivery':'Far pad delivery',a.returning?4:2)
  finding(s,p,a.returning?'return':'landing',a.returning?'A return flight':'On the high pad',a.returning?
   'The log shows an arrival during the diversion. Both pads were empty when Pema looked back.':
   'The hangar clock was running. When the last rotor stopped it began to count backwards.',a.returning?4:2)
 }
 d.pad='';d.nextFlight=t+320;m.cargo=null
}
function pass(s){
 const m=s.campaign,d=m.state,t=s.tick,pl=m.plough
 d.storm=snow(t)
 if(pl){
  if(d.storm||taking(s,pl.p,pl,2.6))pl.hp--
  else if(travelLine(pl,.125)){
    d.ploughed=true;d.clearing=false;m.plough=null
    finding(s,pl.p,'crane','The lower track','The plough exposed a road cut below the gallery. Zebo could not find its turn on either chart.',1)
    broadcast(s,'switch','Road clear · Zebo checks the turnaround',2)
    decide(s)
  }
  if(pl.hp<=0){
   m.plough=null;d.clearing=false
   broadcast(s,'fail','Plough recalled · try again after the pass clears')
  }
 }
 if(d.permit==='refused'&&m.cargo&&t-m.refusal>=140)route(s,true)
 if(d.permit==='signed'&&m.cargo&&d.closedUntil>t&&m.cargo.x<32)route(s,true)
 if(phase(t)===580)d.ploughed=false
}
function hoist(s){
 const m=s.campaign,d=m.state,a=m.cargo
 if(!a)return
 const target=d.direction===1?2:1
 if(!a.arrived&&travelLine(a,.092)){
  a.arrived=s.tick
  broadcast(s,'warn','Skip at '+mark(s,target).name+(m.revision===2?' · hold the spur alone for 3s':' · take the brake for 3s'),target)
 }
 if(a.arrived){
   if(custody(s,a,4,escort)){
     award(s,a.p,1,'Ore landed',target)
     finding(s,a.p,'ore','A second brake shoe','Tariro found fresh wear on both faces of a shoe from the lower winch. Only one cable was running.',target)
     m.cargo=null
   }else if(s.tick-a.arrived>=receiptTicks){
     broadcast(s,'fail','Skip released without a receipt',target)
     m.cargo=null
   }
   if(!m.cargo&&m.revision===2)m.skipReleased=s.tick
 }
}
function mirrors(s){
 const m=s.campaign,d=m.state
 if(s.tick>=d.until)d.beam=0
 if(!d.beam)return
 const at=mark(s,d.beam),source=mark(s,0)
 wide(s,mark(s,3-d.beam),8)
 if(s.tick%10)return
 const machines=s.entities.filter(e=>ground(e)&&!D[e.type].infantry)
 const middle={x:(at.x+source.x)/2,y:(at.y+source.y)/2}
 // A vehicle parked across the line takes the repair intended for the lane.
 const screen=machines.find(e=>inside(e,middle,1.4))
 const targets=screen?[screen]:machines.filter(e=>inside(e,at,4.5))
 if(!screen&&m.cargo&&inside(m.cargo,at,4.5))targets.push(m.cargo)
 for(const e of targets)e.hp=Math.min(e.maxHp,e.hp+24)
}
function tide(s){
 const m=s.campaign,d=m.state
 if(!d.switchAt||s.tick<d.switchAt)return
 // Stop the lift, never a vessel. This inclusive clearance covers the
 // quarter-tile bridge mask and the radius of the widest hull.
 const unsafe=e=>Math.abs(e.x-40)<=2+(D[e.type]?.r||.8)&&Math.abs(e.y-30.5)<=3.8+(D[e.type]?.r||.8)
 const busy=s.entities.some(e=>D[e.type].speed&&D[e.type].domain!=='air'&&unsafe(e))||m.cargo&&unsafe(m.cargo)
 if(busy){
  if(s.tick===d.switchAt)broadcast(s,'warn','Pilot holding the road · clear the channel within 12s',2)
  if(s.tick>=d.switchAt+120){
    d.switchAt=0
    broadcast(s,'fail','Inês cancelled the unsafe shift',2)
  }
  return
 }
 d.raised=!d.raised;d.switchAt=0;s.geom++
 if(m.cargo){
  broadcast(s,'order','Pilot recalled the old load before changing lanes',2)
  if(s.series>=7)d.returnTrip=!d.returnTrip
  m.cargo=null;m.next=s.tick+60
 }
 broadcast(s,'switch',d.raised?'Stone road open · ships take the outer route':'Channel open · take a landing craft north',2)
 finding(s,m.pilot,d.raised?'road':'channel',d.raised?'The wet street':'Bell under water',
  d.raised?'As the street rose, Inês saw a wheel rut running through the foundations of the tower.':
   'The bell rang after the roof went under. Inês timed a second note back along the cable to Norway.',2)
}
function archive(s){
 const m=s.campaign,d=m.state
 d.bearings=d.bearings.filter(b=>b.until>s.tick)
 for(let p=0;p<3;p++){
  const h=notes(s,p)
  if(!h.log)continue
  const ship=where(s,h,'log')
  if(!alive(ship)||ship.p!==p){
    h.log=0;signal(s,p,'fail','The strip went down with the boat')
    continue
  }
  // The loading and delivery circles can overlap. A log has to leave
  // the listening area aboard its actual carrier, once per trip. A Dock
  // inside the ring can still take delivery when the ship sails back.
  if(m.revision===2&&!h.cleared){
   if(inside(ship,mark(s,0),listeningRadius))continue
   h.cleared=true
   signal(s,p,'order','Clear of Nao’s ring · reach your Dock or Core',0)
  }
  if(!s.entities.some(e=>e.p===p&&e.hp>0&&e.build===1&&(e.type==='core'||e.type==='dock')&&inside(ship,e,4)))continue
  h.log=0
  award(s,p,2,'Sealed log delivered',0)
  finding(s,p,'silent','A silent delivery','Nao brought back the original drum. One date is stamped twice. The second impression fits a winter work order.')
 }
}
function fjord(s){
 const m=s.campaign,{link}=m
 if(!link)return
 const pair=link.ids.map(id=>findUnit(s,id))
 const releasing=notes(s,link.p).job?.action==='sail'
 if(pair.some((e,i)=>!alive(e)||e.p!==link.p||e.mission!=='beacon'&&!(i===0&&releasing&&e.mission==='sail')||!inside(e,mark(s,i)))){
  unlink(s);return
 }
 wide(s,pilotLane(s)[1],8)
}
function shelter(s){
 const m=s.campaign,d=m.state
 d.whiteout=squall(s.tick)
 if(!d.heat)return
 const base=mark(s,0),u=findUnit(s,m.keeper)
 if(d.towing?!m.cargo:!alive(u)||u.mission!=='keeper'||!inside(u,base))d.heat=0
 else d.heat--
 if(!d.heat){
   releaseTeam(s,[m.keeper],'keeper')
   d.towing=false;m.keeper=0
   broadcast(s,'switch','Heater off · take the dark return',3)
   return
 }
 const at=d.towing?m.cargo:base
 if(s.tick%10===0)for(const e of s.entities)if(ground(e)&&inside(e,at,5))e.hp=Math.min(e.maxHp,e.hp+18)
 if(m.cargo&&d.towing)m.cargo.hp=Math.min(m.cargo.maxHp,m.cargo.hp+1)
}
// Bonuses apply to the same units and physical velocities used by combat,
// steering and elapsed-order estimates, independent of a player's notebook.
export function paceAt(s,e){
 const m=s.campaign,d=m.state
 if(m.theatre===8&&d.linked&&boat(e)&&inside(e,pilotLane(s)[1],8))return 1.4
 if(!ground(e))return 1
 if(m.theatre===3&&inside(e,mark(s,1),6))return d.closedUntil>s.tick?.62:d.ploughed?1.28:1
 if(m.theatre===9&&d.whiteout&&inside(e,mark(s,1),13)&&!(d.heat&&inside(e,d.towing&&m.cargo||mark(s,0),5)))return .58
 return 1
}

function haul(s){
 const m=s.campaign,d=m.state,a=m.cargo,t=s.tick
 if(!a)return
 let speed=.083,radius=4.5,test=escort,site=1
 switch(m.theatre){
 case 1:radius=6;test=both;if(d.gliderUntil>t)speed=0;break
 case 3:
  site=2
  if(d.permit==='refused'||d.permit==='signed'&&d.closedUntil>t)speed=0
  else if(d.permit==='bypass')speed=a.boost?.122:.078
  else speed=.112
  break
 case 5:site=3;speed=.082;break
 case 6:
  if(s.series>=7&&d.returnTrip)site=0
  if(a.type==='ferry'){test=e=>inSea(s,e)||e.type==='marine'&&alive(e)&&waterAt(s,e.x,e.y);site=s.series>=7&&d.returnTrip?3:4}
  break
 case 8:
  test=e=>inSea(s,e);site=2
  if(d.linked){radius=6.5;speed=.16}
  else{speed=.064;if(inside(a,a.path[1],2.5))a.hp--}
  break
 case 9:{
  site=2
  // The cab warms in real time beside a lit shelter. Stored heat belongs
  // to this load and dissipates even while stopped or changing hands.
  const lit=d.heat&&!d.towing&&inside(a,mark(s,0),5)
  if(s.series>=5){
   if(lit)a.warm=Math.min(80,(a.warm||0)+1)
   else if(a.warm)a.warm--
  }
  if(d.whiteout&&!d.towing){
   speed=.061
   if(!lit&&!(s.series>=5&&a.warm))a.hp--
  }
  break
 }
 }
 if(a.hp<=0||t-a.born>=820){
  broadcast(s,'fail',a.hp<=0?'Load lost on the route':'The driver stood down',site)
  if(s.series>=7&&m.theatre===6)d.returnTrip=!d.returnTrip
  m.cargo=null
 }else if(speed&&custody(s,a,radius,test)&&travelLine(a,speed)){
   award(s,a.p,1,'Delivery received',site)
   const [title,text]=[
    null,['Waterline','Mariam found a winding mark in the lift gate. The groove matches a cable from the hills in Zimbabwe.'],
    null,['Two tracks','Zebo checked the tyres against the fresh snow. Only the passengers remember passing the sentries.'],
    null,['Under the glare','Luz found fresh scorch marks on the underside of the load. Nothing shone from above.'],
    ['Toll book','Inês found a ferry ticket stamped beneath a wheel rut. Both crossings have the same departure time.'],
    null,['Crossed wires','Liv traced the guide cable into a junction with a third pair. The wire was warm.'],
    ['A coat at the far camp','Sol recognised the stitching from the shelter stores. The pocket held a lock key from Egypt.']
   ][m.theatre]
   finding(s,a.p,'delivery',title,text,site)
   if(s.series>=7&&m.theatre===6)d.returnTrip=!d.returnTrip
   m.cargo=null
 }
}
export function localTick(s){
 const m=s.campaign,t=s.tick
 if(![2,7].includes(m.theatre)&&t>=m.next&&!m.cargo)departure(s)
 switch(m.theatre){
 case 1:glider(s);break
 case 2:glaciers(s);return
 case 3:pass(s);break
 case 4:hoist(s);return
 case 5:mirrors(s);break
 case 6:tide(s);break
 case 7:archive(s);return
 case 8:fjord(s);break
 case 9:shelter(s);break
 }
 haul(s)
}

export function localView(s,p,v){
 const m=s.campaign,h=notes(s,p),d=m.state,t=s.tick,at=v.landmarks,a=m.cargo
 // d contains only signals announced by the local authority. Crew IDs, the
 // chosen transmitter, switches in preparation and travel remain private.
 Object.assign(v.state,d)
 const seen=actor=>actor&&actor.hp>0&&(actor.p===p||visible(s,p,actor.x,actor.y))
 const cargo=v.cargo[0]
 const onsite=(headline,detail,focus,due)=>Object.assign(v,{headline,detail,focus,due:Math.min(due||m.end,m.end)})
 const info=(...text)=>v.forecast.push(...text)
 const clockDue=a?a.born+820:m.next
 switch(m.theatre){
 case 1:
  if(seen(m.air))v.cargo.push(publicCargo(m.air))
  if(d.gliderUntil>t)onsite('Lift power cut','Block the towpath or bring anti-air under the glider. The lift starts when power returns.',2,d.gliderUntil)
  else onsite('Escort the barge','Station a patrol within six tiles of the barge. Follow either bank or bring a Landing Craft.',0,clockDue)
  info('The lift and the glider share one feeder. A downed glider still costs the full twenty seconds.')
  break
 case 2:{
  v.state.sweepUntil=h.scan==='sweep'?h.scanEnd:0
  v.state.coverUntil=h.scan==='cover'?h.scanEnd:0
  v.state.parallax=!!h.pair
  for(const c of m.crews)if(seen(c.drone))v.cargo.push(publicCargo(c.drone))
  const returning=!!a?.returning,reserved=d.pad==='reserve',ours=a?.p===p
  // The shared radio line in saved matches asks everyone for clearance.
  // Use only public flight status and whether this seat sent the pilot.
  // Edit the dispatch copy, never an old log or the simulated flight.
  for(const z of v.signals)if(z.type==='warn'){
   if(z.site===2)z.text=!a||z.tick<a.born?'Pema took off':
    ours?'Pema is airborne · keep the far pad clear':'Rival flight · contest the far pad'
   if(z.site===4)z.text=!returning||z.tick<a.born?'Pema turned back':
    !reserved?'Pema must divert · no return berth booked':
    ours?'Pema turned back · clear the return pad':'Rival flight · contest the return pad'
  }
  if(returning&&!reserved)onsite('No berth · hold departure',
   'Pema must divert. Keep infantry or an Engineer at departure. Choose “Leave room to return” next time to reserve a berth for one load.',0)
  else if(returning&&!ours)onsite('Contest the return pad',
   'A rival reserved a berth. Keep a ground unit on the pad at touchdown to force a diversion.',4)
  else if(returning)onsite('Keep the return pad empty',
   'Pema has a berth for one load. Even your own ground troops block the landing.',4)
  else if(d.pad&&!ours)onsite('Contest the far pad',reserved?
   'A rival reserved a berth. Block the far pad with a ground unit, then contest the return pad.':
   'A rival flew without a return berth. One ground unit on the far pad at touchdown forces a diversion.',2)
  else if(d.pad)onsite('Keep the far pad empty',reserved?
   'If the far pad closes, clear the return pad for one load.':
   'Keep the departure crew in place for a second load. A blocked far pad costs both loads.',2)
  else onsite('Meet Pema at departure','Post infantry or an Engineer. Guard a double load or leave a berth for one returning flight.',0,t<d.nextFlight?d.nextFlight:m.end)
  info(h.pair?'Parallax linked · twelve returns remain still.':'Two raised Parallax masts near the ice can separate the signals.',
   h.scanEnd>t?(h.scan==='sweep'?'Drone leaving the bend':'Drone watching the bend')+' · '+seconds(h.scanEnd-t):
    'The rescue drone can watch the bend or sweep the glacier for forty seconds. A basic patrol can guide it.')
  for(const i of [2,4]){
    const occupied=s.entities.some(e=>ground(e)&&inside(e,at[i])&&visible(s,p,e.x,e.y)&&
      (e.p===p||detected(s,p,e)))
    info(at[i].name+' · '+(!at[i].visible?'unseen':occupied?'traffic in sight':'no traffic seen'))
  }
  break
 }
 case 3:{
  if(seen(m.plough))v.cargo.push(publicCargo(m.plough))
  if(d.permit==='bypass')v.route=chart(s).bypass.map(xy)
  if(d.permit==='refused')onsite('Zebo withheld the permit','Take the longer bypass now or wait for the driver. Troops can still march.',0,m.refusal+140)
  else if(a)onsite(d.permit==='signed'?'Escort through the gallery':'Take the bypass','Guard the tractor within 4½ tiles. A rival can take over by driving off the escort.',d.permit==='signed'?1:3,clockDue)
  else onsite(d.ploughed?'Clear the turnaround':'Send an Engineer to the shed',d.ploughed?
   'Keep the turnaround clear. Zebo will sign only if the weather and gallery are safe.':
   'A crane frees the plough. Zebo may still refuse the crossing. Leave the road open or prepare a bypass.',0,clockDue)
  info((d.storm?'Storm clears':'Storm expected')+' at '+clock(t+(d.storm?580-phase(t):(330-phase(t)+900)%900)),
   d.ploughed?'Plough clear · a signature still needs open ground.':d.clearing?'Plough on the road · hostile troops can turn it back.':'Road uncleared · lend an Engineer.',
   d.closedUntil>t?'Gallery shut for '+seconds(d.closedUntil-t)+' · troops can march slowly.':d.tug?'The tug will speed the next bypass trip.':'Gallery open. Firing the inward guns closes it to civilian traffic.')
  break
 }
 case 4:{
  const end=d.direction===1?2:1
  if(m.revision===2){
   if(!a&&m.next>=m.end){
    onsite('Protect your Core','Tariro has closed the line. Only surviving commanders can win.',end,m.end)
    break
   }
   const dest=at[end].name.toLowerCase(),last=lastBrakeStart(m)
   const locked=a&&Math.max(t,d.brake)>last
   const due=a?.arrived?a.arrived+receiptTicks:locked?clockDue:a?last:m.next
   onsite((a?.arrived?'Hold the ':'Take the ')+dest,
    'Hold the receiving spur alone with ground fighters for 3s after arrival. '+
    (locked?'Tariro has locked this run.':a?'Start a turn by '+clock(last)+' at the brake house.':'Use the brake house to switch the next run.'),end,due)
   info(a?.arrived?'Skip at the '+dest+' · release at '+clock(due)+'.':(a?'Skip heading':'Next skip goes')+' to the '+dest+'.',
    locked?'Tariro left room for the crossing and a 16s stop.':ready(t,d.brake,'Brake locked')||'Brake available · a 4s turn restarts the hold at the other end.')
   break
  }
  onsite('Take the '+at[end].name.toLowerCase(),'Hold the receiving spur alone for three seconds after arrival. Reverse the line at the brake house.',end,clockDue)
  info('Skip travelling to '+at[end].name+'.',d.brake>t?'Brake locked for '+seconds(d.brake-t):'Brake available to either crew.')
  break
 }
 case 5:
  onsite(d.beam?'Exploit the glare':'Meet the salt crew',d.beam?
   'Every commander sees the opposite flank. A machine between the table and lane can catch the repairs.':
   'Hold the west service lane. A crew at the mirror table can direct repairs to either side.',d.beam?3-d.beam:1,d.beam?d.until:clockDue)
  info(d.beam?'Beam on '+at[d.beam].name+' · every machine can take 24 HP per second.':'No beam. The fitter can expose either flank for 24s.')
  break
 case 6:
  v.route=(d.raised?chart(s).road:chart(s).route).map(xy)
  if(s.series>=7&&d.returnTrip)v.route.reverse()
  if(d.switchAt)onsite('Clear the crossing','Move off the deck and out of the boat lane. The pilot cancels if the lift cannot move.',2,d.switchAt>t?d.switchAt:d.switchAt+120)
  else if(s.series>=7){
   const from=d.raised?(d.returnTrip?1:0):(d.returnTrip?4:3)
   onsite(d.raised?'Escort the lorry':'Escort the ferry',
    (d.raised?'Send ground troops to ':'Send a boat to ')+at[from].name+'. The next load starts at the opposite end.',from,clockDue)
  }else onsite(d.raised?'Escort armour north':'Escort the ferry',d.raised?
   'Keep a ground escort within 4½ tiles. Ships have to go around the island.':
   'Move a Landing Craft to the west buoy, or raise the road at the south winch.',d.raised?0:3,clockDue)
  info(d.raised?'Road open · the outer sea route stays navigable.':'Short channel open · land forces need transport to reach the north island.')
  break
 case 7:
  v.state.bearings=d.bearings.map(b=>({...b}))
  v.state.log=h.log||0
  v.state.reload=h.reload||2700
  if(m.revision===2){
   v.state.listen=listeningRadius
   v.state.cleared=!!h.log&&!!h.cleared
   v.objective='Broadcast a log for 1 point or take it beyond Nao’s ring to your Dock or Core for 2. Highest score at 15:00 wins.'
   if(h.log)onsite(v.state.cleared?'Deliver the log':'Clear Nao’s ring',
    'For 2 points, take vessel '+h.log+(v.state.cleared?'':' beyond the '+listeningRadius+'-tile ring, then')+
    ' within 4 tiles of your Dock or Core. Stop at sea to broadcast for 1.',v.state.cleared?1:0)
   else onsite('Bring a boat to the float','Stop a ship or Landing Craft in open water within 4½ tiles. Broadcast for 1 point or leave Nao’s '+listeningRadius+'-tile ring and deliver for 2.',0,t<v.state.reload?v.state.reload:m.end)
   info('A Dock inside the ring can take the log on your return. A Landing Craft can cross land to your Core.')
  }else if(h.log)onsite('Return silently or transmit','Bring vessel '+h.log+' within four tiles of your Dock or Core for two points, or stop at sea and broadcast for one.',1)
  else onsite('Bring a boat to the float','Send your Landing Craft to the archive. Stop in open water within 4½ tiles to take the log.',0,t<v.state.reload?v.state.reload:m.end)
  info('A transmission reveals one eighth of the compass. Move as soon as you send it.')
  for(const b of d.bearings)info('Seat '+(b.p+1)+' · '+['E','SE','S','SW','W','NW','N','NE'][(8+Math.round(b.angle/(Math.PI/4)))%8]+' of the buoy · '+seconds(b.until-t))
  break
 case 8:{
  const lane=pilotLane(s)
  const name=lane===chart(s).route?'East':lane===chart(s).approaches[0]?'West':'South'
  v.route=lane.map(xy)
  for(const [i,pt] of [[2,lane[2]],[3,lane[0]]]){
    Object.assign(at[i],xy(pt),{name:name+' '+at[i].name,visible:visible(s,p,pt.x,pt.y)})
  }
  onsite(d.linked?'Sail the lit fjord':'Post crews at both capes',d.linked?
   'Everyone sees the channel and sails faster. Move a keeper to break the guide.':
   'Send a Landing Craft to the '+name+' Sound. A crew at each cape can light a faster transit for any boat.',d.linked?3:0,clockDue)
  info(d.linked?'Guide lit · the navies all share live sight.':'Guide off · the pilot boat takes damage in the narrows.',
   'Only ships or a Landing Craft in the water can take custody. A keeper can leave the link to join a Landing Craft.')
  break
 }
 case 9:{
  const weatherAt=t+(d.whiteout?410-phase(t):(90-phase(t)+900)%900)
  onsite(d.towing?'Stay by the tractor':d.heat?'Keep the shelter lit':'Meet Sol at the shelter',d.towing?
   'Stay within five tiles of the moving heater to mend and keep your speed.':
   'Leave a crew inside for 60s of warmth or take 40s of fuel with the tractor.',d.towing?1:0,d.heat?t+d.heat:clockDue)
  if(s.series>=5&&!d.towing){
   // A disabled order must not reveal when a rival crosses the shelter
   // boundary. Mask only the projected reason. Fuel deliveries are public.
   if(!cargo&&t>=d.restock){
    const tow=v.actions.find(k=>k.action==='tow')
    if(tow)tow.reason='Wait for the tractor at the shelter'
   }
   if(d.heat)v.detail='The tractor stores up to 8s of warmth within five tiles of the shelter. Whiteout still slows it.'
   else if(t>=m.truce&&(d.whiteout||weatherAt-t<=180)){
    // The public weather clock and this crew's own radio are sufficient.
    // A hidden tractor or an unseen attacker must not change the warning.
    const interrupted=v.signals.some(q=>q.type==='fail'&&t-q.tick<60&&
      v.actions.some(k=>(k.action==='heat'||k.action==='tow')&&q.text===k.label+' interrupted'))
    v.headline=interrupted?'Work interrupted':d.whiteout?'Whiteout clears':'Whiteout starts'
    v.due=interrupted?0:weatherAt
    const fuel=t<d.restock?'Fuel in '+seconds(d.restock-t)+'.':'Tow for 40s or heat here for 60s.'
    v.detail=(d.whiteout?'Whiteout ends at ':'Whiteout at ')+clock(weatherAt)+'. A cold tractor loses 10 HP/s. '+
      fuel+' Stop a crew for 3s. A hit cancels work.'
   }
   if(cargo&&a.warm&&visible(s,p,a.x,a.y)){
    cargo.warm=a.warm
    const warming=d.heat&&inside(a,mark(s,0),5)
    const cab='Cab warmth · '+seconds(a.warm)+(warming?' stored':' left')
    v.detail=cab+'. '+v.detail
    info(cab+'. Heat protects the cab from cold damage. Crossfire can still hit it.')
   }
  }
  info((d.whiteout?'Whiteout clears':'Whiteout expected')+' at '+clock(weatherAt),
   d.heat?(d.towing?'On board':'In shelter')+' · '+seconds(d.heat)+' of fuel. Anyone within five tiles can mend.':'Heater dark · fuel available '+(t>=d.restock?'now':'in '+seconds(d.restock))+'.',
   'The camp is 21 tiles away. A cold tractor loses 10 HP per second during a whiteout. Take the southern return to avoid the trench.')
  break
 }
 }
 if(![2,7].includes(m.theatre)){
  if(!a&&m.next<m.end)info('Next load at '+clock(m.next)+'.')
  if(cargo&&(m.theatre!==4||m.revision!==2))info('Load · '+cargo.hp+' / '+cargo.maxHp+' · '+(cargo.p<0?'awaiting escort':cargo.p===p?'under your escort':'seat '+(cargo.p+1)+' escorting'))
  if(m.theatre!==4)info('Stay close and alone for 3s to take custody. An unescorted load stops. Crossfire breaks it.')
 }
}
