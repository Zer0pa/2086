import {gritURL,canopyURL} from './sun59.js'
import {hash} from './world.js'
let started=false,surface,trees
export function sunlight59(level){
 if(started||!level||typeof window==='undefined'||typeof Image==='undefined'||navigator.connection?.saveData)return
 started=true
 const load=(url,ready)=>{
  const im=new Image()
  im.decoding='async';im.fetchPriority='low'
  im.onload=()=>ready(im)
  im.src=url
 }
 load(gritURL,a=>surface=shade(a))
 load(canopyURL,a=>trees=a)
}
// Convert a neutral height-lighting plate into sparse ink and highlights
// once at decode. Ordinary source-over blending then needs no full-frame
// backdrop readback on pan, recoil or cinematic zoom.
function shade(a){
 const w=a.width,h=a.height
 const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
 tile.width=w;tile.height=h
 const g=tile.getContext('2d',{willReadFrequently:true})
 if(!g)return null
 g.drawImage(a,0,0)
 const data=g.getImageData(0,0,w,h),d=data.data
 for(let i=0;i<d.length;i+=4){
  const q=2*d[i]-255
  d[i]=q<0?9:255;d[i+1]=q<0?16:244;d[i+2]=q<0?27:220
  d[i+3]=q<0?-q*.98:q*.74
 }
 g.putImageData(data,0,0)
 return tile.transferToImageBitmap?.()??tile
}
export const ready59=()=>Number(!!surface)+2*Number(!!trees)
// The material is world-locked at two frequencies. The same projected texel
// acquires fine structure while zooming rather than moving with the screen.
function layer(c,x,y,w,h,scale,alpha){
 const W=surface.width*scale,H=surface.height*scale
 c.globalAlpha=alpha
 for(let i=Math.floor(x/W),m=Math.ceil((x+w)/W);i<m;i++)
  for(let j=Math.floor(y/H),n=Math.ceil((y+h)/H);j<n;j++)c.drawImage(surface,i*W,j*H,W,H)
}
export function grain59(c,x,y,w,h,pixel,level){
 if(!level||!surface||pixel<.51)return
 c.save()
 const q=level===2?1:.76,fade=Math.min(1,(pixel-.51)*1.32)
 layer(c,x,y,w,h,.56,q*fade*(.41+.072*Math.min(1,Math.max(0,pixel-1))))
 if(pixel>1.55)layer(c,x,y,w,h,.308,q*.51*Math.min(1,(pixel-1.55)*.8))
 c.restore()
}
// Empty ground has no bearing on occupancy. Use the public foliage footprint
// already accepted by the immutable road and coast checks in valley.js.
export function stand59(c,s,kind,i,j,x,y,lee,k,f,alpha){
 if(!trees||f<.05||s.map===6||s.map===4&&kind===3)return
 const cold=s.map===4||s.map===7
 const scrub=s.map===0||s.map===2||s.map===5
 const q=hash(i,j,537)
 if(q<-.11-lee*.37)return
 const col=Math.min(3,Math.floor((hash(i,j,912)+1)*2))
 const row=cold?2:scrub?0:1
 const scale=(.31+.113*q+.091*lee)*(scrub?.97:1.26)
 c.globalAlpha=alpha*f*(cold?.96:scrub?.91:.89)
 c.drawImage(trees,col*288,row*248,288,248,x-107.5*scale,y-149.5*scale,288*scale,248*scale)
}
