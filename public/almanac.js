import {FACTIONS,D,reachTraits} from './sim.js'
import {btn,mark,col,icon} from './ui.js'
const profiles=[
 {units:['marine','tide','peregrine','hail','shrike','carrier'],lead:'Cross with the tide',note:'Carry Marines across the inlet. Peregrine surges as it leaves the water. A Halcyon can build and service Shrikes offshore.'},
 {units:['guard','anvil','goliath','coil','bellwether','breaker'],lead:'Move the front',note:'Let the Guards and Anvil brace. Follow a Goliath’s road, call in the Bellwether or bring the Breaker to a crossing.'},
 {units:['scout','ghost','mole','blade','veil','undertow'],lead:'Arrive unseen',note:'Scouts find hidden units. Slip a Ghost through the line, then surface a Mole on clear land to raise a war factory.'}
]
export function roster(i,map,join=false){
 const f=FACTIONS[i],p=profiles[i],sea=join||[3,4,6,7,8,9,10].includes(map)
 return `<div class="briefingArt" style="--tone:${col(i)}"><canvas data-fleet="${i}" aria-hidden="true"></canvas><strong>${mark(i,35)}${f.name}</strong></div>
 <div class="brief"><div class="rosterHead">Tier I</div><div class="rosterGrid">${p.units.map((k,n)=>`${n===2?'<div class="rosterHead">Tier II</div>':''}<div class="rosterItem ${!sea&&n===5?'inland':''}" title="${D[k].desc}"><span class="portraitPlate"><canvas width="134" height="100" data-roster="${k}"></canvas></span><div><small>${!sea&&n===5?'Coasts only':['Infantry','Transport','Ground','Defence','Air','Naval'][n]}</small><b>${D[k].name}</b></div></div>`).join('')}</div>
 <p>${map===10&&!join?reachTraits[i]:p.note}</p><p class="muted">${f.desc} <strong>${f.ability}</strong> · ${f.abilityDesc}</p></div>`
}
export function filmPanel(){
 const jumps=[['Prologue',0],['Tier I',34],['Kestrel',61.5],['Foundry',90.5],['Helix',122.5],['The bridge',163.5]]
 return `<div class="projector"><video id="reel" aria-label="The Seventh Day" controls playsinline poster="/cinema/stills/seventh-day.webp" preload="metadata"><track kind="captions" label="English" srclang="en" src="/cinema/extended.vtt?cut=7"></video><button class="reprise" hidden data-a="jump:0" aria-label="Replay The Seventh Day"><span>${icon('play',16)} Replay film</span></button></div><div role="status" id="filmStatus" hidden></div>
 <div class="chapters">${jumps.map(([t,v])=>btn(t,'jump:'+v,'','','data-start="'+v+'"')).join('')}</div>
 <footer>${btn('Main menu','close')}${btn('All films','collection','','collection')}${btn('Play the crossing','episodeMenu','play','primary')}</footer>`
}

// Titles open the same canonical cuts as the studio's Screening Room.
// Only the featured film has a local copy. Discovering the others costs six stills.
export function screenings(){
 const studio='https://cinema-001a484c889e20a16f8d46.architects629546.chatgpt.site/'
 const programmes=[
  ['Helix',['The Wars Before Us','wars-before-us','02:36'],['The Seventh Day','seventh-day','03:24']],
  ['Foundry',['The Twelfth Egg','the-twelfth-egg','01:40'],['Six Seconds','six-seconds','01:40']],
  ['Kestrel',['Talk Me In','talk-me-in','01:40'],['Terms of Surrender','terms-of-surrender','01:40']]
 ]
 const poster=([name,slug,duration],i)=>{
  const local=slug==='seventh-day',label=i?'Battle story':'Origin'
  const content=`<img src="/cinema/stills/${slug}.webp" alt=""><span class="filmMeta">${label} <time>${duration}</time></span><strong>${name}</strong>`
  return local?`<button data-a="film" class="feature" aria-label="Play ${name} here">${content}</button>`:
   `<a class="feature" href="${studio}${slug}/" target="_blank" rel="noopener noreferrer" aria-label="${name} (opens in a new tab)">${content}</a>`
 }
 return `<div class="programme">${programmes.map(([faction,...pair])=>
   `<section><h3>${faction}</h3>${pair.map(poster).join('')}</section>`).join('')}</div>
   <footer><p class="minor">The Seventh Day plays here. Other films open in a new tab.</p>${btn('Main menu','close')}</footer>`
}
