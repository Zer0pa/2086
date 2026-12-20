import {setup61,pair61,caption61,subject61} from './chapters61.js'
// Replay directors read the replay only. Bookmarks live on the local tape.
// They can neither modify the order journal nor acquire a live enemy.
import {$} from './ui.js'
import {callSign86} from './legacy86.js'
const byId=(s,id)=>s.entities.find(e=>e.id===id)
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
export function mark59(b){
 const {s,tape,p}=b
 if(!tape||b.review||b.net||b.practice||s.series<10||!s.chronicle?.[p]||s.campaign?.format!=='standard')return
 // A shooting survivor or a fresh landing, then one consequence. No screen
 // popups and no recording of the positions of hidden firers.
 for(const e of s.events){
  if(e.p!==p)continue
  if(e.type==='saved57'){
   const id=s.chronicle[p].after58?.id
   if(!id)continue
   const m={id,tick:s.tick,x:e.x,y:e.y,actor:e.actor,material:e.material,hp:e.hp,shots:0}
   const watched=tape.watched59??=[]
   if(!watched.some(a=>a.id===id)&&watched.length<8)watched.push(m)
  }
  if(e.type==='fire'&&tape.watched59){
   const m=tape.watched59.find(a=>a.id===e.id)
   if(m&&s.tick>m.tick&&s.tick-m.tick<=1200){
    m.actor??=callSign86(s.chronicle[p],m.id)
    m.shots++
    if(!m.reply)m.reply=s.tick
    if(m.shots===1||m.shots===5||m.shots===20){
     const cards=tape.notes57??=[]
     const prev=cards.find(a=>a.key==='reply59')
     if(prev&&prev.shots>=m.shots)continue
     const delay=(s.tick-m.tick)/10
     const note={key:'reply59',kind:'reply59',tick:m.tick,x:m.x,y:m.y,id:m.id,actor:m.actor,shots:m.shots,reply:m.reply,
      title:'Return fire · '+m.hp+' HP',text:m.actor+' survived behind cover with '+m.hp+' HP. '+(m.shots===1?'The reply came '+delay.toFixed(1)+' seconds later.':m.shots+' shots followed in '+delay.toFixed(1)+' seconds.')}
     if(prev)Object.assign(prev,note)
     else{
      const i=cards.findIndex(n=>n.kind==='shelter'&&n.tick===m.tick&&s.chronicle[p].after58?.id===m.id)
      if(i>=0){cards[i].id=m.id;cards[i].reply=m.reply}
      if(i<0||m.shots>=5){
       if(i>=0){note.text=cards[i].text+' '+m.shots+' shots followed in '+delay.toFixed(1)+' seconds.';cards.splice(i,1,note)}
       else if(cards.length<10)cards.push(note)
       else {const j=cards.findIndex(n=>n.kind==='research');if(j>=0)cards.splice(j,1,note)}
      }
     }
    }
   }
  }
  if(e.type==='unloaded'&&e.unit==='lift'&&Number.isFinite(e.tx)){
   const u=s.entities.find(o=>o.p===p&&o.id!==e.id&&(o.x-e.tx)**2+(o.y-e.ty)**2<.04)
   if(u)tape.lastLand59={tick:s.tick,id:u.id,x:e.tx,y:e.ty,actor:callSign86(s.chronicle[p],u.id)}
  }
  if(e.type==='capture'&&e.unit==='spire'){
   const m=tape.lastLand59
   const point=byId(s,e.id)
   if(!m||s.tick-m.tick>150||!point||(point.x-m.x)**2+(point.y-m.y)**2>25)continue
   const cards=tape.notes57??=[]
   if(cards.length<10&&!cards.some(n=>n.kind==='land59'))cards.push({...m,key:'land59',kind:'land59',title:'The landing',
    text:m.actor+' landed near the Spire. It changed hands '+((s.tick-m.tick)/10).toFixed(1)+' seconds later.'})
  }
 }
}
export function setup59(b){
 const r=b.review
 if(!r||r.end<=0)return
 const panel=$('reviewControls')
 setup61(b)
 if(r.oren59||r.iltani60){
  panel.querySelector('strong').textContent=r.iltani60?'Iltani 16':'Oren 89'
  const seats=panel.querySelector('.reviewSeats')
  seats.classList.add('choice59')
  seats.innerHTML=r.iltani60?'<button data-c="plan59:0" aria-pressed="false">5.9</button><button data-c="plan59:1" aria-pressed="true">6.0</button>':'<button data-c="plan59:0" aria-pressed="true">No order</button><button data-c="plan59:1" aria-pressed="false">Move at +5s</button>'
  $('engagement').textContent='Next moment'
 }
 // Clean playback retains the actual field camera. Any tap restores controls.
 const clean=document.createElement('button')
 clean.id='clean59';clean.dataset.c='clean59'
 clean.textContent='Film view';clean.title='Hide controls. Tap or press H to restore.'
 panel.insertBefore(clean,$('take'))
 const clip=document.createElement('button')
 clip.id='export61';clip.textContent='Export clip';clip.type='button'
 clip.onclick=async()=>{
  if(b.done||b.scrubbing||b.seekTick!=null)return
  b.reviewPaused=true
  try{(await import('./capture61.js')).export61(b,clean59)}
  catch{b.callbacks.toast('Export unavailable. Check your connection.')}
 }
 panel.insertBefore(clip,$('take'))
 if(!r.history61&&!r.oren59&&!r.iltani60&&!r.landing58)return
 b.reviewPaused=true
 b.setBroadcast(!b.reduced)
 b.snap59=true;direct59(b,0,true)
}
export function clean59(b){
 b.clean59=!b.clean59
 $('game').classList.toggle('film59',b.clean59)
 if(b.clean59&&b.s.tick<b.review.end&&!b.scrubbing)b.reviewPaused=false
 b.size()
 b.snap59=true
}
export function branch59(b,k){
 const r=b.review
 if(!r.oren59&&!r.iltani60||k!=='0'&&k!=='1')return
 const target=b.seekTick??b.s.tick
 if(r.iltani60){
  const {opts,snapshot}=r.iltani60[+k]
  r.opts=opts
  r.origin=JSON.parse(snapshot)
  b.opts={...opts,frontier:!!r.origin.frontier}
 }else{
  r.move59=k==='1'
  r.orders=r.move59?{3458:[r.command59]}:{}
 }
 b.reviewPaused=true
 const origin=r.origin
 b.s=structuredClone(origin)
 b.checkpoints=new Map([[origin.tick,structuredClone(origin)]])
 b.seekTo(target)
 $('take').disabled=true
 for(const btn of document.querySelectorAll('.choice59 button'))btn.setAttribute('aria-pressed',String(btn.dataset.c==='plan59:'+k))
 b.nextHud=0;b.snap59=true
}
function aim(b,a,o,dt,snap,padding=1){
 const dx=o?o.x-a.x:0,dy=o?o.y-a.y:0
 const u=a.x+dx*.45,v=a.y+dy*.45-.28
 const z=clamp(Math.min(b.w/(Math.abs(dx)*48+185*padding),b.h/(Math.abs(dy)*32+205*padding)),.51,b.clean59?3.1:2.25)
 const k=snap?1:1-Math.exp(-dt*6),j=snap?1:1-Math.exp(-dt*3)
 b.cam.x+=(u-b.cam.x)*k;b.cam.y+=(v-b.cam.y)*k;b.cam.z+=(z-b.cam.z)*j
 b.camLimit()
}
function iltaniFocus(s){
 const c=s.chronicle[1]
 if(c.phase==='rescue'&&c.drone.phase==='inbound')return c.drone
 return byId(s,c.id)||c.drone.phase==='docked'&&c.drone||c
}
export function direct59(b,dt,force=false){
 const {s,review:r}=b,t=s.tick
 if(b.seekTick!=null&&b.seekTick!==t)return true
 const snap=b.snap59||force
 if(b.reduced&&!snap)return true
 b.snap59=false
 let actor,partner
 if(r.history61){
  ;[actor,partner]=pair61(b)
 }else if(r.iltani60){
  actor=iltaniFocus(s)
  const c=s.chronicle[1],u=byId(s,actor.target)
  if(c.phase==='rescue'&&c.drone.phase==='outbound')partner=c.drone
  else if(u&&Math.hypot(actor.x-u.x,actor.y-u.y)<7)partner=u
 }else if(r.oren59){
  const man=byId(s,89),mole=byId(s,92)
  if(t<3574||r.move59&&t<3913){
   actor=man
   partner=t<=3458?byId(s,166):t>=3574?mole:man?.target?byId(s,man.target):null
  }else if(t<4020){
   actor=mole||{x:11.354,y:38.3857}
   partner=man||{x:17.9,y:36.35}
  }else actor=man||{x:17.9,y:36.35}
  if(!actor)actor={x:29.1,y:46.5}
 }else if(r.landing58&&t<=9750){
  const spire=byId(s,23),lift=byId(s,355)
  const guard=t<9325?106:t<9575?290:139
  const u=byId(s,guard)
  actor=spire
  // Anticipate arrival from the actual remaining flight, then hold both
  // passenger and objective across the aircraft/ground hand-off.
  if(lift?.passengers?.length&&Math.hypot(lift.x-spire.x,lift.y-spire.y)<21)partner=lift
  else if(u&&Math.hypot(u.x-spire.x,u.y-spire.y)<7)partner=u
  else partner={x:spire.x+2,y:spire.y-2.6}
 }else if(b.clip57?.id&&t>=b.clip57.tick-100&&t<=b.clip57.tick+180){
  actor=byId(s,b.clip57.id)||b.clip57
  partner=byId(s,actor.target)
  if(partner&&Math.hypot(actor.x-partner.x,actor.y-partner.y)>11)partner=null
 }else return false
 if(!actor)return false
 aim(b,actor,partner,dt,snap,1.2)
 return true
}
export function caption59(b){
 const {s,review:r}=b,t=s.tick
 if(r.history61)return caption61(b)
 if(r.iltani60){
  const c=s.chronicle[1],u=byId(s,c.id)
  if(c.phase==='rescue')return c.drone.phase==='outbound'?'Iltani fell. The drone is moving in.':'Iltani fell. The drone carries the recording home.'
  if(!u)return 'Recording recovered · Reconstruction at the Core'
  if(c.id!==16)return 'Iltani returns · '+u.hp+' HP · Unit '+c.id
  if(t<3564)return 'Iltani · '+u.hp+' HP · Trading fire with an Atlas'
  if(t<3573)return 'First hit · 80 HP. The Atlas is still in range.'
  if(t<3582)return s.series===10?'47 HP · Iltani holds position.':'47 HP · Watch Iltani turn away before the next hit.'
  if(t===3582)return 'Iltani · 14 HP after the hit. Compare both versions at the same time.'
  if(s.series===10)return 'Iltani returns fire · '+u.hp+' HP'
  if(t<3628)return 'Iltani pulls away · '+u.hp+' HP'
  if(t<3635)return 'Iltani fires back · '+u.hp+' HP'
  return 'Iltani · '+u.hp+' HP · '+(t<3794?'Two shots after withdrawing.':'Pulling back again.')
 }
 if(r.oren59){
  const u=byId(s,89),plant=byId(s,92)
  const health=u?'Oren 89 · '+u.hp+' HP':'Oren 89 · fallen'
  if(t<=3410)return 'Oren 89 · 2 HP left. A crater absorbed 5 damage.'
  if(t<=3458)return 'Oren returned fire. '+(r.move59?'Move him west at 05:45.8.':'No order. He continues east.')
  if(t<3631)return health+' · '+(r.move59?'One move west.':'No intervention.')
  if(t<4000)return health+' · '+(plant?'Factory · '+plant.hp+' HP':'Factory destroyed')
  if(!u)return 'Oren fell. Compare both orders at the same time.'
  return health+' · holding the western flank'
 }
 if(r.landing58&&t<=9750){
  if(t<9166)return 'Foundry has no Spires. Uma 106 is aboard the Lift.'
  if(t<9225)return 'Uma 106 landed north of the Spire.'
  if(t<9450)return 'Foundry took the Spire.'
  if(t<9531)return 'Kestrel is closing in.'
  if(t<9646)return 'Kestrel retook the Spire. The Lift is coming back.'
  return t<9705?'A second soldier disembarks.':'Foundry reclaimed the Spire.'
 }
 return ''
}
// Mark a landing with a quiet, ground-registered bracket. Never draw in live play.
export function subject59(b,c){
 if(!b.broadcast||b.clean59||b.cameraMode)return
 const {s,review:r}=b,t=s.tick
 const id=r.history61?subject61(b):r.iltani60?s.chronicle[1].id:r.oren59?89:r.landing58?(t<9166?355:t<=9295?106:t>=9646&&t<=9750?139:0):b.clip57?.id
 const u=id&&byId(s,id)
 if(!u)return
 const z=b.cam.z,x=u.x*48,y=u.y*32+2
 c.save();c.strokeStyle='#ffe0a1';c.lineWidth=1.5/z
 c.beginPath();c.ellipse(x,y,13+3/z,6+1.5/z,0,.37,Math.PI-.37);c.stroke()
 c.beginPath();c.ellipse(x,y,13+3/z,6+1.5/z,0,Math.PI+.37,Math.PI*2-.37);c.stroke();c.restore()
}
