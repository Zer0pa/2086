import {stand59} from './material59.js'
// Ordinary, noninteractive landscape. Only discovery-filtered deposits reach
// drawSeam. Habitat patches are independent of ore, occupants and player seed.
import {onRoad} from './roadwear.js'
import {basinURL} from './basin.js'
import {habitats} from './biome.js'
import {coastGrid,worldSize,hash} from './world.js'
export let basin
let field,loading
export function loadBasin(){
 if(loading||typeof Image==='undefined'||typeof window==='undefined'||globalThis.navigator?.connection?.saveData)return
 loading=true
 const im=new Image()
 im.fetchPriority='low';im.decoding='async'
 im.onload=()=>{
  if(im.width!==768||im.height!==640)return
  field=atob(habitats);basin=im
 }
 im.onerror=()=>{loading=false}
 im.src=basinURL
}
function tile(c,id,x,y,k){
 c.drawImage(basin,(id&3)*192,(id>>2)*160,192,160,x-48*k,y-50*k,96*k,80*k)
}
export function drawSeam(c,o,t,calm){
 if(!basin)return false
 if(!(o.amount>0))return true
 const j=(Math.abs(o.x*117+o.y*29)|0)%12
 const ratio=Math.min(1,o.amount/(o.max||2400)),scale=.32+.68*Math.sqrt(ratio)
 const opacity=c.globalAlpha
 // Keep rich seams warm and retain a little of the local soil tint
 // through the blue crystal faces, particularly over cool snow.
 c.globalAlpha=opacity*(o.rich?.82:.745)
 tile(c,8+(j&3)+(o.rich?4:0),0,0,scale)
 c.globalAlpha=opacity
 if(!calm){
  const p=(t*.46+j*1.318+o.y*.11)%1
  if(p<.19){
   const q=Math.sin(16.53*p)*scale,u=(j%5-2)*scale*4,v=-(14+j%3*4)*scale
   c.fillStyle=o.rich?'#fff8d5':'#d3fff9db'
   c.fillRect(u-q*4,v-.55,q*8,1.1);c.fillRect(u-.5,v-q*4,1,8*q)
  }
 }
 return true
}
export function scrub(c,s,x,y,w,h,f,level){
 if(!basin||f<=0||!level)return
 const prev=c.globalAlpha,map=s.map
 brush??=thickets()
 const side=worldSize(map),grid=coastGrid(map),n=side*4
 const right=Math.min(side/2,Math.ceil((x+w+82)/96)),bottom=Math.min(side/2,Math.ceil((y+h+82)/64))
 for(let j=Math.max(0,Math.floor((y-82)/64));j<bottom;j++)for(let i=Math.max(0,Math.floor((x-82)/96));i<right;i++){
  const idx=i+j*120
  const kind=map===10?(field.charCodeAt(idx>>2)>>((idx&3)*2))&3:hash(i,j,41)>.25?(map===4||map===6?(hash(i,j,86)<.13?4:3):map===3||map===7?1:2):0
  if(!kind)continue
  const u=96*i+48+37.44*hash(i,j,721),v=64*j+32+24.96*hash(i,j,941)
  if(grid){
   const a=Math.floor(u/12),b=Math.floor(v/8),k=b*n+a
   if(a<3||b<3||a>=n-3||b>=n-3||grid[k]<0||grid[k-2]<0||grid[k+2]<0||grid[k-2*n]<0||grid[k+2*n]<0)continue
  }
  const lee=hash(i>>2,j>>2,15)*.54+hash(i>>1,j>>1,76)*.46
  const q=hash(i,j,158),id=Math.min(5,Math.max(0,Math.floor(2.6+lee*2.8+hash(i,j,61)*2.4)))
  if(lee<-.16&&q<.26||onRoad(s,i,j,u,v))continue
  const k=(kind===3?.32:.6)*(map===10?1.29:1.04)*(.96+.38*q)
  c.globalAlpha=prev*f*(.91+.08*hash(i,j,72))
  c.drawImage(brush,id*patchW,(kind-1)*patchH,patchW,patchH,u-.5*patchW*k,v-.5*patchH*k,patchW*k,patchH*k)
  stand59(c,s,kind,i,j,u,v,lee,k,f,prev)
 }
 c.globalAlpha=prev
}

// Build the understory from clumps, fallen scree and windrows once. Whole
// patches replace individual sprites, keeping camera motion to one blit per
// occupied sample. Cells share the old atlas' palette and direction of light.
let brush
const patchW=178,patchH=112
function thickets(){
 const a=typeof OffscreenCanvas==='function'?new OffscreenCanvas(6*patchW,4*patchH):document.createElement('canvas')
 a.width=6*patchW;a.height=4*patchH
 const c=a.getContext('2d')
 let d=2398
 const r=()=>((d=Math.imul(d,1664525)+1013904223)>>>0)/4294967296
 for(let row=0;row<4;row++)for(let i=0;i<6;i++){
  c.save();c.translate((i+.5)*patchW,(row+.5)*patchH)
  c.beginPath();c.rect(-patchW*.5+1,-patchH*.5+1,patchW-2,patchH-2);c.clip()
  c.scale(.76,.76)
  if(row===3){fractures(c,i,r);c.restore();continue}
  const n=[1,2,4,6,8,10][i],lush=row===0,stone=row===2
  const slope=(r()-.5)*.71
  const leaf=stone?'#918b7d33':lush?'#646f4198':'#9b6d4494'
  const stems=[]
  for(let j=0;j<n;j++){
   const t=j===0?0:r()-.5,u=147*t,v=u*slope+(j?(r()-.5)*47:0)
   stems.push({u,v,k:j?.42+.87*r():1.2+r()*.66})
   const g=c.createRadialGradient(u,v,.1,u,v,28+r()*25)
   g.addColorStop(0,leaf);g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(u-54,v-54,108,108)
   // Low ledges and pockets of scree. Reuse the static understory
   // surface, with the same world sample count and zero extra blits.
   for(let l=0;l<23;l++){
    const x=u+(r()-.5)*66,y=v+(r()-.5)*41
    const dark=r()<.4,w=1+r()*2,h=.5+r()*1.6
    if(dark){
     c.fillStyle='#17191789';c.fillRect(x,y,w,h)
    }else{
     c.fillStyle='#1816177b';c.fillRect(x+1,y+.74,w*1.33,h)
     c.fillStyle=lush?'#b3b8919c':'#cfc2a98e';c.fillRect(x,y,w,h*.73)
    }
   }
  }
  for(const {u,v,k} of stems.sort((a,b)=>a.v-b.v)){
   const id=(stone?5:!lush?3:0)+Math.floor(r()*(row===1?2:3))
   c.save();c.translate(u,v);c.scale(k,k*(.65+r()*.7))
   tile(c,id,0,0,1);c.restore()
   if(!stone&&i>2){
    for(let j=0;j<16;j++){
     const x=u+(r()-.5)*29,y=v+(r()-.5)*15-5
     // Sharp sunward tips and a darker lower fan orient the clump.
     const lit=r()<.5,breadth=1.3+r(),height=1.2+r()
     c.fillStyle=lit?'#ccb77eae':lush?'#95ab75b6':'#bf956baa'
     c.beginPath();c.moveTo(x-breadth,y+height);c.lineTo(x,y-height*1.36)
     c.lineTo(x,y);c.lineTo(x+2*breadth,y-height*.54)
     c.lineTo(x+breadth,y+height);c.closePath();c.fill()
    }
   }
  }
  c.restore()
 }
 return a
}


// Glacial stress fans. Use the same draw budget as a stand of scrub,
// without treating the painted fractures as obstacles or navigable water.
function fractures(c,i,r){
 const slope=.94*r()-.47
 c.rotate(slope)
 const stain=c.createRadialGradient(0,0,4,0,0,61)
 stain.addColorStop(0,'#1b617873');stain.addColorStop(1,'#3b778500')
 c.fillStyle=stain;c.fillRect(-66,-66,132,132)
 c.lineJoin='bevel'
 for(let j=0;j<5;j++){
  let x=0,y=0
  const dx=r()*11+4,dy=(r()-.5)*13
  c.beginPath();c.moveTo(0,0)
  for(let k=0;k<5;k++){
   x+=(j&1?1:-1)*dx*(.6+r());y+=dy+16*(r()-.5);c.lineTo(x,y)
  }
  c.lineWidth=3.9;c.strokeStyle='#d1f8ff64';c.stroke()
  c.lineWidth=1.47;c.strokeStyle='#0c4556ad';c.stroke()
 }
 for(let j=0;j<52;j++){
  const x=(r()-.5)*92,y=(r()-.5)*42
  c.fillStyle='#071d2673';c.fillRect(x+1,y+2,4,2)
  c.fillStyle='#effffda0';c.fillRect(x,y,3,1.5)
 }
 if(i%2)tile(c,5+i%3,-12,7,.59)
}
