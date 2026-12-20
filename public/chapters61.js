// Historical chapters are normal replay journals. The only rules transition
// is the original seat transfer, on the boundary after decision tick 5113.
import {transferSeat} from './takeover59.js'
import {$} from './ui.js'
const unit=(s,id)=>s.entities.find(u=>u.id===id)
const point=(x,y,id=133,p=1)=>({cmd:'move',p,ids:[id],x,y})
const veraOrders=[null,point(100,102),point(99,110)]
export async function chapter61(kind,saved=null){
 if(kind==='east')return (await import('./east61.js')).east61()
 if(kind==='thirteen'){
  const {default:a}=await import('./thirteen61.js')
  const origin=JSON.parse(a.snapshot),{p,opts,mark}=a
  const history61={kind,actor:mark.id,labels:['Recording','No order','Northwest'],at:4006,
   orders:[null,null,point(26,42,mark.id,p)]}
  return {s:structuredClone(origin),cam:{x:mark.x,y:mark.y,z:1.45},review:{origin,p,opts,format:2,orders:{},end:4306,history61,
   clashes:[3750,3850,3920,4006,4042,4069,4103,4200,4306].map(tick=>({tick,x:mark.x,y:mark.y}))}}
 }
 let origin,p,opts,beats,end,orders,labels,x,y
 if(kind==='vera'){
  const {default:history}=await import('./vera61.js')
  origin=JSON.parse(history.snapshot);opts=history.opts;p=1;x=106;y=108
  end=5413;beats=[5000,5011,5097,5113,5145,5208,5347,5413]
  labels=['No order','North','South'];orders=veraOrders
 }else{
  const {tenement60}=await import('./tenement60.js')
  const {step}=await import('./sim.js')
  const a=tenement60(11)
  opts=a.opts;p=0;x=32;y=34
  if(saved)origin=structuredClone(saved)
  else{
   origin=a.s
   while(origin.tick<4100)step(origin,origin.tick===4064?[{p,cmd:'unload',ids:[a.block.id]}]:[])
  }
  beats=[4100,4144,4152,4200,4300];end=4300
  labels=['No order','Move Uma'];orders=[null,point(25,33,42,0)]
 }
 const history61={kind,labels,orders,saved:!!saved,at:kind==='vera'?5113:4100}
 return {s:structuredClone(origin),cam:{x,y,z:1.3},review:{origin,p,opts,format:2,orders:{},end,history61,
   clashes:beats.map(tick=>({tick,x,y}))}}
}
export function setup61(b){
 const r=b.review,h=r.history61
 if(!h)return
 const box=$('reviewControls'),seats=box.querySelector('.reviewSeats'),duel=h.kind==='vera'
 box.querySelector('strong').textContent=h.kind==='thirteen'?'Thirteen':duel?'Vera × Jin':h.kind==='east'?'East Face':'Uma 42'
 seats.className='reviewSeats choice59 chapter61'+(h.labels.length===3?' duel61':'')
 seats.innerHTML=h.labels.map((label,i)=>'<button data-c="path61:'+i+'" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')
 if(duel){
  const swap=document.createElement('button')
  swap.id='side61';swap.dataset.c='side61';swap.textContent='Follow Vera'
  box.insertBefore(swap,$('engagement'))
 }
 $('engagement').textContent='Next moment'
 b.path61=0
}
export function change61(b,index){
 const r=b.review,h=r.history61
 if(!h||!Number.isInteger(index)||!(index in h.orders))return
 const at=b.seekTick??b.s.tick
 b.path61=index
 r.orders=h.orders[index]?{[h.at]:[h.orders[index]]}:{}
 b.reviewPaused=true
 b.s=structuredClone(r.origin)
 b.checkpoints=new Map([[r.origin.tick,structuredClone(r.origin)]])
 b.seekTo(at)
 b.nextHud=0;b.snap59=true
 for(const btn of document.querySelectorAll('.chapter61 button'))btn.setAttribute('aria-pressed',String(btn.dataset.c==='path61:'+index))
 $('take').disabled=true
}
export function swap61(b){
 if(b.review?.history61?.kind!=='vera')return
 b.reviewSide(b.p===1?2:1,false)
 $('side61').textContent=b.p===1?'Follow Vera':'Follow Jin'
 b.snap59=true;b.nextHud=0
 b.setBroadcast(!b.reduced)
 if(b.reduced)b.focus(pair61(b)[0],true)
}
export function decide61(b){
 if(b.s.tick===4006&&b.review?.history61?.kind==='thirteen'&&b.path61)transferSeat(b.s,1)
 if(b.s.tick===5113&&b.review?.history61?.kind==='vera')transferSeat(b.s,1)
}
export function subject61(b){
 const h=b.review.history61
 return h.actor??(h.kind==='uma'?42:b.p===1?133:119)
}
export function pair61(b){
 const s=b.s,id=subject61(b),u=unit(s,id)
 if(b.review.history61.kind==='thirteen'){
  const actor=u||{x:38.7,y:49},foe=u&&unit(s,u.target)
  return [actor,foe&&Math.hypot(foe.x-actor.x,foe.y-actor.y)<9?foe:null]
 }
 if(b.review.history61.kind==='east'){
  const block={x:32,y:33},wreck={x:34.5,y:35.85}
  if(!u)return [block,wreck]
  return [u,s.tick<4020?block:s.tick<4044?wreck:null]
 }
 if(id===42)return [u||{x:32,y:34.84},u&&s.tick<4132?{x:34,y:33}:null]
 const find=i=>unit(s,i)||unit(s,i===119?48:47)
 const partner=find(id===119?133:119)
 let actor=u||find(id)
 if(!actor)actor=partner||{x:106,y:108}
 if(b.w<650&&partner&&Math.hypot(actor.x-partner.x,actor.y-partner.y)>8)return [actor]
 return [actor,partner]
}
export function caption61(b){
 const s=b.s,t=s.tick,h=b.review.history61
 if(h.kind==='thirteen'){
  const u=unit(s,89)
  if(t<3850)return 'Ember Basin · An ordinary 6.1 battle. Watch Oren 89.'
  if(t<3920)return 'Oren · 13 HP. The next shot comes seven seconds later.'
  if(t<4006)return 'Five more shots from Oren. Watch the rubble on his right.'
  if(t===4006)return ['Rubble saved Oren · 3 HP. Compare the recording with two takeovers.','3 HP · Command changes hands. No new order.','3 HP · Take command and send Oren northwest to (26, 42).'][b.path61]
  if(!u)return b.path61?'Oren fell after takeover. Try Northwest.':'Oren fell in the recording. Try taking command.'
  if(t===4306)return '30s · Oren · '+u.hp+' HP · 13 shots after the hit'
  return 'Oren · '+u.hp+' HP · '+((t-4006)/10).toFixed(1)+'s after the hit'
 }
 if(h.kind==='east'){
  const u=unit(s,h.actor)
  if(t<4009)return 'Drill · Watch the east wall.'
  if(t<4017)return 'The broken wall is falling towards the tank.'
  if(t<4020)return 'Fallen masonry makes new cover.'
  if(t<4024)return 'Our tank is down. The fuel is burning.'
  if(t===4024)return b.path61?'Move west · Press play to follow Ranger '+h.actor+'.':'The wreck could explode. Move west or hold.'
  if(t<4038)return 'Ranger '+h.actor+' · '+u.hp+' HP · '+((4038-t)/10).toFixed(1)+'s until the blast'
  if(!u)return 'Ranger '+h.actor+' fell. Try Move west.'
  return (t>=4151?'15s · ':'')+'Ranger '+h.actor+' cleared the wreck · '+u.hp+' HP'
 }
 if(h.kind==='uma'){
  const a=unit(s,42),left=s.entities.filter(e=>e.p===0&&e.type==='rifle').length
  if(t===4100)return '10s · Uma 42 has '+(a?.hp||0)+' HP. Move her west or wait.'
  if(t>=4300)return '30s · '+left+' of 8 alive · Uma '+(a?'survives':'fell')
  return (a?'Uma · '+a.hp+' HP':'Uma fell')+' · '+left+' of 8 alive · '+((t-4000)/10).toFixed(1)+'s'
 }
 const a=unit(s,119),j=unit(s,133)
 if(t<5011)return 'Vera and Jin are firing from opposite buildings.'
 if(t<5097)return 'Vera escapes on the right. Jin is still inside.'
 if(t<5113)return 'Jin is out. Both are in the open.'
 if(t===5113)return ['Jin · No order. Try North or South, then play.','Jin · Move north to (100, 102). Press play.','Jin · Move south to (99, 110). Press play.'][b.path61]
 const hp=u=>u?u.hp+' HP':'fallen'
 return (t===5413?'30s · ':'')+'Vera '+hp(a)+' · Jin '+hp(j)
}
