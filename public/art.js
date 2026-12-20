import {enamel60,pigment60} from './finish60.js'
// Riftline | orthographic foundry. Live mesh bakes and the Seventh Day atlas.
import {loadSurface} from './prometheus.js'
import {roofline} from './roofline.js'
import {drawMachinery} from './machinery.js'
import {colors, col} from './ui.js'
import {waterAt} from './world.js'
import {body59,foot59,warmBody59} from './body59.js'
import {damagePlume} from './fx.js'
import {forge,forgeURL} from './forge.js'
import {seventh,readyFor,sheetFor,requestAtlas} from './units/seventh.js'
// Pixel coordinates are relative to the ground under the centre of the object.
export const ART_BOUNDS = {
  core:[91,110,56], refinery:[77,100,47], reactor:[58,86,36],
  factory:[80,89,47], barracks:[66,65,40], turret:[47,58,32],
  radar:[57,98,34], lab:[73,100,52], satellite:[71,116,46], spire:[54,113,35], miner:[33,34,21],
  block:[70,94,46], engineer:[16,27,11], rifle:[14,23,9], rocket:[16,25,10], buggy:[28,28,18],
  tank:[39,42,24], artillery:[44,51,26], mech:[28,46,20],
  airfield:[81,89,48], dock:[85,90,56], wall:[27,36,18], flak:[44,62,30],
  coil:[48,98,34], blade:[50,112,36], hail:[65,72,34], bridge:[66,42,42],
  landing:[46,42,30], marine:[19,28,9], cutter:[54,50,34], carrier:[80,72,50],
  guard:[21,31,9], scout:[22,29,9], tide:[33,40,23], anvil:[39,47,25],
  ghost:[33,34,19], peregrine:[39,43,23], bellwether:[73,120,6],
  breaker:[76,70,53], veil:[58,88,5], undertow:[63,53,45],
  fighter:[39,68,5], shrike:[45,75,5], lift:[53,83,6], goliath:[65,61,39], mole:[46,61,32]
}
const TAU=Math.PI*2, X=2/3, Z=Math.sqrt(1-X*X)
const STEEL=0x647077, GUN=0x3e4a51, BLACK=0x1c252b, RUBBER=0x151b21,
  LIGHT=0xc8c4b3, SILVER=0x949d9d, RUST=0x86533a, YELLOW=0xf5ab43, RED=0xce5030,
  BLUE=0x294557, COOL=0x13313e, TEAM=-1, GLOW=-2, LAMP=-3, ALERT=-4, WHITE=-5,
  BROWN=0x59463d, MESH=0x293137
// Keep buildings out of the rotating unit atlas. A long fight should never
// force the game to rebuild a command centre when the camera returns home.
const buildings=new Map(),rotating=new Map()
// Borrow a visible facade for this frame only. Eviction closes bitmaps.
export function remains(kind,color){return buildings.get(kind+color+':-1:0')}
const buildingLimit=40,rotatingLimit=370
// The 192-unit cap plus all 24 turret headings for all three teams must
// fit even on the larger software fallback. The largest 264 packed cells
// together fit under 19 MiB. Keep the handle cap for smaller poses.
export const FORGE_ROTATING_BYTES=19*1024*1024
const activePoses=192+24*3
const spriteBytes=img=>img.canvas.width*img.canvas.height*4
let rotatingBytes=0,underPressure=false
function buildMesh(kind, motion){
 const faces=[], markers=[]
 const push=(tone,...v)=>faces.push([tone,v])
 function layer(a,b,m){
  for(let i=0,j=a.length-1;i<a.length;j=i++)push(m,a[j],a[i],b[i],b[j])
 }
 function extrude(fn,z,h,m,b=0,top=m,pitch=0){
  const a=fn(z,0), c=fn(z+h,pitch+b)
  if(b>0){
   const v=fn(z+h-b,pitch)
   layer(a,v,m)
   layer(v,c,top)
  }else layer(a,c,m)
  push(top,...c)
 }
 // Cut corners and bevels are real geometry, so details survive rotation.
 function box(x,y,z,w,d,h,m,c=0,b=0,top=m,taper=0,r=0){
  const cs=Math.cos(r), sn=Math.sin(r)
  extrude((zz,k)=>{
    let a=Math.max(0.1,w*.5-k), f=Math.max(0.1,d*.5-k), g=Math.min(c,a*.95,f*.95)
    return (g?[[g-a,-f],[a-g,-f],[a,g-f],[a,f-g],[a-g,f],[g-a,f],[-a,f-g],[-a,g-f]]:
      [[-a,-f],[a,-f],[a,f],[-a,f]]).map(([u,v])=>[x+cs*u-sn*v,y+sn*u+cs*v,zz])
  },z,h,m,Math.min(b,h*.9),top,taper)
 }
 function cyl(x,y,z,r,h,m,b=0,top=m,taper=0,n=12){
  extrude((zz,k)=>Array.from({length:n},(_,i)=>{
   let a=TAU*(i+.5)/n,t=Math.max(.1,r-k)
   return [x+Math.cos(a)*t,y+Math.sin(a)*t,zz]
  }),z,h,m,Math.min(h*.9,b),top,taper)
 }
 function beam(a,b,r,m,n=6){
  let [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z,L=Math.hypot(dx,dy,dz)||1,l=Math.hypot(dx,dy)
  let ux=l?-dy/l:1,uy=l?dx/l:0,vx=-dz*uy/L,vy=dz*ux/L,vz=l/L
  const ring=P=>Array.from({length:n},(_,i)=>{
   const c=r*Math.cos(i*TAU/n),s=r*Math.sin(i*TAU/n)
   return [P[0]+ux*c+vx*s,P[1]+uy*c+vy*s,P[2]+vz*s]
  })
  const p=ring(a),q=ring(b)
  layer(p,q,m);push(m,...p.reverse());push(m,...q)
 }
 function vent(x,y,z,w,d,side=false){
  box(x,y,z,w,d,1.35,STEEL,.7,.35,BLACK)
  const n=Math.floor((side?w:d)/2.4)
  for(let j=1;j<n;j++)box(side?x+(j/n-.5)*w:x,side?y:y+(j/n-.5)*d,z+1.35,side?.9:w-2,side?d-2:.9,.65,SILVER)
 }
 function fan(x,y,z,r){
  cyl(x,y,z,r+1,2,SILVER,.8,STEEL)
  cyl(x,y,z+2,r-.6,.25,RUBBER)
  for(let j=0;j<8;j++){
   const a=TAU*j/8
   box(x+r*.47*Math.cos(a),y+r*.47*Math.sin(a),z+2.25,r*.71,r*.16,.45,STEEL,0,0,STEEL,0,a+.4)
  }
  cyl(x,y,z+2.5,r*.2,.9,LIGHT)
 }
 function panel(x,y,z,w,d,m=LIGHT){
  box(x,y,z,w,d,.85,m,.75,.32)
 }
 function slab(x,y,w,d){
  box(x,y,.1,w,d,3.2,BROWN,6,1,GUN)
  box(x,y,3.3,w-2,d-2,2,BLACK,5,.9,STEEL)
  for(let a of [-1,1]){
   for(let b of [-1,1]){
    box(x+a*(w/2-8),y+b*(d/2-7),4,8,9,4,GUN,2,1,SILVER)
    box(x+a*(w/2-8),y+b*(d/2-7),8,4,2,.4,LAMP)
   }
   box(x+a*(w/2-2),y,4,2,d*.42,2,TEAM)
   for(let i=-1;i<2;i++){
    box(x+a*(w/2-4),y+i*d*.125,5.4,4,2,.65,BLACK)
    box(x+a*(w/2-4),y+i*d*.125,6.05,2,1,.3,LIGHT)
   }
   for(let i=0;i<4;i++){
    let at=x+a*(w/2-11-3*i)
    box(at,y+d/2-4,5.42,1.8,5,.6,i%2?BROWN:YELLOW,0,0,i%2?BROWN:YELLOW,0,a*.35)
   }
  }
 }
 function mast(x,y,z,h){
  cyl(x,y,z,3.6,h*.15,BLACK,1,GUN,0,7)
  cyl(x,y,z,1.28,h,GUN,.3,SILVER,.55,6)
  cyl(x,y,z+h*.65,1.8,3.5,LIGHT,0,LIGHT,0,6)
  cyl(x,y,z+h,1.35,2,ALERT)
  markers.push([x,y,z+h+1,ALERT,3])
 }
 function stack(x,y,z,r,h,hot=false){
  cyl(x,y,z,r,h,STEEL,.9,SILVER,r*.22,10)
  for(let i of [.08,.4,.76,.9])cyl(x,y,z+h*i,r*(1.04-.2*i),h*.065,i==.76?TEAM:BLACK,.65)
  cyl(x,y,z+h-.8,r*.8,1.6,SILVER,.5,hot?ALERT:BLACK)
  if(hot)markers.push([x,y,z+h+1,ALERT,r])
 }
 function garage(x,y,z,w,h){
  box(x,y,z,w,4,h,BLACK,1,.8)
  box(x,y+2,z,w-4,.5,h-2,MESH)
  for(let i=2;i<h-3;i+=2)box(x,y+2.6,z+i,w-5,.65,.5,GUN)
  box(x,y+2,z+h-3,w,2,3,TEAM,0,.6)
  for(let s of [-1,1]){
   box(x+s*(w/2+1),y,z,4,7,h+2,GUN,1,1,STEEL)
   box(x+s*(w/2+1),y+3.6,z+3,2,.4,h-3,YELLOW)
   for(let i=3;i<h-2;i+=4)box(x+s*(w/2+1),y+4,z+i,2,.5,1.6,BLACK)
   box(x+s*(w/2+1),y+3,z+h,2,3,1.35,WHITE)
  }
 }
 function tower(x,y,z,w,d,h){
  box(x,y,z,w,d,h*.65,GUN,5,1,STEEL,2)
  box(x,y,z+h*.5,w-2,d-2,h*.14,TEAM,5,.7)
  box(x,y,z+h*.64,w-4,d-4,h*.22,COOL,3,.4)
  for(let k=0;k<5;k++)
   box(x+(k-2)*w*.14,y+(d-4)*.5,z+h*.7,w*.1,1,h*.085,GLOW)
  box(x,y,z+h*.86,w+2,d+2,h*.14,STEEL,5,1.6,LIGHT)
  panel(x,y,z+h,w*.69,d*.6,SILVER)
 }
 function pipe(x,y,xx,yy,h,r,m){
  beam([x,y,h],[xx,yy,h],r,m,8)
  for(let a of [.15,.75])beam([x+(xx-x)*a,y+(yy-y)*a,h],[x+(xx-x)*(a+.06),y+(yy-y)*(a+.06),h],r+1,GUN)
 }
 function tire(x,y,r){
  const s=Math.sign(y)
  beam([x,y-s*2.7,r],[x,y+s*2.7,r],r,RUBBER,10)
  beam([x,y+s*2.7,r],[x,y+s*3.3,r],r*.65,GUN,8)
  beam([x,y+s*3.3,r],[x,y+s*3.7,r],r*.33,SILVER)
 }
 function running(L,W){
  for(let s of [-1,1]){
   const y=s*(W/2-3)
   box(0,y,0,L,7,7,RUBBER,2,1,BLACK)
   for(let i=-L/2+4;i<L/2-2;i+=6){
    beam([i,y,3.5],[i,y+s*3.8,3.5],2.9,STEEL,8)
    beam([i,y+s*3.8,3.5],[i,y+s*4,3.5],1.8,BLACK)
   }
   box(0,y,6,L+1,8,3,STEEL,2,1,LIGHT)
   for(let i=-1;i<2;i++)panel(i*(L/3-.5),y,9,(L-4)/3,6,i===0?TEAM:GUN)
  }
 }
 function nose(x,w,z){
  for(let s of [-1,1])box(x,s*w,z,2.8,3.1,1.7,WHITE,.3)
 }
 function lens(x,y,z,r){cyl(x,y,z,r,1.1,GLOW);markers.push([x,y,z+1,GLOW,r*1.8])}
 function boom(x,y,z,length,size=1){
  beam([x,y,z],[x+length,y,z+.75],size,SILVER)
  beam([x,y,z],[x+length*.44,y,z+.3],size*1.55,BLACK)
  beam([x+length*.83,y,z+.6],[x+length,y,z+.75],size*1.4,GUN)
 }
 switch(kind){
 case 'block': {
  // An inhabited frontage and its low service wing share an octagonal
  // foundation. Storeys and roof furniture identify three district plans.
  // The failed storeys are new meshes, sharing the intact block's
  // footprint, depth buffer, shadow pass and bounded building cache.
  const fracture=motion>=12?2:motion>=8?1:0
  const market=fracture?motion===11||motion===13:motion===6||motion===7,armored=market?motion===7:motion>=3
  if(fracture)motion=market?0:motion%4
  motion%=3
  const stone=0xab9d86, glass=0x24373e, stucco=0xc2b59e, oxide=0x9c533a
  const floors=[4,2,3][motion], roof=9+floors*10
  box(0,0,0,96,84,3,BLACK,11,1,STEEL)
  box(0,0,3,92,80,2,stone,9,.7,stone)
  for(const side of [-1,1]){
   box(0,side*36,5,75,3,1,SILVER,1)
   for(const dx of [-28,25])box(dx,side*36,6,10,3,2,GUN,1,.35,TEAM)
  }
  if(fracture){
   const terminal=fracture===2,ash=0x3f3832,broken=0x827769,concrete=0xaca08e
   // A breached end wall, exposed decks, sheared columns and twisted bars.
   // Slabs cast real shadows into the room below and over the street.
   function shell(x,y,w,d,n){
    const back=y-d*.5,front=y+d*.5,left=x-w*.5,right=x+w*.5
    box(x,y,5,w,d,1,ash)
    box(x,back,6,w,3,10*n-2,broken)
    box(left,y,6,3,d,10*n-1,stone)
    for(let j=0;j<n;j++){
     const h=6+j*10
     box(x-w*.15,y,h,w*.68,d,2,concrete,1,.7,broken)
     box(x+w*.34,y-d*.24,h,w*.32,d*.52,2,concrete,.7,.5,broken)
     box(x,y-4,h+1,w*.88,2.4,8,ash)
     box(x-w*.25,front,h+1,w*.51,2.5,9,stone,.6,.4,concrete)
     for(let k=1;k<=2;k++)box(left+w*k*.16,front+1.3,h+2,4.5,1.2,5,glass)
     for(const a of [-1,1]){
      const xx=a<0?left:right
      box(xx,back,h,3,4,10,stucco)
      box(xx,front,h,3,4,10,concrete)
     }
     if(j===n-1){
      // Jagged lip around a burnt central opening. Keep the same outer
      // grid as the surviving rooms, with protruding bars in silhouette.
      const cut=[.94,.88,.68,.42,.33,.28,.47,.38]
      for(let k=0;k<8;k++){
       const u=left+(k+.5)*w/8,depth=d*cut[k]
       box(u,back+depth*.5,h+10,w/8+.04,depth,1.7,concrete,0,0,broken)
       box(u,back+depth*.88,h+11.7,w/8,depth*.24,.45,k%3?ash:BROWN)
       if(k%2)beam([u,back+depth-2,h+11],[u-3,back+depth+4,h+17-k*.7],.68,RUST,4)
       box(u,back+2+k%4,h+11.7,w/7,k%3+3,k%3+1,broken,.3,.4,concrete,.3,k)
      }
      for(let k=0;k<4;k++)beam([x-4*k,front-2,h+9],[x+1-5*k,front+1,h+12+k],.6,RUST,4)
      beam([right,back,h+9],[x+5,front,h+2],1.7,GUN,4)
     }
    }
   }
   function spill(x,y,z,count){
    for(let i=0;i<count;i++){
     const a=i*2.4,r=Math.sqrt(i)*4
     box(x+r*Math.cos(a),y+.78*r*Math.sin(a),z,3+(i*3)%9,2+i%4,2+(7*i)%5,
      [broken,ash,concrete,BROWN,stone][i%5],.6,.45,[ash,broken,concrete,ash,stone][i%5],.38,a)
    }
   }
   if(market){
    shell(-27,-19,26,27,terminal?1:3)
    shell(6,-20,26,27,1)
    if(!terminal)shell(-27,14,26,25,1)
    spill(-10,9,5,32)
    spill(28,-16,5,16)
    // The market awnings slump against the remains of their supports.
    for(let k=-2;k<=2;k++)box(-21+k*4,31,6,4,11,2,k%2?oxide:concrete,.4)
    beam([17,24,5],[35,14,15],1.4,STEEL)
   }else{
    shell(-13,-2,51,54,terminal?1:floors-1)
    if(!terminal){
     shell(26,-7,28,49,1)
     box(26,16,15,29,3,2,oxide,.6,.3,TEAM)
    }else spill(22,-14,5,23)
    spill(9,16,5,30)
    beam([26,24,5],[-24,4,terminal?12:21],2.2,STEEL,5)
   }
   box(13,35,6,20,4,4,GUN,.4,.3,TEAM)
   break
  }
  if(market){
   // All three shop houses, shaded stalls and the courtyard sit on the
   // original plinth. The recessed street entrances face the open square.
   const canvas=0xf3dfb9,clay=0xb65536
   box(3,9,5,53,45,.45,0xb39b75)
   for(const [x,y,n,tint] of [[-27,-19,4,stucco],[6,-20,2,0xe7cea3],[-27,14,2,0xc8734f]]){
    const h=6+10*n
    box(x,y,5,27,28,h-5,tint,1,.6)
    for(let f=0;f<n;f++){
     const z=6+10*f
     for(let j=-1;j<=1;j++){
      box(x+8*j,y+14,z+1,5,1,6,glass)
      box(x+13.5,y+8*j,z+1,1,5,6,j===0&&f===1?LAMP:BLUE)
     }
     box(x,y,z+8,29,30,1.7,stone,1,.4,canvas)
    }
    box(x,y,h,25,26,1,GUN,1)
    if(n===4){
     cyl(x-5,y-6,h+1,5.4,9,STEEL,1,SILVER)
     vent(x+6,y-5,h+1,8,9)
     mast(x+6,y+7,h+1,12)
    }else{
     box(x,y,h+1,25,23,2,clay,.5,.4)
     for(let j=-2;j<=2;j++)box(x+j*5,y,h+3,1,22,.5,oxide)
    }
   }
   for(const [x,y,dye] of [[-27,31,clay],[6,-2,0x428986],[28,17,TEAM]]){
    for(const side of [-1,1])cyl(x+side*11,y+4,5,.85,12,GUN)
    box(x,y+2,5.5,24,6,5,BROWN,.75,.7,stone)
    for(let k=-3;k<=3;k++){
     const tone=k%2?dye:canvas
     box(x+3.65*k,y,16,3.6,12,1.7,tone)
     box(x+3.65*k,y+5.4,14,3.6,1.3,2.1,tone)
    }
   }
   box(33,-19,5,19,26,18,stone,1,1,BLUE)
   for(let j=-1;j<=1;j++)box(33+5*j,-19,23,2.8,13,1,TEAM)
   for(let i=0;i<4;i++)box(4+4*(i%2),27+4*(i>>1),5,3.8,3.8,4,BROWN,.2,.4,oxide)
   cyl(3,14,5,6,2,stone,.6,0x477d80)
   cyl(3,14,7,2.2,3,stucco,.5,LIGHT)
   if(armored)for(const side of [-1,1])for(let k=-2;k<=2;k++){
    box(side*45,k*14,5,6,13,8,GUN,1,1.5,STEEL)
    box(k*15,side*37,5,14,5,8,GUN,1,1.5,TEAM)
   }
   break
  }
  // Recessed shop fronts, sun shades and a street-facing canopy
  box(-13,-2,5,52,55,roof-5,stone,2,1,stucco)
  for(let i=0;i<floors;i++){
   const h=10+i*10
   box(-13,-2,h+6,55,58,2,STEEL,2,.5,stucco)
   for(let j=0;j<5;j++){
    const lit=(i*11+j*7+motion)%9===1
    box(-33+j*10,25.8,h,7,1.3,5,glass)
    box(-32+j*10,26.6,h+1,4.6,.6,2.6,lit?LAMP:BLUE)
    box(13,-22+j*10,h,1.5,7,5,glass)
    if(lit)box(14,-21+j*10,h+1,.5,3,2,LAMP)
   }
  }
  for(let x of [-37,-16,10])box(x,27,6,2.5,3,roof-6,x===-16?oxide:stucco,.3,.5)
  box(-23,27,5,11,2,9,BLACK)
  box(-23,29,14,17,9,2,oxide,1,.5,TEAM)
  box(-23,32,5,16,5,1.6,STEEL)
  box(-13,-2,roof-1,55,58,3,stone,2,.8,stucco)
  box(-13,-2,roof+2,49,52,1,GUN,1)
  box(-26,-15,roof+3,18,18,8,stone,1,.8,LIGHT)
  vent(-25,-14,roof+11,11,10)
  for(let j of [0,1])fan(-27,6+j*11,roof+3,4)
  for(let j of [0,1,2])box(-6,-16+j*12,roof+3,19,10,2,BLACK,.5,.4,BLUE)
  // Lower freight hall, with a loading door, buttresses and exhaust risers.
  box(26,-4,5,29,59,17,stone,2,1,oxide)
  garage(26,25,5,21,14)
  for(let k=-2;k<=2;k++)box(41,k*11-4,5,2,2.5,18,STEEL)
  box(26,-4,22,33,62,2,STEEL,2,.5,SILVER)
  for(let k=0;k<7;k++)box(26,-29+k*8,24,29,7,1.4,GUN,.6,.4,k%3?STEEL:BLUE)
  if(motion===1){
   for(let x of [18,30])stack(x,-23,25,5,28)
   mast(-27,-18,roof+11,13)
  }else{
   mast(-1,16,roof+3,18)
   vent(26,-20,25,19,13)
  }
  for(const k of [-1,1])box(26+k*7,27,18,4,2,1.2,LAMP)
  if(armored){
   // A completed fortification closes the open approaches with angled
   // composite shutters. Leave the street doors and firing slits clear.
   for(const side of [-1,1]){
    for(let k=-2;k<=2;k++){
     const x=16*k
     box(x,side*36,5,15,6,9,GUN,1.2,1.5,STEEL)
     box(side*45,x,5,6,15,9,GUN,1.2,1.5,STEEL)
     box(x,side*36,14,8,3,.7,TEAM)
     box(side*45,x,14,3,8,.7,TEAM)
    }
    for(let k of [-1,1])box(-13+24*side,-2+25*k,roof+2,6,7,5,GUN,1,1,TEAM)
   }
  }
  // Painted shelter mark, visible even when the district is unoccupied.
  box(26,9,25.6,16,16,1,BLACK,2,.25,TEAM)
  for(let i=0;i<3;i++)box(21+i*5,9,26.6,2.5,9,1,WHITE)
  break
 }
 case 'core': {
  slab(0,0,132,107)
  box(-1,-2,5,107,82,16,GUN,14,3,STEEL,3)
  for(let s of [-1,1]){
   box(s*48,-3,8,26,78,22,GUN,6,3,SILVER,2)
   for(let i=-1;i<=1;i++)panel(s*48,-3+i*20,30,16,18,i?LIGHT:TEAM)
   vent(s*48,16,31,10,12)
   box(s*47,33,7,22,10,17,STEEL,3,1,TEAM)
   for(let i=0;i<3;i++)box(s*47,38,10+i*4,13,1,2,BLACK)
   pipe(s*34,4,s*34,30,23,2.5,YELLOW)
   stack(s*43,-32,25,6,18)
   box(s*23,32,12,11,18,12,STEEL,2,1.2,LIGHT)
   panel(s*23,32,24,6,12,TEAM)
  }
  box(0,40,3,36,27,3,GUN,2,.5,SILVER)
  for(let i=-12;i<=12;i+=4)box(i,43,6,1.5,18,.45,GUN)
  garage(0,34,6,30,17)
  cyl(0,-2,20,37,18,GUN,2,STEEL,3,8)
  cyl(0,-2,34,34,6,TEAM,1,TEAM,0,8)
  cyl(0,-2,40,31,8,BLACK,1,STEEL,0,8)
  for(let i=0;i<8;i++){
   let a=TAU*i/8
   box(Math.cos(a)*29,-2+Math.sin(a)*29,40,4,16,6,BLUE,0,0,BLUE,0,a)
   box(Math.cos(a)*31.5,-2+Math.sin(a)*31.5,42,1,12,2,GLOW,0,0,GLOW,0,a)
  }
  cyl(0,-2,48,36,7,STEEL,2,LIGHT,1,8)
  cyl(0,-2,55,26,1.5,GUN,0,GUN,0,8)
  cyl(0,-2,56.5,23,1.2,TEAM,0,TEAM,0,8)
  cyl(0,-2,57.7,19,2.3,GUN,.9,STEEL,0,8)
  for(let i=-1;i<=1;i++)panel(0,-2+i*6,60,18-4*Math.abs(i),3,LIGHT)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   box(30*Math.cos(a),-2+30*Math.sin(a),55,3,7,.6,GUN,0,0,GUN,0,a)
   box(31*Math.cos(a),-2+31*Math.sin(a),55.6,1,5,.4,TEAM,0,0,TEAM,0,a)
  }
  tower(-12,-29,32,40,22,37)
  vent(-13,-29,70,18,9,true)
  mast(-25,-28,69,32)
  mast(-2,-28,69,18)
  mast(26,-26,41,33)
  lens(0,29,24,3)
  for(let i=0;i<5;i++)box((i-2)*4,35,23,2,4,1,i===2?LAMP:BLACK)
  for(let x of [-57,57])for(let j=-1;j<=1;j++)box(x,j*12,12,3,4,13,GUN,.4,.55,YELLOW)
  break
 }
 case 'reactor':{
  slab(0,0,76,70)
  cyl(0,-2,5,32,11,GUN,2,STEEL,2,8)
  cyl(0,-2,16,25,36,BLACK,2,GUN,-1)
  for(let i=0;i<4;i++)cyl(0,-2,20+i*7,26.6,3,i===1||i===3?GLOW:TEAM,.35)
  for(let i=0;i<8;i++){
   let a=i*TAU/8
   box(Math.cos(a)*26,Math.sin(a)*26-2,9,11,8,43,STEEL,1,1,LIGHT,1,a)
   box(Math.cos(a)*31,Math.sin(a)*31-2,13,4,5,17,GUN,1,.7,YELLOW,0,a)
  }
  cyl(0,-2,52,32,6,STEEL,2,LIGHT,2,12)
  cyl(0,-2,58,26,5,GUN,1,TEAM,1,12)
  cyl(0,-2,63,21,2,BLACK,.7)
  cyl(0,-2,65,18,2,TEAM,.6)
  cyl(0,-2,67,14,1,GLOW)
  cyl(0,-2,68,9,1.1,WHITE)
  markers.push([0,-2,69,GLOW,24])
  for(let s of [-1,1]){
   box(s*29,19,5,13,21,10,GUN,2,2,YELLOW)
   vent(s*29,19,15,8,13)
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12
   box(Math.cos(a)*26.5,Math.sin(a)*26.5-2,58,3,6,1.2,GUN,.5,.4,SILVER,0,a)
  }
  break
 }
 case 'refinery':{
  slab(0,0,110,91)
  box(-21,-2,5,55,71,19,BLACK,5,2,STEEL)
  box(12,-11,5,69,62,18,STEEL,4,2,SILVER)
  for(let y of [-25,9]){
   cyl(-33,y,11,16,35,GUN,2,SILVER)
   for(let h of [18,34,39])cyl(-33,y,h,17,3,h===34?TEAM:STEEL,1)
   cyl(-33,y,46,14,7,SILVER,2,LIGHT,3)
   cyl(-33,y,53,7,2,GUN,.6)
   lens(-33,y,55,4)
  }
  box(15,24,4,42,57,3,GUN,2,1,STEEL)
  for(let s of [-1,1]){
   box(15+s*18,30,6,5,38,4,BLACK,1,.5,YELLOW)
   for(let j=0;j<6;j++)box(15+s*18,17+j*6,10,5,2,.45,BLACK)
  }
  for(let i=0;i<9;i++)box(15,14+i*4,7,27,2,1,i%3?SILVER:BLACK)
  garage(15,17,8,34,19)
  tower(18,-5,21,46,33,20)
  stack(27,-28,19,8,49,true)
  stack(7,-28,19,8,60,true)
  pipe(-17,6,-17,-32,38,3,RUST)
  pipe(-17,-24,9,-24,38,3,RUST)
  for(let s of [1,-1])box(15+s*21,27,8,8,20,16,GUN,1,2,LIGHT)
  vent(13,-6,42,22,11,true)
  for(let s of [-1,1]){
   for(let i=1;i<=3;i++)box(15+s*21,38,10+i*3,6,2,1.5,i===3?GLOW:BLACK)
  }
  box(-26,33,5,25,6,12,STEEL,1,1,LIGHT)
   for(let i=1;i<=3;i++)box(-30,37,5+i*3,13,1,1.4,BLACK)
  box(-20,37,11,4,1,10,TEAM)
  break
 }
 case 'barracks':{
  slab(0,0,92,72)
  for(let s of [-1,1]){
   box(s*20,-3,5,36,53,21,GUN,4,4,LIGHT,2)
   box(s*20,-6,26,27,44,4,SILVER,3,1.6,LIGHT)
   for(let a of [-12,-5,2,9,16])panel(s*20,a-6,30,23,5,a===2?TEAM:SILVER)
   garage(s*20,21,5,19,15)
   for(let i of [-16,0,16])box(s*37,i,7,5,4,15,STEEL,1,1)
  }
  box(0,-3,8,13,52,26,GUN,3,1.5,TEAM)
  vent(0,-5,34,9,29)
  mast(0,-22,34,17)
  for(let s of [-1,1]){
   box(s*20,27,5,22,10,1.5,STEEL)
   panel(s*20,27,6.5,16,5,LIGHT)
   for(let i=0;i<3;i++)box(s*20,28+i*2,6.6,16,.8,1,GUN)
   for(let i of [-1,1])box(s*20+8*i,19.4,15,2,8,6,LAMP)
  }
  break
 }
 case 'factory':{
  slab(0,0,112,93)
  box(0,-6,5,96,61,29,GUN,6,4,STEEL)
  box(3,-6,25,63,67,17,STEEL,4,4,SILVER,3)
  for(let x of [-19,-8,3,14,25]){
   box(x,-6,41,9,50,3,STEEL,1,1,LIGHT)
   panel(x,-5,44,7,15,TEAM)
  }
  for(let s of [-1,1]){
   box(s*41,-4,9,18,72,28,GUN,3,1.5,SILVER)
   for(let j=0;j<2;j++)fan(s*41,-23+j*18,37,7)
   box(s*41,19,33,15,19,9,STEEL,1,1,TEAM)
   for(let j=0;j<4;j++)box(s*41,31,11+j*5,13,2,2,BLACK)
   stack(s*41,-30,36,6,16,true)
  }
  garage(3,25,5,49,23)
  for(let i=-2;i<3;i++)panel(3+i*9,36,5.4,7,17,STEEL)
  // Tall side gantry with a suspended winch.
  for(let y of [-30,14]){
   box(-43,y,36,6,6,22,YELLOW)
   beam([-43,y+6,38],[-43,y,57],1.5,GUN)
  }
  box(-43,-8,57,8,55,6,YELLOW,1,1)
  box(-14,13,56,68,8,6,YELLOW,1,.8)
  for(let j=-40;j<20;j+=7)box(j,17,57,3,.6,4,GUN)
  box(11,13,53,12,12,12,STEEL,1,1,GUN)
  for(let i=0;i<4;i++)box(-42+i*28,34,8,3,4,12,YELLOW,1,.7)
  for(let i=-1;i<=1;i++)box(3+i*12,26,28,6,5,1.5,LAMP,1,.5)
  box(11,13,65,8,8,.5,TEAM)
  break
 }
 case 'lab':{
  // Three braced field coils around a luminous levitation chamber.
  slab(0,0,90,84)
  cyl(0,-4,5,34,10,GUN,2,SILVER,1,12)
  cyl(0,-4,15,27,5,TEAM,1,STEEL,0,12)
  cyl(0,-4,20,19,4,BLACK,1,LIGHT)
  for(let i=0;i<3;i++){
   const a=TAU*i/3-Math.PI*.5,u=Math.cos(a),v=Math.sin(a)
   cyl(25*u,25*v-4,14,7,39,STEEL,1,GUN,0,8)
   beam([29*u,29*v-4,10],[22*u,22*v-4,62],4,LIGHT)
   beam([22*u,22*v-4,62],[14*u,14*v-4,65],4,TEAM)
   for(const h of [28,44,56])cyl(25*u,25*v-4,h,7.5,3,YELLOW,1,BLACK,0,8)
   cyl(22*u,22*v-4,65,4,2,LAMP)
  }
  for(let i=0;i<10;i++){
   const a=TAU*i/10,b=TAU*(i+1)/10
   beam([22*Math.cos(a),22*Math.sin(a)-4,59],[22*Math.cos(b),22*Math.sin(b)-4,59],1.6,LIGHT)
  }
  cyl(0,-4,28,6,26,COOL,1,LAMP,0,6)
  for(const h of [31,39,47])cyl(0,-4,h,10,2,TEAM,.7,LAMP)
  markers.push([0,-4,50,GLOW,10])
  for(const sign of [-1,1]){
   box(33*sign,13,5,17,43,13,STEEL,2,1,LIGHT)
   fan(33*sign,21,18,5)
   vent(33*sign,5,18,12,11)
   box(33*sign,34,9,13,1,6,TEAM)
  }
  box(0,30,5,39,18,13,GUN,2,1,LIGHT)
  garage(0,39,5,20,11)
  for(let i=-2;i<=2;i++)box(i*6,30,18,4,1.5,1,LAMP)
  mast(-34,-24,6,52)
  break
 }
 case 'satellite':{
  // An uplink gantry, folded gold reflectors and a pair of solar wings.
  slab(0,0,78,74)
  cyl(0,0,5,33,12,GUN,2,STEEL,2,12)
  cyl(0,0,17,25,5,BLACK,1,TEAM,0,12)
  for(const dir of [-1,1]){
   box(0,dir*27,7,38,12,10,STEEL,2,1,LIGHT)
   vent(0,dir*27,17,24,8)
   box(dir*26,0,7,12,34,9,GUN,2,1,SILVER)
   for(const f of [-1,1]){
    const x=dir*14,y=12*f
    beam([x,y,19],[dir*5,4*f,51],2.8,STEEL)
    beam([x,y,19],[dir*5,-4*f,46],.98,YELLOW)
   }
   beam([0,0,45],[dir*47,0,45],2,SILVER)
   box(dir*32,0,46,30,42,2,LIGHT,1,0,BLACK)
   for(let i=0;i<3;i++)for(let j=0;j<5;j++)
    box(dir*(22+i*10),-16+j*8,48,9.05,7.2,.8,j%2?COOL:BLUE,.5,.2)
   for(const y of [-21,21])beam([dir*17,y,48],[dir*47,y,48],.7,SILVER)
  }
  cyl(0,0,22,8,42,GUN,1,BLACK)
  for(const h of [37,51,57])cyl(0,0,h,11,3,TEAM,.8,LIGHT)
  cyl(0,0,63,8,6,STEEL,1,LIGHT,-10)
  cyl(0,0,69,18,3,YELLOW,.6,LIGHT)
  cyl(0,0,72,17,2,BLACK,.4,BLUE,1)
  for(const f of [-1,1])beam([f*16,0,74],[0,0,93],1.15,SILVER)
  cyl(0,0,90,3,6,TEAM,1,LAMP)
  markers.push([0,0,96,GLOW,5])
  garage(0,28,4,18,11);mast(-30,-18,12,44)
  break
 }
 case 'radar':{
  slab(0,0,71,67)
  box(0,-1,5,57,46,14,GUN,5,2,SILVER,3)
  for(let i of [-1,1]){
   box(i*25,-1,5,10,43,12,STEEL,2,1,TEAM)
   vent(i*25,-1,17,8,26)
  }
  cyl(0,0,19,22,15,GUN,1,STEEL,7,8)
  cyl(0,0,34,16,5,TEAM,1,SILVER)
  cyl(0,0,39,12,10,BLACK,1)
  // A ribbed dish aimed above the horizon, with reflector and feed.
  const q=(r,a,d)=>[r*Math.cos(a),r*Math.sin(a)*.68+d*.733,48+d*.68-r*Math.sin(a)*.733]
  const ring=(r,d)=>Array.from({length:16},(_,j)=>q(r,j*TAU/16,d))
  const t0=ring(2,3),t1=ring(28,13),t2=ring(29,15)
  layer(t1,t0,STEEL);layer(t2,t1,GUN)
  for(let j=0;j<16;j++){
   const i=(j+1)%16
   push(j%4===0?SILVER:LIGHT,t0[j],t2[j],t2[i],t0[i])
   beam(t0[j],t2[j],.55,GUN,4)
   if(j%4===0)beam(t2[j],q(0,0,39),.68,BLACK,5)
  }
  beam(q(0,0,31),q(0,0,42),3.6,TEAM)
  markers.push([...q(0,0,42),GLOW,5])
  mast(-22,-18,18,44)
  garage(0,20,5,17,12)
  break
 }
 case 'spire':{
  for(let r=34,i=0;i<4;i++,r-=5)cyl(0,0,i*4,r,4.2,i===2?TEAM:GUN,1,STEEL,0,6)
  cyl(0,0,16,13,23,BLACK,1,SILVER,2,6)
  cyl(0,0,36,12,5,TEAM,1,TEAM,0,6)
  for(let i=0;i<3;i++){
   const a=i*TAU/3,H=[68,54,80][i],c=Math.cos(a),s=Math.sin(a)
   box(c*22,s*22,8,11,14,H,2===i?STEEL:GUN,2,1.5,LIGHT,2,a)
   box(c*26.6,s*26.6,15,2,5,H-14,TEAM,0,.1,TEAM,0,a)
   box(c*22,s*22,8+H,6,9,3,GLOW,1,.4,GLOW,0,a)
  }
  cyl(0,0,44,1,20,TEAM,0,TEAM,-10,6)
  cyl(0,0,64,11,31,TEAM,0,GLOW,10.5,6)
  for(let i=0;i<6;i++){
   const a=(i+.5)*TAU/6
   beam([11*Math.cos(a),11*Math.sin(a),64],[0,0,95],.48,GLOW,4)
   beam([11*Math.cos(a),11*Math.sin(a),64],[0,0,44],.42,SILVER,4)
  }
  markers.push([0,0,67,GLOW,24])
  break
 }
 case 'turret':{
  cyl(0,0,0,31,6,BLACK,1,STEEL,1,8)
  cyl(0,0,6,27,10,GUN,2,LIGHT,4,8)
  cyl(0,0,16,19,6,TEAM,1,TEAM)
  cyl(0,0,22,16,5,BLACK,.8,STEEL)
  box(-1,0,27,33,25,14,STEEL,5,2,LIGHT,2)
  for(let s of [-1,1]){
   boom(11,s*6,35,30,2.15)
   box(0,s*13,29,24,5,10,GUN,2,1,TEAM)
   panel(-3,7*s,41,11,3,TEAM)
  }
  vent(-7,0,41,10,10,true)
  for(let i=0;i<8;i++){
   let a=TAU*i/8
   box(Math.cos(a)*22,Math.sin(a)*22,11,7,6,6,GUN,.6,.8,STEEL,0,a)
  }
  lens(7,0,41,3)
  break
 }
 case 'miner':{
  for(let s of [-1,1]){
   for(let i of [-15,-5,13])tire(i,13*s,5.3)
   box(-2,s*13,8,43,7,5,GUN,2,1,SILVER)
   panel(-4,s*13,13,28,5,TEAM)
  }
  box(-1,0,4,46,25,9,GUN,3,1.5,STEEL)
  box(-9,0,12,25,22,8,YELLOW,2,1,GUN)
  box(-9,0,20,20,18,.8,BLACK)
  for(let i=-1;i<=1;i++){
   panel(-9+i*6,0,21,4,15,GUN)
   for(let j of [-1,1])box(-9+i*6,j*11.5,9,2,3,11,STEEL)
  }
  box(11,0,13,13,21,8,BLUE,1,1,STEEL,1)
  box(11,0,21,14,21,2,TEAM,1,.6)
  for(let s of [-1,1])box(23,8*s,2,6,13,7,YELLOW,2,1)
  box(22,0,2,4,26,4,BLACK)
  for(let i=-2;i<=2;i++)box(25,i*5,1,5,2.7,4,SILVER,.5,.5)
  nose(20,9,11)
  break
 }
 case 'tank':{
  running(39,31)
  box(-1,0,6,39,22,8,GUN,4,1.5,SILVER,1)
  vent(-14,0,14,6,14)
  cyl(0,0,14,11,3,BLACK,1)
  box(-1,0,17,23,20,7,STEEL,3,1.4,LIGHT,1)
  for(let s of [-1,1]){
   box(-2,s*9,18,17,5,6,TEAM,1,.75)
   panel(12,s*7.5,14,8,5,TEAM)
  }
  panel(-2,0,24,6,16,TEAM)
  cyl(-5,-3,24.5,3.75,1.7,GUN,.4,STEEL)
  boom(8,0,20,27,1.7)
  lens(6,4,24,1.6)
  nose(17,7,12)
  break
 }
 case 'buggy':{
  for(let s of [-1,1]){
   tire(-12,10*s,5.2);tire(11,10*s,4.6)
   box(-2,s*9,7,32,5,4,STEEL,1,1,TEAM)
   panel(-2,s*9,11,22,3,TEAM)
  }
  box(0,0,4,33,16,7,GUN,3,1,LIGHT,1)
  box(2,0,11,17,14,5,BLUE,1,1,BLACK,1)
  box(0,0,16,13,12,1.75,TEAM,2,.4)
  cyl(-7,0,16,4.8,4,GUN,1,SILVER)
  boom(-6,0,19,15,1.2)
  nose(15,5,10)
  break
 }
 case 'artillery':{
  running(39,27)
  box(-1,0,6,38,18,8,GUN,3,1,STEEL)
  for(let s of [-1,1]){
   box(-5,s*8,12,23,6,12,TEAM,1,1,LIGHT,1)
   panel(-7,s*8,24,13,4,TEAM)
  }
  beam([-14,0,15],[32,0,30],3.2,STEEL,8)
  beam([-15,0,15],[6,0,22],5.2,GUN)
  beam([26,0,28],[34,0,31],4,BLACK,8)
  beam([27,0,28.4],[29,0,29],4.3,YELLOW)
  vent(11,0,14,9,12)
  nose(17,5,12)
  break
 }
 case 'mech':{
  for(let s of [-1,1]){
   const f=motion*3*s
   box(f,8*s,0,16,9,4,BLACK,2,1,SILVER)
   beam([f,8*s,4],[5-f,9*s,14],3.5,STEEL)
   beam([5-f,9*s,14],[-2,6*s,23],4.2,BLACK)
   box(5-f,9*s,10,8,7,8,TEAM,1,1)
   box(-2,12*s,24,19,9,11,STEEL,2,1,LIGHT)
   box(-4,12*s,35,10,8,2,TEAM,1,.4)
   boom(4,12*s,27,16,1.5)
  }
  box(0,0,19,17,16,15,GUN,2,2,LIGHT,1)
  box(5,0,27,12,13,8,BLUE,2,1,TEAM)
  box(11,0,29,1,10,2,GLOW)
  vent(-5,0,34,7,10)
  break
 }
 case 'engineer':{
  // Broad ceramic helmet, twin battery pack and a short induction tool.
  // The outline and high-visibility bands remain distinct from a rifle.
  for(let side of [-1,1]){
   const stride=side*motion*3
   box(stride,side*2.6,0,5.8,3.9,3,BLACK,.55)
   beam([stride,side*2.6,2],[0,side*2,10],2,GUN)
   box(0,side*4.4,10,5,3.4,6,TEAM,.5,.7)
   beam([1,side*4.3,12],[5,side*2.5,9],1.7,YELLOW)
   cyl(-5,side*2.8,9,2.6,8,STEEL,.5,YELLOW,0,7)
  }
  box(-.4,0,7,7,8,10,TEAM,1,.9)
  box(-1,0,9,7.5,8.8,1.5,YELLOW)
  box(-6,0,11,3,9,3,BLACK,1,.4)
  cyl(0,0,16,4.3,4,BLACK,.7,STEEL,0,9)
  box(3.7,0,17,1.4,6,2,GLOW)
  cyl(0,0,19,5.3,1.7,YELLOW,.5,LIGHT,0,10)
  cyl(0,0,20,4.6,3,YELLOW,.8,YELLOW,0,10)
  box(0,0,23,7,2,.6,LIGHT)
  box(6,1,8,5,8,5,GUN,.7,.7,YELLOW)
  box(8.5,1,10,1,4,1.6,GLOW)
  break
 }
 case 'rocket':
 case 'rifle':{
  const heavy=kind==='rocket'
  // One knee down, the opposite boot planted under the forward knee.
  // Bake just the requested heading and team through the same bounded cache.
  if(motion===2){
   box(-4,3,0,5,3.6,2.5,BLACK,.5)
   beam([-4,3,1.4],[2,3,1.4],1.7,GUN)
   beam([2,3,1.4],[-1,2,6],1.9,BLACK)
   box(4,-3,0,5.7,3.8,2.6,BLACK,.5)
   beam([3.3,-3,1],[4,-3,6.2],1.9,GUN)
   beam([4,-3,6.2],[-1,-2,5],2,BLACK)
   box(-1,0,4,7,8,8,TEAM,1,1)
   for(const side of [-1,1]){
    box(1,4*side,6,5,3,5,heavy?YELLOW:TEAM,.6,.6)
    beam([1,4*side,9],[6,side,8],1.45,BLACK)
   }
   cyl(.8,0,11,4.7,5,GUN,1,heavy?SILVER:TEAM,0,8)
   box(4.8,0,12,1,6,1.65,GLOW)
   if(heavy){
    box(-4,0,5,5,9,6,STEEL,.6,1)
    beam([-8,4,12],[12,4,12],2.65,BLACK)
    beam([-3,4,12],[6,4,12],2.85,TEAM)
   }else boom(3,2,9,9,1.2)
   break
  }
  for(let s of [-1,1]){
   const f=motion*3*s
   box(f,3*s,0,5.8,3.8,3,BLACK,.5)
   beam([f,3*s,2],[0,2*s,9],1.9,GUN)
   box(1,4*s,10,5,3,6,heavy?YELLOW:TEAM,.6,.6)
   beam([1,4*s,13],[6,s,11],1.45,BLACK)
  }
  box(-1,0,7,7,8,10,TEAM,1,1)
  cyl(0,0,16,4.7,5,GUN,1,heavy?SILVER:TEAM,0,8)
  box(4,0,17,1,6,1.65,GLOW)
  if(heavy){
   box(-4,0,9,5,9,7,STEEL,.6,1)
   beam([-8,4,16],[12,4,16],2.65,BLACK)
   beam([-3,4,16],[6,4,16],2.85,TEAM)
  }else boom(3,2,12,9,1.2)
  break
 }
 }
 return {faces,markers}
}
// A small z-buffer renderer avoids painter-sort errors when the viewpoint changes.
// The mesh is shared across team colours. Bakes are synchronous, so every
// heading can reuse the same work buffers, even during idle warm-up.
const models=new Map()
let depthBuffer=new Float32Array(),shadowBuffer=new Float32Array(),inkBuffer=new Int32Array()
const rotated=[],projected=[],ground=[]
function bake(kind,color,angle,motion){
 const key=kind+'/'+motion
 if(!models.has(key))models.set(key,buildMesh(kind,motion))
 const {faces,markers}=models.get(key)
 const [rx,up,down]=ART_BOUNDS[kind]
 const scale=kind==='engineer'?4:2
 const cellW=rx*2+Math.ceil(up*.7)+4, cellH=up+down+Math.ceil(up*.38)+4
 const left=rx+2, top=up+2
 const w=cellW*scale,h=cellH*scale, size=w*h
 let canvas
 if(typeof OffscreenCanvas==='function')canvas=new OffscreenCanvas(w,h)
 else{canvas=document.createElement('canvas');canvas.width=w;canvas.height=h}
 const g=canvas.getContext('2d'),im=g.createImageData(w,h), pix=im.data
 if(depthBuffer.length<size){
  depthBuffer=new Float32Array(size);shadowBuffer=new Float32Array(size);inkBuffer=new Int32Array(size)
 }
 const depth=depthBuffer.subarray(0,size),shadow=shadowBuffer.subarray(0,size),rgb=inkBuffer
 depth.fill(-1e4);shadow.fill(0)
 // Ink is read only at covered pixels, which plot() always overwrites.
 const sn=Math.sin(angle),cs=Math.cos(angle)
 const team=parseInt(color.replace('#',''),16)||0xcccccc
 const tr=team>>16,tg=(team>>8)&255,tb=team&255
 const bright= ((tr*.46+137)<<16)|((tg*.46+137)<<8)|(tb*.46+137)
 function plot(A,B,C,ink){
  const xa=A[0],ya=A[1],za=A[2],dx=B[0]-xa,dy=B[1]-ya,dz=B[2]-za,
        ex=C[0]-xa,ey=C[1]-ya,ez=C[2]-za,det=dx*ey-ex*dy
  if(det<=.001)return
  const x0=Math.max(0,Math.ceil(Math.min(xa,B[0],C[0]))), x1=Math.min(w-1,Math.floor(Math.max(xa,B[0],C[0])))
  const y0=Math.max(0,Math.ceil(Math.min(ya,B[1],C[1]))), y1=Math.min(h-1,Math.floor(Math.max(ya,B[1],C[1])))
  const fx=ey/det,fy=-ex/det,gx=-dy/det,gy=dx/det
  const startX=(x0-xa)
  for(let y=y0;y<=y1;y++){
   let p=fx*startX+fy*(y-ya),q=gx*startX+gy*(y-ya)
   for(let i=w*y+x0,end=w*y+x1;i<=end;i++,p+=fx,q+=gx){
    if(p<-.000001||q<-.000001||p+q>1.000001)continue
    const v=za+p*dz+q*ez
    if(ink===undefined){if(v>shadow[i])shadow[i]=v}
    else if(v>=depth[i]-.00001){depth[i]=v;rgb[i]=ink}
   }
  }
 }
 for(let k=0;k<faces.length;k++){
  const mat=faces[k][0],v=faces[k][1]
  for(let i=0;i<v.length;i++){
   if(!ground[i]){rotated[i]=[0,0,0];projected[i]=[0,0,0];ground[i]=[0,0,0]}
   const p=v[i],x=cs*p[0]-sn*p[1],y=sn*p[0]+cs*p[1],z=p[2]
   const r=rotated[i],s=ground[i]
   r[0]=x;r[1]=y;r[2]=z
   s[0]=(left+x+z*.75)*scale;s[1]=(top+(y+z*.4)*X)*scale;s[2]=z
  }
  for(let i=2;i<v.length;i++)plot(ground[0],ground[i-1],ground[i])
  const a=rotated[0],b=rotated[1],c=rotated[2]
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2]
  const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
  if(nz*X+ny*Z<=.000001)continue
  const length=Math.sqrt(nx*nx+ny*ny+nz*nz)
  let tone=mat===TEAM?team:mat===GLOW?bright:mat===LAMP?0xffd675:mat===ALERT?0xff4a13:mat===WHITE?0xfff8ca:mat
  const emit=mat < -1
  const facing=(nz-.75*nx-.4*ny)/length
  const lum=emit?1:Math.max(.32,.74+.48*Math.min(1.25,facing)+.05*((k*17%11)/10-.5)+(mat===TEAM?.12:0))
  const red=Math.min(255,(tone>>16)*lum+(emit?0:facing*6))
  const grn=Math.min(255,((tone>>8)&255)*lum)
  const blu=Math.min(255,(tone&255)*lum+(emit?0:-facing*8+3))
  const ink=((red|0)<<16)|((grn|0)<<8)|(blu|0)|(emit?1<<24:0)
  for(let i=0;i<v.length;i++){
   const r=rotated[i],p=projected[i]
   p[0]=(left+r[0])*scale;p[1]=(top+r[1]*X-r[2]*Z)*scale;p[2]=r[1]*Z+r[2]*X
  }
  for(let i=2;i<v.length;i++)plot(projected[0],projected[i-1],projected[i],ink)
 }
 // Contact darkening, a worn rim around raised panels, and projected shadows.
 for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){
  let p=i*4,z=depth[i]
  if(z < -9000){
   if(shadow[i]>.2){
    pix[p]=17;pix[p+1]=17;pix[p+2]=24;pix[p+3]=116
   }else if(depth[i-1]>-9999||depth[i+1]>-9999||depth[i-w]>-9999||depth[i+w]>-9999){
    pix[p]=10;pix[p+1]=13;pix[p+2]=16;pix[p+3]=211
   }
   continue
  }
  const tone=rgb[i],r=(tone>>16)&255,gc=(tone>>8)&255,b=tone&255
  if((tone>>>24)===1){
   pix[p]=r;pix[p+1]=gc;pix[p+2]=b;pix[p+3]=255
   continue
  }
  const Y=y/scale-top, altitude=z*X-Y*Z
  const sx=Math.round(x+altitude*.75*scale),sy=Math.round(y+altitude*(Z+.4*X)*scale)
  const inShade=shadow[sy*w+sx]>altitude+1.75
  const a=z-depth[i-1],d=z-depth[i-w],f=z-depth[i+1],u=z-depth[i+w]
  const high=(a>1.2?1:0)+(d>1.25?1:0)
  const low=(a< -1.4?1:0)+(d< -1.4?1:0)+(f>1.4?1:0)+(u>1.4?1:0)+(f< -1.4?1:0)+(u< -1.4?1:0)
  const grain=((Math.imul(i^i>>>4,0x90ea12ae)>>>24)-127)*.125
  const wear=(Math.imul((x>>2)^((y>>1)*9938),0x7543a997)>>>26)
  const scar=wear<3?12:wear>=59?-8:0
  const flat=(a< -3||d< -3)?-.06:0
  const lum=(inShade?.69:1)*(1-.115*low+flat)
  const light=high*30+grain+scar
  enamel60(pix,p,r*lum+light,gc*lum+light,b*lum+light+(inShade?6:0));pix[p+3]=255
 }
 g.putImageData(im,0,0)
 const points=markers.map(([x,y,z,m,r])=>{
  const u=(left+(cs*x-sn*y))*scale,v=(top+(sn*x+cs*y)*X-z*Z)*scale
  return [u/scale-left,v/scale-top,m===ALERT?'#ff4112':color,r]
 })
 return {canvas:canvas.transferToImageBitmap?.()??canvas,left,top,cellW,cellH,points}
}
const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const spring={buggy:.041,miner:.027,tank:.022,artillery:.018}
const mobile=new Set(['engineer','rifle','rocket','buggy','tank','artillery','miner','mech'])
const legs=new Set(['engineer','rifle','rocket','mech'])
// A shared, cropped atlas carries soft shadows and a material mask in its
// lossless alpha plane. Restore team paint only on the first use of a pose.
// The software renderer remains available during load or on decode failure.
let plate,loading,readback=true
const waiters=new Set()
export const isArtReady=kind=>forge[kind]?!!plate:kind==='block'||kind==='engineer'||kind==='bridge'||readyFor(kind)
export const matchesSheet=(kind,index)=>index===undefined||(forge[kind]?-1:sheetFor(kind))===index
function finishForge(){
 for(const finish of waiters)finish()
 waiters.clear()
}
// Share a single deadline with the loading screen. Failure leaves the
// original procedural mesh available. Never hold up a network simulation.
export function waitForge(maxMs=300){
 if(plate||!loading||!(maxMs>0))return Promise.resolve(!!plate)
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);waiters.delete(finish);resolve(!!plate)}
  const timer=setTimeout(finish,maxMs)
  waiters.add(finish)
 })
}
// A first-use pose must not fetch the whole atlas from the graphics
// process during combat. Keep one CPU copy in place of the decoded bitmap.
// A short strip limits canvas allocation. On loss, preserve the original.
function sourcePixels(asset){
 const {width,height}=asset
 if(typeof OffscreenCanvas!=='function'||!asset.close||width*height>4000000)return asset
 let tile
 try{
  tile=new OffscreenCanvas(width,256)
  const g=tile.getContext('2d',{willReadFrequently:true})
  const data=new Uint8ClampedArray(4*width*height)
  for(let y=0;y<height;y+=256){
   const h=Math.min(256,height-y)
   g.clearRect(0,0,width,h)
   g.drawImage(asset,0,y,width,h,0,0,width,h)
   const strip=g.getImageData(0,0,width,h).data
   // Every packed strip contains paint. Some browsers return transparent
   // pixels instead of throwing when the canvas is lost.
   let i=3
   while(i<strip.length&&!strip[i])i+=4
   if(i>=strip.length||g.isContextLost?.())return asset
   data.set(strip,4*width*y)
  }
  asset.close()
  return {width,data}
 }catch{return asset}
 finally{if(tile)tile.width=0}
}
export function loadForge(){
 if(loading||typeof Image!=='function'||typeof window==='undefined')return
 loading=true
 const image=new Image()
 image.fetchPriority='high';image.decoding='async'
 const loaded=asset=>{
  plate=sourcePixels(asset)
  rotatingBytes=0;underPressure=false
  for(const cache of [buildings,rotating]){
   for(const v of cache.values())v.canvas.close?.()
   cache.clear()
  }
  finishForge()
  window.dispatchEvent(Object.assign(new Event('rift-art-ready'),{sheetIndex:-1}))
 }
 image.onerror=()=>{loading=false;finishForge()}
 image.onload=()=>loaded(image)
 requestAtlas(image,forgeURL,loaded)
}
function forgeView(kind,color,heading,stride){
 const cells=forge[kind]
 if(!plate||!readback||!cells)return
 const view=cells[Math.max(0,heading)+(stride>0?16:stride<0?32:0)]
 if(!view)return
 const [x,y,w,h,left,top,markers]=view
 let src
 if(typeof OffscreenCanvas==='function')src=new OffscreenCanvas(w,h)
 else{src=document.createElement('canvas');src.width=w;src.height=h}
 const g=src.getContext('2d',{willReadFrequently:true})
 try{
  let pixels
  if(plate.data){
   pixels=g.createImageData(w,h)
   let k=4*(y*plate.width+x)
   for(let row=0;row<h;row++,k+=4*plate.width)
    pixels.data.set(plate.data.subarray(k,k+4*w),row*4*w)
  }else{
   g.drawImage(plate,x,y,w,h,0,0,w,h)
   pixels=g.getImageData(0,0,w,h)
  }
  const p=pixels.data
  const rgb=parseInt(pigment60(color).slice(1),16),r=(rgb>>16)/211-1,v=((rgb>>8)&255)/211-1,b=(rgb&255)/211-1
  for(let j=3;j<p.length;j+=4){
   const a=p[j]
   if(!a)continue
   if(a<=160){p[j]=a*(255/160);continue}
   const mask=(255-a)/94
   p[j]=255
   enamel60(p,j-3,p[j-3]*(1+mask*r),p[j-2]*(1+mask*v),p[j-1]*(1+mask*b))
  }
  g.putImageData(pixels,0,0)
 }catch{readback=false;return}
 return {forged:true,canvas:src.transferToImageBitmap?.()??src,cellW:w/2,cellH:h/2,left:left/2,top:top/2,
    points:markers?.map(([u,v,red,radius])=>[u,v,red?'#ff4112':color,radius])||[]}
}
function sprite(kind,color,heading,stride=0,warming=false){
 const fixed=heading<0,cache=fixed?buildings:rotating,limit=fixed?buildingLimit:rotatingLimit
 const key=kind+color+':'+heading+':'+stride
 let img=cache.get(key)
 if(!img){
  // Speculation must never evict a sprite the player has already seen.
  if(warming&&(cache.size>=limit||!plate&&loading||!fixed&&underPressure))return
  const angle=fixed?.58:heading*TAU/(legs.has(kind)?16:24)
  img=forgeView(kind,color,heading,stride)||bake(kind,color,angle,stride)
  if(!fixed){
   const cost=spriteBytes(img)
   if(warming&&rotatingBytes+cost>FORGE_ROTATING_BYTES){
    underPressure=true
    img.canvas.close?.()
    return
   }
   rotatingBytes+=cost
  }
  while(cache.size>=limit||!fixed&&cache.size>=activePoses&&rotatingBytes>FORGE_ROTATING_BYTES){
   const id=cache.keys().next().value,old=cache.get(id)
   if(!fixed){rotatingBytes-=spriteBytes(old);underPressure=true}
   old.canvas.close?.();cache.delete(id)
  }
  cache.set(key,img)
  return img
 }
 if(warming)return
 if(cache.size>=limit||!fixed&&underPressure){cache.delete(key);cache.set(key,img)}
 return img
}

// Prime the most common headings one at a time. The browser can defer these
// bakes indefinitely under load, because drawEntity also bakes on demand.
export function warmSprites(teamColor,signal,mode){
 loadSurface(mode)
 loadForge()
 if(signal?.aborted||typeof window==='undefined'||typeof document==='undefined')return
 const idle=typeof window.requestIdleCallback==='function'&&typeof window.cancelIdleCallback==='function'
 if(!idle&&typeof window.setTimeout!=='function')return
 const opposition=colors.filter(c=>c!==teamColor),queue=[]
 const add=(kind,color,h=-1,stride=0)=>queue.push([kind,color,h,stride])
 add('spire',col(-1))
 for(const kind of mobile)add(kind,teamColor,legs.has(kind)?6:9)
 for(const color of [teamColor,...opposition]){
  add('spire',color)
  for(let i=0;i<8;i++){
   add('buggy',color,i*3)
   add('rifle',color,i*2)
   if(color===teamColor){
    add('miner',color,i*3)
    add('rifle',color,i*2,1);add('rifle',color,i*2,-1)
   }
  }
 }
 for(const kind of ['core','refinery','reactor','barracks','factory','radar'])
  for(const color of opposition)add(kind,color)
 let handle,index=0,deferrals=0
 const cancel=()=>idle?window.cancelIdleCallback(handle):window.clearTimeout(handle)
 const schedule=()=>{handle=idle?window.requestIdleCallback(next):window.setTimeout(next,60)}
 function next(deadline){
  if(signal?.aborted||document.hidden)return
  while(index<queue.length){
   const [kind,color,h,stride]=queue[index]
   if(deadline&&deadline.timeRemaining()<(h<0?7:3)){
    if(++deferrals>120)return
    break
   }
   deferrals=0
   index++
   if(foot59(kind)?warmBody59(kind,color,h,stride):sprite(kind,color,h,stride,true))break
  }
  if(index<queue.length)schedule()
  else signal?.removeEventListener('abort',cancel)
 }
 signal?.addEventListener('abort',cancel,{once:true})
 schedule()
}
const lightSprites=new Map()
function glow(ctx,x,y,r,color,energy){
 let lamp=lightSprites.get(color)
 if(!lamp){
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(96,96):document.createElement('canvas')
  if(tile.width!==96){tile.width=tile.height=96}
  const g=tile.getContext('2d'),light=g.createRadialGradient(48,48,0,48,48,48)
  light.addColorStop(0,'#fffceb');light.addColorStop(.27,color);light.addColorStop(1,color+'00')
  g.fillStyle=light;g.fillRect(0,0,96,96)
  lamp=tile.transferToImageBitmap?.()??tile
  lightSprites.set(color,lamp)
 }
 const a=ctx.globalAlpha
 ctx.globalAlpha=a*energy
 ctx.drawImage(lamp,x-r,y-r,r*2,r*2)
 ctx.globalAlpha=a
}
// The hopper stays registered to the body. Its loose cargo forms a mound
// under a fixed sun. Bake both colours and all ten fill levels on first use.
let cargoAtlas
function cargoLayer(){
 const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(400,64):document.createElement('canvas')
 if(tile.width!==400||tile.height!==64){tile.width=400;tile.height=64}
 const g=tile.getContext('2d')
 const rocks=[[-2,-1,5,-1],[2,0,6,1],[0,1,4,0],[-5,0,4,-1],[5,1,4,1],
   [-3,2,4,1],[3,3,4,-1],[0,1,8,-1],[-1,3,4,0],[1,4,3,1]]
 for(let gold=0;gold<=1;gold++){
  const paint=gold?['#673912','#bf6417','#ffb724','#ffda72','#ffffde']:
                   ['#0c4747','#118583','#28dabc','#8fffea','#e2ffff']
  for(let n=0;n<10;n++){
   g.setTransform(2,0,0,2,20+40*n,20+32*gold)
   for(let i=0;i<=n;i++){
    const [x,y,h,d]=rocks[i],u=x+d,v=y-h
    g.fillStyle=paint[0]
    g.beginPath();g.ellipse(x+.3,y,2.8,1.4,0,0,TAU);g.fill()
    g.fillStyle=paint[1]
    g.beginPath();g.moveTo(x-2.5,y);g.lineTo(u-1,v+1);g.lineTo(u+.6,v)
    g.lineTo(x+2.4,y-1);g.lineTo(x+.35,y+.6);g.fill()
    g.fillStyle=paint[i%3?2:3]
    g.beginPath();g.moveTo(x-2.5,y);g.lineTo(u-1,v+1);g.lineTo(u+.6,v)
    g.lineTo(x+.35,y+.6);g.fill()
    g.fillStyle=paint[4]
    g.fillRect(u-1.1,v,1.7,.95)
   }
  }
 }
 return tile.transferToImageBitmap?.()??tile
}
const kick58={tank:2.45,artillery:3.6,mech:1.75}
export function drawEntity(ctx,e,color='#acbfbd',t=0,s=null,level=2,z=1,groundX=e.x*48,groundY=e.y*32,age=0){
 const kind=e.type
 if(!ART_BOUNDS[kind])return
 if(!/^#[a-f\d]{6}$/i.test(color))color='#acbfbd'
 const floating=s&&(kind==='marine'||kind==='landing'||kind==='tide'||kind==='peregrine')&&waterAt(s,e.x,e.y)
 if(!floating&&foot59(kind)){
  body59(ctx,e,color,age||s?.tick||t*10,z,level)
  return
 }
 if(seventh(ctx,e,color,t,floating,glow,s,level,z,groundX,groundY)){
  if(e.hp<e.maxHp*.52)damagePlume(ctx,e,t)
  return
 }
 const mover=mobile.has(kind),mech=legs.has(kind)
 const slices=mech?16:24
 const frame=Math.floor((t*7+(e.id||0)*.269))
 const heading=mover||kind==='turret'?((Math.round((e.a||0)/TAU*slices)%slices+slices)%slices):-1
 const angle=heading<0?.58:heading*TAU/slices
 const stride=kind==='block'?
   e.fracture60===2?(e.district==='Market'?13:12):
   e.fracture60?(e.district==='Market'?11:/Court|Exchange|office/.test(e.district)?8:/Depot|yard|Warehouse|Quay/.test(e.district)?9:10):
   s?.series>=6&&e.district==='Market'?(e.fortify>=1?7:6):
   (e.fortify>=1?3:0)+(/Market|Court|Exchange|office/.test(e.district)?0:/Depot|yard|Warehouse|Quay/.test(e.district)?1:2):
   mech&&e.walking?(frame%2===0?1:-1):0
 const img=sprite(kind,color,heading,stride)
 ctx.save()
 // A quick kick then return to battery. Follow the real shot clock, never
 // the muzzle animation. No per-angle texture copies or additional lights.
 if(age&&s?.series>=9&&level>0&&z>.72&&!e.walking&&e.lastShot>age-3&&kick58[kind]&&!reducedMotion?.matches){
  const phase=(age-e.lastShot)/3
  const d=kick58[kind]*Math.min(1,phase*9)*(1-phase)**2
  ctx.translate(-Math.cos(angle)*d,-Math.sin(angle)*d*.67)
 }
 if(e.walking&&!reducedMotion?.matches){
  if(mech)ctx.translate(0,-.8*Math.abs(Math.sin(7*t)))
  else if(s&&level===2&&z>.86&&spring[kind]&&Number.isFinite(groundX+groundY)){
   // Front and rear axles sample the same road as the next vehicle.
   // All suspension motion pivots at the fixed ground contact.
   const k=spring[kind]*(kind==='miner'&&e.cargo>0?.65:1)
   const a=Math.sin(.18*groundX+.24*groundY),b=Math.sin(.17*groundY-.26*groundX)
   ctx.transform(1,0,k*(b-a),1+k*(b+a)*.5,0,0)
  }
 }
 ctx.drawImage(img.canvas,-img.left,-img.top,img.cellW,img.cellH)
 if(z>.26)roofline(ctx,e,color,s)
 if(s&&img.forged&&level>0&&z>.88&&e.build===1&&e.hp>0)drawMachinery(ctx,e,t,z,heading)
 const phase=t*3.4+(e.id||0)*2.13
 if(kind==='miner'&&e.cargo>0){
  const n=Math.min(10,Math.ceil(e.cargo/16))
  cargoAtlas??=cargoLayer()
  ctx.drawImage(cargoAtlas,40*(n-1),e.bonus>0?32:0,40,32,-10*Math.cos(angle)-10,-10*Math.sin(angle)*X-27,20,16)
 }
 if(kind==='core'&&img.points.length){
  // Gusts lift the side of the command pennant, preserving the mast anchor.
  const [x,y]=img.points[0],wave=Math.sin(phase*1.5)
  ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(x+1,y+3)
  ctx.quadraticCurveTo(x+7,y+1+wave*2,x+17,y+3+wave*1.5)
  ctx.lineTo(x+12,y+6+wave*2);ctx.lineTo(x+16,y+10+wave*2)
  ctx.quadraticCurveTo(x+7,y+8+wave*2,x+1,y+10);ctx.fill()
  ctx.fillStyle='#182032';ctx.fillRect(x+4,y+5+.45*wave,3,3)
 }
 if(img.points.length&&(z>.36||kind==='spire')){
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,c,r] of img.points){
   let light=c==='#ff4112'?.24+Math.max(0,Math.sin(phase))**3*.63:.26+Math.sin(phase)*.08
   glow(ctx,x,y,r*1.28,c,light)
   if(kind==='spire'&&r>7){
    const a=ctx.globalAlpha
    const u=(phase/9)%1
    ctx.globalAlpha=a*.55*(1-u)
    ctx.beginPath();ctx.ellipse(x,y+34-65*u,14+6*u,5+3*u,0,0,TAU)
    ctx.strokeStyle=c;ctx.lineWidth=1;ctx.stroke()
    ctx.globalAlpha=a
   }
   if(kind==='lab'&&r>=9&&e.build===1&&(!s||s.players[e.p]?.used<=s.players[e.p]?.power)){
    const radius=14+3*Math.sin(phase),a=phase*.8
    ctx.beginPath();ctx.ellipse(x,y-3,radius,radius*.53,-.28,a,a+4.6)
    ctx.strokeStyle=c;ctx.lineWidth=1.15;ctx.stroke()
    glow(ctx,x+radius*Math.cos(a),y-3+.53*radius*Math.sin(a),4,c,.78)
   }
   if(level>0&&kind==='satellite'&&c!=='#ff4112'&&e.build===1&&(!s||s.players[e.p]?.used<=s.players[e.p]?.power)){
    const a=ctx.globalAlpha,u=(phase/6)%1
    ctx.globalAlpha=a*.85*(1-u)
    ctx.beginPath();ctx.ellipse(x,y-16*u,4+u*18,2+u*5,0,0,TAU)
    ctx.strokeStyle=c;ctx.lineWidth=1.4;ctx.stroke()
    ctx.globalAlpha=a
   }
   if(level>0&&kind==='radar'&&c!=='#ff4112'){
    const a=ctx.globalAlpha
    const u=(phase/8)%1
    ctx.globalAlpha=a*.72*(1-u)
    ctx.beginPath();ctx.arc(x,y,6+u*24,1.38,2.94)
    ctx.strokeStyle=c;ctx.lineWidth=1.1;ctx.stroke()
    ctx.globalAlpha=a
   }
  }
 }
 ctx.restore()
 if(e.hp<e.maxHp*.52)damagePlume(ctx,e,t)
}
