// Selection traces stay in CSS pixels. A touch that starts panning never
// becomes a selection. Pinching or losing capture discards the whole trace.
import {$,clamp} from './ui.js'

export const areaButton='<button data-c="area" id="areaSelect" aria-pressed="false" aria-label="Select area. Circle units or tap two opposite corners" title="Select area"><svg width="21" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="10" rx="10" ry="7" stroke-dasharray="5 2"/><path d="M6 16c-5 1 0 6 3 2s-2-6-3-2c-.8 4 5 6 9 5"/></svg>Select</button>'
export const areaHint='Circle units or tap two corners'
export function startArea(d){
 d.held=true;d.pan=false
 d.path=[{x:d.x,y:d.y}]
 d.far=0;d.area2=0;d.loop=false
}
// A diagonal still draws the familiar rectangle. As soon as the stroke
// curves around an area, close it from the tip to its origin for preview.
export function traceArea(d,m,final=false){
 const path=d.path
 if(!path)return
 const last=path.at(-1)
 if(!final&&Math.hypot(last.x-m.x,last.y-m.y)<3)return
 const r=Math.hypot(m.x-d.x,m.y-d.y)
 d.far=Math.max(d.far,r)
 if(d.far>9)d.moved=true
 d.area2+=(last.x-d.x)*(m.y-d.y)-(last.y-d.y)*(m.x-d.x)
 path.push(m)
 if(!d.loop&&path.length>=4&&d.far>18&&Math.abs(d.area2)>.32*d.far*d.far)d.loop=true
 // Bound both memory and point-in-polygon work on a slow, long trace.
 if(path.length>160)d.path=path.filter((_,i)=>!(i%2))
}
export function insideArea(points,x,y,r){
 let inside=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[j],b=points[i],dx=b.x-a.x,dy=b.y-a.y
  if((a.y>y)!==(b.y>y)&&x<(y-a.y)*dx/dy+a.x)inside=!inside
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
  if((x-a.x-t*dx)**2+(y-a.y-t*dy)**2<=r*r)return true
 }
 return inside
}
export function commitArea(b,d,m){
 traceArea(d,m,true)
 let from=d
 if(b.mode==='area'&&!d.moved){
  if(!b.areaStart){
   b.areaStart=b.world(m)
   $('mode').querySelector('span').textContent='Tap the opposite corner'
   return
  }
  from=b.screen(b.areaStart)
 }
 const list=b.marquee(from,m)
 b.lastID=null
 if(!list.length){
  if(b.mode==='area')b.setMode('')
  b.notify('No friendly units inside · selection unchanged')
  return
 }
 b.lesson?.areaUsed?.()
 b.select(list,d.shift)
 const status=$('selectionStatus')
 if(status)status.textContent=b.selected.length+(b.selected.length===1?' unit selected':' units selected')
}
export function drawArea(c,b,d,m){
 const start=b.areaStart&&b.screen(b.areaStart)
 if(start){
  c.save();c.beginPath();c.arc(start.x,start.y,10,0,Math.PI*2)
  c.strokeStyle='#0c141c';c.lineWidth=5;c.stroke()
  c.strokeStyle=b.color;c.lineWidth=2;c.stroke();c.restore()
 }
 if(!d?.path||!m||!d.moved&&!start)return
 if(!d.moved&&start)d=start
 c.save();c.beginPath()
 if(d.loop){
  c.moveTo(d.x,d.y)
  for(const point of d.path)c.lineTo(point.x,point.y)
  c.closePath()
 }else c.rect(d.x,d.y,m.x-d.x,m.y-d.y)
 c.fillStyle=b.color+'21';c.fill('evenodd')
 c.lineJoin='round';c.strokeStyle='#051321da';c.lineWidth=4;c.stroke()
 c.lineWidth=2;c.strokeStyle=b.color;c.stroke()
 const list=b.marquee(d,m)
 for(const unit of list){
  const p=b.screen(unit)
  c.beginPath();c.arc(p.x,p.y,6,0,Math.PI*2);c.fillStyle='#081321';c.fill()
  c.lineWidth=1.8;c.strokeStyle='#fff';c.stroke()
  c.beginPath();c.moveTo(p.x-3,p.y);c.lineTo(p.x-1,p.y+2);c.lineTo(p.x+3,p.y-2);c.stroke()
 }
 const x=clamp(m.x-46,5,b.w-97),y=clamp(m.y<78?m.y+47:m.y-66,5,b.h-32)
 c.fillStyle='#071116f5';c.fillRect(x,y,92,26)
 c.font='bold 13px Ink,sans-serif';c.fillStyle='white';c.textBaseline='middle';c.textAlign='center'
 c.fillText((d.loop?'Loop':'Box')+' · '+list.length,x+46,y+13)
 c.restore()
}
