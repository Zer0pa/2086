// Detail is anchored to the static map projection. The immutable routes go
// to every potential starting site, regardless of occupancy or discovery.
import {hash,coastGrid,worldSize} from './world.js'
import {roadwear} from './roadwear.js'
import {reliefURL} from './escarpment.js'
export let relief
let loading=false
export function loadRelief(level){
 if(!level||loading||typeof Image==='undefined'||typeof window==='undefined'||globalThis.navigator?.connection?.saveData)return
 loading=true
 const im=new Image()
 im.fetchPriority='low';im.decoding='async'
 im.onload=()=>{if(im.width===1296&&im.height===990)relief=im}
 im.onerror=()=>{loading=false}
 im.src=reliefURL
}
// Reuse a byte per occupied patch. The projected grid spacing is 192x128.
// Estimate exposed rock from a symmetric stencil around each sample. Skip
// submerged centres. Edge falloff can still show through shallow surf.
// Overlay preserves dark water and highlights on surf without a mask.
const coverage=new Map()
function exposure(map,grid,n,i,j,u,v){
 if(!grid)return 1
 const side=Math.ceil(n/16)
 let visited=coverage.get(map)
 if(!visited)coverage.set(map,visited=new Uint8Array(side*side))
 const p=i+j*side
 if(!visited[p]){
  const a=Math.floor(u/12),b=Math.floor(v/8),d=grid[a+b*n]
  let dry=0,total=0,dx=0,dy=0
  if(d>=0)for(let y=b-10;y<=b+10;y+=5)for(let x=a-10;x<=a+10;x+=5){
   if(x>=0&&y>=0&&x<n&&y<n){
    total++
    if(grid[x+y*n]>=0){dry++;dx+=x-a;dy+=y-b}
   }
  }
  // 0 unvisited, 1 inland, 2 open water. Mixed patches shift towards
  // the centroid of exposed samples, up to six grid cells on each axis.
  const shift=sum=>7+Math.max(-6,Math.min(6,Math.round(.53*sum/dry)))
  visited[p]=!dry?2:dry===total?1:shift(dx)+16*shift(dy)
 }
 return visited[p]
}
export function groundGrain(c,s,x,y,w,h,f,level){
 if(!relief||level<1||f<=0)return
 const map=s.map,alpha=c.globalAlpha
 if(level===2||map===10){
  c.save()
  c.globalCompositeOperation='overlay'
  if(c.globalCompositeOperation==='overlay'){
   const grid=coastGrid(map),n=worldSize(map)*4,side=Math.ceil(n/16)
   const gain=alpha*f*(map===10?.84:.56)*(level===2?1:.74)
   const r=Math.min(side,Math.ceil((x+w+160)/192)),b=Math.min(side,Math.ceil((y+h+107)/128))
   const left=Math.max(0,Math.floor((x-160)/192))
   for(let j=Math.max(0,Math.floor((y-107)/128));j<b;j++)for(let i=left;i<r;i++){
    let u=(i+.5)*192+24*hash(i,j,142),v=(j+.5)*128+16*hash(i,j,236)
    const size=277+26*hash(i,j,71)
    const mat=exposure(map,grid,n,i,j,u,v)
    if(mat===2)continue
    if(mat>2){
     u+=12*((mat&15)-7);v+=8*((mat>>4)-7)
    }
    if(u+size*.5<x||u-size*.5>x+w||v+size/3<y||v-size/3>y+h)continue
    const t=(hash(i,j,906)+1)*2|0
    c.globalAlpha=gain*(mat>2?.82:t<2?1:.91)
    c.drawImage(relief,1+(t&1)*486,343+(mat!==1||t>=2?324:0),484,322,u-size*.5,v-size/3,size,size*2/3)
   }
  }
  c.restore()
 }
 // A registered asphalt bed already exists on the wide plate. This pass
 // only resolves its matching cracks and lane paint as pixels become available.
 roadwear(c,s,x,y,w,h,alpha*f,relief)
}
export function outcrops(c,s,x,y,w,h,f,level){
 if(!relief||level<1||!s.rocks||f<=0)return
 const alpha=c.globalAlpha
 c.globalAlpha=alpha*f*(s.map===10?.98:.75)
 for(let j=0;j<s.rocks.length;j++){
  const q=s.rocks[j],u=q.x*48,v=q.y*32,r=q.r*48
  if(u+r*1.3<x||v+r<y||u-r*1.3>x+w||v-r*1.3>y+h)continue
  const cls=(j+s.map)%3,rx=r*2.29,ry=r*(1.98+.10*hash(j,s.map,701))
  c.drawImage(relief,cls*432,0,432,342,u-rx*.5,v-ry*.614,rx,ry)
 }
 c.globalAlpha=alpha
}
