// Read only the visible painter list. Reclaim the body of a soldier under
// an overhang with a team stencil at the soldier's displayed position. No
// readback or simulation state. Retain just a list of drawn subjects.
const badges=new Map()
const symbolScale=z=>Math.max(1.04,Math.min(2.85,.9/z))
function stencil(color,selected){
 const key=color+(selected?'!':'')
 let icon=badges.get(key)
 if(icon)return icon
 icon=typeof OffscreenCanvas==='function'?new OffscreenCanvas(48,60):document.createElement('canvas')
 icon.width=48;icon.height=60
 const g=icon.getContext('2d')
 g.scale(3,3);g.translate(8,10)
 // A helmet, split greaves and raised weapon, cut out of the background.
 g.beginPath();g.moveTo(-2.3,-5.1);g.arc(0,-5.1,2.3,Math.PI,Math.PI*2)
 g.lineTo(1.9,-3.4);g.lineTo(-1.9,-3.4);g.closePath()
 g.moveTo(-4.5,1);g.lineTo(-4,-1.8);g.lineTo(-2,-2.6);g.lineTo(1.7,-2.6)
 g.lineTo(3,-2);g.lineTo(5.1,-5.1);g.lineTo(6,-4.3);g.lineTo(3.7,.5)
 g.lineTo(2.1,1);g.lineTo(2.9,7.4);g.lineTo(.9,7.4);g.lineTo(-.1,3.1)
 g.lineTo(-1.6,7.4);g.lineTo(-3.6,7.4);g.lineTo(-2.4,1);g.closePath()
 g.lineJoin='round'
 if(selected){g.lineWidth=3.6;g.strokeStyle='#f3f9ed';g.stroke()}
 g.lineWidth=2.45;g.strokeStyle='#071118';g.stroke()
 g.fillStyle=selected?'#fff':color;g.fill()
 g.fillStyle='#fff9';g.fillRect(-2,-6,4,.8)
 g.fillStyle='#14202d';g.fillRect(-2,1.3,4,.8)
 if(badges.size>=24)badges.clear()
 badges.set(key,icon)
 return icon
}
export function drawInfantry(c,b,things,D,bounds,blend,z){
 const marked=b.markedInfantry??=new Set()
 marked.clear()
 // Only later objects in painter order can cover a soldier. Reject pairs
 // on a broad horizontal strip before looking up the interpolated poses.
 for(let i=0;i<things.length;i++){
  const e=things[i]
  if(!D[e.type].infantry||e.embarked||e.memory)continue
  let weight=0
  const a=b.prior.get(e.id),x=48*(a?e.x+blend*(a.x-e.x):e.x)
  const y=32*(a?e.y+blend*(a.y-e.y):e.y)-10
  for(let j=i+1;j<things.length;j++){
   const q=things[j]
   if(Math.abs(q.x-e.x)>2.5||Math.abs(q.y-e.y)>5||q.memory||q.type==='bridge'||D[q.type].infantry)continue
   const box=bounds[q.type]
   if(!box)continue
   const old=b.prior.get(q.id)
   const dx=(48*(old?q.x+blend*(old.x-q.x):q.x)-x)/(box[0]*.85+3)
   if(Math.abs(dx)>=1)continue
   const [ ,up,down]=box
   const bottom=D[q.type].domain==='air'?-16:down*.79,top=-up*.91
   const dy=(32*(old?q.y+blend*(old.y-q.y):q.y)+(bottom+top)/2-y)/((bottom-top)/2+3)
   weight=Math.max(weight,5*(1-dx*dx-dy*dy))
   if(weight>=1)break
  }
  if(weight<=0)continue
  if(weight>=.5)marked.add(e)
  const selected=b.selected.includes(e)||e===b.hover,k=symbolScale(z)
  const prev=c.globalAlpha
  c.globalAlpha=prev*Math.min(1,weight)*(selected?1:.94)
  c.drawImage(stencil(b.col(e.p),selected),x-8*k,y-10*k,16*k,20*k)
  c.globalAlpha=prev
 }
}

// Limit priority to the small stencil rather than its owner's full hit box.
// The caller also requires that this same actor is still known and live.
export function markerScore(dx,dy,z,touch){
 const k=symbolScale(z)
 const radius=touch?Math.min(9/z,7.8*k):0
 return (dx/Math.max(6*k,radius))**2+((dy+10)/Math.max(8*k,radius))**2
}
