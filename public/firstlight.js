// Menu film and title sequence. No input, render loop or audio survives in a match.
import {$,brand,logo,icon,col} from './ui.js'
import {drawEntity,ART_BOUNDS} from './art.js'

export const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
// The vector remains a readable fallback if the still is missing or cannot decode.
export function attachMark(node){
 const image=node.querySelector('.citadel')
 if(!image)return
 const ready=()=>{if(image.naturalWidth)image.parentElement?.classList.add('developed')}
 if(image.complete)ready()
 else image.addEventListener('load',ready,{once:true})
}
export function backdrop(){
 // Deterministic placement keeps ambient effects independent of the match seed.
 const motes=Array.from({length:36},(_,i)=>
  `<i style="left:${(i*41)%99}%;top:${25+(i*17)%80}%;--wind:${6+i%8}s;animation-delay:-${(i*3.67)%11}s"></i>`).join('')
 return `<div class="vista" aria-hidden="true">
  <div class="umbra"></div>
  <video id="rain" playsinline muted loop preload="none" disablepictureinpicture></video>
  <div class="grade"></div><div class="embers">${motes}</div>
 </div>
 <div class="mast"><div class="imprint">${brand}<span>6.1 <b>/</b> CROSSING LINES</span></div><div id="tools"></div></div>
 <div id="menu"></div>
 <div class="homeFoot">
  <button type="button" class="collection" data-a="collection" aria-label="Screening room · Six films">
   <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="1"/><path d="M6 4v16m12-16v16M2 9h4m12 0h4M2 15h4m12 0h4M6 12h12"/></svg>
   <span>Screening room</span><span>Films</span>
  </button>
  <button class="screening" aria-label="Watch film · The Seventh Day" data-a="film"><i>${icon('play',18)}</i><div><small>Watch film · 03:24</small>The Seventh Day</div></button>
 </div>`
}

const models=['carrier','goliath','mole']
function project(canvas,lowPower){
 const faction=Number(canvas.dataset.fleet),kind=models[faction],tone=col(faction)
 const strip=canvas.parentNode.classList.contains('briefingArt')
 let draw,active=true,last=0
 // Keep the low-power software path live while the optional 3D lens loads.
 const flat=document.createElement('canvas')
 canvas.before(flat)
 const g=flat.getContext('2d')
 function paint(now){
  if(!active||!canvas.isConnected||document.hidden||!canvas.clientWidth)return
  const ratio=Math.min(devicePixelRatio||1,1.65)
  const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
  const target=draw?canvas:flat
  if(target.width!==w||target.height!==h){target.width=w;target.height=h}
  const t=now/1000,pan=.78+.68*Math.sin(t*.28+faction*.57)
  if(draw){
   try{
    draw(kind,pan,.43+.09*Math.cos(t*.24),strip?1.55:1.15,tone,-.58,strip?[.32,0]:[0,.14])
    flat.hidden=true
    return
   }catch{fallback()}
  }
  const [r,u,d]=ART_BOUNDS[kind],s=Math.min(w/(2*r),h/(u+d))*(strip?1.13:.89)
  g.clearRect(0,0,w,h);g.save()
  g.translate(w*(strip?.65:.5),h*(strip?.5:.43)+(u-d)*.5*s);g.scale(s,s)
  drawEntity(g,{type:kind,p:faction,id:1,a:pan,build:1,hp:1,maxHp:1},tone,t)
  g.restore()
 }
 function fallback(){draw=null;canvas.style.opacity=0;flat.hidden=false}
 canvas.addEventListener('webglcontextlost',fallback,{once:true})
 const observer=new ResizeObserver(()=>paint(last))
 observer.observe(canvas)
 const warm=setTimeout(async()=>{
  if(lowPower||!active||!canvas.isConnected||!canvas.clientWidth)return
  try{
   const {forgeLens}=await import('./foundry-view.js')
   if(!active||!canvas.isConnected||!canvas.clientWidth)return
   draw=forgeLens(canvas)
   paint(last)
  }catch{fallback()}
 },180+faction*65)
 return {
  frame(t){last=t;paint(t)},
  dispose(){
   active=false;clearTimeout(warm);observer.disconnect()
   canvas.removeEventListener('webglcontextlost',fallback)
   if(draw)canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
   draw=null;flat.remove()
  }
 }
}

// Keep the decoded, faction-coloured atlas portrait underneath. Only visible
// cards get a moving pass. Removed cards release their draw surfaces immediately.
function liveCards(paint){
 const cards=new Map(),visible=new Set()
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting&&target.isConnected&&cards.has(target))visible.add(target)
   else visible.delete(target)
  }
 })
 function collect(on){
  for(const [base,info] of cards){
   if(on&&base.isConnected)continue
   observer.unobserve(base);visible.delete(base);cards.delete(base)
   base.style.opacity='';info.layer?.remove()
  }
 }
 return {
  add(base,kind,color){
   if(cards.has(base))return
   cards.set(base,{kind,color,due:0});observer.observe(base)
  },
  collect,
  get count(){return cards.size},
  frame(now){
   if(document.querySelector('#hangar[open]'))return
   for(const base of visible){
    const info=cards.get(base)
    if(!base.isConnected||!info||now<info.due)continue
    if(!info.layer){
     const layer=document.createElement('canvas')
     layer.width=base.width;layer.height=base.height;layer.className='litPortrait'
     layer.setAttribute('aria-hidden','true');base.after(layer);info.layer=layer
    }
    paint(info.layer,info.kind,info.color,now/1000+info.kind.charCodeAt(0)*.17)
    base.style.opacity='0'
    info.due=now+125
   }
  }
 }
}

export function firstLight(prefs,paintIcon){
 const cards=liveCards(paintIcon)
 const home=$('home'),rain=$('rain'),modal=$('modal')
 const projections=new Map()
 rain.muted=true
 let curtain,visible=false,action='',frame=0,stamp=0,introHeard=-Infinity
 const motion=()=>!reduceMotion.matches&&prefs.motion!==false
 const animateHome=()=>motion()&&!navigator.connection?.saveData
 function prepareRain(){
  if(!rain.hasAttribute('src')&&animateHome()){
   rain.preload='auto';rain.src='/firstlight/loop.mp4'
  }
 }
 function tick(now){
  if(document.hidden||!motion()||(!projections.size&&!cards.count)){frame=0;return}
  if(now-stamp>=48){
   for(const p of projections.values())p.frame(now)
   if(cards.count)cards.frame(now)
   stamp=now
  }
  frame=requestAnimationFrame(tick)
 }
 function sync(){
  const running=visible&&!document.hidden&&!curtain&&action!=='film'&&action!=='prologue'
  document.documentElement.classList.toggle('still',!motion())
  if(running&&animateHome()){
   prepareRain()
   if(rain.paused)rain.play().catch(()=>{})
  }else rain.pause()
  cancelAnimationFrame(frame);frame=0
  cards.collect(motion())
  for(const [c,p] of projections){
   if(!visible||!c.isConnected){p.dispose();projections.delete(c)}
  }
  if(running){
   for(const c of modal.querySelectorAll('canvas[data-fleet]')){
    if(c.clientWidth&&!projections.has(c))projections.set(c,project(c,prefs.quality==='essential'||navigator.connection?.saveData))
   }
   if(projections.size||cards.count){
    if(!motion())for(const p of projections.values())p.frame(0)
    else frame=requestAnimationFrame(tick)
   }
  }
  if(cards.count&&!frame&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 rain.onloadeddata=()=>rain.classList.add('exposed')
 rain.onerror=()=>rain.classList.remove('exposed')
 document.addEventListener('visibilitychange',sync)
 reduceMotion.addEventListener('change',()=>{if(!motion())curtain?.removeIntro();sync()})
 // A media policy can require a fresh interaction even for muted loops.
 function retryBackdrop(){
  if(!curtain&&visible&&action!=='film'&&action!=='prologue'&&!document.hidden&&animateHome()&&rain.paused)
   rain.play().catch(()=>{})
 }
 for(const type of ['pointerup','keydown','click'])document.addEventListener(type,retryBackdrop,true)
 function open(force=false,restore){
  if(curtain||!force&&(location.hash||!animateHome()||!prefs.flyover))return
  const box=document.createElement('section')
  box.id='ident';box.setAttribute('aria-label','2086 opening film')
  box.innerHTML=`<video playsinline preload="auto" disablepictureinpicture aria-label="2086 · The Wars Before Us" src="/firstlight/2086-title.mp4"></video>
    <div id="invitation" hidden>
     <div class="openingMark">${logo}</div>
     <button id="playIdent" type="button">${icon('play',16)} Play intro</button>
    </div>
    <button id="identSound" type="button"></button>
    <button id="skipIdent" type="button">Skip intro <kbd>Esc</kbd><i aria-hidden="true">›</i></button>`
  const film=box.querySelector('video'),audio=box.querySelector('#identSound')
  const invitation=box.querySelector('#invitation'),start=box.querySelector('#playIdent')
  const signal=new AbortController()
  let timeout,interacted=false,audibleAt=0,heard=0
  function creditAudio(){
   if(!film.muted&&film.volume>0)heard+=Math.max(0,film.currentTime-audibleAt)
   audibleAt=film.currentTime
  }
  function removeIntro(input=false){
   if(!box.isConnected)return
   clearTimeout(timeout)
   signal.abort()
   creditAudio()
   // A muted autoplay or an instant skip still needs the first musical call.
   if(heard>1.05)introHeard=performance.now()
   film.pause();film.removeAttribute('src');film.load()
   box.remove();curtain=null;home.inert=false
   sync();restore?.(input===true||interacted||heard>1.05)
  }
  function mute(off){
   creditAudio()
   film.muted=off
   audio.innerHTML=icon(off?'mute':'audio')
   audio.setAttribute('aria-label',off?'Enable intro sound':'Mute intro')
  }
  // Some browsers require a tap for *any* video. Show an animated title,
  // with separate playback and skip controls, until the player decides.
  function invite(error){
   if(!box.isConnected)return
   if(error?.name!=='NotAllowedError')return removeIntro()
   clearTimeout(timeout)
   mute(prefs.muted||prefs.music===0)
   invitation.hidden=false
   box.classList.add('waiting')
  }
  function play(user=false){
   if(user)interacted=true
   invitation.hidden=true
   box.classList.remove('waiting')
   clearTimeout(timeout)
   timeout=setTimeout(removeIntro,4500)
   film.play().catch(error=>{
    if(!box.isConnected)return
    if(user)return removeIntro()
    if(film.muted)return invite(error)
    mute(true);film.play().catch(invite)
   })
  }
  curtain={removeIntro}
  home.inert=true
  document.body.append(box)
  attachMark(box)
  sync()
  mute(prefs.muted||prefs.music===0)
  film.volume=Math.min(.9,prefs.music*2.9)
  film.onplaying=()=>{
   box.classList.add('running')
   clearTimeout(timeout)
   timeout=setTimeout(removeIntro,9100)
  }
  film.ontimeupdate=()=>{
   if(film.currentTime>=4.6&&!document.hidden)prepareRain()
  }
  film.onended=film.onerror=removeIntro
  box.onclick=e=>{
   if(start.contains(e.target))play(true)
   else if(audio.contains(e.target)){
    interacted=true
    if(!film.volume)film.volume=.75
    mute(!film.muted);if(invitation.hidden&&film.paused)play(true)
   }else removeIntro(true)
  }
  window.addEventListener('keydown',e=>{
   if(e.key==='Tab'||e.metaKey||e.ctrlKey||e.altKey)return
   const activate=e.key==='Enter'||e.key===' '
   if(activate&&e.target.closest?.('#ident button'))return
   e.preventDefault();e.stopImmediatePropagation()
   if(!invitation.hidden&&activate)play(true)
   else removeIntro(true)
  },{capture:true,signal:signal.signal})
  window.addEventListener('hashchange',removeIntro,{signal:signal.signal})
  play()
 }
 return {
  open,
  get active(){return !!curtain},
  get introHeard(){return introHeard},
  portrait(canvas,kind,color){
   if(!motion())return
   cards.add(canvas,kind,color)
   if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)
  },
  scene(value,kind=''){visible=value;action=kind;sync()},
  sync
 }
}
