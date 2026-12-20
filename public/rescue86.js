// Last Signal opens at the instant a shell has taken the crossing.
// Only the starting position is staged. Pickup, AA, flight, resource
// checks and return to duty are the same rules as any skirmish.
import {createGame,FACTIONS,maxHealth} from './sim.js'
import {status86} from './legacy86.js'
import {$,clamp} from './ui.js'
export function lastSignal(){
 const opts={map:3,legacy86:true,astra:true,pioneer:true,seed:2086,players:[0,1,2].map(faction=>({faction,name:FACTIONS[faction].name,ai:false}))}
 const s=createGame(opts)
 const start=s.tick=3600
 const leader=s.chronicle[0],person=s.entities.find(e=>e.id===leader.id)
 const escort=s.entities.find(e=>!e.p&&e.type==='buggy')
 const at={x:40,y:59.8}
 const place=(p,type,x,y)=>{
   const hp=maxHealth(s,p,type)
   s.entities.push({id:s.next++,p,type,x,y,hp,maxHp:hp,build:1,repair:false,a:0,rally:null,queue:[],progress:0,cd:0,target:null})
 }
 place(0,'lab',36.6,64.5)
 place(1,'flak',43,58.5)
 s.geom++
 s.players[0].tech.levels[0]=3
 s.sites[0].seen|=1
 s.entities.find(e=>e.type==='bridge'&&e.bridgeIndex===0).hp=0
 Object.assign(person,{x:40,y:56.5,hp:0})
 Object.assign(leader.drone,{x:39,y:62})
 return {opts,p:0,s,practice:{signal:true,escortId:escort.id,at,start,end:start+490}}
}
export function outcome86(s,r){
 const h=s.chronicle[0]
 if(h.returned&&s.tick<h.restoredAt+32)return
 if(!h.returned&&h.phase!=='lost'&&s.tick<r.end&&s.winner===null)return
 const won=h.returned
 return {won,title:won?'Iltani returns':'Signal lost',
   story:won?'Your escort covered the drone while it copied Iltani’s memories. The Mesopotamian archive restored her at the Core. A second death is permanent.':
   h.phase==='lost'?'Flak denied the pickup. Move the Skimmer inside the gold ring and stay there while the drone copies the recording.':'The archive needs a powered Research Centre and one free unit slot.',
   stat:won?'Officer restored · '+((s.tick-r.start)/10).toFixed(1)+'s':'One recording · 12 seconds'}
}
export function setupSignal(b){
 const {s,practice:r}=b,h=s.chronicle[0]
 const panel=document.createElement('button')
 panel.id='trialOrder';panel.className='signalOrder86';panel.type='button'
 $('game').append(panel)
 b.cam.z=clamp(Math.min(b.w/(48*14),b.h/(32*26)),.46,1.05)
 b.focus({x:40,y:61});b.zoom(1)
 const escort=b.own().find(e=>e.id===r.escortId)
 b.select([escort])
 function send(){
   if(b.blocked||h.phase!=='rescue'||h.drone.phase!=='outbound')return
   const unit=b.own().find(e=>e.id===r.escortId)
   if(unit&&b.send({cmd:'move',ids:[unit.id],...r.at}))r.sent=true
 }
 panel.onclick=send
 function update(){
   const copy=h.phase==='rescue'&&h.drone.phase==='outbound'
   panel.disabled=!copy||!!r.sent
   if(copy&&r.sent&&h.drone.contested&&escort.order!=='move')r.sent=false
   const text=copy&&!r.sent?'Send Skimmer to cover the drone · '+Math.max(0,Math.ceil((h.drone.deadline-s.tick)/10))+'s ›':
    h.returned?'Iltani restored · Back in command':h.phase==='active'?'Last Signal · Bridge down':status86(s,0)
   if(panel.textContent!==text)panel.textContent=text
 }
 update()
 b.callbacks.onHUD=update
 b.callbacks.drawTrial=c=>{
   if(h.phase!=='rescue'||h.drone.phase!=='outbound')return
   c.save();c.translate(r.at.x*48,r.at.y*32);c.scale(1/b.cam.z,1/b.cam.z)
   c.beginPath();c.arc(0,0,21,0,Math.PI*2);c.strokeStyle='#0b1418';c.lineWidth=6;c.stroke()
   c.strokeStyle='#ffd581';c.lineWidth=2;c.stroke();c.restore()
 }
 b.callbacks.afterStep=()=>{
   if(h.returned&&s.tick===h.restoredAt){
     const unit=s.entities.find(e=>e.id===h.id)
     if(unit){b.select([unit]);b.focus(unit)}
   }
   r.score=outcome86(s,r)
   if(h.drone.phase==='inbound'&&!r.tracked){r.tracked=true;b.focus({x:40,y:64})}
 }
}
