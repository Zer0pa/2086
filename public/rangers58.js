// The regression position, playable through the usual match engine. A short
// second run uses the old simulation rules. Neither run writes a recording.
import {createGame,maxHealth,setOrder,step} from './sim.js'
import {impact57} from './ground57.js'
import {$,btn,icon} from './ui.js'
import {tension} from './sound.js'
const options={both:'Both to cover',one:'Upper Ranger only',hold:'Leave it to them'}
export function begin(series=9,edge=false){
 const opts={series,format:'standard',map:0,theatre:0,seed:171226,players:[0,1,2].map(faction=>({ai:false,faction}))}
 const s=createGame(opts)
 s.tick=4000;s.entities=s.entities.filter(e=>e.type==='core'||e.type==='spire')
 s.rocks=[];s.geom++
 const ranger=(p,x,y)=>{
  const hp=maxHealth(s,p,'rifle')
  const e={id:s.next++,p,x,y,type:'rifle',hp,maxHp:hp,a:p?Math.PI:0,queue:[],progress:0,build:1,cd:0,target:null,walking:false}
  setOrder(e,'guard')
  s.entities.push(e)
  return e
 }
 const a=ranger(0,32,33),b=ranger(0,32,34),enemy=ranger(1,edge?37.5:36,33)
 enemy.hold86=true
 impact57(s,{x:30.8,y:33.5})
 return {s,p:0,opts,cam:{x:33.2,y:33.2,z:1.5},practice:{rangers:true,edge,mount,enemy,pair:[a,b],hits:[0,0],start:s.tick}}
}
function issue(s,r){
 return s.tick===r.start&&r.choice!=='hold'?[{cmd:'takeCover',p:0,ids:r.pair.slice(0,r.choice==='one'?1:2).map(u=>u.id)}]:[]
}
function check(s,r){
 for(const [i,u] of r.pair.entries())if(u.lastShot===s.tick)r.hits[i]++
 const hp=r.pair.reduce((v,u)=>v+Math.max(u.hp,0),0)
 if(r.enemy.hp<=0||hp===0||s.tick>=r.start+120)r.score={hp,ticks:s.tick-r.start,hits:r.hits.slice(),won:r.enemy.hp<=0}
}
export function resolve58(series,choice,edge=false){
 const {s,practice:r}=begin(series,edge)
 r.choice=choice
 while(!r.score){step(s,issue(s,r));check(s,r)}
 return r.score
}
function mount(b,panel){
 const {s,practice:r}=b
 b.reviewPaused=true
 const board=document.createElement('section')
 board.id='rangers58'
 board.innerHTML=`<style>
 #game:has(#rangers58)>:not(#field,#rangers58){display:none!important}
 #game:has(#rangers58) #field{inset:0!important;width:100%!important;height:100%!important}
 #rangers58{position:absolute;z-index:40;inset:0;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:max(env(safe-area-inset-top),15px) 14px max(env(safe-area-inset-bottom),18px);background:linear-gradient(#060d14db,transparent 37%,transparent 59%,#060d14ed);text-align:center;overflow:auto}
 #rangers58>div,#rangers58>section{width:min(575px,100%);color:#fff;text-shadow:0 1px 5px #000}
 #rangers58 small{color:#ffdc90;text-transform:uppercase;letter-spacing:.15em;font:12px Code,monospace}
 #rangers58 h2{font-size:clamp(22px,4vw,34px);margin:4px}
 #rangers58 p{font-size:15px;line-height:1.4;margin:3px auto 10px;text-wrap:balance}
 #rangers58 button{min-height:46px;background:#091319eb}
 #rangers58 button:hover,#rangers58 button:focus-visible{background:#19484b}
 #rangers58 .back{position:absolute;right:12px;top:max(env(safe-area-inset-top),10px);width:46px}
 #rangers58 section{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
 #rangers58 output{grid-column:1/-1;background:#08121de0;padding:14px;font:14px Code,monospace}
 @media(max-width:540px) and (min-height:480px){#rangers58 section{grid-template-columns:1fr}}
 @media(max-height:470px){#rangers58{padding:6px 12px}#rangers58 small{display:none}#rangers58 p{font-size:13px;max-width:75%}#rangers58 h2{font-size:18px}}
 </style><div><button class="back" data-a="returnWar" aria-label="Leave practice">${icon('exit',18)}</button>
 <small>War room / Live drill</small><h2>Two Rangers${r.edge?" · The last inch":""}</h2>
 <p>${r.edge?'The rifleman is 1.5 tiles farther east.':'A rifleman to the east.'} A crater behind you. Who moves for cover?</p></div>
 <section>${Object.entries(options).map(([k,v])=>'<button data-ranger="'+k+'">'+v+'</button>').join('')}</section>`
 $('game').appendChild(board)
 const head=board.querySelector('div'),foot=board.querySelector('section')
 function fit(){
  if(b.done)return
  b.size()
  const top=head.getBoundingClientRect().bottom,base=foot.getBoundingClientRect().top
  b.cam.z=Math.min(3.1,(b.w-32)/(48*(r.edge?9:7.6)),Math.max(.6,(base-top)/140))
  b.zoom(1)
  b.focus({x:r.edge?34:33.25,y:33.3+(b.h-base-top)/(64*b.cam.z)},true)
 }
 fit()
 const size=new ResizeObserver(fit)
 size.observe(board)
 b.ctrl.signal.addEventListener('abort',()=>size.disconnect(),{once:true})
 window.addEventListener('keydown',e=>{
  if(!b.blocked&&!['Escape','p','P','Tab','Enter'].includes(e.key)){
   e.stopImmediatePropagation()
   if(e.key===' '&&board.contains(e.target)){e.preventDefault();if(!e.repeat)e.target.click()}
  }
 },{capture:true,signal:b.ctrl.signal})
 foot.onclick=e=>{
  const button=e.target.closest('[data-ranger]')
  if(!button||r.choice||b.blocked)return
  r.choice=button.dataset.ranger
  head.querySelector('p').textContent=options[r.choice]+' · Slow motion'
  foot.innerHTML='<output aria-live="off"></output>'
  b.speed=.2;b.acc=0;b.reviewPaused=false
 }
 b.callbacks.beforeStep=(state,_,commands)=>commands.splice(0,commands.length,...issue(state,r))
 b.callbacks.afterStep=()=>{
  check(s,r)
  const elapsed=s.tick-r.start
  if(elapsed>=3)b.speed=.5
  const watch=r.pair.findIndex(u=>u.action86?.watch58&&u.lastShot===s.tick)
  if(watch>=0&&r.pair[watch].action86.watch58!==r.pair[watch].id)r.bound=watch?'Lower Ranger covers':'Upper Ranger covers'
  foot.firstElementChild.textContent=(elapsed/10).toFixed(1)+'s   ·   '+(elapsed<4&&r.bound?r.bound:'Shots fired   '+r.hits.join('  /  '))
 }
 b.callbacks.finishTrial=()=>{
  tension(0)
  const old=resolve58(r.edge?9:8,r.choice,r.edge)
  const row=a=>(a.ticks/10).toFixed(1)+'s · '+a.hp+' HP · '+a.hits.join(' / ')+' shots'
  const detail=r.edge?'At this distance, a shift along the crater lip can bring the second rifle into range.':r.choice==='both'?'In 5.7 the lower Ranger stopped just outside range. Watch the lower Ranger fire while the first moves.':'Try sending both. Watch who fires while the other moves.'
  panel(r.score.won?'Threat cleared':'Contact','Two Rangers  /  '+options[r.choice],`<p class="intro">Combined health and shots fired, upper / lower Ranger</p>
   <p><b>${r.edge?'5.9':'5.8'}</b>　${row(r.score)}</p><p><b>${r.edge?'5.8':'5.7'}</b>　${row(old)}</p>
   <p class="minor">${detail}</p>
   <div class="stack">${btn('Try another order',r.edge?'rangers:edge':'rangers','clock','primary')+btn(r.edge?'Original position':'The last inch',r.edge?'rangers':'rangers:edge','aim')}${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`,'result',null)
 }
}
