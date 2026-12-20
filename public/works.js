// The platform follows only the displayed construction fraction.
let stage,pillar,weld
function tile(w,h,draw){
 const layer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w*2,h*2):document.createElement('canvas')
 layer.width=w*2;layer.height=h*2
 const g=layer.getContext('2d');g.setTransform(2,0,0,2,w,h)
 draw(g)
 return layer.transferToImageBitmap?.()??layer
}
function line(g,x,y,u,v,w,color){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v)
 g.lineWidth=w;g.strokeStyle=color;g.stroke()
}
function box(g,x,y,w,h,tone){
 g.fillStyle=tone;g.fillRect(x,y,w,h)
}
function halo(g,x,y,r,color){
 const light=g.createRadialGradient(x,y,.2,x,y,r)
 light.addColorStop(0,color+'ff');light.addColorStop(.16,color+'86');light.addColorStop(1,color+'00')
 box(g,x-r,y-r,r*2,r*2,light)
}
function platform(g){
 box(g,-51,-5,102,12,'#101a22')
 for(let i=-50;i<=41;i+=10){
  line(g,i,-4,i+9,5,2.3,'#695c44')
  line(g,i,-4,i+9,5,.9,'#d39332')
  line(g,i,-4,i-1,5,1.8,'#838885')
 }
 for(const y of [-6,4]){
  box(g,-52,y,104,2.5,'#485055');box(g,-52,y,104,.8,'#c1b993')
 }
 for(const x of [-48,-21,15,42]){
  box(g,x,-7,6,8,'#30291d');box(g,x,-7,6,3,'#d58222')
 }
}
function lattice(g){
 box(g,-3,-40,6,80,'#0d1721bb')
 for(let y=-39;y<40;y+=6){
  line(g,-2,y,2,y+5,1.4,'#ce8828')
  line(g,-2,y,2,y,1,'#747671')
 }
 for(const x of [-3,3]){
  box(g,x-1,-40,2,80,'#18232a');box(g,x-.9,-40,.8,80,'#c1bbb0')
 }
}
function torch(g){
 halo(g,0,0,14,'#68cbff')
 box(g,-3,-1,6,2,'#f3ffff')
 for(let j=0;j<14;j++){
  const x=12*Math.sin(j*7),y=3+j
  line(g,x*.3,y*.3,x,y,.66,j%3?'#ffbc62':'#ecf9ff')
 }
}
export function assembly(g,e,t,level,z,w,h,reduced){
 if(!(e.build>0&&e.build<1)||!level||z<.62||!w||!h||e.deployed||e.type==='wall')return
 stage??=tile(108,18,platform)
 pillar??=tile(10,80,lattice)
 const p=e.build,a=Math.min(1,p*12,(1-p)*8,(z-.62)*4)
 const r=w*.74,b=w*.34,y=b-p*(b+h*.88)
 g.save()
 g.globalAlpha=.94*a
 for(const side of [-1,1])g.drawImage(pillar,side*r-4,y-8,8,b-y+12)
 g.drawImage(stage,-r-5,y-7,2*r+10,14)
 if(level===2&&!reduced){
  const f=t*3.4+e.id*7.03
  const x=r*.82*Math.sin(f)
  box(g,x-5,y-6,10,9,'#192328');box(g,x-4,y-5,8,4,'#c78f41')
  weld??=tile(32,36,torch)
  g.globalAlpha=a*(.61+.2*Math.sin(f*2.2))
  g.drawImage(weld,x-12,y-6,24,26)
 }
 g.restore()
}
