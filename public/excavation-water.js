// Wet maps inherit their actual coastline. Masts stand on known piers,
// bearings fan out from the buoy itself, and only a raised road covers the
// through-channel. No ship, wall or wreck comes from the raw game state.
import {atmosphere,block,clamp,crew,glint,grad,ladder,line,lit,masonry,oval,path,pebbles,place,poly,rand,rect,road,scarp,spot,strata,truss,turn} from './excavation-tools.js'
import {aircraft} from './excavation-yard.js'
const {sin,cos,PI,abs,max}=Math
const steel='#657681',ink='#152231',amber='#ffc86e',foam='#cbe5df',deep='#0d1b2e'
function reflection(c,x,y,w,h,p=foam){
 for(let i=0;i<18;i++){
  const k=i/18
  rect(c,x+w*(sin(i*45)*.26-.22),y+h*k,w*(.16+abs(sin(i*8))*.32),.64+abs(cos(i*7)),p+(i<9?'5e':'32'))
 }
}
function buoy(c,x,y,active,tall=false){
 place(c,x,y,()=>{
  oval(c,3,3,25,10,'#0c263290','#7ebfc46e',1.1)
  oval(c,0,0,14,7,'#242a34')
  oval(c,0,-7,14,8,'#b55a31','#d1a36d',2)
  if(tall)truss(c,0,-13,0,-47,7,5,'#c28253')
  else block(c,-4,-8,10,6,14,'#edcb7f','#8b5742')
  const b=tall?-50:-25
  rect(c,-3,b,6,5,'#d8b580')
  if(active){lit(c,0,b,11);glint(c,0,4,33)}
 })
}
function palm(c,r,x,y,h){
 line(c,[x,y,x+h*.83,y+h*.23],'#31252171',h*.11)
 for(let i=0;i<7;i++)line(c,[x+h*.83,y+h*.23,x+h*(.81+.42*cos(i)),y+h*(.23+.24*sin(i))],'#27193562',2.6)
 line(c,[x,y,x+2,y-h*.82],'#3b332a',3.6)
 line(c,[x-1,y,x+1,y-h*.82],'#b29257',1.1)
 for(let j=0;j<12;j++){
  const a=j*turn/12,d=h*(.27+.33*r())
  const k=cos(a)*d,u=sin(a)*d*.64
  const v=y-h*.82
  poly(c,[x,v,x+k*.74-3,v+u*.78-6,x+k,v+u,x+k*.55+3,v+u*.5-2],j%2?'#465b2d':'#7a853b')
  line(c,[x,v,x+k*.67,v+u*.63-5,x+k,v+u],'#cfbc647e',1)
 }
}
// Cylinders have a sunlit shoulder and a darker downstage rim.
function drum(c,x,y,w,d,h,p='#9d7253'){
 rect(c,x-w,y-h,w*2,h,grad(c,x-w,0,x+w,0,'#2b3038',p,'#695044','#28202a'))
 oval(c,x,y,w,d,'#333339')
 rect(c,x-w,y-d,w*2,d,grad(c,x-w,0,x+w,0,'#2b3038',p,'#695044','#28202a'))
 oval(c,x,y-h,w,d,p,'#e7be84',1.6)
 oval(c,x,y-h,w*.68,d*.68,'#242732',ink,1.2)
}
function pylon(c,r,x,y,w,h){
 const l=x-w*.5
 poly(c,[l,y,l+20,y-h,l+w-16,y-h,l+w,y],'#845330')
 c.save();c.clip()
 masonry(c,r,l,y-h,w,h,'#b48153',9)
 rect(c,l,y-h,w,h,grad(c,l,0,l+w,0,'#ffdf9567','#ffce6b24','#47232f65'))
 c.restore()
 poly(c,[l+w,y,l+w-16,y-h,l+w-5,y-h-7,l+w+14,y-17],'#6b402e')
 block(c,l+6,y-h+12,w-4,22,12,'#ffc986','#9e6a3e')
 for(let i=0;i<3;i++)rect(c,l+11,y-h+12+i*4,w-24,2,'#ddad72')
 for(const d of [-1,1]){
  rect(c,x+24*d-4,y-h+27,7,6,'#3e2b2a')
  rect(c,x+26*d-1,y-78,2,68,'#664331')
 }
 // Worn sandstone relief. The draped counterweight in the recess is
 // carved from a single block, unlike the later chain above the gate.
 rect(c,x-20,y-96,40,96,'#64432d')
 rect(c,x-18,y-92,36,86,'#402e2b')
 poly(c,[x-13,y-13,x-15,y-44,x-10,y-65,x-14,y-72,x-9,y-85,x+7,y-85,x+11,y-73,x+8,y-66,x+15,y-43,x+11,y-12],grad(c,x-15,0,x+16,0,'#d8a561','#f0b874','#7f4d34','#583624'))
 for(const j of [-1,1])line(c,[x+j*11,y-58,x-j*5,y-44,x+j*6,y-40,x+j*6,y-17],'#996a43',4)
 oval(c,x-2,y-73,7,9,'#cd9153')
 line(c,[x-9,y-78,x+6,y-78],'#f2c87e',2)
 block(c,x-21,y,45,11,12,'#eabe84','#8d643d')
}
function lock(c){
 const r=rand(8712)
 spot(c,48,-29,286,185,'#dfae70bd')
 scarp(c,r,52,-52,190,126,strata.sand)
 scarp(c,r,-135,-88,173,84,strata.sand)
 spot(c,-17,17,225,119,'#36222bc8')
 // Shallow return channel joins the neighbouring towpath; its rim reads
 // as a trough, distinct from the free navigable water to the west.
 line(c,[-12,14,-36,60,-158,60],'#39282e',40)
 line(c,[-12,14,-36,60,-158,60],'#ba854b',34)
 line(c,[-12,14,-36,60,-158,60],'#185c61',22)
 for(let j=0;j<6;j++){
  const y=49+j*4
  reflection(c,-153,y,23,14,'#89bfbf')
  line(c,[-161+j*4,y-4,-160+j*4,y+7],j%2?steel:foam,2)
 }
 for(let j=0;j<3;j++)block(c,-162+j*3,38-j*12,323-j*6,35,16,'#e2b577','#785139')
 for(const d of [-1,1]){
  const u=95*d
  poly(c,[u-40,2,u+63,2,u+156,55,u+19,48],'#37212a81')
  pylon(c,r,u,2,101,d===1?156:137)
  truss(c,41*d,-4,41*d,-147,9,19,steel)
  ladder(c,41*d-1,-90,71)
  pebbles(c,r,u,30,57,16,26,.83,'#ba8e63')
 }
 for(let j=0;j<6;j++)rect(c,-33,j*21-132,66,20,'#372a28')
 rect(c,-33,-115,66,124,grad(c,-33,0,33,0,'#213339','#12848a','#79d1b8','#2c8893','#0b3f48'))
 for(let j=0;j<29;j++)rect(c,r()*64-32,-106+r()*37,r()*3,29+r()*44,'#b2ffea4f')
 truss(c,-47,-133,47,-133,14,14,steel)
 for(const d of [-1,1])drum(c,41*d,-134,8,5,12)
 for(let j=0;j<3;j++){
  const x=72+j*44
  for(let i=0;i<6;i++)block(c,x-23-i,63-i*6,46+2*i,7,6,'#d4a466','#86502e')
 }
 rect(c,-36,5,72,31,grad(c,0,5,0,35,'#e5f7d2','#64bab1','#286965'))
 rect(c,-114,-42,228,4,'#85502a50')
 for(let j=0;j<6;j++)palm(c,r,138+r()*80,r()*69-17,24+r()*23)
}
function shore(c){
 const r=rand(2616)
 for(let i=0;i<27;i++){
  const x=80+r()*228,y=r()*295-141
  spot(c,x,y,126,62,'#e8bb7d6c')
  if(i%4===0)palm(c,r,x,y,33+r()*21)
 }
 for(let j=0;j<9;j++){
  const x=8+12*sin(j*.66),y=j*34-139
  spot(c,x+34,y,67,84,'#677536ae')
  pebbles(c,r,x+9,y,24,19,13,.8,'#998154')
  palm(c,r,x+26,y,28+r()*34)
 }
 line(c,[57,-167,48,-62,38,23,45,162],'#64412e96',19)
 line(c,[54,-167,45,-62,35,23,42,162],'#eacd8e7c',7)
}
function runway(c){
 const r=rand(4421)
 spot(c,0,0,221,91,'#d6a769c1')
 for(let i=0;i<12;i++)block(c,-143+i*24,29,24,48,6+i*.8,'#7e786b','#393235')
 for(let d of [-1,1])line(c,[-138,d*16-11,136,d*16-14],'#d5b483',3)
 for(let i=0;i<7;i++)line(c,[42+i*12,-23,50+i*12,-13,42+i*12,-4],'#f3e0b89e',2.6)
 truss(c,-119,17,-119,-82,9,9)
 line(c,[-135,-51,116,-66,132,-14],ink,1.4)
 scarp(c,r,88,59,96,37,strata.sand)
}
export function egypt(g){
 const {plate,v,t,c,within}=g,a=v.landmarks,launched=v.state.gliderUntil>v.tick
 atmosphere(g,'#b6814423','#ffcf723d')
 plate('towpath',a[2],932,505,k=>place(k,0,0,shore,-1,1),1)
 plate('bank',{x:33.5,y:24.5},932,505,shore,1)
 plate('quay',a[1],424,274,k=>{
  const r=rand(218)
  spot(k,0,-10,197,119,'#d8ae69bb')
  for(let i=0;i<6;i++){
   const x=i*36-125
   drum(k,x,26,13,8,24+r()*48,'#bd8d52')
   pebbles(k,r,x,24,23,15,15,.82)
  }
  palm(k,r,102,41,43)
 })
 plate('lock',a[0],682,463,lock)
 plate('runway',a[3],503,251,runway)
 if(a[0].visible&&within(a[0],337))place(c,a[0].x*48,a[0].y*32,()=>{
  crew(c,55,21);crew(c,62,25)
  const y=launched?-111:-32
  for(let d of [-1,1]){
   line(c,[d*34,-131,d*34,y-7],ink,1.9)
   block(c,d*34-10,y+9,22,9,25,'#bea044','#814e2d')
   lit(c,d*45,-127,launched?5:14,launched?'#eb7a3a':'#ffc76d')
  }
  if(launched){
   rect(c,-29,-111,58,111,'#20232acc')
   for(let i=0;i<8;i++)rect(c,-29,-109+i*14,58,12,'#453c38')
   rect(c,-36,4,72,32,'#0c3843b7')
  }else for(let i=0;i<14;i++){
   rect(c,i*4-28,-98+(t*67+21*i)%83,1.5,20,'#dcffef83')
   oval(c,sin(31*i)*31,11+3*cos(t*2+i),5,3,'#e5ffe8aa')
  }
 })
 if(a[3].visible&&within(a[3],232))place(c,a[3].x*48,a[3].y*32,()=>{
  if(!launched)place(c,-43,-15,()=>aircraft(c,'glider',amber),1.4,.92)
  else for(let i=0;i<6;i++)lit(c,23*i-28,8,8)
 })
}
// Buildings continue beneath the Atlantic. Restrict the impression to the
// lee water; the road is exactly 3.4 × 7 navigable tiles above those roofs.
function drowned(c){
 const r=rand(8119)
 c.save()
 for(const d of [-1,1]){
  for(let j=0;j<4;j++){
   const x=d*(132+j*73),y=-24+sin(j)*21+6*r()
   spot(c,x,y,113,87,'#46959063')
   for(let k=-1;k<=1;k++){
    const v=y+43*k
    const w=12+17*r(),h=5+9*r()
    const a=[x-w,v-h,x+w,v-h-7,x+w+8,v+h,x-w+8,v+h+8]
    if(r()>.29)a.push(x-w,v-h)
    line(c,a,'#0524347c',7.7);line(c,a,'#87b4a854',3.7)
    if(r()>.51)line(c,[x,v-12,x+7,v+12],'#81ada05a',3)
    if(r()>.55)oval(c,x+w,v-h,5,4,'#67838364')
    spot(c,x,v,51,22,'#0c354888')
   }
   line(c,[x-47*d,-69,x-14*d,88],'#0c314462',14)
   line(c,[x-50*d,-69,x-17*d,88],'#86d2b347',2)
   for(let i=0;i<28;i++)rect(c,x+r()*74-37,r()*115-60,r()*23,.78,'#c2fff139')
  }
 }
 c.restore()
}
function seaTower(c,r,h,tall){
 const p='#536369'
 oval(c,2,14,47,19,'#071c2bb0')
 for(let i=0;i<3;i++)block(c,-34+i*4,16-i*9,73-i*8,24,12,'#899389',p)
 masonry(c,r,-22,-h,46,h-2,'#475562',7)
 for(let i=0;i<4;i++)rect(c,-18+11*i,-h,4,h-3,'#1929359a')
 poly(c,[24,-h,41,-h-9,44,-26,24,0],'#233342')
 block(c,-29,-h+10,62,16,12,'#899491','#263846')
 for(const d of [-1,1]){
  block(c,d*18-5,-h,12,9,tall?46:12+r()*23,'#768482','#394453')
  line(c,[d*18-4,-h,d*18-4,-h-26],'#e8c992',1.1)
 }
 if(tall){
  // The bell remains when the last roof goes under.
  block(c,-27,-h-38,56,20,11,'#91896e',p)
  line(c,[0,-h-44,0,-h-31],ink,2)
  poly(c,[-12,-h-11,-7,-h-19,-6,-h-30,5,-h-30,8,-h-19,12,-h-11],grad(c,-12,0,10,0,'#5b3b27','#e5af53','#70513b'))
  oval(c,0,-h-10,3,3,'#352518')
  for(let i=0;i<6;i++)block(c,-24+i*9,-h-55,9,9,4+r()*16)
 }
 line(c,[-38,12,-21,17,6,14,28,17,43,3],foam+'c0',2)
 reflection(c,0,21,61,70,'#617779')
}
function stoneRoad(c){
 const r=rand(5712)
 rect(c,-82,-112,164,224,'#4a5053')
 for(let j=0;j<14;j++){
  for(let i=0;i<6;i++){
   const x=-81+i*27,y=-111+j*16
   rect(c,x,y,26,15,r()>.67?'#7e8281':'#626968')
   rect(c,x,y,24,1.2,'#c7c0ae')
  }
 }
 for(const d of [-1,1]){
  rect(c,d*54,-112,2,224,'#f4c678')
  rect(c,d*23,-112,6,224,'#1827354e')
  for(let j=-3;j<=3;j++){
   block(c,d*74-7,j*34+5,15,16,10,'#95958a','#29373b')
   rect(c,d*74-4,j*34-13,8,4,'#bb8d58')
  }
 }
 c.setLineDash([12,14]);line(c,[0,-110,0,110],'#e9d39c',2);c.setLineDash([])
}
function capstan(c){
 for(let d of [-1,1]){
  const x=d*88
  block(c,x-24,11,55,36,14,'#59666e','#1d2936')
  drum(c,x,-16,17,8,13)
  for(let i=-1;i<=1;i++)line(c,[x+4*i,-28,x+4*i,24],ink,1.65)
 }
}
export function atlantic(g){
 const {c,v,plate,within,t}=g,a=v.landmarks,s=v.state,centre=a[2]
 atmosphere(g,'#052d3b35','#41788325')
 plate('roofs',centre,916,391,drowned)
 if(s.raised)plate('stone',centre,222,287,stoneRoad)
 for(const i of [0,1])plate('winch'+i,a[i],295,159,capstan)
 plate('towers',{x:40,y:29},651,500,k=>{
  const r=rand(184)
  place(k,-136,27,()=>seaTower(k,r,106,true))
  place(k,124,-39,()=>seaTower(k,r,78,false))
  place(k,181,-4,()=>seaTower(k,r,57,false),.8)
 })
 if(centre.visible&&within(centre,360))place(c,centre.x*48,centre.y*32,()=>{
  if(!s.raised)for(let j=0;j<4;j++){
   const y=j*34-61,x=sin(j+t)*42
   line(c,[x-47,y,x-14,y-2,x+3,y,x+63,y-3],'#d9fff593',1.4)
  }
  for(let d of [-1,1]){
   if(s.raised)for(let i=-3;i<=3;i++)lit(c,d*74,i*34-13,9)
   if(s.switchAt>v.tick)for(let j=-1;j<=1;j++)lit(c,d*85,j*52,13+2*sin(j+t*2),'#ff804c')
  }
  lit(c,-136,-151,12);glint(c,-136,-2,69)
 })
 for(let i=3;i<=4;i++)if(within(a[i]))buoy(c,a[i].x*48,a[i].y*32,a[i].visible)
}
// Two interlocking, incomplete sets of ceramic drums. The lower record is
// reflected through a rough sea; the upper one hangs on three winch lines.
function archive(c){
 const r=rand(6682)
 spot(c,0,50,215,91,'#09212fb7')
 oval(c,17,49,141,42,'#091d2aaa')
 for(let j=0;j<7;j++)reflection(c,35*j-95,31+r()*22,72,112,'#2f4b59')
 const beams=(x,y,h,w)=>{
  poly(c,[x-w*.5,y,x-w*.36,y-h,x+w*.44,y-h-13,x+w*.55,y],grad(c,x-w*.5,0,x+w*.5,0,'#081523','#446074','#16212a','#0d1725'))
  for(let j=0;j<5;j++)rect(c,x-w*.36+w*.17*j,y-h*.88,1,h*.75,j%2?ink:'#7b899382')
  rect(c,x-w*.24,y-h*.77,2,16,'#b75142')
 }
 for(let j=0;j<12;j++){
  const x=-101+j*18
  beams(x,-47,39+r()*109*(1-abs(x)/142),23+r()*20)
 }
 for(const d of [-1,1]){
  const x=121*d
  line(c,[x,-30,d*202,60],ink,3)
  line(c,[x,-31,d*202,59],'#cbb598',.7)
  drum(c,d*198,54,16,7,9,steel)
 }
 for(let j=0;j<3;j++){
  const y=-37-j*29
  drum(c,0,y,135-21*j,37-7*j,14,'#334c61')
  for(let k=0;k<21;k++){
   const a=PI*k/21,u=cos(a)*(126-j*21),v=y+sin(a)*(35-j*7)-11
   rect(c,u-3,v,5,5,k%3?'#a9714e':'#a1b1b3')
  }
 }
 for(let i=-2;i<=2;i++){
  if(i===0)continue
  beams(43*i,-76,59+r()*75,39)
 }
 for(const d of [-1,1]){
  beams(d*24,-103,138,27)
  line(c,[d*13,-215,d*13,-115],'#d4784f',1.5)
 }
 rect(c,-9,-218,18,120,grad(c,-9,0,9,0,'#572533','#d46543','#692438'))
 for(let j=0;j<23;j++)rect(c,-6,-213+5*j,j%3?12:7,1.4,'#ffc77a')
 for(let j=-4;j<=4;j++)line(c,[j*20,-38,j*13,3+23*cos(j*.8)],ink,3)
}
function bearing(c,a){
 // Heading is a coarse public ray. It has no endpoint, vessel position,
 // pursuit arc or interpolation against the current location of a player.
 place(c,a.x*48,a.y*32,()=>{
  c.scale(1,2/3);c.rotate(a.angle)
  poly(c,[0,0,501,-207,501,207],grad(c,0,0,501,0,'#f3ba6b56','#fcb4651a','#fcb46500'))
  c.setLineDash([9,9])
  for(const i of [-1,1])line(c,[0,0,472,i*195],'#efb4688c',1.7)
 })
}
export function japan(g){
 const {c,v,plate,t,within}=g,a=v.landmarks,s=v.state
 atmosphere(g,'#13162938','#24435e45')
 const active=s.bearings?.filter(o=>o.until>v.tick)??[]
 for(const b of active)if(within(b,530))bearing(c,b)
 plate('archive',a[0],566,556,archive,1.45)
 if(a[0].visible&&within(a[0],305))place(c,a[0].x*48,a[0].y*32,()=>{
  const r=56+7*sin(t*.86)
  spot(c,0,-118,r,138,'#fa4a317c')
  for(const j of [0,1,2]){
   const y=-44-j*29
   for(let i=-4;i<=4;i++){
    const x=i*(29-5*j),u=y+(1-i*i*.046)*(31-j*5)
    lit(c,x,u,active.length?13:7,'#ff6546')
   }
  }
  spot(c,0,54,64,146,'#ff5d3c64')
  glint(c,0,14,145,'#f86639');lit(c,0,-113,27,'#fc4f33')
  if(active.length)for(let j=0;j<9;j++)lit(c,0,-104-j*11,14,'#ff7544')
 })
 for(let i=1;i<3;i++)if(within(a[i]))buoy(c,a[i].x*48,a[i].y*32,a[i].visible,i===1)
}
// Opposing exponential horns. Their throats face the water, leaving a
// clean strip between the two capes for the pilot boat.
function cape(c,i){
 const r=rand(i*921+2)
 const sign=i?-1:1
 for(let j=0;j<2;j++)scarp(c,r,64+j*23-121,5+j*13,217,84-j*31,strata.basalt)
 spot(c,-8,25,174,57,'#142535a0')
 for(let j=0;j<3;j++)block(c,-63+8*j,29-16*j,124-j*16,36,18,'#889597','#354453')
 for(let j=0;j<5;j++)block(c,sign*34-23,39-j*6,49,7,5,'#c3cbca','#314353')
 for(const d of [-1,1])truss(c,34*d,-23,13*d,-103,12,11,steel)
 drum(c,0,-59,32,16,17,steel)
 const base=i?1:-1
 place(c,0,-108,()=>{
  poly(c,[-92,-12,-16,-15,17,-26,69,-51,69,51,17,26,-16,15,-92,12],
   grad(c,0,-51,0,51,'#121e25','#97a7a7','#43565e','#142532','#0d1822'))
  for(let j=0;j<6;j++){
   const x=j*22-73,w=13+max(0,x*.53)
   line(c,[x,-w,x-3,0,x,w],ink,5)
   line(c,[x,-w,x-3,0,x,w],'#a1a08c',1.3)
  }
  oval(c,69,0,25,52,grad(c,52,-27,86,35,'#4b3b2e','#151b20','#76533b'),'#b3966e',3)
  oval(c,72,0,11,25,'#121c25','#b68546',1.5)
  rect(c,-106,-8,19,16,'#8c6a4c')
  for(let j=-3;j<=3;j++)line(c,[-91,j*2,0,j*2.5,44,j*6,67,j*10],'#bdb09577',.9)
  oval(c,69,0,22,49,null,'#c6a46d',1.2)
 },-base,1)
 ladder(c,53,-39,56)
 const x=sign*96
 block(c,x-22,25,47,25,14,'#566779','#2d3540')
 drum(c,x,4,15,7,15)
}
export function norway(g){
 const {c,v,t,plate,within}=g,a=v.landmarks,s=v.state
 atmosphere(g,'#061f3049','#28576b2f')
 // Bearings follow Liv's current public departure. The headlands stay
 // in the east while the relayed lights move out to the other approaches.
 const [start,guide,end]=v.route
 if(s.linked&&within(guide,354)){
  for(const point of [start,end]){
   const dx=48*(point.x-guide.x),dy=32*(point.y-guide.y),h=Math.hypot(dx,dy)
   place(c,guide.x*48,guide.y*32,()=>{
    c.rotate(Math.atan2(dy,dx))
    const r=h/5
    for(let j=0;j<5;j++)spot(c,(j+.25)*r,12*sin(j+t*.37),r*1.6,38,'#28ffc031')
    for(const d of [-1,1]){
     line(c,[0,13*d,h*.94,13*d],'#74efc089',1.7)
     for(let j=0;j<5;j++)lit(c,(j+.33)*r,d*15,9,'#96f7d2')
    }
   })
  }
 }
 for(const i of [1,0]){
  const m=a[i],d=i?-1:1
  const rock={x:m.x+(i?1.64:-.74),y:m.y+(i?-.5:1.94)}
  plate('horn'+i,rock,552,389,k=>cape(k,i))
  if(m.visible&&within(rock,248))place(c,rock.x*48,rock.y*32,()=>{
   crew(c,-13,7)
   lit(c,d*69,-108,s.linked?42:8,s.linked?'#ffdb79':'#ffad56')
   const x=d*96
   line(c,[x,-11,x+10*cos(t),-11+5*sin(t)],amber,2)
  })
 }
 for(let i=2;i<4;i++)if(within(a[i]))buoy(c,a[i].x*48,a[i].y*32,a[i].visible)
}
