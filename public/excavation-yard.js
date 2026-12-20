// Survey sites A and B are stratigraphic cuts. Only their buried hardware
// changes during an activation. The surface disturbance stays in memory.
import {block,crew,glint,grad,ladder,line,lit,masonry,oval,pebbles,place,poly,rand,rect,spot,strata,truss,turn} from './excavation-tools.js'
const {sin,cos,abs,atan2,PI}=Math
const dark='#171c28',alloy='#6e797c',cream='#e9d8b5',rust='#ac5c39'
function footing(c,r,p){
 // Wheel ruts curve into a ramp; piles are outside the work floor.
 for(let j=0;j<3;j++){
  const x=j===1?63:-48-j*15,y=j===0?-44:j===1?31:-23
  spot(c,x,y,66,32,p[1]+'a6')
  pebbles(c,r,x,y,48,23,47,1.27,p[2])
 }
 for(let d of [-1,1]){
  const a=[-119,71+4*d,-91,66+5*d,-58,51+6*d,-34,31+6*d]
  line(c,a,'#392e2b96',5)
  c.setLineDash([1.2,2.5]);line(c,a,'#bd9d6d98',4);c.setLineDash([])
 }
 const face=[-84,-24,-32,-60,49,-54,88,-12,56,40,9,54,-60,39]
 poly(c,face,p[1]);line(c,[...face,-84,-24],p[3]+'a3',4)
 for(let i=0;i<4;i++){
  const k=1-.109*i,cut=face.map((a,j)=>a*k+(j%2?3*i:0))
  poly(c,cut,i<3?p[2-i%2]:p[0])
  line(c,[...cut,cut[0],cut[1]],i===3?'#12121f':p[3],3.2)
  if(i===3)break
  const span=9.8-i,step=6-i
  for(let j=0;j<30;j++){
   const x=58*k-r()*117*k,y=sin(x/76)*3
   rect(c,x,y-35*k-4+5*i,span,step,p[j%3+1]+'61')
  }
 }
 // Backfilled routes and a line of dressed stone beneath a broken edge.
 masonry(c,r,-48,-36,103,21,p[2],4)
 masonry(c,r,34,-13,25,26,p[1],5)
 poly(c,[-69,33,-40,9,-19,22,-51,43],p[3])
 for(let i=0;i<6;i++)line(c,[-61+i*4,32-i*3,-50+i*4,37-i*3],p[0]+'8d',1.5)
 ladder(c,-46,-41,36)
 for(let j=0;j<5;j++)block(c,13*j-2,43-j*2,12,9,6+j%3,p[3],p[1],p[2])
 pebbles(c,r,-2,45,33,8,14,.84,p[3])
 spot(c,0,6,53,25,'#050817db')
}
function gate(c,r,p){
 footing(c,r,p)
 // The splayed lintel is missing a corner. Traces of an older finish
 // remain in four rebates and the bottom of the back wall.
 poly(c,[-38,20,-23,-22,53,-7,72,34,15,39],'#13111b74')
 for(const d of [-1,1]){
  const u=d*27
  block(c,u-12,21,25,19,11,p[2],p[0])
  poly(c,[u-9,10,u-5,-45,u+6,-45,u+11,10],grad(c,u-9,0,u+11,0,p[4],p[2],p[1],p[0]))
  for(let j=0;j<7;j++)rect(c,u-5,j*7-40,11,1,p[0])
  rect(c,u-d*4-1,-35,1.8,44,'#d1b677')
  rect(c,u-4,-31,1.5,30,'#2b252a')
 }
 block(c,-38,-40,79,14,10,p[3],p[1])
 block(c,-31,-54,56,7,5,p[4],p[2])
 for(let i=0;i<9;i++)rect(c,-31+7*i,-48,3.5,6,i%3?'#987347':cream)
 block(c,-14,17,30,15,10,'#729394','#1e353c')
 rect(c,-8,-3,16,6,'#181924')
}
function observatory(c,r,p){
 footing(c,r,p)
 const x=-7,y=-13
 // Radial fracture. Three missing slabs expose a toothed inner wheel.
 for(let i=0;i<21;i++){
  if(i>4&&i<8)continue
  const a=i*turn/21,b=a+turn/21-.02
  const xy=(q,k,z=0)=>[x+cos(q)*k,y+sin(q)*k*.83+z]
  const ring=[...xy(a,24),...xy(a,38),...xy(b,38),...xy(b,24)]
  poly(c,ring.map((v,k)=>k%2?v+7:v),'#181c25')
  poly(c,ring,p[i%4?2:3]);line(c,[...xy(a,38),...xy(b,38)],p[4],1.38)
  if(i%4===0)line(c,[...xy(a,33),...xy(a,26)],'#f4c663',2)
 }
 for(let j=0;j<19;j++){
  const a=j*turn/19
  line(c,[x+cos(a)*15,y+sin(a)*12,x+cos(a)*22,y+sin(a)*18],j%2?'#665448':'#b78d56',4.1)
 }
 oval(c,x,y,15,12,'#25272b','#e8b776',2)
 oval(c,x,y,7,6,'#0b1721','#737065',1.5)
 for(const [u,w] of [[-51,-7],[32,12]]){
  block(c,u,w,15,13,22,p[3],p[1])
  rect(c,u+3,w-19,4,13,'#d6ab73')
 }
}
function siteArt(c,i,seed,p){
 const r=rand(seed)
 spot(c,6,4,135,80,'#140f1cbd')
 ;(i===0?gate:observatory)(c,r,p)
 const x=77
 block(c,x-14,0,34,19,11,'#8b7a60')
 truss(c,x,-12,x+2,-59,6,7,'#b99758')
 truss(c,x+21,-45,x-32,-49,5,9)
 line(c,[x+19,-45,x+1,-65,x-31,-51,x-31,-22],dark,1.45)
 block(c,x-36,-16,9,7,6,'#9a8651','#c27347')
 for(const j of [-1,1])block(c,x+16*j,-13,12,8,6,'#8b674a')
}
const soil=[strata.river,strata.basalt,strata.sand,strata.basalt,strata.snow,strata.red,strata.snow,strata.basalt,strata.basalt,strata.river,strata.basalt]
const climate=[strata.river,strata.sand,strata.ice,strata.snow,strata.red,strata.basalt,strata.basalt,strata.basalt,strata.snow,strata.ice]
export function fieldCuts({plate,c,b,within,t,v}){
 if(!b.arsenal||!b.s.sites)return
 const {s,p}=b
 for(const [i,q] of s.sites.entries()){
  if((b.shroud&&!(q.seen&(1<<p)))||!within(q,173))continue
  const bed=climate[v?.theatre]??soil[s.map]??strata.basalt
  plate('field'+i,q,318,196,g=>siteArt(g,i,5513+197*i+s.map,bed),1.72)
  if(b.shroud&&!b.canInspect(q))continue
  const w=s.windows.find(o=>o.end>s.tick&&o.sites.includes(i))
  const active=w&&s.tick>=w.start,hue=w?b.col(w.p):'#f0b45f'
  const r=(active?19:w?10:5)+sin(t*1.47)*1.4
  place(c,q.x*48,q.y*32,()=>{
   crew(c,-48,31)
   if(i===0){
    lit(c,0,0,r,hue)
    if(w)for(const k of [-1,1])line(c,[20*k,5,20*k,-39,0,-39],hue,2.6)
   }else{
    lit(c,-7,-14,r,hue)
    if(w)for(let i=0;i<3;i++){
     const a=i*turn/3+t*.5
     line(c,[-7+cos(a)*8,-13+sin(a)*7,-7+cos(a)*22,-13+sin(a)*18],hue,2)
    }
   }
   if(active)spot(c,0,-5,65,57,hue+'77')
  })
 }
}
function rig(c,type,color){
 const tractor=type==='tractor'||type==='plough',shop=type==='workshop',w=shop?35:24
 rect(c,-w,-14,2*w,28,'#111620')
 for(const side of [-1,1]){
  const u=side*15
  if(tractor){
   rect(c,-24,u-3,44,7,'#292a2b')
   for(let i=0;i<10;i++)rect(c,-23+4.35*i,u-3,1.7,6,alloy)
  }else for(const i of [-w+5,-w+14,w-8]){
   rect(c,i-3,u-3,7,6,'#11151c')
   rect(c,i-2,u-3,4,2,'#5c5752')
  }
 }
 rect(c,-w,-12,w*2,24,tractor?'#be6236':alloy)
 rect(c,w-15,-15,15,30,'#382c29')
 rect(c,w-15,-14,13,28,tractor?'#ff923a':cream)
 rect(c,w-7,-11,5,22,'#182836')
 rect(c,w-5,-10,1.5,20,'#b2e4ed')
 rect(c,w-16,-12,4,24,color)
 for(const y of [-12,10])rect(c,w-2,y,3,3,'#fff3bb')
 if(type==='plough'){
  poly(c,[w,0,w+6,-19,w+12,-19,w+16,19,w+8,19],'#d1783c')
  line(c,[w+12,-19,w+16,19],cream,2.4)
 }
 rect(c,-w,-13,w*2-18,26,shop?'#303d44':'#716653')
 if(shop){
  poly(c,[-33,-13,6,-13,14,-7,14,7,6,13,-33,13],rust)
  rect(c,-26,-11,29,22,'#b39c70');rect(c,-22,-9,14,18,'#4b4e4b')
  for(let i=0;i<3;i++)rect(c,-21,-7+i*5,9,3,dark)
  oval(c,5,0,7,5,'#597c7c','#e1be7a')
  poly(c,[2,0,-4,-4,-4,4],cream);oval(c,6,0,1,1,dark)
 }else for(let i=0;i<4;i++){
  rect(c,-22+i*7,-12,6,24,i===0?color:'#b89966')
  rect(c,-21+i*7,-9,1,18,'#ecd091')
 }
}
function vessel(c,type,color){
 const barge=type==='barge',pilot=type==='pilot'
 for(const k of [-1,1]){
  line(c,[25,5*k,3,17*k,-27,20*k,-42,26*k],'#a4eee69b',2.1)
  line(c,[20,8*k,4,14*k,-24,14*k,-47,19*k],'#fffbe2a9',1.2)
 }
 const hull=[-31,-13,14,-13,26,-7,33,0,26,7,14,13,-31,13]
 poly(c,hull,'#182333')
 line(c,[...hull,-31,-13],barge?rust:cream,2.4)
 rect(c,-27,-10,42,20,'#626966')
 if(pilot)rect(c,-8,-11,21,22,'#c76435')
 else for(let i=0;i<3;i++){
  rect(c,-13+i*10,-10,8,20,i%2?rust:'#ad9366')
  rect(c,-12+i*10,-9,1,18,cream)
 }
 rect(c,-26,-9,12,18,cream);rect(c,-18,-7,3,14,'#24434b')
 rect(c,-30,-10,4,20,color)
 oval(c,22,0,3,3,color)
}
export function aircraft(c,type,color){
 const glider=type==='glider'
 poly(c,glider?[-7,-4,6,-48,10,-48,8,-4,8,4,10,48,6,48,-7,4]:
  [-20,-6,-16,-28,-10,-30,12,-7,12,7,-10,30,-16,28,-20,6],cream)
 poly(c,[-24,-4,14,-6,27,0,14,6,-24,4],glider?'#be7134':'#73848b')
 poly(c,[-22,-2,15,-4,27,0,-22,1],cream)
 rect(c,11,-3,6,6,'#162535')
 poly(c,[-20,-2,-27,-12,-21,-11,-13,-2,-13,2,-21,11,-27,12,-20,2],color)
 if(!glider)for(const y of [-14,14]){
  rect(c,-14,y-3,16,6,dark)
  rect(c,-11,y-2,10,4,color)
 }
}
export function cargo({v,c,b,within}){
 for(const a of v?.cargo??[]){
  if(!within(a,95))continue
  const color=a.p>=0?b.col(a.p):'#ffc96e'
  const {type,to,from}=a,air=['glider','flight','drone'].includes(type)
  place(c,a.x*48,a.y*32,()=>{
   spot(c,air?12:4,air?8:4,40,20,air?'#0a10197a':'#0a1118db')
   if(type==='skip'){
    const sag=(a.x-27)*48%200
    const lineY=-74+15*(1-abs(1-sag/100))
    truss(c,0,lineY,0,-13,6,7);oval(c,0,lineY,6,6,dark,'#be9352',1.5);block(c,-22,7,46,16,19,'#bc8956','#58362b')
    rect(c,-18,-11,34,4,color)
    for(let i=-2;i<=2;i++)oval(c,i*7,-19-abs(cos(i))*3,7,5,'#302b2d')
    return
   }
   if(v.theatre===9&&v.state.towing&&v.state.heat>0){
    spot(c,-18,0,105,58,'#ffaf537d')
    line(c,[-24,0,-42,0],dark,3)
    block(c,-64,6,28,15,16,'#d8994f','#984527')
    lit(c,-54,-4,12)
   }
   c.translate(0,air?-32:-4)
   c.scale(1,.71)
   c.rotate(from&&to?atan2(to.y-from.y,to.x-from.x):0)
   if(air){
    if(type==='drone')c.scale(.48,.48)
    aircraft(c,type,color)
   }else if(['barge','pilot','ferry'].includes(type))vessel(c,type,color)
   else{
    rig(c,type,color)
    // The lit windscreen travels with the cab. A towed heater has its
    // own lamp and trailer behind the tractor.
    if(type==='tractor'&&a.warm>0){
     spot(c,19,0,9+a.warm*.08,19,'#ffb74086')
     for(const y of [-9,1])rect(c,17.5,y,4,8,'#ffdc85')
    }
   }
  })
 }
}
