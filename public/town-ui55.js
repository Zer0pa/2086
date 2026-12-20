// Short selection notes. All bearings refer to currently inspected ground.
// There is no path search, movement order or claim that a flank is safe.
import {$} from './ui.js'
import {D,visible,detected} from './sim.js'
import {terrainAt,wetMap} from './world.js'
import {district,districtRadius,stationed,towns} from './town55.js'

const bearings=['E','SE','S','SW','W','NW','N','NE']
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const compass=(a,b)=>(Math.round(Math.atan2(b.y-a.y,b.x-a.x)*4/Math.PI)+8)%8
export function flank(b,e){
 const {s,p}=b,ground=b.bridgeView||s
 let closest=e.type==='block'?districtRadius:2.25,rock,water
 for(const point of s.rocks){
  const gap=dist(point,e)-point.r
  if(gap>closest||!visible(s,p,point.x,point.y))continue
  closest=gap;rock=point
 }
 if(wetMap(s.map))for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  for(const r of [1.5,2.5,3.5,4.5]){
   if(r>=closest)break
   const q={x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r}
   if(visible(s,p,q.x,q.y)&&terrainAt(ground,q.x,q.y)===1){
    closest=r;water=q;break
   }
  }
 }
 const obstacle=water||rock
 if(!obstacle)return ''
 const index=compass(e,obstacle),label=(water?'Water ':'Rock ')+bearings[index]
 for(const shift of [4,3,5,2,6]){
  const i=(index+shift)%8,a=i*Math.PI/4
  const x=e.x+Math.cos(a)*4,y=e.y+Math.sin(a)*4
  if(!visible(s,p,x,y)||terrainAt(ground,x,y)!==0||
    s.rocks.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+.6&&visible(s,p,o.x,o.y)))continue
  return label+' · scout '+bearings[i]
 }
 return label+(water?' · watch for ships':' · partial cover')
}
export function townBrief(b,e){
 if(b.review||b.practice||!towns(b.s)||b.selected.length!==1)return ''
 if(e.type==='engineer'&&e.p===b.p)return 'Garrison a City Block to build four Bulwarks and one gun nearby. Normal prices apply.'
 if(e.type!=='block')return ''
 if(e.fall60)return e.p===b.p?'Evacuate now. An Engineer can get two people out at once.':'Foundation failing. Keep clear.'
 if(e.breach61){
  const {nx,ny}=e.breach61
  const face=bearings[compass({x:0,y:0},{x:nx,y:ny})]
  return face+' wall breached · weaker cover and shorter range. Evacuation at 25% health.'
 }
 if(e.fracture60)return 'Top floor lost · shorter firing range. Evacuation starts at 25% health.'
 const terrain=flank(b,e)
 const lead=terrain?terrain+' · ':''
 if(e.p<0){
  const known=b.known||b.s.entities.filter(u=>detected(b.s,b.p,u))
  const d=district({entities:known},b.p,e)
  return lead+'Garrison an Engineer '+(d.walls+d.guns?
   '· '+d.walls+'/4 Bulwarks and '+d.guns+'/1 gun already here.':'for four paid Bulwarks and one Sentry or Flak.')
 }
 if(e.p!==b.p)return lead+'Occupied · Tempests can fire from beyond Sentry range.'
 const d=district(b.s,b.p,e)
 if(!d.ready)return lead+'Send an Engineer inside to build four Bulwarks and one gun.'
 if(d.contested)return 'Town contested · drive ground troops beyond 4 tiles to build.'
 return lead+d.walls+'/4 Bulwarks · '+d.guns+'/1 gun · Evacuating ends new builds. Defences stay.'
}
export function townChange(b,own){
 if(!towns(b.s)||b.review||b.practice||b.me.dead)return
 const current=new Map()
 for(const e of own)if(stationed(e,b.p))current.set(e.id,e.district||'Town')
 if(b.townCrew&&(!b.net||b.synced&&!b.net.catchingUp)){
  const say=text=>{
   b.notify(text)
   const status=$('openingStatus')
   if(status)status.textContent=text
  }
  for(const [id,label] of current)if(!b.townCrew.has(id)&&!b.mode&&b.selected[0]?.id!==id){
   b.townTip=label+' · Engineer inside. Select the block to plan defences.'
   say(b.townTip)
  }
  for(const [id,label] of b.townCrew)if(!current.has(id))say(label+' · Local building ended. Paid defences stay.')
 }
 b.townCrew=current
}
export function terrainHint(b,e){
 const d=D[e.type]
 if(!towns(b.s)||!d.speed||!d.damage||d.domain&&d.domain!=='amphibious')return ''
 const hint=flank(b,e)
 if(!hint)return ''
 return hint+(hint.startsWith('Rock')?' · Rocks give partial cover against direct fire.':' · Check the shore for a second approach.')
}

export function clearTownTip(b){
 if(!b.townTip)return
 b.alerts=b.alerts.filter(a=>a.text!==b.townTip)
 b.townTip=null
 b.alertUI()
}
