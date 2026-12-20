// One recorded opening, two possible losses. The drill owns a copy of the
// position. Every casualty, decision, recovery and capture comes from step.
import {D,createGame,step} from './sim.js'
import {$,clamp,esc} from './ui.js'

const ring={x:60,y:75}
const within=(e,o,r)=>(e.x-o.x)**2+(e.y-o.y)**2<=r*r
const team=(s,r)=>s.entities.filter(e=>e.p===0&&e.hp>0&&!e.embarked&&r.ids.includes(e.id))
const landed=(s,r)=>team(s,r).filter(e=>within(e,ring,4.5))
const recall=(s,r)=>({cmd:'move',ids:team(s,r).map(u=>u.id),...ring})
const air=(s,r)=>s.entities.find(u=>u.p===0&&u.id===r.air&&u.hp>0)
let position
export async function rearGuard(valid=()=>true){
 if(!position){
  const opts={map:9,players:[0,1,2].map(faction=>({faction,ai:false})),series:3,truce:900,seed:171226}
  const s=createGame(opts)
  const orders=opts.players.map(({faction:p})=>({cmd:'attackMove',p,x:60,y:60,
   ids:s.entities.filter(e=>e.p===p&&D[e.type].speed&&D[e.type].damage&&
    (!D[e.type].domain||D[e.type].domain==='amphibious')).map(e=>e.id)}))
  let stamp=performance.now()
  while(s.tick<870){
   step(s,s.tick===640?orders:[])
   if(performance.now()-stamp>12){
    await new Promise(resolve=>setTimeout(resolve,0))
    if(!valid())return
    stamp=performance.now()
   }
  }
  const ids=orders[0].ids,air=s.entities.find(e=>e.p===0&&e.type==='shrike').id
  const spire=s.entities.find(e=>e.type==='spire'&&within(e,ring,.2)).id
  position=JSON.stringify({p:0,s,opts,practice:{rear:true,ids,air,spire,start:s.tick,end:s.tick+360}})
 }
 return JSON.parse(position)
}
const reasons={withdraw:'Break contact',screen:'Shield a teammate',cover:'Get behind cover',rejoin:'Rejoin the line',rescue:'Protect the recording',evade:'Escape a salvo'}
export function result86(s,r){
 const h=s.chronicle[0],back=landed(s,r),held=s.entities.some(e=>e.id===r.spire&&e.p===0)
 const safe=h.phase==='archived'||h.phase==='reconstruction'||h.phase==='active'&&back.some(e=>e.id===h.id)
 const won=held&&back.length>=2&&safe
 if(s.tick<r.end&&s.winner===null&&(!won||s.tick<r.start+170))return
 // Only ask about a named response that was actually shown on this device.
 // This is practice UI state and has no influence on the simulation.
 const calls=r.calls||[]
 const record=h.history.filter(e=>{
  if(e.tick<r.start||!e.actor||!Object.hasOwn(reasons,e.kind))return false
  const first=calls.find(v=>v.id===e.id)
  return first?.tick===e.tick&&first.kind===e.kind
 })
 const single=record.filter(e=>calls.filter(v=>v.id===e.id).length===1)
 const pick=rows=>rows.find(e=>e.kind==='screen'||e.kind==='rescue')||rows.find(e=>e.why)
 const key=pick(single)||pick(record)
 const account=h.phase==='active'?(safe?'Iltani made it out with the squad.':'Iltani is still in the field.'):
  safe?'Iltani fell. Her recording made it home.':'Iltani fell. '+(h.phase==='lost'?'Her recording was lost.':'Her recording has yet to reach the Core.')
 const score={won,title:won?'The rear guard is home':!held?'South Spire unsecured':back.length<2?'The line broke':'One still missing',
  story:account,stat:back.length+' / '+r.ids.length+' back at the Spire · '+(held?'Secured':'Unsecured')}
 if(key){
  const answers=[key.kind,...Object.keys(reasons).filter(k=>k!==key.kind).slice(0,2)]
  const slot=(key.id+key.tick)%3
  answers[0]=answers[slot];answers[slot]=key.kind
  score.question={actor:key.actor,place:calls.find(v=>v.id===key.id).place,why:key.why||reasons[key.kind],correct:slot,
   outcome:back.some(e=>e.id===key.id)?'Reached South Spire.':h.history.some(e=>e.kind==='loss'&&e.id===key.id&&e.tick>=key.tick)?'Lost in the fighting.':'',answers:answers.map(k=>reasons[k])}
 }
 return score
}

export function rearCard(score,btn){
 const q=score.question
 return `<p class="intro">${esc(score.story)}</p><h3>${esc(score.stat)}</h3>
 ${q?`<section class="bridgeDrill" id="readField"><h3>${esc(q.actor)} · ${esc(q.place)}</h3>
 <p>What was ${esc(q.actor)} trying to do on their first radio call?</p><div class="stack">${q.answers.map((v,i)=>btn(v,'recall:'+i)).join('')}</div></section>`:''}
 <div class="stack">${btn('Try another order','rear','clock','primary')}${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`
}
export function recallAnswer(b,v,tally){
 const el=$('readField'),q=b?.practice?.score?.question
 if(!q||!el||q.answered||!['0','1','2'].includes(v))return
 q.answered=true
 const understood=+v===q.correct
 tally(understood?'readRight':'readMiss')
 el.setAttribute('aria-live','polite')
 el.innerHTML=`<h3>${understood?'You saw it':'On the field'} · ${esc(q.actor)}</h3><p>${esc(q.answers[q.correct])}</p><p>${esc(q.why)}. ${esc(q.outcome)}</p>`
}

export function setupRear(b){
 const {s,practice:r}=b,h=s.chronicle[0]
 const panel=document.createElement('button')
 panel.id='trialOrder';panel.className='signalOrder86';panel.type='button'
 $('game').append(panel)
 b.cam.z=clamp(Math.min(b.w/(48*15),b.h/(32*25)),.46,.95)
 b.focus({x:60,y:64});b.zoom(1)
 const unit=s.entities.find(e=>e.id===h.id)
 if(unit)b.select([unit])
 const needsWing=()=>h.phase==='rescue'&&h.drone.phase==='outbound'&&!r.airSent&&air(s,r)
 function update(){
  const left=Math.max(0,Math.ceil((r.end-s.tick)/10))
  const count=landed(s,r).length
  const call=!r.called&&team(s,r).length>0
  panel.disabled=!call&&!needsWing()
  const text=(call?'Recall squad to South Spire ›':needsWing()?'Send Shrike to the recording ›':
   count+' at South Spire · '+(h.phase==='active'?'Iltani alive':h.phase==='lost'?'Recording lost':h.phase==='archived'?'Recording safe':'Drone in flight'))+' · '+left+'s'
  if(panel.textContent!==text)panel.textContent=text
 }
 panel.onclick=()=>{
  if(b.blocked||r.score)return
  if(!r.called&&team(s,r).length){
   if(b.send(recall(s,r))){r.called=true;b.focus({x:60,y:67})}
  }else if(needsWing()){
   if(b.send({cmd:'move',ids:[r.air],x:h.x,y:h.y}))r.airSent=true
  }
  update()
 }
 b.callbacks.afterStep=()=>{r.score=result86(s,r)}
 const hud=b.callbacks.onHUD
 b.callbacks.onHUD=(state,game)=>{hud?.(state,game);update()}
 update()
}
