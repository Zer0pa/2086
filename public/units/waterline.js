// Hull geometry measured on the side views in the current packed atlases.
// Forward extent, aft extent and half-beam in world pixels, before projection.
// The alpha cutoff is at the waterline, below the visible superstructure.
import {coastZones} from '../world.js'
const dimensions={
 carrier:[73,68,27.5],breaker:[70,62,16.4],cutter:[47,45,11.6],
 undertow:[54,52,9.5],landing:[38,38,18],tide:[28,29,13],peregrine:[32,31,16]
}
export const wakeURL='/units/wake-922458d73789.webp'
let sheet,requested=false,reduced
function quiet(){
 reduced??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 return reduced?.matches||globalThis.navigator?.connection?.saveData
}
export const jetReady=()=>!!sheet&&!quiet()
export const reflecting=(level,z)=>level===2&&z>1.1&&jetReady()
export function loadWake(level=2){
 if(!level||requested||quiet()||typeof Image==='undefined'||typeof window==='undefined')return
 requested=true
 const image=new Image()
 image.fetchPriority='low';image.decoding='async'
 image.onload=()=>{if(image.width===768&&image.height===240)sheet=image}
 image.onerror=()=>{requested=false}
 image.src=wakeURL
}
// Clip only near shore. Work in interpolated world coordinates and merge
// each requested row. The public chart excludes bridge footprints. No
// opponent, viewer state, dynamic object or visibility query enters this.
function contact(g,map,x,y,w,h,wet){
 const cells=coastZones(map)
 if(!cells)return !wet
 const n=Math.sqrt(cells.length),a=Math.max(0,Math.floor((x-w)/12)),b=Math.min(n,Math.ceil((x+w)/12))
 const top=Math.max(0,Math.floor((y-h)/8)),end=Math.min(n,Math.ceil((y+h)/8))
 const wanted=wet?1:0
 let full=x>=w&&y>=h&&x+w<=n*12&&y+h<=n*8
 for(let j=top;j<end&&full;j++)for(let i=a;i<b;i++)if(cells[n*j+i]!==wanted){full=false;break}
 if(full)return true
 g.beginPath()
 let any=false
 for(let j=top;j<end;j++)for(let i=a;i<b;){
  if(cells[n*j+i]!==wanted){i++;continue}
  const left=i++
  while(i<b&&cells[n*j+i]===wanted)i++
  any=true
  // A sloping shore crosses a row between the two safe intervals.
  // Trim the protruding edge within that row. The mask never expands
  // into a dry or bridge cell, even for an isolated inlet one cell wide.
  const l=left*12-x,r=i*12-x,t=j*8-y
  if(!wet||left===a&&i===b){g.rect(l,t,r-l,8);continue}
  const up=(j-1)*n,down=(j+1)*n,step=i-left>1?12:6
  const ul=left>a&&cells[up+left]!==1?step:0,ur=i<b&&cells[up+i-1]!==1?step:0
  const dl=left>a&&cells[down+left]!==1?step:0,dr=i<b&&cells[down+i-1]!==1?step:0
  if(!(ul||ur||dl||dr))g.rect(l,t,r-l,8)
  else{
   g.moveTo(l+ul,t);g.lineTo(r-ur,t)
   if(ur&&dr)g.lineTo(r,t+4)
   g.lineTo(r-dr,t+8);g.lineTo(l+dl,t+8)
   if(ul&&dl)g.lineTo(l,t+4)
   g.closePath()
  }
 }
 if(any)g.clip()
 return any
}
// This pose-local sheet replaces the elliptical contact and two generic
// bow images. The longer, position-dependent curve remains in Effects.
export function pressure(g,e,s,time,theta,level,z,x,y,mirror,w=0,h=0){
 const profile=dimensions[e.type]
 if(!sheet||!profile||!level||z<.6||quiet()||!Number.isFinite(x+y))return false
 const [ahead,aft,beam]=profile,sub=e.type==='undertow'
 const moving=e.walking,scale=(ahead+aft)/108,lateral=beam/13
 const hx=scale*(moving?96:80),hy=lateral*40
 const c=Math.cos(theta),d=Math.sin(theta)
 const middle=scale*(moving?27:54)-aft
 const radius=hx+Math.abs(middle)
 const factor=w/52
 let rx=Math.abs(c)*radius+Math.abs(d)*hy+1,ry=(Math.abs(d)*radius+Math.abs(c)*hy)*.719+1
 if(mirror){
  rx=Math.max(rx,(Math.max(26-mirror.left,mirror.left+mirror.width-26))*factor+3)
  ry=Math.max(ry,Math.max((26-mirror.top)*factor+h,(mirror.top+mirror.height-26)*factor-h)+4)
 }
 g.save()
 if(contact(g,s.map,x,y,rx,ry,true)){
  if(mirror){
   const a=g.globalAlpha,p=time*2.7+(e.id||0)*.39
   g.globalAlpha=a*(moving?.54:.78)*Math.min(1,(z-1.1)*2)
   g.drawImage(mirror.image,(mirror.left-26)*factor+1.24*Math.sin(p),(mirror.top-26)*factor-h+Math.sin(p*.72),mirror.width*factor,mirror.height*factor)
   g.globalAlpha=a
  }
  g.transform(c,.719*d,-d,.719*c,0,0)
  const id=e.id||0
  g.globalAlpha*=sub?.4:moving?.89:.85
  if(moving){
   const phase=Math.floor(time*(10+(id%5)*.63)+id*2.38)&7
   g.drawImage(sheet,phase%4*192,(phase>>2)*80,192,80,-aft-69*scale,-hy,192*scale,hy*2)
  }else{
   const broad=beam/(ahead+aft)>.17
   g.drawImage(sheet,broad?160:0,160,160,80,-aft-26*scale,-hy,160*scale,hy*2)
  }
 }
 g.restore()
 return true
}
// The Lift is a tiltrotor. Downwash is appropriate at hover, never for
// jets, airships or high-speed transit. Resolve the surface under each
// nacelle independently and clip to its surface outside bridge footprints.
export function rotorWash(g,e,s,time,theta,level,z,x,y){
 if(!sheet||level<2||z<.94||e.walking||quiet()||!Number.isFinite(x+y))return
 const grid=coastZones(s.map),n=Math.sqrt(grid?.length||0)
 const c=Math.cos(theta),d=Math.sin(theta),id=e.id||0
 const alpha=g.globalAlpha
 for(let side=-1;side<=1;side+=2){
  const u=-1*c-side*32*d,v=(-1*d+side*32*c)*.719
  const left=Math.floor((x+u)/12),top=Math.floor((y+v)/8)
  if(grid&&(left<0||top<0||left>=n||top>=n))continue
  const wet=grid?.[left+n*top]===1
  const f=Math.floor(time*9+id*.618+side)&3
  g.save()
  if(contact(g,s.map,x,y,Math.abs(u)+31,Math.abs(v)+21,wet)){
   g.globalAlpha=alpha*(wet?.57:.34)
   g.drawImage(sheet,320+56*(f+(wet?0:4)),172,56,56,u-31,v-20,62,40)
  }
  g.restore()
 }
}
// The paired nozzles retain their separate positions and use the existing
// additive group. Two tiny stamps replace the paired triangle passes.
export function exhaust(g,x,y,length,width,phase,band){
 if(!sheet||quiet())return false
 const f=(band===0?0:band===1?6:10)+Math.floor(phase*14)%(band?4:6)
 const u=320+64*(f%7),v=f<7?160:228
 const a=g.globalAlpha
 g.globalAlpha=a*.83
 g.drawImage(sheet,u,v,64,12,x-length,y-width,length,width*2)
 g.drawImage(sheet,u,v,64,12,x-length,-y-width,length,width*2)
 g.globalAlpha=a
 return true
}
