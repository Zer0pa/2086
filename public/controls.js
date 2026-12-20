// Density and available space describe a display. The most recent input event
// describes the player. A folded screen can still have a connected mouse.
import {$,icon} from './ui.js'
import {D} from './sim.js'
const primary=globalThis.matchMedia?.('(pointer: coarse), (hover: none)')
let scheme=primary?.matches?'touch':'mouse'
export const controlScheme=()=>scheme
export const direct=e=>e.pointerType==='touch'||e.pointerType==='pen'
export function watchScheme(changed){
 const set=n=>{if(n!==scheme){scheme=n;changed(n)}}
 changed(scheme)
 primary?.addEventListener?.('change',()=>set(primary.matches?'touch':'mouse'))
 document.addEventListener('pointerdown',e=>set(direct(e)?'touch':'mouse'),true)
 document.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&(e.movementX||e.movementY))set('mouse')
 },true)
 document.addEventListener('keydown',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,select,textarea,[contenteditable=true]')&&
   !(e.key===' '&&e.target.closest?.('button'))&&
   /^(?:[acdfghilmoprstuvwxqeb1-9]|arrow\w+| |\+|-|=)$/i.test(e.key))set('mouse')
 },true)
}
export function feedback(b,duration=9){
 if(!b.touchInput||b.prefs.haptic===false||b.review||b.blocked||globalThis.document?.hidden||
    typeof globalThis.navigator?.vibrate!=='function')return
 const now=performance.now()
 if(now-(b.lastBuzz??-100)<75)return
 try{navigator.vibrate(duration);b.lastBuzz=now}catch{}
}
// Admit only a simultaneous touch chord. A moving pinch, pen, long hold,
// replacement contact or fourth finger can never become an order menu.
export function chordDown(b,e,m){
 if(!b.touches.size&&!b.multi)b.chord={began:performance.now(),starts:new Map(),camera:{...b.cam}}
 const a=b.chord
 if(!a)return
 if(e.pointerType!=='touch'||a.starts.size!==b.touches.size||a.starts.size===3||performance.now()-a.began>230){
  b.chord=null;return
 }
 a.starts.set(e.pointerId,m)
 a.triple=a.starts.size===3
}
export function chordMove(b,e,m){
 const a=b.chord?.starts.get(e.pointerId)
 if(a&&Math.hypot(m.x-a.x,m.y-a.y)>12)b.chord=null
}
export function chordUp(b,e,m){
 chordMove(b,e,m)
 if(b.touches.size!==1)return false
 const a=b.chord
 b.chord=null
 if(!a?.triple||performance.now()-a.began>450||b.cameraMode||b.review||b.me.dead||b.blocked)return false
 Object.assign(b.cam,a.camera)
 return true
}
export const touchGuide=[
 ['Quick orders','Tap the battlefield with three fingers or press Orders. With no selection, choose a force. With a unit selected, take all of its type, those in view or Add one and tap another of that type.'],
 ['Guard','Open Orders, choose Guard and tap an area or a friendly building. Your combat units return to their posts after contact. Stop calls off a guard order.'],
 ['Waypoints','Open Orders and choose Waypoints. Tap up to eight stops on the field or minimap, then choose Go. Undo removes a stop. The × discards the plan.'],
 ['City blocks','Send infantry into a vacant or friendly block for protection and covering fire. There is room for ten soldiers plus an Engineer. Select your block to evacuate.'],
 ['Engineers','Train an Engineer at a Barracks. Send one inside a block or use Fortify on a friendly building. Use Capture on a rival ground unit or building and stay close. Holding a rival Factory unlocks its unit plans.'],
 ['Select','Tap a friendly unit or a Land, Air or Sea group. Double-tap a unit to select its type in view.'],
 ['Select an area','Hold until the corners appear, then circle your troops or drag a box. Release to select the marked units. For a hold-free option, choose Select and tap two opposite corners. Touch with a second finger to cancel.'],
 ['Camera','Slide two fingers together to pan without issuing orders. Spread or pinch to zoom around the point between your fingers. The base button takes you home. Move units into the dark to scout.'],
 ['Orders','Tap clear ground to move, a rival to attack or a gold Spire to capture. Choose Attack and tap terrain for a fighting advance. Stop cancels movement.'],
 ['Map','In new skirmishes, build Radar and a powered Satellite to link both maps. Drag the small map to pan. Open Map to review explored ground. Pinch to zoom and tap to look. Fit restores the overview. Choose Move or Attack, then tap a destination. With a Harvester selected, choose Mine and tap a field or Refinery.'],
 ['Research','Open Research next to Orders. Follow either branch. Build a Research Centre after Radar for III. Scout a site for IV. The signals at 06:00 only show where to look.'],
 ['Operate','Keep an Engineer or ground fighter still inside the site ring. Open Research, select your completed IV, then Activate. Hold for 3s. V needs a successful IV on that branch.'],
 ['Tempest','Hold shot watches a patch after III. Move or Stop to cancel. During IV choose Late Salvo, then mark a visible spot. Everyone sees the 4s warning. A shared V lets every side mark a spot inside either ring.'],
 ['Routes','With units selected, switch on Route. Tap successive destinations to queue up to eight waypoints. Switch Route off to give direct orders.'],
 ['Build','Choose Build and a structure. Defences suggest a site. A blocked tap offers clear ground nearby. Tap again to reposition or use Find site. A dashed line marks build range. Hold and drag for a wall. Press Build to confirm or × to cancel.'],
 ['Defend','Tap the Core alarm to select repairs or emergency defence. Flak targets aircraft. Sentries cover ground. Repairs cost 20 credits per second.'],
 ['Production','Hold a card for its cost, role and requirements. Tap to train. Tap a Tier II count to find that unit. Select the producer and use Cancel last to remove an order.'],
 ['Transport','Select infantry and tap your APC to board. Lifts and Landing Craft also take land vehicles. Move to clear land and choose Unload.'],
 ['Unit types','Tap a unit portrait above a mixed selection to isolate that type. On a short landscape screen, tap Types to see the portraits.'],
 ['Squads','Tap + Squad to store a selection. Tap its number to recall it. Hold its number to release the slot. Swipe the group row to see more.'],
 ['Camera view','Tap the camera button to follow your selection. Tap another unit to follow it. Drag to break away. Tap Commands to return.'],
 ['Tempo','Tap 1× to choose a solo speed. Try 0.5× while learning. Online matches share a single clock.'],
 ['Feedback','Settings controls touch vibration on supported browsers, screen shake and the performance display.']
]
const gestureKey='rift_gestures_v46_touch'
const gestures={
 1:['Select troops','Hold and circle. Or tap Select, then two corners.'],
 2:['Quick orders','Tap with three fingers to open Orders and plan a route.']
}
// Keep the drawing on the instrument panel. Neither the drawing nor
// its caption is a touch target on the battlefield.
const gestureArt=`<svg id="coachArt" viewBox="0 0 60 58" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <g class="lasso">
  <path d="M16 28l4-7 4 7-4-2zM29 22l4-7 4 7-4-2zM31 39l4-7 4 7-4-2z" fill="#94e8dc" stroke="#bdfff7" stroke-width="1.2"/>
  <ellipse cx="30" cy="27" rx="24" ry="20" stroke="#ffcb8859" stroke-dasharray="2 4" transform="rotate(-14 30 27)"/>
  <path id="coachLoop" pathLength="1" d="M8 34C1 19 19 7 34 7C55 7 62 33 43 44C29 52 11 45 8 34L13 45" stroke="#ffcb88" stroke-width="2.4"/>
  <circle cx="8" cy="34" r="4" fill="#ffcb88" stroke="#111a1e" stroke-width="1.6"/>
  <circle class="press" cx="8" cy="34" r="7" stroke="#ffcb88" stroke-width="1.3"/>
 </g>
 <g class="chord" stroke="#ffcb88" stroke-width="1.7">
  <circle cx="12" cy="30" r="7"/><circle cx="30" cy="23" r="7"/><circle cx="48" cy="30" r="7"/>
  <path d="M12 28v4M30 21v4M48 28v4" stroke="#bffff2" stroke-width="4"/>
 </g>
</svg>`
export function lesson(b){
 const panel=$('coach'),head=$('coachTitle'),body=$('coachBody')
 const close=$('coachSkip')
 let name,step=0,last='',done=false
 let seen=0,tip=0,remaining=0,previous=0,pauseUntil=0,moved=false,ready=false
 const readTime=new Map()
 function retire(bits){
  if((seen&bits)===bits)return
  seen|=bits
  try{localStorage.setItem(gestureKey,String(seen))}catch{}
  if(tip&bits){
   tip=0;panel.hidden=true;pauseUntil=b.t+1.6
  }
 }
 function display(key,title,copy){
  if(last!==key){
   if(panel.dataset)panel.dataset.tip=String(tip)
   head.textContent=title;body.textContent=copy
   close.title='Dismiss training'
   close.setAttribute?.('aria-label',close.title)
   last=key
  }
  panel.hidden=false
 }
 function save(){try{localStorage.setItem(name,String(step))}catch{}}
 function show(own){
  // Use the existing HUD clock. A hidden page, open menu or interruption
  // must never spend the time the player would have had to read a tip.
  const elapsed=panel.hidden||b.drag||b.touches?.size||document.activeElement===close?
   0:Math.max(0,Math.min(.5,(b.t??0)-previous))
  previous=b.t??0
  const touch=b.touchInput
  if(touch&&b.ordersOpen)retire(2)
  if(done&&(!touch||seen===3)){panel.hidden=true;return}
  const skip=!b.prefs.hints||b.review||b.me.dead||b.s.winner!==null||b.mode||b.cameraMode||b.s.crossing||
   b.practice||b.blocked||b.chartOpen||b.arsenal?.open||b.ordersOpen||b.coreWarning||b.hot>.1||
   b.alerts?.length||b.drag?.held||document.hidden||b.t<pauseUntil||
   ['alarmJump','astraWarning','help','syncNotice','speedMenu','trialOrder'].some(id=>$(id)?.hidden===false)
  if(skip){panel.hidden=true;return}
  const unit=b.selected.some(u=>u.p===b.p&&!D[u.type].building)
  if(step===0&&unit){step=1;save()}
  if(touch&&own&&!(seen&1)){
   let count=0
   for(const u of own)if(u.hp>0&&!u.embarked&&!D[u.type].building&&u.type!=='miner'&&++count>=2)break
   ready=count>=2
  }
  if(touch&&(!b.reduced&&!b.introInterrupted&&b.prefs.flyover&&!b.net&&b.t<2.7)){
   panel.hidden=true;return
  }
  if(touch&&!tip&&!b.drag&&!b.touches?.size){
   if(!(seen&1)&&ready)tip=1
   else if(seen===1&&done&&moved&&unit&&b.selected.length>1&&b.t>18)tip=2
   if(tip)remaining=tip===1?11:8
  }
  if(tip){
   if(tip===2&&(!unit||b.selected.length<2)){panel.hidden=true;return}
   if(last==='gesture'+tip)remaining-=elapsed
   if(remaining<=0){retire(tip);return}
   display('gesture'+tip,...gestures[tip])
   return
  }
  if(done){panel.hidden=true;return}
  let i=step
  if(step===1&&!unit)i=0
  const line=touch?[
   ['Select a force','Tap a unit. Double-tap to select its type in view.'],
   ['Give an order','Tap ground to move. Tap with three fingers to open Orders.'],
   ['See the front','Open Map. Pinch into an area, drag and tap to focus. Fit resets the view.'],
   ['Reinforce','Hold a unit card to inspect it. Tap to train.'],
  ]:[
   ['Select a force','Click a unit or drag a box. Arrows move troops. Shift + arrows pan.'],
   ['Give an order','Right-click to move or attack. O opens Orders. S stops.'],
   ['See the front','V opens the map. Scroll to zoom, drag to pan and click to focus.'],
   ['Reinforce','Hover over a unit card to inspect it. Click to train.'],
  ]
  if(i>=4){done=true;panel.hidden=true;return}
  if(i===2&&b.mapLocked)line[i]=['Scout the field','Move into the dark. '+b.linkIssue()+'.']
  if(b.s.map===10&&(i===0||i===2)){
   const help={
    reactor:['Power the base','Choose Reactor in Build. Place it near your Core to power a Refinery.'],
    refinery:['Start mining','Place a Refinery beside the turquoise crystals. Your Harvester delivers flux automatically.'],
    barracks:['Train infantry','Build Barracks for reinforcements. Send your starting troops to scout.']
   }[b.nextFacility]
   if(help)line[i]=help
  }
  const key=name+i+line[i][1]
  const age=(readTime.get(key)||0)+(last===key?elapsed:0)
  if(age>=9){readTime.set(key,9);panel.hidden=true;return}
  if(age)readTime.set(key,age)
  display(key,(i+1)+' / 4   '+line[i][0],line[i][1])
 }
 function advance(){
  step++;save();show()
 }
 function reset(enabled,remember=false){
  name='rift_controls_v25_'+(b.touchInput?'touch':'mouse')
  step=0;tip=0;pauseUntil=0;moved=false
  if(!remember&&enabled)readTime.clear()
  if(remember||!enabled)try{step=Number(localStorage.getItem(name))||0}catch{}
  try{
   if(!remember&&enabled&&b.touchInput)localStorage.setItem(gestureKey,'0')
   seen=Number(localStorage.getItem(gestureKey))&3
  }catch{if(!remember&&enabled)seen=0}
  done=!enabled||step>=4
  if(!remember&&enabled)save()
  last='';show()
 }
 close.onclick=()=>{
  close.blur?.()
  done=true;step=4;save();panel.hidden=true
  if(b.touchInput)retire(3)
 }
 reset(b.prefs.hints,true)
 return {reset,show,areaUsed(){if(b.touchInput)retire(1)},chart(){if(!done&&step===2)advance()},order(cmd){
  if(b.touchInput&&cmd==='move'&&b.selected.length>1)moved=true
  if(!done&&step<2&&['move','attack','attackMove','load','harvest'].includes(cmd)){
   step=1;advance()
  }else if(!done&&step===2&&['train','build'].includes(cmd))advance()
  else if(!done&&step===3&&cmd==='train')advance()
 }}
}
export function installHelp(b,on){
 const root=$('game'),tip=$('quickTip')
 if(typeof ResizeObserver==='function'&&typeof MutationObserver==='function')installPaging(b,on)
 let timer,target
 const hide=()=>{clearTimeout(timer);target=null;tip.hidden=true}
 const inspect=e=>{
  if(b.touchInput||b.blocked||e.pointerType==='touch')return
  const btn=e.target.closest?.('button[title],button[aria-label],#status [title],#map')
  if(!btn||btn===target||btn.closest('#catalog,#ability,#coach,#techScreen'))return
  hide();target=btn
  timer=setTimeout(()=>{
   if(!btn.isConnected||b.touchInput||b.blocked||b.drag)return
   const text=btn.title||btn.getAttribute('aria-label')
   if(!text)return
   tip.textContent=text;tip.hidden=false
   const r=btn.getBoundingClientRect()
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,r.left+r.width/2-tip.offsetWidth/2))+'px'
   tip.style.top=(r.top>tip.offsetHeight+14?r.top-tip.offsetHeight-6:r.bottom+6)+'px'
  },260)
 }
 on(root,'pointerover',inspect);on(root,'focusin',inspect)
 on(root,'pointerout',e=>{if(!target?.contains(e.relatedTarget))hide()})
 for(const name of ['pointerdown','focusout','wheel'])on(root,name,hide)
 on(b.ctrl.signal,'abort',hide)
}
// Overflow controls work by tap as well as swipe. Recheck only when a row
// is replaced or resized, never on a simulation or render tick.
function installPaging(b,on){
 const root=$('game'),groups=$('groups'),box=$('selection')
 const rows=new Set()
 function sync(row){
  if(!row.clientWidth)return
  const pager=row.lastElementChild?.classList.contains('rowMore')?row.lastElementChild:null
  if(pager)pager.hidden=true
  if(row.scrollWidth<=row.clientWidth+1){
   row.classList.remove('canPage')
   return
  }
  row.classList.add('canPage')
  if(pager)pager.hidden=false
  else{
   const button=document.createElement('button')
   button.className='rowMore'
   button.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 3 7 7-7 7"/></svg>'
   row.append(button)
  }
  describe(row)
 }
 function describe(row){
  const btn=row.lastElementChild
  if(!btn?.classList.contains('rowMore')||btn.hidden)return
  const end=row.scrollLeft+row.clientWidth>=row.scrollWidth-2
  const name=row===groups?'groups':row.classList.contains('actions')?'commands':'unit types'
  btn.classList.toggle('firstPage',end)
  btn.title=(end?'Back to first ':'More ')+name
  btn.setAttribute('aria-label',btn.title)
 }
 // Changing the sticky affordance can itself resize a flex row. Finish
 // layout first so WebKit doesn't enter a ResizeObserver delivery loop.
 let frame=0
 const resize=new ResizeObserver(()=>{
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=0
   for(const row of rows)sync(row)
  })
 })
 function bind(){
  for(const row of rows)if(!row.isConnected){resize.unobserve(row);rows.delete(row)}
  for(const row of [groups,box.querySelector('.actions'),box.querySelector('.subgroup')]){
   if(!row)continue
   if(!rows.has(row)){rows.add(row);resize.observe(row)}
   sync(row)
  }
 }
 const replace=new MutationObserver(entries=>{
  if(entries.some(e=>e.target===box||[...e.addedNodes].some(n=>!n.classList?.contains('rowMore'))))bind()
 })
 replace.observe(groups,{childList:true});replace.observe(box,{childList:true})
 on(root,'scroll',e=>{if(rows.has(e.target))describe(e.target)},{capture:true,passive:true})
 on(root,'click',e=>{
  const btn=e.target.closest('.rowMore')
  if(!btn)return
  const row=btn.parentNode
  const edge=row===groups?$('dispatch').getBoundingClientRect().right:row.getBoundingClientRect().left
  const end=btn.getBoundingClientRect().left
  const target=[...row.children].find(n=>n!==btn&&n.getBoundingClientRect().right>end+1)
  row.scrollLeft=!target||btn.classList.contains('firstPage')?0:row.scrollLeft+Math.max(36,target.getBoundingClientRect().left-edge)
  describe(row)
 })
 on(b.ctrl.signal,'abort',()=>{cancelAnimationFrame(frame);replace.disconnect();resize.disconnect()})
 bind()
}
export function speedMenu(b){
 const picker=$('speedMenu')
 if(!picker.hidden){picker.hidden=true;return}
 const values=b.review?[.5,1,2,4,8]:[.5,.75,1,1.5,2]
 picker.innerHTML=values.map(n=>'<button data-c="pace:'+n+'" aria-pressed="'+(n===b.speed)+'">'+n+'×</button>').join('')
 picker.hidden=false
}
export function controlHTML(){
 return '<div id="speedMenu" role="group" aria-label="Play speed" hidden></div>'+
 '<div id="coach" hidden>'+gestureArt+'<div role="status" aria-atomic="true"><strong id="coachTitle"></strong><span id="coachBody"></span></div><button id="coachSkip" title="Dismiss training" aria-label="Dismiss training">'+icon('close',15)+'</button></div>'+
 '<div role="tooltip" id="quickTip" hidden></div>'
}
