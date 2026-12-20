// Local transponder only. The officer is supplied by the visible painter
// list. The drone is a friendly signal, never a sight source or a hit target.
import {READ86} from './legacy86.js'
import {stress86} from './cover86.js'
import {ART_BOUNDS} from './art.js'
const ink='#09161e',gold='#ffd88d',tau=Math.PI*2

// Never point back at a shooter. The chevron follows a friendly detour,
// the shield marks a real intercepted hit and amber bars mean suppression.
export function postureView86(c,s,e,r,z,selected,team){
 if(z<.48&&!selected)return
 const a=e.action86?.until>=s.tick&&e.action86
 const shield=e.cover86?.until>s.tick,pinned=stress86(s,e)>=.58
 if(!a&&!shield&&!pinned)return
 const outline=(color,w=1.7)=>{
  c.strokeStyle=ink;c.lineWidth=w+2.3;c.stroke()
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 c.save()
 c.scale(1/z,1/z);c.lineJoin=c.lineCap='round'
 const size=Math.max(r*48*z,9)
 if(a&&!a.arrived){
  const angle=Math.atan2(32*(a.y-e.y),48*(a.x-e.x))
  c.save();c.translate(Math.cos(angle)*(size+7),Math.sin(angle)*(size*.68+8))
  c.rotate(angle);c.beginPath();c.moveTo(-2,-4);c.lineTo(2,0);c.lineTo(-2,4)
  outline(a.kind==='rescue'?gold:a.kind==='withdraw'||a.kind==='evade'?'#ffad72':team,2.2)
  c.restore()
 }
 if(shield||a?.kind==='rescue'){
  c.save();c.translate(size+3,2)
  c.beginPath();c.moveTo(0,-5);c.lineTo(4,-4);c.lineTo(4,1)
  c.lineTo(0,5);c.lineTo(-4,1);c.lineTo(-4,-4);c.closePath()
  c.fillStyle=ink;c.fill();outline(a?.kind==='rescue'?gold:'#9deaff',1.5)
  c.restore()
 }
 if(pinned){
  const y=size*.68+5
  c.beginPath();c.moveTo(-5,y);c.lineTo(5,y);c.moveTo(-3,y+4);c.lineTo(3,y+4)
  outline('#ffb068',1.9)
 }
 c.restore()
}

// A wreck is usable cover only while its steel plates are on the field.
// The painter receives visible tiles, no crew identity or original colours.
export function wreckView86(c,visible,within,z){
 for(const w of visible){
  if(!within(w,70))continue
  const r=w.r*48
  c.save();c.translate(w.x*48,w.y*32);c.scale(1,.67)
  c.fillStyle='#100f13ad';c.beginPath();c.arc(0,0,r*1.08,0,tau);c.fill()
  c.rotate(w.id*2.4)
  c.fillStyle='#151a1d';c.fillRect(-r*.89,-r*.66,1.73*r,1.22*r)
  c.strokeStyle='#827461';c.lineWidth=1.4
  for(let i=-3;i<=3;i++){
   c.beginPath();c.moveTo(i*r*.24,-r*.69);c.lineTo(i*r*.24,-r*.4)
   c.moveTo(i*r*.24,r*.46);c.lineTo(i*r*.24,r*.69);c.stroke()
  }
  c.rotate(.28);c.fillStyle='#4a4842';c.fillRect(-.64*r,-.4*r,r,.72*r)
  c.fillStyle='#201d19';c.fillRect(-.45*r,-.29*r,.51*r,.56*r)
  c.fillRect(.15*r,-.12*r,.85*r,.24*r)
  c.fillStyle='#ffad58';c.fillRect(-.31*r,-.15*r,.18*r,.12*r)
  c.strokeStyle='#ffe1ad';c.lineWidth=1.25/z
  for(const a of [0,Math.PI]){c.beginPath();c.arc(0,0,r,a+.36,a+2.38);c.stroke()}
  c.restore()
 }
}
// In Rear Guard only, link a first radio call to the visible speaker.
// A brief name by the moving unit is enough. Keep the reason in the log.
function callerView(c,b,blend){
 const tag=b.caller86,u=b.known?.find(e=>e.id===tag.id)
 if(!b.practice?.rear||b.practice.score||b.review||b.blocked||b.cameraMode||b.t>=tag.until||
    !u||u.p!==b.p||u.hp<=0||u.memory||u.embarked||b.selected.includes(u)||b.hover===u||
    b.alerts.at(-1)?.text!==tag.text){
  delete b.caller86
  return
 }
 // Pausing freezes the canvas. Remove the name on the underlying frame
 // even when the menu stops further updates until the commander resumes.
 if(!b.callerWatch86&&b.cv?.parentElement){
  const watch=new MutationObserver(()=>{
   if(b.blocked&&b.caller86){delete b.caller86;b.needsPaint=true}
  })
  watch.observe(b.cv.parentElement,{attributes:true,attributeFilter:['inert']})
  b.ctrl.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
  b.callerWatch86=true
 }
 if(b.drag||b.mode||b.chartOpen||b.arsenal?.open)return
 const old=b.prior.get(u.id)||u,z=b.cam.z
 const at={x:u.x+blend*(old.x-u.x),y:u.y+blend*(old.y-u.y)}
 const {x,y}=b.screen(at),edge=b.w<520?48:8
 if(x<7||x>b.w-edge||y<16||y>b.h-20)return
 c.save();c.translate(at.x*48,at.y*32);c.scale(1/z,1/z)
 c.font='bold 12px Ink,sans-serif';c.textAlign='center';c.textBaseline='middle'
 const w=Math.ceil(c.measureText(tag.actor).width)+10
 // Keep a stable shoulder while the squad moves. Health bars are painted
 // last, so give those meters priority even in a tight formation.
 const near=[]
 for(const v of b.known){
  if(v===u||v.memory)continue
  const pt=b.screen(v)
  if(Math.abs(pt.x-x)>145||Math.abs(pt.y-y)>116)continue
  const [rx,up]=ART_BOUNDS[v.type]||[34,35]
  const meter=v.hp<v.maxHp||b.selected.includes(v)||v===b.hover
  near.push({x:pt.x-x,y:pt.y-y,bar:meter?pt.y-y-up*z-4:Infinity,r:Math.min(45,Math.max(14,rx*z*.66))})
 }
 let best=Infinity,spot
 for(const side of [-1,1]){
  const dx=side*(21+w/2)
  if(x+dx<w/2+5||x+dx>b.w-w/2-edge)continue
  for(const dy of [9,25,-13,39,-30]){
   if(y+dy<16||y+dy>b.h-14)continue
   let cost=Math.abs(dy-9)/12
   for(const v of near){
    if(Math.abs(v.x-dx)>w/2+v.r+3)continue
    if(Math.abs(v.bar-dy)<17){cost=Infinity;break}
    if(Math.abs(v.y-dy-5)<17)cost+=4
   }
   if(tag.spot?.side===side&&tag.spot.dy===dy)cost-=50
   if(cost<best){best=cost;spot={side,dy,dx}}
  }
 }
 if(spot){
  tag.spot=spot
  const {side,dx,dy}=spot
  c.beginPath();c.moveTo(side*7,0);c.lineTo(side*21,dy)
  c.strokeStyle=ink;c.lineWidth=3.4;c.stroke()
  c.strokeStyle=tag.color;c.lineWidth=1.5;c.stroke()
  c.fillStyle='#06131cf2';c.fillRect(dx-w/2,dy-9,w,18)
  c.fillStyle=tag.color;c.fillRect(side*21,dy-9,side*2,18)
  c.fillStyle='#fff';c.fillText(tag.actor,dx,dy)
 }
 c.restore()
}
export function legacyView(c,b,record,within,blend,x,y){
 const z=b.cam.z,team=b.color,d=record.drone
 if(b.caller86)callerView(c,b,blend)
 if(b.s.initiative>=3&&!b.cameraMode&&d?.phase==='outbound'&&within(record,260)){
  // This is the real five-tile pickup radius. No indication of which
  // direction the threat lies in, or where an unseen weapon has moved.
  c.save();c.beginPath();c.ellipse(record.x*48,record.y*32,240,160,0,0,tau)
  c.setLineDash([8/z,5/z]);c.strokeStyle=ink;c.lineWidth=3/z;c.stroke()
  c.strokeStyle=d.contested?'#ff9868':gold;c.lineWidth=1.45/z;c.stroke();c.restore()
 }
 if(record.phase==='reconstruction'||record.returned&&record.phase==='active'&&b.s.tick-record.restoredAt<32)
   drawReturn(c,b,record,within)
 if(x!==undefined&&!b.cameraMode){
  c.save()
  c.translate(x-13-5/z,y-12-1/z)
  const scale=Math.max(.72,Math.min(1.2,z))/z
  c.scale(scale,scale)
  c.lineJoin='round'
  c.beginPath();c.moveTo(-7,-8);c.lineTo(7,-8);c.lineTo(7,3);c.lineTo(0,9);c.lineTo(-7,3);c.closePath()
  c.fillStyle=ink;c.fill();c.strokeStyle=ink;c.lineWidth=3.6;c.stroke()
  c.strokeStyle=team;c.lineWidth=1.4;c.stroke()
  c.beginPath();c.moveTo(-4,-.5);c.lineTo(0,3);c.lineTo(4,-.5)
  c.strokeStyle=gold;c.lineWidth=2.2;c.stroke()
  c.fillStyle=record.returned?'#fff':gold
  const rank=Math.min(4,record.rank)
  for(let n=0;n<rank;n++)c.fillRect(3*n-1.5*rank+.5,-5.5,2,2.6)
  c.restore()
 }
 if(!d||d.phase!=='escort'&&d.phase!=='outbound'&&d.phase!=='inbound'||!within(d,100))return
 const active=d.phase!=='escort',color=d.contested?'#ff8960':active?gold:team
 const old=b.prior.get('drone')||d,dx=d.x+blend*(old.x-d.x),dy=d.y+blend*(old.y-d.y)
 const h=active?30:42,hover=b.reduced?0:Math.sin(b.t*4)*1.4
 const k=Math.min(1.75,Math.max(active?.78:.55,z))/z
 c.save();c.translate(dx*48,dy*32)
 // A tight beam points to the exact pickup location during the copy.
 if(d.phase==='outbound'&&d.x===record.x&&d.y===record.y){
  c.fillStyle=color+'69';c.fillRect(-2/z,-h,4/z,h)
  c.beginPath();c.ellipse(0,0,13/z,7/z,0,0,tau)
  c.strokeStyle=color;c.lineWidth=1.6/z;c.stroke()
  c.beginPath();c.arc(0,-h+hover,19*k,-tau/4,tau*(d.read/READ86-.25))
  c.lineWidth=2.5/z;c.stroke()
 }
 c.translate(0,-h+hover);c.scale(k,k)
 c.fillStyle=ink;c.fillRect(-12,-3,24,6)
 c.fillStyle='#a4b8c0';c.fillRect(-11,-2,22,2)
 for(const side of [-10,10]){
  c.beginPath();c.ellipse(side,-1,5.3,3.1,0,0,tau)
  c.fillStyle=ink;c.fill();c.strokeStyle=color;c.lineWidth=1.4;c.stroke()
  c.fillStyle='#e6eff3';c.fillRect(side-2,-2,4,1.5)
 }
 c.beginPath();c.moveTo(-4,-5);c.lineTo(4,-5);c.lineTo(5,2);c.lineTo(0,7);c.lineTo(-5,2);c.closePath()
 c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
 c.fillStyle=ink;c.fillRect(-2,-2,4,4)
 if(d.phase==='inbound'){c.fillStyle='#fff';c.fillRect(-1.5,-1.5,3,3)}
 c.restore()
}

// Friendly-only archive activity. Progress is simulation time, all geometry
// is cosmetic. The returned unit keeps its chevrons after the ring fades.
function drawReturn(c,b,h,within){
 const back=h.phase==='active'
 const pt=back?h:b.s.starts[b.p]
 if(!pt||!within(pt,145))return
 const z=b.cam.z,k=1/z,t=back?(b.s.tick-h.restoredAt)/32:h.work/150
 const progress=Math.max(0,Math.min(1,t))
 c.save();c.translate(pt.x*48,pt.y*32)
 c.scale(k,k)
 const radius=back?16:Math.max(27,71*z)
 c.lineCap='round'
 c.beginPath();c.ellipse(0,0,radius,radius*.64,0,0,tau)
 c.lineWidth=4;c.strokeStyle='#061317bf';c.stroke()
 c.beginPath();c.ellipse(0,0,radius,radius*.64,0,-tau/4,-tau/4+tau*(back?1:progress))
 c.strokeStyle=back?gold:b.color;c.lineWidth=2.3;c.stroke()
 if(!b.reduced){
   if(back){
     c.globalAlpha=(1-progress)**2
     c.beginPath();c.ellipse(0,0,radius+progress*54,(radius+progress*54)*.64,0,0,tau)
     c.strokeStyle=gold;c.lineWidth=1.8;c.stroke()
   }
   const r=back?12:radius
   for(let i=0;i<12;i++){
     const a=i*tau/12,f=(i*.43+b.t*.72)%1,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.64
     const h=back?40:17
     c.globalAlpha=(back?1-progress:.65)*Math.sin(f*Math.PI)
     c.fillStyle=back?'#ffdf96':b.color
     c.fillRect(dx-1,dy-f*h,1.8,4)
   }
 }
 c.restore()
}
