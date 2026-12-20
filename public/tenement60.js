// Controlled breach, with real garrison orders and weapon timing. The first
// live tick opens just before a second battery joins the bombardment.
import {createGame,maxHealth,setOrder,step} from './sim.js'
export function tenement60(series=11){
 const opts={series,format:'standard',map:0,theatre:0,seed:171226,players:[0,1,2].map(faction=>({ai:false,faction}))}
 const s=createGame(opts)
 s.tick=3999
 s.entities=s.entities.filter(e=>e.type==='core'||e.type==='spire')
 s.rocks=[];s.geom++
 const add=(p,type,x,y)=>{
  const hp=maxHealth(s,p,type)
  const u={id:s.next++,p,type,x,y,hp,maxHp:hp,a:p>0?Math.PI:0,queue:[],progress:0,build:1,cd:0,target:null}
  if(type==='block')Object.assign(u,{district:'Market',passengers:[],repair:false,rally:null})
  else {u.walking=false;setOrder(u,'guard')}
  s.entities.push(u)
  return u
 }
 const block=add(-1,'block',32,33)
 block.hp=972
 const crew=Array.from({length:8},(_,i)=>{
  const a=Math.PI*i/4
  return add(0,'rifle',32+2*Math.cos(a),33+2*Math.sin(a))
 })
 step(s,[{p:0,cmd:'garrison',target:block.id,ids:crew.map(e=>e.id)}])
 const guns=[add(1,'artillery',39.4,32),add(1,'artillery',39.4,34)]
 guns[0].cd=1;guns[1].cd=13
 for(const gun of guns)gun.hold86=true
 return {s,opts,p:0,block,crew,guns,start:s.tick,cam:{x:34.9,y:33,z:1.35}}
}
