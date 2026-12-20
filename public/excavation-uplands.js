// Three distinct ice conditions. Blue, striated glacier over the flight
// line; windblown slate at the pass; a white shelf split by a dark spine.
import {atmosphere,block,clamp,crew,glint,grad,ladder,line,lit,masonry,oval,path,pebbles,place,poly,rand,rect,road,scarp,spot,strata,truss,turn} from './excavation-tools.js'
const {sin,cos,abs,min,max,PI}=Math
const navy='#192839',snow='#dcecee',amber='#ffb666',steel='#627781'
function grade(g,pamir=false){
 const {b,c}=g
 const {cam:{x,y,z},w,h}=b
 // Replace the warm geology of the underlay, preserving the old service
 // roads and silhouette of each collision outcrop. Fallback tint is cool.
 c.save();c.globalCompositeOperation='color'
 if(c.globalCompositeOperation==='color')rect(c,x*48-w/2/z-30,y*32-h/2/z-30,w/z+60,h/z+60,pamir?'#6b83a0f7':'#87aabdf5')
 c.restore()
 atmosphere(g,pamir?'#13254342':'#7ca9c164',pamir?'#bccddb61':'#ddecf58f')
}
// Jagged ice overhangs. Three oblique facets per prism, with internal
// hairlines suspended below the highlight on the cap.
function seracs(c,r,x,y,w,h,p=strata.ice){
 spot(c,x+w*.56,y+3,w*.8,h*.58,'#0a1c35b6')
 // Accumulation at the toe joins blue fissures into an ice shelf.
 spot(c,x+w*.5,y-3,w*.76,h*.49,'#d2eff9bc')
 const n=w/14|0
 const bed=[x,y+4]
 for(let i=0;i<n;i++){
  const m=x+i*w/n,v=y-h*sqrtRidge(i/n)*(.16+r()*.22)
  bed.push(m-3,v+5,m+8,v)
 }
 bed.push(x+w+7,y+9)
 poly(c,bed,grad(c,0,y-h*.34,0,y+6,p[4],p[2],p[0]))

 for(let i=0;i<n;i++){
  const f=i/n,d=h*(.42+.55*sqrtRidge(f))*(.39+r()*.67)
  const a=x+f*w,b=y+(r()-.5)*h*.18,v=15+r()*26
  const k=d*(r()-.8)*.76,u=a+k,l=b-d
  poly(c,[a,b,u,l,u+v*.45,l+10,a+v*.62,b+2],grad(c,u,l,a,b,p[3],p[2],p[1]))
  poly(c,[a+v*.62,b+2,u+v*.45,l+10,u+v,l+2,a+v,b-6],grad(c,u,l,a,b,p[2],p[1],p[0]))
  const m=r()*13
  poly(c,[u,l,u+v*.63,l-4-m,u+v,l+2,u+v*.45,l+10],p[4])
  poly(c,[a,b,u,l,u+v*.29,l+9,a+v*.27,b+2],p[4]+'53')
  line(c,[u+v*.49,l+8,a+v*.34-k*.45,l+d*.48,a+v*.75,b],p[1]+'85',.98)
  line(c,[a+v*.14,b-9,a+v*.14-k*.06,b-17,a+v*.31,b-23],p[4]+'b2',1.3)
  line(c,[u,l+1,u+v*.45,l+10,a+v*.62,b+2],p[4]+'94',1.15)
  line(c,[a+v*.21,b-2,u+v*.29-k*.33,l+d*.38,u+v*.27,l+8],p[4]+'85',.68)
  if(i%2)line(c,[a,b,u,l],p[0]+'81',1.1)
 }
 for(let j=0;j<n*2;j++){
  const a=x+r()*w,b=y+(r()-.5)*h*.17,v=6+r()*23,z=r()*h*.18
  poly(c,[a-v,b,a-v*.3,b-z,a+v*.42,b-z*.76,a+v,b+2],p[j%2?2:3])
  line(c,[a-v,b,a-v*.3,b-z,a+v*.42,b-z*.76],p[4],2.5)
 }
 spot(c,x+w*.44,y+13,w*.62,23,'#d3ebf5ac')
 pebbles(c,r,x+w*.5,y+8,w*.57,h*.12,n*2,1.2,p[3])
}
const sqrtRidge=f=>Math.sqrt(max(0,sin(f*PI)))
function shoulder(c,offset=0){
 const r=rand(601+offset)
 spot(c,0,24,275,127,'#e4eff4b4')
 const ridge=[-199,-146,-61,30,117,177].map((x,i)=>[x,16+(i%2)*21,60+r()*99])
 for(const [x,y,h] of ridge){
  const d=(1-abs(x)/290)*h
  scarp(c,r,x-96,y,136,d,strata.snow)
 }
 for(let i=0;i<6;i++){
  const x=r()*331-165,y=r()*34+44
  spot(c,x,y,114,33,'#cedde4a9')
  line(c,[x-55,y-2,x-19,y-6,x+8,y-4,x+42,y-9],'#e5f3f48d',1.4)
 }
}
function flags(c,x,y,u,v,n){
 const dx=(u-x)/n,dy=(v-y)/n,a=[]
 for(let i=0;i<=n;i++){
  const b=y+dy*i+sin(PI*i/n)*8,d=x+dx*i
  a.push(d,b)
  if(i<n)poly(c,[d,b,d+dx*.88,b+dy*.8,d+dx*.58+3,b+9,d+dx*.35,b+10],['#ce6947','#eef2df','#cda557','#41858d','#516494'][i%5])
 }
 line(c,a,'#212735',1.35)
}
function watch(c){
 const r=rand(4122)
 shoulder(c)
 for(let i=0;i<3;i++){
  const y=21-i*19,x=-84+i*21
  masonry(c,r,x,y-30,171-i*42,29,'#787368',6)
  rect(c,x-2,y-32,175-i*42,4,snow)
 }
 for(let i=0;i<8;i++)block(c,-46+i,36-i*6,34,6,5,'#d3dddd','#5a5d5e')
 // A compact white rescue station set into older terraced courses.
 for(const [x,y,w,h] of [[57,-24,55,41],[-63,-3,66,39],[4,-37,76,79]]){
  const a=x-w/2,b=y-h
  poly(c,[a,y,x+w,y+14,x+w+48,y-16,x+21,y-44],navy+'83')
  poly(c,[a,y,a+6,b,x+w/2-6,b,x+w/2,y],grad(c,a,0,x+w/2,0,'#f7f1e1','#c4b9a2','#8f897b'))
  for(let j=0;j<h-17;j+=16){
   rect(c,a+7,b+3+j,w-14,12,j?'#8b4230':'#5c2b2a')
   for(let k=0;k<4;k++)rect(c,a+11+k*(w-21)/4,b+5+j,5,7,'#1d2631')
  }
  const roof=(cy,m)=>{
   poly(c,[x-m-4,cy-4,x-m*.49,cy-18,x+m*.51,cy-18,x+m+4,cy-4,x+m*.79,cy+6,x-m*.78,cy+6],'#622d2b')
   poly(c,[x-m-4,cy-4,x-m*.44,cy-20,x+m*.44,cy-20,x+m+4,cy-4,x+m*.67,cy,x-m*.67,cy],'#735132')
   line(c,[x-m,cy-5,x-m*.44,cy-20,x+m*.44,cy-20,x+m,cy-5],'#fff6eb',2.7)
   line(c,[x-m-4,cy-4,x-m*.67,cy,x+m*.67,cy,x+m+4,cy-4],'#e0a854',3)
   for(let k=-6;k<=6;k++)line(c,[x+k*m*.072,cy-18,x+k*m*.134,cy-2],'#c9ae72',.9)
  }
  roof(b,w*.65)
  if(h>48){roof(b-17,w*.39);line(c,[x,b-55,x,b-37],amber,2.8);oval(c,x,b-58,3,4,amber)}
 }
 flags(c,-118,-22,-3,-65,13);flags(c,8,-68,109,-23,11)
}
function pad(c,i){
 const r=rand(13+i*89)
 spot(c,0,0,160,90,'#f3f5f776')
 for(let d of [-1,1])pebbles(c,r,d*85,-2,33,49,27,.92,'#aebfcc')
 const a=[-98,-34,-70,-57,65,-57,97,-33,97,34,64,57,-72,57,-98,33]
 poly(c,a,'#3d4951')
 line(c,[...a,-98,-34],'#c8c4b7',4)
 for(let j=-4;j<=4;j++)rect(c,j*17,-55,.9,110,'#1d2d38')
 oval(c,0,0,60,40,'#3b434d','#dfdbcb',3)
 for(const d of [-1,1]){
  rect(c,d*17-4,-21,8,42,'#dedcc7')
  for(const u of [-1,1])block(c,d*79-6,u*35,13,9,7,amber,'#8c4931')
 }
 rect(c,-19,-3,38,6,'#dedcc7')
 const d=i===4?-1:1
 truss(c,102*d,-19,102*d,-72,7,9,cream)
 block(c,102*d-13,-9,30,14,13,'#cca764','#9a4e36')
 flags(c,102*d,-71,60*d,-45,5)
 for(let i=0;i<3;i++)rect(c,101*d-6,-68+i*6,11,3,'#e85932')
}
const cream='#e5cf93'
function glacier(c){
 const r=rand(9131)
 spot(c,0,2,379,218,'#e7f8faac')
 const face=[-251,24,-214,-91,-105,-130,99,-124,223,-94,264,2,213,104,111,134,-132,120,-185,92]
 poly(c,face,grad(c,-212,-90,49,137,'#63b6c7','#247787','#164860','#123956','#0a5973'))
 c.save();c.clip()
 for(let i=0;i<56;i++)spot(c,r()*501-238,r()*287-144,r()*100+39,9+r()*51,i%2?'#c0f3f04f':'#12274363')
 for(let i=0;i<87;i++){
  const x=r()*536-268,y=r()*214-120
  line(c,[x,y,x+r()*20,y-12,x+r()*38,y-19,x+r()*50,y-38],i%3?'#cdf5f551':'#1388ac6e',.5+r()*1.6)
 }
 c.restore()
 seracs(c,r,-257,-84,461,125)
 seracs(c,r,-286,52,94,108)
 seracs(c,r,170,7,75,163)
 seracs(c,r,-209,133,306,46)
 seracs(c,r,144,118,84,57)
 for(let i=0;i<4;i++){
  spot(c,120*i-188,133,96,23,'#daeaf0c0')
  pebbles(c,r,125*i-184,125,53,16,19,1.68,'#99c9da')
 }
}
function trace(c,resolved){
 for(let i=0;i<12;i++){
  const x=-141+(i%4)*86+(i/4|0)*12,y=-46+(i/4|0)*48
  if(!resolved){line(c,[x-8,y+4,x+6,y-3],'#b3edf0b7',3);continue}
  place(c,x,y,()=>{
   c.rotate(-.47)
   poly(c,[-27,-6,-21,-26,-14,-27,27,0,-14,27,-21,26,-27,6],'#0c2739')
   poly(c,[-19,-4,-18,-23,15,-4,28,0,15,4,-18,23,-19,4],grad(c,0,-20,0,19,'#e0f2dd','#83c5ce','#47819c'))
   line(c,[-14,-18,15,-2,-14,17],'#bfe5e4',1.6)
   rect(c,-21,-5,34,10,'#74b5b8');oval(c,8,0,7,4,'#10344d')
   for(let k of [-9,9])rect(c,-24,k-3,14,6,'#205572')
   rect(c,-19,-1,18,2,'#d4eee1')
  },.94,.71)
 }
 if(!resolved)return
 // Slanted ice fractures cross the aircraft so the apparent depth survives
 // a high-contrast sweep, without adding an aircraft to the game world.
 const r=rand(933)
 spot(c,0,0,206,92,'#6cb4c563')
 for(let j=0;j<27;j++)spot(c,r()*320-160,r()*134-67,32+r()*54,8+r()*19,j%3?'#2659885e':'#98c5e07d')
 for(let i=0;i<65;i++){
  const x=r()*303-151,y=r()*144-71
  line(c,[x-23,y+21,x-9,y+11,x-5,y,x+34,y-21],i%3?'#679fbc85':'#caeef7a5',r()*2)
 }
}
export function bhutan(g){
 const {v,c,plate,t,within}=g,a=v.landmarks
 grade(g)
 plate('bend',{x:36,y:33},1380,806,k=>{
  road(k,[-576,352,-200,256,144,-96,576,-224],47,'#efd9a7')
  place(k,209,-178,watch,.81);place(k,-290,63,()=>shoulder(k,27),.84)
  for(const d of [-1,1])for(let i=0;i<4;i++){
   const x=290*d+i*42,y=130+i*38
   line(k,[x,y,x+19,y-6,x+49,y-5,x+74,y-13],'#c7dde3ab',1.5)
  }
 },1)
 plate('slope',a[3],790,542,glacier)
 if(a[3].visible&&within(a[3],405)){
  const resolved=v.findings.some(f=>f.id==='bhutan.sweep'||f.id==='bhutan.parallax')
  plate('trace'+resolved,a[3],470,268,k=>trace(k,resolved))
  if(resolved)place(c,a[3].x*48,a[3].y*32,()=>{
   lit(c,43,2,13+4*sin(t*1.8),'#f2bc79')
   if(!(v.state.sweepUntil>v.tick||v.state.parallax))return
   const x=sin(t*.71)*134
   line(c,[x-73,76,x+62,-68],'#c5f6ff89',2)
  })
 }
 for(const i of [0,2,4]){
  const m=a[i]
  plate('pad'+i,m,315,221,k=>pad(k,i))
  if(m.visible&&within(m)){
   place(c,m.x*48,m.y*32,()=>{
    crew(c,-76,17)
    const saved=i===4&&v.state.pad==='reserve'||i===0&&v.state.pad==='guard'
    for(let d of [-1,1])for(let u of [-1,1])lit(c,d*79,u*35-8,saved?13:6,saved?'#8ce8eb':'#f6b574')
    if(saved)for(let j=-3;j<=3;j++)lit(c,j*17,43,7)
   })
  }
 }
 if(a[1].visible&&within(a[1],260)){
  const x=a[1].x*48+65,y=a[1].y*32-82
  for(let i=0;i<2;i++)lit(c,x+i*19,y-50,7+4*sin(t*(i?3.15:3.08)))
 }
}
function gallery(c){
 const r=rand(923)
 spot(c,0,-42,243,143,'#122235b3')
 for(const d of [-1,1]){
  scarp(c,r,d*135-108,-48,217,109,strata.snow)
  for(let i=-1;i<=1;i++)block(c,d*135+i*38-17,-13,35,52,38,'#9fb5c1','#344459')
 }
 rect(c,-128,-36,256,61,'#122131a6')
 for(let j=0;j<8;j++){
  const x=(j-3.5)*31
  block(c,x-9,47,18,21,37,steel,navy)
  rect(c,x-5,10,4,33,'#74838d')
  rect(c,x-5,31,8,4,'#c79653')
  poly(c,[x-11,-76,x+9,-76,x+8,10,x-10,10],grad(c,0,-76,0,10,steel,navy))
 }
 rect(c,-134,-80,268,55,grad(c,0,-80,0,-25,'#dce8ec','#8ea8b9','#344c63'))
 truss(c,-134,-28,134,-28,14,28,'#78838a')
 for(let i=-4;i<=4;i++)line(c,[i*31,-80,i*31,-33],'#16233994',2.1)
 for(let i=0;i<66;i++)rect(c,r()*250-125,r()*44-78,r()*19,1.4,'#f4f9fc6b')
 for(const d of [-1,1]){
  block(c,d*127-8,31,16,15,56,'#9eabaf','#3f4e58')
  for(let i=0;i<5;i++)rect(c,d*127-7,i*11-24,11,6,amber)
  ladder(c,d*127+4,-26,58)
 }
}
function citadel(c){
 const r=rand(1183)
 spot(c,5,16,364,153,'#132139ca')
 for(let i=0;i<4;i++){
  const k=-2+i*4
  oval(c,0,k,267-i*23,115-i*11,'#192937','#8196a8',3)
  oval(c,0,k-13,266-i*23,111-i*11,'#2d4052','#afc8d3',1.3)
 }
 oval(c,0,-18,172,76,grad(c,0,-72,0,48,'#0c1324','#203547','#3c4d5d'))
 for(let j=0;j<3;j++)oval(c,0,-18,52+j*41,21+j*15,null,'#ad947957',1.45)
 for(let j=0;j<16;j++){
  const a=turn*j/16
  line(c,[41*cos(a),-18+19*sin(a),127*cos(a),-18+55*sin(a)],'#afc5ce55',1.45)
 }
 for(let i=0;i<28;i++){
  const a=i*turn/28
  const p=(f,k,y)=>[cos(f)*k,sin(f)*k*.42+y]
  if(i===6||i===7)continue
  const u=a+.211
  poly(c,[...p(a,254,-41),...p(u,254,-41),...p(u,269,6),...p(a,269,6)],grad(c,0,sin(a)*107-43,0,sin(a)*107+12,'#50657b','#122133'))
  poly(c,[...p(a,194,-38),...p(u,194,-38),...p(u,254,-41),...p(a,254,-41)],i%2?'#738797':'#94a5b3')
  line(c,[...p(a,252,-42),...p(u,252,-42)],'#d9e6ec',2.5)
  line(c,[...p(a,253,-40),...p(a,269,6)],'#8994a7',1.45)
  if(i%3===0)block(c,cos(a)*237-11,sin(a)*104-31,23,17,12,'#a9c0c6',navy)
 }
 for(const side of [-1,1]){
  const x=side*195
  masonry(c,r,x-45,-53,90,72,'#334454')
  block(c,x-51,-37,102,61,14,'#838e93','#202c39')
  oval(c,x,-64,37,23,navy,'#c4ac80',2)
  for(let i=0;i<4;i++)rect(c,x-29+i*18,-24,6,31,'#0d1829')
  for(let i=0;i<9;i++)rect(c,x-34+i*8,-29,4,3,'#bfa988')
  for(let j=0;j<12;j++)block(c,side*33-21,sin(j*.05)*5+119-j*4,42,4,4,'#8597a5','#24374a')
  pebbles(c,r,x+side*42,49,56,20,36,1.22,steel)
 }
}
function gun(c,active){
 const y=active?-18:-36
 poly(c,[0,1,127,y+13,118,y+22,-13,14],'#0d122488')
 line(c,[0,-16,117,y],navy,17)
 line(c,[4,-20,116,y-4],'#8695a1',5)
 line(c,[7,-15,70,y+1],'#314556',24)
 line(c,[10,-21,71,y-6],'#8293a4',7)
 line(c,[104,y,129,y],'#273846',21)
 line(c,[123,y-8,123,y+8],'#ab855c',3)
 oval(c,128,y,4,10,'#060c13')
 for(let j=0;j<5;j++)line(c,[40+j*6,-25,40+j*6,-5],'#132639',1.9)
 block(c,-25,0,54,27,27,'#7b8b9c','#344a5b')
 block(c,-20,-22,40,18,19,'#94a8b4','#233447')
 for(let j=-2;j<=2;j++)rect(c,6*j,-32,3,9,'#152331')
 oval(c,14,-14,9,9,'#142332','#97a8b1',2)
 oval(c,14,-14,5,5,'#56616a')
 line(c,[-14,-36,-14,-58],navy,2)
 rect(c,102,y+6,22,4,'#777052')
 if(active)lit(c,1,-26,19,'#ff7c42')
}
function depot(c){
 const r=rand(1725)
 spot(c,27,9,134,70,'#0d15248b')
 for(const j of [-1,1]){
  block(c,53*j-25,-33,56,46,29,'#c8d9dc','#304051')
  for(let i=0;i<5;i++)rect(c,53*j-23+i*10,-58,7,19,i%2?'#756047':'#37475a')
 }
 truss(c,-61,-64,-61,-131,11,8)
 truss(c,-92,-102,42,-112,12,13)
 line(c,[-88,-107,-59,-134,42,-116,42,-22],navy,1.8)
 pebbles(c,r,-89,31,48,12,35,1.1,steel)
}
function storm(g,a){
 const {c,t,b,level,within}=g
 if(!level||!a.visible||!within(a,556))return
 place(c,a.x*48,a.y*32,()=>{
  spot(c,0,0,539,250,'#b3d6e45c')
  for(let j=0;j<43;j++){
   const x=sin(j*821)*490+sin(t*.81+j)*41,y=cos(j*31)*167+sin(t+j)*37
   line(c,[x,y,x+19+j*.6,y-5],'#e2f1ff7b',1.3)
  }
 })
}
export function pamir(g){
 const {c,v,t,within,plate}=g,a=v.landmarks,s=v.state
 grade(g,true)
 plate('roads',{x:40.5,y:36.5},1220,528,k=>{
  road(k,[-504,176,-408,-176,408,-176,504,176],37)
  road(k,[-504,176,504,176],52)
  place(k,205,-81,shoulder,.62)
  place(k,-204,-15,()=>shoulder(k,27),.75)
 },1)
 plate('depot',a[0],321,305,depot)
 plate('turn',a[2],292,203,k=>{
  const r=rand(46)
  spot(k,0,0,141,90,'#1e2732b0')
  oval(k,0,0,81,57,'#435365','#c1d9db',2.1)
  for(let j=0;j<4;j++)oval(k,-4,0,50+j*3.6,27+j*4,null,j%2?'#313e48':'#82919b',2.9)
  for(let j=0;j<11;j++){
   const a=j*.367-1.73
   block(k,Math.cos(a)*87-13,Math.sin(a)*61,23,12,8,'#e2eff0',j%2?navy:'#975032')
  }
  pebbles(k,r,98,-40,36,19,18,.7,steel)
  truss(k,44,3,44,-48,6,8)
  block(k,29,9,32,14,14,'#c99e53','#905339')
 })
 if(a[2].visible&&within(a[2]))place(c,a[2].x*48,a[2].y*32,()=>{
  const signed=s.permit==='signed'
  lit(c,44,-48,12,signed?'#8ee8d9':'#ff8055')
  crew(c,9,-2)
 })
 plate('gallery',a[1],593,363,gallery)
 plate('court',a[4],755,389,citadel)
 if(within(a[4],367))place(c,a[4].x*48,a[4].y*32,()=>{
  for(const d of [-1,1]){
   place(c,d*195,-64,()=>gun(c,a[4].visible&&s.closedUntil>v.tick),-d,1)
   if(a[4].visible)for(let j=0;j<6;j++)lit(c,d*(64+27*j),72-j*6,7)
  }
 })
 if(a[4].visible&&within(a[4],336))place(c,a[4].x*48+53,a[4].y*32+91,()=>{
  // A yellow towing winch breaks free at the split in the rim.
  const free=s.tug||s.closedUntil>v.tick
  oval(c,4,7,35,12,'#182434c2')
  block(c,-19,6,41,23,9,amber,navy)
  block(c,-12,1,21,22,21,'#ecb958','#9f4a34')
  rect(c,-10,-17,13,8,'#213642')
  for(const i of [-1,1]){
   rect(c,i*13-8,1,15,7,navy)
   line(c,[i*21,-7,i*31,-13],steel,4)
  }
  if(free){
   lit(c,-1,-22,11)
   line(c,[-36,13,-8,15,8,19,29,16,42,14],navy,2.3)
  }else{
   poly(c,[-28,5,-18,-14,2,-9,14,-16,26,2,10,12,-14,10],'#8fc3dcbd')
   line(c,[-33,9,-18,-14,2,-9,14,-16,26,4,37,5],snow,2.2)
  }
 })
 if(a[0].visible&&!s.ploughed&&!s.clearing)plate('uncleared',a[0],181,123,k=>scarp(k,rand(12),-53,12,116,44,strata.snow))
 if(a[0].visible&&within(a[0]))place(c,a[0].x*48,a[0].y*32,()=>{
  crew(c,-28,-13);crew(c,-14,-15)
  if(s.ploughed||s.clearing)lit(c,-63,-126,13)
  if(s.permit==='refused')for(let j=-1;j<=1;j++)lit(c,36,j*18,10,'#ff7355')
 })
 if(a[1].visible&&within(a[1],265))place(c,a[1].x*48,a[1].y*32,()=>{
  const shut=s.closedUntil>v.tick
  for(const side of [-1,1]){
   const x=side*128
   lit(c,x,-24,12,shut?'#ff8055':'#8ee8d9')
   if(shut){
    rect(c,x-9,-32,19,62,'#131e2b')
    for(let j=0;j<7;j++)line(c,[x-8,-28+9*j,x+9,-36+9*j],amber,5)
   }
  }
  if(shut)rect(c,-135,-16,271,24,grad(c,0,-16,0,9,'#27313b','#6e7983','#172738'))
 })
 if(s.storm)storm(g,a[1])
}
function vault(c){
 const r=rand(1411)
 spot(c,5,23,315,147,'#f1faffbd')
 seracs(c,r,-239,-34,394,153,strata.snow)
 scarp(c,r,-136,-12,203,115,strata.basalt)
 const x=-77
 poly(c,[x-74,0,x-62,-144,x+47,-163,x+77,1],grad(c,x-53,0,x+62,0,'#49515a','#27313e','#121c29'))
 for(let j=0;j<5;j++){
  const n=53-j*6
  line(c,[x-n,-6,x-n+3,-132+j*6,x+n-3,-142+j*6,x+n,-5],j%2?'#0c1520':'#777b75',6)
 }
 rect(c,x-25,-116,52,112,'#261f20')
 for(let j=0;j<6;j++)rect(c,x-23+j*8,-112,7,107,j%2?'#67543f':'#413b38')
 oval(c,x,-73,18,18,'#53423d','#c2ab77',3)
 seracs(c,r,-210,14,71,125)
 seracs(c,r,-21,13,119,113)
 for(let i=0;i<12;i++)block(c,x-28-i*2,6+i*4,60+i*4,6,4,'#d6e1e3','#4d5a5f')
 for(let j=0;j<3;j++){
  const u=j*48+78
  block(c,u,-7+j*8,48,46,37,'#d6e4ea','#782f28')
  rect(c,u+3,-40+j*8,39,20,'#24262f')
  for(let i=0;i<4;i++)rect(c,u+4+i*9,-37+j*8,7,12,'#5b6972')
  if(j===0)truss(c,u+8,-71,u+8,-133,8,12)
 }
 pebbles(c,r,7,42,141,23,32,1.2,'#b6cbda')
}
function refuge(c){
 const r=rand(8491)
 spot(c,0,0,132,85,'#f1f6f4c6')
 for(let j=0;j<3;j++){
  const x=51*j-52
  block(c,x-26,-4+j*8,54,37,29,'#d5e5e7','#a55031')
  rect(c,x-19,-27+j*8,32,9,navy)
  ladder(c,x-11,-18+j*8,16)
 }
 truss(c,-49,-37,-49,-98,6,10)
 pebbles(c,r,72,26,45,15,23,1.1,steel)
}
export function sanctuary(g){
 const {v,c,plate,within}=g,a=v.landmarks,s=v.state
 atmosphere(g,s.whiteout?'#aecee040':'#1851780d',s.whiteout?'#e6f3f756':'#ebf9ff31')
 plate('trench',{x:41.5,y:43},1304,347,k=>{
  const r=rand(555)
  for(let j=0;j<4;j++){
   spot(k,261*j-416,-19,231,109,'#2e547da1')
   seracs(k,r,j*237-433,-29,196,j%2?83:119,strata.snow)
  }
  road(k,[-504,-32,-72,0,504,-32],45,'#e7aa46')
  for(let j=0;j<9;j++){
   const u=-406+102*j
   line(k,[u,41,u,9],navy,3);rect(k,u-1.5,11,3,9,'#d7813f')
   pebbles(k,r,u,43,24,11,11,.95,'#bdd8e4')
  }
 },1)
 plate('vault',a[0],682,484,vault)
 plate('refuge',a[2],368,281,refuge)
 if(a[0].visible&&within(a[0],327))place(c,a[0].x*48,a[0].y*32,()=>{
  const warm=s.heat>0&&!s.towing
  if(warm){
   for(let j=0;j<10;j++)rect(c,-103,-11-10*j,4,6,s.heat>60*j?'#ffb755':'#352628')
   rect(c,-79,-115,4,110,'#f7c27a')
   spot(c,-77,-51,48,123,'#ff993b99')
   spot(c,-77,19,86,39,'#ffbd6d90')
  }
  lit(c,-77,-73,warm?41:7)
  for(let j=0;j<3;j++)for(let k=0;k<4;k++)if(warm||j+k===0){
   const x=83+j*48+k*9,y=-36+j*8
   rect(c,x,y,6,11,'#ffbd74');lit(c,x+3,y+5,9)
  }
  if(!s.towing){
   block(c,77,22,39,17,20,'#d89c62','#743830')
   for(let j=0;j<5;j++)rect(c,82+5*j,6,2,13,navy)
   line(c,[83,17,64,14,54,7,61,-13],navy,2.4)
  }
  crew(c,60,24,'#e48345')
 })
 plate('detour',a[3],770,121,k=>{
  const r=rand(26)
  for(let i=0;i<27;i++){
   const x=i*25-344,y=sin(i*.4)*18+r()*2
   for(const j of [-1,1])line(k,[x,y+j*6,x+17,y+j*6+6*cos(i*.4)],'#283b4d61',2)
  }
 })
 if(s.whiteout)storm(g,a[1])
}
