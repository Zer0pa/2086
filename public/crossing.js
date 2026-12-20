// The playable epilogue. All three commands start on the same frame.
// Replays store the complete opening position and the ordinary orders below.
// Scores depend only on the 10 Hz simulation, including during seek and retry.
import {createGame, D, FACTIONS} from './sim.js'
export const goalTicks=450,limitTicks=1800
export const point={x:43.7,y:58.45}
export const roles=[
 {name:'Helix',key:'ghost',lead:'ghost',pic:'mole',title:'Hold the shore',line:'You have held the bridge for six days. Break it and the armour stops. The carrier can sail through.',first:'Claim the gold Spire with Ghost. To cut the crossing, select armour, press Attack and tap the bridge.'},
 {name:'Kestrel',key:'tide',lead:'peregrine',pic:'peregrine',title:'Take the channel',line:'Your fleet is west of the span. Send the Peregrine over the surf while the other two fight for the bridge.',first:'Choose Move and tap inside the gold ring. Bring Halcyon through if the span falls.'},
 {name:'Foundry',key:'anvil',lead:'goliath',pic:'tank',title:'Cross before it falls',line:'Your column is on the far bank. The Goliath can lay a road to the Spire. The Bellwether can cover it.',first:'Choose Move and tap inside the gold ring. If the bridge falls, ferry Guards in a Lift.'}
]
export function crossingStart(){
 const opts={map:3,extended:true,mission:'crossing',difficulty:1,seed:71206,players:[2,0,1].map(faction=>({name:FACTIONS[faction].name,ai:false,faction}))}
 const s=createGame(opts),spire=s.entities.find(e=>e.type==='spire'&&e.x===40&&e.y===40)
 Object.assign(spire,point)
 // No change to unit characteristics, firing rules, supply or cost.
 function place(p,type,x,y,heading=0,index=0){
  const e=s.entities.filter(u=>u.type===type&&u.p===p)[index]
  if(!e)throw Error('Missing opening unit '+type)
  Object.assign(e,{x,y,a:heading,anchor:{x,y}})
 }
 place(2,'goliath',40,47.8,1.57);place(2,'guard',39.1,46.5,1.57);place(2,'guard',41,46.5,1.57,1)
 place(2,'tank',40,45,1.57);place(2,'anvil',38.5,44.8,1.57);place(2,'bellwether',49,43,1.9)
 place(2,'rocket',41.9,45,1.57);place(2,'breaker',50.3,53.5,3.14)
 place(1,'carrier',32.8,53.4);place(1,'peregrine',34,55.3);place(1,'tide',30.2,55.2)
 place(1,'marine',32,56.4);place(1,'marine',31.1,56.1,0,1);place(1,'shrike',31.5,51.6)
 place(0,'ghost',38,58.7,-1);place(0,'scout',38.4,60,-1.4);place(0,'scout',37,59,-1.3,1)
 place(0,'artillery',35,62,-1.15);place(0,'tank',39.2,60.8,-1.4);place(0,'blade',35,70,-1.5)
 place(0,'undertow',51,56,3.1);place(0,'veil',45.7,61.5,-2)
 s.geom++
 s.crossing={spire:spire.id,scores:[0,0,0],breach:null}
 return {s,opts}
}
export function crossingOrders(s,player,orders){
 const t=s.tick,deck=s.entities.find(e=>e.type==='bridge'&&e.bridgeIndex===0)
 for(let p=0;p<3;p++){
  if(p===player||s.players[p].dead)continue
  const units=s.entities.filter(e=>e.p===p&&!D[e.type].building)
  const issue=(types,cmd,x,y,target)=>{
   const ids=units.filter(e=>types.includes(e.type)).map(e=>e.id)
   if(ids.length)orders.push({p,cmd,x,y,ids,...(target?{target}:{})})
  }
  const first=[['ghost','scout'],['tide','marine','peregrine'],['guard','anvil','tank','goliath','rocket']][p]
  if(t===[38,26,14][p])issue(first,'move',43.9,58.8)
  if(p===0&&t===47&&deck)issue(['tank','artillery','rocket'],'attack',deck.x,deck.y,deck.id)
  if(p===1&&s.crossing.breach&&t===s.crossing.breach+5)issue(['carrier'],'move',44.8,53.3)
  if(p===1&&t===105&&deck)issue(['carrier'],'attack',deck.x,deck.y,deck.id)
  if(t===95+p*9||t%135===108){
   issue([['veil','fighter'],['fighter','shrike'],['bellwether','fighter']][p],'attackMove',43,56)
  }
  if(t%175===126&&p!==1)issue([p===2?'breaker':'undertow'],'attackMove',47.6,54.3)
  if(t>90&&t%102===10+p*9){
   const turn=Math.floor(t/102)
   const rotation=[['scout','ghost','veil','rocket','scout'],['marine','peregrine','tide','shrike','marine'],['guard','anvil','bellwether','goliath','guard']][p]
   orders.push({p,cmd:'train',type:rotation[turn%rotation.length]})
  }
  if(t>90&&t%65===p*11){
   const forces=units.filter(e=>D[e.type].damage&&['land','amphibious'].includes(D[e.type].domain||'land')&&Math.hypot(e.x-point.x,e.y-point.y)>3.3)
   if(forces.length)orders.push({cmd:'move',p,ids:forces.map(e=>e.id),x:44.1,y:58.9})
  }
  // If the road disappears the Foundry can still airlift Guards to the objective.
  if(p===2&&!deck&&t>65){
   const lift=units.find(e=>e.type==='lift')
   if(!lift){if(t%180===0)orders.push({p,cmd:'train',type:'lift'})}
   else if(lift.passengers?.length){
    if(Math.hypot(lift.x-point.x,lift.y-point.y)<2)orders.push({p,cmd:'unload',ids:[lift.id]})
    else if(t%10===0)issue(['lift'],'move',43.2,59.2)
   }else if(t%30===0){
    const squad=units.filter(e=>['rifle','rocket','guard'].includes(e.type)&&e.y<51).sort((a,b)=>Math.hypot(lift.x-a.x,lift.y-a.y)-Math.hypot(lift.x-b.x,lift.y-b.y))
    if(squad.length){
     issue(['lift'],'move',squad[0].x,squad[0].y)
     orders.push({p,cmd:'load',ids:squad.slice(0,4).map(e=>e.id),target:lift.id})
    }
   }
  }
 }
}
export function crossingScore(s){
 const c=s.crossing
 if(!c)return
 if(c.breach===null&&!s.entities.some(e=>e.type==='bridge'&&e.bridgeIndex===0))c.breach=s.tick
 const owner=s.entities.find(e=>e.id===c.spire)?.p??-1
 if(owner>=0)c.scores[owner]++
 if(s.winner!==null)return
 if(owner>=0&&c.scores[owner]>=goalTicks)s.winner=owner
 if(s.tick>=limitTicks&&s.winner===null){
  const high=Math.max(...c.scores)
  s.winner=c.scores.filter(n=>n===high).length===1?c.scores.indexOf(high):-1
 }
}
