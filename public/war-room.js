// Solo journals are immutable inputs to these exercises. A trial owns its
// state, opponent memory, sight history and orders. No room receives a fork.
import {createGame,step,D,FACTIONS,maxHealth} from './sim.js'
import {fieldIssue} from './astra.js'
import {$,btn,clamp,mark,time} from './ui.js'

export function canRewind(tape){
 const r=tape?.rescue
 return !!(tape?.opts?.afterAction&&tape.opts.astra&&!tape.opts.takeover&&r?.personal&&
   r.seat===tape.p&&Number.isInteger(r.fall)&&r.fall<=tape.end&&r.tick===r.fall-450&&r.tick>=0)
}
export function journal(b){
 if(b.net||b.review||b.practice||!b.opts?.afterAction||!b.s.astra||b.opts.takeover||b.s.crossing)return
 // Hold six snapshots in RAM. At defeat keep just the last one before the
 // branch. An old save resumed 10s before defeat can fall back to the tape.
 const buffer=[]
 b.callbacks.beforeOrders=()=>{
  const {s,brains,explored,intel,me}=b
  if(me.dead||s.tick<2200||s.tick%100)return
  if(buffer.length===6)buffer.shift()
  buffer.push(structuredClone({s,brains,explored,intel}))
 }
 b.callbacks.afterStep=s=>{
  if(!b.me.dead||b.tape.rescue||s.tick<450)return
  const tick=s.tick-450
  b.tape.rescue={personal:true,seat:b.p,tick,fall:s.tick,credits:Math.floor(b.me.money),
   checkpoint:buffer.findLast(a=>a.s.tick<=tick)}
  buffer.length=0
 }
}
export function invitation(tape){
 if(!canRewind(tape))return ''
 const {credits,fall}=tape.rescue,f=tape.opts.players[tape.p].faction
 return `<section class="secondChance"><div>${mark(f,34)}<span>Resurrection Machine</span></div>
  <strong>Could you have saved ${FACTIONS[f].name}?</strong>
  <p>Your Core fell at ${time(fall)} with ${credits.toLocaleString('en-US')} credits left. Keep it standing for the last 45 seconds.</p>
  ${btn('Rewind to '+time(fall-450),'rewind','clock','primary')}</section>`
}
export async function restore(tape,revisit=()=>{},active=()=>true){
 if(!canRewind(tape))throw Error('No solo loss')
 const {p,opts,rescue:r}=tape
 const data=r.checkpoint?structuredClone(r.checkpoint):{s:tape.origin?structuredClone(tape.origin):createGame(opts),brains:[{},{},{}]}
 const {s}=data
 let start=performance.now()
 // Replay actual orders, including Rivals. Rebuild ONLY the local seat's
 // historical observations, never the omniscient replay camera.
 revisit(data,p,true)
 while(s.tick<r.tick&&!s.players[p].dead&&s.winner===null){
  step(s,structuredClone(tape.orders[s.tick]||[]))
  revisit(data,p,false)
  if(performance.now()-start>12){
   await new Promise(resolve=>setTimeout(resolve,0))
   if(!active())return
   start=performance.now()
  }
 }
 if(s.tick!==r.tick||s.players[p].dead||s.winner!==null)throw Error('Invalid branch point')
 return {...data,p,opts:structuredClone(opts),practice:{end:r.fall}}
}

// A staged position from the Shattered Isles crossing trials. The cell,
// operation, movement, fire, interception and splash all run in step().
export function drill(escort=false){
 const opts={map:3,astra:true,pioneer:true,seed:2089,players:[2,1,0].map(faction=>({faction,name:FACTIONS[faction].name,ai:false}))}
 const s=createGame(opts)
 s.entities=s.entities.filter(e=>e.type==='core'||e.type==='bridge'||e.type==='spire')
 s.tick=5500;s.geom++
 function place(p,type,x,y){
  const hp=maxHealth(s,p,type)
  const e={p,type,x,y,id:s.next++,hp,maxHp:hp,build:1,a:0,queue:[],progress:0,target:null,cd:0}
  if(D[type].building){e.repair=false;e.rally=null}
  else Object.assign(e,{walking:false,order:'guard',goal:null,anchor:{x,y}})
  s.entities.push(e)
  return e.id
 }
 // Keep the convoy out of range of the starting Core until it moves.
 const home=s.entities.find(e=>e.p===0&&e.type==='core'),site=s.sites[0]
 home.y=72
 place(0,'lift',44,51)
 place(0,'lab',home.x-3.5,home.y);place(0,'reactor',home.x+3.5,home.y)
 const crew=place(0,'engineer',site.x,site.y)
 const gun=place(0,'artillery',39,46)
 const convoy=[place(1,'tank',39.35,62.6),place(1,'tank',40.65,62.6)]
 const t=s.players[0].tech
 t.levels[0]=4;t.cell=300
 step(s)
 const {x,y}=s.entities.find(e=>e.type==='bridge'&&e.bridgeIndex===0)
 return {p:escort?1:0,s,opts,practice:{drill:true,escort,crew,gun,convoy,span:{x,y},end:s.tick+900}}
}
const entity=(s,id)=>s.entities.find(e=>e.id===id)
const tanks=(s,r)=>r.convoy.map(id=>entity(s,id)).filter(e=>e?.hp>0&&e.p===1)
const farBank=47.75
export function driveConvoy(s,r,turn){
 return tanks(s,r).map(e=>({cmd:'move',p:1,ids:[e.id],x:r.span.x+(e.id===r.convoy[0]?-.65:.65),y:turn?63.5:46}))
}
export function convoyOrder(s,r,orders){
 if(r.escort){
  if(!r.start)return
  if(s.tick===r.start)orders.push({cmd:'operate',branch:0,site:0,level:4,unit:r.crew,p:0})
  if(!r.shot&&s.windows.some(w=>w.p===0&&!w.spent[0])){
   orders.push({cmd:'salvo',mode:'late',id:r.gun,p:0,...r.span},...driveConvoy(s,r,false))
  }else if(r.shot&&s.tick===r.shot.at-39)orders.push({cmd:'move',ids:[r.gun],x:39,y:25,p:0})
  return
 }
 if(!r.drill||r.shot||!orders.some(o=>o.cmd==='salvo'&&o.mode==='late'&&o.id===r.gun))return
 for(const id of r.convoy){
  const e=entity(s,id)
  if(e)orders.push({cmd:'move',p:e.p,ids:[id],x:e.x,y:49})
 }
}
export function scoreTrial(s,r,p){
 if(r.drill){
  if(r.escort&&!r.start)return
  const gun=entity(s,r.gun)
  if(s.events.some(e=>e.type==='activation'&&e.p===p)){
   r.activated=true
   r.end=s.windows.find(w=>w.p===p).end
  }
  if(s.events.some(e=>e.type==='aborted'&&e.p===p))return {won:false,title:'Signal lost',story:'Keep the Engineer still for three seconds to open the field.'}
  const shot=s.salvos.find(a=>a.id===r.gun)
  if(shot&&!r.shot){
   r.shot={...shot}
   r.end=shot.at+(r.escort?100:9)
  }
  if(r.shot&&s.tick===r.shot.at-1)r.health=r.convoy.map(id=>entity(s,id)?.hp||0)
  if(r.shot&&s.tick===r.shot.at){
   const hit=s.events.find(e=>e.type==='salvoImpact'&&e.id===r.gun)
   const damage=r.health.reduce((v,h,i)=>v+h-(entity(s,r.convoy[i])?.hp||0),0)
   r.damage=hit&&!hit.intercepted?damage:0
   r.clear=!!gun&&Math.hypot(gun.x-r.shot.x,gun.y-r.shot.y)>D.artillery.range
  }
  if(r.escort){
   const survivors=tanks(s,r),through=survivors.filter(e=>e.y<=farBank).length
   const elapsed=r.shot?Math.max(0,(s.tick-r.shot.at+40)/10):0
   if(!r.shot&&s.tick-r.start>=40)return {won:false,title:'Convoy grounded',story:'The field could not open. Restart to try the crossing.'}
   if(s.tick<r.end&&s.winner===null&&survivors.length===2&&(!r.shot||s.tick<r.shot.at||through<2))return
   const won=through===2&&r.damage===0&&s.tick<=r.end
   const story=won?'Both Bastions cleared the bridge without taking a hit from the salvo. The mark stays where the gunner placed it.':
    r.damage?'The round struck your convoy. Turn back as the warning appears, then cross once the circle disappears.':
    'Both Bastions must reach the gold line. Cross as soon as the round lands.'
   return {won,title:won?'Convoy through':r.damage?'Caught in the blast':'Crossing missed',story,
    stat:through+'/2 across · '+survivors.length+' alive · '+(r.damage||0)+' hit points lost · '+elapsed.toFixed(1)+'s'}
  }
  if(s.tick<r.end&&s.winner===null)return
  const won=!!r.damage&&r.clear
  const story=!r.shot?'Open the field with the Engineer. You have eight seconds to mark the bridge.':
   !r.damage?'The convoy escaped. Aim at the gold cross on the bridge, ahead of the tanks.':
   !r.clear?'The salvo connected. Withdraw as soon as you mark the bridge to get the gun out of range.':
   'Your round landed four seconds after you fired. The Tempest was already out of range. An opponent who reads the warning can still turn back.'
  return {won,title:won?'Strike confirmed':r.damage?'Gun exposed':'Missed the crossing',story,stat:(r.damage||0)+' damage · '+(r.clear?'Gun clear':'Gun in range')}
 }
 const core=s.entities.find(e=>e.p===p&&e.type==='core'&&e.hp>0)
 if(core&&s.tick<r.end&&s.winner===null)return
 const won=!!core&&(s.tick>=r.end||s.winner===p)
 return {won,title:won?FACTIONS[s.players[p].faction].name+' survived':'Core lost',
  stat:core?Math.ceil(core.hp)+' HP · '+Math.floor(s.players[p].money)+' credits':time(s.tick)+' · '+((r.end-s.tick)/10).toFixed(1)+'s short',
  story:won?'In this history your Core held. The original recording is intact.':'Try starting repairs sooner. Flak covers the air, Sentries cover the ground and both need spare power.'}
}
export function setupTrial(b){
 const {s,p,practice:r}=b,game=$('game')
 const panel=document.createElement(r.drill?'button':'div')
 let brief
 panel.id='trialOrder'
 game.append(panel)
 const core=b.own().find(e=>e.type==='core')
 const crew=entity(s,r.crew),gun=entity(s,r.gun)
 const focus=point=>{
  b.cam.z=clamp(Math.min(b.w/(48*16),b.h/(32*19)),r.drill?.49:.76,1.15)
  b.focus(point);b.zoom(1)
 }
 const aim=()=>{
  b.select([gun]);focus(r.span);b.action('late')
 }
 if(r.drill){
  game.classList.add('drill')
  brief=document.createElement('section')
  brief.id='drillBrief'
  brief.innerHTML='<header>'+mark(s.players[p].faction,30)+'<strong>'+(r.escort?'Lead the convoy':'Late Salvo')+'</strong></header><ol>'+
   (r.escort?'<li>Start</li><li>Divert</li><li>Cross</li>':'<li>Activate</li><li>Mark</li><li>Withdraw</li>')+'</ol><p role="status"></p>'
  $('rail').append(brief)
  if(r.escort)return setupConvoy(b,panel,brief,focus)
  panel.onclick=()=>{
   if(b.blocked||b.done||b.mode==='build'||b.cameraMode)return
   if(r.shot){
    b.select([gun])
    if(b.send({cmd:'move',ids:[gun.id],x:39,y:38}))r.withdrawing=true
   }else if(r.activated)aim()
   else if(!b.me.tech.field){
    const why=fieldIssue(s,p,0,0,crew,4)
    if(why){b.error(why);return}
    b.select([crew]);focus(s.sites[0])
    b.send({cmd:'operate',branch:0,site:0,level:4,unit:crew.id})
   }
  }
  b.callbacks.beforeStep=(state,game,orders)=>convoyOrder(state,r,orders)
  b.callbacks.drawTrial=c=>{
   if(!r.activated||r.shot||!b.canInspect(r.span))return
   const z=b.cam.z
   c.save();c.translate(r.span.x*48,r.span.y*32);c.scale(1/z,1/z)
   c.beginPath();c.arc(0,0,19,0,2*Math.PI)
   for(let i=0;i<4;i++){c.moveTo(0,8);c.lineTo(0,25);c.rotate(Math.PI/2)}
   c.strokeStyle='#061014';c.lineWidth=5;c.stroke()
   c.strokeStyle='#ffd682';c.lineWidth=2.4;c.stroke();c.restore()
  }
 }
 b.callbacks.afterStep=()=>{
  const before=r.activated
  r.score=scoreTrial(s,r,p)
  if(!before&&r.activated)aim()
 }
 const prev=b.callbacks.onHUD
 b.callbacks.onHUD=(s,b)=>{
  prev?.(s,b)
  const secs=t=>Math.max(0,t/10).toFixed(1)+'s'
  const field=b.me.tech.field
  const msg=!r.drill?'Hold your Core · '+secs(r.end-s.tick):
   r.shot?(r.withdrawing?'Withdrawing':'3 / 3   Withdraw gun ›')+' · '+secs(r.shot.at-s.tick):
   r.activated?(b.mode==='late'?'2 / 3   Mark the gold cross':'Aim Late Salvo ›')+' · '+secs(r.end-s.tick):
   field?'Hold still · '+secs(30-field.work):'1 / 3   Activate site A ›'
  if(panel.textContent!==msg)panel.textContent=msg
  if(!brief)return
  const phase=r.shot?r.withdrawing?4:3:r.activated?2:field?1:0
  if(brief.dataset.phase===String(phase))return
  brief.dataset.phase=phase
  const stage=phase===0||phase===1?0:phase===2?1:2
  brief.querySelectorAll('li').forEach((el,i)=>el.classList.toggle('now',i===stage))
  brief.querySelector('p').textContent=[
   'Your Engineer is in the ancient ring. Choose Activate site A to use the charged cell.',
   'Stay still for three seconds. Taking a hit or moving interrupts the operation.',
   'The field lasts eight seconds. Aim at the bridge now, before the convoy reaches it.',
   'Choose Withdraw gun. Your shot will land even after the Tempest leaves range.',
   'Watch the bridge. The public warning gives the tanks four seconds to escape.'
  ][phase]
 }
 b.action('pace:0.5')
 b.select([r.drill?crew:core]);focus(r.drill?s.sites[0]:core)
}

// The player drives both tanks. The opposing gun and withdrawal are
// scripted orders. All movement, the warning, and damage run in step().
function setupConvoy(b,panel,brief,focus){
 const {s,p,practice:r}=b
 const span={x:r.span.x,y:r.span.y+1.8}
 const controls=()=>{
  if(b.blocked||b.done||r.score||b.cameraMode)return
  b.select(tanks(s,r))
  if(!r.start){r.start=s.tick;focus(span);return}
  if(!r.shot)return
  const turn=s.tick<r.shot.at&&!r.diverted
  for(const order of driveConvoy(s,r,turn))b.send(order)
  r.diverted=turn
  focus(span)
 }
 panel.onclick=controls
 b.callbacks.beforeStep=(state,game,orders)=>convoyOrder(state,r,orders)
 b.callbacks.afterStep=()=>{r.score=scoreTrial(s,r,p)}
 b.callbacks.drawTrial=c=>{
  const z=b.cam.z
  c.save();c.translate(r.span.x*48,farBank*32)
  c.beginPath();c.moveTo(-120,0);c.lineTo(120,0)
  c.strokeStyle='#0b1118';c.lineWidth=6/z;c.stroke()
  c.setLineDash([9/z,5/z]);c.strokeStyle='#ffd480';c.lineWidth=3/z;c.stroke();c.restore()
 }
 const prev=b.callbacks.onHUD
 b.callbacks.onHUD=(s,b)=>{
  prev?.(s,b)
  const phase=!r.start?0:!r.shot?1:s.tick>=r.shot.at?4:r.diverted?3:2
  const seconds=t=>(Math.max(0,t)/10).toFixed(1)+'s'
  const text=phase===0?'Start convoy ›':phase===1?'Get ready · '+seconds(r.start+30-s.tick):
   phase===4?'Cross now › · '+seconds(r.end-s.tick):(phase===2?'Turn back ›':'Cross early ›')+' · Impact in '+seconds(r.shot.at-s.tick)
  if(panel.textContent!==text)panel.textContent=text
  if(brief.dataset.phase===String(phase))return
  brief.dataset.phase=phase
  brief.querySelectorAll('li').forEach((el,i)=>el.classList.toggle('now',i===(phase<2?0:phase<4?1:2)))
  brief.querySelector('p').textContent=[
   'Start both tanks towards the bridge. Avoid the salvo and reach the gold line within 14 seconds of launch.',
   'The enemy is preparing a shot. When the circle appears, choose Turn back.',
   'Your route runs through the blast. Turn back before the circle closes.',
   'Both tanks are turning. Wait for the blast, then order them across.',
   'Choose Cross now. Get both tanks beyond the gold line before time runs out.'
  ][phase]
 }
 b.action('pace:0.5');b.select(tanks(s,r));focus(span);b.hud()
}
