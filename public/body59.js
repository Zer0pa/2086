// Hand-rigged patrols in the same orthographic space as the foundry.
// A pose is purely a function of visible state and the interpolation clock.
// No skeleton, random sequence or actor history is retained across frames.
const {cos,sin,sqrt,abs,min,max,floor,ceil,PI}=Math
const tau=2*PI,flat=2/3,rise=sqrt(1-flat*flat)
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
// cooldown, stride frequency, forward reach and lateral offset at the muzzle
const arms={
 rifle:[6,2.37,18.7,2.5],rocket:[14,2.05,15,4.45],
 scout:[6,2.96,21.4,2.5],guard:[8,1.96,19.6,2.5],
 marine:[7,2.28,17.3,2.5],engineer:[0,2.37,0,0]
}
export const foot59=kind=>Object.hasOwn(arms,kind)
export function low59(e,tick){
 return e.type==='guard'&&e.brace>=15||e.action86?.kind==='cover'&&e.action86.arrived||
  e.cover86?.until>tick||e.blast58?.until>tick
}
export function muzzle59(kind,low){
 const a=arms[kind]
 return [a[2],(kind==='rocket'?17:15.8)-(low?4.9:0),a[3]]
}
function posture(e,tick,motion,z){
 const [period,cycles]=arms[e.type]
 const hit=tick-e.lastHit
 const shot=e.cd>0?period-e.cd+tick%1:tick-e.lastShot
 const quiet=e.quiet59>tick
 if(e.walking){
  const steps=z<.76?4:12
  // Under impact the runner bends both knees and protects the neck
  // for a fraction of a stride. Preserve foot phase and ground contact.
  const duck=motion&&z>.94&&hit>=.82&&hit<3.18
  return (duck?27:8)+(motion?floor(((tick*.1*cycles+(e.id||0)*.38197)%1)*steps)*12/steps:2)
 }
 const base=low59(e,tick)?4:0
 if(!period||quiet)return base
 // The initial kick, return spring and bracing before the next round
 // all use the live weapon clock. Never infer the next victim.
 if(motion&&shot>=0&&shot<1.55)return shot<.69?base+2:23+base/4
 if(motion&&e.cd===1)return 25+base/4
 if(motion&&hit>=.86&&hit<2.6)return base+3
 return base+(shot<18||hit<10||e.action86?.watch58||e.cd===1?1:0)
}

// A single depth/colour scratch surface. Orthographic ray tests against
// capsules and hard-edged plates avoid tessellation and painter's seams.
const lamp=-1,steel=0x7c898d,cloth=0x4c5657,ceramic=0xc5c4b8,
 dark=0x1e2730,black=0x11191d,slate=0x35454d,gold=0xffac37,boot=0x26292c
let depth,paint,shade
function sculpt(kind,team,angle,pose,res){
 const w=64*res,h=54*res,cx=26*res,cy=33*res
 if(!(depth?.length>=w*h)){
  depth=new Float32Array(w*h)
  paint=new Int32Array(w*h)
  shade=new Uint8ClampedArray(w*h)
 }
 depth.fill(-90,0,w*h);shade.fill(0,0,w*h)
 const C=cos(angle),S=sin(angle),step=1/res
 const uv=(x,y,z)=>[(x*C-y*S),(x*S+y*C)*flat-z*rise,(x*S+y*C)*rise+z*flat]
 const teamRGB=parseInt(team.slice(1),16)
 // Shading and shadow projection happen only on a successful depth test.
 // The key light belongs to the map. The armour turns under it.
 function hit(i,z,nx,ny,nz,col,wear=0){
  depth[i]=z
  if(col===lamp){paint[i]=0x1fff3c1;return}
  const key=-.57*nx-.765*ny+.285*nz
  const glint=max(0,-.36*nx-.47*ny+.805*nz)
  const spec=glint*glint*glint*glint
  const rim=(1-nz)*(1-nz)
  const value=.6+.53*max(-.42,key)+.17*rim+(col===teamRGB?.16:0)
  const light=(col===cloth||col===boot?12:52)*spec*spec+wear+rim*14
  const r=min(255,(col>>16)*value+light+max(0,key)*9)
  const g=min(255,((col>>8)&255)*value+light)
  const b=min(255,(col&255)*value+light+5-key*7)
  paint[i]=(r<<16)|(g<<8)|(b|0)
 }
 // Orthographic extrusion of a shadow capsule onto the ground plane.
 function shadow(a,b,r){
  const X=(a[0]*C-a[1]*S+a[2]*.75),Y=(a[0]*S+a[1]*C+a[2]*.4)
  const dx=b[0]*C-b[1]*S+b[2]*.75-X,dy=b[0]*S+b[1]*C+b[2]*.4-Y
  const rr=r*r,len=1/(dx*dx+dy*dy+.0001)
  const l=max(0,cx+floor((X+min(0,dx)-r)*res)),u=min(w-1,cx+ceil((X+max(0,dx)+r)*res))
  const j=max(0,cy+floor((Y+min(0,dy)-r)*flat*res)),k=min(h-1,cy+ceil((Y+max(0,dy)+r)*flat*res))
  const dark=153-min(58,(a[2]+b[2])*1.45)
  for(let v=j;v<=k;v++){
   const y=(v-cy)*step/flat-Y
   let x=(l-cx)*step-X
   for(let i=v*w+l,end=v*w+u;i<=end;i++,x+=step){
    const p=max(0,min(1,(x*dx+y*dy)*len)),xx=x-p*dx,yy=y-p*dy
    if(xx*xx+yy*yy<rr&&shade[i]<dark)shade[i]=dark
   }
  }
 }
 function rod(a,b,r,col){
  if(r>=1.15)shadow(a,b,r)
  const [x,y,z]=uv(...a),[X,Y,Z]=uv(...b)
  const dx=X-x,dy=Y-y,dz=Z-z,ds=dx*dx+dy*dy
  const rr=r*r,inv=1/r,il=ds>1e-8?1/ds:0,stretch=sqrt(1+dz*dz*il)
  const l=max(0,cx+ceil((min(x,X)-r)*res)),u=min(w-1,cx+floor((max(x,X)+r)*res))
  const j=max(0,cy+ceil((min(y,Y)-r)*res)),k=min(h-1,cy+floor((max(y,Y)+r)*res))
  for(let v=j;v<=k;v++){
   const py=(v-cy)*step-y
   let px=(l-cx)*step-x
   for(let i=v*w+l,end=v*w+u;i<=end;i++,px+=step){
    const dot=px*dx+py*dy,d=rr-px*px-py*py+dot*dot*il
    if(d<0)continue
    let t=(dot+dz*sqrt(d)/stretch)*il
    if(!il||t<0||t>1)t=!il?+(dz>0):+(t>=1)
    const nx=px-dx*t,ny=py-dy*t,q=rr-nx*nx-ny*ny
    if(q<0)continue
    const nz=sqrt(q),pz=z+dz*t+nz
    if(pz>depth[i])hit(i,pz,nx*inv,ny*inv,nz*inv,col)
   }
  }
 }
 function ball(a,r,col){rod(a,a,r,col)}
 // Plate centres are specified in the character's forward / right / up axes.
 function plate(x,y,z,width,breadth,height,col){
  const [X,Y,Z]=uv(x,y,z),a=width*.5,b=breadth*.5,d=height*.5
  const rx=a*abs(C)+b*abs(S),ry=(a*abs(S)+b*abs(C))*flat+d*rise
  const l=max(0,cx+ceil((X-rx)*res)),u=min(w-1,cx+floor((X+rx)*res))
  const j=max(0,cy+ceil((Y-ry)*res)),k=min(h-1,cy+floor((Y+ry)*res))
  const ix=1/(abs(S)<1e-8?1e-8:S*rise),iy=1/(abs(C)<1e-8?1e-8:C*rise)
  const A=ix>0?1:-1,B=iy>0?1:-1
  for(let v=j;v<=k;v++){
   const py=(v-cy)*step-Y,uz=(d+rise*py)/flat
   let px=(l-cx)*step-X
   for(let i=v*w+l,end=v*w+u;i<=end;i++,px+=step){
    const ux=(a*A-C*px-S*flat*py)*ix,uy=(b*B+S*px-C*flat*py)*iy
    const q=min(ux,uy,uz)
    if(q+Z<depth[i]||q<ux-2*a*abs(ix)||q<uy-2*b*abs(iy)||q<uz-2*d/flat)continue
    if(q===uz)hit(i,q+Z,0,-rise,flat,col,5)
    else if(q===ux)hit(i,q+Z,A*C,A*S*flat,A*S*rise,col)
    else hit(i,q+Z,-B*S,B*C*flat,B*C*rise,col)
   }
  }
 }
 rig(kind,teamRGB,pose,rod,ball,plate)
 // A short directional occlusion pass under belts, pads and the helmet.
 // Crop the sprite and its shadow together before admission to the LRU.
 let left=w,right=0,top=h,end=0
 for(let j=0,i=0;j<h;j++)for(let u=0;u<w;u++,i++){
  if(!shade[i]&&depth[i]===-90)continue
  left=min(left,u);right=max(right,u);top=min(top,j);end=max(end,j)
 }
 left=max(0,left-2);top=max(0,top-2)
 const W=min(w,right+3)-left,H=min(h,end+3)-top
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas')
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const g=c.getContext('2d'),pixels=g.createImageData(W,H),d=pixels.data
 const reach=max(1,floor(.68*res))
 for(let j=0,p=0;j<H;j++){
  for(let i=(j+top)*w+left,last=i+W;i<last;i++,p+=4){
   const z=depth[i],L=depth[i-1],T=depth[i-w],R=depth[i+1],B=depth[i+w]
   if(z===-90){
    const edge=L>-90||T>-90||R>-90||B>-90
    if(!edge&&!shade[i])continue
    d[p]=13;d[p+1]=16;d[p+2]=21;d[p+3]=edge?202:shade[i]
    continue
   }
   const rgb=paint[i],lit=rgb>0xffffff
   const ledge=min(L,T)<z-1.2&&max(L,T)>-90
   const cavity=max(L,T,R,B)>z+1.5
   const occluded=depth[i-reach-w*reach]>z+1.1
   const tone=lit?1:(cavity?.62:1)*(occluded?.76:1)
   const detail=lit?0:(ledge?24:0)+((Math.imul(i,0x769177b3)>>>27)-15)*.62
   d[p]=((rgb>>16)&255)*tone+detail
   d[p+1]=((rgb>>8)&255)*tone+detail
   d[p+2]=(rgb&255)*tone+detail
   d[p+3]=255
  }
 }
 g.putImageData(pixels,0,0)
 return {image:c.transferToImageBitmap?.()??c,x:(left-cx)*step,y:(top-cy)*step,width:W*step,height:H*step,bytes:W*H*4}
}

// A 12-step gait. The planted foot travels backwards at stride speed under
// the hip. The recovering heel folds high behind and then drives forward.
// Solve the forward knee from hip and ankle so the sole lands at ground level.
function rig(kind,team,pose,rod,ball,plate){
 // Dust and ceramic coating on large surfaces. Team bands keep their
 // original paint value so the helmet and arms still separate at 1x.
 const shell=(((team>>16)*.45+62)<<16)|((((team>>8)&255)*.45+64)<<8)|((team&255)*.45+63)
 const heavy=kind==='guard',tube=kind==='rocket',tech=kind==='engineer'
 const scout=kind==='scout',marine=kind==='marine'
 if(pose>=20&&pose<=22){
  // A buckled knee, a collapsing shoulder, then a grounded pack and
  // dropped weapon. Keep the figure below live actors in painter order.
  const f=(pose-19)/3,hip=[-1.35,0,7.66-5.17*f]
  const front=[hip[0]+8.4*f,0,hip[2]+7.62*sqrt(1-f*f)+.82]
  for(const side of [-1,1]){
   const knee=[2.32-f*5.9,side*3,side<0?6.38-4.45*f:2.14]
   const foot=[(side===1?-7.5:4.73)-f*(side===1?3.57:12.1),side*3.53,1.92]
   rod(hip,knee,2.23,cloth);rod(knee,foot,1.62,slate)
   rod(foot,[foot[0]+1.78,foot[1],1.52],1.76,boot)
   const a=[front[0],side*3,front[2]]
   const hand=[front[0]+2.76,side*5.22,Math.max(1.45,front[2]-4.31)]
   rod(a,hand,1.67,slate);ball(a,2.16,team)
  }
  rod(hip,front,3.22,dark)
  plate(front[0]-3.36,0,front[2]+2*f,5.37,7.15,4.81,slate)
  plate(front[0]-3.36,0,front[2]+2*f+2.46,2.31,5.54,.81,team)
  const head=[front[0]+3.84,-.65,front[2]+2.02*(1-f)]
  ball(head,3.33,tech?gold:tube?ceramic:shell)
  rod([head[0]-1,-.65,head[2]+2.98],[head[0]+1,-.65,head[2]+2.98],.88,dark)
  rod([-1,5+f*6,2],[13,5+f*3,1.54],tube?2.22:1.01,black)
  rod([4,5+f*5,2.41],[8,5+f*4.1,1.9],tube?2.36:1.44,tube?team:steel)
  return
 }
 const duck=pose>=27
 if(duck)pose-=19
 const settling=pose===23||pose===24,bracing=pose===25||pose===26
 if(settling||bracing)pose=pose%2?1:5
 const run=pose>=8,kneel=pose>=4&&!run,flinch=!run&&pose%4===3
 const ready=!run&&pose%4!==0,kick=!run&&pose%4===2
 const phase=run?(pose-8)/12:0,turn=run?sin(tau*phase):0
 const sway=run?cos(tau*phase)*.46:0
 const hipX=kneel?-1.55:run?-.6:0
 const hipZ=kneel?7.85:run?(duck?10.3:12.5)-.88*sin(tau*2*phase):ready?12.5:13.4
 const thigh=heavy?2.28:scout?1.73:2
 for(const side of [-1,1]){
  const p=(phase+(side===1?.5:0))%1,gait=max(0,(p-.35)/.65)
  const heel=run?sin(PI*gait)*(6.35-3.5*gait):0
  const x=run?(gait?-.9-8*cos(PI*gait)-3.5*sin(tau*gait):7.1-16*p/.35):
   kneel?side<0?6.8:-7.9:side*(ready?-4.35:-2.55)
  const y=side*(run?2.06:kneel?3.48:3.17)
  const z=2+heel,dx=x-hipX,dz=z-hipZ,l=sqrt(dx*dx+dz*dz)
  const bend=sqrt(max(0,6.32**2-.25*l*l))/l
  const knee=kneel?(side<0?[5.1,y,8.46]:[-.58,y,1.88]):
   [hipX+dx*.5-dz*bend,y,(z+hipZ)*.5+dx*bend]
  const ankle=[x,y,z],hip=[hipX,2.14*side+sway,hipZ]
  rod(hip,knee,thigh,cloth)
  const legX=(hip[0]+knee[0])*.5,legZ=(hip[2]+knee[2])*.5
  plate(legX,y+side*1.2,legZ,2.71,2.06,3.28,slate)
  plate(legX,y+side*1.26,legZ+.92,2.83,2.1,.64,steel)
  rod(knee,ankle,thigh*.76,slate)
  ball([knee[0]+1,knee[1],knee[2]+.07],thigh*.93,heavy?team:dark)
  plate(knee[0]+2.16,y,knee[2]+.22,.93,2.35,1.68,heavy?steel:slate)
  // Gaiter, toe cap and tread
  rod(ankle,[x+.16*(knee[0]-x),y,z+.21*(knee[2]-z)],1.72,boot)
  rod([x-.5,y,z-.5],[x+2.28,y,z-.7-min(.9,heel*.38)],1.46,black)
  plate(x+.82,y,z-1.47,5.47,3.09,.94,black)
  if(!run||side<0)plate(x+1.95,y,z+.22,1.54,2.52,.67,slate)
 }
 const roll=run?-.98*turn:ready?.97:.43
 const chestX=hipX+(duck?4.88:run?3.11:ready?2.46:1.02)-(kick?1.53:settling?.67:bracing?-.83:flinch?1.98:0)
 const chestZ=hipZ+(duck?5.64:run?6.63:flinch?5.94:bracing?7.09:7.5)
 const thick=heavy?4.37:scout?3.41:3.91
 rod([hipX,sway,hipZ],[chestX,sway,chestZ],3.32,dark)
 rod([hipX,sway-1.65,hipZ-.25],[hipX,sway+1.65,hipZ-.25],1.89,black)
 for(const s of [-1,1]){
  plate(hipX+.56,sway+s*3.51,hipZ-.4,3.28,1.71,3.52,cloth)
  plate(hipX+.56,sway+s*3.51,hipZ+1.07,3.42,1.86,.78,slate)
  plate(hipX+2.68,sway+s*1.66,hipZ+.55,1.71,2.73,2.34,boot)
 }
 // Ceramic vest, crossing load straps, webbing and a first-aid pouch.
 plate(chestX-.62,sway,chestZ-1.86,5.45,thick*2,5.97,slate)
 plate(chestX+1.69,sway,chestZ-1.87,2.7,thick*1.7,4.62,team)
 for(const s of [-1,1]){
  rod([chestX-1,sway+s*2.68,chestZ+.86],[chestX+3.04,sway+s*2.61,chestZ-2.98],.66,dark)
  plate(chestX+2.67,sway+s*1.36,chestZ-4.41,1.29,2.36,2.04,cloth)
 }
 plate(chestX+3.07,sway,chestZ-.43,.26,2.18,.55,lamp)
 // A compact pack with a luminous aft IFF strip. Marine carries twin
 // cylinders. The scout's short weather cape trails behind the hips.
 const bx=chestX-4.66
 if(marine||tech){
  for(const side of [-1,1]){
   rod([bx-.15,sway+side*2.12,chestZ-6.02],[bx,sway+side*2.12,chestZ+.36],1.98,marine?shell:steel)
   plate(bx-.21,sway+side*2.12,chestZ-3.38,4.14,3.7,1.5,dark)
   ball([bx,sway+side*2.12,chestZ+2.02],1.02,tech?gold:slate)
  }
 }else{
  plate(bx,sway,chestZ-3.13,3.88,7.29,8.8,slate)
  plate(bx-.6,sway,chestZ-2.58,3.35,5.73,6.81,shell)
  plate(bx-.63,sway,chestZ-4.42,3.51,6.04,1.03,team)
  plate(bx,sway,chestZ+1.24,3.74,6.58,.48,steel)
  plate(bx-.21,sway,chestZ+1.59,2.62,3.26,.61,black)
  for(const s of [-1,1])plate(bx-.08,sway+s*2.48,chestZ+1.44,3.76,.63,.71,dark)
  plate(bx-2.46,sway,chestZ-1.51,.3,3.68,.77,lamp)
  if(scout)for(let i=-1;i<=1;i++)rod([bx-1,sway+i*2.39,chestZ-1.8],
   [bx-(run?8.34:2.26)+i*1.13,sway+i*2.76,chestZ-(run?9.1:12.48)],1.43,i===-1?team:dark)
  if(!tube)rod([bx,sway-3,chestZ],[bx-.86,sway-3,chestZ+(scout?6:4.1)],.29,black)
 }
 // A two-handed grip follows the weapon, with the stock seated at the
 // right shoulder. The head drops onto the sight line while shouldered.
 const x=chestX+1.36,y=sway+(tube?-.57:ready?-.33:0)
 const z=chestZ+(ready?3.19:3.83)-(flinch||duck?.95:0)
 ball([x-.51,y,z-.83],3.22,black)
 plate(x+1.9,y,z-.74,2.13,5.41,3.09,dark)
 plate(x+2.74,y,z-.65,1.38,4.99,1.82,scout?team:0x17576b)
 plate(x+3.45,y,z-.29,.41,4.08,.58,lamp)
 // Ear protection, undercut brim, segmented crown and rank stripe.
 const cap=tech?gold:tube?ceramic:shell
 for(const side of [-1,1]){
  ball([x-.64,y+2.86*side,z-.67],1.21,slate)
  plate(x-.56,y+3.29*side,z+.04,2.76,.84,2.49,dark)
  plate(x-.38,y+3.92*side,z-.44,1.2,.34,.84,cap)
 }
 rod([x-.6,y,z+.63],[x+.08,y,z+.79],3.36,cap)
 plate(x+2.26,y,z+1.36,3.26,5.51,1.21,tech?gold:team)
 plate(x+2.81,y,z+.91,2.58,5.67,.6,dark)
 for(const side of [-1,1]){
  rod([x-2.16,y+2*side,z+1.64],[x+1,y+2.7*side,z+1.58],.53,slate)
  plate(x-.63,y+2.14*side,z+2.83,2.44,.84,.44,ceramic)
 }
 plate(x-.42,y,z+3.44,4.07,2.66,.77,cap)
 plate(x-.28,y,z+3.79,4.36,scout?3.72:2.2,.68,tech?ceramic:team)
 plate(x+1.64,y,z+3.19,1.38,1.86,.86,dark)
 plate(x+2.39,y,z+3.11,.28,1.32,.54,steel)
 if(heavy){
  plate(x-1.12,y,z+2.71,5.46,5.6,2.28,dark)
  plate(x-1.06,y,z+3.89,5.77,1.35,.34,team)
 }
 const gy=sway+(tube?4.45:2.5)
 const gz=chestZ+(tube?2.84:ready?.95:-1.35)
 const tilt=tube?(kick?.093:settling?.046:run?.08:.017):kick?.124:settling?.054:flinch||duck?-.24:ready?.008:run?-.22+.094*turn:-.37
 const cross=tube||ready?0:run?-.51:-.66
 const axis=u=>[chestX+u+min(0,cross)*.16*u,gy+cross*u,gz+tilt*u]
 const span=(a,b,r,col)=>rod(axis(a),axis(b),r,col)
 if(tube){
  span(-10.1,12.17,2.1,black)
  span(-7.36,8.23,2.25,shell)
  plate(chestX+.37,gy+1.68,gz+.37,7.73,1.24,1.33,slate)
  for(const v of [-6,7.24])span(v,v+.28,2.41,team)
  for(let i=0;i<4;i++)plate(chestX-1.37+i,gy+2.33,gz+.57,.44,.28,.61,ceramic)
  for(const v of [-9.1,9.61])span(v,v+.31,2.41,gold)
  span(11.34,11.46,2.44,slate)
  span(11.64,11.73,2.06,black)
  plate(chestX+4.8,gy,gz+2.1,2.63,1.71,1.59,slate)
  plate(chestX+6.2,gy,gz+2.41,.22,1.36,.67,lamp)
 }else if(!tech){
  const length=arms[kind][2]-2.46
  span(.6,5.46,1.16,slate)
  span(4.1,heavy?12.9:11.16,heavy?1.63:1.19,black)
  span(8.5,11.71,heavy?1.74:1.21,heavy?shell:steel)
  span(11.25,length-.7,heavy?1.06:.65,black)
  if(ready&&!flinch){
   const rail=axis(9.13)
   plate(...rail,kick?5.83:7.37,heavy?3.02:2.13,heavy?3.23:2.36,heavy?shell:slate)
   plate(rail[0],rail[1],rail[2]+1.23,7.77,1.81,.68,black)
   for(let i=0;i<4;i++)plate(rail[0]+i-.71,rail[1],rail[2]+.51,.42,2.34,.61,steel)
  }
  span(length-2.13,length-.94,heavy?1.38:.91,slate)
  const a=axis(6.81)
  plate(a[0],a[1],a[2]-1.76,2.04,1.55,3.22,heavy?steel:dark)
  plate(a[0],a[1],a[2]+1.32,3.43,1.28,.79,slate)
  plate(a[0]+1.76,a[1],a[2]+1.46,.44,.96,.56,lamp)
  if(scout)rod([a[0]-1.39,a[1],a[2]+2],[a[0]+2.52,a[1],a[2]+2],.78,black)
 }
 for(const side of [-1,1]){
  const left=side<0,shoulder=[chestX-roll*side,sway+thick*side,chestZ-.54]
  const elbow=[chestX+(left?3.53:run?-1.77:-.66),sway+side*(ready?5.26:4.85),chestZ-(ready?4.3:5.22)]
  const hand=tech?[chestX+4.98,sway+side*2.36,chestZ-6.38]:axis(left?9.3:4.51)
  if(!tech)hand[2]-=tube?2.14:1.18
  rod(shoulder,elbow,heavy?2.19:1.72,cloth)
  rod(elbow,hand,heavy?1.72:1.39,slate)
  ball(hand,1.54,boot)
  ball(shoulder,heavy?3.09:2.28,shell)
  if(!heavy){
   plate(shoulder[0],shoulder[1]+side*1.18,shoulder[2]-.34,3.44,2.23,2.91,team)
   plate(shoulder[0],shoulder[1]+side*1.33,shoulder[2]-1.33,3.5,2.18,.63,dark)
  }
  plate(shoulder[0],shoulder[1]+side*(heavy?2.85:2.31),shoulder[2],2.39,.45,.86,tech?gold:ceramic)
  if(heavy)plate(shoulder[0],shoulder[1],shoulder[2]+1.41,4.09,4.71,2.74,shell)
 }
 if(tech){
  plate(chestX+6,sway,chestZ-6.44,4.6,7.55,4.26,gold)
  plate(chestX+6,sway,chestZ-6.44,4.77,3.91,4.54,slate)
  plate(chestX+8.52,sway,chestZ-6.05,.41,2.72,1.21,lamp)
 }
}

const cards=new Map(),budget=12*1024*1024
let used=0
function card(kind,team,dir,pose,res){
 const key=kind+team+':'+dir+':'+pose+':'+res
 let image=cards.get(key)
 if(image){cards.delete(key);cards.set(key,image);return image}
 image=sculpt(kind,team,dir*tau/16,pose,res)
 while(cards.size>=456||used+image.bytes>budget){
  const old=cards.keys().next().value,a=cards.get(old)
  a.image.close?.();used-=a.bytes;cards.delete(old)
 }
 used+=image.bytes;cards.set(key,image)
 return image
}
export function body59(ctx,e,color,age,z,level){
 const dir=((Math.round((e.a||0)*16/tau)%16)+16)%16
 const motion=level>0&&!reduced?.matches
 const pose=posture(e,age,motion,z)
 const img=card(e.type,color,dir,pose,z>1.8&&level?4:2)
 ctx.drawImage(img.image,img.x,img.y,img.width,img.height)
}

export function warmBody59(kind,team,dir,stride){
 return card(kind,team,dir,stride>0?9:stride<0?15:0,2)
}
export function fallen59(g,a,z){
 const phase=a.t<.07?7:a.t<.16?20:a.t<.24?21:22
 const img=card(a.kind,a.team,a.dir,phase,z>1.8?4:2)
 g.globalAlpha=min(1,(a.life-a.t)*.8)
 g.drawImage(img.image,a.x+img.x,a.y+img.y,img.width,img.height)
}
// Only a foot planting across two consecutive visible ticks disturbs soil.
export function step59(kind,id,tick){
 const p=(tick*.1*arms[kind][1]+id*.38197)*2
 return floor(p)===floor(p-.2*arms[kind][1])?0:(floor(p)&1?1:-1)
}
