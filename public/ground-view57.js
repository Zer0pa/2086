// Small deterministic stamps shared across battles. Crater geometry
// stays in world space. Dirt follows a short arc above its ground shadow.
const tiles=[],tau=2*Math.PI
function tile(k,cold){
 const key=k+(cold?10:0)
 if(tiles[key])return tiles[key]
 const cv=typeof OffscreenCanvas==='function'?new OffscreenCanvas(336,224):document.createElement('canvas')
 cv.width=336;cv.height=224
 const c=cv.getContext('2d')
 c.translate(168,112);c.scale(2,4/3)
 // Stable radial erosion, soft soil at the edge and a granular floor.
 // Build once in CPU memory. No readback or point clouds per frame.
 let seed=9135+k*742
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
 const W=cv.width,H=cv.height,im=c.createImageData(W,H),out=im.data
 const grid=Float32Array.from({length:4096},()=>random()-.5)
 function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),i=(a+64*b)&4095
  let u=x-a,v=y-b
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (grid[i]*(1-u)+grid[(i+1)&4095]*u)*(1-v)
   +(grid[(i+64)&4095]*(1-u)+grid[(i+65)&4095]*u)*v
 }
 // Erode the lip in Cartesian space. A height field shades the slumped
 // inside wall and outside mound separately without repeating radial rays.
 const relief=new Float32Array(W*H)
 const clamp=x=>Math.min(1,Math.max(0,x))
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=(i-W/2)/119,y=(j-H/2)/79,d=Math.sqrt(x*x+y*y)
  if(d>1.39)continue
  const m=noise(x*3,y*3),g=noise(x*13,y*13),gravel=noise(x*29,y*29),fine=random()-.5
  const r=d+.32*m+.12*g+.075*gravel
  const wall=clamp((r-.39)*2.34),rim=clamp(1-Math.abs(r-.81)*4.6)
  const q=j*W+i,off=q*4
  relief[q]=wall*19+rim*6.4+g*2.31+gravel*1.32
  const slope=(relief[q]-(relief[q-3-2*W]||0))*9.8
  const light=42+wall*23+rim*29+Math.min(75,Math.max(-55,slope))+m*16+g*24+fine*48
  if(cold){
   const ice=light+wall*12+rim*(43+fine*14)
   out[off]=ice*.87;out[off+1]=ice+7;out[off+2]=ice*1.05+17
  }else{
   out[off]=light+9;out[off+1]=light*.81+4;out[off+2]=light*.68+6
  }
  out[off+3]=clamp((1.28-r)*2.4)*235
 }
 c.putImageData(im,0,0)
 // Fractures fork under small shelves of ice. They belong to the same
 // cached stamp as the slate bed, never to the units standing over it.
 if(cold){
  for(let j=0;j<11;j++){
   const a=random()*tau,u=Math.cos(a),v=Math.sin(a)
   let x=39*u,y=39*v
   c.beginPath();c.moveTo(x,y)
   for(let i=0;i<5;i++){
    const f=3+random()*5,b=(random()-.5)*9
    x+=u*f-v*b;y+=v*f+u*b
    c.lineTo(x,y)
    if(i===2){c.lineTo(x+u*6-v*7,y+v*6+u*7);c.moveTo(x,y)}
   }
   c.lineWidth=1.23;c.strokeStyle='#142231a6';c.stroke()
   c.save();c.translate(-.5,-.59)
   c.lineWidth=.61;c.strokeStyle='#d8f2ffa0';c.stroke();c.restore()
  }
  for(let j=0;j<51;j++){
   const a=random()*tau,r=41+random()*17,x=Math.cos(a)*r,y=Math.sin(a)*r
   const w=1.1+random()**2*5,h=w*(.4+random())
   c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y-h);c.lineTo(x+w*.63,y+h);c.closePath()
   c.fillStyle='#13202eac';c.fill()
   c.beginPath();c.moveTo(x-w,y);c.lineTo(x+.2*w,y-h);c.lineTo(x+w,y-h);c.closePath()
   c.fillStyle=j%3?'#92abbfcc':'#e4fbfff1';c.fill()
  }
 }
 for(let i=0;i<227;i++){
  const a=random()*tau,r=25+random()*48,x=Math.cos(a)*r,y=Math.sin(a)*r,w=.6+random()**3*3.5
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x+.7*w,y-.58*w);c.lineTo(x+w,y+.67*w);c.lineTo(x,y+w)
  c.closePath()
  c.fillStyle=cold?(random()<.64?'#121d2ba6':'#849cacaa'):random()<.64?'#1e18139e':'#9c80618c'
  c.fill()
  c.fillStyle=cold?'#d6efff9c':'#c1a17d92';c.fillRect(x-w*.6,y-w*.44,w,.55)
 }
 if(k>=5){
  // An engineered pit has overlapping, tied earth sacks. Short gaps make
  // the walkable interior visible without implying a solid wall.
  for(let row=0;row<2;row++)for(let i=0;i<24;i++){
   if(i%6===5)continue
   const a=(i+row*.44)*tau/24+.72*k,r=51+row*5+random()*1.61
   const x=Math.cos(a)*r,y=Math.sin(a)*r
   c.save();c.translate(x,y);c.rotate(a)
   c.fillStyle='#16120fe6';c.fillRect(-3,-5,9,14)
   c.fillStyle=cold?(x+y<0?'#b5b9b1':'#7c888b'):(x+y<0?'#c2a379':'#927456')
   c.beginPath();c.ellipse(0,0,4.24,7.62,.06,0,tau);c.fill()
   c.fillStyle='#392a1d61';c.fillRect(-3.3,-4.1,7,1.08);c.fillRect(-3.3,3.8,7,1.08)
   c.fillStyle='#f2d5ac7a';c.fillRect(-2.4,-3.6,2.14,6.84)
   c.restore()
  }
 }
 return tiles[key]=cv.transferToImageBitmap?.()??cv
}
export function groundView57(c,pits,within,tick,z,show,animate,map){
 const cold=map===4||map===6
 for(const a of pits){
  if(tick>=a.until||tick<a.born||!within(a,97))continue
  c.save();c.translate(a.x*48,a.y*32)
  const k=(Math.floor(a.x*47+a.y*61)+a.born)%5+(a.dug?5:0)
  c.globalAlpha=.44+.56*Math.min(1,(a.until-tick)/60)
  c.drawImage(tile(k,cold),-84,-56,168,112)
  c.globalAlpha=1
  if(show){
   c.beginPath();c.ellipse(0,0,59,39,0,-tau/4,tau*((a.until-tick)/450-.25))
   c.lineWidth=3/z;c.strokeStyle='#0f181bc9';c.stroke()
   c.lineWidth=1.5/z;c.strokeStyle='#a0f5d0';c.stroke()
  }
  const t=(tick-a.born)/8
  if(animate&&!a.dug&&t>=0&&t<1){
   for(let j=0;j<12;j++){
    const v=t*(1+j%4*.13)
    if(v>=1)continue
    const angle=j*2.4+k,d=14+v*(42+j%5*7),x=Math.cos(angle)*d,y=Math.sin(angle)*d*.67,w=2+j%4
    c.fillStyle='#140f0b67';c.fillRect(x,y,w+1,2)
    const h=4*v*(1-v)*(22+j%5*8)
    c.fillStyle=cold?'#293c51':'#34271e';c.fillRect(x,y-h,w,w*.86)
    c.fillStyle=cold?'#d5eeff':'#c19d73';c.fillRect(x,y-h,w,1)
   }
  }
  c.restore()
 }
}

// Latch the first exchange involving the selected subject. Never retain a
// position from a fire event. Revalidate both actors in the visible list.
export function exchange57(b,ev){
 if(!b.trackId||!ev.target57||!b.autoZoom||b.reduced)return
 const id=ev.id===b.trackId?ev.target57:ev.target57===b.trackId?ev.id:null
 if(!id||b.pair57&&b.pair57.until>b.t&&b.pair57.id!==id)return
 b.pair57={id,until:b.t+2.25}
}
export function frame57(b,e,blend){
 const pair=b.pair57
 if(!pair||!b.autoZoom||b.reduced||pair.until<=b.t)return
 const a=b.known.find(u=>u.id===pair.id&&!u.memory)
 if(!a||e.p===a.p||a.hp<=0||e.hp<=0||!b.know(a)||!b.know(e)){b.pair57=null;return}
 const prev=b.prior.get(a.id)||a,from=b.prior.get(e.id)||e
 const ax=a.x+(prev.x-a.x)*blend,ay=a.y+(prev.y-a.y)*blend
 const ex=e.x+(from.x-e.x)*blend,ey=e.y+(from.y-e.y)*blend
 const z=Math.min(3.1,b.w*.82/(Math.abs(ax-ex)*48+125),b.h*.75/(Math.abs(ay-ey)*32+105))
 if(z<.53)return
 return {x:ex*.52+ax*.48,y:ey*.52+ay*.48-.29,z}
}

// Only the selected soldier's own, visible commitment can pull a second
// subject into frame. A rescue can show the copy site, never the threat
// which triggered it. Zoom, reduced motion and drag remain authoritative.
export function partner58(b,e,blend){
 if(!b.autoZoom||b.reduced||e.p!==b.p||!e.action86||e.hp<=0||e.memory)return
 const a=e.action86,h=b.s.chronicle?.[b.p]
 let target
 if(a.kind==='rescue'&&h?.phase==='rescue')target=h
 else{
  const id=a.ward||a.ally||a.watch58
  if(!id||id===e.id)return
  target=b.known.find(u=>u.p===e.p&&u.id===id&&u.hp>0&&!u.memory&&!u.embarked)
 }
 if(!target)return
 const prev=b.prior.get(e.id)||e
 const x=e.x+(prev.x-e.x)*blend,y=e.y+(prev.y-e.y)*blend
 const dx=target.x-x,dy=target.y-y
 if(dx*dx+dy*dy>100)return
 const z=Math.min(2.85,b.w*.76/(Math.abs(dx)*48+182),b.h*.73/(Math.abs(dy)*32+140))
 if(z>=.53)return {x:x+dx*.46,y:y+dy*.46-.35,z}
}
