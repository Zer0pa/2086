// Two kinds of power transmission. In the hills a brake reverses a single
// haul line; out on the salt, mirrors feed either of two exposed lanes.
import {atmosphere,block,clamp,crew,glint,grad,ladder,line,lit,masonry,oval,path,pebbles,place,poly,rand,rect,road,scarp,spot,strata,truss,turn} from './excavation-tools.js'
const {sin,cos,PI,abs,min,max}=Math
const black='#261823',gold='#e8ad5e',steel='#5b6970',iron='#40373a',brass='#926343'
function acacia(c,r,x,y,h){
 const a=x+r()*9,b=y-h
 poly(c,[x-5,y,a-2,b,x+6,y],black)
 line(c,[x,y,a,b],black,4)
 line(c,[x,y,x+h*.82,y+9],black+'a3',4)
 for(let j=-3;j<=3;j++){
  const u=a+h*.23*j,v=b+abs(j)*4-r()*11
  line(c,[a,b+23,u-3,v+8,u,v],'#332326',3.2)
  for(let k=0;k<9;k++){
   const s=r()*19-9,t=r()*9-4
   oval(c,u+s,v+t,10+r()*8,4+r()*4,k%2?'#283627':'#323827')
   oval(c,u+s,v+t-5,r()*13,1+r()*4,k%2?'#6d7035':'#5d5e33')
  }
 }
}
function pit(c){
 const r=rand(5294)
 spot(c,0,0,415,215,'#481f2be2')
 for(let i=0;i<12;i++){
  const x=sin(turn*i/12)*268,y=cos(turn*i/12)*124
  spot(c,x,y,136,67,'#865135c1')
  pebbles(c,r,x,y,103,24,37,1.13,'#c98051')
 }
 scarp(c,r,-200,-94,285,74,strata.red)
 scarp(c,r,-291,-67,145,67,strata.red)
 acacia(c,r,-238,-55,83);acacia(c,r,234,-56,51)
 // Each bench steps deeper and toward camera. Horizontal and irregular
 // block courses meet at the later repairs on the down-ramp.
 const wall=['#bc623d','#99452e','#7c3025','#6c2d28','#542525','#411e27','#251521']
 for(let j=0;j<7;j++){
  const w=263-j*30,h=132-j*15,y=j*9
  oval(c,0,y,w,h,wall[j])
  oval(c,0,y,w-5,h-3,grad(c,0,y-h,0,y+h,'#33151f',wall[j],'#3f1c24'))
  const pts=(q,t,d=0)=>[w*cos(q)*t,y+h*sin(q)*t+d]
  for(let i=0;i<64;i++){
   const a=i*turn/64,b=a+.094
   const m=.91+.06*r(),depth=3+r()*(i>32?12:5)
   poly(c,[...pts(a,m),...pts(b,m),...pts(b,1),...pts(a,1)],i%3?'#fbad655c':'#3018225a')
   line(c,[...pts(a,m),...pts(b,m)],i%4?'#e0a15ba8':'#d9906844',1.2)
   line(c,[...pts(a,m),...pts(a,m,depth)],r()>.65?'#180b168e':'#ffc26c63',.7+r()*2.3)
   if(j<3&&i>=32&&i%4===0)line(c,[...pts(a,m),...pts(a,m,13)],black,4.6)
  }
 }
 oval(c,0,55,73,34,'#1a1420')
 oval(c,0,54,55,26,'#0f0f1b','#9c4d31',3)
 for(let j=0;j<5;j++)line(c,[-149+j*4,19,-99+j*4,32,-53+j*4,47],j%2?'#c47642':'#251221',2.4)
 // An old brake house follows the shaft instead of the modern rail.
 masonry(c,r,-209,12,92,48,'#7d4833',4)
 masonry(c,r,-157,2,66,24,'#995c3d',7)
 block(c,-219,19,113,21,14,'#b07850','#634232')
 ladder(c,-121,-3,65)
 for(let j=0;j<11;j++)block(c,120+j*7,10+j*5,32,7,7,'#d08552','#5f3328')
 pebbles(c,r,202,63,44,22,19,1.22,'#cc845b')
}
function slew(c,x,y,r,a,teeth=24){
 place(c,x,y,()=>{
  c.rotate(a)
  for(let i=0;i<teeth;i++){
   c.rotate(turn/teeth)
   rect(c,-r*.08,-r*1.1,.16*r,.15*r,'#694433')
   rect(c,-r*.06,-r*1.1,.1*r,.12*r,'#ca8d55')
  }
  for(let i=0;i<8;i++){
   c.rotate(turn/8)
   rect(c,-.083*r,-r,.166*r,r,'#453039')
   rect(c,-.06*r,-r,.095*r,r,'#b5804e')
   rect(c,-.058*r,-r,.025*r,r,'#e8bb75')
  }
  for(const [k,col,w] of [[.97,black,.22],[.98,brass,.14],[1.05,gold,.028],[.88,gold,.024]])oval(c,0,0,k*r,k*r,null,col,r*w)
  oval(c,0,0,.24*r,.24*r,'#604437','#dfa85d',r*.05)
  oval(c,0,0,.14*r,.14*r,black,'#ac734c',r*.03)
 },1,.90)
}
function winding(c){
 const r=rand(418)
 spot(c,8,-6,185,75,'#1d1421db')
 for(const d of [-1,1]){
  const x=d*94
  truss(c,x,-8,x*.67,-107,17,11,'#a36135')
  truss(c,x*.5,-9,x*.67,-107,12,11)
  block(c,x-26,25,53,32,27,'#695247','#402b2b')
  masonry(c,r,x-24,2,42,26,'#7e4f34',4)
 }
 rect(c,-103,-92,204,14,black)
 truss(c,-99,-98,101,-98,13,21)
 for(let j=-1;j<=1;j++)block(c,j*41-21,27,41,23,20,'#9e7759','#392126')
 truss(c,-47,1,-15,-98,10,13,'#d79945')
 truss(c,47,1,15,-98,10,13,'#d79945')
 ladder(c,56,-103,88)
 block(c,-32,14,65,33,32,'#d48f52','#5d342b')
 for(let i=0;i<5;i++)rect(c,i*10-26,-14,8,13,'#142432')
}
function rails(c){
 const r=rand(666)
 road(c,[-600,0,600,0],39,'#e0aa56',true)
 for(let x=-600;x<=600;x+=200){
  spot(c,x,17,37,21,'#23162795')
  truss(c,x-8,14,x,-74,8,9)
  truss(c,x+10,14,x,-74,8,9)
  block(c,x-12,15,27,16,7,'#9f724e')
  oval(c,x,-75,7,7,iron,gold,1.8)
  if(x<600){
   line(c,[x,-74,x+100,-59,x+200,-74],black,2.65)
   line(c,[x,-75,x+100,-60,x+200,-75],gold,1)
  }
 }
 for(let d of [-1,1]){
  const x=d*592
  spot(c,x,0,119,71,'#50282b9c')
  block(c,x-64,33,134,58,14,'#765040')
  truss(c,x-39,-21,x-39,-101,10,11)
  truss(c,x+39,-21,x+39,-101,10,11)
  truss(c,x-50,-96,x+51,-96,11,13)
  for(let i=-2;i<=2;i++)block(c,x-9+21*i,37,19,26,23,'#a68055','#643c2d')
  scarp(c,r,x-74,57,103,29,strata.red)
 }
}
export function engine(g){
 const {v,c,plate,t,within}=g,a=v.landmarks,s=v.state
 atmosphere(g,'#411c2421','#db81332e')
 plate('mine',a[3],935,512,pit)
 plate('rail',{x:39.5,y:36},1482,308,rails,1)
 plate('winding',a[0],405,313,winding)
 if(within(a[3],395))place(c,a[3].x*48,a[3].y*32,()=>{
  if(a[3].visible){
  spot(c,0,55,103,73,'#ff6a25ab')
  oval(c,0,55,46,19,'#ae382a')
  spot(c,-4,54,66,26,'#ffcb65cb')
  for(let j=0;j<13;j++){
   const k=j*.94
   lit(c,191*cos(k),16+88*sin(k),7)
  }
  }
  for(const [x,y,r,d] of [[-119,-19,63,1],[-27,-5,35,-1],[34,8,23,1]])
   slew(c,x,y,r,a[3].visible?s.direction*t*.23*d:0)
  for(let j=0;j<3;j++)line(c,[-117+4*j,-20,-27+4*j,-4,35+4*j,7,55+4*j,86,78+4*j,138],j===2?gold:iron,2)
 })
 if(within(a[0],181))place(c,a[0].x*48,a[0].y*32,()=>{
  slew(c,0,-67,46,a[0].visible?s.direction*t*.42:0)
  if(!a[0].visible)return
  crew(c,38,22)
  const sign=s.direction===1?1:-1
  line(c,[-16*sign,16,14*sign,16],gold,2)
  poly(c,[7*sign,9,19*sign,16,7*sign,23],gold)
  lit(c,sign*72,-98,15,s.brake>v.tick?'#ff8246':'#f8cc68')
 })
 for(const i of [1,2])if(a[i].visible&&within(a[i])&&i===(s.direction===1?2:1)){
  for(let j=-1;j<=1;j++)lit(c,a[i].x*48+39*j,a[i].y*32-96,13)
 }
}
function brine(c){
 const r=rand(6445)
 // Thin salt ridges around brine cells. Clip each polygon to its
 // neighbours' bisectors; squashing the result preserves perspective.
 const n=23,m=15,centres=[]
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)centres.push([(i-11+r()*.81-.4)*64,(j-7+r()*.81-.4)*64])
 for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
  const [x,y]=centres[j*n+i]
  let p=[[-78,-78],[78,-78],[78,78],[-78,78]]
  for(let v=max(0,j-2);v<=min(m-1,j+2);v++)for(let u=max(0,i-2);u<=min(n-1,i+2);u++){
   if(v===j&&u===i)continue
   const [a,b]=centres[v*n+u],dx=a-x,dy=b-y,h=(dx*dx+dy*dy)*.5
   if(h>12000)continue
   const out=[]
   for(let k=0;k<p.length;k++){
    const [x0,y0]=p[k],[x1,y1]=p[(k+1)%p.length]
    const t0=x0*dx+y0*dy-h,t1=x1*dx+y1*dy-h
    if(t0<=0)out.push(p[k])
    if((t0<0)!==(t1<0)){
     const a=t0/(t0-t1)
     out.push([x0+(x1-x0)*a,y0+(y1-y0)*a])
    }
   }
   p=out
  }
  const points=p.flatMap(([u,v])=>[x+u,.66*(y+v)])
  points.push(points[0],points[1])
  c.globalAlpha=clamp((700-abs(x))/228)*clamp((429-abs(y))/135)*(.34+.41*r())
  poly(c,points,r()>.58?'#daeef031':'#717da014')
  line(c,points,'#607b9050',2.4)
  line(c,points.map((v,k)=>k%2?v-1:v),'#fdf7ebc8',1.7)
 }
 c.globalAlpha=1
}
function platform(c){
 const r=rand(284)
 spot(c,0,11,214,116,'#37485ed4')
 for(let i=-1;i<=1;i++)scarp(c,r,i*87-70,27+7*i,143,67,strata.basalt)
 for(let j=0;j<4;j++)block(c,-114+j*11,39-j*16,227-j*22,73-j*9,14,'#b2a694','#554842')
 for(let i=0;i<14;i++)block(c,-41+i,64-i*6,82-i*2,7,5,'#c7b59c','#4e4343')
 for(const d of [-1,1]){
  masonry(c,r,d*74-19,-49,38,65,'#867662')
  truss(c,75*d,-41,49*d,-106,11,11,steel)
  block(c,74*d-22,17,44,19,13,'#9d9074','#453b3a')
 }
 pebbles(c,r,-112,31,61,19,38,.9,'#766653')
}
function reflector(c,side){
 // A dished collector built from individually repaired petals. A missing
 // segment gives the beam a stable physical reference through a reversal.
 const r=rand(871)
 place(c,0,-103,()=>{
  c.rotate(side*.27)
  const aim=side*26
  oval(c,0,11,121,77,'#322e32','#b8a880',4)
  oval(c,0,0,119,80,grad(c,-80,-64,75,61,'#a7793e','#f8e5b5','#ba8444','#674525'),'#322b30',6)
  const pt=(a,m)=>[cos(a)*m*118+(1-m)*aim,sin(a)*m*77+(1-m)*11]
  for(let j=0;j<24;j++){
   const a=j*turn/24,b=(j+1)*turn/24
   for(let k=0;k<5;k++){
    const u=k*.18+.1,v=u+.17
    const face=[...pt(a,u),...pt(a,v),...pt(b,v),...pt(b,u)]
    poly(c,face,j===9&&k>2?iron:r()<.21?'#57332a6b':r()<.5?'#fff7cd62':'#9d703527')
    line(c,[...face,...pt(a,u)],'#492c258e',1)
    line(c,[...pt(a,v),...pt(b,v)],'#ffeca793',1.5)
   }
  }
  for(let i=-1;i<=1;i++){
   const p=pt(i*turn/3+.4,.98)
   line(c,[...p,aim*1.77,-25],iron,4)
   line(c,[...p,aim*1.77,-26],'#edc97c',1.5)
  }
  oval(c,aim*1.77,-27,14,9,iron,'#eec570',2)
  oval(c,aim*1.77,-29,8,4,'#fff3c2')
  spot(c,aim-41,-28,54,43,'#fffbd899')
 })
}
function haulRoad(c){
 const r=rand(7851)
 road(c,[-720,-96,-432,64,0,96,432,64,720,-96],41,'#ead0a4')
 for(let d of [-1,1]){
  const x=d*432
  for(let j=0;j<10;j++){
   const y=84+j*4
   line(c,[x-52+sin(j)*6,y,x-47+r()*7,y],'#46333966',1.6)
   line(c,[x+48+cos(j)*6,y,x+54+r()*6,y],'#52474866',1.6)
  }
  for(let k=-1;k<=1;k+=2){
   block(c,x+k*54-16,98,32,51,19,'#a99576','#574637')
   truss(c,x+k*54,79,x+k*54,9,8,7)
   rect(c,x+k*54-8,8,16,7,'#91643e')
  }
  for(let j=0;j<4;j++){
   spot(c,x-36+j*28,141+r()*9,41,11,'#4b383a98')
   line(c,[x-49+j*28,136,x-33+j*28,144],iron+'71',2)
  }
 }
}
export function solar(g){
 const {v,c,b,t,plate,within}=g,a=v.landmarks,s=v.state
 const {cam:{x,y,z},w,h}=b
 c.save();c.globalCompositeOperation='color'
 if(c.globalCompositeOperation==='color')rect(c,x*48-w/2/z-30,y*32-h/2/z-30,w/z+60,h/z+60,'#808d99f9')
 c.restore()
 atmosphere(g,'#bbd9e186','#ece9d4a3')
 plate('brine',{x:40,y:36},1660,713,brine,1)
 plate('haul',{x:40,y:37},1560,414,haulRoad,1)
 for(let d of [-1,1]){
  const o={x:a[0].x+d*4.1,y:a[0].y-1.4}
  plate('small'+d,o,345,347,k=>place(k,0,18,()=>{platform(k);reflector(k,-d)},.54))
 }
 plate('array',a[0],535,472,platform)
 const sign=s.beam===1?-1:s.beam===2?1:0
 const travel=sign&&!b.reduced?clamp(1-(s.until-v.tick-232)/8):1
 const angle=sign*travel
 if(travel<1&&within(a[0],253))place(c,a[0].x*48,a[0].y*32,()=>reflector(c,angle))
 else plate('dish'+sign,a[0],381,441,k=>reflector(k,sign))
 if(a[0].visible&&within(a[0],608))place(c,a[0].x*48,a[0].y*32,()=>{
  crew(c,62,29);crew(c,73,31)
  if(!sign)return
  const u=angle*52,y=-116
  const d=sign*432
  for(const j of [-1,1]){
   const x=108*j
   line(c,[x,15,x+24*j*travel,-35],iron,6)
   line(c,[x,15,x+24*j*travel,-35],j===sign?gold:'#4b5862',3)
   rect(c,x-4,7,8,8,black)
  }
  c.globalAlpha=.4+.6*travel
  const beam=grad(c,u,y,d,128,'#ffed9fc9','#fff9d662','#ffca5985')
  poly(c,[u,y-5,d+47,111,d-22,139,u,y+4],beam)
  line(c,[u,y,d,128],'#ffffdfa6',2.6)
  spot(c,u,y,43,37,'#fffacaba');lit(c,u,y,15)
  if(a[s.beam].visible){
   spot(c,d,128,128,58,'#ffdb7887')
   for(const k of [-1,1])lit(c,d+k*54,75,12)
  }
  if(a[3-s.beam].visible)spot(c,-d,128,132,62,'#fff9da7e')
 })
}
