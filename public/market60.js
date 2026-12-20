// Ten real seconds of the match engine. Manual evacuation is a single
// ordinary order. The previous rule set receives it at exactly the same tick.
import {step} from './sim.js'
import {tenement60} from './tenement60.js'
import {$,btn,icon} from './ui.js'
import {tension} from './sound.js'

export function begin(series=11){
 const {s,p,opts,cam,block,crew,start}=tenement60(series)
 return {s,p,opts,cam,practice:{market:true,mount,block,start,ids:crew.map(u=>u.id),auto:0}}
}
const seconds=t=>(t/10).toFixed(1)+'s'
const orders=(s,r)=>r.at===s.tick-r.start?[{p:0,cmd:'unload',ids:[r.block.id]}]:[]
function report(s,r){
 const age=s.tick-r.start,b=r.block
 for(const e of s.events)if(e.type==='escape60'&&e.id===b.id)r.auto++
 if(b.hp<=0){
  r.fall??=age
  // A command queued after the last exit closed was never delivered.
  if(r.at>=age)r.at=undefined
 }
 if(age<100)return
 const alive=s.entities.flatMap(e=>[e.id,...(e.passengers||[]).map(u=>u.id)])
 r.score={alive:r.ids.filter(id=>alive.includes(id)).length,auto:r.auto,fall:r.fall,at:r.at}
}
export function play60(series=11,at){
 const {s,practice:r}=begin(series)
 r.at=at
 while(!r.score){step(s,orders(s,r));report(s,r)}
 return r.score
}
function mount(b,panel){
 const {s,practice:r}=b,block=r.block
 b.reviewPaused=true
 const board=document.createElement('section')
 board.id='market60'
 board.innerHTML=`<style>
 #game:has(#market60)>:not(#field,#market60){display:none!important}
 #game:has(#market60) #field{inset:0!important;width:100%!important;height:100%!important}
 #market60{position:absolute;inset:0;z-index:40;color:white;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;background:linear-gradient(#080e15ef,transparent 36%,transparent 62%,#060c12e6);padding:max(14px,env(safe-area-inset-top)) 12px max(18px,env(safe-area-inset-bottom));text-shadow:0 1px 4px #000}
 #market60 header{max-width:min(540px,100%);display:block}
 #market60 h2{font-size:clamp(23px,4vw,38px);margin:4px 0 6px}
 #market60 small{font:13px Code,monospace;letter-spacing:.16em;text-transform:uppercase;color:#ffdc96}
 #market60 p{font-size:16px;line-height:1.35;margin:0;text-wrap:balance}
 #market60 button{min-height:46px;justify-content:center;font-size:16px}
 #market60 .exit60{position:absolute;right:10px;top:max(10px,env(safe-area-inset-top));width:46px}
 #market60 footer{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;width:min(440px,100%);padding:10px;background:#0a121bea;border:1px solid #ffffff33;border-radius:10px}
 #market60 output{font:14px/1.4 Code,monospace;grid-column:1/-1}
 #market60 meter{display:block;width:100%;height:11px;grid-column:1/-1;accent-color:#ffc986}
 #market60 .step60{grid-column:1/-1;display:flex;justify-content:center;align-items:center;gap:8px;font:14px Code,monospace}
 #market60 .step60 button{flex:1;background:#141e28;color:white}
 #market60 .step60[hidden]{display:none}
 #market60 [data-go]{background:#223546;color:white}
 #market60 [data-out]:disabled{background:#212a32;color:#dae4ec;opacity:1}
 @media(max-height:460px){#market60{padding:5px 10px}#market60 small{display:none}#market60 h2{font-size:19px;margin:0}#market60 p{font-size:14px}#market60 footer{padding:6px;gap:4px}}
 </style>
 <button class="exit60" data-a="returnWar" aria-label="Leave drill">${icon('exit',18)}</button>
 <header><small>War room / 10s</small><h2>Market Street</h2>
 <p>Eight Rangers under shellfire. Order them out at any moment or let them find their own way.</p></header>
 <footer><output aria-live="off"></output><meter min="0" max="${block.maxHp}" aria-label="Block health"></meter>
 <button data-go>Start</button><button class="primary" data-out>Evacuate</button>
 <div class="step60">Advance<button data-jump="10">+1s</button><button data-jump="1">+0.1s</button></div></footer>`
 $('game').appendChild(board)
 const get=q=>board.querySelector(q),go=get('[data-go]'),out=get('[data-out]'),line=get('p'),health=get('meter')
 function frame(){
  if(b.done)return
  b.size()
  const t=get('header').getBoundingClientRect().bottom,f=get('footer').getBoundingClientRect().top
  b.cam.z=Math.min(2.5,(b.w-20)/(48*12.3),Math.max(.45,(f-t)/195))
  b.zoom(1)
  b.focus({x:35.2,y:33+(b.h-f-t)/(64*b.cam.z)},true)
 }
 const resize=new ResizeObserver(frame)
 resize.observe(board);resize.observe(get('header'));resize.observe(get('footer'))
 b.ctrl.signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
 function refresh(){
  const n=r.fall?0:block.passengers.length,age=s.tick-r.start
  health.value=Math.max(0,block.hp)
  get('output').textContent=seconds(age)+' · '+n+' inside · '+health.value+' HP'
  get('.step60').hidden=!b.reviewPaused||!!r.fall||r.at!=null
  const note=r.fall?'The block has fallen. Watch the survivors.':!n?'Everyone is out. The street is still under fire.':
   block.fall60?'Foundations failing. At most '+seconds(block.fall60.at-s.tick)+' left.':
   block.fracture60?'Roof lost. Evacuate before the next hits trap the squad.':'The first shells are coming in.'
  if(r.running&&note!==line.textContent)line.textContent=note
  if(!n||r.at!=null){
   out.disabled=true
   out.textContent=r.at!=null?'Sent · '+seconds(r.at):'Exit closed'
  }
 }
 function run(play){
  // A fast tap or keystroke can arrive between Advance and the next
  // animation frame. Consume the complete queued ticks before the order.
  b.acc=b.reviewPaused?Math.floor(b.acc):0
  r.running=true;b.reviewPaused=!play;b.speed=.8
  go.textContent=play?'Pause':'Resume'
  refresh()
 }
 go.onclick=()=>{if(!b.blocked)run(b.reviewPaused)}
 // Advance via the normal match update. Accumulate extra clicks arriving
 // between frames, and keep the battle clock stopped afterwards.
 const advance=ticks=>{
  if(!b.blocked&&b.reviewPaused&&!r.fall&&r.at==null){
   r.running=true;go.textContent='Resume'
   b.acc=Math.min(b.acc+ticks,100-(s.tick-r.start))
  }
 }
 for(const el of board.querySelectorAll('[data-jump]'))el.onclick=()=>advance(+el.dataset.jump)
 out.onclick=()=>{
  if(!b.blocked&&r.at==null&&!r.fall&&block.passengers.length){
   r.at=s.tick-r.start+(b.reviewPaused?Math.floor(b.acc):0)
   run(true)
   go.focus({preventScroll:true})
  }
 }
 window.addEventListener('keydown',e=>{
  if(b.blocked||['Escape','Tab'].includes(e.key))return
  e.stopImmediatePropagation()
  if(e.key===' '||e.key==='Enter'){
   e.preventDefault()
   if(!e.repeat)(board.contains(e.target)&&e.target.tagName==='BUTTON'?e.target:go).click()
  }else if(e.key==='ArrowRight')advance(e.shiftKey?10:1)
  else if(e.key.toLowerCase()==='x'&&!e.repeat)out.click()
 },{capture:true,signal:b.ctrl.signal})
 b.callbacks.beforeStep=(state,_,commands)=>commands.splice(0,commands.length,...orders(state,r))
 b.callbacks.afterStep=()=>{report(s,r);refresh()}
 b.callbacks.finishTrial=()=>{
  tension(0)
  const old=play60(10,r.at),hold=r.at==null?r.score:play60(11)
  const row=(label,q)=>'<p><b>'+label+'</b>　'+q.alive+' / 8 alive</p>'
  const decision=r.at==null?'No order':'Evacuate at '+seconds(r.at)
  const detail=r.at==null?'The crew tries to escape one at a time when the foundations fail. Try giving the order yourself.':
   'The previous rules received your order at the same instant. A clear exit can still lead into enemy fire.'
  panel(r.score.alive+' of 8 alive','Market Street / '+decision,`<p class="intro">Ten seconds after the first warning</p>
   ${row('6.0 · '+decision,r.score)}${row('5.9 · '+decision,old)}
   ${r.at==null?'':row('6.0 · No order',hold)}
   <p class="minor">${detail}</p>
   <div class="stack">${s.entities.some(u=>u.id===42&&u.hp>0)?btn('Follow Uma · Next 20 seconds','uma:street','play','primary'):''}
    ${btn('Try another timing','market','clock','primary')}${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`,'result',null)
 }
 refresh();frame()
}
