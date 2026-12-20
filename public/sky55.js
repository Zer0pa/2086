// All silhouettes and weather are drawn from the chart and the seed.
// Occupants never change a cloud, its drift, or the public bank outline.
import {hash} from './world.js'
import {softPuff} from './fx.js'
export {forecast58 as forecast} from './mist55.js'
const {min,max,cos,sin,PI,floor}=Math
const tau=PI*2
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const tint={sun:'#ffd18117',cloud:'#18305514',snow:'#b3ddf129',rain:'#0a234e30',ash:'#ed6f3112'}
export function daylight(c,sky,x,y,w,h){
 const last=c.fillStyle
 c.fillStyle=tint[sky]
 c.fillRect(x,y,w,h)
 c.fillStyle=last
}

// Three small, reusable density fields. The light catches the exposed
// upper-left edge of each curl. Build only on first use, with no readback.
const sprites=[]
function vapor(kind){
 if(sprites[kind])return sprites[kind]
 const bank=kind===2,w=192,h=bank?128:112
 const a=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
 a.width=w;a.height=h
 const g=a.getContext('2d'),im=g.createImageData(w,h),rgba=im.data
 const d=new Float32Array(w*h),noise=new Float32Array(4096)
 for(let i=0;i<noise.length;i++)noise[i]=hash(i,kind,81)
 function value(x,y){
  const u=floor(x),v=floor(y),i=(u+v*64)&4095
  const fx=smooth(x-u),fy=smooth(y-v)
  return (noise[i]*(1-fx)+noise[(i+1)&4095]*fx)*(1-fy)+
   (noise[(i+64)&4095]*(1-fx)+noise[(i+65)&4095]*fx)*fy
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=(i+.5)*2/w-1,y=(j+.5)*2/h-1,r=Math.sqrt(x*x+y*y)
  if(r>=1)continue
  const u=3*x+4.3,v=y*(bank?3.8:2.2)+.57*x+2.4
  const n=.5*value(u,v)+.29*value(u*2.17,v*2.17)+.14*value(u*4.6,v*4.6)+.07*value(u*9.5,v*9.5)
  const body=bank?.92-.54*r*r:.56-.62*(x*x+1.25*y*y)
  d[i+j*w]=max(0,body+.93*n)*smooth((1-r)*(bank?5:3.8))
 }
 for(let i=0;i<d.length;i++){
  const depth=d[i]
  if(!depth)continue
  const edge=depth-(d[i-w-1]||0),slope=depth-(d[i-4*w-6]||0)
  const light=min(1,max(0,.38+.32*depth+1.65*edge+.94*slope))
  rgba[4*i]=92+159*light
  rgba[4*i+1]=126+126*light
  rgba[4*i+2]=147+106*light
  rgba[4*i+3]=255*smooth(depth/(bank?1.13:.87))
 }
 g.putImageData(im,0,0)
 return sprites[kind]=a.transferToImageBitmap?.()??a
}

// The two layers travel at different apparent heights. Project about
// camera centre, then visit only cells touching the viewport. Density
// stays bounded when the whole Long Reach is visible.
export function cloudLayers(c,b,sky,level,pass){
 const {x,y,z}=b.cam
 if(!sky||sky==='sun'||sky==='ash'||z>=1.14||!level)return
 const t=b.reduced?0:b.t,seed=b.s.seed,cx=x*48,cy=y*32
 const opacity=(b.mode==='build'?.44:1)*(sky==='rain'?.84:1)
 for(let n=0;n<level;n++){
  if(pass!=null&&n!==pass)continue
  const amount=smooth((n?.91-z:1.14-z)/(n?.44:.55))
  if(amount<.005)continue
  const scale=max(.33,z*(b.reduced?1:1+z*(n?1.12:.55)))
  const dx=t*(n?19:11),dy=t*(n?4:2)
  const left=cx-b.w/(2*scale)-dx,right=2*(cx-dx)-left
  const top=cy-b.h/(2*scale)-dy,bottom=2*(cy-dy)-top
  const pitch=n?1440:1140,row=n?895:575
  c.save()
  c.translate(cx,cy);c.scale(scale/z,scale/z);c.translate(dx-cx,dy-cy)
  c.globalAlpha=opacity*amount*(n?.19:.66)
  for(let j=floor(top/row)-1;j<=floor(bottom/row)+1;j++){
   for(let i=floor(left/pitch)-1;i<=floor(right/pitch)+1;i++){
    const r=hash(i,j,seed+n),u=hash(j+51,i-11,seed-n)
    const px=pitch*(i+.5+.24*r),py=row*(j+.5+.28*u)
    const w=pitch*(.99+.33*u),h=w*(.47+.08*r)
    if(px+w/2<left||py+h/2<top||px-w/2>right||py-h/2>bottom)continue
    c.drawImage(vapor(+(r>0)),px-w/2,py-h/2,w,h)
   }
  }
  c.restore()
 }
}

// World-space under fog and route marks. Nothing here can lift the
// shroud. A broken contour traces the precise surveyed footprint.
export function groundBanks(c,banks,within,z,t){
 for(const p of banks){
  if(!within(p,144))continue
  const x=p.x*48,y=p.y*32,rx=p.rx*48,ry=p.ry*32
  c.save()
  softPuff(c,x,y,rx,1,3,'mist',ry/rx)
  c.drawImage(vapor(2),x-rx,y-ry,rx*2,ry*2)
  for(let i=0;i<3;i++){
   const a=t*.18+i*tau/3+p.x
   softPuff(c,x+cos(a)*rx*.29,y+sin(a)*ry*.47,rx*.6,.73,i,'mist',.35)
  }
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau)
  c.setLineDash([6/z,5/z]);c.lineWidth=2.7/z;c.strokeStyle='#19373ea9';c.stroke()
  c.lineWidth=1.2/z;c.strokeStyle='#c0fbffed';c.stroke()
  c.restore()
 }
}
export function chartBanks(c,banks,sx,sy){
 if(!banks.length)return
 c.save()
 c.fillStyle='#99f1f091';c.strokeStyle='#d9ffff';c.lineWidth=1
 for(const p of banks){
  c.beginPath();c.ellipse(p.x*sx,p.y*sy,p.rx*sx,p.ry*sy,0,0,tau)
  c.fill();c.stroke()
 }
 c.restore()
}
// A small fog symbol beside a friendly unit. Independent of detectors.
export function inMist(c,r,z){
 softPuff(c,0,4,24+r*28,.72,2,'mist',.24)
 c.save();c.scale(1/z,1/z);c.translate(-max(8,r*48*z)-5,1)
 c.lineCap='round'
 c.beginPath()
 for(let i=-1;i<=1;i++){
  const x=i===0?-2:-4
  c.moveTo(x,i*3);c.lineTo(x+6,i*3)
 }
 c.lineWidth=3.3;c.strokeStyle='#091c26';c.stroke()
 c.lineWidth=1.55;c.strokeStyle='#d4ffff';c.stroke()
 c.restore()
}
