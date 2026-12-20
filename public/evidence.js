import {icePrint,slideIce} from './ice-print.js'
import {THEATRES} from './campaign-data.js'
import {missionView} from './campaign.js'
import {btn,esc,time} from './ui.js'
import {receipt,blankBook,readBook,writeBook,study,departed,discover,lostAtRiver,qualifies,battleKey} from './evidence-ledger.js'

// Each trail starts and ends with a specific field observation. These are
// the existing finding IDs, so filing order and save version do not matter.
const trails=[
 {next:7,ids:['iraq.road','iraq.returned'],
  task:'Escort a workshop through the north exit or bring back a registered patrol at the bridge.',
  lead:'Huda counted twice. Ask Nao what the outgoing log says.',
  answer:'Nao laid the two stamps over Huda’s tally. The deeper impression falls exactly where the second entry begins. Was a return filed as a departure?'},
 {next:4,ids:['egypt.channel','egypt.delivery'],
  task:'Complete a glider survey from the lift house or escort the barge to the north quay.',
  lead:'What pulled the old lift before the feeder went in?',
  answer:'Tariro laid the brake cable over Mariam’s drawing of the lift. Every twist fits the groove. The winches turn in opposite directions.'},
 {next:3,ids:['bhutan.reply','bhutan.sweep','bhutan.parallax'],
  task:'At the departure pad choose “Sweep again”. Give the drone time to cross the glacier.',
  lead:'One aircraft is still transmitting. Did anyone sign it back in?',
  answer:'The signal belongs to the pilot on Zebo’s manifest. The return box was signed before Pema sent the drone.'},
 {next:0,ids:['pass.lead'],
  task:'Stop an Engineer at the plough shed and choose “File a reading”.',
  lead:'Zebo found an Iraqi yard cipher on a winter manifest. Ask Huda to read it.',
  answer:'Huda read the cipher twice. One way it gives a date of return. Upside down, it gives the number of a berth at the river.'},
 {next:5,ids:['zimbabwe.reverse'],
  task:'Station a crew at the brake house and reverse the line.',
  lead:'Tariro kept the shard from the cable groove. What does it reflect?',
  answer:'Luz slipped the shard into the mirror. In the reflection the wheel started to turn a moment before Tariro pulled the brake.'},
 {next:6,ids:['bolivia.mirror'],
  task:'Stop a crew at the mirror table and send the repair beam down either lane.',
  lead:'Luz can see a tower in the mirror. Ask Inês what survived the flood.',
  answer:'Inês counted the windows above the tide mark. The reflection shows one extra floor, with a light in every window.'},
 {next:8,ids:['atlantic.channel','atlantic.lead'],
  task:'File a reading at the south winch or lower the stone road to reopen the channel.',
  lead:'Inês heard a bell after the tower sank. Follow its cable to the fjord.',
  answer:'Liv played the low note back to Inês. The echoes cancel. For one second they can hear somebody winding the bell.'},
 {next:2,ids:['japan.log'],
  task:'Stop a vessel at sea by the archive float and choose “Lift a log”.',
  lead:'The last column gives a time in Bhutan. What was on the air?',
  answer:'Pema played the recording from the time on the second stamp. For a single sweep the aircraft answered in Nao’s voice.'},
 {next:9,ids:['norway.link'],
  task:'Stop one crew at each cape and choose “Link both capes”.',
  lead:'The spare wire runs south under the ice. Where does it surface?',
  answer:'Sol found a wire sewn into the wet coat. When Liv muted the guide, the brass clasp kept humming.'},
 {next:1,ids:['antarctica.heat'],
  task:'Choose “Light the shelter” and leave the heater with its keeper.',
  lead:'Sol found a canal fitting on the coat. Take it back to the Nile.',
  answer:'The brass clasp fits a recess in the lift. When Mariam turns it, a drain opens and a little snow falls out.'}
]
function witness(book,i){
 const keys=trails[i].ids.map(id=>i+'-'+id)
 return book.finds.find(f=>f.theatre===i&&keys.includes(f.key))
}
// The two routes close independently. A note from the other route must
// never stand in for a missing witness, even when every place is marked.
function finalPage(book,start){
 const route=[]
 let i=start
 do{
  if(route.includes(i)||!witness(book,i))return ''
  route.push(i)
  i=trails[i].next
 }while(i!==start)
 const yard=route.includes(0)
 const recovered=book.finds.some(f=>f.theatre===0&&f.key==='0-iraq.returned')
 const text=yard?
  (recovered?'Huda unpicked the seam of the spare coat.':'Huda held the workshop ledger up to the light.')+
  ' Inside was the missing strip of Zebo’s manifest. Nao read the last name over the radio. Pema answered from the glacier, “Leave room for one more.”':
  'Liv asked all six crews to let go of the cable. The bell stopped. In the top window of Luz’s mirror a woman took off a wet coat and hung it beside Sol’s heater.'
 return `<details class="caseReply"><summary>${yard?'Unfold the return manifest':'Read the last cable message'}</summary>
 <small>${route.map(k=>THEATRES[k].crew.split(' · ')[0]).join(' · ')}</small><p>${text}</p></details>`
}
const subject=b=>THEATRES[b.s.campaign.theatre]
let active=0,failed=false,pendingClear=false
const last=new WeakMap()
function commit(book){failed=!writeBook(book)}
export function noteDeparture(b){
 if(!qualifies(b))return
 const book=readBook()
 if(departed(book,b,Date.now()))commit(book)
}
export function recordEvidence(b){
 if(!qualifies(b)||!subject(b))return
 const v=b.observation?.s===b.s&&b.observation?.tick===b.s.tick&&b.observation?.p===b.p?b.observation.view:missionView(b.s,b.p)
 if(!v)return
 const stamp=[v.findings?.length,v.findings?.at(-1)?.id,b.s.players[b.p]?.dead,b.s.winner].join('/')
 if(last.get(b)===stamp)return
 last.set(b,stamp)
 const book=readBook()
 const fresh=discover(book,b,v)
 const lost=lostAtRiver(book,b,Date.now())
 if(fresh||lost)commit(book)
}
function artwork(i){
 return `<div class="caseLand" aria-hidden="true" style="--cx:${i%2*100}%;--cy:${Math.floor(i/2)*25}%"></div>`
}
function photographs(row,large=false){
 return `<div class="yardCase ${large?'large':''}" data-match="${esc(row.key)}">
  <div>${large?'<small>Huda &nbsp; / &nbsp; Yard receipt 07</small>':''}<p>${receipt[row.arm===1?1:0]}</p></div>
  <div class="yardPlates" role="img" aria-label="The first workshop carries the head of a painted fish. The second carries the tail."><i></i><i></i></div>
  <div class="yardLabels"><span>West yard</span><span>East yard</span></div>
  ${btn('Align the photographs','caseAlign','','caseAlign','aria-pressed="false"')}
  <p class="caseSeam" hidden>The broken paint lines meet. One workshop in two pieces, or two hulls marked by the same hand?</p>
 </div>`
}
function writeup(f){return `<div class="caseNote"><time>${time(f.tick)}</time><div><b>${esc(f.title)}</b><p>${esc(f.text)}</p></div></div>`}
export function evidenceResult(b){
 if(!qualifies(b)||!subject(b))return ''
 const data=readBook(),v=missionView(b.s,b.p)
 const lost=lostAtRiver(data,b,Date.now())
 if(discover(data,b,v)||lost)commit(data)
 const i=b.s.campaign.theatre,key=battleKey(b)
 const row=data.losses.find(x=>x.key===key)
 const f=v?.findings?.find(z=>trails[i].ids.includes(z.id))??v?.findings?.at(-1)
 const item=f&&{title:f.title,text:f.text,tick:f.tick}
 const notice=failed?'Storage unavailable. This report is temporary.':data.paused?'Recording paused.':''
 return `<section class="caseResult"><div class="caseHead"><small>${row?'Huda · 07':esc(subject(b).title)+' &nbsp; / &nbsp; Field notes'}</small>${btn('Evidence journal','evidence')}</div>
 ${row?photographs(row):item?writeup(item):'<p>No readings filed. Bring a ground scout to the site on your next visit.</p>'}
 ${notice?'<p>'+notice+'</p>':''}</section>`
}
function heading(i){
 const t=THEATRES[i]
 return `<div class="caseHeader">${artwork(i)}<div><small>${esc(t.name)} &nbsp; / &nbsp; ${esc(t.crew)}</small><strong>${esc(t.title)}</strong></div></div>`
}
function caseFile(book,i){
 const own=book.finds.filter(q=>q.theatre===i)
 const {next:j,lead,task,answer}=trails[i]
 const local=witness(book,i),linked=local&&witness(book,j)
 const from=trails.findIndex(t=>t.next===i)
 const back=local&&from>=0&&witness(book,from)
 const next=THEATRES[j]
 const photos=i===0&&book.losses[0]
 const appears=photos||own.length
 const ice=i===2?icePrint(own):''
 const notes=own.filter(q=>q!==local),count=local?2:3
 return `<article class="casePage">${heading(i)}
 <div class="caseLead"><p>${local?lead:task}</p>${btn(appears?'Revisit '+THEATRES[i].name:'Choose expedition','visit:'+i,'play')}</div>
 ${photos?photographs(photos,true):''}
 ${ice}
 ${local?`${writeup(local)}<div class="caseTrail"><small>${linked?'Compare records':'Next lead'} &nbsp; / &nbsp; ${esc(next.name)}</small>
 ${linked?`${writeup(linked)}<p>${answer}</p>`:`<p>${trails[j].task}</p>`}
 <div class="caseBtns" style="margin-top:12px">${btn(linked?'Open '+next.title:'Follow to '+next.name,(linked?'caseOpen:':'visit:')+j,'aim')}
 ${back?btn('Compare with '+THEATRES[from].name,'caseOpen:'+from,'book'):''}</div></div>`:''}
 ${linked&&back?finalPage(book,i):''}
 ${notes.slice(0,count).map(writeup).join('')}
 ${notes.length>count?'<details><summary>Other readings · '+(notes.length-count)+'</summary>'+notes.slice(count).map(writeup).join('')+'</details>':''}
 ${appears?'':'<p class="caseEmpty">No field notes yet. The evidence stays here even if the army falls.</p>'}
 </article>`
}
function controls(book){
 const data=study(book,Date.now())
 return `<details class="caseControls"><summary>Storage &amp; seven-day log</summary>
 <p>Only on this device. Up to 180 unique findings and the last 100 defeats in Iraq. A clue never changes starting forces. Pausing stops both records. No personal log is sent to the room.</p>
 <p>Each room uses one of two receipt lines. A defeat counts whether you inspect the photographs or leave. Opening a clue, resuming, practice and replay do not count as a new battle.</p>
 <div class="caseCounts"><b>Line</b><b>Lost</b><b>Looked</b><b>Open</b><b>Back / 7d</b>
 ${data.map((q,k)=>`<span>${k?'B':'A'}</span><span>${q.total}</span><span>${q.inspected}</span><span>${q.pending}</span><span>${q.returned} / ${q.closed}</span>`).join('')}</div>
 <p>Open windows are still running. The last column includes only finished seven-day windows. These are local observations.</p>
 <div class="caseBtns">${btn(book.paused?'Resume journal':'Pause journal','casePause')}${pendingClear?btn('Confirm clear','caseClear')+btn('Cancel','caseCancel'):btn('Clear journal','caseAsk')}</div></details>`
}
function body(book){
 const marked=new Set(book.finds.map(f=>f.theatre))
 if(book.losses.length)marked.add(0)
 return `<div class="caseMeta"><span>${marked.size} / 10 places</span><span>${failed?'Storage unavailable':book.paused?'Recording paused':'Saved on this device'}</span></div>
 <div class="caseGrid"><div class="caseList" role="group" aria-label="Filed by location">
 ${THEATRES.map((q,i)=>btn('<i aria-hidden="true"></i>'+esc(q.name),'caseOpen:'+i,'',marked.has(i)?'caseFiled':'',`aria-pressed="${active===i}" aria-label="${esc(q.name)}${marked.has(i)?', evidence filed':''}"`)).join('')}</div>${caseFile(book,active)}</div>
 ${controls(book)}`
}
export function evidenceBook(){
 const book=readBook()
 active=book.finds[0]?.theatre??0;pendingClear=false
 return `<div class="caseBook">${body(book)}</div>`
}
export function evidenceClick(k,v){
 if(!k.startsWith('case'))return false
 const book=readBook()
 if(k==='caseWest'||k==='caseEast'){slideIce(k==='caseWest'?-1:1);return true}
 if(k==='caseAlign'){
  const card=document.querySelector('#modal .yardCase')
  if(!card)return true
  const on=card.classList.toggle('aligned')
  const btn=card.querySelector('.caseAlign')
  btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Separate the photographs':'Align the photographs'
  card.querySelector('.caseSeam').hidden=!on
  const row=book.losses.find(q=>q.key===card.dataset.match)
  if(row&&row.inspected==null&&!book.paused){
   row.inspected=Date.now()
   commit(book)
   const panel=document.querySelector('#modal .caseControls')
   if(panel){
    const expanded=panel.open
    panel.outerHTML=controls(failed?readBook():book)
    document.querySelector('#modal .caseControls').open=expanded
   }
   if(failed&&!card.dataset.storageWarning){
    card.dataset.storageWarning='1'
    card.querySelector('.caseSeam').textContent+=' Storage unavailable. This view is temporary.'
   }
  }
  return true
 }
 const holder=document.querySelector('#modal .caseBook')
 if(!holder)return false
 if(k==='caseOpen'&&THEATRES[+v]){
  active=+v
  for(const button of holder.querySelectorAll('.caseList button'))button.setAttribute('aria-pressed',String(button.dataset.a===k+':'+v))
  holder.querySelector('.casePage').outerHTML=caseFile(book,active)
  const chosen=holder.querySelector('.caseList [aria-pressed=true]')
  chosen?.focus({preventScroll:true})
  chosen?.scrollIntoView({block:'nearest',inline:'nearest'})
  return true
 }
 if(k==='casePause'){book.paused=!book.paused;commit(book)}
 if(k==='caseClear'&&pendingClear){
  Object.assign(book,blankBook(),{paused:book.paused})
  commit(book)
 }
 pendingClear=k==='caseAsk'
 holder.innerHTML=body(failed?readBook():book)
 holder.querySelector('.caseControls').open=true
 const target=holder.querySelector('[data-a="'+(pendingClear?'caseClear':k==='casePause'?'casePause':'caseAsk')+'"]')
 target?.focus({preventScroll:true})
 return true
}
