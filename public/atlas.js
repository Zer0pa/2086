// The lobby, the atlas, the solo launch and the room editor share these
// options. The theatre is an index into authored layouts, never a map ID.
import {THEATRES} from './campaign-data.js'
import {btn,time,esc} from './ui.js'

export const formats={standard:'Standard',blitz:'Blitz',grand:'Grand',expedition:'Expedition'}
const durations={standard:'Full tech tree',blitz:'10 min',grand:'30 min',expedition:'Linked'}
const rule={
 standard:'Destroy the other two Cores. Research both branches to IV and choose one final design.',
 blitz:'Bank 80 or more flux in one Harvester trip for 1 point. Destroy a rival Harvester for 3. Scoring starts at 01:30. Research ends at II.',
 grand:'Keep ground troops alone at Site A from 10:00 to 18:00, then B from 22:00 to 30:00. Most time in control wins.'
}
export const atlasIndex=i=>Number.isInteger(i)&&THEATRES[i]?i:0
export const siteOf=o=>o?.format==='expedition'?THEATRES[atlasIndex(o.theatre)]:null
export const titleOf=(o,map)=>o?.spireRace?'Spire Race · '+map:siteOf(o)?siteOf(o).name+' · '+siteOf(o).title:o?.format&&o.format!=='standard'?formats[o.format]+' · '+map:map
export const truceOf=o=>o.format==='blitz'||o.format==='standard'&&o.truce===900?900:2700
export const deadline=o=>o.format==='expedition'?(o.theatre===0?'12:00':'15:00'):o.format==='blitz'?'10:00':o.format==='grand'?'30:00':''
export function matchOptions(o){
 const format=Object.hasOwn(formats,o.format)?o.format:'standard'
 const theatre=format==='expedition'?atlasIndex(o.theatre):-1
 const map=THEATRES[theatre]?.map??o.map
 return {series:12,format,theatre,map,truce:truceOf(o),pioneer:theatre>=0||map===10||!!o.pioneer,
   dominion:format==='standard'&&map===9&&!!o.dominion,difficulty:o.difficulty}
}
export function rules(o){
 if(o.spireRace)return 'Hold Spires between 30:00 and 45:00 for points or destroy both rival Cores.'
 return siteOf(o)?.objective||(o.format==='standard'&&o.dominion&&o.map===9?
   'Hold six Spires for 90 seconds after the ceasefire or destroy both rival Cores.':rule[o.format])
}
export const closing='A lone surviving Core wins immediately. At time, compare survivors only. An exact tie is a draw.'
export function formatTabs(o){
 return '<div class="warFormats" role="group" aria-label="Battle format">'+
  Object.entries(formats).map(([key,name])=>btn(name+'<small>'+durations[key]+'</small>','format:'+key,'',o.format===key?'on':'','aria-pressed="'+(o.format===key)+'"')).join('')+'</div>'
}
export function modeNote(o){
 return '<div class="modeNote">'+(o.format==='standard'?
  '<div class="choices" role="group" aria-label="Opening ceasefire">'+[2700,900].map(v=>btn(time(v),'truce:'+v,'',v===o.truce?'on':'','aria-label="'+time(v)+' ceasefire" aria-pressed="'+(v===o.truce)+'"')).join('')+'</div>':
  '<b>'+time(o.truce)+'</b>')+'<span><strong>Ceasefire</strong> · '+esc(rules(o))+(deadline(o)?' '+closing:'')+'</span></div>'
}
// What a first patrol can do in this specific place. Every faction can
// choose any of the orders. These are directions, never a faction gate.
const arrival=[
 'Send a patrol to a bank and register before 05:00. A crew at the fork can take the road instead.',
 'Move a patrol to the lift house. Send the Landing Craft to meet the barge while the lock still has power.',
 'Bring a patrol to the departure pad. A lookout on the bend can cover the gap if you send the drone back.',
 'Send the Engineer to the plough shed. Keep the turnaround clear until Zebo signs the permit.',
 'Post a patrol at the siding and a second at the brake house. Keep watch on the opposite spur.',
 'Cover the west service lane. A second crew at the table can turn the beam and expose the east.',
 'First departure · ferry at West buoy, or lorry at South winch if the road is raised. Departures alternate ends, even after a loss or recall.',
 'Send the Landing Craft to the archive float. Stop it at sea. Plot your route home before lifting a log.',
 'Post one ground crew on each cape. Move your Landing Craft to the Sound to meet the pilot boat.',
 'Stop a crew at the shelter before 05:00. Tow on arrival or light the shelter to warm the cab. Bring a fighter to follow.'
]
export const firstPosting=i=>'<p class="firstPosting"><b>First orders</b> '+esc(arrival[i])+'</p>'
const code=i=>String(i+1).padStart(2,'0')
const windowAt=i=>'style="--land-x:'+(i%2*100)+'%;--land-y:'+(Math.floor(i/2)*25)+'%"'
export const landscapeImage=i=>'<div class="surveyPlate" aria-hidden="true" '+windowAt(i)+'></div>'
export function theatreList(i){
 return THEATRES.map(({name,title},j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+code(j)+' · '+esc(name)+' / '+esc(title)+'</option>').join('')
}
export function atlas(o){
 const i=o.theatre,place=siteOf(o)
 return `<div class="groundIndex" role="group" aria-label="Choose a theatre">
 ${THEATRES.map(({name,title},j)=>btn('<i>'+code(j)+'</i>'+esc(name),'theatre:'+j,'',j===i?'on':'','aria-pressed="'+(j===i)+'" title="'+esc(title)+'"')).join('')}
 </div>
 <section class="ground">
 <label class="groundPick"><span>Choose a theatre</span><select id="theatrePick">${theatreList(i)}</select></label>
 <div class="groundArt">${landscapeImage(i)}<div><small>${code(i)} / ${esc(place.name)}</small><strong>${esc(place.title)}</strong></div></div>
 <p class="groundChoice">${esc(place.summary)}</p>
 <div class="groundFacts"><span>${time(o.truce)} ceasefire</span><span>${deadline(o)} finish</span></div>
 <p class="groundRule">${esc(rules(o))}</p>
 <details><summary>Victory &amp; local authority</summary><p>${esc(place.crew)} · ${closing}</p></details>
 </section>`
}
export function ledgerMenu(){
 return '<section class="bridgeDrill fieldBook"><h3>Expeditions · Ten theatres</h3><p>Rehearse the recovery from either bank or race north. Follow your findings across battles. Every army starts fresh.</p><div class="drillSides">'+btn('Open atlas','expeditions','aim')+btn('Evidence journal','evidence','book')+'</div>'+drills()+'</section>'
}
export function drills(){
 return '<div class="runBrief"><span>Practise Gilgamesh · 43 seconds</span><div>'+['West','East','Road'].map((label,i)=>btn(label,'river:'+i)).join('')+'</div></div>'
}
export function roomBrief(o){
 return `<section class="roomRule">${siteOf(o)?landscapeImage(o.theatre):''}<div>
 <strong>${formats[o.format]} · ${time(o.truce)} ceasefire${deadline(o)?' · '+deadline(o)+' finish':''}</strong>
 <p>${esc(rules(o))} ${deadline(o)?closing:''}</p></div></section>`
}
export function formatEditor(o){
 return '<label>Format<select id="hostFormat">'+Object.entries(formats).map(([key,label])=>'<option value="'+key+'" '+(o.format===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
 (o.format==='standard'?'<label>Ceasefire<select id="hostTruce"><option value="2700" '+(o.truce===2700?'selected':'')+'>04:30</option><option value="900" '+(o.truce===900?'selected':'')+'>01:30</option></select></label>':'')+
 (siteOf(o)?'<label>Theatre<select id="hostTheatre">'+theatreList(o.theatre)+'</select></label>':'')
}
// Same public briefing in the pause manual and in a live assignment.
export const bankGuide=[
 ['Before 05:00','Register up to two ground groups and one relay. This records the patrol. It can keep moving. Give priority to the group you need most.'],
 ['07:00 to 07:12','Any side can start the call. Keep the caller still for eight seconds. A replacement must start again and finish by 07:20. A single completed call arms both banks, including for rivals.'],
 ['07:30','The pulse checks both banks once. A lost group needs a surviving ground escort at its landing and room to return. Darkness hides blockers. No call means no recovery.'],
 ['Take the road','While others hold the landings, bring ground troops north. Compete for deliveries and keep the exit clear. You can win without calling.']
]
export function expeditionGuide(){
 const row=([h,p])=>'<article><div><b>'+esc(h)+'</b><p>'+esc(p)+'</p></div></article>'
 return '<p class="intro">Choose the gold mission strip or press J. Look at a landmark without issuing orders. Send troops, check who can operate it and choose an order. The battle keeps moving.</p>'+
 [['Blitz · 10:00',rule.blitz],['Grand · 30:00',rule.grand],['Timed victories',closing],['Iraq · Gilgamesh',THEATRES[0].objective],...bankGuide,
 ['Your evidence','Expeditions leave observations in your War room, even after defeat. Replays and practice leave no new findings. Your starting force never reads the journal.'],
 ...THEATRES.slice(1).map(t=>[t.name+' · '+t.title,t.summary+' '+t.objective])].map(row).join('')
}
