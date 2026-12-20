import {fieldBook57} from './fieldnotes57.js'
// Local military history. During play the panel projects one seat only.
// A campaign entry contains no player-entered names, room credentials or orders tape.
import {pending55} from './site-view55.js'
import {formationView,snapshots} from './formation-history.js'
import {THEATRES} from './campaign-data.js'
import {D,MAPS,FACTIONS} from './sim.js'
import {callSign86,decisions86,memory86} from './legacy86.js'
import {protection,personal55,protectionStory,fieldStory55,recentLoss55} from './story55.js'
import {stress86} from './cover86.js'
import {worldSize} from './world.js'
import {btn,esc,mark,icon,time,col} from './ui.js'
const roles=['','Lieutenant','Captain','Major','Colonel']
const rank=n=>roles[n]||roles[1]
const label=t=>D[t]?.name||'Unit'
const cmds={move:'Move',attackMove:'Advance',attack:'Attack',guard:'Stand guard',defend:'Guard',harvest:'Mine',garrison:'Garrison',capture:'Capture',load:'Embark',unload:'Disembark',salvo:'Artillery',fortify:'Fortify',repair:'Repair',stop:'Halt',train:'Reinforce',research:'Research',build:'Construction',rally:'Rally'}
const actions={
  fallen:'Officer down · drone dispatched',
  recovered:'Recording secured · drone heading home',
  archived:'Recording delivered to the Core',
  reconstruction:'Reconstruction started at the archive',
  restored:'Returned to duty',
  lost:'Recording lost · no further recovery',
  evade:'Tried to dodge incoming fire',
  shelter:'Took shelter on guard duty',
  withdraw:'Fell back under pressure',
  stalled:'Route interrupted',
  regroup:'Started regrouping',
  cover:'Started moving to cover',
  screen:'Turned to shield the line',
  rejoin:'Turned to rejoin the squad',
  rescue:'Volunteered for drone duty',
  screened:'On station when the copy finished',
  stoodDown:'Stood down from drone duty',
  rescueFailed:'Rescue attempt ended',
  commissioned:'Took command in the field'
}
const radio={
  cover:'Seeking cover',screen:'Screening',rejoin:'Rejoining',rescue:'Drone duty',
  screened:'Copy complete',stoodDown:'Stood down',rescueFailed:'Attempt ended',
  shelter:'Taking shelter',withdraw:'Falling back',evade:'Dodging fire',regroup:'Regrouping'
}
const earlier={
  cover:'Sought cover',screen:'Moved to shield',rejoin:'Turned to rejoin',rescue:'Volunteered',
  shelter:'Sought shelter',withdraw:'Began retreat',evade:'Broke formation',regroup:'Began regrouping'
}
const urgent=new Set(['evade','withdraw','rescueFailed'])
const duty=new Set(['rescue','screened','stoodDown','rescueFailed'])
const phase={active:'On duty',rescue:'Recovery',archived:'At the Core',reconstruction:'Restoring',lost:'Lost'}
const keyEvents=new Set(['commissioned','promotion','fallen','recovered','archived','reconstruction','restored','lost'])
function caption(e){
  if(e.account)return e.account
  if(e.kind==='dispatch')return e.note
  if(e.kind==='shelter'&&e.role==='watch')return e.count+' in cover · '+e.outside+' on watch'
  if(e.kind==='promotion')return 'Promoted to '+rank(e.rank)
  if(e.kind==='order'){
    const detail=['train','build'].includes(e.cmd)&&e.unit?' · '+label(e.unit):e.count>1?' · '+e.count+' units':''
    return (e.role==='waypoint'?'Waypoint':cmds[e.cmd]||'Field order')+detail
  }
  if(e.kind==='withdraw')return e.actor&&e.count===1?'Started falling back':(e.count>1?e.count+' units':'One unit')+' began falling back'
  if(e.kind==='stalled')return 'Route interrupted · '+(e.count||1)+(e.count===1?' unit':' units')
  if(e.kind==='lost')return 'Recording lost'+(e.role?' · '+e.role:'')
  if(e.kind==='loss')return label(e.unit)+(e.role==='captured'?' captured':' lost')
  if(e.kind==='kill')return 'Officer scored a kill'
  return actions[e.kind]||'Field report'
}

const elapsed=t=>t<600?t/10+'s':Math.floor(t/600)+'m '+Math.floor(t%600/10)+'s'
function lossAccount(e,name,back){
  if(e.role==='second loss'){
    const after=back&&back.tick<e.tick?' '+elapsed(e.tick-back.tick)+' after returning':''
    return name+' fell again'+after+' · no second recording'
  }
  if(e.role==='Core lost')return 'Core destroyed · contact with '+name+' ended'
  if(e.role==='captured')return name+' was captured'
  if(e.role==='Recording expired')return name+'’s recording expired before the copy finished'
  return 'Recording lost'+(e.role?' · '+e.role:'')
}

function officerStory(r){
  const main=[]
  let back
  for(const e of r.history){
    if(!keyEvents.has(e.kind))continue
    if(e.kind==='restored')back=e
    if(e.kind==='lost'){
      // A second fall or simultaneous Core destruction ends the signal
      // immediately. There is no outbound drone to show in that frame.
      const previous=main.at(-1)
      if(previous?.kind==='fallen'&&previous.tick===e.tick)main.pop()
      main.push({...e,account:lossAccount(e,r.name,back)})
      continue
    }
    const a=protection(e)
    if(a){
      // The original entry remains the secured copy. Rewind to the
      // contributor's first protected tick. Frame both on small screens
      // while retaining the actual pickup sector printed beside the story.
      // On the smallest phones leave 16px for the right-side camera keys.
      const inset=globalThis.innerWidth<=345?1/3:0
      const focus=a.unitX==null?a:{x:(a.x+a.unitX)/2+inset,y:(a.y+a.unitY)/2}
      main.push({...e,tick:a.at,x:a.x,y:a.y,focus,actor:a.actor,unit:a.unit,
        account:'Shielded '+r.name+'’s recording for '+elapsed(a.ticks),
        why:'Copy secured at '+time(e.tick)})
      continue
    }
    main.push(e.kind==='fallen'?{...e,account:r.name+' fell · drone dispatched'}:
      e.kind==='restored'?{...e,account:r.name+(e.role==='Home guard'?' returned on home guard':' returned to duty')}:e)
  }
  return main
}

// Keep one pending call per category. The commander can hear a withdrawal
// and a dodge from the same volley without a wall of competing messages.
function callState(b,e){
  const u=(b.known??b.s.entities).find(v=>v.id===e.id&&v.p===b.p&&v.hp>0&&!v.embarked&&!v.memory)
  if(!u)return 'absent'
  const a=u.action86
  if(a&&a.until>=b.s.tick){
    if(a.kind!==e.kind)return 'changed'
    if(a.since===e.tick||e.kind==='rescue')return 'current'
  }
  if(e.kind==='rescue'&&b.s.chronicle[b.p].screen86?.id===e.id)return 'current'
  if(e.kind==='shelter'&&u.order==='garrison')return 'current'
  return 'earlier'
}
function enqueue(b,e){
  const board=b.radio86??={pending:[],heard:{}}
  if(duty.has(e.kind))board.pending=board.pending.filter(a=>a.id!==e.id||!duty.has(a.kind))
  if(board.heard[e.kind]>b.t)return
  const prior=board.pending.findIndex(a=>a.kind===e.kind)
  if(prior>=0){
    if(b.practice?.rear&&callState(b,board.pending[prior])!=='current'&&callState(b,e)==='current')
      board.pending[prior]={...e,expires:b.t+14}
    return
  }
  if(board.pending.length>=8)board.pending.shift()
  board.pending.push({...e,expires:b.t+14})
}
export function radio86(b){
  const queue=b.radio86
  if(!queue?.pending.length||b.review||b.practice&&!b.practice.rear||b.me.dead||b.cameraMode||b.alerts.length)return
  if(b.practice?.rear&&(b.blocked||b.practice.score))return
  while(queue.pending.length){
    const live=b.practice?.rear?queue.pending.findIndex(v=>callState(b,v)==='current'):-1
    const e=queue.pending.splice(Math.max(0,live),1)[0]
    if(e.expires<b.t)continue
    const state=callState(b,e)
    if(b.practice?.rear&&(state==='absent'||state==='changed'))continue
    const who=e.actor||label(e.unit),place=where(e,worldSize(b.s.map))
    const message=state==='current'?radio[e.kind]:earlier[e.kind]||radio[e.kind]
    const text=[who,message,place].filter(Boolean).join(' · ')
    const warning=urgent.has(e.kind)
    queue.heard[e.kind]=b.t+(duty.has(e.kind)?3:12)
    b.notify(text,warning?'#ffca8b':b.color,2.1)
    if(b.practice?.rear&&e.actor){
      const calls=b.practice.calls??=[]
      if(!calls.some(v=>v.id===e.id))b.caller86={id:e.id,actor:e.actor,text,until:b.t+2,color:warning?'#ffca8b':b.color}
      calls.push({tick:e.tick,id:e.id,kind:e.kind,place})
    }
    return {text,warning}
  }
}
export function posture86(s,e){
  const h=s.chronicle[e.p],a=e.action86?.until>=s.tick&&e.action86
  const actor=s.initiative>=4&&(e.id===h.id||e.served86===e.p)?callSign86(h,e.id):''
  const blast=e.blast58?.until>s.tick&&e.blast58
  const hit=e.cover86?.until>s.tick?e.cover86:null
  const shield=hit?'Shielded by '+hit.kind+' · '+Math.round(100*(1-hit.scale))+'% less damage on impact':''
  const pressure=stress86(s,e)>=.58?'Suppressed':''
  const watch=e.homeUntil>s.tick?'Home guard · '+Math.ceil((e.homeUntil-s.tick)/10)+'s':''
  const action=a&&(a.watch58===e.id?(a.kind==='withdraw'?'Holding off pursuit':'Firing before moving'):a.watch58?'Covering fire':a.arrived&&a.kind==='cover'?'In cover':radio[a.kind])
  const status=action||pressure||watch||(blast?'Blast shielded':hit?'Hit softened':e.role86||'')
  return {actor,status,detail:[actor,action,a?.why,pressure,watch,shield,blast&&'Fragments blocked · '+Math.round((1-blast.scale)*100)+'% less splash damage'].filter(Boolean).join(' · ')}
}
export function unitStory(b,ev){
  if(ev.p!==b.p||b.review||b.me.dead||!b.s.legacy86)return false
  if(b.practice&&(!b.practice.rear||!decisions86.has(ev.kind)))return false
  const lead=b.s.chronicle?.[b.p]
  if(!lead)return false
  if(ev.kind==='stalled'){
    const old=b.stranded, ids=new Set([...(old?.until>b.t?old.ids:[]),...(ev.ids||[ev.id])])
    b.stranded={ids:[...ids],until:b.t+12}
    if(b.s.series>=7){
     // Remember a friendly failure at this location, never the cause.
     // A new order replaces the route token, including a later Stop.
     const history=b.routeFailures??=new Map(),routes=old?.until>b.t?old.routes:{}
     for(const [id,q] of history)if(q.tick<b.s.tick-1800)history.delete(id)
     for(const id of ev.ids||[ev.id]){
      const u=b.s.entities.find(e=>e.p===b.p&&e.id===id)
      if(!u?.squad86)continue
      const last=history.get(id)
      const again=last&&last.route!==u.squad86&&Math.hypot(last.x-u.x,last.y-u.y)<=5
      const entry={x:u.x,y:u.y,route:u.squad86,tick:b.s.tick,again:!!again}
      history.set(id,entry);routes[id]=entry
     }
     b.stranded.routes=routes
     b.stranded.repeat=Object.values(routes).some(q=>q.again)
    }
    if(!old||old.until<=b.t||!old.repeat&&b.stranded.repeat)b.notify(b.stranded.repeat?
     'Stalled here again · Plot a detour with waypoints':'Route interrupted · Find squad or Replan', '#ffc477')
    b.nextHud=0
  }else if(keyEvents.has(ev.kind)&&ev.kind!=='commissioned'){
    if(ev.kind==='fallen'&&lead.phase==='lost')return false
    const task=b.s.initiative>=3&&ev.kind==='fallen'?'Down · protect the drone for 2s':caption(ev)
    const personal=ev.kind==='recovered'&&fieldStory55(b,ev.kind)
    const text=ev.kind==='lost'?lossAccount(ev,lead.name):
      ev.kind==='restored'&&lead.phase==='active'?lead.name+(ev.role==='Home guard'?' · Guarding home for 20s':' returned · Move behind friendly troops'):
      ev.kind==='reconstruction'&&b.s.series>=7?lead.name+' · Choose Home guard to prevent pursuit on return':personal||lead.name+' · '+task
    b.notify(text,ev.kind==='lost'||ev.kind==='fallen'?'#ffb579':b.color)
  }else if(b.s.initiative&&decisions86.has(ev.kind)){
    enqueue(b,ev)
  }else if(['shelter','withdraw','evade','regroup'].includes(ev.kind)&&!(b.storyNext>b.t)){
    b.notify(ev.role==='watch'?caption(ev):label(ev.unit)+' · '+caption(ev),b.color)
    b.storyNext=b.t+10
  }
  return false
}
// Only the camera and selection change. A rescuer is chosen and sent by
// the player. Never centre an old pickup button on a newly restored officer.
export function signal86(b,own){
 const h=b.s.chronicle?.[b.p]
 if(!h||b.review||b.me.dead||b.practice||b.cameraMode||b.s.initiative<3||!b.s.initiative)return
 if(h.phase==='rescue'&&h.drone.phase==='outbound')return {kind:'pickup',at:h}
 if(h.phase!=='active'||!h.returned||b.s.tick-h.restoredAt>=(b.s.series>=7?200:120))return
 const u=own.find(v=>v.id===h.id&&v.p===b.p&&v.hp>0&&!v.embarked&&!v.inside&&!v.carrier&&!v.garrisoned)
 if(u)return {kind:'command',at:u}
}
export function guardChoice(b){
 const h=b.s.chronicle?.[b.p]
 return !!(b.s.series>=7&&h&&!h.returned&&!b.practice&&!b.review&&!b.me?.dead&&b.s.winner===null&&
  (h.phase==='archived'||h.phase==='reconstruction'))
}
export function fieldButtons(b,quick){
  const c=b.s.chronicle?.[b.p]
  if(!c||!b.s.legacy86||b.practice)return ''
  const alert=b.stranded?.until>b.t
  const pickup=b.s.initiative>=3&&c.phase==='rescue'&&c.drone.phase==='outbound'
  const guard=guardChoice(b)?`<button class="officer86 guard56" data-c="homeGuard:${c.homeGuard?'off':'on'}" aria-pressed="${!!c.homeGuard}" aria-label="Home guard for ${esc(c.name)} · On return, fire without pursuing for 20 seconds. A direct order ends guard." title="On return, fire without pursuing for 20s. Give an order to leave guard.">${icon(c.homeGuard?'check':'base',15)}Home guard · ${c.homeGuard?'On':'20s'}</button>`:''
  const signal=pickup?'Rescue':c.phase==='active'?c.name:phase[c.phase]||c.name
  const clock=pickup?'<span id="rescueClock86"></span>':''
  const focus=quick?`<button class="officer86 focus86" data-c="signal:${quick.kind}" title="${pickup?'Centre on the recording and keep your selection':'Select and centre on the returning officer'}">${icon('aim',15)}${pickup?'Find signal':'Select '+esc(c.name)}${clock}</button>`:''
  const note=recentLoss55(b)
  const history=`<button class="officer86" data-a="service" aria-label="Officer record · ${esc(c.name)} · ${esc(note||signal)}" title="Officer record and field history">${icon('flag',15)}${note?esc(note):quick?'':esc(signal)+clock}</button>`
  const squad=alert?'<button class="stranded86" data-a="locateSquad">Find squad</button><button class="stranded86" data-a="replanSquad">'+(b.stranded.repeat?'Plot detour':'Replan')+'</button>':''
  return quick?focus+history+squad:guard+squad+history
}
export function selectSquad(b,replan){
  if(!b?.stranded||b.stranded.until<=b.t||b.me.dead||b.review||b.blocked)return
  const {routes,repeat}=b.stranded
 const queue=routes&&pending55(b)
 if(routes&&!queue)return b.notify('Waiting for room orders')
 const units=b.s.entities.filter(e=>b.stranded.ids.includes(e.id)&&e.p===b.p&&e.hp>0&&!e.embarked&&!e.inside&&!e.carrier&&!D[e.type].building&&
  (!routes||routes[e.id]?.route&&routes[e.id].route===e.squad86&&!e.mission&&!e.post&&!e.hold86&&
   !queue.some(c=>c.unit===e.id||c.id===e.id||c.ids?.includes(e.id))))
  if(!units.length){b.stranded=null;b.notify('Squad no longer available');return}
  b.select(units);b.focus(units[0])
  if(replan){
  b.stranded=null
  if(repeat){
   b.wayPlan=[];b.route=false;b.prevSig='';b.setMode('waypoints')
   b.notify('Plot a way around the last stop. Choose Go to move.')
  }else{b.setMode('move');b.notify('Choose a new destination')}
 }
  b.nextHud=0
}
// The marker points to the public landmark named in a dispatch. Never
// persist an actor's unseen position, incoming aim or opponent orders.
export function markDispatch(b,v){
 if(!b.tape||b.review||b.practice||v?.format!=='expedition'||!v.signals.length)return
 const tape=b.tape,last=v.signals.at(-1).id
 if(!(last>(tape.lastSignal||0)))return
 for(const e of v.signals){
  if(e.id<=(tape.lastSignal||0))continue
  const receipt=v.theatre===0&&e.type==='order'&&(e.tick===3000||e.tick===4500)
  if(!receipt&&!['score','call','arm','pulse','fail'].includes(e.type))continue
  const point=v.landmarks[e.site]
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))continue
  const title=e.text.replace(/seat ([123])\b/ig,(match,i)=>FACTIONS[b.s.players[i-1]?.faction]?.name||match)
  const row={kind:'dispatch',tick:e.tick,x:point.x,y:point.y,note:title.slice(0,98),scored:e.type==='score'}
  const list=tape.moments??=[]
  if(list.some(x=>x.tick===e.tick&&x.note===row.note))continue
  list.push(row)
  if(list.length>24){
   const i=list.findIndex(x=>!x.scored)
   list.splice(i<0?0:i,1)
  }
 }
 tape.lastSignal=last
}
const key=(map,seed,tick,context)=>[map,seed,tick,...(context?.format==='expedition'?['exp',context.theatre]:context?.format==='blitz'||context?.format==='grand'?[context.format]:[])].join('-')
export const matchesReport=(r,t)=>!!(r&&t&&r.key===key(t.opts.map,t.opts.seed,t.end,r.format?t.opts:null)&&r.p===t.p)
const reportPlace=r=>r.format==='expedition'?THEATRES[r.theatre]?.name||MAPS[r.map]?.name:MAPS[r.map]?.name
export function report86(s,p,final=false,rivals=false,tape=null){
  const c=s.chronicle?.[p]
  if(!s.legacy86||!c)return null
  const me=s.players[p],ended=final&&s.winner!==null
  const history=c.history.map(e=>{
    const {tick,kind,unit,x,y,cmd,count,rank,role,outside,actor,why,restored}=e
    const cover=protection(e)
    return {tick,kind,unit,x,y,cmd,count,rank,role,outside,...(actor?{actor}:{}),...(why?{why}:{}),
      ...(restored?{restored}:{}),...(cover?{protection:cover}:{})}
  })
  // Opposing orders are a post-battle feature. Show the orders the AI actually
  // chose, rather than inventing a motive from information it could not see.
  const opposition=[]
  if(ended)for(const [i,other] of s.players.entries()){
    if(i===p||(!other.ai&&!rivals))continue
    const log=s.chronicle[i]?.history||[]
    const moves=log.filter(e=>e.kind==='order'&&e.cmd).slice(-4)
    if(moves.length)opposition.push({faction:other.faction,moves:moves.map(({cmd,tick,x,y,count,role})=>({cmd,tick,x,y,count,role}))})
  }
  const path=s.campaign?.format
  const context=path&&path!=='standard'?{format:path,theatre:s.campaign.theatre}:{}
  if(s.initiative)context.initiative=s.initiative
  const duty=personal55(s,p,tape)
  if(duty)context.duty55=duty
  if(s.series>=8&&tape?.notes57?.length)context.notes57=tape.notes57.slice(-10)
  if(!final&&s.initiative>=3&&c.drone.phase==='outbound')context.pickup=true
  if(c.phase==='rescue'&&c.drone.phase==='inbound')context.inbound=true
  if(s.initiative>=4&&memory86(s,c))context.memory={kind:c.lesson86.kind,actor:c.lesson86.actor,left:memory86(s,c)}
  if(ended&&path==='expedition'&&tape?.moments?.length)context.moments=tape.moments.slice(-24)
  return {...context,key:key(s.map,s.seed,s.tick,s.campaign),p,map:s.map,at:s.tick,date:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),
    faction:me.faction,rank:c.rank,name:c.name,phase:c.phase,work:c.work,personal:c.kills,returned:c.returned,
    kills:me.kills,losses:me.losses,result:ended?(s.winner===p?'Victory':s.winner<0?'Stalemate':'Defeat'):me.dead?'Core lost':'In action',
    route:c.route?.slice()||[],history,opposition,frames:snapshots(s,p,tape)}
}
export function retain86(r,get,put){
  if(!r||get('fieldLog')?.off)return
  const saved=get('service86')
  const log=[r,...(Array.isArray(saved)?saved:[]).filter(a=>a.key!==r.key||a.p!==r.p)].slice(0,12)
  // Keep this subordinate to the player's actual save and replay.
  while(log.length>1&&JSON.stringify(log).length>96000)log.pop()
  while(log.length&&!put('service86',log))log.pop()
  return log.length>0
}
const where=(e,size)=>Number.isFinite(e.x)&&Number.isFinite(e.y)?String.fromCharCode(65+Math.min(7,Math.max(0,Math.floor(8*e.x/size))))+Math.min(8,Math.max(1,Math.floor(8*e.y/size)+1)):''
function routeMap(r){
  const size=worldSize(r.map),xy=n=>Math.round(12+Math.max(0,Math.min(n,size))/size*160)
  const points=r.route.filter(a=>Number.isFinite(a[1])&&Number.isFinite(a[2])).map(([,x,y])=>[xy(x),xy(y)])
  if(!points.length)return ''
  const grid=Array.from({length:9},(_,i)=>`<path d="M${12+20*i} 12v160M12 ${12+20*i}h160"/>`).join('')
  const labels=Array.from({length:8},(_,i)=>`<text x="${22+i*20}" y="9">${String.fromCharCode(65+i)}</text><text x="5" y="${25+i*20}">${i+1}</text>`).join('')
  const [x,y]=points.at(-1)
  const returned=r.history.find(e=>e.kind==='restored')
  const path=points.map(([a,b],i)=>(!i||returned&&r.route[i-1][0]<returned.tick&&r.route[i][0]>=returned.tick?'M':'L')+a+' '+b).join(' ')
  const pins=r.history.filter(e=>['fallen','promotion','restored'].includes(e.kind)&&where(e,size)).map(e=>`<path transform="translate(${xy(e.x)} ${xy(e.y)})" d="M0 -4L4 0 0 4 -4 0Z" fill="${e.kind==='fallen'?'#ff794d':'#f8d193'}"/>`).join('')
  return `<svg class="trace86" role="img" aria-label="Officer route on an eight by eight map grid. Diamonds show promotions, falls and returns." viewBox="0 0 178 178"><g stroke="#a9dfe322" fill="none">${grid}</g><g text-anchor="middle" fill="#8ba3a5" font-size="8">${labels}</g><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>${pins}<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#10181a"/></svg>`
}
const lines=(data,sz,replay)=>data.slice().reverse().map(e=>{
  const focus=e.focus||e
  const actor=e.actor?`<strong>${esc(e.actor)} · ${esc(label(e.unit))}${e.restored?' · Restored':''}</strong>`:''
  const why=e.why?`<small>${esc(e.why)}</small>`:''
  const text=`<time>${time(e.tick)}</time><span>${actor}${esc(caption(e))}${why}</span><b>${where(e,sz)}</b>`
  return replay?`<button class="row86" data-a="moment:${Math.floor(e.tick)}:${Number(focus.x)}:${Number(focus.y)}" title="Watch from five seconds before this moment">${text}${icon('play',14)}</button>`:`<div class="row86">${text}</div>`
}).join('')
export function missionMoments(r,replay){
  if(!r?.moments?.length)return ''
  return `<details class="archive86 route86"><summary>${replay?'Replay field dispatches':'Field dispatches'} · ${r.moments.length}</summary>
    ${replay?'<p class="minor">Choose a dispatch to watch the five seconds leading up to it.</p>':''}
    ${lines(r.moments,worldSize(r.map),replay)}</details>`
}
export function recordCard(r,{live=false,replay=false,status='',showMission=true}={}){
  if(!r)return ''
  const sz=worldSize(r.map)
  const field=e=>r.initiative&&decisions86.has(e.kind)
  const moves=r.history.filter(field)
  const decisions=r.history.filter(e=>!keyEvents.has(e.kind)&&!field(e))
  const main=officerStory(r)
  const ended=r.phase==='lost',reason=main.findLast(e=>e.kind==='lost')?.role
  const state=ended?(reason==='second loss'?'Fell after returning':reason==='Core lost'?'Core destroyed':
    reason==='captured'?'Captured':reason==='Recording expired'?'Recording expired':'Signal lost'):
    status||(r.inbound?'Recording in transit':r.returned&&r.phase==='active'?'Back in command':phase[r.phase]||r.result)
  const pickup=`<div class="brief86"><b>Protect the recording</b>Keep an armed unit in the dashed ring, within five tiles of the officer, for the two-second copy. A soldier may volunteer. You can also send an aircraft.</div>`
  const archive=`<div class="brief86"><b>Mesopotamian archive</b>When an officer falls, the escort drone attempts a rescue. ${r.initiative>=3?'An available soldier may volunteer. Keep an armed unit within five tiles for the two-second copy. You can take over at any time.':'Screen the recovery site from anti-air fire.'} Survey an ancient site, reach Epoch III in either branch and power a Research Centre to restore the officer once. Allow 15 seconds and free unit capacity.</div>`
  const lesson=r.memory?`<p class="drill86">Remembered · ${esc(r.memory.actor)} · ${esc(earlier[r.memory.kind]||radio[r.memory.kind]||'Officer kill')}<br>Troops within eight tiles resist pressure while the officer is on foot. ${Math.ceil(r.memory.left/10)}s of field time left.</p>`:''
  return `<section class="record86" style="--ink86:${col(r.faction)}">
    <div class="traceHead86">${routeMap(r)}<div><div class="badge86">${mark(r.faction,23)}${FACTIONS[r.faction].name} · ${time(r.at)}</div>
    <h3>${esc(rank(r.rank))} ${esc(r.name)}</h3>
    <p>${esc(state)}</p>
    <p>${Number(r.personal)||0} personal kills<br>${r.kills} faction kills · ${r.losses} losses</p>
    ${live?btn(ended?'Last signal':r.initiative>=3&&r.phase==='rescue'?'Find drone':'Locate','officerFocus','aim'):''}</div></div>
    ${showMission?fieldBook57(r,replay):''}
    ${showMission?protectionStory(r,replay):''}
    ${live&&r.pickup?pickup:''}
    ${lesson}
    ${moves.length?`<details class="decisions86"><summary>Soldiers’ decisions · ${moves.length}</summary>${lines(moves,sz,replay)}</details>`:''}
    ${live&&!r.pickup&&!ended&&!r.returned?archive:''}
    ${replay?'<p class="minor">Choose an entry to replay the preceding five seconds.</p>':''}
    ${showMission?missionMoments(r,replay):''}
    ${lines(main,sz,replay)}
    ${formationView(r.frames)}
    ${decisions.length?`<details><summary>Orders, losses and manoeuvres · ${decisions.length}</summary>${lines(decisions,sz,replay)}</details>`:''}
    ${r.opposition.map(o=>`<details><summary>${FACTIONS[o.faction].name} AI · Last orders</summary>${lines(o.moves.map(m=>({...m,kind:'order'})),sz,replay)}</details>`).join('')}
  </section>`
}
export function archiveList(get,last){
  const items=get('service86')
  const all=Array.isArray(items)?items:[]
  const tours=[...new Set(all.map(r=>r.name))].map(name=>{
    const records=all.filter(r=>r.name===name)
    if(!records.length)return ''
    const best=Math.max(...records.map(r=>r.rank))
    return '<tr><td>'+esc(records[0].name)+'</td><td>'+records.length+'</td><td>'+records.filter(r=>r.result==='Victory').length+'</td><td>'+records.filter(r=>r.returned).length+'</td><td>'+esc(rank(best))+'</td></tr>'
  }).join('')
  return `<details class="archive86"><summary>Service history · ${all.length} / 12</summary>
  <p class="minor">Officer routes, losses and decisions from your last twelve completed battles on this device. Only the latest recording can be replayed. Pause the field log to stop saving new reports.</p>
  ${tours?'<table class="tours86"><thead><tr><th>Officer</th><th>Tours</th><th>Wins</th><th>Returns</th><th>Best</th></tr></thead><tbody>'+tours+'</tbody></table>':''}
  ${all.map((r,i)=>`<details class="entry86"><summary>${esc(r.date)} · ${esc(reportPlace(r))} · ${esc(r.result)}<small>${esc(rank(r.rank))} ${esc(r.name)} · ${time(r.at)}</small></summary>${recordCard(r,{replay:!i&&matchesReport(r,last)})}</details>`).join('')}
  ${all.length?'<details class="erase86"><summary>Clear service history</summary><p>Your save and last recording will remain available.</p>'+btn('Clear reports only','clearService')+'</details>':''}</details>`
}
