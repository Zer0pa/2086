// Wheel and cleat impressions from adjacent visible axle samples. The two
// wheel paths use a single affine transform. No terrain readback, persistent
// map changes, simulation fields or additional particles.
let tyres,cleats
function make(track){
 const stamp=typeof OffscreenCanvas==='function'?new OffscreenCanvas(56,96):document.createElement('canvas')
 stamp.width=56;stamp.height=96
 const g=stamp.getContext('2d')
 const stripe=(x,y,w,h,tone)=>{g.fillStyle=tone;g.fillRect(x,y,w,h)}
 for(const y of [16,80]){
  stripe(0,y-9,56,18,'#1215164a')
  stripe(0,y-10,56,2,'#d1b48669')
  stripe(0,y+8,56,3,'#17151661')
  if(track){
   for(let x=0;x<56;x+=8){
    stripe(x,y-7,6,14,'#121113c2')
    stripe(x,y-7,1.5,14,'#b69d78ac')
    stripe(x+1,y-1,5,2,'#090f13be')
   }
  }else{
   stripe(0,y-1,56,2,'#0a0e13bb')
   for(let x=-4;x<56;x+=8){
    for(let n=0;n<6;n++){
     stripe(x+n,y-2-n,4,1.5,'#1a1613df')
     stripe(x+n,y+1+n,4,1.5,'#1a1613df')
     stripe(x+n+4,y+1+n,1.5,1.5,'#c0aa7b9f')
    }
   }
  }
 }
 return stamp.transferToImageBitmap?.()??stamp
}
// Never infer a path from a prior visit. A discontinuity yields only a short
// print beneath the current rear axle, including immediately after a turn.
export function imprint(k,prior,tick,X,Y,u,v,width){
 let dx=-u*8,dy=-v*8
 if(prior?.seen===tick-1&&prior.tick>=tick-3){
  const a=prior.X-X,b=(prior.Y-Y)*1.5,length2=a*a+b*b
  if(length2>4&&length2<=576&&a*u+b*v<-.87*Math.sqrt(length2)){dx=a;dy=b}
 }
 return {x:X-width*u,y:Y-width*v*2/3,dx,dy,ux:-v*width,uy:u*width,track:k!=='miner'&&k!=='buggy'}
}
export function press(g,a,alpha){
 const sprite=a.track?(cleats??=make(true)):(tyres??=make(false))
 g.save()
 g.globalAlpha=Math.min(1,alpha*2.08)
 g.transform(a.dx,a.dy*2/3,a.ux,a.uy*2/3,a.x,a.y)
 g.drawImage(sprite,-.016,-1.05,1.032,2.1)
 g.restore()
}
