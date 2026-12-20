// Loaded only after a commander chooses Opening on a Bulwark. The draft
// belongs to this invocation. It does not pause the battle or issue moves.
import {$,clamp,icon} from './ui.js'
import {D} from './sim.js'
import {drawEntity} from './art.js'
import {linked} from './site-view55.js'
import {gap,price,sendOpening,surveyOpening} from './opening-plan55.js'

const X=48,Y=32,turn=Math.PI/12,ink='#071517',mint='#9bffde',amber='#ffcf87',red='#ff967a'
const button=(name,label,attrs='')=>'<button data-c="opening:'+name+'" '+attrs+'>'+label+'</button>'
const bar=`<div class="openingInfo">
 <strong id="openingPrice"></strong><span id="openingGap"></span>
 <span id="openingReason"></span>
 <span class="commandReader" id="openingReader" role="status" aria-atomic="true"></span>
 </div>
 <div class="openingTools">
 ${button('compact','Compact','aria-pressed="true" title="Two empty pitches. Arrow keys move the centre."')}
 ${button('wide','Wide','aria-pressed="false" title="Three empty pitches. Rivals can pass too."')}
 ${button('turn','Turn','title="Turn 15 degrees clockwise"')}
 ${button('undo','Undo','title="Undo the last edit" disabled')}
 ${button('fit','Fit','title="Frame all sites without moving the opening" disabled')}
 ${button('gun','+ Sentry · '+D.turret.cost+' / '+(-D.turret.power)+icon('power',12),'aria-pressed="false" aria-label="Add Sentry last, 460 credits and 20 power"')}
 ${button('confirm','Confirm','disabled')}
 ${button('cancel','Cancel')}
 </div>`
function paint(c,b,d,plan){
 const z=b.cam.z,dx=Math.cos(d.angle),dy=Math.sin(d.angle),o=d.centre
 const a=+gap(d.wide)/2
 c.save()
 c.beginPath()
 for(const sign of [-1,1]){
  const x=o.x+dx*a*sign,y=o.y+dy*a*sign
  c.moveTo((x-dy*.29)*X,(y+dx*.29)*Y)
  c.lineTo((x+dy*.29)*X,(y-dx*.29)*Y)
  c.moveTo(x*X,y*Y);c.lineTo(o.x*X,o.y*Y)
 }
 c.lineWidth=5/z;c.strokeStyle=ink;c.stroke()
 c.lineWidth=2/z;c.strokeStyle=amber;c.stroke()
 c.beginPath();c.arc(o.x*X,o.y*Y,6/z,0,2*Math.PI);c.fillStyle=ink;c.fill();c.stroke()
 for(const [i,u] of plan.parts.entries()){
  const {x,y,type,issue,unknown}=u,r=D[type].r
  const tone=unknown?amber:issue?red:mint
  c.save();c.translate(x*X,y*Y)
  if(!issue){
   c.save();c.globalAlpha=.48
   drawEntity(c,{p:b.p,type,id:0,build:1,hp:100,maxHp:100,queue:[]},tone,b.t,b.s)
   c.restore()
  }
  c.beginPath();c.ellipse(0,0,r*X,r*Y,0,0,Math.PI*2)
  c.fillStyle=ink+'6e';c.fill();c.lineWidth=4/z;c.strokeStyle=ink;c.stroke()
  c.lineWidth=1.6/z;c.strokeStyle=tone;c.stroke()
  if(unknown){
   c.save();c.clip();c.beginPath()
   for(let j=-85;j<85;j+=7/z){c.moveTo(j-30,30);c.lineTo(j+30,-30)}
   c.stroke();c.restore()
  }
  c.scale(1/z,1/z)
  c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fillStyle=ink;c.fill()
  c.fillStyle=tone;c.font='bold 12px Ink,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(unknown?'?':issue?'×':String(i+1),0,.5)
  c.restore()
 }
 c.restore()
}

const write=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const focus=el=>el?.focus?.({preventScroll:true})
const keySteps={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
export function startOpening(b){
 const mode=$('mode')
 mode.classList.add('opening55')
 mode.innerHTML=bar
 const control=name=>mode.querySelector('[data-c="opening:'+name+'"]')
 const compact=control('compact'),wide=control('wide'),gun=control('gun'),undo=control('undo'),confirm=control('confirm')
 const fitButton=control('fit'),amount=$('openingPrice'),width=$('openingGap'),reason=$('openingReason'),reader=$('openingReader')
 const initial=b.proposed&&!b.wallStart?b.proposed:null
 let draft={centre:initial,angle:0,gun:false,wide:false,aim:!!initial}
 let previous=null,stamp,plan,last='',timer
 b.proposed=b.wallStart=b.mouse=null
 let sentNote
 const report=msg=>{
  // Leave both the independent visual alarm and the radio channel alone.
  if(sentNote)b.alerts=b.alerts.filter(a=>a.text!==sentNote)
  sentNote=msg
  b.notify(msg)
  write($('openingStatus'),msg)
 }
 function leave(){
  clearTimeout(timer)
  b.setMode('')
  focus($('buy-wall'))
 }
 function change(patch){
  previous=draft
  draft={...draft,...patch};stamp=null
  refresh(draft)
 }
 function adjust(x,y){
  return {x:clamp(x,.5,b.side-.5),y:clamp(y,.5,b.side-.5)}
 }
 function shifted(d,target){
  if(d.grab){
   const o=draft.centre
   return adjust(o.x+target.x-d.pt.x,o.y+target.y-d.pt.y)
  }
  return adjust(target.x,target.y-(d.touch?38/(Y*b.cam.z):0))
 }
 function offscreen(parts){
  const field=b.cv.getBoundingClientRect()
  const masks=[mode,$('mapControls'),$('cinema'),$('missionStrip'),$('astraWarning'),$('alarmJump')]
   .filter(el=>el&&!el.hidden).map(el=>el.getBoundingClientRect())
  return parts.some(q=>{
   const {x,y}=b.screen(q)
   return x<0||x>b.w||y<0||y>b.h||
    masks.some(r=>x+field.left>=r.left&&x+field.left<r.right&&y+field.top>=r.top&&y+field.top<r.bottom)
  })
 }
 // This is the only change to the player's view. It requires a deliberate
 // Fit, and changes neither the plan nor what has been scouted.
 function fit(){
  if(!draft.centre)return
  const field=b.cv.getBoundingClientRect(),bottom=mode.getBoundingClientRect().top-field.top-12
  let right=b.w-12,top=10
  for(const id of ['mapControls','cinema','missionStrip','astraWarning','alarmJump']){
   const node=$(id)
   if(!node||node.hidden)continue
   const box=node.getBoundingClientRect()
   if(!box.width||!box.height)continue
   if(id==='mapControls'||id==='cinema')right=Math.min(right,box.left-field.left-10)
   else top=Math.max(top,box.bottom-field.top+12)
  }
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const q of plan.parts){
   const r=D[q.type].r
   x0=Math.min(x0,q.x-r);x1=Math.max(x1,q.x+r)
   y0=Math.min(y0,q.y-r-.7);y1=Math.max(y1,q.y+r)
  }
  const zoom=Math.min(1.2,(right-12)/((x1-x0)*X),(bottom-top)/((y1-y0)*Y))
  if(zoom<=0)return
  b.zoom(zoom/b.cam.z)
  b.focus({x:(x0+x1)/2+(b.w-right-12)/(2*X*b.cam.z),y:(y0+y1)/2+(b.h-bottom-top)/(2*Y*b.cam.z)})
  stamp=null;refresh(draft)
 }
 function refresh(d,live=false){
  const o=d.centre,n=b.net
  const stampNow=[b.s.tick,o?.x,o?.y,d.angle,d.gun,d.wide,b.input.length,n?._orders?.length,
   n?._urgent,n?._batch?.orders?.length,b.cam.x,b.cam.y,b.cam.z,b.w,b.h,!!b.openingTicket].join('/')
  if(live||stampNow!==stamp){
   stamp=stampNow
   plan=o?surveyOpening(b,d,live):null
   if(plan&&offscreen(plan.parts))plan.why='Use Fit to see all sites'
  }
  const hovering=d!==draft
  const issue=plan?.why
  const count=d.gun?'4 walls + Sentry':'4 Bulwarks'
  const power=d.gun&&plan?' · '+plan.spare+' power left':''
  const hint=!draft.centre?(b.touchInput?'Tap centre, then direction':'Click centre or use arrow keys'):
   d.aim?'Tap to aim or drag to move':d.gun?'5 orders · Sentry last':'4 orders · inner posts first'
  const msg=issue||hint+power
  write(amount,count+' · '+price(d.gun)+' credits')
  write(width,gap(d.wide)+' tiles clear')
  write(reason,msg)
  const blocked=issue?'yes':'no'
  if(reason.dataset.blocked!==blocked)reason.dataset.blocked=blocked
  confirm.disabled=!draft.centre||!!issue||hovering||!!b.drag||!!b.multi||!!b.touches.size
  undo.disabled=!previous
  fitButton.disabled=!draft.centre
  for(const [el,active] of [[wide,d.wide],[compact,!d.wide],[gun,d.gun]]){
   if(el.getAttribute('aria-pressed')!==String(active))el.setAttribute('aria-pressed',String(active))
  }
  if(hovering)return
  const location=o?' · '+o.x.toFixed(2)+', '+o.y.toFixed(2)+' · '+Math.round((360+d.angle*180/Math.PI)%360)+' degrees':''
  const summary=[d.wide?'Wide':'Compact',amount.textContent,width.textContent+location,msg].join(' · ')
  if(last!==summary){
   last=summary;clearTimeout(timer)
   timer=setTimeout(()=>{if(reader.isConnected&&!b.blocked)write(reader,summary)},200)
  }
 }
 function act(name){
  if(name==='cancel'){leave();return}
  if(b.drag||b.multi||b.touches.size||b.blocked||b.review||b.me.dead||b.s.winner!==null)return
  if(name==='fit'){fit();return}
  if(name==='confirm'){
   if(!draft.centre||!linked(b))return
   refresh(draft,true)
   if(plan.why)return
   if(sendOpening(b,plan,report))leave()
   else report('No orders sent · check connection')
  }else if(name==='undo'&&previous){
   draft=previous;previous=null;stamp=null;refresh(draft)
   focus(compact)
  }else if(name==='turn')change({angle:(draft.angle+turn)%(2*Math.PI),aim:false})
  else if(name==='gun')change({gun:!draft.gun})
  else if((name==='compact'||name==='wide')&&draft.wide!==(name==='wide'))change({wide:name==='wide'})
 }
 refresh(draft)
 focus(compact)
 return {
  act,
  key(e){
   if(e.key==='Escape'){e.preventDefault();leave();return true}
   // WebKit on macOS can omit buttons from sequential keyboard focus.
   // Take one step within the strip, but always let Tab leave either end.
   if(e.key==='Tab'&&mode.contains(e.target)){
    const buttons=[...mode.querySelectorAll('button:enabled')]
    const next=buttons[buttons.indexOf(e.target)+(e.shiftKey?-1:1)]
    if(next){e.preventDefault();focus(next)}
    return true
   }
   const step=keySteps[e.key]
   if(!step||!mode.contains(e.target)||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return false
   e.preventDefault()
   if(!b.drag&&!b.touches.size){
    const {x,y}=draft.centre||b.cam
    change({centre:adjust(Math.round(x*4+step[0])/4,Math.round(y*4+step[1])/4),aim:false})
   }
   return true
  },
  down(d){
   if(d.mid||!draft.centre)return
   const m=b.screen(draft.centre)
   if(Math.hypot(d.x-m.x,d.y-m.y)<=(d.touch?30:18)){d.grab=true;d.pan=false}
  },
  point(d,pt,moved){
   if(moved)change({centre:shifted(d,pt),aim:false})
   else if(draft.aim){
    const o=draft.centre
    change({angle:Math.atan2(pt.y-o.y,pt.x-o.x),aim:false})
   }else change({centre:adjust(pt.x,pt.y),aim:true})
   focus(compact)
  },
  draw(c){
   const m=b.mouse,g=b.drag
   let view=draft
   if(m&&g&&!g.pan&&Math.hypot(g.x-m.x,g.y-m.y)>(g.touch?9:6))
    view={...draft,centre:shifted(g,b.world(m))}
   else if(m&&!g&&!draft.centre&&!b.touchInput)view={...draft,centre:b.world(m)}
   refresh(view)
   if(view.centre)paint(c,b,view,plan)
  }
 }
}
