// Construction is drawn as geometry in the ground plane. Keep every interior
// transparent, including intersections between friendly construction radii.
import {D,buildReach,buildIssue,reason,landPassage} from './sim.js'
import {knownSites,reserve} from './site-view55.js'
import {drawEntity} from './art.js'
import {$,icon,esc} from './ui.js'
const TAU=Math.PI*2,X=48,Y=32
const okInk='#88ffda',badInk='#ff936e',ink='#051217'
const active=(e,p)=>e.p===p&&e.build===1&&e.hp>0&&D[e.type].building&&e.type!=='bridge'

export function exposedArcs(discs){
 const arcs=[]
 for(const a of discs){
  let spans=[[0,TAU]]
  for(const b of discs){
   if(a===b)continue
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
   if(d>=a.r+b.r||d+b.r<=a.r)continue
   if(d+a.r<=b.r){spans=[];break}
   const mid=Math.atan2(dy,dx),half=Math.acos(Math.max(-1,Math.min(1,(d*d+a.r*a.r-b.r*b.r)/(2*d*a.r))))
   for(const center of [mid,mid+TAU]){
    const lo=center-half,hi=center+half,next=[]
    if(lo>=TAU||hi<=0)continue
    for(const [u,v] of spans){
     if(hi<=u||lo>=v)next.push([u,v])
     else{if(lo>u)next.push([u,lo]);if(hi<v)next.push([hi,v])}
    }
    spans=next
   }
   if(!spans.length)break
  }
  for(const [u,v] of spans)arcs.push({...a,u,v})
 }
 return arcs
}
function perimeter(b){
 const prev=b.outline
 if(prev&&prev.tick===b.s.tick&&prev.type===b.blue)return prev
 const discs=[]
 for(const e of b.s.entities)if(active(e,b.p)){
  const r=buildReach(b.blue,e.type,b.s,b.p,e)
  if(r>0)discs.push({x:e.x,y:e.y,r})
 }
 const same=prev&&prev.discs.length===discs.length&&discs.every((a,i)=>{
  const d=prev.discs[i];return d.x===a.x&&d.y===a.y&&d.r===a.r
 })
 return b.outline={type:b.blue,tick:b.s.tick,discs,arcs:same?prev.arcs:exposedArcs(discs)}
}
function line(c,z,tone,width=1.8){
 c.lineWidth=(width+2.2)/z;c.strokeStyle='#061218bd';c.stroke()
 c.lineWidth=width/z;c.strokeStyle=tone;c.stroke()
}
export function showLimit(c,b){
 const {arcs}=perimeter(b),z=b.cam.z
 c.save();c.setLineDash([10/z,6/z]);c.lineCap='round';c.beginPath()
 for(const {x,y,r,u,v} of arcs){
  c.moveTo((x+r*Math.cos(u))*X,(y+r*Math.sin(u))*Y)
  c.ellipse(x*X,y*Y,r*X,r*Y,0,u,v)
 }
 line(c,z,'#ede5bcde',1.4)
 c.restore()
}
export function survey(b,pt,detail,type=b.blue,prior){
 const view=b.s.series>=6?knownSites(b):b.s
 const v=view!==b.s&&prior?.length?{...view,entities:view.entities.slice()}:view
 if(v!==view)for(const cell of prior)reserve(v,b.p,{...cell,type},cell)
 const why=buildIssue(v,b.p,type,pt.x,pt.y,detail)
 if(why)return why
 if(b.net)return ''
 if(b.purchasingPower()<D[type].cost)return 'Insufficient credits'
 for(const c of b.input)if(c.cmd==='build'){
  const r=D[c.type].r+(type==='wall'&&c.type==='wall'?-.18:.8)
  if(Math.hypot(c.x-pt.x,c.y-pt.y)<D[type].r+r){
   if(detail)detail.blocker={x:c.x,y:c.y,r}
   return 'Site already reserved'
  }
 }
 return ''
}
// A bounded spiral near the camera, with a second pass near the closest
// friendly anchors if the player has scrolled across the battlefield.
export function findClearing(b,anchor=null){
 if(reason(b.s,b.p,b.blue)||b.purchasingPower()<D[b.blue].cost)return null
 const {discs}=perimeter(b),last=b.proposed
 const centre={x:b.cam.x,y:b.cam.y}
 const dist=d=>(d.x-centre.x)**2+(d.y-centre.y)**2
 // A fixed compass offset gives the three rotated starts unequal haul
 // distances. For a first Refinery, look just inside the Harvester's lane.
 // The ordinary site checks still handle occupied ground and repeated taps.
 if(b.s.map===10&&b.blue==='refinery'&&dist(b.s.starts[b.p])<=144&&
    !b.s.entities.some(e=>e.p===b.p&&e.type==='refinery'&&e.hp>0)){
  const home=b.s.starts[b.p]
  const miner=b.s.entities.find(e=>e.p===b.p&&e.type==='miner'&&e.hp>0&&
    Math.hypot(e.x-home.x,e.y-home.y)<12&&b.s.ore.some(o=>(b.shroud?b.oreVisible(o):o.amount>0)&&Math.hypot(o.x-e.x,o.y-e.y)<4))
  if(miner){
   centre.x=home.x+.8*(miner.x-home.x)
   centre.y=home.y+.8*(miner.y-home.y)
  }
 }
 if(anchor){
  // Make the trip short without hiding the footprint under the crystal.
  // Check every point at the captured outpost. Do not suggest the Core
  // if an isolated island has no legal site.
  const known=b.s.ore.filter(o=>(o.seen&(1<<b.p))&&(b.shroud?b.oreVisible(o):o.amount>0)&&
    Math.hypot(o.x-anchor.x,o.y-anchor.y)<16&&landPassage(b.s,anchor,o))
  const target=known.sort((a,d)=>Number(!!d.rich)-Number(!!a.rich)||dist(a)-dist(d))[0]||anchor
  const start=Math.atan2(target.y-anchor.y,target.x-anchor.x)
  let best=null,score=Infinity
  for(const r of [8.3,7.6,6.8,6,5,4,3.5])for(let i=0;i<40;i++){
   const a=start+i*Math.PI/20
   const pt={x:Math.round((anchor.x+r*Math.cos(a))*1e4)/1e4,y:Math.round((anchor.y+r*Math.sin(a))*1e4)/1e4}
   const d=(pt.x-target.x)**2+(pt.y-target.y)**2
   if(d<score&&!survey(b,pt)&&landPassage(b.s,pt,anchor)){score=d;best=pt}
  }
  return best
 }
 const origins=[centre,...discs.slice().sort((a,d)=>dist(a)-dist(d)).filter((d,i,arr)=>dist(d)>9&&arr.slice(0,i).every(a=>(a.x-d.x)**2+(a.y-d.y)**2>36)).slice(0,3)]
 let alternate=null
 for(const o of origins){
  if(o===centre&&discs.every(d=>dist(d)>(d.r+13)**2))continue
  for(let i=0;i<1800;i++){
   const angle=i*2.3999632297,r=.31*Math.sqrt(i)
   const pt={x:Math.round((o.x+r*Math.cos(angle))*1e4)/1e4,y:Math.round((o.y+r*Math.sin(angle))*1e4)/1e4}
   if(survey(b,pt))continue
   if(last&&Math.hypot(pt.x-last.x,pt.y-last.y)<2*D[b.blue].r){alternate??=pt;continue}
   return pt
  }
 }
 return alternate
}
// The guide can offer a different point, never buy it. Only inspect visible
// ground near a player's aim. In particular, don't follow a tap into the fog
// or move an outpost Refinery back to the mainland.
export function assistSite(b,aim,why='',core=null){
 if(!b.assist||['wall','dock'].includes(b.blue)||!b.canInspect(aim)||
    reason(b.s,b.p,b.blue)||b.purchasingPower()<D[b.blue].cost)return false
 const d=D[b.blue],limit=core?8:5
 let outside=null
 for(let i=0;i<=400;i++){
  const r=limit*Math.sqrt(i/400),a=i*2.3999632297
  const pt={x:Math.round((aim.x+r*Math.cos(a))*1e4)/1e4,y:Math.round((aim.y+r*Math.sin(a))*1e4)/1e4}
  const view=b.screen(pt)
  const onScreen=view.x>=23&&view.y>=24&&view.x<=b.w-24&&view.y<=b.h-90
  if(!onScreen&&(!d.damage||outside))continue
  if(core&&Math.hypot(pt.x-core.x,pt.y-core.y)>d.range)continue
  if(survey(b,pt)||b.blue==='refinery'&&!landPassage(b.s,aim,pt))continue
  if(!onScreen){outside=pt;continue}
  b.proposed=pt
  b.siteGuide={aim,why,at:pt}
  b.mouse=null
  return true
 }
 if(!outside)return false
 b.focus(outside)
 b.proposed=outside
 b.siteGuide={aim,why,at:outside}
 b.mouse=null
 return true
}
export function offerDefence(b,core){
 const d=D[b.blue]
 if(!b.assist||!d.damage)return
 // Bias towards the nearest identified contact, within range of the Core.
 // Away from home the player's view takes priority.
 const home=core&&Math.hypot(b.cam.x-core.x,b.cam.y-core.y)<6?core:null
 const target=home&&b.threat
 const aim=target?{x:home.x+(target.x-home.x)*.45,y:home.y+(target.y-home.y)*.45}:home||b.cam
 if(!assistSite(b,aim,'',home)&&home)assistSite(b,home,'',home)
}
export function offersOpening(b){
 return b.blue==='wall'&&b.s.series>=6&&!b.review&&!b.practice&&!b.s.crossing&&
  !b.s.campaign?.rehearsal&&!b.s.campaign?.practice&&!b.me.dead&&b.s.winner===null
}
export function siteBar(b){
 const dock=b.blue==='dock'
 return '<div class="groundInfo"><strong id="siteTitle">'+esc(D[b.blue].name)+' · '+D[b.blue].cost+'</strong><span id="siteResult" role="status"></span></div>'+
  (offersOpening(b)?'<button data-c="opening:draft" title="Plan four Bulwarks around a gap">Opening</button>':'')+
  '<button class="locate" data-c="'+(dock?'berth':'survey')+'" title="'+(dock?'Find a usable harbour':'Find a clear site near this view')+'">'+icon('aim',16)+(dock?'Find berth':'Find site')+'</button>'+
  '<button id="approve" data-c="commitSite" disabled>Build</button>'+
  '<button data-c="cancel" aria-label="Cancel" title="Cancel placement">'+icon('close',17)+'</button>'
}
function status(b,msg,legal,confirm,cost){
 const result=$('siteResult'),approve=$('approve'),title=$('siteTitle')
 if(!result||!approve||!title)return
 const heading=D[b.blue].name+' · '+(cost||D[b.blue].cost)
 if(title.textContent!==heading)title.textContent=heading
 if(result.textContent!==msg)result.textContent=msg
 const color=legal===null?'#e4edef':legal?okInk:badInk
 if(result.style&&b.resultColor!==color){result.style.color=color;b.resultColor=color}
 const disabled=!confirm||!legal
 if(approve.disabled!==disabled)approve.disabled=disabled
 const hide=!b.touchInput&&!b.proposed
 if(approve.hidden!==hide)approve.hidden=hide
}
function edge(c,z,pos,r,col,style){
 c.beginPath();c.ellipse(pos.x*X,pos.y*Y,r*X,r*Y,0,0,TAU)
 if(style)c.setLineDash([4/z,4/z])
 line(c,z,col,style?1.35:1.8);c.setLineDash([])
}
function marker(c,b,pt,ok,wall=false){
 const z=b.cam.z,type=wall?'wall':b.blue,r=D[type].r,tone=ok?okInk:badInk
 const x=pt.x*X,y=pt.y*Y
 c.save()
 if(ok){
  // A faint scale model on valid sites only. Invalid sites always expose
  // the original obstacle, even where the proposed structure has a tall roof.
  c.save();c.translate(x,y);c.globalAlpha=.22
  drawEntity(c,{p:b.p,type,id:0,build:1,hp:100,maxHp:100,queue:[]},tone,b.t,b.s)
  c.restore()
 }
 edge(c,z,pt,r,tone,false)
 c.translate(x,y);c.scale(1/z,1/z)
 c.beginPath()
 for(let i=0;i<4;i++){
  const dx=i===0?1:i===2?-1:0,dy=i===1?1:i===3?-1:0
  c.moveTo(dx*(r*X*z-3),dy*(r*Y*z-3));c.lineTo(dx*(r*X*z+5),dy*(r*Y*z+5))
 }
 line(c,1,tone,2.2)
 const rad=wall?6:9
 c.translate(0,r*Y*z+rad+3)
 c.beginPath();c.arc(0,0,rad,0,TAU);c.fillStyle=ink;c.fill();c.lineWidth=1.3;c.strokeStyle=tone;c.stroke()
 c.scale(rad/9,rad/9);c.beginPath();c.lineCap='round'
 if(ok){c.moveTo(-4,0);c.lineTo(-1,3);c.lineTo(4,-3)}
 else{c.moveTo(-3,-3);c.lineTo(3,3);c.moveTo(-3,3);c.lineTo(3,-3)}
 c.strokeStyle=tone;c.lineWidth=2;c.stroke()
 c.restore()
}
export function placementView(c,b,pt){
 const d=b.drag,z=b.cam.z,touch=b.touchInput
 const wall=b.blue==='wall',drawing=wall&&pt&&d&&!d.pan&&(!d.touch||d.held)
 const pan=d?.pan&&d.moved
 const held=b.proposed
 const guide=held&&b.siteGuide?.at===held?b.siteGuide:null
 const at=pan?held:pt||held
 const ready=!!held&&(!pt||touch&&!d||pt===held)
 if(held&&pt&&pt!==held&&!d&&!touch){
  edge(c,z,held,D[b.blue].r,survey(b,held)?badInk:okInk,true)
 }
 if(!at){
  status(b,wall?(touch?'Tap or hold and drag':'Click or drag a wall'):touch?'Tap to preview':'Point to preview',null,false)
  return
 }
 if(drawing||at===held&&b.wallStart){
  const plan=b.wallPlan(drawing?d.pt:b.wallStart,at)
  let total=0
  for(const cell of plan){
   if(cell.ok)total++
   marker(c,b,cell,cell.ok,true)
  }
  const cut=plan.at(-1)
  const text=total?total+' wall section'+(total===1?'':'s')+(cut&&!cut.ok?' · limit reached':''):cut?.why||'Insufficient credits'
  status(b,text,!!total,ready,total*D.wall.cost)
  return
 }
 const detail={},why=survey(b,at,detail)
 const visible=b.screen(at)
 if(ready&&(visible.x<0||visible.y<0||visible.x>b.w||visible.y>b.h)){
  status(b,'Site off screen',false,false);return
 }
 if(detail.blocker)edge(c,z,detail.blocker,Math.max(detail.blocker.r,.12),'#ffd89a',true)
 if(D[b.blue].range)edge(c,z,at,D[b.blue].range,'#efebd9a4',true)
 marker(c,b,at,!why)
 const alt=guide&&at===held
 if(alt&&guide.why){
  c.save()
  c.beginPath();c.moveTo(guide.aim.x*X,guide.aim.y*Y);c.lineTo(at.x*X,at.y*Y)
  c.setLineDash([4/z,4/z]);line(c,z,okInk,1.5);c.setLineDash([])
  edge(c,z,guide.aim,.18,badInk,false)
  c.restore()
 }
 const reserve=b.me.power-b.me.used+D[b.blue].power
 const note=alt&&guide.why?'Moved to clear ground':alt?'Suggested site':ready?'Clear to build':touch?'Lift to preview':'Clear · click to build'
 const msg=b.assist&&D[b.blue].damage&&reserve<0?'Needs '+(-reserve)+' more power':note
 status(b,why||msg,!why,ready)
}
