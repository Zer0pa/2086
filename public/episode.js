import {roles,point,crossingStart,crossingOrders,crossingScore,goalTicks,limitTicks} from './crossing.js'
import {$,btn,mark,col,time,clamp} from './ui.js'
const placeOf=[2,0,1]
export function briefing(ongoing){
 return `<div class="briefCaption"><b>Hold the South Spire for 45 seconds in total.</b><p>Send ground troops into its gold ring. Capture takes six uncontested seconds. If nobody reaches 45, the longest hold after three minutes wins.</p></div>
 <div class="branches">${roles.map((r,i)=>`<button class="branch" style="--tone:${col(placeOf[i])}" data-a="episode:${i}">
  <span class="branchImage"><canvas data-fleet="${placeOf[i]}" aria-hidden="true"></canvas><span>${mark(placeOf[i],30)}${r.name}</span></span>
  <strong>${r.title}</strong><span>${r.line}</span><b>Command ${r.name} &nbsp; ›</b></button>`).join('')}</div>
 ${ongoing?`<footer><span class="minor">A new command replaces this mission save.</span>${btn('Resume '+roles[ongoing.p].name+' · '+time(ongoing.s.tick),'resumeEpisode','play','primary')}</footer>`:'<div class="minor episodeNote">Choose a command to begin. Your skirmish save is separate.</div>'}`
}
export function initialEpisode(p){
 const {s,opts}=crossingStart()
 return {format:2,opts,s,p,tape:{origin:structuredClone(s),orders:{},clashes:[]}}
}
export function hooks(){
 return {
  beforeStep(s,b,orders){crossingOrders(s,b.p,orders)},
  onHUD(s,b){scoreboard(s,b)},
  afterStep(s,b){
   const held=s.crossing.scores[b.p]
   crossingScore(s)
   if(!b.review&&s.crossing.scores[b.p]>held&&s.winner===null){
    if(held+1===goalTicks/2)b.callbacks.announce?.('halfway')
    if(held+1===goalTicks-100)b.callbacks.announce?.('lastTen',8,1)
   }
   if(s.tick%5===0||s.winner!==null)scoreboard(s,b)
  },
  hint(s,b){
   if(s.tick<165)return b.touchInput?roles[b.p].first:roles[b.p].first.replace(/\btap\b/g,'click')
   if(s.tick<255)return (b.touchInput?'Tap':'Click')+' South Spire to find the objective. Keep ground units in the gold ring.'
   return ''
  }
 }
}
const showPoint=b=>{b.cam.x=41;b.cam.y=53.7;b.cam.z=clamp(Math.min(b.w/(48*24),b.h/(32*24)),b.touchInput?.56:.40,1.45);b.zoom(1)}
export function beginMission(b,voice,newGame){
 const score=document.createElement('button')
 score.id='objective';score.title='Centre on the South Spire. First to hold for 45 seconds wins.'
 score.setAttribute('aria-label','Centre on South Spire')
 $('game').append(score)
 score.addEventListener('click',()=>showPoint(b))
 scoreboard(b.s,b)
 if(b.review)return
 if(newGame){
  showPoint(b)
  const kinds=[['scout','ghost'],['marine','peregrine','tide'],['goliath','tank','anvil','guard']][b.p]
  b.select(b.own().filter(u=>kinds.includes(u.type)))
  voice.announce('race'+b.p,0,1)
 }
}
function scoreboard(s,b){
 const bar=$('objective')
 if(!bar)return
 const c=s.crossing,owner=s.entities.find(e=>e.id===c.spire)?.p
 const stamp=[owner,...c.scores.map(n=>Math.floor(n/10)),Math.ceil((limitTicks-s.tick)/10)].join('-')
 if(bar.dataset.stamp===stamp)return
 bar.dataset.stamp=stamp
 bar.innerHTML=`<strong>◆ <span>South </span>Spire</strong>${c.scores.map((n,i)=>`<span class="stand ${owner===i?'holding':''}" style="--tone:${b.col(i)};--progress:${100*n/goalTicks}%">${i===b.p&&!b.review?'You':roles[i].name} <b>${Math.floor(n/10)}</b></span>`).join('')}<em>/ 45s</em><b>${time(Math.max(0,limitTicks-s.tick+9))}</b>`
}
export function epilogue(s){
 const c=s.crossing
 const cut=c.breach==null?'The bridge held.':'The bridge fell at '+time(c.breach)+'.'
 const outcome=s.winner<0?'The Spire was tied.':c.scores[s.winner]>=goalTicks?roles[s.winner].name+' held the Spire for 45 seconds.':s.tick>=limitTicks?roles[s.winner].name+' held the Spire longest.':roles[s.winner].name+' held the last Core.'
 return `<p class="intro">${cut} ${outcome}</p><div class="holds">${c.scores.map((n,i)=>`<div style="color:${col(placeOf[i])}">${mark(placeOf[i],24)}${roles[i].name} <b>${(n/10).toFixed(1)}s</b></div>`).join('')}</div>`
}
