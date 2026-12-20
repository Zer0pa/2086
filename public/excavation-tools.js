// 2086 · Ground painter. World positions are tiles, brush coordinates are
// 48 × 32 projected pixels. Height rises straight up; sun from upper left.
const {sin,cos,PI,abs,max,min,sqrt}=Math
export const turn=PI*2
export const clamp=t=>min(1,max(0,t))
export function rand(seed){
 let n=seed|0
 return ()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296
}
export function place(c,x,y,draw,sx=1,sy=sx){
 c.save();c.translate(x,y);if(sx!==1||sy!==1)c.scale(sx,sy)
 draw(c);c.restore()
}
export function rect(c,x,y,w,h,p){c.fillStyle=p;c.fillRect(x,y,w,h)}
export function grad(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
export function path(c,a){
 c.beginPath();c.moveTo(a[0],a[1])
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
}
export function poly(c,a,p){path(c,a);c.closePath();c.fillStyle=p;c.fill()}
export function line(c,a,p,w=1){path(c,a);c.strokeStyle=p;c.lineWidth=w;c.stroke()}
export function oval(c,x,y,w,h,p,s,t=1){
 c.beginPath();c.ellipse(x,y,w,h,0,0,turn)
 if(p){c.fillStyle=p;c.fill()}
 if(s){c.lineWidth=t;c.strokeStyle=s;c.stroke()}
}
export function spot(c,x,y,w,h,p){
 c.save();c.translate(x,y);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,p);g.addColorStop(1,p.slice(0,7)+'00')
 rect(c,-1,-1,2,2,g);c.restore()
}
export function lit(c,x,y,r=9,p='#ffb64b',rx=1){
 spot(c,x,y,r*rx,r,p+'c8');rect(c,x-1.2,y-1,r>12?3:2.4,2,'#fff6cc')
}
export function glint(c,x,y,w,p='#ffbc5e'){
 spot(c,x,y+w*.44,w*.25,w*.72,p+'6a')
 for(let i=0;i<9;i++){
  const n=w*.022*i
  rect(c,x+sin(i*26)*n-n-1,y+w*i/9,2*n+2,.85,p+(i<5?'a9':'56'))
 }
}
export function ladder(c,x,y,h,w=5){
 for(const d of [x,x+w])line(c,[d+1,y,d+3,y+h],'#120e1660',2.5)
 for(let dy=2;dy<h;dy+=3.4)line(c,[x+2*dy/h,y+dy,x+2*dy/h+w,y+dy],'#d6b991',.9)
 for(const d of [x,x+w])line(c,[d,y,d+2,y+h],'#e6bb73',1.25)
}
export function crew(c,x,y,colour='#eaa849'){
 oval(c,x+3,y+1,6,1.9,'#12111cc2')
 line(c,[x-1.5,y,x-1,y-4,x+1,y-4,x+2,y],'#191923',1.7)
 rect(c,x-2,y-8,4.5,4.6,'#30272a')
 rect(c,x-2.5,y-7.9,3.5,3.6,colour)
 rect(c,x-2.9,y-6,4,.85,'#fff3cf')
 oval(c,x-.2,y-9,2.2,1.65,'#f4ece0')
}
export function truss(c,x,y,u,v,w,n,col='#b37b45'){
 const dx=(u-x)/n,dy=(v-y)/n,h=Math.hypot(dx,dy)||1,a=-dy/h*w/2,b=dx/h*w/2
 for(const k of [-1,1]){
  const rail=[x+k*a,y+k*b,u+k*a,v+k*b]
  line(c,rail,'#131720',3.6);line(c,rail,k>0?col:'#eed495',1.6)
 }
 for(let i=0;i<n;i++){
  const f=i%2?-1:1
  const cross=[x+dx*i+a*f,y+dy*i+b*f,x+dx*(i+1)-a*f,y+dy*(i+1)-b*f]
  line(c,cross,'#241c1c',2.65);line(c,cross,col,1.37)
 }
}
// Weathered courses with staggered joints, lime staining and recesses.
export function masonry(c,r,x,y,w,h,p='#685342',dy=6){
 rect(c,x,y,w,h,p)
 rect(c,x,y,w,h,grad(c,x,y,x,y+h,'#17111ca1','#efbe8111','#14152561'))
 for(let j=0;j<h;j+=dy){
  const row=min(dy,h-j)
  let a=x
  while(a<x+w-.1){
   const d=min(w+x-a,(a===x?(1+r()*1.6):(1.8+r()*2))*dy)
   rect(c,a,y+j,d,row,r()>.58?'#ffcf8721':'#1b163020')
   line(c,[a+d-.2,y+j+row,a,y+j+row,a,y+j],'#1b19259a',.8)
   line(c,[a+.7,y+j+1,a+.7+r()*(d-.8),y+j+.85],'#fce9b84c',.75)
   if(r()>.75)rect(c,a+d*r(),y+j+1,1.5,row*.4,'#1e13175f')
   a+=d
  }
 }
}
export function block(c,x,y,w,d,h,top='#ad9474',front='#514844',side='#766049'){
 const k=max(1,min(w*.2,d*.37))
 poly(c,[x+k,y-h-d,x+w,y-h-d,x+w-k,y-h,x,y-h],top)
 rect(c,x,y-h,w-k,h,front)
 poly(c,[x+w-k,y-h,x+w,y-d-h,x+w,y-d,x+w-k,y],side)
 rect(c,x,y-h,w-k,min(h,.9),'#ffefd078')
 rect(c,x,y-.9,w-k,.9,'#100e18a0')
}
export function pebbles(c,r,x,y,w,h,n,scale=1,p='#ab8665'){
 for(let i=0;i<n;i++){
  const a=r()*turn,t=.18+.82*r(),v=scale*(.42+4.1*r()**3)
  const u=x+t*cos(a)*w,b=y+t*sin(a)*h
  oval(c,u+v*.59,b+.54*v,v*1.43,.68*v,'#100e1a6e')
  poly(c,[u-v,b,u-v*.4,b-v*.96,u+v*.65,b-v*.59,u+v,b+.15*v,u,b+.45*v],p)
  line(c,[u-v,b,u-v*.4,b-v*.96,u+v*.65,b-v*.59],'#fff1d275',max(.45,.25*v))
  if(v>1.4)poly(c,[u-v,b,u+v*.65,b-v*.59,u+v,b+.15*v,u,b+.45*v],'#14101b88')
 }
}
// Steep, displaced strata. The same cut exposes ice, stone and oxide beds.
export const strata={
 river:['#392932','#69493f','#915e45','#bf8b5f','#f8ce91'],
 snow:['#243855','#4e7088','#7e9aae','#b5ccd5','#effbff'],
 ice:['#103149','#186279','#398eaa','#92d1e1','#d5f5f9'],
 basalt:['#141e27','#282d33','#474950','#787368','#aca595'],
 red:['#401d27','#743128','#a35339','#cf7749','#ffc079'],
 sand:['#492f30','#896040','#bb8455','#dbac7d','#ffdb99']
}
export function scarp(c,r,x,y,w,h,p=strata.river){
 spot(c,x+w*.55,y,w*.9,h*.5,'#07091891')
 const n=max(8,Math.floor(w/3.35)),phase=r()*turn
 const rock=[]
 let height=.83,face=.4,step=0
 for(let i=0;i<=n;i++){
  if(i>=step){height=.42+r()*.52;face=.2+r()*.8;step=i+2+(r()*6|0)}
  const f=i/n,cut=max(0,sin(f*PI)),l=(.6+.11*sin(f*12+phase)+.4*height)
  const top=y-h*l*cut**.59+r()*4,bottom=y+(.15*r()+.05)*h
  rock.push([x+w*f,top,bottom,face*.7+r()*.3])
 }
 const bands=max(4,h/4|0),slope=.36*r()
 let prev=rock.map(([a,u])=>[a,u])
 for(let j=0;j<=bands;j++){
  const q=j/bands,lip=(j%4===0?1:0)*(1.2+r()*1.4)
  const next=rock.map(([a,u,v])=>j===0?[a+3+r()*2,u+3+r()*4]:
   [a+(2+r()*2)+(v-u)*q*slope+lip+sin(q*8+phase)*2,u+4+(v-u)*q+r()*2.2])
  for(let i=0;i<n;i++){
   const [a,u]=prev[i],[b,v]=prev[i+1],[d,e]=next[i+1],[f,h]=next[i]
   const shade=rock[i][3]+(r()-.5)*.4-q*.45+(i&&u<v?-.16:.12)
   const tone=j===0?(r()>.62?4:3):shade>.82?3:shade>.38?2:shade>.03?1:0
   poly(c,[a-.62,u-.57,b+.62,v-.57,d+.62,e+.68,f-.62,h+.68],p[tone])
   if(j>0&&r()<.32)line(c,[a,u,f,h],p[r()<.76?0:4]+'90',.8)
   if(!j||j%4===1||r()<.24)line(c,[a,u,b,v],p[j%4===1?0:4]+(j?'84':'c3'),1.3*r()+.43)
   if(j&&r()<.48)rect(c,a,u+1,r()*4,1,p[r()<.64?0:4]+'6c')
  }
  prev=next
 }
 pebbles(c,r,x+w/2,y+h*.13,w*.55,h*.14,n,1,p[2])
}
export function road(c,a,w=54,light='#f4c479',rail=false){
 c.save();c.lineJoin='round'
 for(const [size,col] of [[w+27,'#22192624'],[w+15,'#2a1f293c'],[w+8,'#e1b78955'],[w,'#241e25a6'],[w-4,'#564d4aca'],[w-12,'#2b28304f']])line(c,a,col,size)
 c.setLineDash([13,18]);line(c,a,light+'ca',1.9);c.setLineDash([])
 if(rail){
  c.setLineDash([3,8]);line(c,a,'#2e2022',w*.85);c.setLineDash([])
 }
 for(let i=0;i<a.length-2;i+=2){
  const dx=a[i+2]-a[i],dy=a[i+3]-a[i+1],d=Math.hypot(dx,dy)||1
  for(const sign of [-1,1]){
   const u=dy/d*sign,v=-dx/d*sign
   for(const [off,tint,l] of [[w*.42,light+'8b',.86],[w*.215,'#110e144a',5],[w*.23,rail?'#c8c7bb':'#e3c89730',rail?2.2:1.5]])
    line(c,[a[i]+u*off,a[i+1]+v*off,a[i+2]+u*off,a[i+3]+v*off],tint,l)
  }
 }
 c.restore()
}
// A directional mineral tooth at three scales. Applied source-atop once on
// local paintings, never over an actor, a fog buffer or the final display.
let tooth
function canvas(w,h){
 if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h)
 const a=document.createElement('canvas');a.width=w;a.height=h;return a
}
function grain(g,w,h){
 if(!tooth){
  const a=canvas(256,256),t=a.getContext('2d')
  if(!t)return
  const r=rand(4126),im=t.createImageData(256,256),u=new Uint32Array(im.data.buffer)
  const table=Float32Array.from({length:65536},()=>r()-.5)
  function q(x,y,n){
   const ix=x>>n,iy=y>>n,d=1<<n,v=(x&(d-1))/d,t=(y&(d-1))/d
   return (table[ix+iy*256]*(1-v)+table[ix+1+iy*256]*v)*(1-t)+(table[ix+(iy+1)*256]*(1-v)+table[ix+1+(iy+1)*256]*v)*t
  }
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const f=table[x+y*256]*.67+q(x,y,1)*.4+q(x,y,2)*.36+q(x,y,4)*.42
   u[x+y*256]=(f>0?0xeef5ff:0x101018)|(min(90,abs(f)*61)<<24)
  }
  t.putImageData(im,0,0);tooth=a
 }
 const p=g.createPattern(tooth,'repeat')
 if(p){g.globalCompositeOperation='source-atop';rect(g,0,0,w,h,p)}
}
// Cache is owned by the battle. Only fixed geology and the public, dry
// mechanism may be baked. Recreate on seek, theatre or quality changes.
const store=new WeakMap(),bound=new WeakSet()
function discard(b){
 const old=store.get(b)
 if(old){for(const a of old.layers.values())a?.close?.();store.delete(b)}
}
export function scene(c,b,within,v){
 const level=b.detail??2,site=v?.theatre??-1
 let cache=store.get(b)
 if(!cache||cache.s!==b.s||cache.site!==site||cache.level!==level){
  discard(b)
  if(!bound.has(b)&&b.cv?.addEventListener&&b.ctrl){
   const clear=()=>discard(b)
   b.cv.addEventListener('contextrestored',clear,{signal:b.ctrl.signal})
   b.ctrl.signal.addEventListener('abort',clear,{once:true})
   bound.add(b)
  }
  cache={s:b.s,site,level,layers:new Map()}
  store.set(b,cache)
 }
 const t=b.reduced?0:b.s.tick*.1
 function plate(key,o,w,h,draw,detail=1.33){
  if(!within(o,max(w,h)/2+14))return
  const x=o.x*48-w*.5,y=o.y*32-h*.5
  let a=cache.layers.get(key)
  if(a===undefined){
   const scale=level===2?detail:level?1:.82
   const W=Math.ceil(w*scale),H=Math.ceil(h*scale)
   let layer,g
   try{layer=canvas(W,H);g=layer.getContext('2d')}catch{}
   if(g){
    g.save();g.scale(W/w,H/h);g.translate(w/2,h/2);draw(g);g.restore()
    try{grain(g,W,H)}catch{}
    try{a=layer.transferToImageBitmap?.()??layer}catch{a=layer}
    if(a===layer)layer.addEventListener?.('contextrestored',()=>cache.layers.delete(key))
   }else a=null
   cache.layers.set(key,a)
  }
  if(a)c.drawImage(a,x,y,w,h)
  else place(c,x+w/2,y+h/2,draw)
 }
 return {c,b,v,within,t,level,plate}
}
// No simulation reads are needed to grade the visible ground.
export function atmosphere({b,c},shadow,sun){
 const {cam:{x,y,z},w,h}=b
 const u=x*48-w/(2*z)-24,a=y*32-h/(2*z)-24
 rect(c,u,a,w/z+48,h/z+48,grad(c,u,a,u+w*.32/z,a+h/z,sun,shadow))
}
