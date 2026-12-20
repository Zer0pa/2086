// Both axes use fractions of the full chart. This makes drawing and orders
// exact inverses even on a folded screen with a non-square projection.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const centre={x:.5,y:.5}
const pixel=(e,r)=>({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height})
const span=(a,b,r)=>Math.hypot((a.x-b.x)*r.width,(a.y-b.y)*r.height)
export class ChartGesture{
 constructor(){this.contacts=new Map();this.fit()}
 clear(){this.contacts.clear();this.drag=false}
 fit(){this.clear();this.x=this.y=0;this.z=1}
 at(p,side=1){return {x:clamp(this.x+p.x/this.z,0,1)*side,y:clamp(this.y+p.y/this.z,0,1)*side}}
 pin(world,screen,z){
  this.z=clamp(z,1,8)
  const edge=1-1/this.z
  this.x=clamp(world.x-screen.x/this.z,0,edge)
  this.y=clamp(world.y-screen.y/this.z,0,edge)
 }
 zoom(focus,factor){
  const p=focus||centre
  this.pin(this.at(p),p,this.z*factor)
 }
 wheel(e,r){
  this.clear()
  const unit=e.deltaMode===1?16:e.deltaMode===2?r.height:1
  const delta=e.deltaY*unit*(e.ctrlKey?.009:.0026)
  this.zoom(pixel(e,r),Math.exp(-clamp(delta,-.75,.75)))
 }
 pan(x,y){this.pin(this.at(centre),{x:.5-x,y:.5-y},this.z)}
 sample(r){
  const [a,b]=this.contacts.values()
  if(!b)return {...a,span:1}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(8,span(a,b,r))}
 }
 rebase(r){
  const p=this.sample(r)
  this.anchor=this.at(p);this.origin=p;this.startZoom=this.z
 }
 down(e,r){
  this.contacts.set(e.pointerId,pixel(e,r))
  this.drag=this.contacts.size>1||e.button===1
  this.rebase(r)
 }
 move(e,r){
  if(!this.contacts.has(e.pointerId))return false
  this.contacts.set(e.pointerId,pixel(e,r))
  const p=this.sample(r)
  if(!this.drag&&span(p,this.origin,r)<(e.pointerType==='mouse'?5:10))return false
  this.drag=true
  this.pin(this.anchor,p,this.startZoom*p.span/this.origin.span)
  return true
 }
 up(e,r,side){
  if(!this.contacts.has(e.pointerId))return null
  this.move(e,r)
  const p=this.contacts.get(e.pointerId)
  this.contacts.delete(e.pointerId)
  // Once a pinch has started, the last finger can pan but never issue
  // an order. A new tap needs a fresh first contact after all fingers lift.
  if(this.contacts.size){this.drag=true;this.rebase(r);return null}
  const tapped=!this.drag&&p.x>=-1e-8&&p.x<=1+1e-8&&p.y>=-1e-8&&p.y<=1+1e-8
  this.drag=false
  return tapped?this.at(p,side):null
 }
}
