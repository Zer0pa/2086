// A periodic field in projected ground coordinates. The weather cells in
// surface.js are sampled from this same function at pack time. No simulation,
// camera or wall clock state. Both flying rain and wind sound sample it.
const TAU=2*Math.PI
export const climate=map=>map===4||map===6?1:map===5||map===0||map===2?2:map===1||map===8?3:0
export function pressure(u,v){
 const x=TAU*u,y=TAU*v
 return Math.min(1,Math.max(0,.5+.31*Math.cos(x-y)+.2*Math.sin(y)+.13*Math.sin(x+y*2)+.105*Math.cos(2*x+3*y)))
}
const W=2420,H=1380
export const weather=(map,t,x,y)=>pressure(x/W+map*.14-t*.014,y/H+map*.27-t*.002)
// Sliced instead of stretched from the screen. Limit cost to roughly
// screen area even when the camera straddles four different cells.
export function sunlight(c,img,map,t,x,y,w,h,z,level,sky=null){
 if(!img||!level||z<=.41)return
 const prev=c.globalAlpha,u=x/W+map*.14-t*.014,v=y/H+map*.27-t*.002
 const ox=x-(u-Math.floor(u))*W,oy=y-(v-Math.floor(v))*H
 // The optical sheet combines the old ground shade and sky tint into
 // one source-over draw. Sample its two-texel wrapping gutter during
 // pans, using the same pressure clock as the original weather sound.
 const tile=sky==='snow'||!sky&&climate(map)===1?1:sky==='rain'?2:sky==='ash'?3:sky==='sun'?4:climate(map)===2?5:0
 const base=sky===null?climate(map)*192+1:240*(tile&1)+2
 const topY=sky===null?545:322+100*(tile>>1)
 const sw=sky===null?190:236,sh=sky===null?94:96
 c.globalAlpha=prev*(sky===null?Math.min(.9,(z-.41)*3):Math.min(1,(z-.41)*4.5))
 for(let j=oy;j<y+h;j+=H){
  const top=Math.max(y,j),height=Math.min(y+h,j+H)-top
  for(let i=ox;i<x+w;i+=W){
   const left=Math.max(x,i),width=Math.min(x+w,i+W)-left
   c.drawImage(img,base+(left-i)*sw/W,topY+(top-j)*sh/H,width*sw/W,height*sh/H,left,top,width,height)
  }
 }
 c.globalAlpha=prev
}
