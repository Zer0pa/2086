// Short, bounded, local field book. Clips reference the actual battle tape.
// Buried clay is fiction. Each name, capture, loss and damage value is live.
import {esc,time} from './ui.js'
import {witness57} from './witness57.js'

const fixed=new Set(['reply59','land59','imprint','join','silence','shelter','echo','fall','recovery','return','loss'])
function fragments(h,t){
 const a=h.imprint57
 if(!a||a.tick!==t&&a.second?.tick!==t&&a.loss?.tick!==t)return
 // A single thread follows the original witness across a second site
 // and a loss, in either order. No extra simulation draws or site scans.
 const variant=(a.id+a.site)%3,u=a.second,notes=[]
 const note=(kind,at,actor,title,text,short)=>notes.push({key:kind,kind,tick:t,x:at.x,y:at.y,actor,title,text,short})
 if(a.tick===t){
  const details=[
   'Under its footings, a clay tablet bears the same call sign. The clay was fired three thousand years ago.',
   'A thin copper disc lay under the stone. Played at patrol speed, its grooves repeat the call sign.',
   'Behind the foundation stone was a strip of black glass. It shows the capture from below.'
  ]
  note('imprint',a,a.actor,'The buried roll',a.actor+' helped take the Spire. '+details[variant],
   a.actor+[' found their call sign on ancient clay.',' heard their call sign on buried copper.',' found a picture of the capture under the Spire.'][variant])
 }
 if(u?.tick===t){
  const details=[
   'The clay edges fit. Beside '+a.actor+' the complete inscription reads “Returned”.',
   'A copper needle fits the disc. Beneath the call sign of '+a.actor+' a second voice asks to be left in the ground.',
   'The new glass fits over the first image. In the reflection, '+a.actor+' is watching from this Spire too.'
  ]
  note('join',u,u.actor,'The second impression',u.actor+' helped take a second Spire. '+details[variant]+
   (a.loss?' The second fragment arrived after the loss of '+a.actor+'.':''),
   ['Two Spires. One tablet. The inscription reads “Returned”.','There is another voice under the recording.','The same witness appears at both Spires.'][variant])
 }
 if(a.loss?.tick===t){
  const line=['The tablet is still transmitting the call sign.','The copper disc has started counting backwards.','A new figure has appeared behind the glass.'][variant]
  note('silence',a.loss,a.actor,['A voice in the clay','The count','The reflection'][variant],a.actor+' fell. '+line,a.actor+' fell. '+line)
 }
 return notes
}

export function remember57(b){
 const {s,p,tape}=b
 if(!tape||b.review||b.practice||!(s.series>=8)||!s.chronicle?.[p])return
 const h=s.chronicle[p],frag=fragments(h,s.tick)
 const latest=h.history.at(-1)?.tick===s.tick||s.campaign.crews?.[p]?.findings?.at(-1)?.tick===s.tick
 // A narrow escape can be recorded only once per seat. A saved tick
 // and the tail of the local diary avoid a full event scan on busy ticks.
 const a=h.after58,changed=a&&(a.fired?.tick===s.tick||a.loss?.tick===s.tick)
 const savedNow=h.saved57===s.tick||changed
 if(!frag&&!latest&&!savedNow&&!s.events.length)return
 const tech=!latest&&s.campaign.format==='standard'&&s.events.some(e=>e.type==='research'&&e.p===p)
 if(!frag&&!latest&&!tech&&!savedNow)return
 const cards=latest||tech?witness57(b):[]
 if(frag)cards.push(...frag)
 if(h.saved57===s.tick)for(const e of s.events)if(e.type==='saved57'&&e.p===p){
  const shelter={crater:'in a crater',hull:'behind a wreck',rubble:'behind rubble',wall:'behind a wall',earthwork:'in an earthwork',wreck:'behind a wreck',rock:'behind a rock',building:'behind a building',armour:'behind friendly armour'}[e.material]||'in cover'
  cards.push({key:'shelter',kind:'shelter',tick:s.tick,x:e.x,y:e.y,actor:e.actor,
   title:'One shot from death',text:e.actor+' took a hit '+shelter+'. Cover stopped '+e.saved+' damage. The shot left '+e.hp+' HP.'})
 }
 // A lethal hit prevented isn't a promise of survival. Follow that
 // individual for ten seconds and keep the original shot as the bookmark.
 if(changed){
  const card=cards.find(n=>n.key==='shelter')||tape.notes57?.find(n=>n.key==='shelter')
  if(card){
   const delay=t=>t===a.tick?'in the same exchange':((t-a.tick)/10).toFixed(1)+'s later'
   if(a.fired?.tick===s.tick)card.text+=' '+a.actor+' fired '+delay(a.fired.tick)+'.'
   if(a.loss?.tick===s.tick)card.text+=' '+a.actor+' fell '+(s.tick===a.tick?'in the same exchange':((s.tick-a.tick)/10).toFixed(1)+'s after the hit')+'.'
  }
 }
 const relic=h.imprint57
 if(s.series>=9&&relic?.loss&&h.history.some(e=>e.kind==='fallen'&&e.tick===relic.loss.tick&&e.id===relic.id)){
  const copy=cards.find(n=>n.kind==='arrival')
  if(copy){
   const detail=['The clay already bears the exact time the recording arrived.','The buried disc falls silent. Its countdown ended as the drone docked.','The figure behind the glass is carrying the recording.'][(relic.id+relic.site)%3]
   copy.text+=' '+detail
   copy.kind='echo'
   copy.short=detail
  }
 }
 for(const item of cards){
  const book=tape.notes57??=[]
  if(book.some(n=>n.key===item.key))continue
  if(book.length>=10){
   const replace=book.findIndex(n=>!fixed.has(n.kind))
   if(replace<0)continue
   book.splice(replace,1)
  }
  const {short,...saved}=item
  book.push(saved)
  if(!['imprint','join','silence','shelter','echo'].includes(item.kind)||b.me?.dead||b.net?.catchingUp)continue
  // The existing alert stack never steals focus. Keep alarms and combat
  // instructions ahead of optional narrative in a busy moment.
  if(!b.cameraMode&&!(b.mapAlarmUntil>b.t)&&!(b.alerts?.length>=2))
   b.notify?.(short||item.text,'#ffdc90',5)
 }
}

export function fieldBook57(r,replay){
 const notes=r?.notes57
 if(!Array.isArray(notes)||!notes.length)return ''
 const rows=notes.slice(-10).reverse().map(n=>{
  const jump=replay&&[n.tick,n.x,n.y].every(Number.isFinite)
  const label=time(n.tick)+' · '+esc(n.title)
  const heading=jump?'<button data-a="moment:'+n.tick+':'+n.x+':'+n.y+'">▶ '+label+'</button>':'<b>'+label+'</b>'
  return '<article>'+heading+'<p>'+esc(n.text)+'</p></article>'
 }).join('')
 return '<details class="archive86 book57"><summary>Field notes · '+notes.length+(replay?' · watch the moments':'')+'</summary>'+rows+'</details>'
}
