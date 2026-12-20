// The register names physical members. Captures void tickets permanently.
// Ships and APCs carry the original soldier objects when they embark.
import {D,visible,detected,setOrder} from './sim.js'
import {terrainAt,waterAt} from './world.js'
import {d2,xy,inside,worker,escort,alive,ground,findUnit,chart,notes,signal,broadcast,
 finding,award,action,stationed,closest,valid,release,cancel,convoy,travelLine,custody,holder,seconds,clock} from './campaign-common.js'

const W=0,E=1,FORK=2,NORTH=3,SPAN=4
const banks=[W,E]
const bank=i=>i===W?'West':'East'
const member=(s,p,e)=>worker(e)&&e.p===p&&e.id!==s.chronicle[p].id&&inside(e,chart(s).basin)&&!waterAt(s,e.x,e.y)
const losses=g=>g.members.filter(u=>u.lost&&!u.void)
const slots=pl=>Math.max(0,pl.cap-pl.units-pl.queued)
const here=(s,p,b)=>s.entities.some(e=>escort(e)&&e.p===p&&inside(e,chart(s).landmarks[b])&&!waterAt(s,e.x,e.y))
const bay=(s,b,i)=>({x:chart(s).landmarks[b].x,y:chart(s).bays[i]})

export function riverActions(s,p,out){
 const t=s.tick,m=s.campaign,h=notes(s,p),marks=chart(s).landmarks
 if(t<3000){
  const taken=new Set([h.relay,...h.groups.flatMap(g=>g.members.map(u=>u.id))])
  const free=s.entities.filter(e=>member(s,p,e)&&!taken.has(e.id))
  if(h.groups.length<2)for(const b of banks){
   out.push(action('register','Register '+bank(b),'Up to three. Stay within 16 tiles of the bridge until 05:00.',b,closest(free,marks[b]),
    {max:3,reason:free.length?'':'Bring troops into the basin · no officers, carriers or miners'}))
  }
  if(!h.relay)out.push(action('relay','Name a relay','Keep one unlisted fighter or Engineer on dry ground within 16 tiles of the span. It can call here but cannot return.',SPAN,free,
   {reason:free.length?'':'Bring one unlisted troop onto dry ground within 16 tiles of the bridge'}))
  if(h.relay||h.groups.length)out.push(action('clear','Clear register','Remove both lists and your relay. Enrol again before 05:00.',SPAN))
 }else if(!m.armed&&t<=4320&&!h.job){
  for(const b of banks){
   const crew=s.entities.filter(e=>e.p===p&&worker(e)&&stationed(e)&&inside(e,marks[b])&&!waterAt(s,e.x,e.y)&&s.players[p].tech.field?.unit!==e.id)
   out.push(action('call','Call at '+bank(b),'Hold still and avoid all hits for eight seconds. Both banks can benefit.',b,closest(crew,marks[b]),
    {duration:80,reason:t<4200?'Opens 07:00':crew.length?'':'Stop a ground fighter or Engineer at '+bank(b)}))
  }
  const relay=findUnit(s,h.relay)
  if(relay&&member(s,p,relay))out.push(action('call','Call by relay','One uninterrupted call serves both banks.',SPAN,[relay],
   {duration:80,reason:t<4200?'Opens 07:00':!stationed(relay)||s.players[p].tech.field?.unit===relay.id?'Stop your relay':''}))
 }
}
export function nominate(s,p,a,ids){
 const h=notes(s,p)
 if(a.action==='register'){
   h.groups.push({site:a.site,members:ids.map(id=>({id,type:findUnit(s,id).type}))})
   signal(s,p,'order',bank(a.site)+' · '+ids.length+' enrolled',a.site)
 }else if(a.action==='relay'){h.relay=ids[0];signal(s,p,'order','Reserve relay named',SPAN)}
 else if(a.action==='clear'){h.groups=[];h.relay=0;signal(s,p,'order','Register cleared',SPAN)}
 else if(a.action==='call')broadcast(s,'call','Seat '+(p+1)+' calling · '+chart(s).landmarks[a.site].name,a.site)
}
function seal(s){
 for(let p=0;p<3;p++){
  const c=notes(s,p)
  for(const g of c.groups)g.members=g.members.filter(u=>member(s,p,findUnit(s,u.id)))
  c.groups=c.groups.filter(g=>g.members.length)
  if(c.relay&&!member(s,p,findUnit(s,c.relay)))c.relay=0
  signal(s,p,'order','Register sealed · '+c.groups.reduce((n,g)=>n+g.members.length,0)+' troops'+(c.relay?' and a relay':''),SPAN)
 }
}
export function ticket(s,e,captured=false){
 if(s.campaign?.theatre!==0||s.tick>=4501||e.p<0)return
 const h=notes(s,e.p)
 if(h.relay===e.id)h.relay=0
 for(const g of h.groups)for(const u of g.members){
  if(u.id!==e.id&&!e.passengers?.some(v=>v.p===e.p&&v.id===u.id))continue
  if(captured||s.tick<=3000)u.void=true
  else if(!u.void)u.lost=true
 }
 if(s.tick<3000){
   for(const g of h.groups)g.members=g.members.filter(u=>!u.void)
   h.groups=h.groups.filter(g=>g.members.length)
 }
}

// A whole group's casualties must fit in the *same* bay. Nothing falls
// back to an arbitrary spawn outside this landing. Preview uses only
// detected obstructions and always warns of unseen interference.
function positions(s,p,b,i,dead,preview){
 const mark=bay(s,b,i)
 const places=[]
 for(const [k,u] of dead.entries()){
  const at={x:mark.x+1.86*(k-(dead.length-1)*.5),y:mark.y}
  const r=D[u.type].r
  if(terrainAt(s,at.x,at.y)!==0||s.rocks.some(o=>inside(o,at,o.r+r+.05)))return
  if(s.entities.some(e=>e.hp>0&&!e.embarked&&D[e.type].domain!=='air'&&
    inside(e,at,D[e.type].r+r+.05)&&(!preview||detected(s,p,e))))return
  places.push({...at,type:u.type})
 }
 return places
}
function recover(s,spawn){
 const m=s.campaign
 m.pulse=true
 broadcast(s,'pulse',m.armed?'Both banks open · pulse received':'No completed call · no recovery',SPAN)
 const free=s.players.map(slots),claimed=[0,0,0],bays=[[false,false],[false,false]],plan=[]
 const statuses=[[],[],[]]
 const prepared=m.crews.map((h,p)=>h.groups.map(g=>{
  const dead=losses(g)
  const reason=!m.armed?'No call':!dead.length?'No eligible losses':!here(s,p,g.site)?'No ground escort':''
  const result={g,dead,reason}
  statuses[p].push(result)
  return result
 }))
 // Each seat gets its first fitting group before any second group.
 // The publicly announced rotation only resolves simultaneous claims.
 for(let round=0;round<2;round++)for(let k=0;k<3;k++){
   const p=(s.seed%3+k)%3
   if(s.players[p].dead||claimed[p]!==round)continue
   for(const o of prepared[p]){
    if(o.resolved||o.reason)continue
    const {site}=o.g
    if(o.dead.length>free[p]){o.reason='Too few unit slots';continue}
    for(let i=0;i<2;i++){
      if(bays[site][i])continue
      const places=positions(s,p,site,i,o.dead,false)
      if(!places)continue
      claimed[p]++;free[p]-=places.length;bays[site][i]=true;o.resolved=true
      plan.push({p,site,places})
      break
    }
    if(o.resolved)break
    o.reason='Landing unavailable'
   }
 }
 m.returned=bays
 for(const {p,site,places} of plan){
   for(const u of places)spawn(s,p,u.type,u.x,u.y)
   finding(s,p,'returned','The spare coat','Huda counted the same stitched cuff twice, once on a stretcher and once at the landing. The Tokyo log lists a repair after the burial.',site)
 }
 for(let p=0;p<3;p++){
  const h=notes(s,p)
  h.receipt=statuses[p].map(o=>bank(o.g.site)+' · '+(o.resolved?o.dead.length+' returned':o.reason))
  if(!h.receipt.length)h.receipt.push('No groups on the register')
  signal(s,p,'order',h.receipt.join(' / '),SPAN)
 }
}

export function riverTick(s,spawn){
 const t=s.tick,m=s.campaign
 if(t===3000)seal(s)
 if(t===4200)broadcast(s,'warn','Call by 07:12 · guard the two landings',SPAN)
 const done=[]
 for(let p=0;p<3;p++){
   const job=notes(s,p).job
   if(job?.action!=='call')continue
   if(!valid(s,p,job)||t>4400){cancel(s,p);continue}
   if(t>=job.end)done.push(p)
 }
 if(done.length){
   m.armed=true;m.callers=done
   for(let p=0;p<3;p++)if(notes(s,p).job?.action==='call')release(s,p)
   broadcast(s,'arm','Pulse armed for 07:30 · keep berths clear',SPAN)
   for(const p of done)finding(s,p,'call','The second bell','Huda sent one request. A second bell sounded from below the lowest lamp before the radio answered.',SPAN)
 }
 if(t===4400&&!m.armed)broadcast(s,'fail','Call missed · take the road',NORTH)
 if(t===4500)recover(s,spawn)

 // Score comes from physical deliveries. Mere time in a bank earns none.
 if(t>=m.truce){
  const p=holder(s,chart(s).landmarks[NORTH])
  if(p>=0)m.hold[p]++
 }
 if([3300,4200,5400,6600].includes(t)&&!m.cargo){
   convoy(s,'workshop')
   broadcast(s,'warn','Huda needs an escort at the fork',FORK)
 }
 const a=m.cargo
 if(a){
   if(custody(s,a,4.5)&&travelLine(a,.086)){
     award(s,a.p,1,'Workshop delivered',NORTH)
     finding(s,a.p,'road','Transport No. 6','A warehouse ledger lists two hulls under one serial. Huda remembers escorting the vessel north. Nao keeps the other copy at sea.',NORTH)
     m.cargo=null
   }else if(a.hp<=0||t-a.born>=840){
     broadcast(s,'fail',a.hp<=0?'Crossfire wrecked the workshop':'Huda called the driver back',FORK)
     m.cargo=null
   }
 }
}

export function riverView(s,p,v){
 const t=s.tick,m=s.campaign,h=notes(s,p)
 const calls=m.crews.flatMap(({job},i)=>job?.action==='call'?[{p:i,site:job.site,start:job.start,end:job.end}]:[])
 const phase=m.pulse?'pulse':m.armed?'armed':calls.length?'calling':t>=4400?'missed':t<3000?'register':'sealed'
 Object.assign(v.state,{phase,calls,armed:!!m.armed,pulse:!!m.pulse,hold:m.hold.slice(),relay:h.relay,
   groups:h.groups.map(g=>({site:g.site,ids:g.members.map(u=>u.id),losses:losses(g).length})),priority:s.seed%3})
 for(const b of banks)v.landmarks[b].bays=[0,1].map(i=>{
  const at=bay(s,b,i)
  const seen=visible(s,p,at.x,at.y)
  return {...at,recovered:seen?!!m.returned?.[b][i]:null}
 })
 // The register is private. A commander may be on the road with a
 // ticket, or at the bank with none. Only our orders and projected
 // cargo tell us who is already escorting the workshop.
 const lost=m.pulse?[]:v.state.groups.filter(g=>g.losses)
 const recovery=lost[0]
 const load=v.cargo[0],onRoad=load&&(load.p===p||s.entities.some(e=>e.p===p&&e.order==='escort'))
 v.focus=recovery?.site??h.groups[0]?.site??(s.starts[p].x>40?E:W)
 const n=h.groups.length,rival='One call opens both banks. A rival with an escort may return too.'
 if(t<3000){
   v.headline=n===2?'Keep both groups in the basin':'Register at a landing'
   v.detail='Bring fighters within 16 tiles of the span before 05:00. Only later losses can return.'
   v.due=3000
 }else if(h.job?.action==='call'){
   v.headline='Protect the caller'
   v.detail='Hold position · '+seconds(h.job.end-t)+' left. Both banks can benefit.'
   v.due=h.job.end;v.focus=h.job.site
 }else if(recovery&&m.armed){
   const need=lost.reduce((total,g)=>total+g.losses,0)-slots(s.players[p])
   const posts=lost.some(g=>g.site!==v.focus)?'both banks':bank(v.focus)+' landing'
   v.headline=need>0?'Free '+need+' more slot'+(need===1?'':'s'):'Guard '+posts
   v.detail='Pulse armed. Keep a ground escort at '+posts+' and leave berths clear. Queued units take slots too.'
   v.due=4500
 }else if(recovery&&!onRoad&&calls.length){
   v.headline='Call in progress'
   v.detail='A rival is calling. Let it finish for a chance to recover your losses or interrupt the caller.'
   v.due=Math.min(...calls.map(z=>z.end))
 }else if(recovery&&!onRoad&&t<4200){
   v.headline='Post a caller'
   v.detail='Stop a fighter or Engineer at either landing. Call from 07:00 to 07:12 or take the road.'
   v.due=4200
 }else if(recovery&&!onRoad&&t<4320){
   const ready=v.actions.some(a=>a.action==='call'&&!a.reason)
   const interrupted=v.signals.some(z=>t-z.tick<30&&z.type==='fail'&&z.text.startsWith('Call interrupted'))
   v.headline=interrupted?'Call interrupted':ready?'Start an 8s call':'Post a caller'
   v.detail=(ready?'':'Stop a fighter or Engineer at a landing. ')+(interrupted?'Retry':'Order must arrive')+' by 07:12. Movement or damage breaks the call.'
   v.due=4320
 }else{
   // Departures, deliveries and recalls are public. A route marker never
   // follows a hidden workshop or identifies an unseen escort.
   const next=[3300,4200,5400,6600].find(n=>t<n)
   v.headline=load?load.p===p?'Escort Huda north':'Escort the workshop':
    m.cargo?'Scout the north road':next?'Meet Huda at the fork':'Hold the north exit'
   v.due=m.cargo?Math.min(m.end,m.cargo.born+840):next||m.end
   v.detail=load?'Stay within 4½ tiles. Three seconds alone takes custody. Crossfire ruins the load.':
    m.cargo?'Workshop out of sight. Scout the road from the fork to the north exit.':
    next?'Send ground fighters to the fork for the next workshop.':'Time alone at the north exit breaks a tie.'
   v.focus=load?.p===p||!m.cargo&&!next?NORTH:FORK
   if(recovery&&t<4320&&!calls.length)v.detail+=' You can also call by 07:12.'
 }
 if(m.practice){
   v.forecast.push('Exercise · both banks lost one Skimmer. Each has a Guard. The third seat can escort the workshop north.')
   if(m.pulse)v.forecast.push(...m.crews.slice(0,2).flatMap(z=>z.receipt))
 }
 if(m.pulse){if(!m.practice)v.forecast.push(...h.receipt)}
 else{
  if(t>=3000&&!n)v.forecast.push('Your 05:00 register was empty. No troops can return for you.'+
   (t<4320&&!m.armed?' A call by 07:12 can still help a rival.':''))
  for(const g of h.groups){
    const dead=losses(g),ids=g.members.map(u=>D[u.type].name+' '+u.id+(u.void?' out':u.lost?' lost':'')).join(', ')
    let status=''
    if(t>=3000){
      const all=[0,1].every(i=>visible(s,p,...Object.values(bay(s,g.site,i))))
      status=!dead.length?'no losses':!here(s,p,g.site)?'needs escort':slots(s.players[p])<dead.length?'needs slots':
        !all?'berths unseen':[0,1].some(i=>positions(s,p,g.site,i,dead,true))?'may fit':'no visible opening'
    }
    v.forecast.push(bank(g.site)+' · '+ids+(status?' · '+status:''))
  }
  if(h.relay)v.forecast.push('Relay '+h.relay+' · reserve caller')
  if(m.armed)v.forecast.push('Pulse armed for 07:30. Keep the berths clear.')
  else if(t<4320||calls.length)v.forecast.push(rival)
  if(n)v.forecast.push(slots(s.players[p])+' free slots · unseen traffic may block. Two bays per landing. First groups before seconds, starting seat '+(1+s.seed%3)+'.')
 }
 if(t>=m.truce)v.forecast.push('North hold · '+m.hold.map(n=>clock(n)).join(' / '))
 if(t<4500)v.forecast.push('Workshop from the fork at 05:30, 07:00, 09:00 and 11:00.')
}

// A deterministic, unranked position. It uses the same command validator,
// interruptions, berth solver and AI as a live pulse. No phantom claims.
export function prepareRehearsal(s,spawn){
 s.tick=4140
 const m=s.campaign
 m.practice=true
 for(let p=0;p<3;p++){
   // Keep starting patrols behind their own Cores. A home Skimmer used
   // to intercept the third escort before the exercise had even opened.
   for(const e of s.entities)if(e.p===p&&escort(e)){
     const home=s.starts[p]
     e.x=2*home.x-e.x;e.y=2*home.y-e.y;setOrder(e,'guard')
   }
   const at=[[34,41],[46,41],[32.8,31.8]][p]
   const crew=spawn(s,p,'engineer',...at)
   const guard=spawn(s,p,'guard',p===0?35.5:p===1?44.5:31,at[1])
   setOrder(guard,'guard');guard.hold86=true
   if(p<2){
    const lost=spawn(s,p,'buggy',at[0],at[1]+1)
    notes(s,p).groups=[{site:p,members:[{id:lost.id,type:lost.type}]}]
    ticket(s,lost)
    s.entities.pop();s.players[p].losses++
   }
   crew.hold86=true
   s.players[p].tech.eyes.push({x:40,y:37,r:15},{x:31,y:23,r:11})
 }
}
