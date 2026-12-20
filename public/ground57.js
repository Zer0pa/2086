import {ruin58} from './aftermath58.js'
// Only the lip left by a real impact changes the shot model. No random
// draws, owner or source trail. Pits are walkable even while occupied.
import {terrainAt} from './world.js'
export function impact57(s,{x,y},dug=false){
 if(!(s.series>=8&&s.initiative>=2&&s.campaign?.format==='standard')||terrainAt(s,x,y)!==0)return
 const pits=s.craters57??=[]
 for(const a of pits)if((x-a.x)**2+(y-a.y)**2<1.35**2)return
 if(pits.length>=16)pits.shift()
 const pit={crater:true,x,y,r:1.23,born:s.tick,until:s.tick+450}
 if(s.series>=9){
  if(dug)pit.dug=true
  ruin58(s,x,y,1.23,'scar')
 }
 pits.push(pit)
 return true
}
export function expire57(s){
 const pits=s.craters57
 while(pits.length&&pits[0].until<=s.tick)pits.shift()
 if(!pits.length)delete s.craters57
}
