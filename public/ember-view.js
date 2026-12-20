// On-demand comparisons of actual game frames. No map or gameplay state is read.
import {studies} from './coasts/studies.js'
import {icon} from './ui.js'
const names=['Classic','Satellite','Detailed']
const styles=`
#survey{--accent:#59eddb;--panel:#101d21;--line:#a7c9ce44;background:var(--panel);width:min(94vw,960px,calc((96dvh - 264px)*1.78));min-width:min(94vw,560px);max-width:none;max-height:96dvh;overflow:auto;padding:0;border:1px solid var(--line);border-top:2px solid var(--fire);margin:auto;color:var(--light)}
#survey::backdrop{background:#02090ddf}
#survey .bar,#survey .levels,#survey .editions{display:flex;align-items:center;gap:8px}
#survey .bar{justify-content:space-between;padding:15px 22px}
#survey .kicker,#survey .stamp,#survey .letter{font:12px Code,monospace;text-transform:uppercase;letter-spacing:1.3px}
#survey .kicker{color:var(--fire)}
#survey h2{font:38px/1.08 Bar,sans-serif;text-transform:uppercase}
#survey button{border-radius:2px;min-height:42px;justify-content:center;font-size:14px}
#survey .close{padding:0;width:42px}
#survey .stage{overflow:hidden;position:relative;isolation:isolate;aspect-ratio:16/9;width:100%;background:#0b1418;--at:50%;cursor:ew-resize;touch-action:pan-y;outline:none}
#survey .stage:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
#survey .slide{position:absolute;inset:0;background-size:100% 300%;background-repeat:no-repeat;pointer-events:none}
#survey .before{clip-path:inset(0 calc(100% - var(--at)) 0 0)}
#survey .rule{position:absolute;width:2px;left:var(--at);height:100%;background:white;box-shadow:0 0 3px #000;pointer-events:none}
#survey .rule:after{content:"Ⅱ";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;line-height:36px;font-weight:bold;background:var(--panel);border:2px solid white;border-radius:50%;text-align:center}
#survey .stamp{position:absolute;top:12px;left:12px;padding:6px 8px;background:#061015da}
#survey .right{left:auto;right:12px;color:var(--accent)}
#survey .levels{margin-left:auto;margin-right:9px;gap:0}
#survey .levels button{padding:0 15px;border:0;border-bottom:2px solid var(--line)}
#survey button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:#183636}
#survey .note{font-size:14px;line-height:1.45;color:#b9cccf;margin:11px 0}
#survey .choice{padding:0 22px 19px}
#survey .editions button{padding:10px;flex:1;gap:8px}
#survey .letter{color:var(--fire)}
#survey .use{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:13px}
#survey .use p{line-height:1.4;font-size:13px;color:#aac0c3}
#survey .use button{flex-shrink:0;background:var(--fire);color:#0a171b;font-weight:700}
#survey .status{position:absolute;inset:0;display:grid;place-items:center;background:#0d1b1e;font-size:14px}
#survey .status:empty{display:none}
@media(max-width:610px){
 #survey .bar{flex-wrap:wrap;padding:12px 14px 0;gap:13px}
 #survey .levels{order:3;width:100%;margin:0}
 #survey .levels button{flex:1}
 #survey .choice{padding:0 12px 14px}
 #survey .editions{gap:5px}
 #survey .editions button{padding:8px 2px;flex-direction:column;gap:2px}
 #survey .stamp{font-size:10px;padding:5px;letter-spacing:.6px}
 #survey .use p{font-size:12px}
 #survey .use button{padding:9px}
 #survey h2{font-size:33px}
}
@media(max-height:500px) and (min-width:611px){
 #survey{width:min(96vw,810px);display:grid;grid-template-columns:1.68fr 1fr;align-items:center}
 #survey .bar{grid-column:1/-1;padding:6px 14px}
 #survey .choice{padding:0 9px 7px}
 #survey .editions{flex-wrap:wrap;gap:2px}
 #survey .editions button{padding:2px 6px;min-height:37px;font-size:12px}
 #survey .note{font-size:12px}
 #survey h2{font-size:27px}
 #survey .letter{display:none}
 #survey .use{flex-direction:column;margin-top:9px}
 #survey .use button{width:100%}
 #survey .use p{font-size:11px}
}
`
export function survey(input){
 if(!input.isConnected||document.getElementById('survey'))return
 const modal=document.createElement('dialog')
 if(typeof modal.showModal!=='function')throw Error('Dialog unavailable')
 modal.id='survey';modal.setAttribute('aria-label','Compare Ember Basin terrain')
 const set=['A','B','C']
 let selected=Math.max(0,set.indexOf(input.value)),view='wide',at=50,held=null,serial=0
 modal.innerHTML=`<style>${styles}</style>
 <div class="bar"><div><div class="kicker">Terrain study</div><h2>Ember Basin</h2></div>
 <div class="levels">${['wide','default','spire'].map((v,i)=>`<button data-view="${v}">${['Wide','Base','Detail'][i]}</button>`).join('')}</div>
 <button class="close" aria-label="Back to Settings" autofocus>${icon('close',17)}</button></div>
 <div class="stage" tabindex="0" role="slider" aria-label="Terrain comparison divider" aria-valuemin="0" aria-valuemax="100">
 <div class="slide after"></div><div class="slide before"></div><div class="rule"></div>
 <div class="stamp left"></div><div class="stamp right"></div><div class="status" role="status"></div>
 </div>
 <div class="choice">
 <p class="note" aria-live="polite"></p>
 <div class="editions">${names.map((n,i)=>`<button data-choice="${i}"><span class="letter">${set[i]}</span>${n}</button>`).join('')}</div>
 <div class="use"><p>Contains modified Copernicus Sentinel data 2025.</p><button class="apply"></button></div></div>`
 const get=s=>modal.querySelector(s),stage=get('.stage')
 function slide(x){
  at=Math.min(100,Math.max(0,x))
  stage.style.setProperty('--at',at+'%')
  stage.setAttribute('aria-valuenow',Math.round(at))
  get('.left').hidden=at<24
  get('.right').hidden=at>76
 }
 function show(){
  // Three pairings. The selected plate is always on the right.
  const left=(selected+1)%3
  for(const [i,side,layer] of [[left,'.left','.before'],[selected,'.right','.after']]){
   get(side).textContent=set[i]+' · '+names[i]
   get(layer).style.backgroundPosition='center '+i*50+'%'
  }
  get('.note').textContent='Drag to compare. '+['Classic uses the original painted ground.','Satellite uses a colour-graded Sentinel-2 image of Namibia.','Detailed adds reconstructed erosion, gravel and scrub to the satellite image.'][selected]
  get('.apply').textContent='Use '+names[selected]
  for(const b of modal.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',+b.dataset.choice===selected)
  slide(50)
 }
 let preview=null,pending=null
 async function load(key){
  view=key
  for(const b of modal.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view)
  const n=++serial
  pending?.abort()
  pending=new AbortController()
  get('.status').textContent='Loading terrain…'
  let next=null
  try{
   const r=await fetch(studies[key],{signal:pending.signal})
   if(!r.ok)throw Error('Missing preview')
   next=URL.createObjectURL(await r.blob())
   const img=new Image()
   img.src=next
   await img.decode()
   if(serial!==n)return
   for(const s of modal.querySelectorAll('.slide'))s.style.backgroundImage='url("'+next+'")'
   if(preview)URL.revokeObjectURL(preview)
   preview=next;next=null
   get('.status').textContent=''
  }catch{
   if(serial===n)get('.status').textContent='Preview unavailable. Select another view to retry.'
  }finally{
   if(next)URL.revokeObjectURL(next)
  }
 }
 function exit(){
  pending?.abort()
  if(preview)URL.revokeObjectURL(preview)
  serial++;watch.disconnect();window.removeEventListener('keydown',control,true);modal.close();modal.remove()
 }
 const watch=new MutationObserver(()=>{if(!input.isConnected)exit()})
 watch.observe(document.getElementById('modal'),{childList:true})
 function move(e){
  if(e.pointerId!==held)return
  const rect=stage.getBoundingClientRect()
  slide(100*(e.clientX-rect.left)/rect.width)
 }
 stage.onpointerdown=e=>{held=e.pointerId;stage.setPointerCapture(held);move(e)}
 stage.onpointermove=move
 stage.onpointercancel=stage.onlostpointercapture=stage.onpointerup=()=>{held=null}
 function control(e){
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();exit();return}
  if(e.target!==stage)return
  const pos={ArrowLeft:at-4,ArrowRight:at+4,Home:0,End:100}[e.key]
  if(pos!=null){e.preventDefault();slide(pos)}
 }
 modal.oncancel=e=>{e.preventDefault();exit()}
 modal.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.view)return load(b.dataset.view)
  if(b.dataset.choice!=null){selected=+b.dataset.choice;show();return}
  if(b===get('.apply')){
   input.value=set[selected];input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  exit()
 }
 document.body.append(modal)
 try{modal.showModal();show();load(view)}
 catch(e){exit();throw e}
 window.addEventListener('keydown',control,true)
}
