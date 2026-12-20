// One local War room exercise. Only an order starts the isolated simulation.
// The board shows the positions already reached, never the rest of a route.
import {openingPreview,openingPath} from './opening-path.js'
import {col,icon} from './ui.js'

const names={compact:'Compact',wide:'Wide',road:'Open road'}
const routes={gap:'Through the opening',outside:'Around the end',direct:'Across open ground'}
const seconds=t=>(t/10).toFixed(1)+' s'
const tile=38,px=x=>220+tile*x,py=y=>200+tile*y
const coord=({x,y})=>px(x).toFixed(2)+','+py(y).toFixed(2)

const court=`
<defs>
 <pattern id="survey54" x="30" y="10" width="38" height="38" patternUnits="userSpaceOnUse">
  <path d="M0 38V0H38" stroke="#93ddda" opacity=".19" fill="none"/>
  <path d="M0 4V0H4" stroke="#b4f5e9" opacity=".34" fill="none"/>
 </pattern>
 <linearGradient id="steel54" x2=".3" y2="1">
  <stop stop-color="#adbcb6"/><stop offset=".15" stop-color="#647b7a"/>
  <stop offset=".8" stop-color="#465455"/><stop offset="1" stop-color="#253239"/>
 </linearGradient>
 <path id="ridge54" d="M-24 364 Q50 362 42 300 T36 207 Q27 174 51 158 Q75 141 71 124 T103 71 Q167 52 144 -20"/>
 <g id="post54" stroke-linejoin="round">
  <path d="M-19 -14L-14 -19H14L19 -14V17L14 23H-15L-19 17Z" fill="#071219" stroke="#020608" stroke-width="2"/>
  <path d="M-18 -14L-14 -18H14L18 -14V12L13 17H-14L-18 12Z" fill="url(#steel54)" stroke="#bbccc8"/>
  <path d="M-12 -13H12V12H-12Z" fill="#263943" stroke="#121f24" stroke-width="2"/>
  <path d="M-11 -12H11L3 -4H-3ZM-11 11H11L3 3H-3Z" fill="#526568"/>
  <path d="M-11 -17H11M-11 15H11" stroke="#bffff6" stroke-width="3"/>
  <path d="M-5 -5H5V4H-5Z" fill="#0e171d" stroke="#899b99"/>
  <path d="M-3 0H3" stroke="#ffca77" stroke-width="2"/>
 </g>
</defs>
<g fill="none" stroke="#82b79f" stroke-width="1.1" opacity=".19">
 ${Array.from({length:9},(_,i)=>`<use href="#ridge54" x="${-12*i}" y="${-5*i}"/><use href="#ridge54" transform="translate(${440+14*i} ${440+10*i}) rotate(180)"/>`).join('')}
</g>
<path d="M0 0H440V400H0Z" fill="url(#survey54)"/>
<path d="M0 0H440V86H0Z" fill="#ffc464" opacity=".08"/>
<path d="M0 86H440" stroke="#ffd184" stroke-width="3" stroke-dasharray="14 5"/>
<g fill="none" stroke="#ffdc99" stroke-width="2.6" transform="translate(220 48)">
 <path d="M-15 -2V-15H-2M2 -15H15V-2M15 2V15H2M-2 15H-15V2"/>
 <path d="M-8 0H8M0 -8V8" stroke-width="3.5"/>
</g>`

// The Harvester has treads and a square hopper. Both Skimmers have a bow
// and a different stroke pattern, so colour is never the only distinction.
function vehicle(p){
 return p?`<path d="M0 -18L13 10L9 15L0 11L-9 15L-13 10Z" fill="currentColor" stroke="#071218" stroke-width="2"/>
  <path d="M0 -10L6 5L0 8L-6 5Z" fill="#273336" stroke="#060c10" stroke-width="1.5"/>
  <path d="M-5 7H5" stroke="white" stroke-width="2"/>`:
  `<path d="M-17 -14H17V15H-17Z" fill="#263337" stroke="#070d11" stroke-width="4"/>
  <path d="M-14 -13V14M14 -13V14" stroke="#b0c5c4" stroke-width="5" stroke-dasharray="3 2"/>
  <path d="M-11 -12L-7 -18H7L11 -12V16L7 19H-7L-11 16Z" fill="currentColor" stroke="#06131b" stroke-width="2"/>
  <path d="M-7 -12H7L9 -6H-9ZM-7 0H7V13H-7Z" fill="#1a3033" stroke="#08181b" stroke-width="1.4"/>
  <path d="M-4 4H4M-4 9H4" stroke="#c1d4cd" stroke-width="2.4"/>
  <path d="M-9 -15H-5M5 -15H9" stroke="#ffffcf" stroke-width="4"/>`
}

function mapBoard(map,view,waypoint){
 const {walls,tracks}=view
 const gap=walls.length?(walls[2].x-walls[2].r)*tile:0
 const layers=tracks.slice().reverse()
 map.innerHTML=court+
  (tracks.length>1?'<path d="M0 314H440" stroke="#e9e4d9" stroke-width="2" stroke-dasharray="5 6"/>':'')+
  (gap?`<path d="M${220-gap} 187v26M${220+gap} 187v26" stroke="#9cf2e1" stroke-width="3"/>`:'')+
  walls.map(w=>`<use href="#post54" x="${px(w.x)}" y="${py(w.y)}"/>`).join('')+
  layers.map(({p,points})=>`<circle cx="${px(points[0].x)}" cy="${py(points[0].y)}" r="10" fill="#0c1719" stroke="${col(p)}" stroke-width="3"/>
   <polyline data-seat="${p}" fill="none" stroke="${col(p)}" stroke-width="${p?4.5:6}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${p===1?'10 8':p===2?'1 8':'none'}"/>`).join('')+
  (waypoint?'<path d="M220 186L234 200L220 214L206 200Z" fill="#192525" stroke="#ffe5aa" stroke-width="3"/><circle cx="220" cy="200" r="4" fill="#ffd98b"/>':'')+
  layers.map(({p})=>`<g data-craft="${p}" color="${col(p)}">${vehicle(p)}</g>`).join('')
 const fleet=tracks.map(({p,points})=>({
  p,points,positions:points.map(coord),
  line:map.querySelector('[data-seat="'+p+'"]'),
  craft:map.querySelector('[data-craft="'+p+'"]')
 }))
 // Interpolate only between adjacent 10 Hz samples. No predicted chords.
 return tick=>{
  const i=Math.floor(tick),f=tick-i
  for(const {p,points,positions,line,craft} of fleet){
   const a=points[i],b=points[i+1]||a
   const pos=f?coord({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}):positions[i]
   const tail=positions.slice(0,i+1)
   if(f)tail.push(pos)
   if(i||f)line.setAttribute('points',tail.join(' '))
   let angle=p?180:0
   if(i||f){
    const prev=f?a:points[i-1],next=f?b:a
    if(prev.x!==next.x||prev.y!==next.y)angle=Math.atan2(next.x-prev.x,prev.y-next.y)*180/Math.PI
   }
   craft.setAttribute('transform','translate('+pos+') rotate('+angle+')')
  }
 }
}

const styles=`
#modal.opening54{width:min(100%,850px);max-height:100%;padding:clamp(14px,3dvh,26px)}
#modal.opening54 header{margin:0 0 16px}
#modal.opening54 header button{width:44px;height:44px}
#modal.opening54 #screenTitle{font-size:clamp(21px,3.8dvh,35px)}
#homeDrill{display:grid;grid-template-columns:minmax(0,1.26fr) minmax(293px,1fr);gap:clamp(14px,2.3vw,28px);align-items:center}
#homeDrill figure{
 position:relative;margin:0;min-width:0;overflow:hidden;border:1px solid #91bdb456;
 background:var(--filmgrain),radial-gradient(ellipse at 57% 58%,#203c40,#121f26 70%,#0d1218);
 box-shadow:inset 0 0 26px #05080b78
}
#homeDrill .returnMap{width:100%;height:100%}
#homeDrill figure span{
 position:absolute;color:#ffda9c;font:12px/1.2 Code,monospace;letter-spacing:.08em;
 text-transform:uppercase;text-shadow:0 1px 4px #000
}
#homeDrill .toHome{left:3%;bottom:80%}
#homeDrill .away{right:3%;top:80%;color:#e0e1de}
#homeDrill .watch{right:3%;top:3%;font-size:15px;letter-spacing:0;text-transform:none}
#homeDrill .desk,#homeDrill .inputs{display:grid;gap:14px;min-width:0}
#homeDrill [role=status]{display:grid;gap:7px}
#homeDrill .pass{color:#f5c990;font:12px/1.35 Code,monospace;text-transform:uppercase;letter-spacing:.08em}
#homeDrill strong{font:400 clamp(20px,2.4vw,25px)/1.2 Ink,sans-serif;text-wrap:balance}
#homeDrill p{font-size:15px;line-height:1.4}
#homeDrill .choice{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}
#homeDrill button{
 min-width:44px;min-height:44px;padding:8px 3px;gap:6px;font:14px Ink,sans-serif;
 border-color:#c9d6d64a;background-color:#adced907
}
#homeDrill .shapes button{flex-direction:column;font-size:14px}
#homeDrill [aria-pressed=true],#homeDrill [aria-expanded=true]{
 background:#f1b56616;color:#ffce8e;border-color:#efb16a;box-shadow:inset 0 -2px #efb16a
}
#homeDrill .orders button{flex-direction:column;gap:3px;background:#21282b;color:var(--ivory);border-color:#daa97696;font-weight:bold}
#homeDrill .orders button:first-child{background:linear-gradient(115deg,#ffd49c,#edb373);border-color:#ffdb9e;color:#121515}
#homeDrill .orders button:first-child:focus-visible{outline:2px solid #131719;outline-offset:-4px}
#homeDrill .orders button:hover{border-color:#fff4d0;filter:brightness(1.1)}
#homeDrill .orders small{font:12px Ink,sans-serif}
#homeDrill .gap{font:13px Code,monospace;color:#bfcece;text-align:center;margin-top:8px}
#homeDrill .extra{grid-auto-columns:auto;grid-template-columns:1fr auto}
#homeDrill .extra button{color:#ffcf99;border-color:transparent;background:transparent;padding-inline:9px}
#homeDrill .times{display:grid;gap:4px;font:13px/1.4 Ink,sans-serif;color:#dce5e6}
#homeDrill .times div{display:flex;align-items:center;gap:6px}
#homeDrill .times span:last-child{margin-left:auto;font-family:Code,monospace;white-space:nowrap}
#homeDrill .change{color:#a8e1d9;font-size:14px}
#homeDrill .hint{font-size:14px;padding-left:10px;border-left:2px solid var(--amber)}
@media(max-width:670px) and (orientation:portrait), (max-width:529px){
 #modal.opening54{width:min(100%,456px);padding:clamp(9px,3vw,16px)}
 #modal.opening54 header{margin-bottom:10px}
 #modal.opening54 .eyebrow{font-size:10.5px;letter-spacing:.08em}
 #modal.opening54 #screenTitle{font-size:clamp(17px,5.1vw,23px);margin-top:3px}
 #homeDrill{grid-template-columns:minmax(0,1fr);gap:12px}
 #homeDrill figure{height:clamp(175px,calc(100dvh - 396px),min(84vw,374px))}
 #homeDrill .desk{min-height:268px;align-content:center}
 #homeDrill .desk,#homeDrill .inputs{gap:10px}
 #homeDrill [role=status]{gap:4px}
 #homeDrill .pass{font-size:11px}
 #homeDrill p{font-size:14px}
 #homeDrill .shapes button{font-size:13px}
 #homeDrill .gap{font-size:12px}
}
@media(max-height:530px), (max-width:700px){
 #homeDrill .choice{gap:5px}
 #homeDrill button{font-size:13px}
 #homeDrill .orders small{font-size:11.5px}
}
@media(orientation:landscape) and (max-height:530px) and (min-width:530px){
 #modal.opening54{width:min(100%,calc(100dvh + 358px));padding:7px 13px 10px}
 #modal.opening54 header{margin:0 0 5px}
 #modal.opening54 header div{display:flex;align-items:center;gap:14px;flex-direction:row-reverse}
 #modal.opening54 #screenTitle{font-size:20px;margin:0}
 #modal.opening54 .eyebrow{font-size:10px;letter-spacing:.06em}
 #homeDrill{grid-template-columns:minmax(0,1.08fr) minmax(259px,1fr);gap:12px}
 #homeDrill figure{height:clamp(176px,calc(100dvh - 100px),400px)}
 #homeDrill .desk{min-height:234px;align-content:center}
 #homeDrill .desk,#homeDrill .inputs{gap:7px}
 #homeDrill [role=status]{gap:3px}
 #homeDrill .pass{font-size:11px}
 #homeDrill strong{font-size:18px}
 #homeDrill p,#homeDrill .change,#homeDrill .hint{font-size:13px;line-height:1.3}
 #homeDrill button{padding:5px 2px}
 #homeDrill .shapes button{font-size:13px;gap:4px}
 #homeDrill .gap{margin-top:4px;font-size:12px}
 #homeDrill .times{font-size:12px;gap:2px}
}
@media(orientation:landscape) and (max-width:590px){
 #modal.opening54 .eyebrow{display:none}
}
`

const button=(key,text,attributes='')=>`<button type="button" data-run="${key}" ${attributes}>${text}</button>`
const done=button('done','Done','data-a="close"')
const row=(text,cls='')=>`<div class="choice ${cls}">${text}</div>`
function shape(key){
 const x=key==='wide'?16:12
 const post=offset=>`<rect x="${28+offset-3.5}" y="2" width="7" height="10" rx="1" fill="currentColor"/>`
 return `<svg aria-hidden="true" width="56" height="14" viewBox="0 0 56 14">${key==='road'?
 '<path d="M2 7H54" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>':
 [-x-8,-x,x,x+8].map(post).join('')}</svg>`
}
const orders=row(button('move','Move<small id="orderHome">Home only</small>','aria-label="Move" aria-describedby="orderHome"')+
 button('via','Waypoints<small id="orderVia">Centre, then home</small>','aria-label="Waypoints" aria-describedby="orderVia"'),'orders')

export function homeDrill(panel){
 panel('Leave a way home','War room   /   Private rehearsal',`
  <style>${styles}</style>
  <div id="homeDrill">
   <figure>
    <svg class="returnMap" viewBox="0 0 440 400" role="img"></svg>
    <span class="toHome" aria-hidden="true">Home</span>
    <span class="away" aria-hidden="true" hidden>Rivals</span>
    <span class="watch" aria-hidden="true"></span>
   </figure>
   <div class="desk">
    <div role="status" aria-atomic="true"></div>
    <div class="inputs"></div>
   </div>
  </div>`,'opening54')
 const root=document.getElementById('homeDrill')
 const map=root.querySelector('.returnMap'),clock=root.querySelector('.watch')
 const status=root.querySelector('[role=status]'),inputs=root.querySelector('.inputs')
 const choice={layout:'compact',traffic:false,alternate:false}
 let phase,view,paint,previous,elapsed,stamp,frame
 const approach=()=>choice.alternate?'Right approach · Rotated':'Left approach'
 const order=()=>names[choice.layout]+' · '+(choice.waypoint?'Waypoints':'Move')
 const keyButton=k=>inputs.querySelector('[data-run="'+k+'"]')
 const still=()=>document.documentElement.classList.contains('still')
 const trafficButton=()=>button('traffic',choice.traffic?'Solo return':'Add Skimmers')
 function message(tag,title,body){
  const next=`<span class="pass">${tag}</span><strong>${title}</strong>${body}`
  if(status.innerHTML!==next)status.innerHTML=next
 }
 function controls(html,focus){
  const closeFocused=document.activeElement===root.parentElement.querySelector('header button')
  inputs.innerHTML=html
  if(!closeFocused)keyButton(focus)?.focus({preventScroll:true})
 }
 function stop(){
  cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange',onVisibility)
 }
 // A deep link and a launch can both replace the modal without a button.
 const removal=new MutationObserver(()=>{
  if(!root.isConnected){stop();removal.disconnect()}
 })
 removal.observe(root.parentElement,{childList:true})
 function unavailable(){
  stop()
  phase='unavailable'
  view=paint=null
  map.replaceChildren()
  root.querySelector('figure').hidden=true
  message('Private rehearsal','Return unavailable','<p>The route could not be verified. Your saves are unchanged.</p>')
  controls(done,'done')
 }
 function plan(){
  phase='plan'
  paint=null
  const {layout,traffic}=choice
  try{view=openingPreview(choice)}catch{return unavailable()}
  const w=view.walls
  const clearance=w.length?'4 Bulwarks · '+(2*(w[2].x-w[2].r)).toFixed(2)+' tiles clear':'No walls · open ground'
  clock.textContent=''
  root.querySelector('.away').hidden=!traffic
  mapBoard(map,view,false)(0)
  map.setAttribute('aria-label',approach()+'. '+clearance+'. The gold line is one tile before the order marker.'+(traffic?' Two rival Skimmers are in sight.':''))
  const title=traffic?'Who else gets through?':!previous&&w.length?'Will they use the opening?':'Bring the crew home'
  message(approach()+(traffic?' · Truce':''),title,
   '<p>'+(traffic?'Two rival Skimmers are in sight.':'Bring your Harvester across the gold line.')+'</p>')
  const options=Object.keys(names).map(key=>button(key,shape(key)+names[key],'aria-pressed="'+(key===layout)+'"'+(key===layout?' aria-describedby="gap54"':''))).join('')
  controls(`<div><div class="choice shapes" role="group" aria-label="Opening">${options}</div><p class="gap" id="gap54">${clearance}</p></div>`+
   orders+row((previous?button('angle',choice.alternate?'First angle':'Other angle')+trafficButton():'')+done),layout)
 }
 function play(waypoint){
  choice.waypoint=waypoint
  try{view=openingPath(choice)}catch{return unavailable()}
  paint=mapBoard(map,view,waypoint)
  elapsed=0
  if(still())return finish()
  paint(0)
  controls(row(button('pause',icon('pause')+'Pause')+button('skip','Show result'))+done,'pause')
  resume()
 }
 function resume(){
  phase='moving'
  message(order(),'On the way home','<p>The solid trail follows your Harvester.'+(choice.traffic?' Both Skimmers leave broken trails.':'')+'</p>')
  keyButton('pause').innerHTML=icon('pause')+'Pause'
  stamp=performance.now()
  document.addEventListener('visibilitychange',onVisibility)
  if(document.hidden)return pause()
  frame=requestAnimationFrame(tick)
 }
 function pause(){
  stop()
  phase='paused'
  message(order(),'Paused at '+seconds(Math.floor(elapsed)),'<p>Resume the return or show the full route.</p>')
  keyButton('pause').innerHTML=icon('play')+'Resume'
 }
 function onVisibility(){
  if(document.hidden)pause()
 }
 function tick(now){
  if(!root.isConnected)return stop()
  elapsed+=Math.max(0,Math.min(100,now-stamp))/100
  stamp=now
  if(still()||elapsed>=view.ticks)return finish()
  paint(elapsed)
  const reading=seconds(Math.floor(elapsed))
  if(clock.textContent!==reading)clock.textContent=reading
  frame=requestAnimationFrame(tick)
 }
 function finish(){
  stop()
  phase='result'
  paint(view.ticks)
  const [home,...rivals]=view.tracks
  clock.textContent=seconds(home.at)
  const title='Home in '+seconds(home.at)
  let body='<p>Harvester · '+routes[home.via]+'</p>'
  if(rivals.length){
   body+='<div class="times" role="group" aria-label="Skimmers at their line">'+rivals.map(({p,at,via})=>
    `<div><svg width="24" height="6" aria-hidden="true"><path d="M1 3H24" stroke="${col(p)}" stroke-width="4" stroke-dasharray="${p===1?'9 4':'3 3'}"/></svg>
    <span>${p===1?'Foundry':'Helix'} Skimmer</span> · ${{gap:'Through',outside:'Around',direct:'Open'}[via]}<span>${seconds(at)}</span></div>`
   ).join('')+'</div>'
  }
  const {traffic,alternate}=choice
  if(previous&&previous.traffic===traffic&&previous.alternate===alternate&&previous.order!==order()){
   const diff=home.at-previous.at
   const change=diff?seconds(Math.abs(diff))+(diff<0?' faster than ':' slower than '):'Same time as '
   body+='<p class="change">'+change+previous.order+'</p>'
  }
  previous={traffic,alternate,at:home.at,order:order()}
  map.setAttribute('aria-label',approach()+'. '+routes[home.via]+'. '+title+'.'+(rivals.length?' Both Skimmers crossed their line.':''))
  message(order()+(traffic?' · Truce':''),title,body)
  const hint=home.via==='outside'?'Try Waypoints to aim for the centre first, or change the opening to Wide.':
   home.via==='direct'?'Use this open ground as a comparison. A waypoint can add distance.':
   'Either side can use a gap. Traffic and the angle of approach can change the route.'
  controls(row(button('again','Again')+done)+
   row(trafficButton()+button('tip','Tip','aria-expanded="false" aria-controls="homeTip"'),'extra')+
   '<p id="homeTip" class="hint" hidden>'+hint+'</p>','again')
 }
 // An order can put a different button under the same finger. Ignore a
 // second tap there across the transition, including a bubbling Done.
 let lastTap
 inputs.addEventListener('click',event=>{
  const target=event.target.closest('button[data-run]')
  if(!root.isConnected||!target||!inputs.contains(target))return
  const key=target.dataset.run
  if(event.detail){
   const {clientX:x,clientY:y,timeStamp:at}=event
   if(lastTap&&lastTap.phase!==phase&&lastTap.key!==key&&at-lastTap.at<400&&Math.hypot(x-lastTap.x,y-lastTap.y)<12){
    event.preventDefault();event.stopPropagation()
    return
   }
   lastTap={phase,key,x,y,at}
  }else lastTap=null
  if(key==='traffic'){choice.traffic=!choice.traffic;plan()}
  else if(phase==='plan'){
   if(Object.hasOwn(names,key)){choice.layout=key;plan()}
   else if(key==='angle'){choice.alternate=!choice.alternate;plan()}
   else if(key==='move'||key==='via')play(key==='via')
  }else if(phase==='result'){
   if(key==='again')plan()
   else if(key==='tip'){
    const hint=inputs.querySelector('#homeTip')
    hint.hidden=!hint.hidden
    target.setAttribute('aria-expanded',String(!hint.hidden))
    if(!hint.hidden)hint.scrollIntoView({block:'nearest'})
   }
  }else if(key==='pause')phase==='moving'?pause():resume()
  else if(key==='skip')finish()
 })
 inputs.addEventListener('keydown',event=>{
  if(event.repeat&&event.key==='Enter')event.preventDefault()
  const shapes=Object.keys(names),i=shapes.indexOf(event.target.dataset.run)
  if(i<0||!['ArrowLeft','ArrowRight'].includes(event.key))return
  event.preventDefault()
  keyButton(shapes[(i+(event.key==='ArrowLeft'?-1:1)+shapes.length)%shapes.length]).click()
 })
 plan()
}
