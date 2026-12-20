import {OPEN,CLOSE} from './race56.js'
import {D,truceTicks,missing,industry} from './sim.js'
import {$,time} from './ui.js'

// A live next step, always inferred from the buildings that still stand.
// Players can pursue a different branch or start rebuilding after losses.
export function progress(b,own){
 if(!b.s.spireRace&&(b.s.map!==10||b.review))return
 if(!b.stage){
  const row=b.stage=document.createElement('button')
  row.id='objective';row.className='reach'
  row.innerHTML='<b></b><span></span>'
  row.onclick=()=>{
   if(b.blocked||b.me.dead&&!b.s.spireRace||b.cameraMode)return
   const k=b.nextFacility
   if(!k){$('chartToggle')?.click();return}
   const work=ownSite(b,k)
   if(work){b.focus(work);return}
   b.action('tab:0')
   const tile=$('buy-'+k)
   tile?.scrollIntoView({block:'nearest',inline:'nearest'})
   b.action('buy:'+k)
  }
  $('game').append(row)
 }
 const row=b.stage,s=b.s,p=b.p,me=b.me
 row.hidden=!!me.dead&&!s.spireRace
 if(row.hidden)return
 const left=Math.ceil(truceTicks(s)/10),live=left<=0
 const done=new Set(own.filter(e=>e.build===1&&e.hp>0).map(e=>e.type))
 const path=me.faction===2?['reactor','refinery','barracks','radar','factory']:['reactor','refinery','barracks','factory','radar']
 if(s.horizon)path.push('satellite')
 const paused=own.find(e=>e.queue.length&&industry(s,p,e.queue[0]))
 let next=me.used>me.power?'reactor':paused?missing(s,p,paused.queue[0]):path.find(k=>!done.has(k))
 // If two upstream buildings fell, guide the player to the one that
 // can be rebuilt first. The technology graph is acyclic.
 while(next&&missing(s,p,next))next=missing(s,p,next)
 const work=next&&ownSite(b,next)
 const enemy=s.starts.filter((_,i)=>i!==p&&!s.players[i].dead)
 const found=s.starts.filter((_,i)=>i!==p&&!s.players[i].dead&&b.knowsBase(i)).length
 let message=next?(work?D[next].name+'  '+Math.floor(100*work.build)+'%':(paused?'Resume · ':'Build ')+D[next].name+'  ›'):
   found<enemy.length?'Scout  ·  '+found+' / '+enemy.length+' Cores found  ›':live?'Destroy rival Cores  ›':'Prepare defences  ›'
 let clock=live?'Weapons live':'Ceasefire  '+time(left*10)
 const race=s.spireRace,scoring=s.tick>=OPEN
 if(race&&(s.map===0||me.dead||b.review)){
  next=null
  message=live?'Hold Spires or hit Cores  ›':'Spire Race · 30:00–45:00'
 }
 if(race&&live){
  if(s.tick>=OPEN-600){
   const best=Math.max(0,...race.filter((_,i)=>i!==p&&!s.players[i].dead))
   next=null
   clock=(scoring?'Race ':'Start ')+time(10*Math.ceil(Math.max(0,(scoring?CLOSE:OPEN)-s.tick)/10))
   message=scoring?'You '+race[p]+' · Best rival '+best:'Take Spires · 1 pt/s each'
   if((b.review||me.dead)&&scoring)message=race.map((v,i)=>s.players[i].dead?'Out':v).join(' · ')
   const phase=s.tick>=CLOSE-600?3:scoring?2:1
   if(phase!==b.racePhase&&!b.review&&!me.dead){
    b.racePhase=phase
    b.notify(['','Take Spires · scoring in one minute','Spire Race · 1 point per second each','Spire Race · final minute'][phase],'#ffcf92')
   }
  }else if(!next)clock='Spires at 30:00'
  if(!next&&!scoring&&s.tick<OPEN-600&&found>=enemy.length)message='Hold Spires or hit Cores  ›'
 }
 const key=clock+message
 if(key===b.stageKey)return
 if(!b.review&&b.peaceRemaining>0&&live)b.notify('Ceasefire over · weapons live','#ffbc87')
 else if(!b.review&&b.peaceRemaining>30&&left<=30)b.notify('Weapons live in 30 seconds','#ffcb89')
 b.stageKey=key;b.peaceRemaining=left;b.nextFacility=next
 row.classList.toggle('live',live);row.classList.toggle('final',!live&&left<=30||!!race&&s.tick>=CLOSE-600)
 row.firstElementChild.textContent=clock;row.lastElementChild.textContent=message
 row.title=next?work?'Centre on construction':'Place '+D[next].name:'Open the tactical map'
}
const ownSite=(b,k)=>b.s.entities.find(e=>e.p===b.p&&e.type===k&&e.build<1&&e.hp>0)
