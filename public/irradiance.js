// Project a small number of already-visible fireballs onto the ground.
// The same field also lights the smoke. No hidden entity or unseen event is
// consulted, even briefly. No changes to simulation or FX lifetimes.
let pool,spill,penumbra
function kernel(width,height,sample){
 const img=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas')
 img.width=width;img.height=height
 const g=img.getContext('2d'),p=g.createImageData(width,height)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const k=4*(j*width+i)
  const value=sample((i+.5)/width,(j+.5)/height)
  for(let n=0;n<4;n++)p.data[k+n]=value[n]
 }
 g.putImageData(p,0,0)
 return img.transferToImageBitmap?.()??img
}
const clip=x=>Math.min(1,Math.max(0,x))
function init(){
 if(pool)return
 pool=kernel(112,112,(u,v)=>{
  const d=(2*u-1)**2+(2*v-1)**2,f=clip(1-d)
  return [247,97+65*f*f,28+50*f**6,255*f*f/(1+6*d)]
 })
 spill=kernel(72,72,(u,v)=>{
  const f=clip(1-(u*2-1)**2-(v*2-1)**2)
  return [246,97+90*f,24+77*f,255*f**2]
 })
 penumbra=kernel(88,48,(u,v)=>{
  const d=Math.abs(2*v-1),opening=.54+.46*u
  const a=clip((opening-d)*4)*clip(u*17)*(1-u)**1.4
  return [10,12,21,a*253]
 })
}
// Soft coverage of ground behind each occluder. All actor silhouettes are
// drawn over this pass. Bounded by visible count and the camera, no readback.
export function incident(g,fx,things,v){
 if(!fx.columns.length||fx.calm||v.level!==2||v.building||v.z<.72)return
 let remaining=2
 for(let i=fx.columns.length-1;i>=0&&remaining;i--){
  const a=fx.columns[i],t=a.t/a.life
  if(t<0||t>.85)continue
  const r=(126+75*t)*a.s,x=a.x,y=a.y
  if(x+r<v.x||x-r>v.x+v.w||y+r<v.y||y-r>v.y+v.h)continue
  remaining--
  init()
  const lum=Math.min(1,.52+t*12)*(1-t)**1.72
  g.save()
  g.globalCompositeOperation='lighter';g.globalAlpha=lum*.8
  g.drawImage(pool,x-r,y-r*.68,2*r,1.36*r)
  g.globalCompositeOperation='source-over'
  let n=8
  for(const e of things){
   if(!n)break
   if(e.build<.8||!e.type||e.type==='bridge')continue
   const dx=48*e.x-x,dy=32*e.y-y,d2=dx*dx+2.25*dy*dy
   if(d2<625||d2>r*r*.63)continue
   const w=footprint[e.type]
   if(!w)continue
   n--
   const d=Math.sqrt(d2),u=dx/d,k=1.5*dy/d
   const len=Math.min((r-d)*.81,w*2.75)
   g.save()
   g.globalAlpha=(1-d/r)*lum*.69
   g.transform(u,k*.667,-k,u*.667,48*e.x,32*e.y)
   g.drawImage(penumbra,-.21*w,-w*1.34,len,2.68*w)
   g.restore()
  }
  g.restore()
 }
}
const footprint={factory:56,core:56,reactor:38,refinery:51,barracks:40,airfield:62,radar:32,miner:20,buggy:13,tank:20,artillery:17,turret:19,mech:12,goliath:34,anvil:19,coil:18,hail:21,flak:14}
export function incandescence(g,a,age){
 if(!spill)init()
 const r=(57+24*age)*a.s
 g.save();g.globalCompositeOperation='lighter'
 g.globalAlpha=.36*(1-age)**1.45
 g.drawImage(spill,a.x-r,a.y-r*(1.06+.73*age),r*2,r*1.5)
 g.restore()
}
