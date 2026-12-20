// Discovery is simulation state, never a side effect of drawing frames.
// The short-lived index contains only fixed locations. Rebuild it after
// a network rollback, load or replay seek, without advancing the match RNG.
const gridCache=new WeakMap()
const span=16
function index(ore){
 let result=gridCache.get(ore)
 if(result)return result
 result=[]
 for(const o of ore){
   const key=(o.x>>4)+(o.y>>4)*span
   const bucket=result[key]??=[]
   bucket.push(o)
 }
 gridCache.set(ore,result)
 return result
}
export function surveyFrontier(s,D,sight,eyes){
 const grid=index(s.ore)
 let sources=s.entities
 if(eyes)for(let p=0;p<3;p++)for(const eye of eyes(s,p)){
   if(sources===s.entities)sources=s.entities.slice()
   sources.push({...eye,p,hp:1,synthetic:true})
 }
 for(const e of sources){
   if(e.p<0||e.hp<=0||e.embarked)continue
   const p=e.p,pl=s.players[p],mask=1<<p
   const r=e.synthetic?e.r:sight?sight(s,e):e.build<1?3:e.type==='radar'&&pl.used>pl.power?6:D[e.type].sight
   const rr=r*r
   if(pl.cores!==7){
     for(let j=0;j<s.starts.length;j++){
       const site=s.starts[j]
       if(!(pl.cores&(1<<j))&&!s.players[j].dead&&(site.x-e.x)**2+(site.y-e.y)**2<=rr)pl.cores|=1<<j
     }
   }
   const minX=Math.max(0,(e.x-r)>>4),maxX=(e.x+r)>>4
   for(let y=Math.max(0,(e.y-r)>>4);y<=((e.y+r)>>4);y++){
     for(let x=minX;x<=maxX;x++){
       const cell=grid[x+y*span]
       if(!cell)continue
       for(const o of cell){
         if((o.seen&mask)||(o.x-e.x)**2+(o.y-e.y)**2>rr)continue
         o.seen|=mask
         if(o.rich&&!(pl.fields&(1<<o.field))){
           pl.fields|=1<<o.field
           s.events.push({type:'survey',p,x:o.x,y:o.y,field:o.field})
         }
       }
     }
   }
 }
}

// Automatic routes stay local. A specific player order can send a miner
// to a distant known seam, but never through an unscouted list of mines.
export function chooseFlux(s,e,station,reachable){
 const origin=e.goal||station,mask=1<<e.p
 let choice=null,best=Infinity
 for(const o of s.ore){
   if(!(o.seen&mask)||o.amount<60)continue
   const d=(o.x-origin.x)**2+(o.y-origin.y)**2
   if(d>(e.goal?12**2:20**2))continue
   // Prefer viable loads, and a rich seam when local trips are comparable.
   const closeGold=o.rich&&!e.goal&&d<=64
   const score=(o.amount<160?500:0)+(closeGold?-64:0)+d/(o.rich&&!e.goal?2.25:1)
   if(score<best&&reachable(o)){best=score;choice=o}
 }
 return choice
}
