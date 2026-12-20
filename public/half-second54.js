// The pinned game and this view load together on the first request for Egypt.
// A trial owns its world, command queue and clock. It never opens a user save.
import {D} from './sim.js'
import {callSign86,READ86} from './legacy86.js'
import {tension} from './sound.js'
import {$,esc,btn,icon} from './ui.js'

const zola=174,anya=172,crew=[zola,anya]
const percent=ticks=>Math.floor(100*ticks/READ86)+'%'
const original=percent(15)

export function exercise(egypt,watch=false){
 const first=egypt.origin.tick
 const s=structuredClone(egypt.origin),p=egypt.p,h=s.chronicle[p]
 const old=egypt.orders[first+3]?.find(o=>o.p===p&&o.cmd==='move'&&o.ids.includes(zola))
 if(!old||s.series!==4||h.phase!=='rescue'||h.returned||h.drone.deadline!==first+120||
    s.players.some(v=>v.ai)||!crew.every(id=>s.entities.some(u=>u.id===id&&u.p===p&&u.hp>0&&!u.embarked&&D[u.type].damage)))
  throw Error('Invalid Egypt position')
 return {p,s,opts:structuredClone(egypt.opts),practice:{half:true,mount,watch,first,egypt,old,end:h.drone.deadline}}
}

export function sendCrew({egypt},id){
 if(!crew.includes(id))return
 const h=egypt.origin.chronicle[egypt.p]
 return {cmd:'move',p:egypt.p,ids:[id],x:h.x,y:h.y}
}

// Suppress later commands for the chosen unit only. Attacks targeting that
// unit and orders to the rest of a mixed group still apply. Without a choice,
// even the original friendly Move three ticks into the scene must run.
export function originalOrders({egypt,first},tick,order){
 const list=structuredClone(egypt.orders[tick]||[])
 if(!order)return list
 const id=order.ids[0]
 const kept=list.flatMap(o=>{
  if(o.p!==egypt.p)return [o]
  if(o.id===id||o.unit===id)return []
  if(!o.ids?.includes(id))return [o]
  const ids=o.ids.filter(k=>k!==id)
  return ids.length?[{...o,ids}]:[]
 })
 if(tick===first)kept.push(order)
 return kept
}

const event=(h,r,kind,id)=>h.history.find(e=>e.kind===kind&&e.tick>r.first&&(id==null||e.id===id))
export function result(s,r){
 const p=r.egypt.p
 if(s.tick<r.end&&s.winner===null&&!s.players[p].dead)return
 const h=s.chronicle[p],read=h.drone.read
 const recovered=event(h,r,'recovered'),credit=recovered?.protection
 const selected=r.order?.ids[0],lost=id=>event(h,r,'loss',id)
 const title=!selected?'Original battle':recovered?'Recording secured':'Signal lost'
 let text=recovered?'The drone finished the copy.':'The recording expired at '+percent(read)+'.'
 let note='This exercise leaves your matches and saves unchanged.'
 if(!selected){
  if(event(h,r,'withdraw',zola))text='Zola 174 stopped near the edge and withdrew under fire. '+text
  if(crew.every(lost))note='Zola and Anya both fell in the original battle.'
 }else{
  const id=credit?.id||selected,loss=lost(id)
  const name=callSign86(h,id),short=name.split(' ')[0]
  if(credit){
   text=(credit.id===selected?'On your order, ':'')+credit.actor+' held the ring for '+credit.ticks/10+'s to protect '+h.name+'’s recording.'
   if(loss)text+=' The copy finished '+Math.abs(loss.tick-recovered.tick)/10+'s '+(loss.tick>=recovered.tick?'before':'after')+' '+short+' fell.'
   if(event(h,r,'archived'))text+=' The drone reached the Core.'
   if(event(h,r,'reconstruction'))text+=' Reconstruction began.'
  }else if(loss)text='You sent '+name+' to guard '+h.name+'’s recording. '+name+' fell '+(loss.tick-r.first)/10+'s after the order. '+text
  // Both candidates died in the original battle. The new order can save
  // Naram's recording without changing that earlier outcome for the crew.
  note=(loss&&crew.includes(id)?short+' also fell in the original battle. ':'')+'The original copy stopped at '+original+'.'
 }
 return {title,text,note,read,actor:credit?.actor}
}

// A portrait phone needs the approach below the marker. On wide screens
// the two controls share a column to its right. Respect the normal fog zoom.
function frame(b,board,units){
 const h=b.s.chronicle[b.p]
 const left=Math.min(h.x-5,...units.map(u=>u.x)),right=Math.max(h.x+5,...units.map(u=>u.x))
 const north=h.y-5,south=Math.max(h.y+5,...units.map(u=>u.y))
 let width,height
 const fit=()=>{
  if(b.done)return
  b.size()
  // Keep the old destination and the pickup fixed under the eye when
  // the choices give way to progress. Refit on actual rotation or resize.
  if(b.practice.started&&width===b.w&&height===b.h)return
  width=b.w;height=b.h
  const head=board.firstElementChild.getBoundingClientRect(),foot=board.lastElementChild.getBoundingClientRect()
  const side=head.left>b.w/2
  const w=side?head.left:b.w,y1=side?0:head.bottom+6,y2=side?b.h:foot.top-6
  b.cam.z=Math.min(1.05,(w-42)/(48*(right-left)),(y2-y1-36)/(32*(south-north)))
  b.zoom(1)
  const middle=Math.min((y1+y2)/2,y2-17-(south-north)*16*b.cam.z)
  b.focus({x:(left+right)/2+(b.w-w)/(96*b.cam.z),y:(north+south)/2+(b.h/2-middle)/(32*b.cam.z)},true)
 }
 fit()
 const size=new ResizeObserver(fit)
 size.observe(board);size.observe(board.firstElementChild);size.observe(board.lastElementChild)
 b.ctrl.signal.addEventListener('abort',()=>size.disconnect(),{once:true})
}

function draw(b,r,units,c){
 // The cross marks the actual old destination, not the pickup or impact.
 if(!r.started||!r.choice&&b.s.tick<r.first+45){
  c.save();c.translate(48*r.old.x,32*r.old.y);c.scale(1/b.cam.z,1/b.cam.z)
  c.beginPath();c.moveTo(-6,-6);c.lineTo(6,6);c.moveTo(-6,6);c.lineTo(6,-6)
  c.strokeStyle='#061015';c.lineWidth=5;c.stroke()
  c.strokeStyle='#ffdda2';c.lineWidth=2.5;c.stroke();c.restore()
 }
 if(!r.started){
  const h=b.s.chronicle[b.p]
  c.save();c.translate(48*h.x,32*h.y);c.scale(1/b.cam.z,1/b.cam.z)
  c.beginPath();c.arc(0,0,8,0,2*Math.PI)
  c.fillStyle='#071517';c.fill();c.lineWidth=2;c.strokeStyle='#a8f6ec';c.stroke()
  c.beginPath();c.arc(0,0,3,0,2*Math.PI);c.fillStyle='#a8f6ec';c.fill();c.restore()
 }
 if(!r.started)units.forEach((u,i)=>{
  c.save();c.translate(48*u.x,32*u.y);c.scale(1/b.cam.z,1/b.cam.z);c.translate(0,-20)
  c.fillStyle='#f5d190';c.strokeStyle='#141714';c.lineWidth=2
  c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#100e0a';c.textAlign='center';c.font='bold 14px Code,monospace';c.fillText('AB'[i],0,5);c.restore()
 })
}
function progress(s,r,h){
 const d=h.drone,credit=event(h,r,'recovered')?.protection
 const line=event(h,r,'archived')?'Recording at the Core':d.phase==='inbound'?'Recording secured':
  d.x!==h.x||d.y!==h.y?'Drone approaching':
  (d.contested?'Signal blocked · ':'Copy · ')+percent(d.read)
 const when=(r.choice?'Practice':'Original')+' · '+Math.ceil((r.end-s.tick)/10)+'s left'
 if($('when54').textContent!==when)$('when54').textContent=when
 if($('copy54').textContent!==line)$('copy54').textContent=line
 let who
 if(credit)who=event(h,r,'loss',credit.id)?credit.actor+' fell after the copy.':credit.actor+' covered the copy.'
 else if(r.choice===anya&&event(h,r,'loss',anya))who='Anya 172 fell.'
 else if(event(h,r,'loss',zola))who='Zola 174 fell.'
 else if(event(h,r,'withdraw',zola))who=d.contested&&d.read?'Zola left the ring.':'Outgunned · Zola withdrawing'
 if(who&&$('who54').textContent!==who)$('who54').textContent=who
}
function mount(b,panel){
 const {p,s,practice:r}=b,h=s.chronicle[p],units=crew.map(id=>s.entities.find(u=>u.p===p&&u.id===id))
 b.reviewPaused=true
 const board=document.createElement('section'),css=document.createElement('style')
 board.id='half54'
 css.textContent=style
 document.head.appendChild(css)
 b.ctrl.signal.addEventListener('abort',()=>css.remove(),{once:true})
 board.innerHTML=`<header><div id="when54">Egypt · Paused · 12s</div>
  <strong>The Missing Half-Second</strong>
  <button data-a="returnWar" aria-label="Leave practice">${icon('exit',18)}</button>
  <p>Outgunned, Zola 174 left the ring with 0.5s of Naram’s recording still to copy.</p></header>
  <section id="pick54"><p><span>× Original order</span> · <span>◉ Drone pickup</span><br>Send one unit to cover the pickup for 2s.</p>
  ${units.map((u,i)=>`<button data-crew54="${u.id}"><b>${'AB'[i]}</b>${esc(callSign86(h,u.id))}<small>${esc(D[u.type].name)}</small></button>`).join('')}
  <button data-crew54="0">${icon('play',15)}Watch original · ${original}</button></section>`
 $('game').appendChild(board)
 frame(b,board,units)
 b.callbacks.drawTrial=c=>draw(b,r,units,c)

 // This is a single decision. Keep keyboard access to the choices and
 // pause menu without allowing hidden battle hotkeys to move the camera.
 window.addEventListener('keydown',e=>{
  if(!b.blocked&&!['Escape','p','P','Tab','Enter'].includes(e.key))e.stopImmediatePropagation()
 },{capture:true,signal:b.ctrl.signal})
 const start=id=>{
  if(r.started||b.blocked||id&&!b.send(sendCrew(r,id)))return
  r.choice=id;r.started=true
  board.firstElementChild.classList.add('running54')
  const pause=board.querySelector('header button')
  pause.removeAttribute('data-a')
  pause.setAttribute('aria-label','Pause practice')
  pause.innerHTML=icon('pause',18)
  pause.onclick=()=>{if(!b.blocked)b.pause()}
  $('pick54').innerHTML='<output id="copy54" aria-live="off">Drone approaching</output><p id="who54">'+(id?esc(callSign86(h,id))+' sent to the centre.':'Original orders')+'</p>'
  b.acc=0;b.reviewPaused=false
 }
 $('pick54').onclick=e=>{
  const option=e.target.closest('[data-crew54]')
  if(option)start(+option.dataset.crew54)
 }
 b.callbacks.beforeStep=(state,game,commands)=>{
  if(state.tick===r.first&&r.choice)r.order=commands.find(o=>o.p===p&&o.cmd==='move'&&o.ids?.[0]===r.choice)
  commands.splice(0,commands.length,...originalOrders(r,state.tick,r.order))
 }
 b.callbacks.afterStep=()=>{
  progress(s,r,h)
  r.score=result(s,r)
 }
 b.callbacks.finishTrial=()=>{
  const q=r.score
  tension(0)
  panel(q.title,'The Missing Half-Second  /  Egypt',`<p class="intro">${esc(q.text)}</p>
   <p class="minor">${esc(q.note)}</p><div class="stack">
   ${btn('Try another order','half','clock','primary')}${r.choice?btn('Watch original','half:watch','play'):''}
   ${btn('War room','returnWar','book')}</div>`,'result',null)
 }
 if(r.watch)start(0)
}

// Styles arrive and leave with the exercise. No extra sheet on the menu path.
const style=`
 #game:has(#half54)>:not(#field,#half54){display:none!important}
 #game:has(#half54) #field{inset:0!important;width:100%!important;height:100%!important}
 #half54{position:absolute;z-index:40;inset:0;display:flex;align-items:center;justify-content:space-between;flex-direction:column;padding:max(12px,env(safe-area-inset-top)) 10px max(12px,env(safe-area-inset-bottom));background:linear-gradient(#0612178c,transparent 28%,transparent 64%,#040a0da8);pointer-events:all}
 #half54 header,#half54 section{display:grid;align-items:center;width:min(100%,410px);padding:12px 14px;border:1px solid #6f888c75;background:#091317fa;box-shadow:0 5px 28px #02070655;text-align:left;gap:6px}
 #half54 header{border-left:3px solid #efc47f;grid-template-columns:1fr auto;column-gap:10px}
 #half54 header div{font:12px/1.35 Code,monospace;color:#f6ca8a;letter-spacing:.05em;text-transform:uppercase}
 #half54 header strong{font:22px/1.05 Bar,sans-serif;color:#faf6eb;letter-spacing:.03em;text-transform:uppercase}
 #half54 header button{grid-column:2;grid-row:1/span 2;min-height:44px;width:44px;padding:0;justify-content:center}
 #half54 p{margin:0;color:#d6e2df;font:14px/1.37 Ink,sans-serif}
 #half54 p span{color:#ffdda2;white-space:nowrap}
 #half54 p span+span{color:#a8f6ec}
 #modal.result:has([data-a=half]) .stack button{min-height:44px}
 #half54 section button{display:flex;gap:9px;width:100%;justify-content:start;padding:7px 10px;min-height:46px;font:14px Ink,sans-serif;text-transform:none;letter-spacing:0;color:#fff7e5;border:1px solid #ecc98977;background:#32291c}
 #half54 section button small{margin-left:auto;color:#f9d8a4;font:13px Ink,sans-serif}
 #half54 section button b{display:grid;place-items:center;background:#f5d190;color:#241a10;border-radius:50%;width:22px;height:22px;font:14px Code,monospace}
 #half54 section button:last-child{color:#c4e2e5;border-color:#7da3ad66;background:#101e24;justify-content:center}
 #half54 section button:focus-visible,#half54 section button:hover{border-color:#ecf2e8;background:#2e464a}
 #half54 output{display:block;font:15px/1.45 Code,monospace;color:#ffe2b0}
 #half54 header p{grid-column:1/-1}
 #half54 .running54 p{display:none}
 @media(min-width:900px),(max-height:490px) and (min-width:520px){
  #half54{display:grid;grid-template-columns:1fr clamp(255px,35vw,385px);gap:8px;align-content:center;background:linear-gradient(90deg,transparent 38%,#040a0db0)}
  #half54 header,#half54 section{grid-column:2}
 }
 @media(max-height:650px){#half54 header,#half54 section{padding:8px 10px;gap:4px}#half54 header strong{font-size:20px}}
 @media(max-height:590px){
  #half54{padding:5px 8px;gap:4px}
  #half54 p{font-size:13px;line-height:1.3}
  #half54 header p{grid-column:1}
  #half54 header strong{display:none}
  #half54 section button{min-height:44px}
  #half54 .running54 strong{display:block}
 }
`
