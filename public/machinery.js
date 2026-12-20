// Project moving parts into the local frame of the orthographic Forge plate.
// Never traverse the world, query production queues or update game state.
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const C=Math.cos(.58),S=Math.sin(.58),Y=2/3,Z=Math.sqrt(5)/3
const pin=(u,v,h,r)=>[C*u-S*v,(S*u+C*v)*Y-Z*h,r]
const intake=pin(15,29,8),block=pin(14,27,31.5),shoe=pin(8,36,6)
// Only exposed impellers. The lattice boom crosses the port forward fan,
// the flue covers the starboard aft fan, a railing hides one at HQ.
const aft=pin(-41,-23,39.6,5.6),fore=pin(41,-5,39.6,5.6)
const port=pin(-20,-17,33.6,5.55),starboard=pin(20,-17,33.6,5.55)
const command=pin(47,-23,33.6,5.55)
let rotor,rollers,grapple,drums

// Eight cells with transparent gutters. Build each narrow strip only on first
// close approach. No per-team or per-heading copies.
function strip(w,h,paint){
 const W=w*16,H=h*2
 let tile
 if(typeof OffscreenCanvas==='function')tile=new OffscreenCanvas(W,H)
 else{tile=document.createElement('canvas');tile.width=W;tile.height=H}
 const g=tile.getContext('2d',{willReadFrequently:true})
 for(let i=0;i<8;i++){
  g.save();g.setTransform(2,0,0,2,(2*i+1)*w,h)
  paint(g,i/8)
  g.restore()
 }
 return tile.transferToImageBitmap?.()??tile
}
function disc(g,r,color){
 g.fillStyle=color;g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fill()
}
function wheel(g,f){
 disc(g,7,'#151c21')
 g.save()
 g.rotate(f*Math.PI/4)
 for(let j=0;j<8;j++){
  g.rotate(Math.PI/4)
  g.beginPath();g.moveTo(.8,-.7);g.quadraticCurveTo(3,.2,5.6,-2.8);g.lineTo(6.5,-1);g.lineTo(2,.85)
  g.fillStyle='#687176';g.fill()
  g.strokeStyle='#b8b6a7';g.lineWidth=.36;g.stroke()
 }
 g.restore()
 const shade=g.createLinearGradient(-4,-5,2,6)
 shade.addColorStop(0,'#000616c9');shade.addColorStop(1,'#07141600')
 disc(g,7,shade);disc(g,2.5,'#1a2427');disc(g,1.65,'#b4a793')
 g.translate(-.44,-.42);disc(g,.79,'#dfd3be')
}
function fan(c,p,t){
 rotor??=strip(16,16,wheel)
 const r=p[2]*8/7
 c.drawImage(rotor,32*(Math.floor(t)&7),0,32,32,p[0]-r,p[1]-r*Y,r*2,r*2*Y)
}
// Cast steel slats feeding into the refinery throat. The fixed shadow falls
// across the moving links, with the darkest part beneath the lintel.
function feed(g,f){
 g.beginPath();g.rect(-12,-9,24,18);g.clip()
 g.fillStyle='#171e22';g.fillRect(-12,-9,24,18)
 for(let j=-2;j<=3;j++){
  const y=(j-f)*6
  for(const s of [-1,1]){
   const x=s<0?-11.8:.35
   g.fillStyle='#535d5f';g.fillRect(x,y,11.4,5.5)
   g.fillStyle='#8e9491';g.fillRect(x,y+.5,11.4,2)
   g.fillStyle='#dcdbca';g.fillRect(x,y,11.4,.65)
   g.fillStyle='#171918';g.fillRect(9*s-.7,y+1.1,1.4,1.4)
  }
 }
 const shade=g.createLinearGradient(0,-9,0,8)
 shade.addColorStop(0,'#0b1018f5');shade.addColorStop(.5,'#11141a56');shade.addColorStop(1,'#23150d00')
 g.fillStyle=shade;g.fillRect(-12,-9,24,18)
}
function arm(g,f){
 // A lifting yoke, two hinged jaws and independent pivot pins.
 g.lineJoin='bevel'
 g.transform(.88,.34,0,1,0,0)
 for(const s of [-1,1]){
  g.save();g.translate(s*2.9,-2);g.rotate(-s*(1-f)*.65)
  g.beginPath();g.moveTo(0,0);g.lineTo(.5*s,4.7);g.lineTo(-1.8*s,6.2)
  for(const [w,color] of [[3.46,'#10181c'],[2.64,'#62513b'],[1.5,'#ac6a28'],[.66,'#dca75b']]){
   g.strokeStyle=color;g.lineWidth=w;g.stroke()
  }
  g.restore()
 }
 g.fillStyle='#111a20';g.fillRect(-5,-5,10,5)
 g.fillStyle='#785333';g.fillRect(-4.7,-4.5,9.4,3.7)
 g.fillStyle='#aa702f';g.fillRect(-4.7,-4.7,9.4,2)
 g.fillStyle='#202727';g.fillRect(-1,-4.7,2,3.8)
 g.fillStyle='#54493d'
 g.beginPath();g.moveTo(5,0);g.lineTo(6.6,-2);g.lineTo(6.6,-7);g.lineTo(5,-5);g.fill()
 g.fillStyle='#d0954a'
 g.beginPath();g.moveTo(-5,-5);g.lineTo(-3.4,-7);g.lineTo(6.6,-7);g.lineTo(5,-5);g.fill()
 g.fillStyle='#ecd6a8';g.fillRect(-4.5,-4.7,8.8,.56)
 for(const s of [-1,1]){
  g.save();g.translate(s*2.9,-2);disc(g,1.65,'#1d2427');disc(g,.8,'#bebdb3');g.restore()
 }
}
function lift(c,t){
 grapple??=strip(20,20,arm)
 // Twin hydraulic pistons extend from the original lifting block.
 // Dwell at the stops while the two tines close, then open on the return.
 const a=t*1.11,h=Math.min(1,Math.max(0,.5-.59*Math.cos(a)))
 const x=block[0]-2.2-7.8*h+.45*Math.sin(3*a)*h,y=block[1]+7.8+9*h
 const frame=Math.round(3.5+3.5*Math.tanh(-4*Math.sin(a)))
 c.beginPath();c.ellipse(shoe[0]+3-h*3,shoe[1],6-h,2.5,.4,0,Math.PI*2)
 c.fillStyle='#090e1788';c.fill()
 c.beginPath()
 for(let s=-1;s<=1;s+=2){
  c.moveTo(block[0]+s*1.6,block[1]);c.lineTo(x+s*1.6,y-4.2+s*.55)
 }
 c.lineWidth=1.98;c.strokeStyle='#11191d';c.stroke()
 c.lineWidth=1.13;c.strokeStyle='#656b68';c.stroke()
 c.lineWidth=.49;c.strokeStyle='#c8bfad';c.stroke()
 c.beginPath()
 for(let s=-1;s<=1;s+=2){
  c.moveTo(block[0]+s*1.6,block[1]);c.lineTo(block[0]+s*1.6-2.45,block[1]+3.46)
 }
 c.lineWidth=2.73;c.strokeStyle='#1a2125';c.stroke()
 c.lineWidth=1.57;c.strokeStyle='#955c28';c.stroke()
 c.drawImage(grapple,40*frame,0,40,40,x-10,y-10,20,20)
}
// Six staggered carbide bands. Compress the pitch near the tangent instead
// of sliding the entire cylinder texture. Fixed fenders cover the rear arc.
function cutter(g,f){
 for(const s of [-1,1])for(let j=0;j<3;j++){
  const x=s*(3.2+4.4*j)
  g.fillStyle='#19202882';g.fillRect(x-1.24,-2.65,2.48,5.3)
  for(let k=-2;k<=2;k++){
   const a=(k+f+j*.36)*Math.PI*.5
   if(Math.abs(a)>Math.PI/2)continue
   const y=2.75*Math.sin(a),h=1.19*Math.cos(a)
   g.fillStyle='#55595c';g.fillRect(x-1.14,y-h,2.28,h*1.8)
   g.fillStyle='#b4a690';g.fillRect(x-1.14,y-h,2.28,h*.57)
   g.fillStyle='#181920';g.fillRect(x+.65,y-h,.49,h*1.8)
  }
 }
}
// A pair of mechanisms cut to the original deck and throat. Keep only the
// requested phases. At most 36 + 16 cells across all actors and teams.
const commandDeck=pin(0,-2,60),throat=pin(0,-2,69)
const shutters=[],aerial=[]
function cell(cache,n,w,h,paint){
 if(cache[n])return cache[n]
 let tile
 if(typeof OffscreenCanvas==='function')tile=new OffscreenCanvas(w*2,h*2)
 else{tile=document.createElement('canvas');tile.width=w*2;tile.height=h*2}
 const g=tile.getContext('2d',{willReadFrequently:true})
 g.setTransform(2,0,0,2,w,h)
 paint(g,n)
 return cache[n]=tile.transferToImageBitmap?.()??tile
}
// Twelve sliding jaws radiate from the tips of the turbine guards.
function iris(g,i){
 const f=i/15
 g.scale(1,Y)
 const heat=g.createRadialGradient(-1,-2,0,0,0,18)
 ;['#fffce1','#fff799','#ffbc48','#eb5a1d','#672f21','#181c23'].forEach((v,j)=>heat.addColorStop(j*.2,v))
 disc(g,18.2,heat)
 for(let k=0;k<12;k++){
  const a=.58+k*Math.PI/6,x=4.1+f*9
  g.save();g.rotate(a)
  g.beginPath()
  g.moveTo(x,-x*.26);g.lineTo(18,-4.7);g.lineTo(18,4.7);g.lineTo(x,x*.26);g.closePath()
  g.fillStyle='#141c24';g.fill()
  g.fillStyle=Math.cos(a-1)>0?'#69716d':'#505761'
  g.beginPath();g.moveTo(x+.5,-x*.22);g.lineTo(17.7,-3.8);g.lineTo(17.7,3.8);g.lineTo(x+.5,x*.22);g.fill()
  g.fillStyle='#1d252a';g.fillRect(x+1,-.9,16-x,1.8)
  g.fillStyle='#d3c7b0';g.fillRect(x+1,-1,16-x,.68)
  g.fillStyle='#d68032';g.fillRect(x-.1,-x*.24,1.45,x*.48)
  g.fillStyle='#ffe292';g.fillRect(x-.3,-x*.24,.54,x*.47)
  g.fillStyle='#2b2a2c';g.fillRect(15,-3,2.6,6)
  g.fillStyle='#bbb6a6';g.fillRect(15,-2.6,2,4.6)
  g.restore()
 }
}
// Back-to-back slotted waveguides on a common rotating trunnion.
function antenna(g,i){
 const a=Math.PI*(i+.5)/36,u=Math.cos(a),v=Math.sin(a)
 g.save()
 g.scale(1,Y)
 g.translate(1.5,12)
 g.rotate(a)
 g.fillStyle='#15141b60';g.fillRect(-12,-2.7,24,5.4)
 g.restore()
 g.save()
 g.translate(0,9)
 g.scale(1,Y)
 disc(g,7,'#151b23');disc(g,5.6,'#837f72')
 g.translate(0,-2);disc(g,4.8,'#2f353a')
 g.restore()
 g.fillStyle='#111821';g.fillRect(-3,0,6,9)
 g.fillStyle='#9c968a';g.fillRect(-2.6,0,3.1,9)
 g.fillStyle='#d9d1bd';g.fillRect(-2.6,0,.72,9)
 g.fillStyle='#3e4544';g.fillRect(-3.7,6,7.4,2)
 const s=Math.sign(u)
 // End counterweight
 g.save();g.transform(-s*v,Y*s*u,0,1,s*u*15,Y*s*v*15)
 g.fillStyle='#111821';g.fillRect(-2.4,-3.8,4.8,7.6)
 g.fillStyle=s<0?'#584738':'#9b7950';g.fillRect(-1.9,-3.2,3.8,6.4)
 g.fillStyle='#e7af50';g.fillRect(-1.6,-2.4,3.2,1.6)
 g.restore()
 g.save();g.transform(u,Y*v,-v,Y*u,0,-3.8)
 g.fillStyle='#242a2a';g.fillRect(-15,-2.4,30,4.8)
 g.fillStyle='#b4b4a8';g.fillRect(-14.7,-2,29.4,4)
 for(let x=-12;x<=12;x+=6){g.fillStyle='#50565b';g.fillRect(x-.5,-2,.98,4)}
 g.fillStyle='#ede8d5';g.fillRect(-14.8,-1.9,29.6,.87)
 g.restore()
 g.save();g.transform(u,Y*v,0,1,-s*v*2.4,s*Y*u*2.4)
 g.fillStyle='#101721';g.fillRect(-15,-3.8,30,7.6)
 g.fillStyle='#939385';g.fillRect(-14.7,-3.65,29.4,6.7)
 g.fillStyle='#18222c';g.fillRect(-14,-2.4,28,4.8)
 g.fillStyle='#696e6a'
 for(let x=-13;x<=12;x+=2.5)g.fillRect(x,-2,1.4,3.9)
 g.fillStyle='#181d21';g.fillRect(-14,-.42,28,.84)
 g.fillStyle='#c0baba';g.fillRect(-14.7,-3.65,29.4,.6)
 g.fillStyle='#272f34';g.fillRect(-2.25,-3.9,4.5,7.9)
 g.fillStyle='#df8831';g.fillRect(-1.6,-3.5,3.2,6.2)
 g.fillStyle='#edcb8d';g.fillRect(-1.6,-3.5,3.2,1)
 g.restore()
}
export function drawMachinery(c,e,t,z,heading){
 const kind=e.type
 if(kind!=='factory'&&kind!=='refinery'&&kind!=='barracks'&&kind!=='core'&&kind!=='reactor'&&kind!=='miner')return
 if(reduced?.matches)return
 if(kind==='miner'&&(heading<3||heading>9||e.walking||e.order!=='harvest'||e.returning||e.retreating||!(e.cargo>0&&e.cargo<160)))return
 const time=t+(e.id||0)*.739
 c.save()
 const alpha=c.globalAlpha
 c.globalAlpha*=Math.min(1,(z-.88)*3)
 if(kind==='factory'){
  fan(c,aft,12*time);fan(c,fore,14*time)
  lift(c,time)
 }else if(kind==='barracks'){
  fan(c,port,13*time);fan(c,starboard,15*time)
 }else if(kind==='core'){
  c.globalAlpha*=.68;fan(c,command,10*time)
  // Sweep, then dwell briefly at each sector. Damaged bearings hunt.
  const hunt=e.hp<e.maxHp*.52?3.5*Math.sin(7*time):0
  const frame=(Math.floor(12*time+2.8*Math.sin(time*2)+hunt)%36+36)%36
  c.globalAlpha=alpha*Math.min(1,(z-.88)*8)
  c.drawImage(cell(aerial,frame,34,36,antenna),commandDeck[0]-17,commandDeck[1]-27,34,36)
 }else if(kind==='reactor'){
  // Stroke shrinks with visible damage. No power or production reads.
  const lift=.5+.5*Math.tanh(1.55*Math.cos(1.68*time))
  const frame=Math.round(15*lift*Math.min(1,e.hp/(e.maxHp||e.hp)))
  c.globalAlpha=alpha*Math.min(1,(z-.88)*8)
  c.drawImage(cell(shutters,frame,40,28,iris),throat[0]-20,throat[1]-14,40,28)
 }else if(kind==='refinery'){
  rollers??=strip(26,20,feed)
  c.transform(C,S*Y,-S,C*Y,intake[0],intake[1])
  c.drawImage(rollers,52*(Math.floor(time*16)&7),0,52,40,-13,-1,26,20)
 }else{
  drums??=strip(30,8,cutter)
  const a=heading*Math.PI/12,u=Math.cos(a),v=Math.sin(a)
  c.transform(-v,u*Y,0,1,u*30.1,30.1*v*Y-3.9*Z)
  c.drawImage(drums,60*(Math.floor(time*18)&7),0,60,16,-15,-4,30,8)
 }
 c.restore()
}
