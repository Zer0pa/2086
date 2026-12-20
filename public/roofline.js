// Small, swappable architectural assemblies shared between buildings. Their
// silhouettes follow doctrine. Coloured insets always follow current ownership.
// The anchors match the projected Forge sockets and leave moving decks clear.
const sockets={
 core:[[-46,-19,.94],[41,5,.94]],
 reactor:[[-26,-24,.64],[22,-13,.64]],
 refinery:[[37,-13,.88]],
 barracks:[[-18,-21,.61],[26,-7,.61]],
 factory:[[40,-12,.97]]
}
const parts=new Map()
function assembly(faction,color,side){
 const key=faction+color+side
 let tile=parts.get(key)
 if(tile)return tile
 tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(120,150):document.createElement('canvas')
 tile.width=120;tile.height=150
 const c=tile.getContext('2d')
 c.scale(2,2);c.translate(30,60);c.scale(side,1)
 function panel(fill,...pts){
  c.fillStyle=fill;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1])
  c.closePath();c.fill()
 }
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 const ink='#101b24',metal='#657078',rim='#fbebca'
 panel('#070c12a8',-16,0,1,-12,21,-5,16,8,2,11)
 if(faction===0){
  // Swept directional vanes. The two cantilevers have a common root.
  panel(ink,-10,1,-11,-13,-1,-24,26,-47,19,-12,8,7)
  panel('#43515c',-9,0,-9,-11,11,-16,24,-43,17,-12,7,5)
  panel('#a4a89e',-10,-11,-4,-22,25,-46,9,-11,-2,-7)
  panel('#e3ddc8',-10,-12,-4,-22,24,-44,0,-15)
  panel(rim,-5,-23,26,-47,7,-30,-6,-20)
  panel(color,-5,-15,21,-40,7,-16,-3,-9)
  panel('#243341',-3,-12,18,-34,6,-14,0,-10)
  panel('#e5b36b',18,-41,25,-46,22,-39,16,-36)
  panel(ink,-1,1,11,-14,25,-22,15,-3,6,5)
  panel(metal,0,1,11,-13,24,-21,13,-5,6,3)
  panel('#ece4d1',2,-2,11,-13,24,-21,12,-9)
  panel(color,3,1,10,-6,19,-13,12,-5)
  for(let j=0;j<4;j++)panel('#232d31',-9+j*2.3,-8+j,-8+j*2.3,-8+j,-8+j*2.3,-3+j,-9+j*2.3,-3+j)
  rect(-7,0,3,1.4,rim)
 }else if(faction===1){
  // Cast iron furnace jackets, stepped ceramic collars and hot grilles.
  const stack=(x,y,h,w)=>{
   c.save();c.translate(x,y);c.scale(w,1)
   panel(ink,-10,-h,1,-h-5,12,-h,12,-2,1,5,-10,0)
   panel('#643d2d',-9,-h,1,-h+5,1,4,-9,0)
   panel(side===1?'#404449':'#6b6a62',1,-h+5,11,-h,11,-1,1,4)
   for(let j=0;j<3;j++){
    const v=j===0?-h+5:j===1?-h+13:-7
    panel(ink,-11,v,1,v+4,12,v-1,12,v+4,1,v+9,-11,v+5)
    panel(j===1?color:'#b67943',-10,v,1,v+4,1,v+7,-10,v+3)
    panel(j===1?color:'#897b65',1,v+4,11,v,11,v+3,1,v+7)
    panel('#dfc699',-10,v,1,v+4,1,v+5,-10,v+1)
   }
   for(let j=0;j<3;j++)panel(ink,3+j*2.65,-h+22,4.4+j*2.65,-h+21,4.4+j*2.65,-6,3+j*2.65,-5)
   panel('#d0a16e',-11,-h,0,-h-5,12,-h,1,-h+5)
   panel(ink,-8,-h,0,-h-3.7,9,-h,1,-h+3.5)
   for(let j=-1;j<=1;j++)panel(j?'#ef7521':'#ffdb83',-5+j*2,-h-1+j,0+j*2,-h+1+j,5+j*2,-h-1+j,0+j*2,-h+2.3+j)
   c.restore()
  }
  stack(8,-5,40,1);stack(-6,-1,29,.82)
 }else{
  // An open superconducting loop carried on a dark, forked plinth.
  panel(ink,-10,-1,-14,-20,12,-23,11,1,2,6)
  panel('#9da4ac',-9,0,-14,-21,-6,-14,1,5)
  panel('#48415b',1,4,9,-20,12,-21,9,0)
  panel(color,-7,-11,2,-6,9,-13,8,-8,2,-3,-6,-7)
  c.translate(2,-29);c.rotate(.49)
  function arc(x,y,w,fill,start=0,stop=Math.PI*2){
   c.beginPath();c.ellipse(x,y,13.4,21,0,start,stop);c.strokeStyle=fill;c.lineWidth=w;c.stroke()
  }
  arc(0,1,8.3,ink);arc(0,0,6,'#484663');arc(-.6,-1,4.7,'#acaabd')
  arc(-1,-1,2.4,'#e5e0cb',2.9,5.9);arc(0,0,2,color,.12,3.36)
  arc(0,0,2.4,color,3.76,5.91);arc(0,0,1,'#fff',3.87,5.22)
  for(const a of [0,Math.PI]){
   c.save();c.rotate(a)
   panel(ink,6,-12,13,-15,15,-9,11,2,7,4)
   panel('#c7c5ca',7,-12,13,-14,11,-4,8,1)
   rect(8,-11,3,5,color)
   c.restore()
  }
  panel('#202436',-4,0,0,-12,4,0,0,11)
  panel(color,-2.5,0,0,-8,2.5,0,0,8)
  panel('#fff',-.9,0,0,-6,1,0,0,2)
 }
 // Finish with the Forge palette's scuffed plate edges. Do this once
 // per side and faction, without sampling or modifying the original sprite.
 c.resetTransform()
 c.globalCompositeOperation='source-atop'
 let seed=1429+faction*41
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let k=0;k<740;k++){
  const x=r()*116,y=9+r()*122
  rect(x,y,.7+r()*2.5,.7+r()*2.5,r()>.48?'#111d3733':'#ffeac830')
 }
 for(let j=0;j<4;j++){
  const x=45+j*6
  rect(x,117+j,3,2,'#2a2730');rect(x,116+j,3,1.5,'#eac591')
 }
 if(parts.size>=24)parts.clear()
 parts.set(key,tile)
 return tile
}
export function roofline(c,e,color,s){
 const list=sockets[e.type]
 if(!list||!s||e.p<0||e.deployed)return
 // Captured factories retain the designs that the new owner can salvage.
 const faction=e.techFaction??s.players?.[e.p]?.faction
 if(!(faction>=0&&faction<=2))return
 for(const [x,y,k] of list)c.drawImage(assembly(faction,color,x>0?1:-1),x-30*k,y-60*k,60*k,75*k)
}
