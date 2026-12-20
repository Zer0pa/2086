// The East Face is a controlled drill, with the Market garrison and a
// second front on the road. The recording starts after the three opening
// attack orders. No actor is moved or injured by a timeline callback.
import {maxHealth,setOrder,step} from './sim.js'
import {tenement60} from './tenement60.js'

export function eastField61(series=12){
 const {s,opts,p,block,guns,cam}=tenement60(series)
 function deploy(p,type,x,y){
  const hp=maxHealth(s,p,type)
  const e={id:s.next++,p,type,x,y,hp,maxHp:hp,queue:[],progress:0,build:1,cd:0,a:0,target:null,walking:false}
  setOrder(e,'guard')
  e.hold86=true
  s.entities.push(e)
  return e
 }
 const tank=deploy(0,'tank',34.5,35.85)
 tank.hp=50
 const ranger=deploy(0,'rifle',33.5,36.5)
 ranger.hp=66
 const attacker=deploy(1,'tank',34.25,33.1)
 const targets=[block,tank]
 guns[0].cd=9;guns[1].cd=20
 step(s,[{cmd:'attack',target:block.id,p:1,ids:[attacker.id]},
  ...guns.map(({id},i)=>({cmd:'attack',target:targets[i].id,p:1,ids:[id]}))])
 cam.y=34;cam.z=1.67
 return {save:{format:2,s,opts,p,cam},ranger:ranger.id,attacker:attacker.id,tank:tank.id,block:block.id}
}
export function east61(){
 const {save,ranger}=eastField61()
 const {s:origin,cam,opts,p,format}=save
 const history61={kind:'east',actor:ranger,at:4024,labels:['Hold','Move west'],
  orders:[null,{p,cmd:'move',x:26,y:36,ids:[ranger]}]}
 const clashes=[4001,4009,4017,4020,4024,4038,4072,4151].map(tick=>({tick,x:33.5,y:34.5}))
 return {s:structuredClone(origin),cam,review:{origin,p,opts,format,orders:{},end:4151,history61,clashes}}
}
