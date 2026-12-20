import {reachChart} from './coasts/reach-chart.js'
import {reachBridges} from './coasts/reach.js'
export {reachLayout,reachSites} from './coasts/reach.js'
import {crownChart} from './coasts/crown-chart.js'
import {beacons,crownBridges} from './coasts/crown.js'
export {crownLayout} from './coasts/crown.js'
import {charts} from './coasts/chart.js'
// One coastline and one set of crossing footprints for the simulation, painter,
// fog map, highlights and previews. Coordinates here are game tiles.
export const newMaps = [
  { name:'The Shattered Isles', desc:'Three island fortresses. Cut a bridge to open its channel to ships.' },
  { name:'Frostgate', desc:'Cross the icebound causeways. Take the inner channel by air or by sea.' },
  { name:'Cinder Vale', desc:'An inland caldera. Hold the roads through the volcanic highlands.' },
  { name:'White Sound', desc:'Glacial inlets divide three peninsulas. Land marines beyond the ice.' },
  { name:'Seven Sisters', desc:'Three home islands, three outer mines and a shared prize at the centre.' },
  { name:'Blackwater', desc:'Basalt spits split the fleet. Narrow shallows separate the outer bays.' },
  { name:'Crown of Tides', desc:'Nine bridges link a central citadel and its outer ring. Land on the three offshore mines to build a second front.' },
  { name:'The Long Reach', desc:'Three continents, nine possible landing sites. Scout for hidden Cores and rich gold flux. Hold Spires to open new mines.' }
]
export const worldSize=map=>map===10?240:map===9?120:80
const S=4,R=Math.PI/180
export const spokes = [90,210,330].map(deg=>({ x: Math.cos(deg*R), y: Math.sin(deg*R), a:deg*R }))
export const wetMap = map => map>=3 && map<=10 && map!==5
const bridges={9:crownBridges(),10:reachBridges()}
function addCrossing(map,arm,r0,r1,w,off0=0,off1=0){
  const {x,y,a}=arm
  const mid=(r0+r1)*.5,t=(off0+off1)*.5
  const b={x:40+x*mid-y*t,y:40+y*mid+x*t,a:a+Math.atan2(off1-off0,r1-r0),length:Math.hypot(r1-r0,off0-off1),width:w}
  ;(bridges[map]??=[]).push(b)
}
for(const arm of spokes){
  addCrossing(3,arm,8,18,4.4)
  addCrossing(4,arm,10,19,5.4,-3,-4)
  addCrossing(6,arm,7,18,4,1,5)
  addCrossing(7,arm,6,18,3.9)
  addCrossing(7,arm,-13,-6,3.4)
  addCrossing(8,arm,8,18,4.8,-3,2)
}
const none=[]
export function bridgesFor(map){return bridges[map]||none}
const geography=[]
// Sine-free value noise so even the most irregular shoreline is deterministic.
export function hash(x,y,seed){
 let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,2891336453)
 n=Math.imul(n^(n>>>13),1274126177)
 return ((n^(n>>>16))|0)/2147483648
}
// The quantised field takes ~1ms to expand, rather than evaluating the
// complete height map of every skirmish preview on the main thread.
function field(map){
 if(geography[map])return geography[map]
 const N=worldSize(map)*S
 const depth=new Float32Array(N*N),zones=new Uint8Array(N*N)
 const encoded=atob(map===10?reachChart:map===9?crownChart:charts[map]),scale=[1,-.18,-.64,-2.5]
 let end=0
 for(let i=0;i<encoded.length;i+=2){
  const byte=encoded.charCodeAt(i),raw=byte>>>(map>=9?2:3),deck=raw>>>2,d=raw&3
  const length=((byte&(map>=9?3:7))<<8)+encoded.charCodeAt(i+1)
  zones.fill(deck?deck+1:d===0?0:1,end,end+length)
  depth.fill(scale[d],end,end+length);end+=length
 }
 return geography[map]={depth,zones}
}
export function coastGrid(map){return wetMap(map)?field(map).depth:null}
export function coastZones(map){return wetMap(map)?field(map).zones:null}
export function terrainAt(s,x,y){
 if(s.campaign?.theatre===0&&x>=38&&x<42&&y>=15&&y<60){
   return Math.abs(y-25)<=2.25||Math.abs(y-40)<=2.25||Math.abs(y-56)<=2.25?2:1
 }
 if(!wetMap(s.map))return 0
 const N=worldSize(s.map)*S
 const k=field(s.map).zones[Math.max(0,Math.min(N-1,x*S|0))+N*Math.max(0,Math.min(N-1,y*S|0))]
 if(s.campaign?.theatre===6&&k===3)return s.campaign.state?.raised?2:field(s.map).depth[(x*S|0)+N*(y*S|0)]<0?1:0
 if(k<2)return k
 for(const e of s.entities||none)if(e.type==='bridge'&&e.bridgeIndex===k-2&&e.hp>0)return 2
 return field(s.map).depth[Math.max(0,Math.min(N-1,x*S|0))+N*Math.max(0,Math.min(N-1,y*S|0))]<0?1:0
}
export function waterAt(s,x,y){return terrainAt(s,x,y)===1}
export function seaAt(s,x,y){return terrainAt(s,x,y)===1}

// A span is a single cached steel deck at the same world scale as the terrain.
// Damage, lights and the surviving bridgeheads remain independent of terrain.
const artCache=new WeakMap()
const sprite=(w,h)=>{
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h)
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
const freeze=c=>c.transferToImageBitmap?.()??c
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function stroke(c,xx,yy,x,y,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(xx,yy);c.lineTo(x,y);c.stroke()
}
function glow(c,x,y,r,colour){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,colour+'ce');g.addColorStop(.35,colour+'44');g.addColorStop(1,colour+'00')
 rect(c,x-r,y-r,2*r,2*r,g)
}
function deckPaint(b,state){
 const size=720,canvas=sprite(size,size*.78),c=canvas.getContext('2d')
 const l=b.length*24,w=b.width*24,s=Math.sin(b.a),co=Math.cos(b.a)
 let seed=21412
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 c.translate(size/2,canvas.height/2);c.scale(1,2/3);c.rotate(b.a)
 const colour=state===2?'#ff6842':'#ffb356'
 const segments=state===2?[[-l,-l+44],[l-44,l]]:[[-l,l]]
 for(const [lo,hi] of segments){
  const length=hi-lo
  // Cylindrical piers below the girders at each abutment.
  rect(c,lo+5+14*s,-w+15*co,length-10,w*2,'#07090d85')
  for(const x of [lo+16,hi-16]){
   for(const y of [-w+14,w-14]){
    stroke(c,x+47*s,y+47*co,x,y,'#17191a',24)
    stroke(c,x+45*s-6*co,y+45*co+6*s,x-6*co,y+6*s,'#5c5c58',9)
    stroke(c,x+36*s,y+36*co,x+30*s,y+30*co,'#965536',21)
   }
  }
  for(let i=17;i>=0;i--){
   rect(c,lo+i*s,-w+i*co,length,w*2,i%7?'#151b20':'#444b50')
  }
  for(const side of [-1,1]){
   const y=w*side
   for(let x=lo;x<hi-16;x+=22){
    const u=x+s*16,v=y+co*16
    stroke(c,x,y,u,v,'#717579',3)
    stroke(c,u,v,x+18,y,'#121618',5)
    stroke(c,u,v,x+18,y,'#664134',2)
   }
  }
  const surface=c.createLinearGradient(0,-w,0,w)
  for(const [k,col]of [[0,'#2d3439'],[.21,'#575d62'],[.52,'#373d42'],[.77,'#464b51'],[1,'#242832']])surface.addColorStop(k,col)
  rect(c,lo,-w,length,w*2,surface)
  for(let i=0;i<length*1.9;i++){
   const x=lo+random()*(length-30),y=(random()*2-1)*w
   rect(c,x,y,30*random(),random()*2,random()>.5?'#060d211f':'#dee8ff16')
  }
  // Expansion shoes, inset wheel plates and drains. Work in deck coordinates.
  // The local light and the projected vertical rotate with each crossing.
  const dx=12*co+8*s,dy=-12*s+8*co
  const bays=Math.max(1,Math.round(length/62)),pitch=length/bays
  const bolt=(x,y)=>{
   rect(c,x-1.35,y-1.35,3.3,3.3,'#11181d')
   rect(c,x-1.1,y-1.1,2.1,1.6,'#beb7a4')
  }
  const lip=(x,y,a,b)=>{
   rect(c,x,y,a,b,'#111820')
   rect(c,x+.8,y+.6,a-1.6,b-2,'#686e6c')
   rect(c,x+1,y+.7,a-2,1,'#b0ae9d')
  }
  for(let j=0;j<bays;j++){
   const x=lo+j*pitch
   for(const k of [-1,1]){
    const y=k<0?-w+24:4
    rect(c,x+1,y,pitch-2,w-28,j%3===1?'#8e83721e':'#060f1914')
    rect(c,x+1,y,1,w-28,'#c2b7a35a')
    rect(c,x,y,1,w-28,'#0f171dbd')
    rect(c,x+1,k*(w-30),pitch-2,1,'#242729ba')
    rect(c,x+1,k*(w-30)+1,pitch-2,1,'#bfc7bf55')
    for(const u of [x+4,x+pitch-5]){
     bolt(u,k*(w-33));bolt(u,k*8)
    }
   }
   if(j&&j%3===0){
    rect(c,x-3,-w+22,6,2*w-44,'#111820')
    rect(c,x-2,-w+22,1,2*w-44,'#929389')
    rect(c,x+2,-w+22,1,2*w-44,'#676e70')
    for(const k of [-1,1]){
     lip(x-8,k*(w-29)-4,16,8)
     bolt(x-5,k*(w-29));bolt(x+5,k*(w-29))
    }
   }
  }
  for(const k of [-1,1]){
   rect(c,lo,k*4,length,1,'#161e22a6')
   // Rubber transfer, a polished centre and offset cleat marks.
   for(const y of [k*w*.33,k*w*.58]){
    rect(c,lo,y-8,length,16,'#19191435');rect(c,lo,y-5,length,10,'#0e131733')
    rect(c,lo,y-2,length,3,'#aeae9b16')
    for(let x=lo+4;x<hi-3;x+=6)rect(c,x,y-5,1.7,10,'#10151b30')
   }
   const edge=k*(w-22)
   rect(c,lo,edge-1,length,3,'#14191d')
   rect(c,lo,edge-1,length,1.8,'#b5a175')
   // Recessed cable trough and saw-cut drainage slots.
   const trough=k*(w-11)
   rect(c,lo,trough-9,length,18,'#161d21')
   rect(c,lo,trough-7,length,14,'#484d4e')
   rect(c,lo,trough-7,length,1,'#a39b88')
   for(let j=0;j<bays;j++){
    const x=lo+j*pitch
    rect(c,x+3,trough-5,pitch-6,10,'#121a1f')
    for(let a=x+5;a<x+pitch-4;a+=5)rect(c,a,trough-4,2,8,'#656765')
    // Alternating strips cut into the two entry plates.
    if(j===0||j===bays-1){
     rect(c,x+2,trough-7,pitch-4,14,'#25282a')
     for(let i=x+5;i<x+pitch-9;i+=12)stroke(c,i,trough+6,i+6,trough-6,'#cf8733',6)
    }
   }
  }
  for(let x=lo+5;x<hi-19;x+=31)rect(c,x,-1.5,16,3,'#f6da95ce')
  // Steel combs at the road transitions. Leave the torn edges exposed.
  for(const end of [lo,hi-11]){
   if(state===2&&Math.abs(end+5)<l-20)continue
   lip(end,-w+20,11,2*w-40)
   for(let y=-w+22;y<w-24;y+=6)rect(c,end+1,y,8,2,'#222b2f')
   const ramp=c.createLinearGradient(end+5,0,end===lo?lo+55:hi-55,0)
   ramp.addColorStop(0,'#92705276');ramp.addColorStop(1,'#9a6b4700')
   rect(c,end===lo?lo:hi-Math.min(54,length),-w+19,Math.min(54,length),2*w-38,ramp)
  }
  // A second stable stream keeps blast marks identical when paint changes.
  let wear=5337
  const grit=()=>{wear=(Math.imul(wear,1664525)+1013904223)>>>0;return wear/4294967296}
  c.save();c.globalAlpha=.52
  for(let j=0;j<bays*3;j++){
   const x=lo+8+Math.floor(j/3)*pitch+grit()*7,y=(grit()*2-1)*(w-25)
   c.save();c.translate(x,y);c.scale(1,.39)
   glow(c,0,0,8+grit()*14,j%3?'#1d201f':'#794d32')
   c.restore()
  }
  c.restore()
  for(let i=0;i<length*5;i++){
   const x=lo+random()*length,y=(random()*2-1)*w
   const width=1+random()*4,height=random()*2,light=random()>.5
   // Preserve the damage sequence while thinning the scatter for legibility.
   if(i%3===0)rect(c,x,y,width,height,light?'#12131840':'#ece6d028')
  }
  // The top flange, diagonal webs and hanging conduit share projected
  // sockets with the original navigation lamps. Keep the traffic lanes clear.
  for(const side of [-1,1]){
   const y=side*(w-4),count=Math.ceil(length/65),step=(length-22)/count
   const a=lo+11,b=hi-11
   const strut=(x,y,u,v,r,col)=>{
    stroke(c,x,y,u,v,'#11191e',r+2)
    stroke(c,x,y,u,v,col,r)
    stroke(c,x-s,y-co,u-s,v-co,'#ccc6ad',.85)
   }
   if(side*dy<0)stroke(c,a+dx,y+dy,b+dx,y+dy,'#090d146d',5)
   for(let j=0;j<count;j++){
    const x=a+j*step,h=18,u=x+step*.5,v=x+step
    if(step<30)continue
    if(side*dy<0){
     stroke(c,x+dx,y+dy,u,y,'#0c10145c',4)
     stroke(c,u,y,v+dx,y+dy,'#0c10145c',4)
    }
    c.beginPath();c.moveTo(x-12*s,y-12*co)
    c.quadraticCurveTo(u+6*s,y+6*co,v-12*s,y-12*co)
    c.strokeStyle='#0e151a';c.lineWidth=2;c.stroke()
    strut(x-h*s,y-h*co,u,y,2.35,'#986334')
    strut(u,y,v-h*s,y-h*co,2.35,'#986334')
    lip(u-4,y-4,8,8);bolt(u,y)
   }
   strut(a-18*s,y-18*co,b-18*s,y-18*co,3.4,'#798080')
   for(let j=0;j<=count;j++){
    const x=a+j*step
    lip(x-6,y-6,12,12)
    strut(x,y,x-19*s,y-19*co,6,'#4c5456')
    lip(x-18*s-5,y-18*co-4,10,8)
   }
  }
  for(const side of [-1,1]){
   const count=Math.ceil(length/65)
   for(let j=0;j<=count;j++){
    const x=lo+11+(length-22)*j/count,y=side*(w-4)
    c.save();c.translate(x,y);c.scale(.59,1)
    glow(c,0,-side*13,26,'#eda851')
    c.restore()
    stroke(c,x,y,x-21*s,y-21*co,'#15181c',6)
    const u=x-22*s,v=y-22*co
    glow(c,u,v,26,colour);glow(c,u,v,10,'#ffca6d')
    rect(c,u-3,v-3,6,6,colour);rect(c,u-2,v-2,4,4,'#fffbe2')
   }
  }
  if(state===1){
   for(let i=0;i<8;i++){
    const x=(random()-.5)*length*.64,y=(random()-.5)*w
    glow(c,x,y,24+random()*55,'#0a0908')
    for(let k=0;k<6;k++)stroke(c,x,y,x+(random()-.5)*48,y+(random()-.5)*49,'#141619b6',1.7)
   }
  }else if(state===2){
   const x=lo<0?hi:lo,sign=lo<0?1:-1
   for(let j=0;j<40;j++){
    const y=(random()*2-1)*w
    stroke(c,x-12*sign,y,x+(5+random()*19)*sign,y+random()*16-8,j%2?'#182430':'#373a3b',2+random()*7)
    glow(c,x-6*sign,y,23,'#0b0f10')
   }
  }
 }
 return freeze(canvas)
}
// Keep the last painted deck very briefly while the simulated channel is
// already open. Only a live transition can break a deck on camera. Seeking
// to an earlier or later replay checkpoint rebuilds just the surviving piers.
function sink(c,b,layer,t){
 const span=b.length*24-44,w=b.width*24+12
 for(let i=-3;i<3;i++){
  const k=i+.5,phase=Math.min(1,Math.max(0,(t-.06*Math.abs(k))/.61))
  if(phase>=1)continue
  const x=span*k/3,u=x*Math.cos(b.a),v=x*Math.sin(b.a)*2/3
  const a=phase*phase
  c.save()
  c.translate(u, v+a*54)
  c.rotate(Math.sign(k)*a*.28)
  c.scale(1-a*.19,1-a*.42)
  c.translate(-u,-v)
  c.save();c.scale(1,2/3);c.rotate(b.a)
  c.beginPath();c.rect(x-span/6,-w,span/3,w*2);c.restore();c.clip()
  c.globalAlpha=1-a
  c.drawImage(layer,-layer.width/2,-layer.height/2)
  c.restore()
 }
}
export function drawBridges(c,s,time=0){
 const spans=bridgesFor(s.map)
 if(!spans.length)return
 let cache=artCache.get(s)
 if(!cache){cache=[];artCache.set(s,cache)}
 c.save()
 const matrix=c.getTransform?.()
 for(const [bridgeIndex,b] of spans.entries()){
  if(s.campaign?.theatre===6&&bridgeIndex===1)continue
  const e=s.entities.find(o=>o.type==='bridge'&&o.bridgeIndex===bridgeIndex&&o.hp>0)
  const dmg=e?e.hp<e.maxHp*.57?1:0:2
  const old=cache[bridgeIndex]
  // Skip off-screen spans, including paint and animation work. Drop the
  // prior deck if it broke while the player was elsewhere on the map.
  if(matrix&&matrix.a>0&&matrix.d>0&&!matrix.b&&!matrix.c){
   const x=matrix.e+matrix.a*b.x*48,y=matrix.f+matrix.d*b.y*32
   const gutterX=matrix.a*360,gutterY=matrix.d*305
   if(x<-gutterX||x>c.canvas.width+gutterX||y<-gutterY||y>c.canvas.height+gutterY){
    if(old&&old.dmg!==dmg)cache[bridgeIndex]=null
    continue
   }
  }
  if(old?.dmg!==dmg)cache[bridgeIndex]={dmg,layer:deckPaint(b,dmg),prior:dmg===2?old?.layer:null,start:time}
  const stamp=cache[bridgeIndex],{layer}=stamp
  c.save();c.translate(b.x*48,b.y*32)
  if(stamp.prior){
   if(time-stamp.start<.79)sink(c,b,stamp.prior,time-stamp.start)
   else stamp.prior=null
  }
  c.drawImage(layer,-layer.width/2,-layer.height/2)
  c.restore()
  const flash=.64+.36*Math.sin(3.4*time+bridgeIndex)
  for(const sign of [-1,1]){
   const u=(dmg===2?b.length*24-43:0)*sign,v=b.width*21*sign
   const x=b.x*48+u*Math.cos(b.a)-v*Math.sin(b.a),y=b.y*32+(v*Math.cos(b.a)+u*Math.sin(b.a))*2/3-5
   c.globalAlpha=flash
   glow(c,x,y,dmg?29:18,dmg?'#ff5b30':'#ffb653')
   rect(c,x-2,y-2,4,4,dmg?'#fff0d7':'#fff5cf')
   c.globalAlpha=1
  }
  if(dmg){
   const co=Math.cos(b.a),si=Math.sin(b.a)
   for(const side of [-1,1]){
    const u=side*(dmg===1?b.length*6:b.length*24-47),v=side*b.width*9
    const x=b.x*48+u*co-v*si,y=b.y*32+(v*co+u*si)*2/3
    const t=time+bridgeIndex*37+side*8
    glow(c,x,y,19+Math.sin(t*17)*6,'#f9620c')
    for(let i=0;i<4;i++){
     const f=(t*2.38+i*.25+10)%1,px=x+4*Math.sin(t*8+i*4)+f*9,py=y-19*f
     c.globalAlpha=1-f
     rect(c,px,py,3,5,i%2?'#ffbd56':'#ff8740')
    }
    c.globalAlpha=1
   }
  }
 }
 c.restore()
}

// Seeded splashes and small glints do not advance simulation RNG. The camera
// clips the work to the current viewport and the coast edge selects the surf.
const currents=[], sprayWindows=[]
function spray(map){
 if(currents[map])return currents[map]
 const pts=[],depth=coastGrid(map),half=worldSize(map)/2,N=worldSize(map)*S
 for(let i=0;i<(map===10?68000:map===9?20700:9200);i++){
   const x=(hash(i,117,map)+1)*half,y=(hash(i,491,map)+1)*half
   const h=depth[(y*S|0)*N+(x*S|0)]
   if(h>-.13||h<-.99&&i>(map===10?9500:map===9?3038:1350))continue
   const j=(y*S|0)*N+(x*S|0)
   const dx=(depth[j+1]-depth[j-1])||0,dy=(depth[j+N]-depth[j-N])||0
   const len=Math.sqrt(dx*dx+dy*dy)||1
   if(h>-.99&&dx===0&&dy===0)continue
   // Keep the same crests as the camera pans. Their density follows
   // projected coastline length at the shore and projected area at sea.
   const shore=h>-.99,rank=(hash(i,233,map)+1)*.5
   const fadeAt=.39*(shore?rank:Math.sqrt(rank))
   pts.push({x:x*48,y:y*32,shore,ux:dy/len,uy:-dx/len,phase:hash(i,12,map)*13+14,seed:i,fadeAt})
 }
 return currents[map]=pts
}
// Whitecaps roll up the local depth gradient. Small isolated droplets lift
// into a separate crest before the streak breaks apart on the foreshore.
const swash=[]
function wavelets(){
 if(swash.length)return
 for(let i=0;i<5;i++){
  const img=sprite(90,40),g=img.getContext('2d')
  for(let n=0;n<175;n++){
   const x=hash(n,i,175),k=1-x*x,depth=hash(n,i,31)*k
   const y=21+depth*10+3*Math.sin(x*6+i)+2*Math.cos(17*x+i)
   g.globalAlpha=k*(.28+.62*(1-Math.abs(depth)))
   rect(g,42+x*40,y,1+4*k,n%3?1:1.75,n%4?'#d3faff':'#71c2ec')
  }
  swash.push(freeze(img))
 }
}
export function drawSea(c,s,time=0,view={x:0,y:0,w:worldSize(s.map)*48,h:worldSize(s.map)*32}){
 if(!wetMap(s.map))return
 const pts=spray(s.map)
 wavelets()
 c.save()
 const z=view.z??1,level=view.level??2
 // Isolated foam streaks still read at overview scale. Fade the smaller
 // specular glints away before they become clusters of subpixel dots.
 const glints=level<2?0:Math.max(0,Math.min(1,(z-.4)/.22))
 c.strokeStyle='#cbecfa';c.lineWidth=Math.max(1.35,.45/z)
 const left=view.x-44,right=view.x+view.w+44,top=view.y-26,bottom=view.y+view.h+26
 // Retain source order for alpha blending. Only refilter the whole sea when
 // the view leaves its padded rectangle or zooms substantially closer.
 let area=sprayWindows[s.map]
 if(!area||left<area.x||right>area.r||top<area.y||bottom>area.b||area.w>view.w*1.6){
   const x=left-128,y=top-128,r=right+128,b=bottom+128
   area=sprayWindows[s.map]={x,y,r,b,w:view.w,points:pts.filter(p=>p.x>=x&&p.x<=r&&p.y>=y&&p.y<=b)}
 }
 // In an overview the same camera can cover hundreds of breaking waves.
 // Compose each pose with the camera once, retaining the original order.
 // Restore the camera before any glint. The outer save protects callers.
 const m=z<.4&&c.getTransform?.()
 const fast=m&&m.b===0&&m.c===0&&m.a>0&&m.d>0&&c.setTransform
 const sy=fast&&m.d*2/3
 let dirty=false
 for(const o of area.points){
  if(o.x<left||o.x>right||o.y<top||o.y>bottom)continue
  if(z<=o.fadeAt||level===0&&o.seed%3||level===1&&!o.shore&&o.seed%2)continue
  const f=(o.phase+time*(o.shore?.46:.3))%1
  if(f>.85)continue
  const a=Math.sin(f*3.69)
  const fade=z>=.45?1:Math.min(1,(z-o.fadeAt)/.06)
  c.globalAlpha=(o.shore?.46:.28)*a*a*fade
  const dx=o.shore?o.ux:1,dy=o.shore?o.uy*.69:.19
  const x=o.x-(o.shore?dy*22:-26)*f,y=o.y+(o.shore?dx*12:6)*f
  if(o.shore){
   if(fast){
    c.setTransform(m.a*o.ux,sy*o.uy,-m.a*o.uy,sy*o.ux,m.a*x+m.e,m.d*y+m.f)
    dirty=true
   }else{
    c.save();c.translate(x,y);c.scale(1,2/3);c.transform(o.ux,o.uy,-o.uy,o.ux,0,0)
   }
   const width=(1+f*.65)*(23+o.seed%17)
   c.drawImage(swash[o.seed%5],-width,-12-f*5,width*2,18+f*15)
   if(!fast)c.restore()
   continue
  }
  if(dirty){c.setTransform(m.a,0,0,m.d,m.e,m.f);dirty=false}
  const w=(o.shore?13:9)*(1.3-f)
  c.beginPath();c.moveTo(x-w*dx,y-w*dy)
  c.quadraticCurveTo(x-1,y+1,x+w*dx,y+w*dy);c.stroke()
  if(glints&&a>.5){
   if(glints<1)c.globalAlpha*=glints
   rect(c,x+1,y+2,3,.9,'#e8fafe')
   rect(c,x+3-f*14,y+5,6,.9,'#d5ffff')
   rect(c,x+5-f*11,y+7,2,.9,'#e7ffff')
  }
 }
 c.restore()
 if(s.map===9)signalLights(c,time,view)
}
let reducedMotion
function signalLights(c,time,view){
 reducedMotion??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 for(const [i,{x,y}] of beacons.entries()){
   const reach=385
   if(x<view.x-reach||x>view.x+view.w+reach||y<view.y-reach||y>view.y+view.h+reach)continue
   const angle=i*2.0944+(reducedMotion?.matches ? .58 : time*.37)
   c.save()
   c.translate(x,y);c.scale(1,2/3);c.rotate(angle)
   const shaft=c.createLinearGradient(0,0,reach,0)
   shaft.addColorStop(0,'#ffe5ac8b');shaft.addColorStop(.28,'#ffe5ac26')
   shaft.addColorStop(.82,'#ffd5940c');shaft.addColorStop(1,'#ffde8a00')
   c.fillStyle=shaft
   c.beginPath();c.moveTo(0,-3);c.lineTo(reach,-41);c.lineTo(reach,41);c.lineTo(0,3);c.fill()
   c.restore()
   c.save();c.globalAlpha=.71+.29*Math.sin(angle)
   glow(c,x,y,44,'#ffbe68');glow(c,x,y,16,'#fff6d1')
   rect(c,x-3,y-2,6,4,'#ffffda')
   c.restore()
 }
}
