// This is a second view of the actual battlefield. The unit layer follows the
// same visibility filter and sends all commands through the normal order path.
import {$,icon,mark,esc,time} from './ui.js'
import {MAPS,FACTIONS,D,truceTicks} from './sim.js'
import {bridgesFor,worldSize} from './world.js'
import {mapSites} from './arsenal-ui.js'
import {ChartGesture} from './chart-gesture.js'

const sectors=['Citadel','South Gate','North Bank','North Mine','West Gate','East Bank','East Mine','East Gate','West Bank','West Mine']
export function spireName(s,id){
 if(s.map!==9)return 'a Spire'
 return sectors[s.entities.filter(e=>e.type==='spire').findIndex(e=>e.id===id)]||'a Spire'
}
// The disconnected display is drawn independently of the terrain canvas.
// Its moving contact has no relationship to any position in the simulation.
function offline(b,message){
 const c=b.mc,w=c.canvas.width,h=c.canvas.height
 const t=b.reduced?0:b.t
 c.save()
 c.fillStyle='#0d1317';c.fillRect(0,0,w,h)
 c.strokeStyle='#a0cccf11';c.lineWidth=1;c.beginPath()
 for(let x=16;x<w;x+=32){c.moveTo(x,0);c.lineTo(x,h)}
 for(let y=12;y<h;y+=32){c.moveTo(0,y);c.lineTo(w,y)}
 c.stroke()
 c.translate(w/2,99)
 c.save();c.rotate(-.35)
 c.strokeStyle='#ecb87852';c.lineWidth=2
 c.beginPath();c.ellipse(0,0,142,43,0,0,Math.PI*2);c.stroke()
 const phase=t*.65+.3
 c.fillStyle='#efb16a';c.beginPath();c.arc(142*Math.cos(phase),43*Math.sin(phase),4,0,Math.PI*2);c.fill()
 c.restore()
 c.save();c.rotate(.61)
 c.fillStyle='#141c21';c.strokeStyle='#f1c48f';c.lineWidth=3
 c.fillRect(-21,-24,42,48);c.strokeRect(-21,-24,42,48)
 for(const x of [-75,32]){
  c.fillRect(x,-16,43,32);c.strokeRect(x,-16,43,32)
  c.beginPath()
  for(let i=1;i<3;i++){c.moveTo(x+14*i,-16);c.lineTo(x+14*i,16)}
  c.moveTo(x,0);c.lineTo(x+43,0);c.stroke()
 }
 c.beginPath();c.moveTo(-32,0);c.lineTo(-21,0);c.moveTo(21,0);c.lineTo(32,0)
 c.moveTo(0,24);c.lineTo(0,36);c.moveTo(-17,46);c.quadraticCurveTo(0,25,17,46);c.stroke()
 c.restore()
 c.fillStyle='#f6ede0';c.font='bold 31px Ink,sans-serif';c.textAlign='center'
 c.fillText('Satellite offline',0,103)
 c.fillStyle='#e5ba84';c.font='23px Ink,sans-serif'
 c.fillText(message,0,145,w-32)
 c.restore()
}
const lock='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/></svg>'
export function attachMap(b){
 const control=document.createElement('button')
 control.id='chartToggle'
 control.title='Tactical map (V)'
 control.setAttribute('aria-label','Tactical map')
 control.innerHTML=icon('full',16)+'<span>Map</span><kbd>V</kbd>'
 $('status').insertBefore(control,$('tempo'))
 const cover=document.createElement('div')
 cover.id='chartScreen';cover.hidden=true
 cover.innerHTML=`<section>
  <header>
   <h2>${esc($('mapName')?.textContent||MAPS[b.s.map].name)}</h2><span class="chartBrief"></span>
   <div id="chartZoom" role="group" aria-label="Tactical map zoom">
    <button id="chartOut" data-factor="0.6666666666666666" aria-label="Zoom out" title="Zoom out (−)">${icon('minus',16)}</button>
    <button id="chartFit" data-factor="0" aria-label="Fit whole map" title="Fit whole map (0)">Fit <small id="chartLevel">1×</small></button>
    <button id="chartIn" data-factor="1.5" aria-label="Zoom in" title="Zoom in (+)">${icon('plus',16)}</button>
   </div>
   <button id="chartClose" aria-label="Close tactical map" title="Close map (V)">${icon('close',18)}</button>
  </header>
  <canvas width="1248" height="832" id="chartLarge" aria-label="Live tactical map" aria-describedby="chartHint"></canvas>
  <div id="chartOrders" role="group" aria-label="Map action"><button data-aim="look">Look</button><button data-aim="move">Move</button><button data-aim="attack">Attack</button><button data-aim="harvest" hidden>Mine</button><button id="chartWeapon" hidden></button></div>
  <div class="chartKeys" id="chartHint"></div>
 </section>`
 $('game').append(cover)
 if(b.s.dominion){
  const scoreboard=document.createElement('button')
  scoreboard.id='objective';scoreboard.title='Hold six Spires for 90 consecutive seconds or destroy both enemy Cores. Open the tactical map.'
  $('game').append(scoreboard)
  scoreboard.onclick=()=>toggle()
 }
 const canvas=$('chartLarge'),w=canvas.width,h=canvas.height
 const view=new ChartGesture(),orders=$('chartOrders'),keys=cover.querySelector('.chartKeys')
 const brief=cover.querySelector('.chartBrief'),controls=$('chartZoom')
 const side=worldSize(b.s.map)
 let c,cached,cacheKey='',labelScale=1,aim='look',scheduled=false
 b.refreshChart=()=>{cacheKey='';refresh()}
 canvas.addEventListener('contextrestored',b.refreshChart,{signal:b.ctrl.signal})
 // Limit a burst of pinch or wheel events to one paint per display frame.
 function refresh(){
  if(scheduled||cover.hidden||b.mapLocked)return
  scheduled=true
  requestAnimationFrame(()=>{
   scheduled=false
   if(!cover.hidden&&!b.mapLocked&&!b.ctrl.signal.aborted)large(b.s)
  })
 }
 function measureChart(){
  if(cover.hidden)return
  labelScale=Math.max(1,Math.min(2.22,780/Math.max(1,canvas.clientWidth)))
  refresh()
 }
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(measureChart)
  observer.observe(canvas)
  b.ctrl.signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
 }
 function chartBackground(){
  const key=view.x+'/'+view.y+'/'+view.z
  if(cacheKey===key)return
  cacheKey=key
  if(!cached){
   cached=document.createElement('canvas')
   cached.width=w;cached.height=h
   cached.addEventListener('contextrestored',b.refreshChart,{signal:b.ctrl.signal})
  }
  const bg=cached.getContext('2d'),src=b.terrain
  // Crop directly from the detailed battlefield. Never magnify the small
  // overview texture or allocate an eight-times-larger intermediate canvas.
  bg.imageSmoothingQuality='high'
  bg.drawImage(src,view.x*src.width,view.y*src.height,src.width/view.z,src.height/view.z,0,0,w,h)
  bg.fillStyle='#020c1438';bg.fillRect(0,0,w,h)
  bg.strokeStyle='#b2d6dd2c';bg.lineWidth=1.4;bg.font='17px Code';bg.fillStyle='#d7ecf681'
  for(let j=0;j<6;j++){
   const x=(j/6-view.x)*w*view.z,y=(j/6-view.y)*h*view.z
   bg.beginPath();bg.moveTo(x,0);bg.lineTo(x,h);bg.moveTo(0,y);bg.lineTo(w,y);bg.stroke()
   bg.fillText('ABCDEF'[j],x+w/12*view.z,22);bg.fillText(String(j+1),9,y+h/12*view.z)
  }
  $('chartOut').disabled=view.z===1;$('chartIn').disabled=view.z===8
  $('chartFit').disabled=view.z===1
  const scale=view.z.toFixed(1).replace(/\.0$/,'')+'×'
  $('chartLevel').textContent=scale
  canvas.dataset.zoomed=view.z>1?'yes':'no'
 }
 b.cancelChart=()=>{view.clear();canvas.classList.remove('chartDrag')}
 // A field command can still be armed when the chart opens. The pressed
 // control, hint, and actual tap must all describe that same command.
 const fieldModes=['move','attack','rally','ability','hold','late']
 const mapAction=()=>fieldModes.includes(b.mode)?b.mode:orders.hidden?'look':aim
 orders.onclick=e=>{
  const mode=e.target.dataset.aim
  if(cover.hidden||b.mapLocked||!mode||mode===mapAction())return
  b.cancelChart()
  if(b.mode)b.setMode('')
  aim=mode
  large(b.s)
 }
 function toggle(on=cover.hidden){
  if(on&&(b.blocked||b.cameraMode||b.arsenal?.open))return
  if(on&&b.mapLocked){
   const issue=b.linkIssue()
   b.notify('Map locked · '+issue+(issue.includes('Satellite')?'':' · Radar unlocks the Satellite'),'#efb16a')
   return
  }
  b.introInterrupted=true;b.cancelGesture()
  if(on&&!fieldModes.includes(b.mode)&&!['build','waypoints'].includes(b.mode))b.setMode('')
  control.setAttribute('aria-pressed',String(on));cover.hidden=!on
  b.chartOpen=on;b.needsPaint=true
  if(on){
   c??=canvas.getContext('2d',{alpha:false})
   view.fit();measureChart()
   aim='look'
   b.lesson?.chart?.()
   $('help').hidden=true;large(b.s)
  }
 }
 let issue,signalAt=0
 b.syncLink=()=>{
  if(!b.s.horizon)return
  const next=b.linkIssue()
  if(issue===next)return
  const changed=issue!==undefined&&!!issue!==!!next
  issue=next
  b.prevMap=null
  control.innerHTML=(issue?lock:icon('full',16))+'<span>Map</span><kbd>V</kbd>'
  control.title=issue||'Tactical map (V)'
  control.setAttribute('aria-label',issue?'Map locked. '+issue:'Tactical map')
  control.setAttribute('aria-disabled',String(!!issue))
  const mini=b.mc.canvas
  mini.title=issue||'Drag to pan · Right-click to order · Shift adds waypoints'
  mini.setAttribute('aria-label',issue||'Tactical map')
  mini.setAttribute('aria-disabled',String(!!issue))
  if(b.s.dominion)$('objective').title=issue||'Hold six Spires for 90 consecutive seconds or destroy both enemy Cores. Open the tactical map.'
  if(issue){
   // Losing the last powered building revokes pending taps, drags, zoom
   // and any scheduled map redraw, including during network catch-up.
   if(b.chartOpen)toggle(false)
   if(changed)b.resetAux?.()
   view.fit();cached=null;cacheKey=''
   c?.clearRect(0,0,w,h)
   offline(b,issue);signalAt=b.t+.1
  }
  if(changed&&b.shroud)b.notify(issue?'Satellite offline · '+issue:'Satellite linked · tactical map available',issue?'#efb16a':b.color)
 }
 b.syncLink()
 control.onclick=()=>toggle()
 $('chartClose').onclick=()=>toggle(false)
 cover.onclick=e=>{if(e.target===cover)toggle(false)}
 cover.oncontextmenu=e=>e.preventDefault()
 function scale(f){
  b.cancelChart()
  if(!f)view.fit()
  else view.zoom(null,f)
  refresh()
 }
 controls.onclick=e=>{
  const node=e.target.closest('button')
  if(node&&!b.blocked&&!b.mapLocked&&!cover.hidden)scale(Number(node.dataset.factor))
 }
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(b.blocked||b.mapLocked||cover.hidden)return
  b.cancelChart();view.wheel(e,canvas.getBoundingClientRect());refresh()
 },{passive:false,signal:b.ctrl.signal})
 canvas.onpointerdown=e=>{
  if(b.blocked||b.mapLocked||cover.hidden||e.button>2)return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  view.down(e,canvas.getBoundingClientRect())
 }
 canvas.onpointermove=e=>{
  if(b.blocked||b.mapLocked||cover.hidden||!view.contacts.has(e.pointerId))return
  if(view.move(e,canvas.getBoundingClientRect())){
   canvas.classList.add('chartDrag');refresh()
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(view.contacts.has(e.pointerId))b.cancelChart()
 }
 canvas.onpointerup=e=>{
  if(b.blocked||b.mapLocked||cover.hidden){b.cancelChart();return}
  const r=canvas.getBoundingClientRect()
  const at=view.up(e,r,side)
  if(!view.contacts.size)canvas.classList.remove('chartDrag')
  if(at)command(e,at,r)
  else refresh()
 }
 function command(e,at,r){
  if(b.blocked||b.mapLocked||e.button===1)return
  const action=mapAction(),mode=action==='look'?'':action
  if(mode==='harvest'||e.button===2&&!mode&&b.selected.some(u=>u.p===b.p&&u.type==='miner')){
   // Use actual screen distance, including chart zoom. Only snap to
   // a visible deposit or friendly refinery, never to a hidden seam.
   let best=b.touchInput?15:8
   let nearest
   const consider=o=>{
    const d=Math.hypot((o.x-at.x)*r.width/side,(o.y-at.y)*r.height/side)*view.z
    if(d<best){best=d;nearest=o}
   }
   for(const o of b.s.ore)if(b.oreVisible(o))consider(o)
   for(const u of b.s.entities)if(u.type==='refinery'&&u.p===b.p)consider(u)
   if(nearest){at.x=nearest.x;at.y=nearest.y}
  }
  if(b.touchInput&&['move','attack'].includes(mode)&&b.selected.some(u=>u.p===b.p&&!D[u.type].building&&D[u.type].domain!=='sea')){
   // The diamond and its touch target share the same centre at every scale.
   let best=13,nearest
   for(const sp of b.s.entities)if(sp.type==='spire'&&(!b.shroud||b.intel.spires[sp.id])){
    const dist=Math.hypot((sp.x-at.x)*r.width/side,(sp.y-at.y)*r.height/side)*view.z
    if(dist<best){best=dist;nearest=sp}
   }
   if(nearest){at.x=nearest.x;at.y=nearest.y}
  }
  if(!b.review&&(e.button===2||mode)){
   if(b.mode&&e.button===2)b.setMode('')
   else if(b.selected.length||b.mode==='ability')b.order(at,mode,e.shiftKey,true)
   else b.focus(at)
  }else b.focus(at)
  if(!e.shiftKey)toggle(false)
 }
 document.addEventListener('keydown',e=>{
  if(b.blocked||b.cameraMode||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key.toLowerCase()
  if(key==='v'||!cover.hidden&&key==='escape'){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle()
  }else if(!cover.hidden){
   if(['+','=','-','0'].includes(key)){
    e.preventDefault();e.stopImmediatePropagation();scale(key==='0'?0:key==='-'?1/1.4:1.4)
   }else if(key.startsWith('arrow')){
    e.preventDefault();e.stopImmediatePropagation();b.cancelChart()
    view.pan(key==='arrowleft'?-.125:key==='arrowright'?.125:0,key==='arrowup'?-.125:key==='arrowdown'?.125:0)
    refresh()
   }else if(key===' '&&e.target?.closest?.('button'))return
   else if(['c','p','g','h',' ','b','u','t'].includes(key))toggle(false)
   else if(['a','m','r','q'].includes(key))refresh() // Battle.key owns order eligibility.
  }
 },{capture:true,signal:b.ctrl.signal})
 function text(value,x,y,color,size=18){
  c.font='bold '+Math.round(size*labelScale)+'px Ink,sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=5*labelScale
  c.strokeStyle='#091118';c.strokeText(value,x,y);c.fillStyle=color;c.fillText(value,x,y)
 }
 function large(s){
  if(b.mapLocked||cover.hidden)return
  const terrain=b.shroud?b.bridgeView:s
  const live=new Set(terrain.entities.filter(e=>e.type==='bridge'&&e.hp>0&&(!b.shroud||e.known)).map(e=>e.bridgeIndex))
  chartBackground()
  c.drawImage(cached,0,0)
  const width=w*view.z,height=h*view.z,sx=width/side,sy=height/side
  c.save();c.translate(-view.x*width,-view.y*height)
  for(const [j,bridge] of bridgesFor(s.map).entries()){
   if(b.observation?.view?.theatre===6&&j===1)continue
   if(b.shroud&&!b.intel.bridges[j])continue
   const x=bridge.x*sx,y=bridge.y*sy
   c.save();c.translate(x,y);c.scale(sx,sy);c.rotate(bridge.a)
   c.fillStyle=live.has(j)?'#adb3a6':'#ff8053'
   if(live.has(j)){
    c.fillRect(-bridge.length/2,-.62,bridge.length,1.24)
    c.fillStyle='#353436';c.fillRect(-bridge.length/2,-.38,bridge.length,.76)
   }else{c.rotate(Math.PI/4);c.fillRect(-1.4,-.23,2.8,.46);c.fillRect(-.23,-1.4,.46,2.8)}
   c.restore()
  }
  if(!b.review&&!b.me.dead){
   if(b.fogUnavailable){c.fillStyle='#081521';c.fillRect(0,0,width,height)}
   else {c.globalAlpha=b.shroud?1:s.frontier?.71:.48;c.drawImage(b.fog,0,0,width,height);c.globalAlpha=1}
  }
  const marked=new Set()
  for(const o of s.ore)if(b.oreVisible(o)){
   const x=o.x*sx,y=o.y*sy
   c.fillStyle=o.rich?'#ffda5f':'#75ecd2';c.fillRect(x-3,y-3,6,6)
   if(o.rich&&!marked.has(o.field)){
    marked.add(o.field)
    c.beginPath();c.arc(x,y,10*Math.sqrt(labelScale),0,2*Math.PI)
    c.strokeStyle='#222015';c.lineWidth=5;c.stroke()
    c.strokeStyle='#ffda5f';c.lineWidth=2.6;c.stroke()
   }
  }
  for(const e of b.known||[]){
   if(e.type==='bridge'||e.type==='spire')continue
   const r=(D[e.type].building?5:3.8)*Math.sqrt(labelScale)
   const x=e.x*sx,y=e.y*sy
   c.fillStyle=b.col(e.p);c.strokeStyle='#061421';c.lineWidth=1
   c.fillRect(x-r,y-r,r*2,r*2);c.strokeRect(x-r,y-r,r*2,r*2)
  }
  const spires=s.entities.filter(e=>e.type==='spire')
  for(const [i,e] of spires.entries()){
   const x=e.x*sx,y=e.y*sy
   if(b.shroud&&!b.intel.spires[e.id])continue
   const seen=!b.shroud&&s.map!==10||b.know(e)
   c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=b.col(seen?e.p:-1);c.strokeStyle='#07141b';c.lineWidth=4
   c.scale(labelScale,labelScale);c.fillRect(-9,-9,18,18);c.strokeRect(-9,-9,18,18);c.restore()
   if(seen&&e.capture>0){c.beginPath();c.arc(x,y,18*labelScale,-1.57,Math.PI*2*e.capture-1.57);c.strokeStyle=b.col(e.captureP);c.lineWidth=3;c.stroke()}
   if(s.map===9){
    const small=labelScale>1.55
    const name=small?['Citadel','South','N. Bank','N. Mine','West','E. Bank','E. Mine','East','W. Bank','W. Mine'][i]:sectors[i]
    text(name.toUpperCase(),x,y-20*labelScale,b.col(seen?e.p:-1))
   }
  }
  s.starts.forEach((pt,i)=>{
   if(!b.knowsBase(i))return
   const x=pt.x*sx,y=pt.y*sy
   const label=s.players[i].dead?'OUT':i===b.p&&!b.review?'YOUR CORE':FACTIONS[s.players[i].faction].name.toUpperCase()
   text(label,x,y+Math.min(76,39*labelScale),b.col(i),20)
  })
  for(const u of b.selected){
   c.strokeStyle='white';c.lineWidth=1.75;c.beginPath();c.arc(u.x*sx,u.y*sy,8*Math.sqrt(labelScale),0,7);c.stroke()
  }
  const lead=b.selected.find(u=>u.p===b.p&&(u.goal||u.rally))
  if(lead){
   c.setLineDash([8,5]);c.strokeStyle='#fff';c.beginPath();c.moveTo(lead.x*sx,lead.y*sy)
   for(const pt of [lead.goal||lead.rally,...(lead.waypoints||[])])c.lineTo(pt.x*sx,pt.y*sy)
   c.stroke();c.setLineDash([])
  }
  const a=b.w/b.cam.z/48*sx,d=b.h/b.cam.z/32*sy
  for(const alert of b.pulses)if(alert.end>b.t&&!alert.label){c.strokeStyle=alert.color;c.beginPath();c.arc(alert.x*sx,alert.y*sy,7+13*Math.min(1,alert.end-b.t),0,Math.PI*2);c.stroke()}
  if(s.astra)mapSites(c,b,sx,sy,labelScale)
  c.strokeStyle='#ffffffd9';c.lineWidth=2.5;c.strokeRect(b.cam.x*sx-a/2,b.cam.y*sy-d/2,a,d)
  c.restore()
  // Count discoveries even after the last crystal in a field is mined.
  const surveyed=s.frontier&&!b.review&&!b.me.dead&&s.winner===null?
    (b.me.fields||0).toString(2).split('1').length-1:marked.size
  const rule=s.spireRace?'Spire Race · 30:00–45:00 · 1 pt/s each':s.frontier?'Gold flux +50%   /   '+surveyed+' of 9 fields':s.dominion?'Dominion · 6 Spires for 90s':s.crossing?'Hold the South Spire for 45s':'Last Core standing'
  if(brief.textContent!==rule)brief.textContent=rule
  const eligible=!b.review&&!b.me.dead&&b.selected.some(u=>u.p===b.p&&!D[u.type].building)
  const combat=eligible&&b.selected.some(u=>u.p===b.p&&!D[u.type].building&&D[u.type].damage)
  const miners=eligible&&b.selected.some(u=>u.p===b.p&&u.type==='miner')
  for(const button of orders.children){
    if(button.dataset.aim==='harvest')button.hidden=!miners
    if(button.dataset.aim==='attack')button.hidden=!combat
  }
  if(!miners&&aim==='harvest'||!combat&&aim==='attack')aim='look'
  const weapon=$('chartWeapon'),armed=b.mode==='hold'||b.mode==='late'
  weapon.hidden=!armed
  if(armed&&weapon.dataset.aim!==b.mode){
   weapon.dataset.aim=b.mode
   weapon.textContent=b.mode==='hold'?'Hold shot':'Late Salvo'
  }
  orders.hidden=(!b.touchInput&&!armed)||!eligible||['rally','ability','build','waypoints'].includes(b.mode)
  const chosen=mapAction()
  for(const btn of orders.children)btn.setAttribute('aria-pressed',String(btn.dataset.aim===chosen))
  const action=({look:'to look',hold:'to hold a shot',late:'to fire a Late Salvo',harvest:'a field or Refinery',attack:'to attack',rally:'to rally',ability:'to use power',move:'to move'})[chosen]||'to look'
  // A tablet may have opened the chart with a keyboard or mouse. Keep
  // the compact touch instructions on narrow, touch-capable displays.
  const touchHints=b.touchInput||globalThis.navigator?.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<=680
  const bridges=live.size+(b.shroud?' known':'')+(live.size===1?' bridge':' bridges')
  let hints=touchHints?
   'Pinch to zoom · Drag to pan · Tap '+action+' · ◆ Spire':
   'Scroll to zoom · Drag to pan · Click '+action+
    (combat&&chosen!=='attack'?' · A then click to attack':'')+
    (eligible?' · Right-click to move · Shift queues':'')+' · V closes · ◆ Spire · '+bridges
  if(s.frontier&&touchHints)hints='Pinch · Drag · Tap '+action+' · Gold +50%'
  if(keys.textContent!==hints)keys.textContent=hints
 }
 const countdown=b.shroud&&b.s.map!==10&&!b.dispatchUI&&!b.s.spireRace
 let truce
 if(countdown&&!b.s.dominion){
  truce=document.createElement('div')
  truce.id='objective';truce.className='reach'
  truce.innerHTML='<b></b><span></span>'
  $('game').append(truce)
 }
 function peace(s){
  if(!countdown||!b.shroud){if(truce)truce.hidden=true;return ''}
  const remaining=Math.ceil(truceTicks(s)/10)
  if(!b.practice?.rear&&b.peaceRemaining>0&&!remaining)b.notify('Ceasefire over · weapons live','#ffbc87')
  else if(b.peaceRemaining>30&&remaining<=30)b.notify('Weapons live in 30 seconds','#ffcb89')
  b.peaceRemaining=remaining
  const notice=remaining?'Ceasefire '+time(remaining*10):''
  if(truce){
   truce.hidden=!remaining
   const hint=issue?'Scout to reveal terrain · Roads +20%':'Satellite linked · Map available'
   if(truce.firstElementChild.textContent!==notice)truce.firstElementChild.textContent=notice
   if(truce.lastElementChild.textContent!==hint)truce.lastElementChild.textContent=hint
   truce.classList.toggle('final',remaining<=30)
  }
  return notice
 }
 let priorLeader=b.s.crownOwner,priorLeft=91
 const hud=(s)=>{
  b.syncLink()
  if(issue&&!b.reduced&&b.t>=signalAt&&!b.cameraMode){offline(b,issue);signalAt=b.t+.1}
  const clock=peace(s)
  if(!cover.hidden)large(s)
  if(!s.dominion)return
  const row=$('objective');if(!row)return
  const leader=s.crownOwner,left=Math.ceil((900-s.crownTicks)/10)
  if(!b.review&&!s.players[b.p].dead&&s.winner===null){
   if(priorLeader!==leader){
    if(leader===-1)b.notify('Dominion interrupted · clock reset','#ffd998')
    else b.notify(leader===b.p?'Hold your six Spires for 90s':s.players[leader].name+' holds six · recapture a Spire',b.col(leader))
   }else if(leader!==-1&&priorLeft>15&&left<=15)b.notify('Dominion · 15 seconds left',b.col(leader))
  }
  priorLeader=leader;priorLeft=left
  // Only the victory clock is public. Keep rival gains out of the
  // command bar until a faction triggers that clock.
  const scores=s.players.map((p,i)=>!b.shroud||i===b.p?p.spires:leader===i?'6+':'–')
  const key=[leader,left,clock,...scores].join('/')
  if(row.dataset.key===key)return
  row.dataset.key=key
  row.classList.toggle('truce',!!clock)
  row.innerHTML='<strong>◆ DOMINION</strong>'+s.players.map((p,i)=>'<span class="stand '+(leader===i?'holding':'')+'" style="--tone:'+b.col(i)+';--progress:'+(i===leader?s.crownTicks/9:0)+'%">'+mark(p.faction,17)+(i===b.p&&!b.review?'You':FACTIONS[p.faction].name)+' <b>'+scores[i]+'</b></span>').join('')+
    '<em>'+(clock||(leader<0?'Hold 6 for 90s':esc(s.players[leader].name)+' · '+left+'s to victory'))+'</em>'
 }
 const prev=b.callbacks.onHUD
 b.callbacks.onHUD=(s,game)=>{prev?.(s,game);hud(s)}
 hud(b.s)
}
