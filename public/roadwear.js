// Only a material pass. The same registered links own the speed bonus,
// background and deck approaches. No path here can become a new road.
import {hash} from './world.js'
import {roadSegments} from './highway.js'
let surface,network,junction
const W=110,H=432,count=5
function paint(plate){
 const atlas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(count*W,H):document.createElement('canvas')
 atlas.width=count*W;atlas.height=H
 let c=atlas.getContext('2d')
 let seed=201745
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function patch(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
 function line(ink,width,...points){
  c.beginPath();c.moveTo(points[0],points[1])
  for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  c.strokeStyle=ink;c.lineWidth=width;c.stroke()
 }
 for(let i=0;i<count;i++){
  c.save();c.translate((i+.5)*W,0)
  c.beginPath();c.rect(-W/2,0,W,H);c.clip()
  c.drawImage(plate,973+108*(i%3),343,106,646,-36,0,72,H)
  // Asphalt repair mats and tyre polish. End the joints at a shoulder.
  for(let j=0;j<5;j++){
   const u=-24+r()*31,v=r()*H,d=5+r()*13,h=12+r()*35
   patch(u,v,d,h,r()<.4?'#1b1d217d':'#95887b38')
   line('#23201e88',1,u,v+h,u,v,u+d,v)
   line('#c1ad9155',.7,u+d,v,u+d,v+h)
  }
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   // Each verge meanders independently. Mask the shoulder outside a
   // narrow playable bed, then flare sporadically into the surrounding dirt.
   const reach=38+r()*14
   const bank=c.createLinearGradient(21,0,reach,0)
   bank.addColorStop(0,'#96714d00');bank.addColorStop(.39,'#93744f70')
   bank.addColorStop(.56,'#17181b78');bank.addColorStop(1,'#3c342800')
   c.beginPath();c.moveTo(21,0)
   const phase=r()*8,step=5
   for(let y=0;y<=H+step;y+=step){
    const spread=.55+.31*Math.sin(y/44+phase)+.14*Math.cos(y/11-phase)
    c.lineTo(31+(reach-31)*spread+4*r(),y)
   }
   c.lineTo(21,H);c.fillStyle=bank;c.fill()
   for(let n=0;n<2;n++){
    const x=7+n*12
    line('#19181644',4,x,0,x+r()*3,210,x,H)
    line('#dfccb82e',1,x+2,0,x+r()*3+2,210,x+2,H)
   }
   for(let v=12+r()*30;v<H-20;v+=41+r()*90){
    // Abraded patch along one verge. Break up the mechanical outline.
    const k=r()*13+7
    for(let j=0;j<125;j++){
     const x=28+(r()+r()-1)*k,y=v+(r()+r()-1)*43
     patch(x,y,r()*3.4,r()*7,r()<.57?'#211f1c55':'#c19e7166')
    }
    if(r()>.45){
     patch(29,v+1,6,18,'#13151adb')
     patch(28,v,4,17,'#796e64')
     patch(28,v,2,17,'#ada294')
     patch(28,v+5,4,3,'#393431');patch(28,v+10,4,3,'#393431')
     patch(28,v,3,2,'#ffd082')
    }
   }
   for(let j=0;j<338;j++){
    const y=r()*H,x=29+(r()+r()-1)*(10+6*Math.sin(phase+y/44)+8*r()),k=.5+r()**3*2.6
    patch(x+1,y+1,k,k,'#080e1660')
    patch(x,y,k,k*.65,r()>.59?'#d5c09d9b':'#7d766ca2')
   }
   c.restore()
  }
  if(i%2){
   const y=60+r()*220
   for(let j=0;j<2;j++)for(let k=0;k<17;k++){
    const x=29+j*10-34*Math.sin(.085*k)
    patch(x,y+5*k,4,4,'#14141255')
    patch(x+4,y+5*k,1,4,'#94898355')
   }
  }
  c.restore()
 }
 // Plate seams and inset studs on the through-routes around a Spire.
 // Flush paving, with no walls, covers the ends of converging links.
 junction=typeof OffscreenCanvas==='function'?new OffscreenCanvas(222,222):document.createElement('canvas')
 junction.width=junction.height=222
 c=junction.getContext('2d');c.translate(111,111)
 const tau=Math.PI*2
 function arc(rad,width,ink,a=0,b=tau){
  c.beginPath();c.arc(0,0,rad,a,b);c.strokeStyle=ink;c.lineWidth=width;c.stroke()
 }
 arc(46,90,'#252729be');arc(61,53,'#4c4740')
 for(let j=0;j<22;j++){
  const a=j*tau/22,e=a+tau/22
  arc(60,49,r()<.42?'#59554d':'#4e4b47',a,e-.011)
  arc(82,1.3,'#9c8d7a',a,e-.011)
  arc(74,1.6,'#e7c086be',a+.035,e-.06)
  arc(50,7,'#292925b5',a,e-.022)
  arc(54,1.7,'#b9afa2',a,e-.01)
  arc(47,2.7,j%2?'#d6a15b':'#282625',a,e-.01)
 }
 arc(62,5,'#2b282444');arc(69,4,'#2b28245e')
 for(let i=0;i<1400;i++){
  const a=r()*tau,d=35+r()*54
  patch(Math.cos(a)*d,Math.sin(a)*d,r()*3,r()*3,r()<.5?'#16171953':'#aaa0854e')
 }
 c.resetTransform()
 return atlas
}
function layout(s){
 const nodes=new Map()
 const links=roadSegments(s.map===10?s:{...s,ore:s.ore?.filter(o=>!o.vein)}).map(([p,q],i)=>{
  const a=p.x*48,b=p.y*48,u=q.x*48,v=q.y*48
  const l=Math.hypot(u-a,v-b)
  if(l<1)return null
  for(const [x,y,X,Y] of [[a,b,u,v],[u,v,a,b]]){
   const id=x+','+y
   if(!nodes.has(id))nodes.set(id,{x,y,arms:[]})
   const d=Math.min(49,l*.34)/l
   nodes.get(id).arms.push([x+(X-x)*d,y+(Y-y)*d])
  }
  return {a,b,u,v,i,l,t:Math.atan2(v-b,u-a),n:Math.max(1,Math.round(l/(406+hash(i,22,1)*60)))}
 }).filter(Boolean)
 return {map:s.map,cells:new Uint8Array(120*120),links,nodes:[...nodes.values()].filter(n=>n.arms.length>=2)}
}
export function roadwear(c,s,x,y,w,h,alpha,plate){
 if(!s.entities||!s.rocks)return
 if(!surface)surface=paint(plate)
 if(network?.map!==s.map)network=layout(s)
 c.save();c.scale(1,2/3)
 c.globalAlpha=alpha*(s.map===10?.91:.59)
 const left=x-94,right=x+w+94,top=y*1.5-94,bottom=(y+h)*1.5+94
 for(const {a,b,u,v,i,l,n,t} of network.links){
  if(Math.min(a,u)>right||Math.max(a,u)<left||Math.min(b,v)>bottom||Math.max(b,v)<top)continue
  c.save();c.translate(a,b);c.rotate(t-Math.PI*.5)
  for(let j=0;j<n;j++){
   const sx=((i*3+j)%count)*W+1
   c.drawImage(surface,sx,0,W-2,H,-W/2+1,l*j/n,W-2,l/n+.4)
  }
  c.restore()
 }
 c.globalAlpha=alpha
 for(const n of network.nodes){
  if(n.x<left||n.x>right||n.y<top||n.y>bottom)continue
  if(n.arms.length>2){
   c.drawImage(junction,n.x-82,n.y-82,164,164)
  }else{
   // Join the markings around a bend. The quadratic stays between the
   // straight segments, at most a quarter arm (12.25 px) off either bed.
   const [a,b]=n.arms
   c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(n.x,n.y,b[0],b[1])
   c.strokeStyle='#39332db5';c.lineWidth=42;c.stroke()
   c.strokeStyle='#26232261';c.lineWidth=25;c.stroke()
   c.strokeStyle='#594f454e';c.lineWidth=15;c.stroke()
   c.setLineDash([15,20]);c.strokeStyle='#ebcb88a1';c.lineWidth=1.65;c.stroke();c.setLineDash([])
  }
 }
 c.restore()
}

// Discard brush on road beds. Cache the decision for each static patch,
// independent of zoom, quality, discovery, temporary track and occupancy.
export function onRoad(s,i,j,x,y){
 if(!s.entities||!s.rocks)return false
 if(network?.map!==s.map)network=layout(s)
 const at=j*120+i
 if(network.cells[at])return network.cells[at]===2
 let cover=1
 for(const link of network.links){
  const dx=link.u-link.a,dy=link.v-link.b,u=x-link.a,v=y*1.5-link.b
  const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(link.l*link.l)))
  if((u-dx*t)**2+(v-dy*t)**2<53*53){cover=2;break}
 }
 network.cells[at]=cover
 return cover===2
}
