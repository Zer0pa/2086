import {loadAir60} from './air60.js'
import {sunlight59,ready59,grain59} from './material59.js'
import {loadWake} from './units/waterline.js'
import {loadRelief,relief,groundGrain,outcrops} from './bedrock.js'
// Cosmetic state belongs to a view, never the simulation, save or journal.
import {basin,loadBasin,scrub} from './valley.js'
import {loadOcean} from './ocean.js'
import {plumeURL} from './plume.js'
import {surfaceURL} from './surface.js'
import {climate} from './fronts.js'
export const names=['Essential','Enhanced','Cinematic']
const levels={essential:0,enhanced:1,cinematic:2}
export function quality(pref,device=globalThis.navigator){
 if(Object.hasOwn(levels,pref))return levels[pref]
 if(device?.connection?.saveData||device?.deviceMemory<=2)return 0
 return device?.hardwareConcurrency<=4||device?.deviceMemory<=4?1:2
}
// Two slow intervals to drop, five fast ones to climb. Dismiss very long
// gaps from sleep or tab switches. Never change pixels or input geometry.
export function adapt(b,dt,display){
 const mode=b.prefs?.quality||'auto'
 if(b.modeQuality!==mode){
  b.modeQuality=mode;b.detail=quality(mode);b.timing=null;requestPlume(b.detail)
 }
 if(mode!=='auto'||b.blocked||b.chartOpen||dt<=0){b.timing=null;return}
 // A watchdog can paint between display callbacks. Accumulate its elapsed
 // time without counting it as another presented frame.
 if(!display){b.debt=(b.debt||0)+dt;return}
 dt=Math.min(.25,dt+(b.debt||0));b.debt=0
 const a=b.timing??={warm:1.4,n:0,elapsed:0,late:0,bad:0,good:0}
 if(a.warm>0){a.warm-=dt;return}
 // A tightly paced 30 Hz display can still have ample time to draw.
 // Only hold quality when we measured work and at least 90% of frames
 // arrived on that cadence with a full 20 ms of CPU margin. Never
 // promote on these samples. Irregular intervals still trigger fallback.
 a.n++;a.elapsed+=dt;if(dt>.025)a.late++
 if(dt>=.029&&dt<=.037&&b.workMs>=0&&b.workMs<=12)a.onBeat=(a.onBeat||0)+1
 if(a.elapsed<1.6)return
 const rate=a.n/a.elapsed,miss=a.late/a.n
 const paced=rate>=29&&rate<=31&&a.onBeat>=a.n*.90
 a.bad=!paced&&(rate<40||miss>.23)?a.bad+1:0
 a.onBeat=0
 a.good=rate>=55&&miss<.04?a.good+1:0
 a.n=a.elapsed=a.late=0
 if(a.bad>=2&&b.detail>0){b.detail--;b.timing=null}
 else if(a.good>=5&&b.detail<2&&!globalThis.navigator?.connection?.saveData){b.detail++;b.timing=null;requestPlume(b.detail)}
}
export let sheet,plume
let loading=false,requestedPlume=false
export function loadSurface(mode='cinematic'){
 loadBasin();requestPlume(quality(mode))
 if(loading||typeof Image==='undefined'||typeof window==='undefined')return
 loading=true
 const im=new Image()
 im.decoding='async';im.fetchPriority='low'
 im.onload=()=>{sheet=im}
 im.onerror=()=>{loading=false}
 im.src=surfaceURL
}
// Keep the optional animation out of a cold Essential session. A later
// override or a quality upgrade can request it without reloading the field.
function requestPlume(level){
 loadAir60(level);sunlight59(level);loadOcean(level);loadWake(level);loadRelief(level)
 if(!level||requestedPlume||typeof Image==='undefined'||typeof window==='undefined')return
 if(!globalThis.navigator?.connection?.saveData&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
  requestedPlume=true
  const blast=new Image()
  blast.decoding='async';blast.fetchPriority='low'
  blast.onload=()=>{plume=blast}
  blast.src=plumeURL
 }
}
const sizes={block:.88,lab:.96,satellite:.88,core:1.21,refinery:1.06,reactor:.78,barracks:.94,factory:1.15,radar:.83,airfield:1.29,flak:.6,coil:.69,blade:.62,turret:.54,hail:.7}
// The disturbed ground reaches the marked edge of each plinth. Use
// completion to separate construction from actual damage. No extra draws.
export function foundations(c,things,z,level,map){
 if(!sheet||z<.32)return
 const alpha=Math.min(1,(z-.32)*3),prev=c.globalAlpha,zone=climate(map)
 for(let i=0;i<things.length;i++){
  const e=things[i],k=sizes[e.type]
  if(!k||e.deployed||e.memory)continue
  const w=201*k,h=134*k
  // Ploughed yards and district sidewalks retain less snow than exposed
  // utility pads. Vary only the wear and dust, never the physical socket.
  const street=e.type==='block',wear=(e.x*3+e.y*17)&7
  const swept=zone===1&&(e.type==='factory'||e.type==='refinery'||wear<2)
  const cell=e.type==='airfield'?5:e.build===1&&e.hp<.65*e.maxHp?4:street||swept?3:zone
  c.globalAlpha=prev*alpha*Math.min(street?.66:.74+.033*wear,.28+e.build*1.8)
  c.drawImage(sheet,256*(cell%3),cell<3?256:400,256,144,e.x*48-w/2,e.y*32-h/2+3,w,h)
 }
 c.globalAlpha=prev
}
// A shared pressure wedge replaces dozens of individual billboards per
// hull. Interleave phases, keep the bow locked to the heading and leave
// the old curved wake behind in the Effects timeline.
export function bow(g,phase,width,beam,moving,sub,level){
 if(!sheet)return false
 const alpha=g.globalAlpha,dx=moving?.021*Math.sin(phase*2.71):0
 const h=beam*(moving?6.9:5.2),w=width*(moving?1.44:1.19)
 const k=phase*1.61,y=-h*.5+beam*dx
 g.globalAlpha=alpha*(moving?sub?.36:.88:.4)
 // Both 256 px cells end in transparent water after x=224. Retain the
 // original bow anchor, scale and a three-texel interpolation gutter.
 g.drawImage(sheet,512,0,228,128,width*.447-w*.88,y,w*228/256,h)
 if(level>0&&moving&&!sub){
  g.globalAlpha=alpha*(.38+.17*Math.sin(k))
  g.drawImage(sheet,512,128,228,128,width*.436-w*(.9+dx),y+beam*Math.sin(phase*3.11)*.09,w*228/256,h)
 }
 g.globalAlpha=alpha
 return true
}

// Only the unoccupied terrain may be reused. The key includes the actual
// device-pixel transform (including shake), the image, map and viewport.
// Never cache visibility, buildings, moving water, trails or UI.
// Scale is in backing-store pixels per projected world pixel. A cropped
// 4092-wide Reach image stretches much sooner than an 80-cell field.
// Resolve each band independently. Keep world positions identical at every
// scale, including when devicePixelRatio is capped by the display budget.
function fade(x,lo,hi){
 const u=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
 return u*u*(3-2*u)
}
function paintLand(c,b,x,y,w,h,k,level,pixel){
 c.drawImage(b.terrain,x*k,y*k,w*k,h*k,x,y,w,h)
 if(!level)return
 const map=b.s.map
 // Blend in grain as a texel spans multiple output pixels. Guard the
 // widest views against hundreds of subpixel patches in the same frame.
 const fine=fade(pixel,.28,.74)
 const grain=Math.max(fade(pixel,.62,1.1),fade(pixel/k,.88,1.92)*fine)
 groundGrain(c,b.s,x,y,w,h,grain,level)
 grain59(c,x,y,w,h,pixel,level)
 scrub(c,b.s,x,y,w,h,fade(pixel,.34,.88),level)
 outcrops(c,b.s,x,y,w,h,fade(pixel,.18,map===10?.59:.72),level)
}
export function landLayer(b,x,y,w,h,k,level){
 const {c,cv}=b
 const width=cv?.width,height=cv?.height
 const pixel=b.cam.z*Math.min(2.5,b.dpr||1,b.scaleY||b.dpr||1)
 if(level<1||!sheet||!basin||pixel<=.18||!width||!height||width*height>2097152||!c.getTransform||typeof OffscreenCanvas!=='function'){
  b.landMemo=null
  return paintLand(c,b,x,y,w,h,k,level,pixel)
 }
 const m=c.getTransform()
 let a=b.landMemo
 if(!a||a.width!==width||a.height!==height||a.terrain!==b.terrain||a.map!==b.s.map||a.level!==level||a.detailMap!==relief||a.light!==ready59()){
  a=b.landMemo={width,height,light:ready59(),detailMap:relief,terrain:b.terrain,map:b.s.map,level}
 }
 if(a.sx!==m.a||a.sy!==m.d||a.tx!==m.e||a.ty!==m.f||a.zoom!==b.cam.z||a.pixel!==pixel||a.x!==x||a.y!==y||a.w!==w||a.h!==h){
  Object.assign(a,{sx:m.a,sy:m.d,tx:m.e,ty:m.f,zoom:b.cam.z,pixel,x,y,w,h,age:0})
 }
 // Wait for an idle camera. Moving views use a direct crop at native resolution.
 if(a.age++<2||a.disabled)return paintLand(c,b,x,y,w,h,k,level,pixel)
 if(!a.buf){
  try{
   a.buf=new OffscreenCanvas(width,height)
   a.g=a.buf.getContext('2d',{alpha:false})
   a.buf.addEventListener?.('contextlost',()=>{a.disabled=true})
   a.buf.addEventListener?.('contextrestored',()=>{a.disabled=!a.g;a.age=0})
   if(!a.g)a.disabled=true
  }catch{a.disabled=true}
 }
 if(a.disabled)return paintLand(c,b,x,y,w,h,k,level,pixel)
 if(a.age===3){
  const g=a.g
  g.setTransform(1,0,0,1,0,0)
  g.clearRect(0,0,width,height)
  g.setTransform(m.a,m.b,m.c,m.d,m.e,m.f)
  g.imageSmoothingEnabled=c.imageSmoothingEnabled
  g.imageSmoothingQuality=c.imageSmoothingQuality
  paintLand(g,b,x,y,w,h,k,level,pixel)
 }
 c.save()
 c.setTransform(1,0,0,1,0,0)
 c.drawImage(a.buf,0,0)
 c.restore()
}
