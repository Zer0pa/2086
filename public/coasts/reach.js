// The Long Reach. Three equal sectors with three potential footholds each.
// Only the occupied sites depend on the match seed. Coast, roads, ore and
// landing space are identical for occupied and unoccupied sites.
import {directions} from './crown.js'
const round=n=>Math.round(n*1000)/1000
const polar=(i,r,t=0)=>{
 const [x,y]=directions[i]
 return {x:round(120+x*r+y*t),y:round(120+y*r-x*t)}
}
const footholds=[[96,-26],[96,0],[96,26]]
export function reachSites(){
 return directions.flatMap((_,i)=>footholds.map(([r,t])=>polar(i,r,t)))
}
function choice(seed,i){
 let n=Math.imul((seed>>>0)^(0x91fc79af+Math.imul(i,0x9e3779b9)),0x21f0aaad)
 n=Math.imul(n^(n>>>16),0x735a2d97)
 return ((n^(n>>>15))>>>0)%footholds.length
}
export function reachLayout(seed=1729,balanced=false){
 const sites=reachSites(),starts=[],spires=[{x:120,y:120}],ore=[],rocks=[]
 for(let i=0;i<3;i++){
   starts.push(sites[i*footholds.length+choice(seed,i)])
   const at=(r,t=0)=>polar(i,r,t)
   const mineral=(r,t,amount)=>ore.push({...at(r,t),amount,max:amount})
   for(const [r,t] of footholds){
     for(const [f,d] of [[1,8.6],[2.4,9.15],[-.45,9.2],[1,10.5],[-1.7,10.35]])mineral(r-f,t+d,2400)
     for(const [f,d] of [[5.3,-8.5],[4.15,-9.6],[5.95,-10.2]])mineral(r-f,t+d,1900)
   }
   spires.push(at(71),at(-64),at(26),at(-99))
   for(const [r,t,n] of [[71,6,3000],[69,-7,3000],[26,-5,3400],[-61,6,3800],[-99,5,4400],[9,1,3300]]){
     for(const [u,v] of [[0,0],[1.5,-.65],[1,1.2],[-.65,1.58]])mineral(r+u,t+v,n)
   }
   for(const [d,t,r] of [
     [79,10,2.4],[77,12.4,1.44],[76,15,1.4],[86,-16,2.7],[84,-18,1.55],
     [71,-25,3.3],[69,-22,1.8],[67,-20,1.26],[68,29,2.54],[65,26,2.14],
     [56,7.6,2.62],[54,12,1.77],[56,14,1.34],[62,-10,3.1],[64,-12,1.6],
     [53,-27,1.84],[61,33,2.2],[69,-38,1.33],[81,36,1.22],
     [29,6,1.7],[28,8,1.36],[20,-11,1.85],[16,6,2.1],[14,8,1.5],[8,-5,1.4],
     [-61,-7,1.92],[-59,-9,1.41],[-68,2,2.36],[-71,1,1.83],[-73,9,1.73],
     [-100,-7,2.6],[-98,-9,1.8],[-104,4,1.73]
   ])rocks.push({...at(d,t),r})
 }
 // Avoid putting two armies at the closest adjacent corners of their
 // sectors. A shared lateral displacement keeps all three legs equal.
 if(balanced){
   const gaps=starts.map((a,i)=>Math.hypot(a.x-starts[(i+1)%3].x,a.y-starts[(i+1)%3].y))
   if(Math.min(...gaps)<150||Math.max(...gaps)>186){
     const pad=choice(seed,3)
     for(let i=0;i<3;i++)starts[i]=sites[3*i+pad]
   }
 }
 return {starts,spires,ore,rocks}
}
export function reachBridges(){
 const spans=[]
 function span(a,b,width){
   const dx=b.x-a.x,dy=b.y-a.y
   spans.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,a:Math.atan2(dy,dx),length:Math.hypot(dx,dy),width})
 }
 for(let i=0;i<3;i++){
   span(polar(i,36),polar(i,49),5.5)
   for(const k of [-1,1])span(polar(i,51,k*35),polar(i,43,k*44),4.75)
 }
 return spans
}

// A rotated copy of the same opportunities for every sector, independent
// of which landing pads are occupied. New seams are live crystal sprites,
// kept off the reusable terrain plate and away from the starting ore.
export function surveyFields(seed,ore){
 const pockets=[[71,12],[77,-10.4],[74,-12],[59,0],[65,10.4],[80,-9]]
 const mix=Math.imul((seed^(seed>>>16))>>>0,0x9e3779b1)>>>0
 const [r,t]=pockets[(mix>>>8)%pockets.length]
 const seams=[]
 for(let i=0;i<3;i++){
   const inner=polar(i,26,-5),coast=polar(i,-61,6),island=polar(i,-99,5)
   const contested=(mix&1)?inner:coast
   seams.push(island,contested)
   for(const [dr,dt] of [[0,0],[1.35,.42],[.32,-1.38]]){
     ore.push({...polar(i,r+dr,t+dt),amount:2200,max:2200,vein:true,rich:true,field:i+6})
   }
 }
 for(const o of ore){
   o.seen=0
   if(o.vein)continue
   const field=seams.findIndex(a=>(o.x-a.x)**2+(o.y-a.y)**2<6.25)
   if(field>=0){o.rich=true;o.field=field}
 }
}
