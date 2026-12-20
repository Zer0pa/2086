// All geometry uses the same three 120° sectors. Three radial spans lead
// into the island citadel, while the outer six form a second, independent
// land route. The tidal mines are isolated and have to be taken from the sea
// or by helicopter. Terrain is rasterised by scripts/chart-crown.mjs.
const round=n=>Math.round(n*1000)/1000
export const directions=[[0,1],[-.8660254,-.5],[.8660254,-.5]]
export const polar=(i,r,t=0)=>{
  const [x,y]=directions[i]
  return {x:round(60+x*r-y*t),y:round(60+y*r+x*t)}
}
export function crownLayout(){
 const starts=[],spires=[{x:60,y:60}],ore=[],rocks=[]
 const mine=(at,n)=>ore.push({...at,amount:n,max:n})
 for(let i=0;i<3;i++){
  starts.push(polar(i,44))
  spires.push(polar(i,15),polar(i,-30),polar(i,-50))
  for(const [r,t] of [[12,4.1],[14,4.9],[15.9,4.2],[4.2,-2.5],[5.4,-1.3]])mine(polar(i,r,t),2300)
  for(const [r,t] of [[-27.7,3.1],[-29.1,4.2],[-30.8,4.5],[-32.4,3.4]])mine(polar(i,r,t),3200)
  for(const [r,t] of [[-48,3.1],[-49.6,3.8],[-51.2,3.1],[-52.9,2.5]])mine(polar(i,r,t),4100)
  for(const [d,t,r] of [
   [10,-4.8,1.52],[12,-5.4,.93],[8,5.5,.94],[16.75,-4.25,1.02],
   [50,8.5,1.32],[52,6.8,.99],[47,-11,1.15],[36,9.9,1.17],
   [-35,-3.25,1.66],[-35,0,.87],[-26,0,1.51],[-24.5,-2,1],
   [-53,-2.3,1.37],[-54.2,-.6,.83]
  ])rocks.push({...polar(i,d,t),r})
 }
 return {starts,spires,ore,rocks}
}
export function crownBridges(){
 const spans=[]
 function span(a,b,width){
  const dx=b.x-a.x,dy=b.y-a.y
  spans.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,a:Math.atan2(dy,dx),length:Math.hypot(dx,dy),width})
 }
 for(let i=0;i<3;i++){
  span(polar(i,18),polar(i,31),4.35)
  for(const k of [-1,1])span(polar(i,30.95,k*11.69),polar(i,22.25,k*19.49),3.75)
 }
 return spans
}

// Fixed lamps are bolted to the outermost basalt outcrops of the three mines.
// Their tower and sweep share one world-space origin, below the fog layer.
export const beacons=directions.map((_,i)=>{
 const p=polar(i,-53,-2.3)
 return {x:p.x*48,y:p.y*32-87}
})
