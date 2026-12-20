// Animated surface only. No state, objects or visibility from the match.
// The static depth grid and this camera rectangle are the only inputs.
import {coastGrid} from './world.js'
export const oceanURL='/units/ocean-0aa3c4e857aa.webp'
let sheet,loading=false,reduced,area
function quiet(){
 reduced??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 return reduced?.matches||globalThis.navigator?.connection?.saveData
}
export function loadOcean(level=2){
 if(loading||!level||quiet()||typeof Image==='undefined'||typeof window==='undefined')return
 loading=true
 const item=new Image()
 item.decoding='async';item.fetchPriority='low'
 item.onerror=()=>{loading=false}
 item.onload=()=>{if(item.width===720&&item.height===720)sheet=item}
 item.src=oceanURL
}
function jitter(i,j){
 let h=Math.imul(i,0x1f1f1f1f)^Math.imul(j,0x6c8e9cf5)
 h=Math.imul(h^(h>>>16),0x7feb352d)
 return ((h^(h>>>15))>>>0)/4294967296
}
// Fit each footprint entirely in water once per padded view. A land
// cell projects to half-width 6*(|nx|+|ny|) on either rotated ground
// axis. Use its nearest support plane as a conservative scale bound.
// This avoids a cartographic clip path, stair steps and full-screen masks.
function fit(grid,n,x,y,nx,ny,a,b){
 const u=x/12,v=y/8,r=(a+b)/12
 const margin=.5*(Math.abs(nx)+Math.abs(ny))+.02
 let scale=1
 const l=Math.max(0,Math.floor(u-r)),t=Math.max(0,Math.floor(v-r))
 const right=Math.min(n,Math.ceil(u+r)),bottom=Math.min(n,Math.ceil(v+r))
 for(let j=t;j<bottom;j++)for(let i=l;i<right;i++){
  if(grid[j*n+i]<0)continue
  const dx=i+.5-u,dy=j+.5-v
  const separation=Math.max((Math.abs(dx*ny-dy*nx)-margin)*12/a,(Math.abs(dx*nx+dy*ny)-margin)*12/b)
  if(separation<=.25)return 0
  scale=Math.min(scale,separation)
 }
 return scale
}
function prepare(grid,x,y,w,h){
 const n=Math.sqrt(grid.length),left=Math.max(0,x-144),top=Math.max(0,y-96)
 const right=x+w+144,bottom=y+h+96
 const x0=Math.max(0,Math.floor(left/12)-9),x1=Math.min(n,Math.ceil(right/12)+9)
 const y0=Math.max(0,Math.floor(top/8)-9),y1=Math.min(n,Math.ceil(bottom/8)+9)
 const waves=[],surf=[]
 // A stable, jittered lattice. The opposite wave trains differ in phase,
 // scale, drift and speed so that distant crests never march in lockstep.
 for(let row=Math.floor(top/96)-1;row<=Math.ceil(bottom/96)+1;row++){
  for(let col=Math.floor(left/156)-2;col<=Math.ceil(right/156)+1;col++){
   const phase=jitter(col+41,row+1),size=jitter(col-132,row+3)
   const u=col*156+(row&1)*78+phase*52,v=row*96+size*30
   const i=Math.floor(u/12),j=Math.floor(v/8)
   if(i<0||j<0||i>=n||j>=n)continue
   const depth=grid[i+j*n]
   if(depth>=0)continue
   const width=134+size*51,extent=width*fit(grid,n,u,v,0,1,width/2,width/2)
   if(extent<55)continue
   waves.push({x:u,y:v,size:extent,speed:11+6*jitter(col,row+7),phase:phase*30,
     rank:jitter(row+73,col),flip:jitter(col-77,row)<.32,opacity:(depth<-.99?.34:.46)*(.66+.55*jitter(col,row+47))})
  }
 }
 // Centre swash on the shallow side. Direction comes from a local
 // landward gradient, then projected with the same 2:3 camera as units.
 for(let j=Math.max(2,y0);j<Math.min(n-2,y1);j++)for(let i=Math.max(2,x0);i<Math.min(n-2,x1);i++){
  const k=i+j*n,d=grid[k]
  if(d>=0||d<-.5||jitter(i,j)>.035)continue
  const dx=grid[k+2]-grid[k-2],dy=grid[k+2*n]-grid[k-2*n]
  const len=Math.sqrt(dx*dx+dy*dy)
  if(!len)continue
  const r=jitter(j,i+93)
  const nx=dx/len,ny=dy/len
  let u=i*12+6,v=j*8+4
  const width=84+54*r
  let span=width*fit(grid,n,u,v,nx,ny,width/2,width*.21)
  if(span<73){
   u-=nx*21;v-=ny*14
   span=width*fit(grid,n,u,v,nx,ny,width/2,width*.21)
  }
  if(span<43)continue
  surf.push({x:u,y:v,nx,ny,span,
    phase:jitter(i+83,j)*24,speed:7.8+4.6*jitter(j,i),opacity:.36+.26*r})
 }
 return {left,top,right,bottom,grid,waves,surf}
}
export function drawOcean(c,s,t,view){
 const {x,y,w,h,z=1,level=2}=view
 if(!sheet||!level||view.reduced||z<=.92||quiet())return
 const grid=coastGrid(s.map)
 if(!grid)return
 const r=x+w,b=y+h
 if(!area||area.grid!==grid||x<area.left||y<area.top||r>area.right||b>area.bottom||
    area.right-area.left>w*2+512||area.bottom-area.top>h*2+384)area=prepare(grid,x,y,w,h)
 const {waves,surf}=area
 if(!waves.length&&!surf.length)return
 // Thinning before zoom-out is deterministic in world space. Fade each
 // patch across a band to avoid a visible jump when the set changes.
 const strength=Math.min(1,(z-.92)*1.75)*c.globalAlpha
 const density=(z-.92)*.94
 c.save()
 if(level===2)for(const p of waves){
  const a=p.size*.5
  if(density<=p.rank||p.x<x-a||p.y<y-a*2/3||p.x>r+a||p.y>b+a*2/3)continue
  const k=Math.floor(t*p.speed+p.phase)%30
  c.globalAlpha=p.opacity*strength*Math.min(1,(density-p.rank)*6)
  if(p.flip){c.save();c.translate(p.x*2,0);c.scale(-1,1)}
  c.drawImage(sheet,k%5*144,Math.floor(k/5)*96,144,96,p.x-a,p.y-a*2/3,a*2,a*4/3)
  if(p.flip)c.restore()
 }
 for(const p of surf){
  const a=p.span*.55
  if(p.x<x-a||p.y<y-a*2/3||p.x>r+a||p.y>b+a*2/3)continue
  const k=Math.floor(t*p.speed+p.phase)%24
  if(!k)continue
  c.save()
  c.globalAlpha=p.opacity*strength
  c.transform(p.ny,-p.nx*2/3,p.nx,p.ny*2/3,p.x,p.y)
  c.drawImage(sheet,k%6*120,576+Math.floor(k/6)*36,120,36,-p.span/2,-p.span*.21,p.span,p.span*.42)
  c.restore()
 }
 c.restore()
}
