import {scatter60} from './air60.js'
// The view only receives surveyed ground. Rebuild every effect from simulation
// age, even on a seek. The bounded cache holds materials, never event locations.
const {PI,sin,cos,max,min,floor,sqrt}=Math,tau=2*PI
const clip=v=>max(0,min(1,v))
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216
}
const tiles=new Map()
// Spread cold construction across idle periods. Lack of idle time simply
// leaves the next requested texture to the normal on-demand path.
let warming=false
export function warm58(){
 if(warming||typeof requestIdleCallback!=='function')return
 warming=true
 const kinds=['hull','rubble','wall','scar','ash','slick']
 let i=0,attempts=0
 function warm(deadline){
  if(deadline.timeRemaining()>=3){
   if(i===0)glowTile()
   else if(i===1)grainTile()
   else if(i<11){if(!scatter60||i>=5&&i<8)gas((i-2)%3,i>=5&&i<8,i>=8)}
   else groundTile(kinds[(i-11)%6],floor((i-11)/6))
   i++
  }
  if(i<29&&++attempts<87)requestIdleCallback(warm)
 }
 requestIdleCallback(warm)
}
function bake(key,w,h,paint){
 let image=tiles.get(key)
 if(!image){
  const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
  cv.width=w;cv.height=h
  paint(cv.getContext('2d'))
  image=cv.transferToImageBitmap?.()??cv
  tiles.set(key,image)
 }
 return image
}
function face(c,color,p){
 c.beginPath()
 c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=color;c.fill()
}
function line(c,color,width,x,y,u,v){
 c.strokeStyle=color;c.lineWidth=width
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function fade(c,r,core,lip,edge){
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,core);g.addColorStop(.55,lip);g.addColorStop(1,edge)
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2)
}

// Top, sunlit face, far face, exposed edge. Project in tile space so a
// turned wreck still casts its shadow down the same side of the road.
const plate=['#545653','#383734','#151b1e','#b0a392']
const char=['#303135','#232224','#111315','#78685c']
const oxide=['#8a5132','#553420','#281d1c','#e4a268']
const slab=['#8d8272','#5d554d','#393337','#e0c9a7']
function beam(c,x,y,w,d,h,a,p,b=0){
 const u=cos(a),v=sin(a),z=h+b
 const top=[]
 for(const i of [-1,1,1,-1]){
  const j=top.length<4?-1:1
  top.push(x+(u*i*w-v*j*d)*.5,y+(v*i*w+u*j*d)*.5-z)
 }
 if(!b&&h>4){
  c.save();c.translate(h*.85,h*1.52)
  face(c,'#0c0d136b',top);c.restore()
 }
 for(let i=0;i<8;i+=2){
  const j=(i+2)&7,X=top[i],Y=top[i+1],U=top[j],V=top[j+1]
  if(U<X)face(c,V>Y?p[2]:p[1],[X,Y,U,V,U,V+h,X,Y+h])
 }
 face(c,p[0],top)
 for(let i=0;i<8;i+=2){
  const j=(i+2)&7
  if(top[j]-top[i]>top[j+1]-top[i+1])line(c,p[3],.92,top[i],top[i+1],top[j],top[j+1])
 }
}
function carcass(c,k,worn){
 const a=[-.57,.38,1.97][k],u=cos(a),v=sin(a)
 function part(x,y,w,d,h,p,b=0,bend=0){
  beam(c,x*u-y*v,x*v+y*u,w,d,h,a+bend,p,b)
 }
 // A slack track, a burnt-through engine bay and a skewed turret ring.
 part(0,0,67,36,10,char)
 for(const j of [-1,1]){
  part(-2,j*21,68,10,12,char)
  for(let i=-31;i<=30;i+=5){
   if(j===1&&i>11)continue
   part(i,j*21,3.6,10,2,i===-6?oxide:plate,12)
  }
 }
 part(0,0,58,33,4,plate,10)
 part(-17,0,20,28,1,char,14)
 for(let i=-26;i<-9;i+=4)part(i,0,1.8,25,.8,plate,15)
 part(26,2,7,31,2,oxide,14,.06)
 if(worn){
  // The ring has torn away from the chassis. The gun lies on the road,
  // two buckled plates protrude from the open turret well.
  part(26,24,51,5,4,plate,0,.31)
  part(46,32,8,7,4,oxide,1,.31)
  part(7,-3,19,21,1,char,14)
  part(-6,14,18,11,4,oxide,14,.21)
  part(8,-15,27,6,2,slab,14,-.53)
  part(27,1,21,4,2,oxide,15,.89)
  part(-24,-24,10,14,4,plate,3,.49)
  return
 }
 const turn=k===2?.62:-.42
 part(33,-3,40,5,4,char,13,turn)
 part(49,-3+16*sin(turn),8,8,5,plate,13,turn)
 part(6,0,27,26,7,char,14,turn)
 part(5,0,23,23,2,plate,21,turn)
 part(4,0,13,11,1.5,char,23,turn)
 part(1,-8,15,4,4,oxide,23,turn)
 part(25,26,23,8,3,char,0,.41)
 part(-24,32,13,9,2,plate,0,-.84)
}
function breach(c,k,rnd,wall,worn){
 const a=[-.42,.31,-.13][k]
 if(wall){
  // Broken faces of the breach. Rebar leans into the gap.
  for(const s of [-1,1]){
   const x=33*s,y=sin(a)*x,h=worn?(s<0?14:8):s<0?36:25
   beam(c,x,y,23,34,h,a,plate)
   beam(c,x,y,24,36,4,a,slab,h)
   beam(c,x-s*8,y,9,35,4,a,oxide,h)
   for(let j=0;j<3;j++){
    const u=x-s*9,v=y-h+8+j*4
    line(c,'#161619',2,u,v,u-s*(9+j*3),v-6)
    line(c,'#a57950',.75,u,v-.5,u-s*(9+j*3),v-6.5)
   }
  }
 }else{
  // One load-bearing corner, a punched lintel and a fallen truss.
  beam(c,0,-27,74,14,10,a,plate)
  for(let i=0;i<4;i++){
   const x=i*21-32,y=-24+x*sin(a),h=worn?5+rnd()*11:12+rnd()*28
   beam(c,x,y,10,12,h,a,i===0?slab:char)
   beam(c,x,y,12,14,3,a,oxide,h)
   line(c,'#1a1517',1.4,x-3,y-h-3,x-5,y-h-11)
   line(c,'#2c221a',1.8,x+1,y-h-3,x+3,y-h-7)
  }
  beam(c,-22,-25,36,9,4,a+.14,plate,worn?5:29)
  beam(c,29,-9,47,5,5,-.91,oxide)
 }
 for(let i=0;i<(wall?25:53);i++){
  const x=(rnd()-.5)*(wall?51:81),y=(rnd()-.5)*46+11,w=4+rnd()**2*17
  beam(c,x,y,w,3+rnd()*9,2+rnd()*7,rnd()*PI,[char,slab,plate,oxide,plate][i%5])
 }
 if(!wall){
  beam(c,4,12,61,6,4,-a,oxide,7)
  beam(c,-30,17,32,10,5,a+.9,char,6)
  beam(c,23,27,28,14,7,-.3,slab)
 }
}

// Ejecta from a blast is concentrated into irregular radial fans. Put the
// bright lip on the inside of the far slope and outside of the near slope.
function scar(c,rnd,ash,water,ice=false){
 fade(c,83,water?'#0a1019ec':ice?'#0c1521ec':'#100d10ff',water?'#121a22a0':ice?'#202d419b':'#211411b1','#110c0a00')
 const p=[],n=67,phase=rnd()*tau
 for(let i=0;i<n;i++){
  const a=i*tau/n,r=38+(water?2:9)*rnd()+6*sin(a*5+phase)+4*sin(a*9+phase*2)
  p.push(cos(a)*r*(water?1.24:1),sin(a)*r*(water?.82:1))
 }
 face(c,water?'#090e18ae':ice?'#172330bc':ash?'#18161a92':'#32231cd9',p)
 for(let i=0;i<n;i++){
  const j=2*i,l=(j+2)%(2*n),x=p[j],y=p[j+1],u=p[l],v=p[l+1]
  const light=x+y>0,s=.66+.24*rnd(),t=1.06+rnd()**3*.73
  if(water){
   if(rnd()<.7)line(c,i%3?'#85dbc586':'#b374c5a8',1,x,y,u,v)
   if(i%3===0){
    c.beginPath();c.ellipse(x*1.24,y*1.25,2+7*rnd(),1+rnd()*4,.06,0,tau)
    c.fillStyle='#081017c0';c.fill()
    line(c,'#9c9bebb0',.7,x*1.24-2,y*1.25-1,x*1.24+2,y*1.25-1)
   }
   continue
  }
  if(!ash){
   face(c,ice?(light?'#9faebf69':'#0f1a2d95'):light?'#98775483':'#17131480',[x,y,u,v,u*s,v*s,x*s,y*s])
   line(c,ice?(light?'#b7dbf998':'#5363758b'):light?'#d0a97a85':'#ab906780',rnd()*2+.4,x,y,u,v)
  }
  face(c,ice?'#1222316f':ash?'#15141558':'#382c247f',[x*.91,y*.91,u,v,x*t,y*t])
 }
 if(!water)fade(c,46,ice?'#0b0f17ed':'#0c0b0def',ice?'#14202fb7':ash?'#101113a2':'#1b1413bf','#1c120b00')
 for(let i=0;i<185;i++){
  const a=rnd()*tau,r=12+73*rnd(),x=cos(a)*r,y=sin(a)*r
  if(water){
   c.fillStyle=i%4?'#071c2a97':'#b0dcde7a'
   c.fillRect(x,y,1+rnd()*8,.42+rnd()*.7)
  }else{
   const w=.5+rnd()**4*4,h=w*(.38+rnd()*.75)
   face(c,i%3?'#110f0fc4':ice?'#5b718db6':ash?'#686664af':'#584533c9',[x-w,y+.15*h,x+.55*w,y-.4*h,x+w,y+.56*h,x,y+h])
   c.fillStyle=ice?'#ace0ff99':ash?'#aeada777':'#c6ab836d'
   c.fillRect(x-w*.56,y-h*.26,w,.61)
  }
 }
}
// Embed soot, pitting and glints into the materials once. The source-atop
// pass leaves clean alpha in the gaps between fragments.
function grainTile(){
 return bake('grain',192,128,c=>{
  const rnd=random(431),img=c.createImageData(192,128),d=img.data
  for(let i=0;i<d.length;i+=4){
   const v=rnd()<.20?179:8
   d[i]=v;d[i+1]=v*.95;d[i+2]=v*.9;d[i+3]=rnd()*42
  }
  c.putImageData(img,0,0)
 })
}
function groundTile(kind,k,worn=false){
 const scale=worn?1.5:2
 return bake(kind+k+(worn?'w':''),192*scale,128*scale,c=>{
  c.translate(96*scale,64*scale);c.scale(scale,scale*2/3)
  const rnd=random(28621+547*k)
  scar(c,rnd,kind==='ash',kind==='slick',kind==='ice')
  if(kind==='hull')carcass(c,k,worn)
  if(kind==='wall'||kind==='rubble')breach(c,k,rnd,kind==='wall',worn)
  if(kind!=='ash'&&kind!=='scar'&&kind!=='ice')for(let i=0;i<17;i++){
   const a=rnd()*tau,r=36+40*rnd()
   beam(c,cos(a)*r,sin(a)*r,3+13*rnd()**3,2+5*rnd(),3,rnd()*PI,i%4?char:oxide)
  }
  if(worn||kind==='spent'){
   // Low fragments survive after a blast or expiry. Keep their apparent
   // height below the standing shoulders and omit the live gold markers.
   const spent=kind==='spent'
   for(let i=0;i<65;i++){
    const a=rnd()*tau,r=8+rnd()*(spent?48:58),x=cos(a)*r,y=sin(a)*r
    beam(c,x,y,2+10*rnd(),1+5*rnd(),(spent?1.6:4.8)*rnd(),a+.2,i%7?char:oxide)
   }
   for(let i=0;i<6;i++){
    const a=rnd()*tau,x=cos(a),y=sin(a),u=rnd()*55-25,v=rnd()*44-22
    const length=9+19*rnd()
    line(c,'#09090ad1',2,u,v,u+x*length,v+y*length)
    line(c,'#bd9560a3',.7,u,v-.77,u+x*length,v+y*length-.77)
   }
  }
  c.globalCompositeOperation='source-atop'
  c.drawImage(grainTile(),-96,-96,192,192)
 })
}

// Turbulent density and a short sample toward the sun give each billow a
// lit crest and a sooty underside. Only the small reusable cells pay this cost.
function gas(k,flame,screen=false){
 const n=flame?112:screen?160:144
 return bake((flame?'fire':screen?'screen':'smoke')+k,n,n,c=>{
  const rnd=random(k*761+83),grid=Float32Array.from({length:1024},()=>rnd()-.5)
  function noise(x,y){
   const u=floor(x),v=floor(y),i=(u+v*32)&1023
   let a=x-u,b=y-v
   a*=a*(3-2*a);b*=b*(3-2*b)
   return (grid[i]*(1-a)+grid[(i+1)&1023]*a)*(1-b)+(grid[(i+32)&1023]*(1-a)+grid[(i+33)&1023]*a)*b
  }
  const img=c.createImageData(n,n),data=img.data,d=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,r=sqrt(x*x+y*y)
   if(r>=1)continue
   const u=x*(flame?5:3)-y*.87,v=y*(flame?2:3)
   const f=.55*noise(u,v)+.26*noise(u*2.2,v*2.2)+.15*noise(u*5.6,v*5.6)+.09*noise(u*11.3,v*11.3)
   const p=i+j*n
   if(flame){
    const heat=clip(.92-r+y*.23+f*1.65)
    data[p*4]=255;data[p*4+1]=34+250*heat;data[p*4+2]=4+239*heat**3
    data[p*4+3]=255*clip((1-r)*5)*clip(heat*2.5)
   }else{
    const q=d[p]=clip((.81-r+1.14*f)*1.5)*clip((1-r)*5)
    const lit=clip(.33-.21*y-.17*x+.91*(q-(d[p-7*n-4]||0))+.76*(q-(d[p-2*n-1]||0)))
    data[p*4]=screen?104+150*lit:19+159*lit
    data[p*4+1]=screen?123+130*lit:20+147*lit
    data[p*4+2]=screen?136+112*lit:24+130*lit
    data[p*4+3]=255*clip(q*1.6)
   }
  }
  c.putImageData(img,0,0)
 })
}
// Independently lit billows have a transparent border. The scatter
// atlas supplies fuel and white screen variants in the same footprint.
function vapour(c,k,screen,x,y,w,h,opacity){
 if(!scatter60)return stamp(c,gas(k,false,screen),x,y,w,h,opacity)
 c.globalAlpha=opacity
 c.drawImage(scatter60,k*160,screen?160:0,160,160,x-w,y-h,w*2,h*2)
}
function stamp(c,img,x,y,w,h,opacity){
 c.globalAlpha=opacity
 c.drawImage(img,x-w,y-h,w*2,h*2)
}
// Reuse the ground fire and soot textures as moving pockets at the
// leading edge of large detonations. Keep the hot core unoccluded as it
// first expands, then turn the sunlit smoke over it as the gases cool.
export function surge59(c,a,p){
 const k=Math.floor(a.x+a.y)%3,r=a.s*(13+28*p),h=(44+40*p)*a.s
 for(let i=0;i<4;i++){
  const f=clip((p-i*.036)*1.26),b=f*(1-f)*4
  if(b<.02)continue
  const x=a.x+(i-1.5)*r*.78+f*f*21
  const y=a.y-h*(.18+.74*f)*(i===1||i===2?1:.63)
  vapour(c,(i+k)%3,false,x,y,r*1.24,r*1.63,b*(.19+.76*f))
  if(f<.64)stamp(c,gas((i+k)%3,true),x+r*.04,y+r*.34,r*.91,r*1.13,b*(.64-f)*1.54)
 }
}
function glowTile(){
 return bake('glow',96,96,g=>{
  g.translate(48,48);fade(g,48,'#fff9cbff','#fc59054d','#ee320000')
 })
}
function burn(c,x,y,r,t,k,z,animate){
 const heat=clip((100-t)/54),u=animate?t*.1:0
 const pulse=1+.09*sin(13*u+k*4)+.06*cos(24*u+k)
 const size=r*(.55+.45*heat)*pulse
 const lift=clip((t+5)/22)*heat
 // A narrow soot column stays attached to the wreck while the bank drifts.
 const countSoot=animate&&z>.48?3:1
 for(let i=0;i<countSoot;i++){
  const p=countSoot===1?.48:(u*.64+k*.23+i/countSoot)%1
  const w=r*(.35+.54*p)
  vapour(c,(i+k)%3,false,x+r*.12*sin(k+u*1.6+p*4),y-r*(.42+1.46*p),w,w*1.19,lift*.66*4*p*(1-p))
 }
 stamp(c,glowTile(),x,y-r*.21,r*1.16,r*.87,heat*.91)
 const count=z>.56&&animate?3:1
 for(let i=0;i<count;i++){
  const a=u*1.53+i*.37+k*.4,f=i?a-floor(a):.45+.19*sin(16*u+k)
  const w=size*(i?.24:.42),h=w*(1.15+.57*f),dx=i?r*(i===1?-.39:.35):0
  stamp(c,gas((i+k+(i?floor(a):0))%3,true),x+dx+r*.12*f,y-h*(.25+.52*f),w,h,heat*(i?4*f*(1-f):1))
 }
 if(animate&&z>.71){
  c.globalAlpha=heat;c.fillStyle='#ffe4a0'
  for(let i=0;i<5;i++){
   const f=(u*.92+i*.21+k*.32)%1
   c.fillRect(x+r*(.45*sin(i*11+f*2)+.32*f),y-r*(.33+f),1.7*(1-f),2.9*(1-f))
  }
 }
}

// Broken amber shoulders indicate a shot obstruction. The pale dashed
// contour instead shows the effective smoke radius, including its drift.
function contour(c,z,smoke){
 c.globalAlpha=1
 if(smoke)c.setLineDash([4/z,6/z])
 c.lineWidth=(smoke?2.3:3)/z;c.strokeStyle='#0d1016a8';c.stroke()
 c.lineWidth=(smoke?1:1.42)/z;c.strokeStyle=smoke?'#ebdfc6bb':'#ffdc9ae8';c.stroke()
}
export function ground58(c,ruins,within,tick,z,animate,show=true,map){
 if(!ruins?.length)return
 c.save()
 let marked=false
 if(show)c.beginPath()
 for(const a of ruins){
  const t=tick-a.born,r=a.r*48
  if(t<0||!within(a,3.3*r))continue
  const x=a.x*48,y=a.y*32,kind=a.kind
  const k=((floor(x)*11+floor(y)*17+a.born)>>>0)%3
  const hard=kind==='hull'||kind==='rubble'||kind==='wall',cover=hard&&t<900
  const spent=hard&&!cover||a.wear59===2,worn=cover&&a.wear59===1
  const opacity=cover?(t<100?1:.79+.12*clip((900-t)/54)):spent?.58:kind==='slick'?.84:.9
  const ice=(map===4||map===6)&&kind==='scar'
  stamp(c,groundTile(spent?'spent':ice?'ice':kind,k,worn),x,y,r*2,r*4/3,opacity)
  if(hard&&t<100&&!a.slab61&&!a.cook61)burn(c,x,y-r*.22,r,t,k,z,animate)
  if(cover&&show&&r*z>6){
   marked=true
   for(let j=0;j<4;j++){
    const angle=(j+.5)*PI/2
    const arc=(worn?.145:.285)*(.42+.58*clip((900-t)/70))
    c.moveTo(x+cos(angle-arc)*r,y+sin(angle-arc)*r*2/3)
    c.ellipse(x,y,r,r*2/3,0,angle-arc,angle+arc)
   }
  }
 }
 if(marked)contour(c,z,false)
 c.restore()
}
export function smoke58(c,haze,within,tick,z,animate,show=true,cinema=false){
 if(!haze?.length)return
 c.save()
 let marked=false
 if(show)c.beginPath()
 for(const a of haze){
  const t=tick-a.born,r=48*a.r
  if(t<0||tick>=a.until||!within(a,r*2.7))continue
  const x=a.x*48,y=a.y*32,density=(cinema?1:.73)*(.5+.5*clip(t/9))*(.32+.68*clip((a.until-tick)/27))
  const k=a.born%3,u=animate?t*.1:0
  const vx=max(-.64,min(.64,(a.dx||0)*36)),vy=max(-.38,min(.38,(a.dy||0)*24))
  // A canister throws a low pale screen, burnt fuel climbs in a sooty
  // column. Both contours show the same mechanical field, never anyone in it.
  const count=animate&&z>.5?(scatter60?4:5):3,screen=a.screen
  vapour(c,k,screen,x,y,r*1.18,r*.74,density*(screen?.44:.28))
  for(let i=0;i<count;i++){
   const p=(u*.29+i/count+k*.29)%1,b=4*p*(1-p)
   const side=(screen?.48:.23)*sin(2.4*i+k+u*.61)
   const w=r*(.45+.57*p),lift=screen?.54:1.04
   vapour(c,(i+k)%3,screen,x+r*(side+vx*p*p),y+r*(vy*p*p-lift*p-.14),
    w,w*(screen?.76:.96),density*b*(count===3?.48:count===4?.53:.39))
  }
  if(show&&r*z>10){
   marked=true
   c.moveTo(x+r,y);c.ellipse(x,y,r,r*2/3,0,0,tau)
  }
 }
 if(marked)contour(c,z,true)
 c.restore()
}

// The floor warning uses the exact damaging footprint and the clock of the
// upcoming impulse. Smoke, masonry and embers stay visible in film view.
export function dangerView61(c,queue,within,tick,z,animate,show){
 for(const a of queue){
  if(!within(a,180))continue
  const x=a.x*48,y=a.y*32,r=a.r*48,isSlab=a.kind==='slab',fire=a.kind==='burn'
  const t=clip(1-(a.at-tick)/(isSlab?8:18))
  c.save()
  if(!isSlab){
   const k=(floor(x)+floor(y))%3
   burn(c,x,y-5,fire?48:18+18*t,fire?max(10,100-(a.until-tick+4)*4):13+12*t,k,z,animate)
  }else if(animate){
   const dx=(a.ox-a.x)*48*(1-t),dy=(a.oy-a.y)*32*(1-t)
   c.fillStyle='#100e0c';c.globalAlpha=.22+t*t*.44
   c.beginPath();c.ellipse(x+dx+(1-t)*23,y+dy+(1-t)*24,24,10,0,0,tau);c.fill()
  }
  if(show){
   c.globalAlpha=1;c.translate(x,y);c.scale(1,2/3)
   c.setLineDash([8/z,5/z]);c.beginPath();c.arc(0,0,r,0,tau)
   c.lineWidth=3.4/z;c.strokeStyle='#1d100ac9';c.stroke()
   c.lineWidth=1.6/z;c.strokeStyle='#ff8e57ee';c.stroke()
   if(!fire){
    c.setLineDash([]);c.lineWidth=3/z;c.strokeStyle='#ffe3a3'
    c.beginPath();c.arc(0,0,r,-PI/2,t*tau-PI/2);c.stroke()
   }
  }
  c.restore()
 }
}
export function fallView61(c,queue,within,tick,z){
 for(const a of queue){
  if(a.kind!=='slab'||!within(a,180))continue
  const t=clip(1-(a.at-tick)/8)
  const x=a.ox+(a.x-a.ox)*t,y=a.oy+(a.y-a.oy)*t,angle=Math.atan2(a.y-a.oy,a.x-a.ox)
  c.save();c.translate(x*48,y*32-58*(1-t*t)-15*t*(1-t));c.scale(1,2/3)
  beam(c,0,0,11+7*t,38-8*t,10,angle+t*1.3,slab,1)
  if(z>.49)for(let j=0;j<6;j++){
   const theta=angle+j*2.4,r=(12+22*t)*(1+j*.1)
   beam(c,r*cos(theta),r*sin(theta),7,4+j,6,theta-t*4,j===1?oxide:slab,1)
  }
  c.restore()
 }
}
export function breachView61(c,e,z,show){
 const {nx,ny}=e.breach61,angle=Math.atan2(ny,nx)
 c.save();c.scale(1,2/3)
 if(show){
  c.beginPath();c.arc(0,0,78,angle-PI/4,angle+PI/4)
  c.lineWidth=4/z;c.strokeStyle='#1d100ac9';c.stroke()
  c.lineWidth=2/z;c.strokeStyle='#e78856';c.stroke()
 }
 if(z>.48){
  for(let i=-2;i<=2;i++){
   const r=54+3*cos(i*8)
   beam(c,nx*r-ny*i*7,ny*r+nx*i*7,11,9,7,angle+i*.36,i===1?oxide:slab,1)
  }
 }
 c.restore()
}
