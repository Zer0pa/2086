// Keep movement on the same road beds as the terrain worker. Bin the links
// once per map. Saves, commander views and the network carry no raster cache.
import {bridgesFor,coastGrid,terrainAt} from './world.js'
import {serviceRoads} from './routes.js'
import {highways} from './escarpment.js'

const networks=new Map()
export function roadSegments(s){
 if(s.map===10)return highways.map(([x,y,u,v])=>[{x:x/48,y:y/48},{x:u/48,y:v/48}])
 return serviceRoads(s,bridgesFor(s.map),coastGrid(s.map))
}
function index(s){
 const bins=[]
 for(const [a,b] of roadSegments(s)){
  const dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy
  if(length2<.01)continue
  const link={x:a.x,y:a.y,dx,dy,length2}
  for(let j=(Math.min(a.y,b.y)-1)>>2;j<=(Math.max(a.y,b.y)+1)>>2;j++)
   for(let i=(Math.min(a.x,b.x)-1)>>2;i<=(Math.max(a.x,b.x)+1)>>2;i++)
    (bins[j*64+i]??=[]).push(link)
 }
 networks.set(s.campaign?.format==='expedition'?'e'+s.campaign.theatre:s.map,bins)
 return bins
}
export function roadSurface(s,x,y){
 const bucket=(networks.get(s.campaign?.format==='expedition'?'e'+s.campaign.theatre:s.map)||index(s))[(y>>2)*64+(x>>2)]
 // Decks link the two road ends. A destroyed deck or surf never qualifies.
 const terrain=s.map>=3||s.campaign?.theatre===0?terrainAt(s,x,y):0
 if(terrain)return terrain===2
 if(!bucket)return false
 for(const line of bucket){
  const u=x-line.x,v=y-line.y
  const t=Math.min(1,Math.max(0,(u*line.dx+v*line.dy)/line.length2))
  if((u-t*line.dx)**2+(v-t*line.dy)**2<=.75**2)return true
 }
 return false
}
