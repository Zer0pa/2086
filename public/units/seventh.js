import {enamel60,pigment60} from '../finish60.js'
// Orthographic film units. Each mobile sculpt has sixteen views rendered from
// the same camera height. Overlay colours mark the player, not the doctrine.
import {pressure,rotorWash,exhaust,reflecting,jetReady} from './waterline.js'
import {bow} from '../prometheus.js'
import {braced,cloaked} from '../sim.js'
import {softPuff} from '../fx.js'
import {sheets} from './atlas.js'
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin
const limit=n=>Math.min(1,Math.max(0,n))
const views={
  // sheet number, index, cell extent in world pixels, height of cell centre
  goliath:[0,0,133,11],carrier:[0,1,169,8],shrike:[0,2,92,39],
  fighter:[0,3,81,38],landing:[0,4,90,7],cutter:[0,5,111,7],
  hail:[0,6,134,19],flak:[0,7,106,19],lift:[0,8,112,41],
  coil:[1,0,158,38],blade:[1,1,157,42],airfield:[1,2,203,16],
  dock:[1,3,211,19],wall:[1,4,75,12],mole:[1,5,100,18],
  deployed:[1,11,165,19],
  tide:[2,0,72,7],anvil:[2,1,79,9],ghost:[2,2,70,7],
  peregrine:[2,3,85,11],bellwether:[2,4,151,49],breaker:[2,5,157,9],
  veil:[2,6,120,39],undertow:[2,7,133,4],
  marine:[3,0,45,9],guard:[3,7,49,10],scout:[3,15,46,9]
}
const sources=[],frames=new Map(),steps=new Map(),shadow=new Map(),cloaks=new Map()
const airborne=new Set(['fighter','shrike','lift','bellwether','veil'])
const naval=new Set(['carrier','cutter','breaker','undertow'])
const transports=new Set(['landing','lift','tide','anvil','ghost'])
const make=(w,h)=>{
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h)
 const a=document.createElement('canvas');a.width=w;a.height=h;return a
}
export const sheetFor=kind=>views[kind]?.[0]
export const readyFor=kind=>!!sources[sheetFor(kind)]
let requested=false
export function requestAtlas(image,url,accept){
 if(typeof HTMLImageElement!=="undefined"&&image instanceof HTMLImageElement&&typeof createImageBitmap==="function"){
  fetch(url,{priority:image.fetchPriority}).then(response=>{
   if(!response.ok)throw Error('Missing sheet')
   return response.blob()
  }).then(blob=>createImageBitmap(blob)).then(accept,()=>{image.src=url})
 }else image.src=url
}
export function ensureArt(){
 if(requested||typeof Image!=='function'||typeof window==='undefined')return
 requested=true
 for(const [i,sheet] of sheets.entries()){
  const src=new Image()
  src.decoding='async'
  const loaded=asset=>{
   sources[i]=asset
   window.dispatchEvent(Object.assign(new Event('rift-art-ready'),{sheetIndex:i}))
  }
  src.onload=()=>loaded(src)
  requestAtlas(src,sheet.src,loaded)
 }
}
// Recolour one view on first use. An LRU caps memory through extended games
// with changing directions, mixed player colours and captures.
// Count actual cropped pixels as well as handles. The old 116-entry
// colour LRU could keep 19.1 MiB, yet cyclically reject an entire air wing.
// Retain more small cells within a slightly smaller payload ceiling.
const usedPixels=new WeakMap()
function stamp(map,key,val,max,pixels=Infinity){
 const area=v=>v.width*v.height
 let used=usedPixels.get(map)||0
 while(map.size&&(map.size>=max||used+area(val)>pixels)){
  const id=map.keys().next().value,old=map.get(id)
  used-=area(old);old.close?.();map.delete(id)
 }
 usedPixels.set(map,used+area(val))
 map.set(key,val)
 return val
}
function touch(map,key){
 const v=map.get(key)
 if(v){map.delete(key);map.set(key,v)}
 return v
}
function view(i,n,color){
 const key=i+'-'+n+'-'+color
 const cache=i===3?steps:frames,old=touch(cache,key)
 if(old)return old
 const [x,y,w,h]=sheets[i].frames[n]
 const a=make(w,h),g=a.getContext('2d',{willReadFrequently:true})
 g.drawImage(sources[i],x,y,w,h,0,0,w,h)
 try{
  const pixels=g.getImageData(0,0,w,h),data=pixels.data
  const rgb=parseInt(pigment60(color).slice(1),16),R=rgb>>16,G=rgb>>8&255,B=rgb&255
  for(let k=0;k<data.length;k+=4){
   if(data[k+3]<8)continue
   const r=data[k],g=data[k+1],b=data[k+2],sat=Math.min(g,b)-r
   if(sat<19||Math.abs(b-g)>62){enamel60(data,k,r,g,b);continue}
   const f=Math.min(1,(sat-19)/28),v=(g+b)/435,shine=Math.max(0,g-195)*.52
   enamel60(data,k,r+(R*v+shine-r)*f,g+(G*v+shine-g)*f,b+(B*v+shine-b)*f)
  }
  g.putImageData(pixels,0,0)
 }catch{ /* Browsers with canvas privacy guards still display the sculpt. */ }
 return stamp(cache,key,a.transferToImageBitmap?.()??a,i===3?144:204,i===3?Infinity:18*262144)
}
// All overlays, shadows and animation anchors use the old square cell.
// Draw only its occupied rectangle, at its original subpixel position.
function drawFrame(g,im,i,n,x,y,extent){
 const sheet=sheets[i],frame=sheet.frames[n],scale=extent/sheet.size
 g.drawImage(im,x+frame[4]*scale,y+frame[5]*scale,frame[2]*scale,frame[3]*scale)
}
function shadowFor(i,n,im){
 const key=i+'-'+n,old=touch(shadow,key)
 if(old)return old
 // Project only occupied texels, preserving the 84-pixel sampling grid
 // and a transparent filter gutter. Entries are shared across all colours.
 const [,,w,h,x,y]=sheets[i].frames[n],k=84/sheets[i].size
 const left=Math.floor(x*k)-1,top=Math.floor(y*k)-1
 const width=Math.ceil((x+w)*k)-left+1,height=Math.ceil((y+h)*k)-top+1
 const a=make(width,height),g=a.getContext('2d')
 drawFrame(g,im,i,n,-left,-top,84)
 g.globalCompositeOperation='source-in';g.fillStyle='#060d13';g.fillRect(0,0,width,height)
 const image=a.transferToImageBitmap?.()??a
 return stamp(shadow,key,{image,width,height,left,top,close:()=>image.close?.()},246,62*84*84)
}
// Use the same bounded cache as ground shadows. Aircraft and ships occupy
// different headings. Air occlusion is colour independent. Water has a
// colour key because the reflected light includes the near side's paint.
let readback=true
function receiver(i,n,im,tint){
 if(!readback)return null
 const key=(tint||'air')+'-'+i+'-'+n,old=touch(shadow,key)
 if(old)return old
 const N=52,[,,sw,sh,x,y]=sheets[i].frames[n],k=N/sheets[i].size
 const left=Math.floor(x*k)-2,top=Math.floor(y*k)-2
 const width=Math.ceil((x+sw)*k)-left+2,height=Math.ceil((y+sh)*k)-top+2
 const layer=make(width,height),ctx=layer.getContext('2d',{willReadFrequently:true})
 drawFrame(ctx,im,i,n,-left,-top,N)
 let dst
 try{dst=ctx.getImageData(0,0,width,height)}catch{readback=false;return null}
 const a=dst.data,pitch=width*4
 let out=layer
 if(!tint){
  // Separable finite angular source. The apparent radius grows in world
  // pixels as the footprint increases. Do this once per heading.
  for(let p=pitch+4;p<a.length-pitch-4;p+=4)
   a[p]=(a[p-1]+a[p+7]+2*a[p+3])*.25
  for(let p=pitch;p<a.length-pitch;p+=4)a[p+3]=(a[p-pitch]+a[p+pitch]+2*a[p])*.25
  for(let p=0;p<a.length;p+=4){a[p]=3;a[p+1]=12;a[p+2]=21}
  ctx.putImageData(dst,0,0)
 }else{
  // Estimate the near waterline column by column. A planar flip of
  // the full image puts the stern at the bow for diagonal headings.
  const keel=new Int16Array(width)
  let lo=height,hi=0
  for(let u=1;u<width-1;u++)for(let v=height-2;v>0;v--){
   if(a[pitch*v+4*u+3]<91)continue
   keel[u]=v;lo=Math.min(lo,v);hi=Math.max(hi,v);break
  }
  if(!hi)return null
  const rows=hi-lo+16
  out=make(width,rows)
  const mirror=out.getContext('2d'),image=mirror.createImageData(width,rows),b=image.data
  for(let u=1;u<width-1;u++){
   const v=keel[u]
   if(!v)continue
   for(let j=0;j<14;j++){
    const at=v-lo+j,p=at*pitch+4*u
    const wave=sin(4.33*at+u*.27)+sin(.91*at-u*.11)
    const srcX=Math.min(width-1,Math.max(0,u+Math.round(wave*j*.14)))
    const srcY=Math.min(height-1,v-Math.floor(Math.max(0,j-2)*1.58+wave*.55))
    if(srcY<0)break
    const q=srcY*pitch+4*srcX
    const f=(1-j/14)**1.48
    b[p]=a[q]*.56;b[p+1]=a[q+1]*.65+7;b[p+2]=a[q+2]*.73+14
    b[p+3]=f*(j<4?225:(.65+.17*wave)*a[q+3])
   }
  }
  mirror.putImageData(image,0,0)
  return keep(out,top+lo-2)
 }
 return keep(out,top)
 function keep(c,y0){
  const image=c.transferToImageBitmap?.()??c
  return stamp(shadow,key,{image,width,height:c.height,left,top:y0,close:()=>image.close?.()},246,62*84*84)
 }
}
function ellipse(g,x,y,w,h,fill,stroke=null,width=1){
 g.beginPath();g.ellipse(x,y,w,h,0,0,tau)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
// Each pair of non-overlapping exhaust cones shares a colour and blend.
// One paint for both paths still leaves their lengths and phase continuous.
function twin(g,x,y,l,w,color){
 g.fillStyle=color;g.beginPath()
 g.moveTo(x,y-w);g.lineTo(x-l,y);g.lineTo(x,y+w);g.closePath()
 g.moveTo(x,-y-w);g.lineTo(x-l,-y);g.lineTo(x,-y+w);g.fill()
}
// A light silhouette remains selectable before the atlas has decoded, and
// doubles as a team-coloured fallback on restricted browsers.
function sketch(g,kind,dir,w,h,color){
 const jet=airborne.has(kind)
 if(views[kind][0]===3){
  g.save();g.translate(0,-h)
  ellipse(g,0,0,7,10,'#152131',color,2)
  ellipse(g,1,-5,5,5,color)
  g.strokeStyle='#bdc9cc';g.lineWidth=2.4
  g.beginPath();g.moveTo(0,0);g.lineTo(15*cos(dir),10*sin(dir));g.stroke()
  g.restore();return
 }
 g.save();g.translate(0,-h);g.scale(w/100,w/143);g.rotate(dir)
 g.fillStyle='#18252c';g.strokeStyle='#cedee4';g.lineWidth=2
 g.beginPath()
 const p=jet?[[47,0],[-23,-39],[-14,-7],[-34,-3],[-34,3],[-14,7],[-23,39]]:[[-34,-18],[25,-18],[39,0],[25,18],[-34,18]]
 p.forEach(([x,y])=>g.lineTo(x,y))
 g.closePath();g.fill();g.stroke();g.fillStyle=color;g.fillRect(-16,-10,31,20);g.restore()
}
// Foam wraps around the stem. The longer wake is painted by Effects from
// positions already travelled, so a turn leaves a curve in the water.
export function wake(g,e,time,width,level=2){
 const phase=time+(e.id||0)*.57,alpha=g.globalAlpha
 const kind=e.type,sub=kind==='undertow',swim=kind==='marine'
 const beam=width*(sub?.11:kind==='breaker'?.117:kind==='cutter'?.142:kind==='carrier'?.17:.224)
 const capsule=kind==='tide'||kind==='landing'||kind==='peregrine'
 const moving=e.walking,count=moving?9:5
 g.save();g.scale(1,.719);g.rotate(e.a||0)
 ellipse(g,0,0,width*.398,beam,'#00162168')
 if(!swim&&bow(g,phase,width,beam,moving,sub,level)){g.restore();return}
 for(const side of [-1,1]){
  for(let i=0;i<count;i++){
   const u=(phase*(moving?.57:.126)+i/count+.17*side+1)%1
   const arc=1-(capsule?.12:.55)*Math.pow(Math.max(0,1-3.5*u),2)
   const x=width*(.438-u*(moving?1.008:.856))
   const y=beam*(arc+(moving?.412*u:0)+.06*sin(17*u+phase*3))
   const alpha1=alpha*(moving?.87:.45)*sin(pi*u)**.58
   const r=Math.max(5,width*(.081+.032*sin(15.1*u+side*2.6)))
   softPuff(g,x,side*y,r*1.58,alpha1,i,'spray',swim?.75:.57)
  }
  if(moving&&!sub){
   for(let i=0;i<4;i++){
    const u=(phase*1.5+i*.25)%1
    const x=width*(.413-u*.182)
    const y=beam*((capsule?.67:.31)+u*(capsule?.66:.98))
    softPuff(g,x,side*y,4+width*(.051+u*.045),alpha*(1-u),i,'spray',1)
   }
  }
 }
 g.restore()
}
// Keep air shadows on the ground. In the old painter order the last
// aircraft in a wing could darken the entire top of an earlier aircraft.
// Only visible, in-frame contacts from this draw enter the weak cache.
const flight60=new WeakMap()
export function airShadow60(g,e,color,t,x,y,level,still){
 const kind=e.type
 if(e.memory||!airborne.has(kind))return
 const [i,idx,w,h]=views[kind]
 if(!sources[i])return
 const a=e.a||0,dir=(Math.round(a*16/tau)+16)%16,theta=dir*tau/16
 const lift=kind==='lift',heavy=kind==='bellwether'
 const p=t+(e.id||0)*.369,n=idx*16+dir+(lift?16*(Math.floor(p*25)%2):0)
 const im=view(i,n,color)
 const soft=level&&receiver(i,n,im),patch=soft||shadowFor(i,n,im)
 const scale=w/(soft?52:84)
 let f=flight60.get(e)
 if(!f)flight60.set(e,f={a,t,rate:0,bank:0})
 // Recover the sense of a turn from visible bearings. Drop old motion
 // across seeks and reacquisition. No target, goal or hidden state.
 const dt=t-f.t
 if(still||!level||lift||dt<0||dt>.24){
  f.rate=f.bank=0
 }else if(dt>0){
  const da=a-f.a
  f.rate=Math.max(-.34,Math.min(.34,f.rate*Math.exp(-4.5*dt)+.73*Math.atan2(sin(da),cos(da))))
  f.bank+=(f.rate-f.bank)*(1-Math.exp(-13*dt))
 }
 f.t=t;f.a=a
 const phase=(Math.imul(e.id||0,0x9e3779b9)>>>0)*tau/4294967296
 // A shallow echelon. Vary apparent clearance only, never world x/y.
 const rise=still||!level?0:sin((heavy?1.4:2.3)*t+phase)*1.75
 f.offset=rise+(level&&!lift?4.3*cos(phase):0)
 const roll=f.bank+(still||!level||lift?0:(e.walking?.139:.042)*sin(1.74*t+phase))
 f.s=sin(roll);f.c=cos(roll)
 const height=(h-f.offset)/.695
 g.save();g.globalAlpha*=Math.min(.52,.46+.008*f.offset)
 g.translate(x+.75*height,y+.288*height)
 project60(g,theta,f,true)
 g.drawImage(patch.image,patch.left*scale-w/2,patch.top*scale-w/2,patch.width*scale,patch.height*scale)
 g.restore()
}
// Resolve the residual yaw between 16 baked headings and project the
// wing axis into either the sun or camera plane. Apply about the fuselage
// so engine outlets, nav lamps and wings stay attached as the ship rolls.
function project60(g,theta,f,shade){
 const x=cos(theta),y=sin(theta),u=cos(f.a),v=sin(f.a)*.719
 const r=-sin(f.a)*f.c-(shade?.75*f.s:0)
 const s=.719*u*f.c+(shade?-.288:.695)*f.s
 g.transform(u*x-r*y,v*x-s*y,(u*y+r*x)/.719,(v*y+s*x)/.719,0,0)
}
export function seventh(g,e,color,t,overWater,glow,s,level=2,z=1,groundX=e.x*48,groundY=e.y*32){
 const kind=e.type==='factory'&&e.deployed?'deployed':e.type
 const spec=views[kind]
 if(!spec)return false
 const [i,idx,w,h]=spec,a=e.a||0,p=t+(e.id||0)*.369
 const air=airborne.has(kind),sea=naval.has(kind)||overWater
 const cloak=s&&i===2&&cloaked(s,e),brace=s&&braced(s,e)
 const swimmer=kind==='marine'&&sea,hover=kind==='peregrine'
 const boost=hover&&s&&e.boost>s.tick
 const dir=(Math.round(a*16/tau)+16)%16,theta=dir*tau/16
 let n=i===1?idx:idx*16+dir
 if(i===3){
  const rate=kind==='scout'?15:kind==='guard'?10:12
  const stride=brace?7:e.walking?1+Math.floor(p*rate)%6:0
  n+=16*stride
 }
 const dive=kind==='mole'&&e.walking
 if(kind==='mole')n+=Math.floor(p*12)%6
 if(kind==='lift')n+=16*(Math.floor(p*25)%2)
 if(kind==='deployed')n+=Math.round(limit(e.build??1)*11)
 if(!sources[i]){sketch(g,kind,a,w,h,color);return true}
 const alpha=g.globalAlpha,im=view(i,n,color)
 const rig=air&&flight60.get(e)
 const flown=rig&&rig.t===t
 const zz=flown?rig.offset:air?sin((kind==='bellwether'?1.4:3)*p)*2.5:
  swimmer?8+sin(4*p):hover?sin(5*p)*1.25:sea?(kind==='tide'?5:0)+sin(2*p)*1.2:
  i===2&&e.walking?.57*sin(23*p):0
 g.save()
 if(sea&&s){
  if(cloak)g.globalAlpha=alpha*.38
  const mirror=!cloak&&reflecting(level,z)&&(kind==='carrier'||kind==='breaker'||kind==='cutter'||kind==='landing'||kind==='tide')
    ?receiver(i,n,im,color):null
  if(!pressure(g,e,s,t,theta,level,z,groundX,groundY,mirror,w,h))wake(g,e,t,swimmer?28:kind==='undertow'?w*.76:w,level)
  g.globalAlpha=alpha
 }
 if(dive){
  ellipse(g,0,0,28,14,'#0e18295f',color+'cb',2)
  for(let j=0;j<3;j++){
   const u=(p+j/3)%1
   g.globalAlpha=alpha*(1-u)*.75
   ellipse(g,0,0,18+u*31,10+u*14,null,color,1.8)
  }
  g.globalAlpha=alpha
  glow(g,0,-3,18,color,.92)
  g.beginPath();g.ellipse(0,-2,25,14,0,0,tau);g.clip()
  drawFrame(g,im,i,n,-w/2,-w/2+27,w)
  g.restore();return true
 }
 if(!sea&&s&&!flown){
  g.save()
  g.globalAlpha=alpha*(cloak?.18:air?.34:.53)
  if(air){
   g.translate(kind==='bellwether'?34:28,12)
  }else{
   // Project the elevation along the sun azimuth onto the contact plane.
   g.translate(i===3?1:5,i===3?1:4);g.transform(1,0,-.53,.69,0,0)
   ellipse(g,1,1,w*(i===3?.18:.305),w*(i===3?.12:.19),'#071016')
  }
  const airPatch=air&&level>0&&receiver(i,n,im)
  const patch=airPatch||shadowFor(i,n,im),scale=w/(airPatch?52:84)
  g.drawImage(patch.image,patch.left*scale-w/2,patch.top*scale-w/2-(air?0:h),patch.width*scale,patch.height*scale)
  g.restore()
 }
 if(kind==='lift'&&s)rotorWash(g,e,s,t,theta,level,z,groundX,groundY)
 g.translate(0,zz)
 if(flown){g.translate(0,-h);project60(g,theta,rig,false);g.translate(0,h)}
 if(i===0&&air&&e.walking&&kind!=='lift'){
  g.save();g.translate(0,-h);g.scale(1,.69);g.globalCompositeOperation='lighter'
  const twins=kind==='shrike',x=-w*(twins?.29:.30),y=w*(twins?.08:.091)
  g.rotate(theta)
  if(level<1||!thrust(g,x,p,glow)){
   glow(g,x,-y,13,'#79cbff',.63)
   glow(g,x,y,13,'#79cbff',.63)
   twin(g,x,y,29+8*sin(40*p),3.8,'#8edbff7e')
   twin(g,x,y,14+5*sin(57*p),2.4,'#fff2bada')
  }
  g.restore()
 }
 if(i===2){
  if(level>0&&s&&kind==='bellwether')lamps(g,theta,p,h)
  drive(g,e,theta,p,h,color,glow,boost,brace,level)
 }
 if(swimmer){
  g.save()
  g.beginPath();g.rect(-23,-36,46,31);g.clip()
  drawFrame(g,im,i,n,-w/2,-w/2-h,w)
  g.restore()
  ellipse(g,0,-5,10,1.6,'#a6e5e09b')
 }else if(cloak){
  phased(g,im,i,n,color,p,w,h)
 }else drawFrame(g,im,i,n,-w/2,-w/2-h,w)
 if(i===2)lights(g,e,theta,p,h,color,glow,boost,brace)
 if(s&&(kind==='goliath'||kind==='deployed'||kind==='breaker'||kind==='anvil')){
  const ship=kind==='breaker',apc=kind==='anvil'
  const dir=kind==='deployed'?0:theta
  const x0=ship?-39:-24,y0=ship?7:apc?11:13,z0=ship?35:apc?22:26
  for(const side of [-1,1]){
   const x=x0*cos(dir)-side*y0*sin(dir),y=(x0*sin(dir)+side*y0*cos(dir))*.719-z0
   for(let j=0;j<5;j++){
    const u=(p*(apc?1.16:.81)+j*.2+side*.068+1)%1
    const drag=e.walking?(ship?54:36):0
    const xx=x+u*(14+6*sin(j+p*6)-drag*cos(dir))
    const yy=y-u*((ship?43:apc?17:31)+drag*.719*sin(dir))
    const r=(ship?7:apc?3:5)+u*(ship?25:apc?8:17)
    softPuff(g,xx,yy,r,alpha*(1-u)*(apc?.49:.93),j,ship?'ash':'mist')
   }
  }
 }
 const charge=kind==='coil'||kind==='blade'
 if(charge){
  const y=kind==='coil'?-69:-47,pulse=.56+.19*sin(p*5)
  g.globalCompositeOperation='lighter'
  glow(g,0,y,kind==='coil'?24:23,kind==='coil'?'#56baff':'#b858ff',pulse)
  if(kind==='coil'){
   for(let j=0;j<3;j++){
    const x=p*2+j*tau/3
    g.beginPath();g.moveTo(0,y);g.lineTo(12*cos(x),y-7+6*sin(x))
    g.lineTo(28*cos(x+.16),y+18*sin(x+.16))
    g.strokeStyle='#b4e4ffa8';g.lineWidth=1;g.stroke()
   }
  }else{
   g.beginPath();g.moveTo(0,y-24);g.lineTo(0,y+20)
   g.strokeStyle='#f7e4ffc9';g.lineWidth=1.6;g.stroke()
  }
  g.globalCompositeOperation='source-over'
 }else if(kind==='airfield'||kind==='dock'){
  g.save();g.globalCompositeOperation='lighter'
  for(let j=0;j<10;j++){
   const l=(p*.92+j*.1)%1
   if(kind==='airfield'){
    for(let side of [-1,1])glow(g,(j-4.5)*11.2,17+side*16,6,'#fee187',.21+.69*l**4)
   }else for(let side of [-1,1])glow(g,side*71,38-j*7.7,7,'#ffad42',.23+.69*l**4)
  }
  g.restore()
 }
 if(transports.has(kind)&&e.passengers?.length){
  const apc=i===2
  for(let j=0;j<e.passengers.length;j++){
   const r=j%(apc?2:3)
   const x=apc?-13-7*Math.floor(j/2):0,y=apc?8*r-4:0
   const xx=apc?x*cos(theta)-y*sin(theta):(r-1)*6
   const yy=apc?(x*sin(theta)+y*cos(theta))*.719-h-10:-h+(kind==='lift'?14:7)+(j>=3?5:0)
   ellipse(g,xx,yy,3.4,3.4,color,'#0b151b',1.4)
   ellipse(g,xx,yy,1.35,1.35,'#f0fffb')
  }
 }
 g.restore()
 return true
}

// A narrow luminous contour follows the cutout, with a moving band of
// refraction inside it. The simulation decides who can see the unit.
function phased(g,im,i,n,color,p,w,h){
 const key=n+color
 let edge=touch(cloaks,key)
 if(!edge){
  // The edge dilation extends two pixels beyond the sculpt. Keep one
  // transparent bilinear texel outside it, on the original 152-pixel grid.
  const [,,sw,sh,sx,sy]=sheets[i].frames[n],k=152/sheets[i].size
  const left=Math.max(0,Math.floor(sx*k)-3),top=Math.max(0,Math.floor(sy*k)-3)
  const width=Math.min(152,Math.ceil((sx+sw)*k)+3)-left
  const height=Math.min(152,Math.ceil((sy+sh)*k)+3)-top
  const layer=make(width,height),c=layer.getContext('2d')
  for(const [x,y] of [[2,0],[-2,0],[0,2],[0,-2]])drawFrame(c,im,i,n,x-left,y-top,152)
  c.globalCompositeOperation='source-in';c.fillStyle=color
  c.fillRect(0,0,width,height)
  c.globalCompositeOperation='destination-out';drawFrame(c,im,i,n,-left,-top,152)
  const image=layer.transferToImageBitmap?.()??layer
  edge={image,width,height,left,top,close:()=>image.close?.()}
  stamp(cloaks,key,edge,48)
 }
 g.save()
 const alpha=g.globalAlpha,yy=-w/2-h
 g.globalAlpha=alpha*(.67+.075*sin(p*3))
 drawFrame(g,im,i,n,-w/2,yy,w)
 g.globalAlpha=alpha*.75
 const k=w/152
 g.drawImage(edge.image,edge.left*k-w/2,yy+edge.top*k,edge.width*k,edge.height*k)
 const band=(p*.43)%1
 g.beginPath();g.rect(-w/2,yy+band*w,w,w*.066);g.clip()
 g.globalAlpha=alpha*.61;g.globalCompositeOperation='lighter'
 drawFrame(g,im,i,n,-w/2+1.25,yy,w)
 g.restore()
}

// Engine outlets and lamps use the camera elevation of the Blender sculpts.
function drive(g,e,a,p,h,color,glow,boost,brace,level){
 const kind=e.type
 if(kind!=='veil'&&kind!=='bellwether'&&kind!=='peregrine'&&kind!=='anvil')return
 g.save();g.translate(0,-h);g.scale(1,.719);g.rotate(a)
 if(kind==='anvil'){
  if(brace){
   for(const j of [-1,1])for(const k of [-1,1]){
    g.fillStyle='#111922';g.fillRect(15*k-5,25*j-6,10,12)
    g.fillStyle='#7a8a8c';g.fillRect(15*k-4,25*j-4,8,8)
    g.fillStyle=color;g.fillRect(15*k-3,27*j-1,6,3)
   }
  }
 }else{
  g.globalCompositeOperation='lighter'
  const ship=kind==='bellwether',wing=kind==='veil'
  const x=ship?-46:wing?-13.5:-31,y=ship?20:wing?4.7:16.4
  const tint=ship?'#ff8a36':wing?'#a786fb':'#5adaff'
  const length=boost?33:ship?10:wing?17:11
  if(e.walking&&(level<1||!exhaust(g,x,y,length*(1.38+.09*sin(p*41)),wing?4:6,p,ship?2:wing?1:0))){
   twin(g,x,y,length*(1+.16*sin(p*46)),wing?2.1:4,tint+'99')
   twin(g,x,y,length*.59,wing?1.1:2.6,'#ecffffbc')
  }
  if(!wing)for(const side of [-1,1]){
   glow(g,x,y*side,boost?20:12,tint,.53+.09*sin(p*28))
   if(kind==='peregrine'){
    glow(g,11,y*side,boost?25:17,tint,boost?.74:.46)
   }
  }
 }
 g.restore()
}
function lights(g,e,a,p,h,color,glow,boost,brace){
 const kind=e.type
 // x and y are measured along and across the vehicle, z upwards from
 // the cell centre. This keeps the lamp attached through all 16 headings.
 const bulb=(x,y,z,r,tint,energy)=>glow(g,x*cos(a)-y*sin(a),(x*sin(a)+y*cos(a))*.719-h-z,r,tint,energy)
 g.save();g.globalCompositeOperation='lighter'
 if(kind==='breaker'){
  for(const side of [-1,1]){
   for(let i=0;i<3;i++)bulb(-40+9*i,7*side,26-2*i,7,'#ff912f',.37+.14*sin(p*9+i))
  }
  bulb(-10,0,35,8,'#ff752f',.3+.47*Math.max(0,sin(p*3))**5)
 }else if(kind==='bellwether'){
  for(const side of [-1,1]){
   bulb(-62,side*27,1,9,'#ffa444',.18+.68*Math.max(0,sin(p*3.7))**4)
   bulb(18,side*13,-5,11,'#ffab54',.25)
  }
 }else if(kind==='undertow'){
  bulb(-5,0,10,10,color,.43+.16*sin(p*4))
 }else if(kind==='veil'){
  for(const side of [-1,1])bulb(-22,side*45,4,7,'#d0abff',.34+.14*sin(p*5))
 }else if(kind==='peregrine'){
  if(boost)for(const side of [-1,1])bulb(-29,16.4*side,0,17,'#66dfff',.62+.16*sin(p*31))
 }else{
  const heavy=kind==='anvil',ghost=kind==='ghost'
  if(sin(a)>-.15){
   for(const j of [-1,1])bulb(heavy?30:ghost?29:28,(heavy?13:ghost?5:9)*j,1.5,ghost?6:9,
    ghost?'#d3aaff':heavy?'#ffb342':'#ffedba',.24+.31*Math.max(0,sin(a)))
  }
  if(heavy&&brace)for(const j of [-1,1])bulb(-24,11*j,13,6,'#ff9444',.41)
 }
 g.restore()
}

// Bellwether's underside lamps sweep over whatever ground the ship crosses.
// Both light cones and their pools stay below the gondola in draw order.
// Share one radially symmetric pool. The searchlight beam still tracks each sweep.
let reflector
function lamps(g,a,p,h){
 if(!reflector){
  const tile=make(96,96),c=tile.getContext('2d')
  const pool=c.createRadialGradient(48,48,0,48,48,48)
  pool.addColorStop(0,'#ffe3a24d');pool.addColorStop(.58,'#ffda802c');pool.addColorStop(1,'#ffd38300')
  c.fillStyle=pool;c.fillRect(0,0,96,96)
  reflector=tile.transferToImageBitmap?.()??tile
 }
 g.save()
 g.globalCompositeOperation='lighter'
 const alpha=g.globalAlpha
 for(const side of [-1,1]){
  const x=16*cos(a)-side*11*sin(a),y=(16*sin(a)+side*11*cos(a))*.719-h+6
  const d=a+side*(.86+.41*sin(p*.94))
  const u=x+46*cos(d),v=32*sin(d)
  const beam=g.createLinearGradient(x,y,u,v)
  beam.addColorStop(0,'#ffd78e52');beam.addColorStop(.53,'#ffe8a216');beam.addColorStop(1,'#ffebc305')
  g.fillStyle=beam;g.beginPath()
  g.moveTo(x,y);g.lineTo(u-13,v);g.lineTo(u+13,v);g.fill()
  g.globalAlpha=alpha*(.84+.13*sin(p*1.9))
  g.drawImage(reflector,u-19,v-11.59,38,23.18)
  g.globalAlpha=alpha
 }
 g.restore()
}

// The two jets have the same projected half-spacing within 0.011 px.
// A 1.5x stamp resolves both lamps and the full plume with a clear border.
// Six phases share the shadow pixel ceiling. Negative keys are private.
function thrust(g,x,p,glow){
 if(!jetReady())return false
 const f=Math.floor(p*14)%6,key=-(f+1)
 let patch=touch(shadow,key)
 if(!patch){
  const c=make(84,66),h=c.getContext('2d')
  h.scale(1.5,1.5);h.translate(42,22)
  h.globalCompositeOperation='lighter'
  glow(h,0,-7.36,13,'#79cbff',.63)
  glow(h,0,7.36,13,'#79cbff',.63)
  exhaust(h,0,7.36,35+4*sin(f*2.36),5.9,(f+.25)/14,0)
  const image=c.transferToImageBitmap?.()??c
  patch=stamp(shadow,key,{image,width:84,height:66,close:()=>image.close?.()},246,62*84*84)
 }
 g.drawImage(patch.image,x-42,-22,56,44)
 return true
}
