import {forgeLens} from './foundry-view.js'
import {D,FACTIONS} from './sim.js'
import {drawEntity,ART_BOUNDS} from './art.js'
import {brand,colors,mark,icon,clamp} from './ui.js'
import {catalog as roster} from './catalog.js'
import {ensureArt,readyFor,sheetFor} from './units/seventh.js'
const pad=n=>String(n).padStart(2,'0')
const style=`
#hangar{position:fixed;margin:auto;max-width:none;max-height:none;width:100%;height:100%;height:100dvh;background:#0e181f;color:var(--light);border:0;padding:0;overflow:hidden;isolation:isolate;--h:clamp(16px,3.2vw,52px);--a:#4ae7d5}
#hangar::backdrop{background:#050b10}
#hangar .studio{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
#hangar .studio:active{cursor:grabbing}
#hangar .studio:focus-visible{outline:1px solid var(--a);outline-offset:-4px}
#hangar .rails{height:100%;position:relative;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;padding:max(20px,env(safe-area-inset-top)) max(var(--h),env(safe-area-inset-right)) max(23px,env(safe-area-inset-bottom)) max(var(--h),env(safe-area-inset-left));background:linear-gradient(90deg,#091115cd,transparent 33%),linear-gradient(0deg,#040b0ed9,transparent 18%)}
#hangar .rack,#hangar .bay,#hangar .switches,#hangar .tools,#hangar .coats,#hangar .telemetry{display:flex;align-items:center;gap:9px}
#hangar .rack,#hangar .bay{justify-content:space-between}
#hangar .serial,#hangar .ticker,#hangar .bearing{font:12px Code,monospace;letter-spacing:1.25px;text-transform:uppercase}
#hangar .serial{color:#e9eeee;display:flex;gap:16px;align-items:center}
#hangar .serial svg{color:var(--fire);width:34px;height:27px}
#hangar button,#hangar select{pointer-events:auto;color:#e3edeb;min-height:43px;min-width:43px;padding:0 13px;background:#122128cd;cursor:pointer;border:1px solid #aac5d13f;font:14px Ink,sans-serif;transition:none;border-radius:0}
#hangar button:hover,#hangar select:hover{background:#31464d}
#hangar button[aria-pressed=true]{border-color:var(--a);color:var(--a);background:#132329}
#hangar button:focus-visible,#hangar select:focus-visible{outline:2px solid var(--a);outline-offset:3px}
#hangar button.square{padding:0;font:20px Code}
#hangar .ticker{color:var(--a);display:flex;align-items:center;gap:12px}
#hangar .ticker:before{content:"";display:block;width:24px;height:2px;background:currentColor}
#hangar .card{width:min(24vw,350px);text-shadow:0 2px 8px #000a}
#hangar h2{font:clamp(38px,4.35vw,78px)/.99 Bar,sans-serif;margin:13px 0 16px;text-transform:uppercase}
#hangar .summary{font:15px/1.55 Ink,sans-serif;color:#b6c8cd;max-width:28ch;text-wrap:pretty}
#hangar .telemetry{margin-top:24px;gap:22px;border-top:1px solid #abc7d533;padding-top:16px;width:max-content}
#hangar .telemetry div{font:19px Code,monospace}
#hangar small{display:block;color:#9aafb5;font:11px Code,monospace;letter-spacing:1.7px;margin-bottom:5px}
#hangar .bearing{position:absolute;right:var(--h);bottom:102px;color:#a2b5be;font-size:11px;letter-spacing:.6px}
#hangar .coats button{display:flex;gap:8px;align-items:center}
#hangar .coats button svg{color:var(--swatch)}
#hangar .switches{gap:4px}
#hangar select{appearance:auto;max-width:195px}
#hangar .exit{display:flex;align-items:center;gap:8px}
#hangar [hidden]{display:none!important}
@media(max-width:1000px){#hangar .coats button{padding:0;width:44px}#hangar .coats span{display:none}}
@media(max-width:810px){#hangar .tools,#hangar .coats{gap:4px}#hangar .summary{font-size:13px}#hangar .tools button{padding:0 9px}#hangar .telemetry{gap:14px}#hangar .telemetry div{font-size:16px}}
@media(max-aspect-ratio:1/1),(max-width:670px) and (orientation:portrait){
 #hangar .rails{justify-content:flex-start;background:linear-gradient(0deg,#040b0ee6,transparent 25%,transparent 62%,#050b0ebd)}
 #hangar .card{margin-top:clamp(10px,3vh,38px);width:100%}
 #hangar h2{font-size:clamp(35px,5.9vh,64px);margin:5px 0 8px}
 #hangar .summary{max-width:42ch;font-size:14px;line-height:1.4}
 #hangar .telemetry{position:absolute;top:calc(84px + 3vh);right:var(--h);margin:0;border:0;padding:0}
 #hangar .telemetry div{font-size:15px}#hangar .telemetry small{font-size:9px}
 #hangar .bay{margin-top:auto;display:grid;grid-template-columns:1fr auto;row-gap:11px}
 #hangar .switches{grid-row:2;grid-column:1/-1}
 #hangar select{max-width:none;flex:1}
 #hangar .bearing{bottom:145px;left:0;text-align:center;width:100%}
 #hangar .tools,#hangar .coats{gap:3px}
 #hangar .coats button,#hangar .tools button{min-width:38px;width:40px}
 #hangar .tools button{font-size:17px;padding:0}
 #hangar .tools span,#hangar .exit span{display:none}
 #hangar .serial{font-size:11px;gap:10px}
 #hangar .ticker{font-size:10px}
}
@media(max-width:620px){#hangar .telemetry{display:none}}
@media(max-height:680px) and (orientation:portrait){#hangar .summary{display:none}#hangar .card{margin-top:10px}#hangar .bearing{bottom:132px}#hangar .rails{padding-bottom:18px;padding-top:10px}}
@media(max-height:550px) and (orientation:landscape){
 #hangar .rails{padding-block:10px}#hangar .summary,#hangar .telemetry,#hangar .tools span,#hangar .exit span{display:none}
 #hangar .bearing{bottom:66px;font-size:10px}#hangar h2{font-size:30px}
 #hangar .ticker{font-size:10px}#hangar .tools button,#hangar .coats button{width:38px;min-width:35px}
 #hangar select{max-width:128px;padding:0 4px}#hangar .bay{gap:4px}
}
@media(max-width:610px) and (orientation:landscape){#hangar .coats{position:absolute;top:10px;right:95px}}
`
const circle=`<svg width="18" height="18" fill="none" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="4"/><path d="M10 0v4m0 12v4M0 10h4m12 0h4M3 3l3 3m8 8 3 3M3 17l3-3m8-8 3-3"/></svg>`
export function inspect(frame,initial,paint=0){
 if(document.getElementById('hangar')||!frame?.isConnected)return
 const dialog=document.createElement('dialog')
 dialog.id='hangar';dialog.setAttribute('aria-label','2086 hangar')
 const square=(id,caption,label)=>`<button class="square" data-cmd="${id}" aria-label="${label}" title="${label}">${caption}</button>`
 dialog.innerHTML=`<style>${style}</style><canvas tabindex="0" class="studio"></canvas>
 <div class="rails">
 <div class="rack"><div class="serial">${brand}2086 &nbsp; / &nbsp; Hangar</div>
 <button class="exit" data-cmd="exit" aria-label="Close hangar" autofocus><span>Field manual</span>${icon('close',18)}</button></div>
 <div class="card" aria-live="polite"><div class="ticker"></div><h2></h2><p class="summary"></p><div class="telemetry"></div></div>
 <div class="bearing"></div>
 <div class="bay">
 <div class="switches">${square('prev','‹','Previous model')}<select aria-label="Model">${roster.map(k=>`<option value="${k}">${D[k].name}</option>`).join('')}</select>${square('next','›','Next model')}</div>
 <div class="coats">${FACTIONS.map((a,i)=>`<button style="--swatch:${colors[i]}" title="${a.name} paint" aria-label="${a.name} paint" data-cmd="paint${i}">${mark(i,24)}<span>${a.name}</span></button>`).join('')}</div>
 <div class="tools"><button data-cmd="light" aria-label="Move light" title="Move light">${circle}<span>Light</span></button>
 ${square('out','−','Zoom out')}${square('in','+','Zoom in')}${square('reset','↺','Reset view')}</div></div></div>`
 document.body.append(dialog)
 const find=s=>dialog.querySelector(s),picker=find('select'),tips=find('.bearing')
 let canvas=find('canvas'),az=.77,el=.53,mag=1,key=-.55,team=paint,index=Math.max(0,roster.indexOf(initial)),job=0
 let draw,disposed=false,lastW,lastH
 const points=new Map(),abort=new AbortController(),opts={signal:abort.signal}
 const observer=new ResizeObserver(()=>{if(canvas.clientWidth!==lastW||canvas.clientHeight!==lastH)queue()})
 const gone=new MutationObserver(()=>{if(!frame.isConnected)quit()})
 function quit(){
  if(disposed)return
  disposed=true;cancelAnimationFrame(job);observer.disconnect();gone.disconnect();abort.abort()
  dialog.close();dialog.remove()
  if(draw)canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  draw=null
 }
 function metadata(){
  const k=roster[index],v=D[k]
  picker.value=k
  const label=v.building?'Structure':k==='miner'||k==='mole'?'Industry':v.infantry?'Infantry':v.domain==='air'?'Aircraft':v.domain==='sea'?'Fleet':'Armour'
  find('.ticker').textContent=pad(index+1)+' / '+roster.length+'   '+(v.faction!=null?FACTIONS[v.faction].name+' / ':'')+label
  find('h2').textContent=v.name
  find('.summary').textContent=v.desc
  const fact=(label,n)=>`<div><small>${label}</small>${n}</div>`
  find('.telemetry').innerHTML=fact('HP',v.hp)+(v.cost?fact('COST',v.cost):'')+(v.range?fact('RANGE',v.range):'')
  canvas.setAttribute('aria-label',v.name+' · Drag to rotate, use arrow keys or zoom buttons')
  dialog.style.setProperty('--a',colors[team])
  dialog.querySelectorAll('.coats button').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===team)))
  find('.coats').style.visibility=k==='spire'?'hidden':''
  queue()
 }
 function queue(){
  if(!disposed&&!job)job=requestAnimationFrame(paintFrame)
 }
 const portrait=()=>matchMedia('(max-aspect-ratio:1/1)').matches
 function paintFrame(){
  job=0
  const W=canvas.clientWidth,H=canvas.clientHeight,k=roster[index],small=portrait()
  lastW=W;lastH=H
  if(!W||!H)return
  const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(1600000/(W*H)))
  const w=Math.round(W*ratio),h=Math.round(H*ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const offset=small?[0,H>680?-.055:0]:[.19,0]
  if(draw){
   try{
    draw(k,az,el,mag*(small?Math.min(1,.56*h/w):.84),colors[team],key,offset)
    tips.textContent='Drag to rotate   /   '+Math.round(100*mag)+'%'
    return
   }catch{fallback();return}
  }
  if(sheetFor(k)!=null&&!readyFor(k))ensureArt()
  const g=canvas.getContext('2d'),[r,u,d]=ART_BOUNDS[k]
  const scale=mag*Math.min(w*(small?.72:.59)/(2*r),h*.49/(u+d))
  g.fillStyle='#101c23';g.fillRect(0,0,w,h);g.save()
  g.translate((.5+offset[0]/2)*w,(.5-offset[1]/2)*h+(u-d)*.5*scale)
  g.scale(scale,scale)
  drawEntity(g,{type:k,id:1,a:az,build:1,hp:1,maxHp:1},colors[team],1)
  g.restore()
  tips.textContent='Field portrait   /   '+Math.round(100*mag)+'%'
 }
 function fallback(){
  draw=null;points.clear();observer.disconnect()
  canvas.removeEventListener('webglcontextlost',lost)
  canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  const node=canvas.cloneNode()
  canvas.replaceWith(node);canvas=node
  find('[data-cmd=light]').hidden=true
  observer.observe(canvas);queue()
 }
 function reset(){az=.77;el=.53;mag=1;key=-.55}
 function adjust(scale){mag=clamp(mag*scale,.68,2.6)}
 function act(id){
  if(id==='exit')return quit()
  if(id==='prev'||id==='next'){index=(index+(id==='next'?1:roster.length-1))%roster.length;reset()}
  if(id==='light')key=(key+Math.PI*.5)%6.283185307179586
  if(id==='reset')reset()
  if(id==='in'||id==='out')adjust(id==='in'?1.2:1/1.2)
  if(id.startsWith('paint'))team=+id.slice(-1)
  metadata()
 }
 dialog.addEventListener('click',e=>{const cmd=e.target.closest('button')?.dataset.cmd;if(cmd)act(cmd)})
 picker.onchange=()=>{index=roster.indexOf(picker.value);reset();metadata()}
 window.addEventListener('keydown',e=>{
  if(e.target===picker&&e.key!=='Escape'){e.stopPropagation();return}
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();quit();return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')az+=e.key==='ArrowLeft'?.14:-.14
  else if(e.key==='ArrowDown'||e.key==='ArrowUp')el=clamp(el+(e.key==='ArrowDown'?-.09:.09),.19,1.47)
  else if(e.key==='+'||e.key==='=')adjust(1.12)
  else if(e.key==='-')adjust(1/1.12)
  else return
  e.preventDefault();queue()
 },{...opts,capture:true})
 dialog.addEventListener('cancel',e=>{e.preventDefault();quit()})
 dialog.addEventListener('pointerdown',e=>{
  if(e.target!==canvas)return
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId,[e.clientX,e.clientY])
 })
 const gap=()=>{const [a,b]=points.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
 dialog.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return
  const p=points.get(e.pointerId),old=points.size===2?gap():0
  points.set(e.pointerId,[e.clientX,e.clientY])
  if(old)adjust(gap()/old)
  else if(points.size===1){az-=(e.clientX-p[0])*.009;el=clamp(el+(e.clientY-p[1])*.006,.19,1.47)}
  queue()
 })
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])dialog.addEventListener(ev,e=>points.delete(e.pointerId))
 dialog.addEventListener('wheel',e=>{if(e.target===canvas){e.preventDefault();adjust(Math.exp(-clamp(e.deltaY,-160,160)*.0016));queue()}},{passive:false})
 window.addEventListener('rift-art-ready',()=>{if(!draw)queue()},opts)
 dialog.showModal()
 function lost(){if(!disposed)fallback()}
 canvas.addEventListener('webglcontextlost',lost,{once:true})
 try{draw=forgeLens(canvas)}catch{fallback()}
 observer.observe(canvas);gone.observe(frame.parentNode,{childList:true});metadata()
}
