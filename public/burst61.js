// A major detonation outlives its flame. The hot head rolls over first,
// darker products follow, then the base detaches. Both projections share
// the same ballistic rise and wind. Only the visible event enters here.
import {scatter60} from './air60.js'

const clip=x=>Math.min(1,Math.max(0,x))
const {sin,cos}=Math
const jet=Array.from({length:15},(_,k)=>{
 const a=(k*5.297)%2.25-1.125
 const speed=149+103*(.5+.5*sin(k*1.732))
 return {vx:speed*sin(a),vz:speed*cos(a),delay:(k%3)*.047}
})
export function embers61(g,a,v,blit,kit){
 const t=a.t,s=a.s
 if(t<0||t>1.25||v.level<2||v.z<.8)return
 // Gravity is shared, ejection velocities differ. Shortening the shutter
 // as the fragments cool prevents bright lines hanging in mid-air.
 const n=v.camera||v.z>1.5?15:7
 g.save()
 g.beginPath()
 for(let i=0;i<n;i++){
  const j=jet[i],q=t-j.delay-.06
  if(q<0)continue
  const h=q*(j.vz-172*q)
  if(h<=0)continue
  const p=Math.max(0,q-.046*(1-q*.66))
  const x=a.x+j.vx*q*(1-.28*q)*s,y=a.y-h*s
  g.moveTo(a.x+j.vx*p*(1-.28*p)*s,a.y-p*(j.vz-172*p)*s)
  g.lineTo(x,y)
  if(!(i%3))blit(g,kit.glow,x,y,6*s,1-q*.8)
 }
 g.strokeStyle='#ec742b';g.globalAlpha=.66*clip(1.26-t);g.lineWidth=1.76;g.stroke()
 g.strokeStyle='#fff4cc';g.globalAlpha=clip(1-1.18*t);g.lineWidth=.79;g.stroke()
 g.restore()
}
export function drift61(g,list,v,shadow,blit,kit){
 if(!v?.level||v.z<.47)return
 const close=v.level===2&&(v.camera||v.z>1.32)
 const n=close&&!shadow&&list.length<4?2:1
 for(const a of list){
  const {x,y,t,s,life}=a
  if(t<.08||x+268*s<v.x||x-96*s>v.x+v.w||y+139*s<v.y||y-244*s>v.y+v.h)continue
  const fade=clip(1.66*(1-t/life))*(close?1:.48)
  // Project the moving cap and airborne soot onto the ground before units.
  for(let i=n-1;i>=0;i--){
   const j=i?1:3,q=t-(i?.85:.09)
   if(q<=0)continue
   const f=clip(q*1.9),r=s*(i?17+15*f+3*q:21+21*f+4*q),height=s*(i?12+16*f+28*q:17+37*f+25*q)
   const u=x+s*(5*q*q+12*sin(j*3.62+q*.64))
   const opacity=fade*f*clip(1-(q-2.6)*.59)
   if(opacity<.035)continue
   if(shadow){
    blit(g,kit['scar'+j],u+height*.79,y+height*.32,r*.96,.63*opacity,.53)
   }else if(scatter60){
    g.globalAlpha=.96*opacity
    g.drawImage(scatter60,(j+a.ix)%3*160,0,160,160,u-r,y-height-r,2*r,2*r)
   }else blit(g,kit['ash'+j],u,y-height,r,opacity)
  }
  if(!shadow&&close&&t<.83){
   // A breaking ring of low, pale, oblique dust travels further than heat.
   const f=t*(2-t)
   const front=a.snow?'frost':'front',opacity=clip(10*t-1)*clip((.83-t)*2.7)
   blit(g,kit[front+a.ix],x,y-6,(17+89*f)*s,opacity,.66)
  }
 }
 g.globalAlpha=1
}
