// Per-step neighbourhoods. No pointers, iteration state or bucket order
// enter a saved game. A view built during rendering cannot become the next
// step's index. A one-tile apron allows a neighbour to cross a boundary.
import {detected,cloaked} from './sim.js'
import {potential59} from './vapour59.js'
import {sight} from './astra.js'
const fields=new WeakMap()
const cell=8, key=(x,y)=>y*32+x
export function resetLocal86(s){
 const g=fields.get(s)
 if(g)g.tick=-1
}
function grid(s){
 let g=fields.get(s)
 if(g?.tick===s.tick)return g
 if(!g){
  g={bins:[],occupied:[],index:new Map()}
  fields.set(s,g)
 }
 g.tick=s.tick
 for(const group of g.occupied)group.length=0
 g.occupied.length=0
 g.index.clear()
 for(const u of s.entities){
  if(u.embarked||u.hp<=0)continue
  const k=key(Math.floor(u.x/cell),Math.floor(u.y/cell))
  const group=g.bins[k]??=[]
  if(!group.length)g.occupied.push(group)
  group.push(u)
  g.index.set(u.id,u)
 }
 return g
}
export const localUnit86=(s,id)=>grid(s).index.get(id)
export function nearby86(s,x,y,r){
 if(!Number.isFinite(x+y+r)||r<0)return []
 const bins=grid(s).bins,out=[],rr=r*r
 const x0=Math.max(0,Math.floor((x-r-1)/cell)),y0=Math.max(0,Math.floor((y-r-1)/cell))
 const x1=Math.min(31,Math.floor((x+r+1)/cell)),y1=Math.min(31,Math.floor((y+r+1)/cell))
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const group=bins[key(i,j)]
   if(group)for(const u of group){
     if(u.hp>0&&!u.embarked&&(u.x-x)**2+(u.y-y)**2<=rr)out.push(u)
   }
 }
 return out
}

// A live observer sees an uncloaked target within its own actual sight.
// Beyond that, or for covert targets, use normal shared detection.
export function sensed86(s,e,r){
 const list=nearby86(s,e.x,e.y,r)
 const reach=sight(s,e)**2
 let n=0
 for(const a of list){
  if(a.p===e.p||(!(a.type==='mole'&&a.walking)&&!cloaked(s,a)&&!potential59(s,a)&&
    (a.x-e.x)**2+(a.y-e.y)**2<=reach)||detected(s,e.p,a))list[n++]=a
 }
 list.length=n
 return list
}
