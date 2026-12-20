import {foot59,muzzle59,low59,step59,fallen59} from './body59.js'
import {embers61,drift61} from './burst61.js'
import {surge59} from './aftermath-view58.js'
import {imprint,press} from './imprint.js'
import {incident,incandescence} from './irradiance.js'
// Riftline · atmospheric effects. All motion and noise here are cosmetic.
// Positions are world-projected pixels with the origin at the map corner.
import {sheet,plume} from './prometheus.js'
import {weather} from './fronts.js'
import {bridgesFor,waterAt,terrainAt} from './world.js'
import {visible} from './sim.js'
import {ambience} from './sound.js'
const TAU=Math.PI*2, sqrt=Math.sqrt, sin=Math.sin, cos=Math.cos;
const lerp=(a,b,t)=>a+(b-a)*t, unit=n=>n<0?0:n>1?1:n;
// A burst owns its random stream. Neither a hidden entity ID nor a
// different number of intervening draws can change its fracture pattern.
let salt=1
function prime(x,y,t){
  salt=Math.imul(x*16,374761393)^Math.imul(y*16,668265263)^Math.imul(t,2891336453)
}
const rnd=()=>((salt=Math.imul(1664525,salt)+1013904223>>>0)/4294967296)
const teams=['#3eddd5','#ff774a','#cca0ff'];
const tall = { core:1.9,factory:1.5,barracks:1.3,radar:1.3,lab:1.3,satellite:1.22,refinery:1.65,reactor:1.4,turret:1.08,spire:1.28,dock:1.7,airfield:1.56,wall:.78,bridge:2.2,coil:1.2,blade:1.22,hail:1.18,flak:.99 };
const kit = Object.create(null);
// The surface sheet owns these eight tiles once loaded. Replace fallback
// bitmaps with cell indices even if the first frame beat the network.
let packed=false
function useSurface(){
  for(let i=0;i<8;i++){
    const key=(i<4?'ash':'fire')+(i&3)
    kit[key]?.close?.()
    kit[key]=i
  }
  packed=true
}

// Make a small atlas of turbulent, backlit plumes. The same density field
// governs occlusion and the transition from incandescent gas to cool ash.
function atlas() {
  if(kit.glow){
    if(sheet&&!packed)useSurface()
    return
  }
  const canvas=n=>{
    const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):document.createElement('canvas');
    c.width=c.height=n;return c;
  };
  const n=96;
  let seed=711;
  const noiseGrid=Float32Array.from({length:4096},()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
  const at=(x,y)=>noiseGrid[(x&63)+(y&63)*64];
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return lerp(lerp(at(i,j),at(i+1,j),u),lerp(at(i,j+1),at(i+1,j+1),u),v);
  }
  for(let variant=0;variant<4;variant++) {
    const names=['ash','dust','fire','scar','spray','mist'];
    const cs=names.map(key=>sheet&&(key==='ash'||key==='fire')?null:kit[key+variant]=canvas(n));
    const dst=cs.map(c=>c?.getContext('2d')), pixels=dst.map(g=>g?.createImageData(n,n));
    for(let b=0;b<n;b++)for(let a=0;a<n;a++){
      const x=(a+.5)/n*2-1,y=(b+.5)/n*2-1,r=sqrt(x*x+y*y);
      if(r>=1)continue;
      const i=4*(a+b*n);
      const u=x+3+variant*5.17,v=y+1+variant*3.71;
      const f=.52*noise(u*4,v*4)+.28*noise(u*9,v*9)+.14*noise(u*18,v*18)+.06*noise(u*33,v*33);
      const w=unit((.74-r+(f-.5)*.85)*2.1)*unit((1-r)*6);
      const light=unit(.44-.23*x-.32*y+(f-.5)*1.6);
      const alpha=unit((1-r)*1.23+(f-.5)*.57)*unit((1-r)*6);
      const set=(idx,red,green,blue,k)=>{
        const d=pixels[idx].data;
        d[i]=red;d[i+1]=green;d[i+2]=blue;d[i+3]=255*k;
      };
      if(!sheet){
        const heat=unit(1-r+(f-.5)*1.65);
        set(0,26+74*light,26+68*light,30+57*light,w*(.44+.52*f));
        set(2,170+heat*200,34+233*heat*heat,5+205*heat**5,w*unit(heat+.48));
      }
      set(1,154+79*light,113+82*light,74+70*light,alpha*(.46+f*.5));
      set(3,26+f*33,18+f*22,15+f*18,alpha*(.53+.44*noise(u*70,v*70)));
      const aeration=noise(60*u,60*v)
      set(4,117+138*light,166+87*light,184+71*light,w*unit((aeration+f-.72)*2.8))
      set(5,145+96*light,171+74*light,182+69*light,alpha*(.32+.36*light))
    }
    dst.forEach((d,i)=>d?.putImageData(pixels[i],0,0));
  }
  for(const [key,inner,outer] of [['glow','#ffb13e','#ec4400'],['arc','#affaff','#14bfff'],['spark','#fffadb','#ff9e23'],['uv','#ffdffc','#ae4cff'],['surf','#f4ffff','#5ac2e8'],['brine','#ceffff','#05b9a4']]){
    const c=kit[key]=canvas(48),g=c.getContext('2d'),r=g.createRadialGradient(24,24,0,24,24,24);
    r.addColorStop(0,'#fffdeb');r.addColorStop(.09,inner+'f0');r.addColorStop(.31,outer+'7a');
    r.addColorStop(.68,outer+'28');r.addColorStop(1,outer+'00');
    g.fillStyle=r;g.fillRect(0,0,48,48);
  }
  // Displaced dust rises in torn arcs. Stamp once at the shock front,
  // then let the broken second ring flatten as the pressure dissipates.
  for(let k=0;k<3;k++){
    const cell=kit['front'+k]=canvas(224),g=cell.getContext('2d')
    const frost=kit['frost'+k]=canvas(160),snow=frost.getContext('2d')
    snow.translate(80,80);snow.scale(160/224,160/224)
    g.translate(112,112)
    for(let j=0;j<108;j++){
      const a=j*TAU/108+at(j,26+k)*.17,r=82+16*at(j,32+k)
      const w=4+at(j,46+k)*21
      g.globalAlpha=(.16+.52*at(j,51+k))*(.62+.38*sin(7*a+k))
      const x=r*cos(a)-w,y=r*sin(a)-w
      g.drawImage(kit['dust'+j%4],x,y,2*w,2*w)
      snow.globalAlpha=g.globalAlpha
      snow.drawImage(kit['mist'+j%4],x,y,2*w,2*w)
    }
  }
  // Trade a little radial-gradient resolution for one shared bed of
  // broken steel. The base of each section is in shadow. Most pieces
  // collect in the crater, with a few cross-members thrown beyond it.
  kit.wreck=canvas(96)
  const wreck=kit.wreck.getContext('2d')
  wreck.drawImage(kit.scar2,0,0)
  wreck.drawImage(kit.scar3,10,12,76,76)
  for(let i=0;i<85;i++){
    const a=at(i,21)*TAU,d=at(i,11)*36,l=i%9?2+at(i,6)*6:19
    wreck.save()
    wreck.translate(48+d*cos(a),48+d*sin(a));wreck.rotate(at(i,50)*TAU)
    wreck.fillStyle='#0d1015bd';wreck.fillRect(-l*.6,-2,l+2,6)
    wreck.fillStyle=i%3?'#403d3a':'#74513b';wreck.fillRect(-l*.5,-2,l,3)
    wreck.fillStyle=i%4?'#68605a':'#b68c65';wreck.fillRect(-l*.5,-2,l,1)
    wreck.fillStyle='#151518';wreck.fillRect(-l*.4,0,l*.8,1)
    wreck.restore()
  }
  // One piece of compressed roadbed with two pressed treads, driven from
  // the same road samples as the Goliath's movement bonus.
  const road=kit.road=canvas(88),c=road.getContext('2d')
  c.translate(44,44)
  c.fillStyle='#221d1fc7';c.fillRect(-27,-28,54,56)
  for(let n=0;n<270;n++){
    const x=at(n,39)*58-29,y=at(n,22+(n>>6))*70-35
    c.fillStyle=n%3?'#27211f69':'#b2926b36'
    c.fillRect(x,y,3,1+6*at(n,17))
  }
  for(const side of [-1,1]){
    for(let n=-24;n<27;n+=5){
      c.fillStyle='#080d10e8';c.fillRect(n,side*19-6,4,13)
      c.fillStyle='#8887859f';c.fillRect(n,side*19-6,1,11)
    }
    for(let n=-20;n<26;n+=24){
      c.fillStyle='#fcb267cb';c.fillRect(n,side*28,9,1.7)
    }
    line(c,-6,side*6,0,0,2,'#ffbb63',.75)
  }
  // White leading edges stay readable on a dark road. The silhouette
  // carries on snow where the additive tracer alone blows out.
  for(const [name,hull,tip,trim] of [
    ['missile',[-11,-6,-5,-2,7,-2,14,0,7,2,-5,2,-11,6,-9,0],'#e1faff','#38cbe1'],
    ['bomb',[-12,-6,-5,-3,5,-4,10,-2,12,0,10,2,5,4,-5,3,-12,6,-10,0],'#ffe0a3','#ef6539'],
    ['shell',[-7,-3,3,-3,9,0,3,3,-7,3],'#fff3c4','#ff792a'],
    ['rod',[-11,-1.5,3,-1.5,11,0,3,1.5,-11,1.5],'#fffce2','#ffb952']
  ]){
    const cell=kit[name]=canvas(80),c=cell.getContext('2d')
    c.translate(40,40);c.scale(2.5,2.5)
    c.beginPath();c.moveTo(hull[0],hull[1])
    for(let i=2;i<hull.length;i+=2)c.lineTo(hull[i],hull[i+1])
    c.closePath();c.lineJoin='round';c.strokeStyle='#0c131c';c.lineWidth=2.2;c.stroke()
    const shade=c.createLinearGradient(0,-3,0,3)
    shade.addColorStop(0,name==='shell'?'#f5ae71':'#c2d3db')
    shade.addColorStop(.57,name==='shell'?'#ac3913':'#3f4c62')
    shade.addColorStop(1,'#192131')
    c.fillStyle=shade;c.fill()
    c.fillStyle=trim;c.fillRect(-6,-1.7,2.6,3.4)
    c.fillStyle=tip;c.fillRect(-.7,-1.36,7.2,1.8)
    if(name==='missile'||name==='bomb'){
      c.fillStyle=trim;c.fillRect(-9,-3.5,1.5,7)
      if(name==='missile'){c.fillStyle='#fff7bd';c.fillRect(-15,-1.1,6,2.2)}
    }
  }
  // Make atlas cells immutable once. This keeps the compositor from
  // snapshotting a canvas again for each translucent particle.
  for(const k in kit)if(kit[k].transferToImageBitmap)kit[k]=kit[k].transferToImageBitmap()
  if(sheet)useSurface()
}
// Optical depth is integrated offline. A missing asset leaves the original
// generated plume available. Never retain the sheet in per-particle state.
function blit(g,img,x,y,r,opacity,scaleY=1){
  if(r<.1||opacity<.006)return;
  g.globalAlpha=unit(opacity);
  if(typeof img==='number'){
    const cell=img
    const d=2.36*r
    g.drawImage(sheet,(cell&3)*128,cell<4?0:128,128,128,x-d*.5,y-d*scaleY*.5,d,d*scaleY)
  }else g.drawImage(img,x-r,y-r*scaleY,r*2,r*2*scaleY);
}
export function softPuff(g,x,y,r,a,phase=0,type='mist',aspect=1){
  atlas()
  const prev=g.globalAlpha
  blit(g,kit[type+(phase&3)],x,y,r,a,aspect)
  g.globalAlpha=prev
}
function line(g,x,y,X,Y,w,color,alpha){
  g.globalAlpha=unit(alpha);g.strokeStyle=color;g.lineWidth=w;
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
}
function circle(g,x,y,r,w,color,alpha){
  g.globalAlpha=unit(alpha);g.strokeStyle=color;g.lineWidth=w;
  g.beginPath();g.ellipse(x,y,r,r*.65,0,0,TAU);g.stroke();
}
const stamp=(array,cap,item)=>{if(array.length>=cap)array.shift();array.push(item)};
// Preserve the dominant flash in a chain of simultaneous ruptures. At
// capacity replace the lowest remaining mass instead of evicting the
// founding blast. The scan is limited to six or twelve active columns.
function retain61(array,cap,item){
 if(array.length<cap){array.push(item);return}
 let low=item.s,worst=-1
 for(let i=0;i<array.length;i++){
  const a=array[i],mass=a.s*(1-unit(a.t/a.life))
  if(mass<=low){low=mass;worst=i}
 }
 if(worst>=0)array[worst]=item
}
function age(array,dt) {
  if(!array.length)return
  let i=0;
  for(const obj of array){
    obj.t+=dt;
    if(obj.t<obj.life)array[i++]=obj;
  }
  array.length=i;
}
const muzzle={
  rifle:[12,11,0.55],buggy:[20,15,.7],tank:[31,18,1.1],artillery:[35,22,1.24],
  rocket:[11,14,.84],mech:[17,23,.96],turret:[32,31,1],
  goliath:[60,18,1.48],carrier:[49,15,1.34],cutter:[42,14,1.12],marine:[13,13,.83],
  fighter:[22,38,.9],shrike:[28,40,.92],flak:[32,35,.97],hail:[59,25,.76],
  guard:[16,13,.82],scout:[13,12,.65],tide:[23,13,.76],ghost:[24,11,.72],
  anvil:[31,16,.97],breaker:[43,21,1.38],undertow:[42,3,1.23],
  bellwether:[19,48,1.25],veil:[23,39,1.14],peregrine:[30,13,1.08]
};
const high=new Set(['fighter','shrike','lift','bellwether','veil'])
const watercraft=new Set(['carrier','cutter','dock','undertow','breaker'])
const infantry=new Set(['marine','guard','scout','rifle','rocket'])
const strength={carrier:1.68,breaker:1.62,goliath:1.52,bellwether:1.55,undertow:1.2,buggy:.68}
const roundType={tank:'rod',goliath:'rod',rocket:'missile',carrier:'missile',fighter:'missile',shrike:'missile',
  artillery:'shell',breaker:'shell',bellwether:'bomb'}
const cast={ghost:'uv',scout:'uv',undertow:'uv',veil:'uv',peregrine:'brine',turret:'arc',mech:'arc'}
const volley={hail:5,buggy:3,fighter:3,tide:3,rifle:2,marine:2,flak:2,guard:2,anvil:2}
const loft={artillery:.35,rocket:.123,carrier:.19,shrike:.055,goliath:.078,breaker:.24,veil:.064,bellwether:.085}
const flight={artillery:.34,rocket:.243,tank:.135,goliath:.197,carrier:.24,shrike:.176,breaker:.33,undertow:.42,bellwether:.31,veil:.18,peregrine:.163}
const impact={artillery:1.75,goliath:1.54,carrier:1.23,breaker:1.62,bellwether:1.93,undertow:1.34,veil:1.08}
// Rebuild visible damage from entity state so loaded saves and replays show
// the same damage thresholds without adding particle state to the simulation.
export function damagePlume(g,e,t){
  const k=e.type;
  if(e.build<1||infantry.has(k)||k==='spire'||(k==='mole'&&e.walking))return;
  atlas();
  const a=e.a||0,air=high.has(k),base=tall[k],hot=e.hp<.26*e.maxHp;
  const size=base||(strength[k]?strength[k]*.74:.64);
  const x=k==='dock'?-70:base?-9*size:-12*size*cos(a);
  const y=base?-21*size:-(air?(k==='bellwether'?48:39):13)-8*size*sin(a);
  const clock=t+(e.id||0)*.407,level=unit((.52-e.hp/e.maxHp)*4);
  const dx=e.walking?-cos(a)*(air?72:33):0,dy=e.walking?-sin(a)*(air?48:22):0;
  g.save();
  const n=base?6:4;
  for(let j=0;j<n;j++){
    const p=(clock*(air?1.03:.72)+j/n)%1;
    const u=x+(dx+size*(18+6*sin(clock*4+j)))*p;
    const v=y+(dy-36*size)*p;
    blit(g,kit['ash'+j%4],u,v,size*(9+20*p),level*(1-p)*.89);
  }
  if(hot){
    const pulse=1+.24*sin(clock*21)+.14*cos(clock*31);
    blit(g,kit['fire'+(Math.floor(clock*9)%4)],x,y-3*size,8*size*pulse,.96,1.36);
    g.globalCompositeOperation='lighter';
    blit(g,kit.glow,x,y,17*size*pulse,.54);
  }
  g.restore();
}
// Draw the forks once per discharge and refresh two more times. Discrete
// strokes keep their shape under pause and when the camera is following.
function discharge(g,a){
  const f=a.t/a.life,fade=unit((1-f)*2.45),dx=a.tx-a.x,dy=a.ty-a.y
  if(a.kind==='blade'){
    const front=unit(f*8),x=a.x+front*dx,y=a.y+front*dy
    const w=fade*(1.3+.34*cos(f*42))
    line(g,a.x,a.y,x,y,23*w,'#9415ff',.095*fade)
    line(g,a.x,a.y,x,y,11*w,'#b439ec',.19*fade)
    line(g,a.x,a.y,x,y,5*w,'#d366fa',.62*fade)
    line(g,a.x,a.y,x,y,1.7*w,'#f5d8ff',fade)
    for(let i=0;i<3;i++){
      const u=(f*2.9+i/3)%1
      blit(g,kit.uv,a.x+u*front*dx,a.y+u*front*dy,21,fade*.4)
    }
    blit(g,kit.uv,a.x,a.y,54,fade)
    blit(g,kit.uv,x,y,69,fade)
    blit(g,kit.uv,x,y,99,fade,.09)
    return
  }
  const b=a.chain?.69:1,salt=a.x*.03+a.tx*.17+Math.floor(f*4)*4.34
  const length=Math.hypot(dx,dy)||1,count=Math.max(10,Math.min(64,Math.round(length/7)))
  const nx=-dy/length,ny=dx/length
  g.beginPath()
  g.moveTo(a.x,a.y)
  for(let i=1;i<=count;i++){
    const u=i/count
    const jitter=b*sin(u*Math.PI)*(sin(i*.57+salt)*9+sin(i*1.52+salt)*5+cos(i*711+salt*72)*6)
    const x=a.x+u*dx+nx*jitter,y=a.y+u*dy+ny*jitter
    g.lineTo(x,y)
  }
  g.lineJoin='round'
  for(const [r,stroke,opacity] of [[30,'#6d6cfb',.056],[15,'#6187fb',.14],[6,'#647bff',.4],[2.2,'#ddfaff',1]]){
    g.lineWidth=r*b;g.strokeStyle=stroke;g.globalAlpha=fade*opacity;g.stroke()
  }
  g.beginPath()
  for(let j=0;j<6;j++){
    const u=.08+j*.137,side=j%2?-1:1
    let x=a.x+u*dx,y=a.y+u*dy
    g.moveTo(x,y)
    for(let k=0;k<7;k++){
      const v=side*b*(3+9*cos(salt+j*6+k*2.1))
      x+=dx*.027+v*nx
      y+=dy*.027+v*ny
      g.lineTo(x,y)
      if(k===4){g.lineTo(x+16*nx*side,y+16*ny*side);g.moveTo(x,y)}
    }
  }
  g.lineWidth=1;g.globalAlpha=fade*.69;g.strokeStyle='#bbaeff';g.stroke()
  blit(g,kit.arc,a.x,a.y,87*b,fade)
  blit(g,kit.uv,a.x,a.y,126*b,fade*.6,.12)
  blit(g,kit.arc,a.tx,a.ty,48*b,fade)
  blit(g,kit.spark,a.tx,a.ty,55*b,fade*.9)
}
// Three load paths buckle in sequence. Take slices of the last visible
// facade from the art cache. No sprite copies or references survive a draw.
function fail(g,a,v){
  const img=a.team&&v.remains?.(a.kind,a.team)
  if(!img)return
  const {canvas,cellW,cellH,left,top}=img
  if(a.t<=0){g.globalAlpha=1;g.drawImage(canvas,a.x-left,a.y-top,cellW,cellH);return}
  const w=canvas.width/3,d=cellW/3
  for(let i=-1;i<=1;i++){
    const f=unit((a.t-.07*(1+i*a.side))/.36),p=f*f
    if(f===1)continue
    const x=(i+1)*d-left
    g.save()
    g.translate(a.x+x+(i*18+a.side*8)*p,a.y+11*p)
    g.transform(1,i*p*.25,-i*p*.34,1-p*.82,0,0)
    g.globalAlpha=1-p*p
    g.drawImage(canvas,(i+1)*w,0,w,canvas.height,0,-top,d,cellH)
    g.restore()
  }
}
const tread={goliath:27,tank:14,anvil:16,tide:15,miner:15,artillery:13,buggy:10}
const stern={carrier:43,breaker:40,cutter:29,landing:21,undertow:24,peregrine:17,tide:16,marine:8}
const wrap=(n,k)=>n-Math.floor(n/k)*k

// Two planes of precipitation. The airborne phase moves with the same
// front as the ground light. Integer scatter replaces per-drop sin/cos.
// Keep dark regions noisy and let clear sectors open up for targeting.
function sky(g,map,t,v){
  const {z,w,h,weather:f}=v
  if(z<(v.sky?.28:.49)||f<.12||v.building||v.sky==='cloud')return
  const snow=map===4||map===6,ash=map===5,dry=map<3
  const density=(v.sky?Math.min(136,w*h*z*z/6700):Math.min(85,w*h*z*z/12300))*(.44+.56*f)
  const gust=sin(t*.84),slant=(5+gust*1.7)*(.7+.45*f)
  g.save()
  for(let j=0;j<2;j++){
    const d=.52+j*.52,fall=t*d*(snow?67:ash?-48:dry?8:413)
    const wind=d*(t*(snow?72:ash?90:163)-31*cos(t*.84))
    const left=wind-v.x*(1+j*.09),top=fall-v.y*(1+j*.09)
    const sway=14*sin(t*2+j)
    g.beginPath()
    for(let i=0;i<density;i++){
      const k=Math.imul(i+151*j+1,0x9e3779b9)
      const n=Math.imul(k^(k>>>15),0x85ebca6b)
      const x=v.x+wrap((n&65535)*.34+left+(snow||ash?sway*(n>>28)/8:0),w)
      const y=v.y+wrap((n>>>16)*.28+top,h)
      g.moveTo(x,y);g.lineTo(x+d*(snow?1.1:ash?2:slant),y+d*(snow?1:ash?-1:dry?.5:13))
      if(ash&&i%9===0)blit(g,kit.glow,x,y,6*d,.74*f)
    }
    g.lineWidth=(snow||ash?2.1:1.1)*d/z
    if(v.sky&&snow)g.lineCap='round'
    g.globalAlpha=(v.camera?1:.78)*f*(ash?.91:snow?.69:dry?.31:.32)
    if(v.sky)g.globalAlpha=Math.min(1,g.globalAlpha*1.36)
    g.strokeStyle=ash||dry?'#ffca76':snow?'#ffffff':'#c4e8f5'
    g.stroke()
  }
  g.restore()
}

export class Effects {
  constructor(){
    this.pending=new Map();this.shots=[];this.clouds=[];this.flares=[];this.sparks=[];this.debris=[];this.rings=[];this.scars=[];
    this.wakes=[];this.lastTrail=new Map();this.plumes=[];this.columns=[];this.bursts61=[]
    this.facing59=new Map();this.fallen59=[];this.fronts59=[];this.brass59=[]
    this.calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  }
  // Sample only known actors and only once per simulation step. Trails keep
  // the curve a vessel actually followed, even after a turn or a stop.
  trails(s,things,view){
    if(this.lastTick===s.tick)return
    this.lastTick=s.tick
    if(this.lastTrail.size>260)this.lastTrail.clear()
    for(const [id,a] of this.facing59)if(a.tick!==s.tick-1)this.facing59.delete(id)
    for(const e of things){
      if(e.memory)continue
      const k=e.type,prior=this.lastTrail.get(e.id)
      // A deployed Mole has no regular Factory facade.
      if(e.deployed&&k==='factory'&&prior!==false)this.lastTrail.set(e.id,false)
      if(foot59(k)){
        // A one-tick snapshot of facing and stance only. Event handlers
        // must never search the simulation for a hidden firing position.
        const old=this.facing59.get(e.id)
        const dry=k!=='marine'||!waterAt(s,e.x,e.y)
        const dir=((Math.round((e.a||0)*16/TAU)%16)+16)%16
        this.facing59.set(e.id,{tick:s.tick,dir,low:low59(e,s.tick),dry})
        if(dry){
          if(!e.walking||this.calm||!view.level||view.z<.66||old?.tick!==s.tick-1)continue
          const side=step59(k,e.id,s.tick)
          if(!side)continue
          const u=cos(e.a||0),v=sin(e.a||0),x=e.x*48-5*u-2*side*v,y=e.y*32-3*v+1.33*side*u
          const frost=s.map===4||s.map===6
          stamp(this.wakes,240,{kind:frost?'mist':'dust',x,y,r:9,life:.41,alpha:.51,
            dx:-u*9,dy:-v*6-5,aspect:.75,t:0,ix:e.id&3})
          continue
        }
      }
      if(!e.walking){
        if(k==='mole'&&prior?.tick===s.tick-1){
          const x=e.x*48,y=e.y*32
          prime(x,y,s.tick)
          this.ring(x,y,86,'#e1c3ff',.74)
          this.ring(x,y,97,'#d89fff',.89,.13)
          this.flare(x,y-6,'uv',64,.37)
          this.fracture(x,y,13,1,0)
          for(let j=0;j<7;j++)this.puff('ash',x,y,31,.9,43*cos(j),28*sin(j)-18)
        }
        continue
      }
      if(infantry.has(k)&&k!=='marine'||k==='mech')continue
      const a=e.a||0,ux=cos(a),uy=sin(a),X=e.x*48,Y=e.y*32
      const air=high.has(k),sea=!!stern[k]&&(watercraft.has(k)||waterAt(s,e.x,e.y)),sub=k==='undertow'
      const rush=k==='peregrine'&&e.boost>s.tick
      if(prior?.tick>=s.tick-2&&Math.hypot(X-prior.X,(Y-prior.Y)*1.5)<(view.z<.69?16:8)){
        if(prior.seen===s.tick-1)prior.seen=s.tick
        continue
      }
      prime(X,Y,s.tick)
      this.lastTrail.set(e.id,{X,Y,tick:s.tick,seen:s.tick})
      const position=(x,y,h=0)=>({x:X+x*ux-y*uy,y:Y+(x*uy+y*ux)*.667-h})
      const leave=(kind,pos,r,life,alpha,dx=0,dy=0,aspect=.57)=>{
        stamp(this.wakes,240,{kind,x:pos.x,y:pos.y,r,life,alpha,dx,dy,aspect,t:0,ix:rnd()*4|0})
      }
      if(air){
        // The airframe's wake touches down behind the wings. Twin outward
        // currents separate powder or water from the hot exhaust overhead.
        if(!this.calm&&view.z>.83&&view.level===2&&(k==='lift'||k==='bellwether'||!(s.tick%3))){
          const wet=waterAt(s,e.x,e.y),type=wet?'spray':s.map===4||s.map===6?'mist':'dust'
          const size=k==='lift'?35:k==='bellwether'?29:20
          for(let side=-1;side<=1;side+=2)
            leave(type,position(-size*.8,size*.47*side),size,.84,wet?.64:.49,
              -18*ux-uy*side*size,-12*uy+ux*side*size*.667-5,.47)
        }
        if(k==='lift')continue
        const heavy=k==='bellwether',veil=k==='veil'
        const rise=heavy?48:39,tip=heavy?21:veil?29:9
        for(let side=-1;side<=1;side+=2){
          const p=position(heavy?-41:-25,side*tip,rise)
          leave(heavy?'ash':'mist',p,heavy?19:12,heavy?1.52:.79,veil?.35:.59,10,heavy?-14:-5,.83)
          if(!this.calm&&prior?.tick===s.tick-1&&!heavy&&view.level===2&&view.z>.65){
            const dx=prior.X-X,dy=prior.Y-Y
            if(Math.abs(dx)+Math.abs(dy)<90)leave(veil?'violet':'white',p,2.1,.48,veil?.32:.42,dx,dy)
          }
        }
      }else if(sea){
        const w=stern[k],breaker=k==='breaker',p=position(-w*.92,0)
        const soft=breaker&&view.level===2
        leave('spray',p,w*(rush?1.47:1.04),sub?.86:1.9,sub?.23:soft?.48:.68,4,0)
        if(!sub)for(let side=-1;side<=1;side+=2){
          leave('spray',position(.37*w,.64*w*side),w*.86,1.38,soft?.48:.84,-side*uy*33,side*ux*22)
          if(view.level!==0&&breaker&&view.z>.6){
            this.puff('spray',X+ux*46,Y+uy*30,26,.58,-uy*28*side,ux*21*side-16,0,soft?.46:.92)
          }
        }

      }else if(k==='mole'){
        leave('uv',position(0,0),27,.65,.37)
        leave('ash',position(-8,0),22,.88,.79,5,-6)
      }else if(k!=='marine'){
        if(!view.level)continue
        const w=tread[k]||16,p=position(-w,0),road=tread[k]&&view.surface?.(s,e)>=2
        if(tread[k]&&k!=='goliath'&&view.z>.49){
          if(view.level===2&&view.z>.86&&!this.calm){
            // One paired print, including its turn angle. Imprint never
            // connects samples across an interval outside line of sight.
            leave('track',p,w*.38,road?1.36:2.63,road?.19:.31,-ux*13,-uy*9)
            this.wakes[this.wakes.length-1].print=imprint(k,prior,s.tick,X,Y,ux,uy,w)
          }else for(let side=-1;side<=1;side+=2)
            leave('track',position(-w,.7*w*side),w*.38,2.25,.26,-ux*13,-uy*9)
        }
        if(rush)leave('brine',p,32,.39,.57)
        if(road)continue
        const frost=s.map===4||s.map===6
        // Wheel slip flings material away from the loaded outside tyre.
        const close=prior?.seen===s.tick-1&&prior.tick>=s.tick-3
        const skid=close?Math.max(-1,Math.min(1,((prior.Y-Y)*1.5*ux-(prior.X-X)*uy)/8)):0
        const spin=this.calm?0:skid+(.5-rnd())*.48
        leave(frost||k==='ghost'?'mist':'dust',p,w*(1.3+.53*Math.abs(spin)),k==='goliath'?1.54:.92,k==='ghost'?.33:.63,
          7-ux*w-uy*w*spin*2,-10-(uy-ux*spin*2)*w*.667)
      }
    }
  }
  // Vent anchors are measured from the fixed orthographic model. The
  // factory stack has a shorter plume. Smoke never queries an opponent queue.
  exhaust(g,e,t,level){
    const refinery=e.type==='refinery',power=e.type==='reactor'
    if(e.deployed||!refinery&&!power&&e.type!=='factory')return
    const heat=e.hp<e.maxHp*.52
    if(heat)return
    const x=refinery?37.9:power?1:-17.8,y=refinery?-58:power?-53:-72
    const clock=t*(power?.41:.57)+e.id*.318
    const n=level===2?4:2,alpha=g.globalAlpha
    for(let i=0;i<n;i++){
      const u=(clock+i/n)%1,wind=14*u*u+3*sin(3*u+t*.74+e.id)
      const lift=(refinery?49:37)*u,r=(power?8:5)+16*u
      blit(g,kit[(power?'mist':'ash')+((i+e.id)&3)],x+wind,y-4-lift,r,(power?.26:.43)*sin(u*Math.PI),1.13)
      if(refinery&&level===2)blit(g,kit['mist'+i],21+wind*.71,-75-lift*.8,r*.82,.39*sin(u*Math.PI))
    }
    g.globalAlpha=alpha
  }
  ground(g,s,things,dt,t,v){
    atlas()
    this.view=v
    this.skyMap=s.map;this.skyTime=t
    const air=weather(s.map,this.calm&&v.sky?0:t,v.x+v.w*.5,v.y+v.h*.5)
    v.weather=!v.sky?air:v.sky==='sun'?0:v.sky==='cloud'?.5*air:.66+.34*air
    const left=v.x-90,right=v.x+v.w+90,top=v.y-70,bottom=v.y+v.h+70
    g.save()
    if(s.roads?.length){
      if(this.roadTick!==s.tick||this.roadViewer!==v.viewer){
        this.roadTick=s.tick;this.roadViewer=v.viewer
        this.roads=[]
        for(const r of s.roads){
          if(!(v.viewer<0||r.p===v.viewer||visible(s,v.viewer,r.x,r.y)))continue
          const surface=terrainAt(s,r.x,r.y)
          // When a deck goes down the road must go with it. An intact
          // bridge only takes shallow pressure marks, without a dirt bed.
          if(surface!==1)this.roads.push({...r,deck:surface===2})
        }
      }
      for(const r of this.roads){
        const x=r.x*48,y=r.y*32
        if(x<left||x>right||y<top||y>bottom)continue
        g.save();g.translate(x,y);g.scale(1,2/3);g.rotate(r.a||0)
        g.globalAlpha=(r.deck?.38:.77)*unit((r.until-s.tick)/30)
        if(r.deck)g.scale(1,.79)
        g.drawImage(kit.road,-44,-44)
        g.restore()
      }
    }
    for(const a of this.scars)if(a.x>left&&a.x<right&&a.y>top&&a.y<bottom){
      const wreck=a.kind&&v.level&&!v.building&&v.z>.48
      const opacity=.92*unit((a.life-a.t)/4)
      if(a.t<0){
        if(wreck&&!this.calm)fail(g,a,v)
        continue
      }
      if(wreck&&a.t>.31){
        g.save()
        g.translate(a.x,a.y);g.scale(a.side,.66);g.rotate(a.index*1.4)
        blit(g,kit.wreck,0,0,1.24*a.r,opacity)
        if(a.t<4&&!this.calm){
          const heat=.85*(1-a.t/4)
          blit(g,kit.glow,-.43*a.r,0,.27*a.r,heat)
          blit(g,kit.glow,.3*a.r,.29*a.r,.2*a.r,heat)
        }
        g.restore()
      }else blit(g,kit['scar'+a.index],a.x,a.y,a.r,opacity,.63)
      if(wreck&&a.t<.5&&!this.calm)fail(g,a,v)
    }
    for(const a of this.fronts59){
      if(a.t<0||!v.level||a.x<left-a.r||a.x>right+a.r||a.y<top-a.r||a.y>bottom+a.r)continue
      const f=a.t/a.life
      blit(g,kit[(s.map===4||s.map===6?'frost':'front')+a.ix],a.x,a.y,a.r*(.13+.87*f*(2-f)),
        a.alpha*unit(f*16)*(1-f)**1.65,.665)
    }
    for(const a of this.fallen59){
      if(a.t<0||a.x<left||a.x>right||a.y<top||a.y>bottom)continue
      fallen59(g,a,v.z)
    }
    g.globalAlpha=1
    if(this.bursts61.length)drift61(g,this.bursts61,v,true,blit,kit)
    incident(g,this,things,v)
    this.trails(s,things,v)
    for(const a of this.wakes){
      if(v.level===0&&a.kind!=='spray'&&a.kind!=='brine')continue
      if(a.x<left||a.x>right||a.y<top||a.y>bottom)continue
      const p=a.t/a.life,fade=a.alpha*(1-p)
      if(a.kind==='track'||a.kind==='white'||a.kind==='violet'){
        const track=a.kind==='track'
        if(track&&a.print){
          press(g,a.print,fade)
          continue
        }
        line(g,a.x,a.y,a.x+a.dx,a.y+a.dy,a.r,track?'#130f11':a.kind==='white'?'#d8fbff':'#d2a6ff',fade)
      }else{
        const r=a.r*(.44+p*.99),im=kit[a.kind]||kit[a.kind+a.ix]
        blit(g,im,a.x+a.dx*p,a.y+a.dy*p,r,fade,a.aspect)
      }
    }
    // Sweep the visible part of a cloud band instead of scanning every
    // possible cell on the continent. Its wisps are independent of actors.
    if(!v.sky&&!this.calm&&!v.building&&v.level!==0&&v.z>.5&&v.weather>.36){
      const dry=s.map===5||s.map<3,dx=32*t
      for(let j=Math.floor((top-50)/374);j*374<bottom+260;j++){
        const x=left+wrap(j*971+dx-left-304,1298)-174
        const y=374*j+129+52*sin(t*.28+j)
        if(x<=right+278&&y>top-125&&y<bottom+130)
         blit(g,kit[(dry?'dust':'mist')+(j&3)],x,y,324,(v.camera?.44:.32)*(v.weather-.36),.29)
      }
    }
    g.restore()
    const delta=Math.min(.14,Math.max(0,dt))
    age(this.wakes,delta)
    age(this.fronts59,delta)
    age(this.fallen59,delta)
    if(!(this.nextAudio>t)){
      this.nextAudio=t+.24
      ambience(s,things,v)
    }
  }
  puff(kind,x,y,r,life,dx,dy,delay=0,alpha=1){
    if(kind==='dust'&&(this.skyMap===4||this.skyMap===6))kind='mist'
    stamp(this.clouds,182,{kind,index:rnd()*4|0,x,y,r,life,dx,dy,t:-delay,alpha});
  }
  flash(x,y,r,blue=false,life=.14,delay=0){
    stamp(this.flares,90,{x,y,r,blue,life,t:-delay});
  }
  flare(x,y,color,r,life=.28,delay=0){
    stamp(this.flares,90,{x,y,r,color,life,t:-delay})
  }
  fracture(x,y,count,size,delay){
    for(let i=0;i<count;i++){
      const a=i*TAU/count,speed=(24+rnd()*51)*size
      stamp(this.debris,76,{x,y,t:-delay,life:.73+rnd()*.61,dx:speed*cos(a),dy:.63*speed*sin(a),
        apex:(21+rnd()*29)*size,r:(1.4+rnd()*2.3)*size,spin:(rnd()-.5)*26})
    }
  }
  splash(x,y,s,delay=0){
    this.ring(x,y,58*s,'#abe3f9',1.18,delay,.15)
    if(this.calm||this.view?.level===0)return
    for(let i=-1;i<=1;i++){
      const h=(60+rnd()*38-16*Math.abs(i))*s
      stamp(this.plumes,48,{x,y,t:-delay-rnd()*.07,life:.64+rnd()*.46,h,dx:i*s*42,r:s*(16+8*rnd()),ix:rnd()*4|0})
    }
    this.puff('spray',x,y,64*s,1.31,7,-9,delay+.13)
  }
  scatter(x,y,s,qty,blue=false,delay=0,angle){
    const count=this.calm?1:this.sparks.length>184?Math.min(3,qty):qty;
    for(let i=0;i<count;i++){
      const a=angle===undefined?rnd()*TAU:angle+(rnd()-rnd())*1.64,vel=(38+rnd()*150)*s;
      stamp(this.sparks,260,{x,y,t:-delay,life:.105+rnd()*.245,vx:cos(a)*vel,vy:sin(a)*vel*.83-48*s,
        gravity:135+rnd()*170,width:.5+rnd()*1.25,blue});
    }
  }
  ring(x,y,r,color,life=.45,delay=0,alpha=.52){
    stamp(this.rings,32,{x,y,r,color,life,t:-delay,alpha});
  }
  mark(x,y,r,life,kind,team,delay=0) {
    stamp(this.scars,54,{x,y,r,index:rnd()*4|0,life,t:-delay,kind,team,side:rnd()<.5?-1:1});
  }
  pressure59(x,y,s,delay=0,single=false){
    if(this.calm||!this.view?.level||this.view.z<.44)return
    const ix=Math.abs(Math.trunc(x+y))%3
    stamp(this.fronts59,26,{x,y,r:(single?75:83)*s,t:-delay,life:.62,alpha:1,ix})
    if(!single)stamp(this.fronts59,26,{x,y,r:64*s,t:-delay-.13,life:.68,alpha:.73,ix:(ix+1)%3})
  }
  blast(x,y,s,big=false,delay=0,industrial=false){
    prime(x,y,s*48)
    const column=!!plume&&big&&!this.calm&&this.view?.level!==0&&this.view?.z>.35
    if(column)retain61(this.columns,12,{x,y,s,t:-delay,industrial,life:.91+.17*sin(x*1.15+y*.31)})
    const major=industrial&&column&&this.view.z>.47
    if(major)retain61(this.bursts61,this.view.camera||this.view.z>1.32?6:3,{x,y,s,t:-delay,life:3.62,ix:Math.abs(Math.floor(x+y))%3,snow:this.skyMap===4||this.skyMap===6})
    this.flash(x,y-6,78*s,false,.24,delay);
    this.scatter(x,y-10,s,Math.ceil(s*9),false,delay);
    this.ring(x,y,54*s,'#ffd791',.34,delay,major?.14:.52);
    const n=this.calm?2:major?4:Math.min(9,Math.ceil(4*s));
    for(let i=0;i<n;i++){
      const a=TAU*i/n,d=(10+rnd()*19)*s;
      this.puff('dust',x,y,25*s,.5+rnd()*.52,d*cos(a)*1.45,d*sin(a)*.7-3,delay,.68);
      const cx=x+cos(a)*d*.56,cy=y+sin(a)*d*.36-(big?11:5)*s;
      const lag=delay+rnd()*.15;
      this.puff('ash',cx,cy, (24+rnd()*14)*s*(major?.8:1),1.1+rnd()*1.05,
        (rnd()*27+cos(a)*12)*s,-(26+rnd()*32)*s,lag+.036,.92);
      this.puff('fire',cx,cy,(19+rnd()*16)*s,.31+rnd()*.36,
        (cos(a)*9+6)*s, (sin(a)*11-20)*s,lag,major?.17:column?.46:1);
      if(big&&i%3===1){
        this.flash(cx,cy,(major?33:49)*s,false,.22,lag+.23);
        this.puff('fire',cx,cy+6,26*s,.43,7*s,-13*s,lag+.2,major?.42:1);
      }
    }
    if(!this.calm)this.fracture(x,y,n,s,delay)
  }
  push(ev,team,state) {
    if(!ev||!Number.isFinite(ev.x+ev.y))return;
    const x=ev.x*48,y=ev.y*32,kind=ev.unit;
    prime(x,y,state?.tick)
    switch(ev.type){
      case 'cook61':
        this.pressure59(x,y,1.14)
        this.blast(x,y,1.21,true,0,true)
        if(!this.calm){
          this.scatter(x,y-14,1.73,12,false,.082,-1.57)
          this.puff('fire',x,y-13,19,.48,9,-73,.13)
        }
        break
      case 'slab61':
      case 'fracture60': {
        const landed=ev.type==='slab61',size=landed?.89:ev.stage===1?.65:1
        const dx=ev.nx||0,dy=ev.ny||0,u=x+dx*22,v=y+dy*14-(landed?0:ev.stage===1?32:12)
        if(!this.calm){
          this.fracture(u,v,landed?5:8,size,0)
          this.scatter(u,v,.84,landed?7:3,false,0,landed?-1.57:Math.atan2(dy,dx))
          if(landed)this.pressure59(x,y,.63)
        }
        for(let i=-1;i<=1;i++)this.puff('dust',u,v,31*size,.93,dx*32+27*i,dy*25-12+5*i,0,.94)
        break
      }
      case 'glance61': {
        if(!Number.isFinite(ev.tx+ev.ty))break
        // A deflection belongs to the immediately preceding visible volley.
        // Never infer the origin or manufacture a shot from contact alone.
        const a=this.shots.at(-1)
        if(!a||a.source61!==ev.id||a.kind!==kind||a.t>0||a.ray||a.tick61!==state?.tick)break
        const delay=a.life*unit(Math.hypot(x-a.x,y-7-a.y)/Math.max(1,Math.hypot(a.tx-a.x,a.ty-a.y)))
        const tx=ev.tx*48,ty=ev.ty*32-5
        stamp(this.shots,130,{x,y:y-7,tx,ty,life:.118,t:-delay,kind:'ricochet',s:.84,arc:0,alt:5})
        this.scatter(x,y-7,.9,8,false,delay,Math.atan2(ty-y+7,tx-x))
        this.flare(x,y-7,'spark',25,.12,delay)
        break
      }
      case 'fire': {
        if(!Number.isFinite(ev.tx+ev.ty))break;
        const alt=high.has(ev.targetType)?(ev.targetType==='bellwether'?48:39):tall[ev.targetType]&&ev.targetType!=='bridge'?27:9
        const sea=watercraft.has(ev.targetType)||!!(state&&!high.has(ev.targetType)&&waterAt(state,ev.tx,ev.ty))
        const tx=ev.tx*48+(rnd()-.5)*8,ty=ev.ty*32-alt+(rnd()-.5)*8;
        if(kind==='coil'||kind==='blade'){
          const originY=y-(ev.chain?10:kind==='coil'?69:47)
          const life=kind==='blade'?.42:.236
          this.pending.set(ev.tx+','+ev.ty,.096)
          stamp(this.shots,130,{x,y:originY,tx,ty,life,t:0,kind,chain:ev.chain,ray:true})
          this.scatter(tx,ty,kind==='blade'?1.25:1,12,true,.057)
          this.puff('ash',tx,ty,26,.8,8,-28,.06)
          if(kind==='blade')this.puff('fire',tx,ty,32,.36,11,-18,.15)
          if(sea)this.splash(tx,ty+12,.59,.11)
          if(!ev.chain)this.flare(tx,ty,kind==='coil'?'spark':'uv',77,.26,.058)
          break
        }
        const dx=tx-x,dy=ty+alt-y;
        const gunner=this.facing59.get(ev.id)
        const onFoot=infantry.has(kind)&&gunner?.dry!==false
        const [barrel,top,offset]=onFoot?muzzle59(kind,gunner?.low):muzzle[kind]||[15,14,0]
        const s=muzzle[kind]?.[2]??.8
        const dist=Math.hypot(dx,dy*1.5)||1,len=Math.min(.52,barrel/dist);
        const dir=Math.round(Math.atan2(ev.ty-ev.y,ev.tx-ev.x)*16/TAU)*TAU/16
        const ux=cos(dir),uy=sin(dir)
        const X=onFoot?x+ux*barrel-uy*offset:x+dx*len
        const Y=onFoot?y-top+(uy*barrel+ux*offset)*.667:y-top+dy*len
        const hue=cast[kind],plasma=!!hue;
        const heavy=!!flight[kind]||kind==='cutter'||kind==='flak'||kind==='anvil';
        const arc=Math.min(dist*(loft[kind]||0),120)
        const life=flight[kind]||(plasma?.114:.107)
        this.pending.set(ev.tx+','+ev.ty,life);
        const count=volley[kind]||1;
        for(let i=0;i<count;i++){
          const delay=i*(kind==='hail'?.032:.046);
          const lane=(i%2?1:-1)*(kind==='hail'?4:kind==='flak'?9:kind==='fighter'?5:0)
          const lateral=kind==='hail'?32:kind==='flak'?26:6
          const ox=X-lane*dy*1.5/dist,oy=Y+lane*dx*.67/dist
          this.flare(ox,oy,hue||'glow',s*(heavy?42:kind==='hail'?35:22),.104,delay)
          if(kind==='goliath'||kind==='breaker'){
            this.ring(X,Y,36,'#ffb64f',.19,delay)
            this.puff('fire',X,Y,30,.143,dx*.059,dy*.059)
          }
          if(kind==='undertow')this.ring(X,Y,39,'#b6b8ff',.71)
          if(kind==='bellwether')this.flare(X,Y,'spark',46,.27)
          stamp(this.shots,130,{x:ox,y:oy,tx:tx+(rnd()-.5)*lateral,ty:ty+(rnd()-.5)*lateral,s,
            air:high.has(ev.targetType),sea,life,t:-delay,arc,kind,plasma,heavy,hue,alt,source61:ev.id,tick61:state?.tick});
        }
        if(onFoot&&!this.calm&&this.view?.level&&this.view.z>.65){
          if(kind==='rocket'){
            const u=x-11*ux-uy*offset,v=y-top+(-11*uy+ux*offset)*.667
            this.puff('fire',u,v,12,.16,-ux*14,-uy*9)
            this.puff('ash',u,v,23,.77,-26*ux,-18*uy-7,0,.82)
            this.puff('dust',x-7*ux,y-5*uy,24,.68,-30*ux,-20*uy,0,.69)
          }else if(!plasma){
            this.puff('mist',X,Y,10,.64,ux*29+7,uy*19-9,.038,.74)
            stamp(this.brass59,52,{x:x+7*ux-3*uy,y:y+(7*uy+3*ux)*.667,h:top,
              dx:-uy*12-ux*5,dy:ux*8-uy*3,t:0,life:.56})
          }
        }
        if(heavy){
          // Vented brakes send the pressure sideways at the muzzle.
          if((kind==='goliath'||kind==='artillery'||kind==='tank')&&!this.calm)
            for(let i=-1;i<=1;i+=2)this.puff('mist',X,Y,22*s,.83,-dy/dist*52*i+7,dx/dist*24*i-15,0,.81)
          else this.puff('ash',X,Y,12*s,.49,dx*len*.36+6,dy*len*.21-13,0,.6)
        }
        break;
      }
      case 'rush':
        this.splash(x,y,.73)
        this.flare(x,y,'brine',84,.34)
        break
      case 'road':
        this.puff('dust',x,y,46,.9,7,-16,0,.64)
        break
      case 'service':
        this.ring(x,y-39,37,'#9affe1',.8)
        this.flare(x,y-39,'brine',34,.49)
        break
      case 'deploy':
        this.ring(x,y,106,'#d3abff',.8)
        this.ring(x,y,117,'#a984eb',1.14,.14)
        this.fracture(x,y,19,1.56,0)
        this.flare(x,y-17,'uv',92,.74)
        for(let i=0;i<9;i++){
          const a=i*TAU/9
          this.puff('ash',x+cos(a)*34,y+sin(a)*19,53,1.7,cos(a)*47,sin(a)*37-34,rnd()*.24,.77)
          this.scatter(x+cos(a)*36,y+sin(a)*25,.7,3,false,i*.061)
        }
        break
      case 'collapsed': {
        // Match the six falling sections of the last observed deck in
        // world.sink. The shearing along the joints runs ahead of the spray.
        const span=bridgesFor(state?.map).find(b=>Math.abs(b.x-ev.x)+Math.abs(b.y-ev.y)<.02)
        const angle=span?.a??0,half=(span?.length??10)*24-44,w=(span?.width??4)*21
        const u=cos(angle),v=sin(angle)
        for(let i=-3;i<3;i++){
          const q=i+.5,side=i%2?1:-1,d=half*q/3,lag=.06*Math.abs(q)
          const X=x+d*u,Y=y+d*v*.667,A=X-side*w*v,B=Y+side*w*u*.667
          this.flash(A,B-10,72,false,.23,lag)
          this.scatter(A,B,1.8,8,false,lag)
          this.puff('ash',A,B,62,1.62,39,-76,lag,.88)
          this.puff('fire',A,B,31,.48,10,-28,lag)
          if(!this.calm)this.fracture(A,B,3,1.48,lag)
          this.splash(X-side*w*v*.46,Y+26+side*w*u*.31,1.34+rnd()*.56,.35+lag)
          if(i===-3||i===2)for(let k=0;k<5;k++){
            this.puff('ash',X,Y,52,3.6,75,-124,lag+k*.6,.83)
            this.puff('fire',X,Y,19,1.09,5,-25,lag+k*.6,.82)
          }
        }
        break
      }
      case 'loaded':case 'unloaded':
        // Only the observed transport position is public here. One rotor
        // cloud per disembarkation regardless of the number of passengers.
        if(kind==='lift'&&ev.type==='unloaded'&&!this.calm&&this.view?.level){
          const key=ev.id+','+state?.tick
          if(this.unload59===key)break
          this.unload59=key
          const wet=state&&waterAt(state,ev.x,ev.y)
          for(let j=0;j<12;j++){
            const a=j*TAU/12,u=cos(a),v=sin(a)
            // Diverging rotor vortices with a slight tangential drift.
            this.puff(wet?'spray':'dust',x+31*u,y+21*v,40,1.53,
              59*u-14*v,40*v+9*u-14,.057*(j%3),1.06)
          }
          if(!wet)this.pressure59(x,y,1.24)
        }
        this.ring(x,y,37,team||teams[ev.p]||'#ffffff',.38)
        break
      case 'hit':
        if(this.pending.has(ev.x+','+ev.y))break;
        this.flash(x,y-7,13,false,.11);
        this.scatter(x,y-5,.59,3);
        break;
      case 'explosion': {
        const big=!!tall[kind];
        const s=tall[kind]||strength[kind]||(infantry.has(kind)?.43:.91);
        let lag=Math.max(0,(this.pending.get(ev.x+','+ev.y)||0)-.06)
        // When one visible Core failure drops an entire base in the
        // same tick, separate the flashes by propagation distance.
        if(kind==='core'&&state)this.failure61={tick:state.tick,p:ev.p,x,y}
        else if(big&&state&&this.failure61&&this.failure61.tick===state.tick&&this.failure61.p===ev.p&&!this.calm)
          lag+=Math.min(.52,Math.hypot((x-this.failure61.x)/48,(y-this.failure61.y)/32)*.061)
        const air=high.has(kind),wet=kind==='bridge'||watercraft.has(kind)||(state&&waterAt(state,ev.x,ev.y))
        if(foot59(kind)){
          const a=this.facing59.get(ev.id)
          if(wet){this.splash(x,y,.35,lag);break}
          if(a?.dry&&this.view?.level&&this.view.z>.49&&!this.calm){
            stamp(this.fallen59,32,{x,y,dir:a.dir,kind,team:team||teams[ev.p]||'#acbfbd',t:-lag,life:2.2})
          }
          this.puff('dust',x,y,16,.69,4,-7,lag+.08,.84)
          this.mark(x,y,12,3.5,null,null,lag)
          break
        }
        if(!wet)this.pressure59(x,y,s,lag+(air?.3:0),big&&s>=1.4&&!!plume)
        if(air)this.blast(x,y-38,s*.8,false,lag)
        if(wet){
          if(kind!=='bridge')this.splash(x,y,s,.28+lag)
          this.ring(x,y,78*s,'#c5f2ff',1.08,lag)
          this.ring(x,y,85*s,'#94c5dc',1.56,.19+lag)
        }else{
          this.mark(x,y,s*43,big?30:14,big?kind:null,this.lastTrail.get(ev.id)===false?null:team,lag)
        }
        this.blast(x,y,air?s*.72:s,big,lag+(air?.3:0),big&&!wet&&s>=1.4)
        if(big&&!wet){
          // The load drops after the initial rupture, blowing two low
          // curtains of dust out of the footprint in opposite directions.
          for(let i=-1;i<=1;i+=2){
            const t=lag+.34+rnd()*.09
            this.puff('dust',x+i*15*s,y+6,35*s,.97,56*s*i,-6,t)
            this.puff('ash',x+i*26*s,y+3,21*s,1.73,27*s*i,-39,t+.12)
            this.scatter(x+i*23*s,y,1.33,6,false,t,i<0?-2.89:-.26)
          }
        }
        break;
      }
      case 'built':case 'capture': {
        const color=team||teams[ev.p]||'#c0ffff',mult=tall[kind]||.55;
        const cap=ev.type==='capture';
        this.ring(x,y,cap?88:55*mult,color,.68);
        if(cap)this.ring(x,y,88,color,.68,.2);
        this.flash(x,y-14,24*mult,true,.25);
        if(tall[kind])for(let i=0;i<6;i++){
          const a=i*TAU/6;
          this.puff('dust',x+cos(a)*32*mult,y+sin(a)*20*mult,18,.67,cos(a)*17,sin(a)*9-5,0,.52);
        }
        break;
      }
    }
  }
  // Incoming Late Salvo. Only the public point and countdown are used.
  // A vertical re-entry vector gives no bearing to the hidden launcher.
  incoming(g,x,y,left){
    if(this.calm||!this.view?.level||this.view.z<.4)return
    const f=unit(left/6),h=510*f*(1.22-.22*f),v=y-h
    g.save();g.globalCompositeOperation='lighter'
    line(g,x,v-146,x,v,9,'#ff6825',.36)
    line(g,x,v-89,x,v,3,'#ffe998',.95)
    blit(g,kit.spark,x,v,27,.95)
    blit(g,kit.glow,x,y,72,.86*(1-f)**3,.65)
    g.restore()
  }
  draw(g,dt=1/60){
    this.pending.clear();
    if(!this.calm&&this.view?.level)sky(g,this.skyMap,this.skyTime,this.view)
    if(!this.bursts61.length&&!this.brass59.length&&!this.columns.length&&!this.shots.length&&!this.flares.length&&!this.scars.length&&!this.clouds.length&&!this.sparks.length&&!this.rings.length&&!this.debris.length&&!this.plumes.length)return;
    atlas();
    const delta=Number.isFinite(dt)?Math.min(.14,Math.max(0,dt)):1/60;
    const view=this.view,level=view?.level??2
    // Cull paint only. Expiry and impact effects still run off camera.
    const outside=(a,r)=>view&&(a.x+r<view.x||a.y+r<view.y||a.x-r>view.x+view.w||a.y-r>view.y+view.h)
    g.save();g.globalCompositeOperation='source-over';
    for(const a of this.clouds){
      if(a.t<0||a.kind==='fire'||outside(a,1.3*a.r+Math.abs(a.dx)+Math.abs(a.dy))||(!level&&a.kind==='dust'))continue;
      const p=a.t/a.life,drift=p*(2-p);
      blit(g,kit[a.kind+a.index],a.x+a.dx*drift,a.y+a.dy*drift,a.r*(.3+.7*drift),
        a.alpha*unit(p*14)*(1-p)**1.45,a.kind==='dust'?.71:1);
    }
    if(this.bursts61.length)drift61(g,this.bursts61,view,false,blit,kit)
    // Eased playback reserves more time for the cooling plume. Keep
    // the floor origin locked while the top expands, drifts and rises.
    if(plume&&level&&view?.z>.35)for(const a of this.columns){
      if(a.t<0||outside(a,Math.max(220,126*a.s+12)))continue
      const p=unit(a.t/a.life),f=19*p*(1.28-.28*p)
      const w=a.s*(a.industrial?126+43*p:105+37*p),h=w*(1+.26*p)
      const i=Math.min(19,Math.floor(f+.5))
      if(level===2&&view.z>.72)incandescence(g,a,p)
      g.globalAlpha=unit(1.02-p**4)*.97
      g.drawImage(plume,(i%5)*160,Math.floor(i/5)*160,160,160,a.x-.5*w+p*p*15,a.y-.74*h-p*p*11,w,h)
      if(!a.industrial&&level===2&&view.z>.95)surge59(g,a,p)
    }
    if(this.bursts61.length)for(const a of this.bursts61){
      if(!outside(a,280*a.s))embers61(g,a,view,blit,kit)
    }
    for(const a of this.debris){
      if(a.t<0||!level||outside(a,180))continue;
      const p=a.t/a.life,u=Math.min(1,p/.66),b=Math.min(1,(p-.66)/.24)
      const d=u*.8+p*.2,x=a.x+a.dx*d,y=a.y+a.dy*d
      const h=p<.66?(1-u)*(4*a.apex*u+8):a.apex*.45*b*(1-b)
      g.save();g.globalAlpha=.28*(1-p);g.fillStyle='#22150b';
      g.fillRect(x-a.r,y,a.r*2,a.r);
      g.translate(x,y-h);g.rotate(a.spin*d);
      g.globalAlpha=unit((1-p)*6);g.fillStyle='#302a25'
      // A glancing plate turns edge-on twice per revolution. The bright
      // fractured edge cools as it descends, before its smaller rebound.
      const breadth=a.r*(.22+.48*Math.abs(cos(a.spin*p)))
      g.beginPath();g.moveTo(-a.r,-breadth);g.lineTo(.74*a.r,-breadth*.85)
      g.lineTo(a.r,breadth*.43);g.lineTo(-.69*a.r,breadth);g.closePath();g.fill()
      g.fillStyle=p<.32?'#ffb239':'#988676';g.fillRect(-a.r,-breadth,a.r*1.6,.87)
      g.restore();
    }
    for(const a of this.brass59){
      if(outside(a,30)||!level)continue
      const p=a.t/a.life,f=unit(p*1.46)
      const x=a.x+a.dx*f,y=a.y+a.dy*f
      const h=(1-f)*(a.h+f*34)+(p>.69?2.3*sin((p-.69)*10):0)
      const u=1.12*cos(24*p),v=1.12*sin(24*p)
      line(g,x-u,y-v-h,x+u,y+v-h,1.1,'#ffcf6e',1-p*p)
    }
    const rounds=level&&!this.calm&&view?.z>.43
    for(const a of this.shots){
      if(a.t<0)continue;
      const f=a.t/a.life;
      const body=rounds&&roundType[a.kind]
      if(body==='shell'||body==='bomb'){
        const x=lerp(a.x,a.tx,f),ground=lerp(a.y+muzzle[a.kind][1],a.ty+a.alt,f)
        blit(g,kit.scar2,x,ground,19*a.s,.84,.33)
      }
      if(a.kind==='undertow'){
        for(let i=0;i<8;i++){
          const z=f-i*.069
          if(z>0)blit(g,kit['spray'+i%4],lerp(a.x,a.tx,z),lerp(a.y,a.ty,z)+sin(i*8)*4,11+i*.81,.75-i*.04,.66)
        }
      }
      const motor=body==='missile'
      if((!a.arc&&!motor)||!level)continue;
      if(motor&&view?.z>.64&&Math.floor((a.t+delta)*48)>Math.floor(a.t*48)){
        const px=lerp(a.x,a.tx,f),py=lerp(a.y,a.ty,f)-a.arc*4*f*(1-f)
        if(px>view.x-48&&py>view.y-48&&px<view.x+view.w+48&&py<view.y+view.h+48){
          // A wind-sheared exhaust wake lingers behind the motor.
          stamp(this.clouds,182,{kind:'mist',index:Math.floor(f*13)&3,x:px,y:py,r:13,
            life:.68,dx:8,dy:-5,t:0,alpha:.59})
        }
      }
      for(let i=0;i<5;i++){
        const z=f-i*(motor?.081:.066);
        if(z>0) blit(g,kit[(motor?'mist':'ash')+(i%4)],lerp(a.x,a.tx,z),lerp(a.y,a.ty,z)-a.arc*4*z*(1-z),
          motor?7+i*2.1:4+i*1.66,(motor?.93:.55)-i*.073);
      }
    }
    for(const a of this.plumes){
      if(a.t<0||outside(a,300))continue
      const p=a.t/a.life,h=4*p*(1-p)*a.h
      for(let j=0;j<4;j++){
        const f=(j+1)*.25,r=a.r*(.65+p)
        blit(g,kit['spray'+(a.ix+j)%4],a.x+a.dx*p*f,a.y-h*f,r,(1-p)*1.2,1.46)
      }
      g.beginPath()
      for(let j=-2;j<3;j++){
        const x=a.x+a.dx*p+j*8*p,y=a.y-h*(.98+.19*cos(j*7+a.ix))
        g.moveTo(x,y);g.lineTo(x+1,y+sin(3*p)*4)
      }
      g.lineWidth=1.7;g.strokeStyle='#ecffff';g.globalAlpha=1-p;g.stroke()
    }
    for(const a of this.clouds){
      if(a.t<0||a.kind!=='fire'||outside(a,1.3*a.r+Math.abs(a.dx)+Math.abs(a.dy)))continue;
      const p=a.t/a.life,drift=p*(2-p);
      blit(g,kit['fire'+a.index],a.x+a.dx*drift,a.y+a.dy*drift,a.r*(.4+.65*drift),a.alpha*unit((1-p)*1.43));
    }
    g.globalCompositeOperation='lighter';
    for(const a of this.rings){
      if(a.t<0||outside(a,a.r+8))continue;
      const p=a.t/a.life,r=a.r*(1-(1-p)**2.3);
      circle(g,a.x,a.y,r,Math.max(.74,(1-p)*3.8),a.color,a.alpha*(1-p)**1.4);
    }
    for(const a of this.flares){
      if(a.t<0||outside(a,1.4*a.r))continue;
      const p=a.t/a.life;
      // A tiny fork of plasma. Its geometry stays coherent between frames.
      if(level&&a.blue&&p<.58&&a.r>=25){
        const alpha=(.58-p)*1.1;
        for(let i=0;i<3;i++){
          const angle=i*TAU/3+a.x*.11+a.y*.05,u=cos(angle)*a.r,v=sin(angle)*a.r;
          const X=a.x+u*.34,Y=a.y+v*.29;
          const ex=X+u*.16-v*.12,ey=Y+v*.15+u*.11;
          g.strokeStyle='#7adaff';g.lineWidth=1.05;g.globalAlpha=alpha;
          g.beginPath();g.moveTo(a.x,a.y);g.lineTo(X,Y);g.lineTo(ex,ey);
          g.lineTo(ex+u*.26+v*.04,ey+v*.19-u*.05);
          g.moveTo(X,Y);g.lineTo(X+u*.18+v*.13,Y+v*.19-u*.15);g.stroke();
        }
      }
      const img=a.color?kit[a.color]:a.blue?kit.arc:kit.glow
      blit(g,img,a.x,a.y,a.r*(1-.33*p),1-p);
      blit(g,a.color||a.blue?img:kit.spark,a.x,a.y,a.r*1.31,(1-p)**2,.095);
    }
    g.lineCap='round';
    for(const a of this.shots){
      if(a.t<0)continue;
      if(a.ray){discharge(g,a);continue}
      const k=a.kind,flak=k==='flak',shell=k==='artillery'||k==='breaker',ap=k==='tank'||k==='goliath'
      const f=a.t/a.life,h=Math.max(0,f-(a.plasma?.54:shell?.09:ap?.29:flak?.12:.17))
      const x=lerp(a.x,a.tx,f),y=lerp(a.y,a.ty,f)-a.arc*4*f*(1-f)
      const X=lerp(a.x,a.tx,h),Y=lerp(a.y,a.ty,h)-a.arc*4*h*(1-h)
      if(rounds&&f<.58&&!high.has(k)&&k!=='undertow'&&k!=='ricochet'){
        // A short jet along the actual bore, with a white-hot core.
        const dx=a.tx-a.x,dy=a.ty-a.y-4*a.arc
        const scale=(a.heavy?27:19)*a.s/(Math.hypot(dx,dy)||1)
        const u=dx*scale,v=dy*scale,alpha=1-f/.58
        line(g,a.x,a.y,a.x+u,a.y+v,6*a.s,a.plasma?'#68dbff':'#ff7425',alpha*.72)
        line(g,a.x,a.y,a.x+.76*u,a.y+.76*v,2.7*a.s,'#fff9d7',alpha)
      }
      const col=a.hue==='uv'?'#c178ff':a.hue==='brine'?'#37eacd':a.plasma?'#5be5ff':flak?'#b6e2ff':shell?'#ff5726':'#ff9837'
      line(g,X,Y,x,y,(shell?8:4)*a.s,col,shell?.56:.3)
      line(g,lerp(X,x,.34),lerp(Y,y,.34),x,y,(shell?3:1.72)*a.s,a.plasma||flak?'#cfffff':'#ffe186',.97)
      blit(g,a.plasma?kit[a.hue]:flak?kit.surf:kit.spark,x,y,(shell?22:a.heavy?15:9)*a.s,.93)
      if(a.t+delta>=a.life){
        const {tx,ty}=a,r=impact[k]||(a.heavy?.97:.52),ground=ty+a.alt
        prime(tx,ty,a.x)
        if(a.sea){
          if(a.heavy)this.splash(tx,ground,.72*r)
          else this.ring(tx,ground,41*r,'#a9deeb',.67)
        }
        if(flak&&a.air){
          this.puff('ash',tx,ty,36,.8,14,-13)
          this.flare(tx,ty,'surf',47,.17)
          this.scatter(tx,ty,1.34,10,true)
          continue
        }
        const strong=k==='goliath'||k==='breaker'||k==='bellwether'
        if(strong||k==='artillery'){
          if(!a.air&&!a.sea)this.pressure59(tx,ground,r)
          this.ring(tx,ground,r*46,'#ffaf58',.42)
          this.puff('ash',tx,ty,46,1.21,14,-41)
          this.puff('fire',tx,ty-5,26*r,.48,8,-26)
          if(!a.sea&&!a.air){
            if(strong&&!this.calm)this.fracture(tx,ground,4,r*.78,0)
            this.mark(tx,ground,27*r,9)
          }
        }
        if(!a.sea&&!a.air&&!a.heavy&&!a.plasma&&rounds&&view.z>.64){
          const dir=Math.atan2(ty-a.y,tx-a.x)
          this.puff('dust',tx,ground,11,.51,cos(dir)*8,sin(dir)*4-11,.013,.88)
        }
        this.flare(tx,ty,a.hue||'spark',43*r,.21)
        // Direct penetrators eject hot spall downrange. The plunging
        // shell throws a crown upwards. Small arms glance back.
        const angle=ap?Math.atan2(ty-a.y,tx-a.x):shell?-1.57:!a.heavy&&!a.plasma?Math.atan2(a.y-ty,a.x-tx):undefined
        this.scatter(tx,ty,r,Math.ceil(5*r),a.plasma,0,angle)
        if(a.heavy&&!a.air){
          if(!a.sea)this.puff('dust',tx,ground,23*r,.53,8,-5)
          if(!strong&&!shell)this.puff('fire',tx,ty,14*r,.24,4,-11)
        }
      }
    }
    for(const a of this.sparks){
      if(a.t<0||outside(a,240)||(!level&&a.width<1.23))continue;
      const t=a.t,p=t/a.life,old=Math.max(0,t-.035),
        x=a.x+a.vx*t,y=a.y+(a.vy+a.gravity*t)*t;
      line(g,a.x+a.vx*old,a.y+(a.vy+a.gravity*old)*old,x,y,
        a.width,a.blue?'#70dfff':p<.4?'#ffdc8a':'#ff7030',1-p);
      if(a.width>1.28)blit(g,a.blue?kit.arc:kit.spark,x,y,4.3,1-p);
    }
    // One composite switch for the whole flight layer. Orient each round
    // along the tangent of its actual path. No new simulated projectiles.
    if(rounds&&this.shots.length){
      g.globalCompositeOperation='source-over';g.globalAlpha=1
      for(const a of this.shots){
        const body=roundType[a.kind]
        if(!body||a.t<0)continue
        const f=a.t/a.life,x=lerp(a.x,a.tx,f),y=lerp(a.y,a.ty,f)-a.arc*4*f*(1-f)
        if(x<view.x-32||y<view.y-32||x>view.x+view.w+32||y>view.y+view.h+32)continue
        const r=Math.max(9.6/view.z,(body==='missile'?8.6:11)*Math.min(1.23,a.s))
        g.save();g.translate(x,y);g.rotate(Math.atan2(a.ty-a.y-4*a.arc*(1-2*f),a.tx-a.x))
        g.drawImage(kit[body],-r,-r,2*r,2*r)
        g.restore()
      }
    }
    g.restore();
    if(delta>0)for(const group of [this.brass59,this.shots,this.clouds,this.flares,this.sparks,this.debris,this.rings,this.scars,this.plumes,this.columns,this.bursts61])age(group,delta);
  }
}
