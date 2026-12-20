import {siteCue} from './sound.js'
// No references to the campaign model. Each observation is used at most
// once and only after it has reached the local dispatch feed.
const ears=new WeakMap()
export function listen(b,v,emit=siteCue){
 if(!v||v.theatre<0||b.review)return
 const {theatre,tick}=v
 let a=ears.get(b)
 const changed=!a||a.s!==b.s||a.p!==b.p||a.theatre!==theatre
 if(!changed&&a.tick===tick)return
 emit(theatre,null)
 if(changed||tick<a.tick){
  a={s:b.s,p:b.p,theatre,tick,heard:false,open:tick+8}
  ears.set(b,a)
  return
 }
 const then=a.tick
 a.tick=tick
 if(b.blocked||b.net?.catchingUp||b.me?.dead||b.seekTick!=null||tick-then>6)return
 // A radio transmission may be heard away from the site. It never has
 // a directional pan. Only a visible, on-camera structure can emit one.
 const signals=v.signals.filter(e=>e.tick>then&&e.tick<=tick)
 const has=k=>signals.some(e=>e.type===k)
 let kind
 if(has('arm')||has('pulse')&&v.state.armed)kind='answer'
 else if(has('switch')||has('call')||has('warn')&&theatre===6||has('score')&&theatre===7&&v.state.bearings?.length)
  kind=has('find')?'answer':'start'
 else if(has('find'))kind='finding'
 else if(has('warn')&&theatre!==0)kind='depart'
 if(kind){a.open=tick+24;emit(theatre,kind,0);return}
 if(a.heard||tick<a.open)return
 for(const o of v.landmarks)if(o.visible&&
    Math.abs((o.x-b.cam.x)*48)*b.cam.z<=b.w/2&&Math.abs((o.y-b.cam.y)*32)*b.cam.z<=b.h/2){
  const pan=(o.x-b.cam.x)*48*b.cam.z*1.55/b.w
  emit(theatre,'near',pan)
  a.heard=true
  return
 }
}
