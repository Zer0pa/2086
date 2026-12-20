// The manual reads the live catalogue. Records describe the commander's
// past expeditions only. The simulation never reads this history.
import {branches,epochs,costs,times,floors,power} from './astra.js'
import {D,FACTIONS,prerequisites} from './sim.js'
import {time,btn,col,mark} from './ui.js'

const numerals=['I','II','III','IV','V']
const gates=['Barracks','Radar','Powered Research Centre','Survey a site','Operate IV in this branch']
const focus=['barracks','radar','lab','artillery','artillery']
const tactical=[
 'Buy a specialisation once Barracks stands. Infantry and transports retain their normal building requirements.',
 'Radar opens Tier II units even if you skip research. Protect your power supply or orders will stall.',
 'A Tempest can hold a round for a visible patch in normal range. Bait it with a cheap scout. Stop or move the gun to cancel.',
 'At six minutes a signal points to each site. Send a scout to earn the design. Bring a ground fighter or Engineer into the ring and operate for 3s without moving or taking fire. A charged Centre gives your side an 8s field and one delayed shot at any visible point in Tempest range. The mark stays public for 4s. Move clear to dodge.',
 'Finish one final design to close its sibling. Operate at a site once more. Everyone gets 8s of warning, then 12s to use both sites. Each side can commit one delayed Tempest shot into either ring, even with no research. Your invitation works once per match.'
]
export function historyAfter(record,s,p){
 const pl=s?.players[p],t=pl?.tech
 if(!s?.astra||!t)return record
 const out={...record},f=pl.faction,old=out[f]||[0,0]
 out[f]=t.levels.map((n,i)=>Math.max(n,old[i]||0))
 return out
}
// Compare the floor clocks with active work. The finish time assumes an
// idle queue, all facilities online, and funds at each individual start.
export function routes(f,a=0,tick=floors[4]+times[4]+30,interactive=false){
 const option=(path,levels)=>{
  const n=levels[0],l=levels.at(-1)
  let ready=tick,work=0,cost=0,peak=0
  for(const j of levels){
    ready=Math.max(floors[j],ready)+times[j]
    work+=times[j];cost+=costs[j];peak=Math.max(peak,power[j])
  }
  const title=branches[f][path].name+' '+numerals[n-1]+(n===l?'':'–'+numerals[l-1])
  const data='<b>'+title+'</b><span>'+cost+' cr · '+work/10+'s</span><span>'+peak+' spare power</span><span>By '+time(Math.ceil(ready/10)*10)+'</span>'
  return interactive?'<button data-fork="'+path+'-'+n+'">'+data+'</button>':'<div>'+data+'</div>'
 }
 return '<div class="budget"><small>After operating IV · earliest finishes</small><div>'+option(a,[5])+option(1-a,[1,2,3])+'</div></div>'
}
export function guide(f,index,map,record){
 const n=index+1,records=record?.[f]||[0,0]
 const card=(b,i)=>{
  const node=b.nodes[index]
  return `<section><span>${i?'B':'A'} · ${b.name}</span><h4>${node.name}</h4><p>${node.desc}</p><small>${records[i]>=n?'Completed in play':'Unrecorded'}</small></section>`
 }
 const all=Object.entries(D).filter(([type,d])=>(d.faction==null||d.faction===f)&&d.cost>0&&type!=='wall')
 const rows=all.map(([type,d])=>{
  const prereq=prerequisites({map,players:[{faction:f}]},0,type).map(k=>D[k].name)
  const flags=[d.cost+' cr',d.time+'s',d.power?((d.power>0?'+':'')+d.power+' power'):'',d.damage?(d.twin?'2 × ':'')+d.damage+' hit · '+d.range+' range':''].filter(Boolean)
  return `<details><summary>${d.name} <small>${d.cost} cr · ${d.time}s</small></summary><p>${d.desc}</p><p>${flags.join(' · ')}</p><p>${prereq.length?'Requires '+prereq.join(' → '):'Built from your base'}</p></details>`
 }).join('')
 return `<div class="techGuide" style="--signal:${col(f)}">
 <div class="techFactions">${FACTIONS.map((v,i)=>btn(mark(i,20)+v.name,'browseTech:'+i+'-'+index,'',i===f?'active':'','aria-pressed="'+(i===f)+'"')).join('')}</div>
 <div class="guideEpoch" aria-label="Choose research epoch">${numerals.map((v,i)=>btn(v,'browseTech:'+f+'-'+i,'',i===index?'active':'','aria-label="'+epochs[i+1]+'" aria-pressed="'+(i===index)+'"')).join('')}</div>
 <div class="guideHero"><canvas width="210" height="152" data-type="${focus[index]}" aria-hidden="true"></canvas>
 <div><span>${time(floors[n])} · ${gates[index]}</span><h3>${epochs[n]}</h3><b>${costs[n]} credits · ${times[n]/10}s · ${power[n]} spare power</b></div></div>
 <div class="guideTwin">${branches[f].map(card).join('')}</div>
 <p>${tactical[index]}</p>
 ${routes(f)}
 <p>With IV operating by 06:43 and a clear queue, either path needs 60 seconds of work. V must wait until 08:00. The other branch takes three separate orders.</p>
 <details class="guideMore"><summary>All five epochs · start and finish</summary>
 <p>Barracks → Factory → Radar opens Tier II on most maps. After Radar, allow ${D.lab.cost} credits, ${D.lab.time}s and ${Math.abs(D.lab.power)} power for the Centre. One full path plus the Centre costs ${(D.lab.cost+costs.reduce((a,b)=>a+b,0)).toLocaleString('en-US')} before other facilities and troops.</p>
 ${numerals.map((r,i)=>`<p><b>${r} · ${gates[i+1]}</b><br>${time(floors[i+1])} → ${time(floors[i+1]+times[i+1])} · ${costs[i+1]} credits · ${power[i+1]} spare power</p>`).join('')}
 <p>Bring a ground fighter or Engineer within four tiles. A broadcast signal alone cannot qualify you for IV. A committed Late Salvo lands even if the gun leaves or falls.</p></details>
 <details class="guideMore"><summary>Research, cells and capture</summary>
 <p>Choose Research during a new battle. Complete each branch in order. Your single queue takes payment immediately and pauses if its host or power fails. Cancel to recover unspent work. Research takes priority over cells. With one spare power and no job running, the Centre charges a cell in 30s. Hold one at a time.</p>
 <p>Capture a rival Factory for its unit plans. Keep it with a powered Centre for 60s to retain those plans if the Factory falls. Normal prerequisites apply. Enemy research and unique fixed defences stay with their original owner.</p>
 <p>Your branch record lives in this browser. Saved matches keep their progress. New matches reset every advantage. The Crossing keeps its original mission rules.</p></details>
 <details class="guideMore"><summary>${FACTIONS[f].name} arsenal · ${map===10?'Long Reach':'Standard'} requirements</summary><p>Includes shared equipment. Damage is the base hit before armour and target modifiers. Coastal units require water.</p>${rows}</details>
 </div>`
}
