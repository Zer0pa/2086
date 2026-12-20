// Read-only observers on the local journal. No one in the simulation can
// see a bookmark. A replay uses its original orders, never a script.
import {callSign86} from './legacy86.js'
import {D} from './sim.js'
export function observe61(b,orders=[]){
 const {s,p,tape}=b,h=s.chronicle?.[p]
 if(!tape||b.review||b.net||b.practice||s.series<12||!h||s.campaign?.format!=='standard')return
 const t=s.tick
 if(!s.events.length&&!orders.length&&t%10)return
 const book=tape.story61??={key:Date.now().toString(36),cards:[],watches:[],duels:[],moves:[]}
 const {cards,watches,moves,duels}=book
 const find=id=>s.entities.find(u=>u.id===id&&u.hp>0&&u.p===p)
 function mark(e,id,kind,title,rank,actor){
  const old=cards.find(v=>v.kind===kind&&t-v.tick<150||v.id===id&&t-v.tick<36)
  if(old&&old.rank>=rank)return
  const a={id,tick:kind==='survivor'?e.t:t,x:e.x,y:e.y,kind,title,rank,actor:actor||callSign86(h,id)}
  if(old)cards.splice(cards.indexOf(old),1)
  cards.push(a)
  cards.sort((a,b)=>b.rank-a.rank||b.tick-a.tick)
  if(cards.length>6)cards.length=6
 }
 for(const c of orders){
  if(c.p!==p||c.routine||!['move','withdraw61'].includes(c.cmd)||!c.ids)continue
  moves.push({t,ids:c.ids.slice(0,32)})
  if(moves.length>5)moves.shift()
 }
 for(const e of s.events){
  if(e.p!==p)continue
  const id=e.id
  if(e.type==='capture'&&e.previous>=0&&e.previous!==p)
   mark(e,id,'reverse','Taken from the opposition',2,'Spire '+id)
  if(e.type==='escape60')mark(e,e.person,'escape','Out before the roof fell',5)
  if(e.type==='withdraw61'&&e.count>1){
   mark(e,id,'exit',e.count+' pulling out'+(e.smoke?' under smoke':''),3)
   if(e.gun)book.guard={id:e.gun,t,count:e.count}
  }
  if(e.type==='saved57'&&h.after58?.id)mark(e,h.after58.id,'survive','Cover stopped a lethal hit',7,e.actor)
  if(e.type==='hit'){
   if(e.debris61&&e.debris61!=='burn')mark(e,id,'secondary',e.debris61==='slab'?'Caught in the collapse':'Caught in the secondary blast',5,D[e.unit]?.infantry?null:D[e.unit]?.name)
   if(!D[e.unit]?.infantry)continue
   const u=find(id)
   if(!u||u.hp>u.maxHp*.25)continue
   if(!watches.some(a=>a.id===id)&&watches.length<8)
    watches.push({id,x:e.x,y:e.y,t,hp:u.hp,moved:moves.some(m=>t-m.t<=15&&m.ids.includes(id))})
  }
  if(e.type==='fire'&&D[e.unit]?.infantry){
   if(book.guard?.id===id&&t-book.guard.t<=30){
    mark(e,id,'assist','Covered a withdrawal of '+book.guard.count,6);delete book.guard
   }
   const a=watches.find(v=>v.id===id)
   if(a&&a.t<t)a.reply=true
   if(!e.target57||!D[e.targetType]?.infantry)continue
   let pair=duels.find(v=>v.id===id&&v.target===e.target57&&t-v.t<65)
   if(!pair){
    pair={id,target:e.target57,n:0};duels.push(pair)
    if(duels.length>12)duels.shift()
   }
   pair.t=t
   if(++pair.n===4)mark(e,id,'duel','Four shots at one opponent',1)
  }
 }
 // Claim survival only once verified. Preserve the actual hit as the
 // anchor, so the camera can show the approach and the ten seconds after.
 for(let i=watches.length-1;i>=0;i--){
  const a=watches[i]
  if(t-a.t<100)continue
  watches.splice(i,1)
  if(!find(a.id))continue
  const title=a.hp+' HP · '+(a.moved?'moved, then ':'')+(a.reply?'fired back':'survived 10s')
  mark(a,a.id,'survivor',title,a.reply?9:a.moved?8:4)
 }
}
