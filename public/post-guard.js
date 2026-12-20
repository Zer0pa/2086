import {detected,landPassage} from './sim.js'
// A post is an explicit, persistent guard anchor. The combat code already
// defends an anchor, limits pursuit and returns after contact. These points
// belong in the simulation, never in the local player's camera coordinates.
const compass=[
 [1,0],[.924,.383],[.707,.707],[.383,.924],[0,1],[-.383,.924],[-.707,.707],[-.924,.383],
 [-1,0],[-.924,-.383],[-.707,-.707],[-.383,-.924],[0,-1],[.383,-.924],[.707,-.707],[.924,-.383]
]
export function postGuard(s,c,units,{D,setOrder,point,allowed,domainOf}){
 const asset=c.target==null?null:s.entities.find(v=>v.id===c.target&&v.p===c.p&&v.hp>0&&D[v.type].building)
 if(c.target!=null&&!asset)return
 const site=point(s,asset?.x??c.x,asset?.y??c.y)
 // A displacement in the drawn route cannot disclose an unseen base.
 const obstacles=[...s.rocks,...s.entities.filter(v=>v.hp>0&&D[v.type].building&&v.type!=='bridge'&&detected(s,c.p,v))
  .map(v=>({x:v.x,y:v.y,r:D[v.type].r}))]
 const placed=[]
 for(const e of units){
  const d=D[e.type]
  if(!d.damage)continue
  const domain=domainOf(e),air=domain==='air'
  const open=a=>allowed(s,domain,a.x,a.y)&&(domain!=='land'||landPassage(s,e,a))&&
   (air||!obstacles.some(o=>(a.x-o.x)**2+(a.y-o.y)**2<(o.r+d.r+.1)**2))&&
   !placed.some(o=>o.air===air&&(a.x-o.x)**2+(a.y-o.y)**2<(o.r+d.r+.08)**2)
  let anchor=!asset&&open(site)?site:null
  // Choose the nearest open side of a building, then expand concentrically.
  // Integer compass order breaks ties on every client and during replay.
  const inner=asset?D[asset.type].r+1.1:1.2
  for(let radius=inner;!anchor&&radius<=7;radius+=1.18){
   let best=Infinity
   for(const [u,v] of compass){
    const a=point(s,site.x+radius*u,site.y+radius*v)
    const dist=(a.x-e.x)**2+(a.y-e.y)**2
    if(dist<best&&open(a)){best=dist;anchor=a}
   }
  }
  if(!anchor)continue
  setOrder(e,'guard')
  e.anchor=anchor
  e.post={...site,...(asset?{target:asset.id}:{})}
  placed.push({...anchor,r:d.r,air})
 }
}
