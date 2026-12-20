import {position,raidOrders,trackRaid} from './raid56.js'
import {detected} from './sim.js'
import {tension} from './sound.js'
import {$,btn,icon} from './ui.js'

const labels={early:'Intercept on contact',late:'Wait for the first hit',guard:'Keep automatic guard'}
const ring=['Inner ring','Outer ring']
export function begin(v){
 const data=position(Number(v==='outer'))
 data.practice.mount=mount
 return data
}

function frame(b,board,r){
 let w,h
 function fit(){
  if(b.done)return
  b.size()
  if(r.choice&&w===b.w&&h===b.h)return
  w=b.w;h=b.h
  const head=board.firstElementChild.getBoundingClientRect(),foot=board.lastElementChild.getBoundingClientRect()
  const wide=head.left>w/2
  const width=wide?head.left:w,top=wide?0:head.bottom,bottom=wide?h:foot.top
  b.cam.z=Math.min(.91,(width-16)/(48*43),(bottom-top-10)/(32*36))
  b.zoom(1)
  b.focus({x:r.core.x+(w-width)/(96*b.cam.z),y:r.core.y+(h-top-bottom)/(64*b.cam.z)},true)
 }
 fit()
 const watch=new ResizeObserver(fit)
 for(const n of [board,...board.children])watch.observe(n)
 b.ctrl.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
}

// Mark only contacts the player currently sees. The rings also distinguish
// the inbound wing when team colours are hard to separate at strategic zoom.
function mark(b,r,c){
 const z=b.cam.z
 for(const e of b.s.entities){
  const home=e===r.core
  if(!home&&(e.p!==2||e.type!=='bellwether'||e.hp<=0||!detected(b.s,0,e)))continue
  c.save();c.translate(e.x*48,e.y*32)
  c.scale(1/z,1/z)
  c.lineWidth=1.7;c.strokeStyle=home?'#84ffdc':'#ffb889'
  c.shadowColor='#051321';c.shadowBlur=4
  const a=home?12+55*z:5+22*z
  c.beginPath()
  if(home)c.ellipse(0,0,a,a*.73,0,0,2*Math.PI)
  else{c.moveTo(-a,-a*.54);c.lineTo(0,-a);c.lineTo(a,-a*.54)}
  c.stroke();c.restore()
 }
}
function mount(b,panel){
 const {s,practice:r}=b
 b.reviewPaused=true
 const css=document.createElement('style'),board=document.createElement('section')
 css.textContent=style;document.head.appendChild(css)
 b.ctrl.signal.addEventListener('abort',()=>css.remove(),{once:true})
 board.id='air56'
 board.innerHTML=`<header><small>The Long Reach · ${ring[r.index]}</small>
 <strong>Split the sky</strong><button data-a="returnWar" aria-label="Leave practice">${icon('exit',18)}</button>
 <p>Eleven Bellwethers are closing in. Your 21 fighters guard a ring ${r.radius} tiles from the Core. Two Flak guns cover the centre.</p></header>
 <section><p>Repair starts at first damage. Allow 0.6s for the pilots to respond to your call.</p>
 ${Object.entries(labels).map(([id,name])=>`<button data-raid="${id}">${icon(id==='early'?'aim':id==='late'?'clock':'base',18)}${name}</button>`).join('')}
 </section>`
 $('game').appendChild(board)
 frame(b,board,r)
 b.callbacks.drawTrial=c=>mark(b,r,c)
 window.addEventListener('keydown',e=>{
  if(!b.blocked&&!['Escape','p','P','Tab','Enter'].includes(e.key)){
   e.stopImmediatePropagation()
   if(e.key===' '&&board.contains(e.target)){e.preventDefault();if(!e.repeat)e.target.click()}
  }
 },{capture:true,signal:b.ctrl.signal})
 const foot=board.lastElementChild
 const show=()=>{
  const hp=Math.max(0,r.core.hp)
  foot.querySelector('output').textContent='Core  '+hp+' / '+r.core.maxHp+'   ·   '+(r.down||0)+' down'
  foot.querySelector('meter').value=hp
  foot.querySelector('p').textContent=(r.sent?r.pilots+' fighters intercepting':r.choice==='guard'?'Automatic guard':r.choice==='late'&&!r.hit?'Waiting for impact':'Order incoming')+(r.repair?' · Repair active':'')
 }
 foot.onclick=e=>{
  const q=e.target.closest('[data-raid]')
  if(!q||r.choice||b.blocked)return
  r.choice=q.dataset.raid
  board.classList.add('running')
  const pause=board.querySelector('header button')
  pause.removeAttribute('data-a');pause.setAttribute('aria-label','Pause practice')
  pause.innerHTML=icon('pause',18);pause.onclick=()=>{if(!b.blocked)b.pause()}
  foot.innerHTML='<output aria-live="off"></output><meter aria-label="Core health" min="0" max="'+r.core.maxHp+'"></meter><p></p>'
  show();b.acc=0;b.reviewPaused=false
 }
 b.callbacks.beforeStep=(state,_,commands)=>commands.splice(0,commands.length,...raidOrders(state,r))
 b.callbacks.afterStep=()=>{trackRaid(s,r);show()}
 b.callbacks.finishTrial=()=>{
  tension(0)
  const call=r.sent?'Fighters redirected '+((r.sent-r.first)/10).toFixed(1)+'s after contact.':'Fighters kept their own targets.'
  const detail=r.index?'A wider patrol meets incoming bombers sooner. Pulling pilots off their targets can leave a gap.':'The inner ring gives pilots less time to break up a spread attack. Try the same approach with a wider patrol.'
  panel(r.score.hp?'Core held':'Core lost','Split the sky  /  '+ring[r.index],`<p class="intro">${labels[r.choice]} · ${r.down} of ${r.total} bombers down. Lowest Core health reached ${r.low} of ${r.core.maxHp}.</p>
  <p class="minor">${call} ${detail}</p><div class="stack">
  ${btn('Try another call',r.index?'air56:outer':'air56','clock','primary')}
  ${btn('Switch to the '+ring[1-r.index].toLowerCase(),r.index?'air56':'air56:outer','aim')}
  ${btn('War room','returnWar','book')}</div>`,'result',null)
 }
}

const style=`
#game:has(#air56)>:not(#field,#air56){display:none!important}
#game:has(#air56) #field{inset:0!important;width:100%!important;height:100%!important}
#air56{position:absolute;z-index:40;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:7px;padding:max(12px,env(safe-area-inset-top)) 10px max(12px,env(safe-area-inset-bottom));background:linear-gradient(#09121aa6,transparent 26%,transparent 64%,#070d15aa);pointer-events:all;overflow:auto}
#air56 header,#air56 section{display:grid;gap:7px;padding:13px 15px;width:min(100%,392px);background:#08141aed;border:1px solid #879c9b70;box-shadow:0 12px 36px #04090a88;text-align:left;align-items:center}
#air56 header{grid-template-columns:1fr auto;border-left:3px solid #faba77}
#air56 small{font:12px/1.25 Code,monospace;text-transform:uppercase;letter-spacing:.06em;color:#fdcb90}
#air56 header strong{font:26px/1 Bar,sans-serif;letter-spacing:.055em;text-transform:uppercase;color:#fff5de}
#air56 header button{grid-column:2;grid-row:1/span 2;min-width:44px;padding:0;justify-content:center}
#air56 p{margin:0;font:15px/1.35 Ink,sans-serif;grid-column:1/-1;color:#dce7e7}
#air56 button,#modal.result:has([data-a^="air56"]) button{min-height:46px}
#air56 section button{justify-content:start;gap:12px;font:15px Ink,sans-serif;text-transform:none;letter-spacing:0;border:1px solid #7593928a;background:#12272d;color:#fff5dc}
#air56 section button svg{color:#ffcb8d}
#air56 button:focus-visible,#air56 button:hover{background:#244048;border-color:#f3d3a4}
#air56.running header p{display:none}
#air56 output{font:14px/1.5 Code,monospace;color:#ffda98}
#air56 meter{width:100%;height:12px}
@media(min-width:900px),(min-width:510px) and (max-height:550px){
 #air56{display:grid;grid-template-columns:1fr clamp(249px,34vw,380px);align-content:safe center;background:linear-gradient(90deg,transparent 35%,#020708b0)}
 #air56 header,#air56 section{grid-column:2}
}
@media(max-height:680px),(max-width:365px){
 #air56 header,#air56 section{padding:8px 10px;gap:4px}
 #air56 p{font-size:13px;line-height:1.25}
 #air56 small{font-size:11px}
 #air56 header strong{font-size:21px}
 #air56 button{min-height:44px}
}
@media(max-height:390px){#air56 header p{display:none}#air56{padding:5px}}
`
