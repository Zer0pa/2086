// Gilgamesh. A modern deck crosses the waist of a silted flume. The old
// arches meet the water on its near side. Through that water a *different*
// run of piers is visible, still carrying light after the yard shuts down.
import {atmosphere,block,clamp,crew,glint,grad,ladder,line,lit,masonry,oval,path,pebbles,place,poly,rand,rect,road,scarp,spot,truss,turn} from './excavation-tools.js'
const {sin,cos,PI,abs}=Math
const ink='#171a23',gold='#ffc271'
function canal(c){
 const r=rand(1915)
 // ±96 px is the four-tile channel. Only the wet margin wanders.
 const shore=(side,off)=>{
  const a=[]
  for(let i=0;i<=144;i++){
   const y=-720+i*10,d=sin(i*.17)*5+cos(i*.63)*2+r()*4
   a.push(side*(96+off+d),y)
  }
  return a
 }
 for(const side of [-1,1]){
  const rim=shore(side,4)
  for(const [w,p] of [[142,'#2f222725'],[85,'#37202849'],[57,'#bf956441'],[42,'#4c3627a9'],[27,'#14142268'],[19,'#d2a67670']])line(c,rim,p,w)
  for(let i=0;i<52;i++){
   const x=side*(109+42*r()),y=-705+i*27.5
   spot(c,x,y,32+r()*39,12+r()*21,i%2?'#635434b0':'#2f2a28bc')
   pebbles(c,r,x,y,29,12,15,.86)
  }
 }
 const a=shore(-1,0),b=shore(1,0)
 for(let j=b.length-2;j>=0;j-=2)a.push(b[j],b[j+1])
 poly(c,a,grad(c,-106,0,102,0,'#233037','#31696b','#255062','#143049','#1a4154','#377473','#152d39'))
 c.save();c.clip()
 for(let i=0;i<85;i++)spot(c,r()*218-109,r()*1480-740,56+r()*125,24+r()*53,i%2?'#081c3f98':'#569b8f3f')
 for(let i=0;i<4800;i++){
  const x=r()*218-109,y=r()*1480-740,m=r()**3*16
  rect(c,x,y,m+.7,.34+r()*.81,i%5?'#d6fff424':'#000f1c49')
 }
 for(const side of [-1,1]){
  line(c,shore(side,-5),'#5b8d7475',7)
  line(c,shore(side,-4),'#d6f4cf52',1.5)
  for(let i=0;i<380;i++){
   const x=side*(84+r()*17),y=r()*1440-720
   line(c,[x,y,x+r()*5,y+r()*18],i%3?'#60998b70':'#f1f8dd77',r()*1.2)
  }
 }
 c.restore()
 // Sluice mouths lead off field below ground.
 for(const y of [-720,720]){
  spot(c,0,y,206,64,'#120f1ce5')
  scarp(c,r,-158,y+11,307,60)
  masonry(c,r,-84,y-39,168,47)
  for(let i=-2;i<=2;i++){
   const x=i*31
   rect(c,x-10,y-28,21,36,grad(c,0,y-28,0,y+8,'#12151b','#193a46'))
   for(let k=-1;k<=1;k++)rect(c,x+k*5,y-28,1.5,35,'#736652')
  }
 }
}
function ford(c){
 const r=rand(481)
 spot(c,0,17,245,111,'#091424ed')
 for(let i=-5;i<=5;i++){
  const y=i*13.05
  rect(c,-116,y-7,232,14,i%2?'#685446':'#76644f')
  for(let x=-109;x<105;x+=22){
   const u=x+(i%2)*7
   rect(c,u,y-6,21,11,r()>.4?'#eebd8a3f':'#312a3740')
  }
 }
 for(const sign of [-1,1]){
  const x=sign*119
  pebbles(c,r,x,0,45,93,73,1.22)
  for(const y of [-70,70])block(c,x-12,y,24,11,16)
  for(let i=-1;i<=1;i+=2)line(c,[-147,sign*20+4*i,142,sign*20+4*i],'#19182556',3)
 }
 line(c,[-154,0,151,0],'#5a4d45ae',42)
 c.setLineDash([11,9]);line(c,[-149,0,147,0],gold+'88',1.4);c.setLineDash([])
}
function arc(c,r,x,y,w,h){
 const crown=y-h+w*.45
 c.save();c.translate(x,crown);c.scale(w*.43,w*.45)
 c.beginPath();c.arc(0,0,1,PI,2*PI)
 c.lineTo(1,(y-crown)/(w*.45));c.lineTo(-1,(y-crown)/(w*.45))
 c.fillStyle=grad(c,0,-1,0,1,'#0e101d','#172333','#1d3b47');c.fill()
 c.beginPath();c.arc(.12,.18,1,PI,PI*1.86)
 c.strokeStyle='#453b38';c.lineWidth=.15;c.stroke()
 for(let j=0;j<13;j++){
  const a=PI+j*PI/13,b=a+PI/13-.02
  const m=j===6?1.36:1.23+r()*.11
  poly(c,[cos(a),sin(a),cos(a)*m,sin(a)*m,cos(b)*m,sin(b)*m,cos(b),sin(b)],j===6?'#bb905e':r()>.5?'#89705a':'#675142')
  line(c,[cos(a),sin(a),cos(a)*m,sin(a)*m],'#302938',.037)
  line(c,[cos(a)*m,sin(a)*m,cos(b)*m,sin(b)*m],'#d1a879',.052)
 }
 c.restore()
}
function throat(c){
 const r=rand(154)
 for(const side of [-1,1]){
  const x=side*98
  // Wedge-shaped buttresses stand clear of the traffic deck.
  for(const k of [-1,1]){
   const q=[x+side*6,67*k,x+side*43,190*k,x-side*12,174*k,x-side*36,76*k]
   poly(c,q,'#20262b');line(c,q,'#0e14218a',13)
   for(let i=0;i<6;i++){
    const y=k*(80+i*17)
    block(c,x-27+i*side*5,y+12,57,17,15-i*1.8,i%2?'#987355':'#ad8a66')
   }
  }
 }
 // Six little lamp niches below the surface, out of register with four
 // arch centres. Ochre water staining stops well above these foundations.
 masonry(c,r,-112,102,224,70,'#625349')
 for(let k=0;k<6;k++)arc(c,r,(k-2.5)*36,171,32,49)
 rect(c,-112,108,224,67,grad(c,0,109,0,176,'#13324272','#0641576c','#1453657b','#224656d0'))
 for(let i=0;i<120;i++)rect(c,r()*220-110,r()*69+110,r()*26,.9,'#b2ebe639')
 // Middle bridge. Forward faces and individual voussoirs remain visible
 // beneath the girder that supports the driveable surface.
 masonry(c,r,-123,52,246,67,'#6e5241',6)
 for(let k=0;k<4;k++)arc(c,r,(k-1.5)*56,119,52,46)
 for(let k=-2;k<=2;k++){
  const x=k*56
  block(c,x-8,121,18,10,47,'#d7ae7a','#503d38','#322a2d')
  rect(c,x-6,76,7,40,'#9f7555');rect(c,x-5,76,1.3,40,'#ebc48c')
  rect(c,x-9,108,18,15,'#18344388')
  rect(c,x-11,120,22,1,'#b4d6bd95')
 }
 rect(c,-117,54,234,18,grad(c,0,54,0,72,'#0c1220fd','#0c1220ab','#0c122000'))
 for(const u of [-117,117]){
  masonry(c,r,u-18,62,36,106,'#85614a')
  block(c,u-20,74,41,22,10,'#c7a071')
  ladder(c,u-5,78,58)
  pebbles(c,r,u,164,43,9,18)
 }
}
function deck(c){
 const r=rand(334)
 for(const y of [-70,65]){
  rect(c,-142,y-6,284,15,'#16151a');rect(c,-144,y-7,288,3,'#928172')
  truss(c,-138,y,138,y,10,29,'#836b55')
 }
 rect(c,-168,-68,336,123,'#363a3b')
 rect(c,-153,-61,306,113,grad(c,-158,0,159,0,'#4a4340','#575455','#72645a','#4f4e50','#484742'))
 for(let k=-8;k<=8;k++)rect(c,k*18,-65,1,118,'#241e226b')
 for(const dir of [-1,1]){
  const y=dir*48-6
  rect(c,-151,y,302,2,'#e8c09088')
  rect(c,-146,dir*19-8,292,9,'#201e233f')
  for(let i=-10;i<=10;i++){
   const x=i*13
   block(c,x-6,dir*57-1,12,9,5,'#897e6b','#3e3734')
   if(i%5===0)rect(c,x-5,dir*57-13,9,4,gold)
  }
 }
 for(let i=0;i<510;i++)rect(c,r()*290-145,r()*104-57,r()*6,.37+r(),i%3?'#201d2425':'#ffdeaa52')
 c.setLineDash([13,9]);line(c,[-151,-5,149,-5],gold+'ad',2.2);c.setLineDash([])
 truss(c,-141,-79,142,-79,14,23,'#74574a')
}
function quay(c,r,side){
 // Lateral approach and slip centres follow the two actual spawn bays.
 const x=240*side
 for(const y of [-112,112]){
  spot(c,x,y,218,85,'#201724ae')
  pebbles(c,r,x+side*15,y,135,49,54)
  rect(c,x-122,y-40,244,82,'#74604e')
  rect(c,x-115,y-34,230,72,'#493b36')
  rect(c,x-111,y-32,222,62,grad(c,0,y-32,0,y+33,'#0e1521','#213338','#20363c','#39433f'))
  for(let u=-100;u<=101;u+=20){
   rect(c,x+u-1.5,y-29,5,58,'#10141bd1');rect(c,x+u,y-29,1.5,58,'#736555')
   for(const d of [-1,1]){
    block(c,x+u-9,y+35*d+4,20,8,5,u%60?'#837562':'#c69455')
    rect(c,x+u-4,y+24*d,8,2,'#ac8953')
   }
  }
  for(const d of [-1,1]){
   const a=x+d*107
   block(c,a-5,y+34,13,62,7,'#94806c')
   for(let k=0;k<6;k++)rect(c,a-3,y-28+10*k,6,4,'#3a3432')
   line(c,[x-101,y+15*d,x+101,y+15*d],'#121d22',6)
   line(c,[x-101,y+15*d,x+101,y+15*d],'#a18c73',2)
  }
 }
 spot(c,x,0,202,101,'#3926249f')
 for(const d of [-1,1]){
  for(let j=0;j<3;j++)block(c,x+side*(77+j*18)-10,d*36,18,14,10)
  for(let j=0;j<5;j++)rect(c,x-71+j*23,d*26,14,1.5,'#f3c98177')
 }
 line(c,[x-side*119,-6,x+side*110,-6],'#41383cb0',35)
 c.setLineDash([13,9]);line(c,[x-side*120,-6,x+side*109,-6],gold+'83',2);c.setLineDash([])
 // 2086 survey crane. Cable and spreader are painted separately.
 const u=x-side*38
 // The whole jib casts a long, broken shadow across the approach.
 c.save();c.globalAlpha=.45
 truss(c,u,-40,u+70,7,10,7,ink)
 truss(c,u+side*29+24,-20,u+69-side*91,12,8,15,ink)
 c.restore()
 poly(c,[u-11,-41,u+18,-48,u+93,15,u+47,12],'#1a152650')
 block(c,u-22,-24,46,30,10)
 block(c,u-17,-38,37,19,22,'#b9a68a','#534032')
 rect(c,u-13,-58,21,9,'#1b2932');rect(c,u-10,-58,1,8,'#ac9d7b')
 truss(c,u,-50,u+side*3,-117,11,7)
 truss(c,u+side*30,-65,u-side*91,-112,8,16)
 line(c,[u+side*25,-65,u+side*4,-120,u-side*92,-117],'#151520',1.65)
 line(c,[u-side*92,-112,u-side*88,-74,u-side*86,-108],'#1e1b20',1.35)
 block(c,u-side*88-5,-65,11,6,9,'#b19b69','#bc6836')
 block(c,u+side*32-10,-54,22,11,14,'#bca268','#bc7132')
 ladder(c,u-4,-103,49)

}
function span(c){
 const r=rand(528)
 // The survey has followed one old wall out from the east bank.
 // To the west the silt still covers most of the corresponding footing.
 for(let j=0;j<36;j++){
  const x=(r()>.5?-1:1)*(135+205*r()),y=(r()>.46?-1:1)*(145+56*r())
  spot(c,x,y,75+r()*53,24+r()*49,r()>.4?'#5d392d7a':'#c09a666e')
  if(j%2===0)pebbles(c,r,x,y,42,19,17,.93)
 }
 scarp(c,r,-317,-178,219,42)
 scarp(c,r,-233,-164,118,59)
 scarp(c,r,227,183,163,29)
 scarp(c,r,341,128,68,24)
 // A ruin broken across three receding steps, with a small timber shore.
 for(let j=0;j<3;j++){
  const x=105+j*21,y=-155-j*19,w=219-j*61
  poly(c,[x,y,x+w,y,x+w+34,y+15,x+18,y+18],'#15132383')
  masonry(c,r,x,y-18,w,19,'#875f43',5)
  for(let u=x+1;u<x+w-10;u+=15)if(r()>.13)
   block(c,u,y-13,15,7,6,r()>.54?'#c8a075':'#ae8158')
  pebbles(c,r,x+w-4,y,38,13,17)
 }
 for(let j=0;j<7;j++)block(c,219-j*2,-153-j*7,35,6,5)
 for(let i=0;i<6;i++){
  const x=122+i*28,y=-207
  block(c,x,y,17,16,r()*26+4,'#b6976c','#8c6c50')
 }
 for(let j=0;j<3;j++){
  const a=[-124,174+j*4,-254,167+j*7,-313,184+j*9,-350,175+j*8,-386,181+j*12]
  line(c,a,j?'#b17c4864':'#24192575',5-j)
 }
 for(let j=0;j<7;j++){
  const x=-187-j*21,y=165+Math.sin(j*.9)*5
  if(j!==3)block(c,x,y,20,10,r()*7+1,'#97724e')
  pebbles(c,r,x,y+7,17,8,8,.78)
 }
 pebbles(c,r,-149,181,68,19,33)
 throat(c);deck(c)
 for(const side of [-1,1])quay(c,r,side)
}
function north(c){
 const r=rand(992)
 road(c,[0,324,0,-324],55)
 for(let sign of [-1,1]){
  for(let j=-7;j<=7;j++){
   const y=40*j
   if(j%3===0)pebbles(c,r,sign*43,y,16,30,8)
   block(c,sign*34-3,y,7,9,9,'#d4b27d')
  }
  for(const y of [-297,310]){
   const u=sign*63
   spot(c,u,y,67,50,'#14111798')
   block(c,u-24,y+6,47,32,15,'#937753')
   block(c,u-20,y,41,31,27,'#d9b788','#513a31')
   rect(c,u-14,y-23,26,9,'#1a2b33')
   ladder(c,u-3,y-20,21)
   for(let j=0;j<3;j++)block(c,u-22+j*17,y+26,16,13,11,'#b79659')
   truss(c,u,y-42,u,y-91,5,6)
  }
  if(sign<0)for(let i=0;i<4;i++){
   const y=231-i*140
   line(c,[-17,y,0,y-10,17,y],'#dbba7cb5',3.5)
  }
 }
 truss(c,-69,-365,69,-365,10,15)
}
function wake({c,v,t,b,level},x,y){
 const {phase,armed,calls,pulse}=v.state
 const litUp=armed&&!pulse
 const surge=phase==='pulse'&&armed&&v.tick<4542?b.reduced?1:clamp(1-(v.tick-4500)/42):0
 const operating=phase==='armed'||calls?.length
 if(v.landmarks[4].visible){
  place(c,x,y,()=>{
   for(let j=0;j<6;j++){
    const u=(j-2.5)*36
    const r=(litUp?21:11)+(b.reduced?0:2*sin(t*1.2+j))
    spot(c,u,149,r*1.15,r,litUp?'#fe9641b1':'#f8ad717e')
    lit(c,u,146,r*.73,litUp?'#ffc653':'#f0b676')
    glint(c,u,149,16+r*.74)
   }
   for(let j=-2;j<=2;j++){
    const u=j*56
    if(litUp){lit(c,u,87,14);glint(c,u,120,22)}
    if(operating||surge)lit(c,u,-81,15,'#f8c785')
   }
   if(level&&!b.reduced)for(let j=0;j<26;j++){
    const u=sin(j*18)*76,y=121+(j*13+t*12)%79
    rect(c,u,y,5+8*sin(j*12),.79,'#99e0eb75')
   }
  })
 }
 for(let i=0;i<2;i++){
  const l=v.landmarks[i]
  const side=i?1:-1
  if(l.visible){
   const u=l.x*48-side*38
   place(c,u+side*23,y-15,()=>{crew(c,0,0);crew(c,10,3,'#d68959')},1.36)
   if(i===1)place(c,x+210,y-169,()=>crew(c,0,0),1.2)
   lit(c,u+side*4,y-118,7,'#f89349')
   const boom=u+side*7,lift=phase==='armed'||operating&&b.reduced?1:operating?clamp((v.tick-calls[0].start)/80):surge
   const ey=y+63-31*lift
   for(const sign of [-1,1])line(c,[u+side*4,y-113,boom+sign*19,ey],'#141a22ae',1.4)
   block(c,boom-23,ey,46,5,4,lift?'#d6893f':'#716054')
   if(lift)lit(c,boom,ey,16)
  }
  for(const a of l.bays??[]){
   if(a.recovered==null)continue
   const u=a.x*48,h=a.y*32
   if(a.recovered||operating){
    const q=a.recovered?'#93f2db':'#ffbc63'
    spot(c,u,h,116,43,q+'5d')
    for(let k=-2;k<=2;k++)for(let side of [-1,1])lit(c,u+42*k,h+26*side,10,q)
    if(a.recovered){
     rect(c,u-80,h-13,160,26,grad(c,u,h-13,u,h+13,'#848982','#44474b','#838379'))
     for(let j=0;j<12;j++)rect(c,u-75+13*j,h-13,2,24,'#15272693')
    }
   }
  }
 }
}
export function river(g){
 const {c,v,plate,within}=g
 atmosphere(g,'#10172c5f','#60453219')
 plate('flume',{x:40,y:37.5},520,1680,canal,1)
 for(const k of [25,56])plate('ford'+k,{x:40,y:k},440,226,ford)
 plate('north',{x:31,y:25},262,862,north,1)
 const bridge=v.landmarks[4]
 plate('span',bridge,966,566,span,1.5)
 if(within(bridge,476))wake(g,bridge.x*48,bridge.y*32)
 for(const i of [2,3]){
  const l=v.landmarks[i]
  if(l.visible&&within(l))for(const k of [-1,1])lit(c,l.x*48+k*64,l.y*32-100,9)
 }
}
