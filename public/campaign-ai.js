// One detached patrol works from the same field report and contacts as the
// player. Keep the main command's build, research, defence and Salvo orders.
// No direct changes to resources, sightings, targeting or mission state.
import {D} from './sim.js'
import {knownSea} from './horizon-ai.js'
import {waterAt} from './world.js'
import {missionView} from './campaign.js'
import {d2,inside,worker,escort} from './campaign-common.js'
const order=(a,ids=a.ids.slice(0,a.max))=>({cmd:'mission',action:a.action,site:a.site,choice:a.choice,ids})
const landing=e=>e.type==='landing'
const infantry=e=>worker(e)&&escort(e)&&e.type!=='artillery'
const tech=e=>e.type==='engineer'
const ready=e=>!e.embarked&&e.hp>0&&!e.mission&&!e.watch&&!e.passengers?.length
const destination=(u,q)=>u.goal&&inside(u.goal,q,1)
const boatSide=e=>landing(e)||e.type==='cutter'

export function missionOrders(s,p,mem,native,field){
 const v=missionView(s,p)
 if(!v)return native
 const options=v.actions.filter(a=>!a.reason)
 const can=(key,choice,site)=>options.find(a=>a.action===key&&(choice==null||a.choice===choice)&&(site==null||a.site===site))
 if(s.campaign.practice){
   if(p===2&&can('escort')&&v.cargo[0]?.p!==p)return [order(can('escort'))]
   if(p===0&&s.players[1].ai&&can('call'))return [order(can('call'))]
   return []
 }
 const m=mem.crew??={posts:{}},t=v.tick,pl=field.players[p],f=pl.faction
 const own=field.entities.filter(u=>u.p===p)
 const busy=new Set(own.filter(e=>e.mission||e.order==='escort'||e.id===pl.tech.field?.unit).map(e=>e.id))
 const unclaimed=u=>ready(u)&&!busy.has(u.id)
 const sent=[],marks=v.landmarks,c=v.state
 const cargo=v.cargo.find(a=>!['glider','drone','plough','flight','skip'].includes(a.type))
 const sight=field.entities.filter(e=>e.p>=0&&e.p!==p)
 const send=(q,group,cmd='move')=>{
   if(!q||!Number.isFinite(q.x)||!group.length)return
   const ids=group.filter(u=>!destination(u,q)).map(u=>u.id)
   if(ids.length)sent.push({cmd,x:q.x,y:q.y,ids})
 }
 // Preserve the crew on long approaches. Do not select an entirely new
 // section every second as nearby units trade firing positions.
 function post(key,i,n=1,test=infantry,r=2.7){
  const q=typeof i==='number'?marks[i]:i
  if(!q||!Number.isFinite(q.x))return []
  const last=m.posts[key]||[]
  // A stalled Cutter can yield its berth to an amphibious Landing Craft.
  const free=own.filter(u=>unclaimed(u)&&test(u)&&
   (!(s.series>=4)||key!=='boat'||u.type!=='cutter'||knownSea(field,u,q)))
  free.sort((a,b)=>Number(last.includes(b.id))-Number(last.includes(a.id))||d2(a,q)-d2(b,q)||a.id-b.id)
  const group=free.slice(0,n)
  m.posts[key]=group.map(e=>e.id)
  const moving=group.filter(e=>!inside(e,q,r)&&(!e.target||!inside(e,q,6)))
  send(q,moving)
  for(const u of group)busy.add(u.id)
  return group
 }
 const claim=(a,ids)=>{
  if(!a)return false
  ids??=a.ids.slice(0,a.min)
  if(ids.length<a.min)return false
  for(const id of ids)busy.add(id)
  sent.unshift(order(a,ids))
  return true
 }
 function guardCargo(max){
  const a=can('escort')
  if(!cargo||!a)return
  const held=own.filter(e=>e.order==='escort')
  const needed=max-held.length
  if(needed<=0)return
  const ids=a.ids.filter(id=>own.some(e=>e.id===id&&unclaimed(e)&&inside(e,cargo,20)))
  if(ids.length)claim(a,ids.slice(0,Math.min(needed,a.max)))
 }
 function report(){
  if(!sent.some(c=>c.cmd==='mission')&&t<2440)claim(can('survey'))
 }
 if(v.format==='blitz'){
   if(t>=650){
    const raid=sight.find(e=>e.type==='miner')
    const goal=raid||field.fieldView.target
    if(raid||Number.isInteger(goal.p)){
     const raiders=post('raid',goal,3,u=>D[u.type]?.damage&&D[u.type].speed&&D[u.type].speed>=3.4,6)
     if(raid&&t>=v.truce){
      const ids=raiders.filter(e=>e.target!==raid.id&&inside(e,raid,9)).map(e=>e.id)
      if(ids.length)sent.push({cmd:'attack',ids,target:raid.id})
     }
    }
   }
 }else if(v.format==='grand'){
   if(t>5500&&t<10800||t>12500)post('hold',v.focus,4)
 }else if(t>=500+70*p){
  const shift=Math.floor((t+600)/900)
  switch(v.theatre){
  case 0:{
   const role=([0,2,1][p]+(s.seed+2)%3)%3
   const road=role===2
   const bank=road?0:role
   const prep=t<3000
   const lost=c.groups.some(g=>g.losses>0)
   if(prep){
    if(t>=1600)post('reserve',road?2:bank,3)
    if(t>=2040&&t<2940)post('relay',bank,1,tech)
    if(t>=2100&&t<=2999){
     const team=can('register',0,bank)
     if(team){
      const ids=team.ids.filter(id=>own.some(u=>u.id===id&&infantry(u)))
      if(ids.length)claim(team,ids.slice(0,c.groups.length?2:1))
     }
     if(!c.relay&&t>2600){
      const a=can('relay'),id=a?.ids.find(id=>own.some(u=>u.id===id&&tech(u)))
      if(id)claim(a,[id])
     }
    }
   }else{
    if((!road||lost)&&t<=4500){
     // Try for a scout loss beyond the bridge only after sealing the list.
     if(!road&&t<3490){
      const patrol=own.filter(e=>unclaimed(e)&&c.groups.some(g=>g.ids.includes(e.id)))
      const toward=marks[1-bank]
      send(toward,patrol,'attackMove')
      for(const e of patrol)busy.add(e.id)
     }
     post('reserve',bank,2)
     if(!v.job&&!c.armed&&t>=3670)post('relay',bank,1,tech)
     if(lost&&t>=4200&&t<=4320&&!c.armed&&!v.job){
      const a=can('call',0,4)||can('call',0,bank)||can('call')
      // Yield a call if another commander can complete theirs first.
      if(a&&(!c.calls.length||t>=4290))claim(a)
     }
    }
    // A bank crew on the north side can try one interception. The bridge
    // patrol and landing are already staffed. Keep the same Core reserve
    // as the home guard below and leave a hot perimeter to local defence.
    if(s.series>=5&&!road&&t<4140&&!v.score.some(Boolean)){
     const home=own.find(e=>e.type==='core'),north=marks[3]
     const local=u=>inside(u,home,14)
     const armed=u=>D[u.type].speed&&D[u.type].damage&&D[u.type].domain!=='sea'
     if(home&&home.y<marks[2].y&&!sight.some(e=>armed(e)&&local(e))){
      // Allow four ticks per tile to form up before the 05:30 departure.
      if(!m.intercept&&t<3300&&t+4*Math.sqrt(d2(home,north))>=3300){
       const army=own.filter(armed)
       const free=army.filter(u=>unclaimed(u)&&u.order!=='load'&&u.id!==c.relay)
       const spare=free.filter(u=>!u.target&&!D[u.type].capacity).sort((a,b)=>d2(a,north)-d2(b,north)||a.id-b.id)
       const troops=spare.filter(escort).slice(0,3)
       const wing=spare.filter(u=>D[u.type].domain==='air').slice(0,3)
       const team=troops.concat(wing)
       if(troops.length===3&&wing.length>=2&&free.filter(local).length-team.filter(local).length>=Math.ceil(.48*army.length)){
        m.intercept=team.map(e=>e.id)
        send(north,team)
       }
      }
      if(m.intercept){
       // No replacements. Only a sighted workshop near the exit warrants
       // leaving the post, and only the surviving ground crew can follow.
       const team=own.filter(u=>m.intercept.includes(u.id)&&unclaimed(u))
       for(const u of team)busy.add(u.id)
       const a=cargo&&inside(cargo,north,7)&&can('escort')
       if(a){
        const ids=a.ids.filter(id=>team.some(e=>e.id===id))
        if(ids.length)claim(a,ids.slice(0,a.max))
       }
      }
     }
    }
    if(road||t>=4500||!lost&&t>=3700){
      guardCargo(road?3:2)
      if(!cargo||!own.some(e=>e.order==='escort'))post('fork',2,road?3:2)
      if(road||t>=5300)post('north',3,2)
    }
   }
   break
  }
  case 1:
   guardCargo(2)
   post('canal',p===1?2:0,2)
   if(!cargo||cargo.p!==p)claim(can('glider',f===0?3:2))
   if(t>=2800)post('quay',1,1)
   // A trailing crew can scout the public bend even when the barge is
   // out of sight. Keep one armed aircraft there and let it engage.
   if(s.series>=5&&v.score[p]<Math.max(...v.score)){
    const bend=v.route[1]
    const wing=own.filter(u=>unclaimed(u)&&D[u.type].damage&&D[u.type].domain==='air')
    const scout=wing.sort((a,b)=>d2(a,bend)-d2(b,bend))[0]
    if(scout){
     busy.add(scout.id)
     if(!scout.target&&!inside(scout,bend,3))send(bend,[scout],'attackMove')
    }
   }
   break
  case 2:
   if(!c.pad)post('camp',0,2)
   else if(c.pad==='guard')for(const id of m.posts.camp||[])busy.add(id)
   if(t>3100&&(shift+p)%3===2&&!c.pad)post('block',2,1)
   if(!c.coverUntil&&!c.sweepUntil&&t<2610)claim(can(f===0?'sweep':'cover'))
   else if(!c.pad)claim(can(f===2?'reserve':'guardPad'))
   break
  case 3:
   guardCargo(3)
   post('shed',0,1,tech)
   if(t>=2270)post('crew',0,2)
   if(p===1&&t>2400)post('guns',4)
   if(c.permit==='refused')claim(can('detour'))
   else if(t>=2200&&!c.storm)claim(can('crane'))
   if(!sent.some(o=>o.cmd==='mission')&&f===2&&cargo&&cargo.p!==p)claim(can('tug'))
   break
  case 4:{
   const preferred=1+(p+shift)%2,actual=c.direction===1?2:1
   if(s.series>=8&&t>=2700&&!v.job&&!can('reverse')){
    // Keep the best available local section for the public receipt first.
    post('receive',actual,3)
    post('brake',0)
   }else{
    post('brake',0)
    post('receive',preferred,3)
   }
   if(t>2800&&(c.direction===1)!==!!((p+shift)%2))claim(can('reverse'))
   break
  }
  case 5:
   guardCargo(3)
   post('mirror',0)
   post('service',f===2?2:1,2)
   if(cargo&&t>=2700)claim(can('mirror',cargo.x<40?1:2))
   break
  case 6:
   guardCargo(2)
   if(!c.raised)post('lane',c.returnTrip?4:3,1,landing)
   if(c.raised&&c.returnTrip)post('ramp',1,2)
   post('winch',0,c.raised&&!c.returnTrip?3:1)
   if(t>2350&&(!cargo||cargo.p!==p)&&!c.switchAt){
    if(!c.raised&&(p+shift)%3===0)claim(can('raise'))
    if(c.raised&&(p+shift)%3===1)claim(can('lower'))
   }
   break
  case 7:{
   const transmitter=can('transmit')
   const ship=own.find(e=>e.id===c.log)
   if(ship){
    busy.add(ship.id)
    if(!c.listen){
     if(!landing(ship)||f!==2||ship.hp<ship.maxHp*.5)claim(transmitter)
     else send(field.starts[p],[ship])
    }else if(!v.job){
     // A Landing Craft can cross dry ground. First sail out, then a
     // nearby Dock, including a forward one, can shorten the trip.
     const home=field.starts[p]
     const ports=own.filter(e=>e.type==='dock'&&e.build===1&&(c.cleared||!inside(e,marks[0],c.listen+4)))
     const port=ports.reduce((best,u)=>d2(ship,u)<d2(ship,best)?u:best,home)
     // Don't keep ordering a launch into a blocked port. Give it 25s
     // to deliver, then stop on water to radio the strip instead.
     if(!landing(ship)||ship.hp<ship.maxHp*.5||t>=c.reload-200||t>=v.end-65){
      if(!claim(transmitter)){
       if(!waterAt(field,ship.x,ship.y))send(marks[0],[ship])
       else if(ship.order!=='guard')sent.push({cmd:'stop',ids:[ship.id]})
      }
     }else send(port,[ship])
    }
   }else if(t>=1600&&!(c.listen&&claim(can('log'))))post('boat',0,1,boatSide)
   if(t>2150)post('screen',0,2,e=>D[e.type].domain==='air'&&!!D[e.type].damage)
   if(!ship&&!c.listen)claim(can('log'))
   break
  }
  case 8:
   guardCargo(1)
   if(!own.some(e=>e.order==='escort'))post('boat',3,1,boatSide)
   if(!c.linked){
    post('south',0);post('north',1)
    if(t>2400)claim(can('link'))
   }else if(cargo&&cargo.p!==p&&f===2)claim(can('sail'))
   break
  case 9:{
   if(!(s.series>=5)){
    guardCargo(2)
    post('heat',0,2)
    if(f===1&&t>=2870)claim(can('heat'))
    else if(cargo)claim(can('tow'))
    break
   }
   // Spare a keeper before the first storm. Once the tractor arrives a
   // hitch takes a stationary crew, never a fighter just sent to follow.
   const hitch=cargo&&can('tow')
   const work=hitch||!cargo&&f===1&&(s.series>=7?t>=2860&&t<2970:t>=2600&&t<2820)&&can('heat')
   if(work){
    const available=own.filter(u=>unclaimed(u)&&work.ids.includes(u.id))
    const hand=available.find(tech)||available[0]
    if(hand&&(hitch||own.some(u=>u!==hand&&escort(u)&&inside(u,marks[0],6))))claim(work,[hand.id])
   }
   guardCargo(2)
   post('heat',0,2)
   if(own.some(u=>tech(u)&&unclaimed(u)))post('mechanic',0,1,tech)
   break
  }
  }
  report()
 }
 // A real hostile mark overrides a patrol. A job is bought with time and
 // remains interruptible, including when a bot changes its mind to dodge.
 if(v.theatre>=0){
   // Keep the first surveying party forward until a local order arrives.
   if(t<(v.theatre===0?1650:600))for(const u of own)if(u.patrol)busy.add(u.id)
   // Replace a sunk launch at a real Dock. Normal cost, slots, power and
   // production time apply. The same slot cannot be bought twice.
   if([1,6,7,8].includes(v.theatre)&&pl.money>=D.landing.cost&&pl.units+pl.queued<pl.cap&&
     !own.some(u=>u.type==='landing'||u.queue.includes('landing'))){
    const dock=own.find(u=>u.type==='dock'&&u.build===1&&!u.queue.length)
    if(dock)sent.unshift({cmd:'train',type:'landing',id:dock.id})
   }
 }
 const incoming=new Set()
 for(const shell of field.salvos)if(shell.p!==p)for(const e of own)if(inside(e,shell,2.5))incoming.add(e.id)
 // Without a home guard the broad survey can draw nearly every unit
 // into the first fight. Keep the same defenders through the opening
 // departures, then release more of them for a full assault.
 if(v.format==='expedition'&&t>=2550){
   const core=own.find(e=>e.type==='core')
   if(core){
     const force=own.filter(e=>D[e.type].damage&&D[e.type].speed&&D[e.type].domain!=='sea')
     const local=force.filter(e=>unclaimed(e)&&e.order!=='load'&&inside(e,core,14))
     const priority=u=>u.post?.target===core.id?2:D[u.type].aa?1:0
     local.sort((a,b)=>priority(b)-priority(a)||d2(a,core)-d2(b,core))
     const count=Math.ceil((t<4950 ? .48 : .26)*force.length)
     const ids=[]
     for(const u of local.slice(0,count)){
       busy.add(u.id)
       if(u.post?.target!==core.id&&!u.target&&!incoming.has(u.id))ids.push(u.id)
     }
     if(ids.length)sent.push({cmd:'defend',target:core.id,x:core.x,y:core.y,ids})
   }
 }
 const out=native.flatMap(o=>{
   if(o.cmd==='operate'&&busy.has(o.unit)||o.cmd==='salvo'&&busy.has(o.id))return []
   if(!o.ids)return [o]
   const ids=o.ids.filter(id=>!busy.has(id)||incoming.has(id))
   return ids.length?[{...o,ids}]:[]
 })
 return [...sent,...out].slice(0,12)
}
