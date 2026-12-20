import {chapter61,change61,swap61} from './chapters61.js'
import {transferSeat} from './takeover59.js'
import {fieldBook57} from './fieldnotes57.js'
import {rehearsal,missionView} from './campaign.js'
import {evidenceResult,evidenceBook,evidenceClick,noteDeparture} from './evidence.js'
import {atlasIndex,siteOf,firstPosting,formats,formatTabs,matchOptions,titleOf,modeNote,atlas,drills,ledgerMenu,roomBrief,formatEditor,expeditionGuide} from './atlas.js'
import {runRiver} from './dispatch.js'
import {scrubFormation} from './formation-history.js'
import {rearGuard,setupRear,rearCard,recallAnswer} from './rearguard86.js'
import {lastSignal,setupSignal} from './rescue86.js'
import {comparison55,protectionStory} from './story55.js'
import {report86,recordCard,missionMoments,retain86,archiveList,selectSquad} from './service-record.js'
import {status86} from './legacy86.js'
import {invitation,canRewind,journal,drill,setupTrial,restore} from './war-room.js'
import {guide,historyAfter} from './arsenal-guide.js'
import {backdrop,firstLight,reduceMotion,attachMark} from './firstlight.js'
import {theatreCard} from './theatre.js'
import {catalog} from './catalog.js'
import {attachMap} from './strategy.js'
import {loadForge,isArtReady,matchesSheet,waitForge} from './art.js'
import {ensureArt} from './units/seventh.js'
import {screenFilm} from './reel.js'
import {direction} from './director.js'
import {controlScheme,watchScheme,touchGuide} from './controls.js'
import {createGame, D, MAPS, FACTIONS} from './sim.js'
import {roster,filmPanel,screenings} from './almanac.js'
import {initialEpisode,briefing,hooks,beginMission,epilogue} from './episode.js'
import {Network,roomCode} from './net.js'
import {soundtrack} from './valkyrie.js'
import {initSound,tension,cue} from './sound.js'
import {Battle, rewindSurvey, paintIcon, prepareTerrain, prepareRivals, setEmber} from './battle.js'
import {$,col,teamColors,esc,clamp,time,icon,btn,ib,mark,logo,brand} from './ui.js'
const get=k=>{try{return JSON.parse(localStorage.getItem('rift_'+k))}catch{return null}}
const put=(k,v)=>{try{if(v===null)localStorage.removeItem('rift_'+k);else localStorage.setItem('rift_'+k,JSON.stringify(v));return true}catch{return false}}
const prefs=Object.assign({music:.27,sfx:.63,muted:false,pan:1,edge:false,name:'',faction:0,map:3,pioneer:false,flyover:!matchMedia("(prefers-reduced-motion: reduce)").matches,voice:true,difficulty:1,hints:true,haptic:true,shake:true},get('prefs'))
if(!prefs.crown){prefs.map=9;prefs.crown=true;prefs.seventh=true;prefs.rivals=false;prefs.dominion=true;prefs.pioneer=false}
// Select the new theatre for the first new game only. A saved battle always
// resumes with its original rules and the player can still pick any map.
if(!prefs.reach||!Number.isInteger(prefs.map)||!MAPS[prefs.map]){
 prefs.map=10;prefs.reach=true;prefs.rivals=false;put('prefs',prefs)
}
if(!Number.isInteger(prefs.faction)||!FACTIONS[prefs.faction])prefs.faction=0
prefs.ember=setEmber(prefs.ember)
let director=null
function watchInput(){watchScheme(mode=>{
 document.documentElement.dataset.input=mode
 battle?.inputMode(mode==='touch')
 const note=$('openingControls')
 if(note)note.textContent=openingControls()
 if(screen==='manual'){
  const tab=$('modal').querySelector('nav button.on')?.dataset.a?.split(':')[1]
  if(tab&&tab!=='field'&&tab!=='arsenal')manual(tab,true)
 }
})}
function openingControls(){return controlScheme()==='touch'?'Hold and circle to select · Tap ground to move':'O for orders · A to attack · V for satellite map'}
const campaignName=o=>titleOf(o,MAPS[o?.map]?.name)
let draft={format:'standard',truce:2700,theatre:atlasIndex(prefs.theatre)}
const match=()=>{
 const o=matchOptions({...prefs,...draft})
 if(screen==='solo'&&[0,10].includes(o.map)&&o.format==='standard'&&draft.spireRace)o.spireRace=true
 return o
}
const picker=[10,9,3,4,5,6,7,8,0,1,2]
const hints=['Relaxed','Standard','Brutal']
const root=$('root')
root.innerHTML=`<main id="home">${backdrop()}</main>
<div id="game" hidden></div>
<div id="veil" hidden><section id="modal" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="screenTitle"></section></div>
<div id="loading" hidden><div class="loadIdentity">${brand} 2086</div><h2 id="loadLabel"></h2><div class="loadingline"></div><p>Establishing command link</p></div>
<div role="status" id="toast"></div>`
const stage=firstLight(prefs,paintIcon),record=soundtrack(prefs)
let battle=null,net=null,screen='',prev='',timer,matchToken=0,busy=false,startedAudio=false,lobbyBusy=false
watchInput()
function sound(){
 if(prefs.muted||!prefs.voice||!prefs.sfx)director?.stop()
 if(!startedAudio)return
 if(screen==='film'||screen==='prologue'||stage.active){record.mix(0,0);return}
 record.mix(prefs.muted?0:prefs.music,prefs.muted?0:prefs.sfx,stage.introHeard)
}
function gesture(e){
 if(stage.active||prefs.muted||e?.target?.closest?.('[data-a="mute"],[data-a="film"],[data-a="replayIdent"]'))return
 if(!startedAudio){initSound();startedAudio=true;sound()}
 else record.wake()
}
for(let ev of ['pointerdown','keydown'])document.addEventListener(ev,gesture,true)
const savePrefs=()=>put('prefs',prefs)
const showToast=(m)=>{clearTimeout(timer);$('toast').textContent=m;$('toast').classList.add('show');timer=setTimeout(()=>$('toast').classList.remove('show'),3800)}
function tools(){
 const moving=!reduceMotion.matches&&prefs.motion!==false
 $('tools').innerHTML=ib('mute',prefs.muted?'mute':'audio',prefs.muted?'Enable audio':'Mute audio')+
  (reduceMotion.matches?'':ib('motion',moving?'pause':'play',moving?'Pause menu animation':'Play menu animation'))+
  ib('settings','settings','Settings')+ib('full','full','Fullscreen')
}
reduceMotion.addEventListener('change',tools)
tools()
document.addEventListener('pointerover',e=>{if(startedAudio&&e.target.closest?.('#menu button,.panelBtn')&&e.pointerType==='mouse')cue('hover')})
function menu(){
 $('home').hidden=false;$('game').hidden=true
 const slot=get('save'),saved=slot?.s
 const choices=[
  ...(saved?[[siteOf(slot.opts)?'Continue expedition':'Continue skirmish','continue']]:[]),
  [saved?'New skirmish':'Skirmish','solo'],
  ['Expeditions','expeditions','Atlas'],
  ['The Crossing','episodeMenu','Mission'],
  ['Multiplayer','online'],['War room','war'],['Field manual','manual']
 ]
 $('menu').innerHTML=`<h1 aria-label="2086 · The Wars Before Us">${logo}</h1>
 <div class="horizon" aria-hidden="true"></div>
 <nav class="routes" aria-label="Main menu">${choices.map(([label,key,sub])=>
   btn(`<i aria-hidden="true"></i>${label}${sub?'<small>'+sub+'</small>':''}`,key)
 ).join('')}</nav>`
 attachMark($('menu'))
 stage.scene(true)
}
function saveKey(s,opts=battle?.opts){return opts?.history61?'history61':s?.crossing?'episode':'save'}
function episodeMenu(){
 loadForge();ensureArt()
 if(screen==='film')close()
 if(battle){exit()}
 prepareTerrain(3,false,initialEpisode(0).s)
 panel('The crossing','The Seventh Day   /   Story mission',briefing(get('episode')),'briefing')
}
let cutToken=0
function playEpisode(p,withIntro=true){
 const data=initialEpisode(p),key=++cutToken
 const begin=()=>{
  if(cutToken!==key)return
  cutToken++
  if(screen==='prologue')close()
  put('episode',data)
  launch(data.opts,p,null,data)
 }
 if(!withIntro||!prefs.flyover){begin();return}
 prepareTerrain(3,false,initialEpisode(0).s)
 panel('The crossing','Day Seven',`<video autoplay id="reel" playsinline preload="auto" src="/firstlight/crossing.mp4"><track kind="captions" label="English" srclang="en" src="/firstlight/crossing.vtt" default></video><button id="skipIntro">Skip intro   ›</button>`,'prologue',null)
 const v=$('reel')
 v.muted=prefs.muted;v.volume=.85;record.mix(0,0)
 $('skipIntro').onclick=begin;v.onended=begin;v.onerror=begin
 v.play().catch(begin)
 setTimeout(()=>{if(key===cutToken&&screen==='prologue'&&v.currentTime<.25)begin()},4000)
}
function continueFrom(key){
 const o=get(key)
 if(!o?.s)return
 if(o.format!==2)o.tape={origin:structuredClone(o.s),orders:{},clashes:[]}
 launch(o.opts,o.p||0,null,o,key==='save'&&o.opts?.afterAction&&!o.opts.takeover?'resume':'')
}
function panel(title,sub,html,kind='',back='close'){
 screen=kind; $('game').inert=true;$('home').inert=true;$('veil').hidden=false;$('modal').className=kind
 $('modal').innerHTML=`<header><div><span class="eyebrow">${sub}</span><h2 id="screenTitle">${title}</h2></div>${back?ib(back,'close','Close'):''}</header>${html}`
 $('modal').scrollTop=0
 if(!$('modal').contains(document.activeElement))$('modal').focus({preventScroll:true})
 stage.scene(!battle,kind)
 if(battle){battle.cancelGesture();battle.blocked=true}
}
let player=null
function close(){if(screen==='result')return;if(player){player.stop();player=null}if(screen==='film'||screen==='prologue'){$('reel')?.pause();screen='';sound()}screen='';$('home').inert=false;$('game').inert=false;$('veil').hidden=true;$('modal').replaceChildren();stage.scene(!battle); if(battle){battle.blocked=false;battle.pressed.clear();battle.last=performance.now()}}
function settings(){
 panel('Settings','Preferences',`<div class="rows"><label>Graphics<select data-pref="quality">${['Auto','Essential','Enhanced','Cinematic'].map(n=>'<option value="'+n.toLowerCase()+'" '+((prefs.quality||'auto')===n.toLowerCase()?'selected':'')+'>'+n+'</option>').join('')}</select></label><p class="detailNote">Auto adjusts surface detail, weather and particles during play. Map resolution and controls stay the same.</p>
 <label>Ember Basin<select data-pref="ember">${['A','B','C'].map((v,i)=>'<option value="'+v+'" '+(prefs.ember===v?'selected':'')+'>'+['A · Classic','B · Satellite','C · Detailed'][i]+'</option>').join('')}</select></label>
 <div class="emberInfo"><button data-a="compareTerrain">Compare terrain</button><p class="detailNote">Applies next time Ember Basin loads.<br>Contains modified Copernicus Sentinel data 2025.</p></div>${record.controls()}${[['music','Music'],['sfx','Sound effects'],['pan','Camera speed']].map(([k,l])=>`<label>${l}<input type="range" data-pref="${k}" min="${k==='pan'?0.4:0}" step=".01" max="${k==='pan'?2:1}" value="${prefs[k]}"><b>${Math.round(100*prefs[k])}%</b></label>`).join('')}
 ${[['voice','Command voice'],['flyover','Intro and flyover'],['edge','Edge scrolling'],['hints','Command tips'],['shake','Screen shake'],...(typeof navigator.vibrate==='function'?[['haptic','Touch vibration']]:[]),['meter','Performance display'],['muted','Mute all audio']].map(([k,l])=>`<label>${l}<input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}></label>`).join('')}</div>
 ${battle?'':'<div class="credits">'+btn('Replay intro','replayIdent','play')+'<p class="detailNote">2086 · The Wars Before Us</p></div>'}<footer>${btn('Fullscreen','full','full')}${btn('Done','close','check','primary')}</footer>`,'settings')
 record.label()
}
document.addEventListener('input',e=>{
 let t=e.target,k=t.dataset.pref
 if(t.id==='trackPick')record.choose(+t.value)
 if(k==='score')record.retry()
 if(k){prefs[k]=t.type==='checkbox'?t.checked:(k==='quality'||k==='score')?t.value:k==='ember'?setEmber(t.value):+t.value;
 if(k==='haptic'&&prefs.haptic&&controlScheme()==='touch')try{navigator.vibrate(14)}catch{}
 if(k==='meter'&&battle){$('performance').hidden=!prefs.meter;battle.perf=null}
 if(k==='hints'&&battle)battle.lesson?.reset(prefs.hints,true)
 if(t.type==='range'){t.nextElementSibling.textContent=Math.round(100*prefs[k])+'%';if(k!=='pan'){prefs.muted=false;document.querySelector('[data-pref="muted"]').checked=false}}gesture();sound();tools();savePrefs()}
 if(t.id==='name'){prefs.name=t.value;savePrefs()}
 if(t.id==='code'){
  let x=$('join'),clean=roomCode(t.value)
  if(clean)t.value=clean
  if(x)x.disabled=!clean
  let alt=$('altSeat');if(alt){alt.hidden=!net?.hasSeat(clean);if(alt.hidden)$('guest').checked=false}
 }
})
function cinematic(){
 panel('The Seventh Day','Helix   /   Battle story   /   03:24',filmPanel(),'film')
 record.mix(0,0)
 const v=$('reel');v.muted=prefs.muted;v.volume=.84
 player=screenFilm(v)
}
let studyFaction,studyEpoch=2
function rememberTech(){
 if(!battle?.s.astra||battle.review||battle.practice)return
 const old=get('researchLog'),next=historyAfter(old,battle.s,battle.p)
 if(JSON.stringify(old)!==JSON.stringify(next))put('researchLog',next)
}
function manual(tab='orders',refresh=false){
 const touch=controlScheme()==='touch'
 if(tab==='field'||tab==='arsenal'){loadForge();ensureArt()}
 const rows=touch?touchGuide.slice():[['Tactical map','A powered Satellite unlocks the minimap and V opens the tactical chart. Only surveyed ground appears. Scroll to zoom, drag to pan and click to look. Choose Fit to see the whole field. Right-click to send selected units. Hold Shift to queue a route.'],['Tier II','T opens your faction arsenal. Click the small unit count to locate your forces. Hover over a tile to inspect it. On a classic map, build Barracks, Factory and Radar to unlock it.'],['Load & unload','Select troops, choose Load (L), then select a friendly APC, Lift or Landing Craft. APCs carry up to four infantry. Move the transport to open land and choose Unload (X).'],['Mole','Send the Mole to clear land. Choose Deploy (E) to raise a forward war factory.'],['Camera view','C follows selected units with the interface hidden. Click a visible unit to follow it. Drag to pan. Press C or the camera button again for commands.'],['Select','Left-click or drag a box. Shift adds or removes units. Double-click or Ctrl-click to select one type in view.'],['Give orders','Right-click to move, fight, harvest or set a rally point. Press M to force a move. You can also click a command, then left-click its destination.'],['Attack move','Press A, then click a destination. Your squad will engage on its way. Press S to stop.'],['Quick routes','Hold Shift and right-click terrain or the minimap to queue up to eight destinations. For a fighting advance, press A before adding each stop.'],['Squad types','Click a unit portrait above a mixed selection to isolate that type. In short windows, click Types to see the portraits. Shift-click to remove the type from your selection.'],['Distress','Press G to jump to an attack. When the Core is threatened, G selects it for repairs or emergency defence.'],['Camera','Arrows move selected troops. With no troops selected they move the camera. Hold Shift with the arrows to pan at any time. Middle-drag to pan and scroll to zoom around the cursor. Space centres on your Core.'],['Tempo','Click 1× for a choice of solo speeds, including 0.5× for practice. Multiplayer always runs at normal speed.'],['Performance','Press I for the browser’s animation callback rate and average time to update and draw. When callbacks slow, an independent timer keeps play moving. Press I again to hide.'],['Groups','Alt or Ctrl + 1–9 saves a squad. You can also click + Squad. Press its number twice to centre it. Right-click a squad number to clear it. F selects the army.'],['Construction','B opens structures and U opens units. Choose a building. The dashed line marks build range. Defences suggest a site. A blocked click offers clear ground nearby. Press Build to accept or use Find site. Click a clear site to build. Shift repeats placement. Drag a line to build walls. Find berth shows a Dock location. Right-click cancels.'],['Production','Click a unit to queue it. Shift-click to train up to five. Select its producer to see the queue. Right-click a unit tile to cancel its last queued order.']]
 if(!touch)rows.unshift(
  ['Orders','Press O or choose Orders with or without a selection. Choose All of type, In view or Add one to refine your force. New squad saves it for one-click recall.'],
  ['Guard','Select troops, choose Guard and click ground or a friendly building. They will intercept attackers and return to their post.'],
  ['Waypoints','Open Orders, choose Waypoints and plot up to eight stops on the field or minimap. Undo removes the last stop. Go sends the squad.'],
  ['Garrison','Select infantry and right-click a vacant or friendly City Block to move inside. Choose Evacuate on an occupied block to bring the squad out.'],
  ['Engineers','Select an Engineer and choose Fortify for a friendly building or Capture for an enemy building or ground unit. Stay in contact until the transfer completes.']
 )
 if(!battle||battle.s.series>=9)rows.splice(2,0,
  ['Withdraw','In a new Standard battle, select up to eight infantry, open Orders and choose Silent withdrawal or Covering fire. Pick an exit. One fit soldier with a clear shot can pause for up to 0.4 seconds to cover the rest. Without a suitable gun everyone leaves quietly. Switch off Use Smoke if ready to save your screen. Attack overrides silence.'],
  ['Smoke screen','In Standard, select infantry and choose Orders → Smoke. The first soldier deploys on dry ground. In new battles up to eight selected rifles hold fire together while you choose Move. A screen lasts 12.5 to 17 seconds and takes a minute to recharge. Only quiet infantry and Buggies inside can hide. Firing exposes them for 2.5 seconds. Detectors and nearby enemies can spot them.'],
  ['Dig in','Select an Engineer and choose Orders → Dig in. The first Engineer cuts an earthwork at their feet for 75 credits. It protects like a crater for 45 seconds. One dig per side every 20 seconds.'],
  ['Broken ground','Destroyed hulls and walls shelter infantry from direct fire and some blast fragments. Stay on the far side. Select infantry to see gold corners during the 90-second protection window. Scars can outlast cover.']
 )
 if(!battle||battle.s.series>=8)rows.splice(2,0,
  ['Bring the wing home','During the final 20 seconds of a Standard ceasefire, the fighter count shows idle pilots over seven tiles from home. Choose the count or select the Core, then Recall. They attack-move home, leaving their old patrol uncovered. The count is a readiness check and reveals no enemy location.'],
  ['Take cover','In Standard, select armed infantry and open Orders. Up to eight try for safer positions within 3.6 tiles against a visible threat. A new move overrides the dash.'],
  ['Shell craters','Heavy artillery and orbital strikes leave up to 16 pits on dry land for 45 seconds. Select infantry to see the remaining time on each rim. A pit cuts distant direct fire by 30%. Close fire, aircraft and shells bypass it. The strongest cover applies.'],
  ['Field notes','Open the Officer record for discoveries and narrow escapes. Take two different Spires in Standard to piece together the buried roll. Replay marked moments after a solo game.'],
  ['Follow the fight','Choose the camera to follow your selection and frame its visible opponent. Zoom to take control of framing. Drag to release. Reduced motion keeps single-unit framing.']
 )
 if(!battle||battle.s.series>=7)rows.splice(3,0,
  ...(!battle||battle.s.spireRace?[['Spire Race','In a solo Standard match on Ember Basin or The Long Reach, choose Spire Race before deploying. Each Spire held from 30:00 to 45:00 earns one point per second. The highest score among surviving Cores wins. Ties draw. The last Core wins immediately. Pause to see scores.']]:[]),
  ['Field Mend','In Standard, select a visible enemy Core after witnessing Field Mend. A timer shows how long its 90-second recharge lasts. Ordinary repairs still work.'],
  ['Foundry on The Long Reach','A powered Reactor repairs friendly structures and ground vehicles within eight tiles after five seconds without firing or taking a hit. Keep damage coming or cut the power.'],
  ['Plot a detour','If a squad stalls twice near the same spot, choose Plot detour. Place up to eight waypoints, then choose Go. Troops with new orders keep them.'],
  ['Home guard','When your recording reaches the Core, choose Home guard before reconstruction finishes. For 20 seconds your officer can fire without chasing a retreating enemy. A direct order ends the watch immediately.'],
  ['Intercept','During a Standard air raid, choose Defend, then Intercept. All listed home fighters within 12 tiles switch from automatic guard to pursue visible Bellwethers. Posted pilots and direct orders stay in place. Chasing bombers can leave your Core exposed. Repair and Recall are separate orders.']
 )
 rows.splice(3,0,
  ['Plan an opening','Choose Build, Bulwark, then Opening. Move the draft and choose Compact or Wide. Turn it to face the road. Four walls cost 380. Add a Sentry for 460 more. Confirm orders the inner pair first. Each site must still be clear when work begins.'],
  ['Air raids','Watch for aircraft near your Core as the ceasefire ends. Choose Defend to find it. Powered Flak can break the second strike of clustered Veils. In Standard, Recall sends idle fighters home. Repair the Core while they close in.'],
  ['Core shield','In the first 30 seconds of combat, a Core that drops to 75% health triggers a shield once. It absorbs 75% of incoming damage for four seconds. Use that time to repair or call for help.'],
  ['Ground mist','Zoom in to see below high cloud. In Standard, mist banks can form on Ember Basin and The Long Reach. Move combat infantry or Skimmers inside to set an ambush. Firing exposes them for four seconds. Scout the edge before crossing.'],
  ['Field works','In a skirmish, send an Engineer into a City Block. Secure the streets to build up to four Bulwarks and one Sentry or Flak nearby. A nearby rival can interrupt work. Evacuation stops new orders. Paid defences stay until sold or destroyed.']
 )
 const portrait=(k,v)=>{
  const img=`<span class="portraitPlate"><canvas data-type="${k}" width="160" height="112"></canvas></span>`
  return catalog.includes(k)?`<button data-a="hangar:${k}" aria-label="Inspect ${v.name} in 3D" style="position:relative;display:flex;padding:0">${img}<span style="position:absolute;bottom:0;right:0;font:11px Code;padding:3px;background:#051313df;color:var(--teal)">3D</span></button>`:img
 }
 let content=tab==='field'?Object.entries(D).map(([k,v])=>`<article>${portrait(k,v)}<div><b>${v.faction!=null?FACTIONS[v.faction].name+" / ":""}${v.name} ${v.cost?' · '+v.cost:''}</b><p>${v.desc}</p></div></article>`).join(''):tab==='orders'?`<p class="intro">Protect your Core and destroy both opponents. In Dominion you can also win by holding six Spires for 90 consecutive seconds. The Crossing has its own 45-second objective.${battle?.s.spireRace?' In Spire Race the highest surviving score wins at 45:00.':''}</p>`+[
 ['01  Choose your opening','Check the opening ceasefire before launch. Blitz lasts 10 minutes and opens with 90 seconds of peace. Standard lets you choose a 90-second or 4½-minute opening. Build a Reactor, a Refinery and Barracks, then scout for rival bases. Choose an older map for a faster start. '+openingControls()+'.'],
 ['Officers','Choose the flag beside Research to locate your officer. A chevron marks them in the field. At one, three and six kills they earn a promotion. Open Service history in the War room to review routes and losses.'],
 ['Field memory','Give a fighting advance or a guard order. Soldiers may find shelter or cover each other under fire. Select one to see their task. Move, Stop or a direct attack takes priority. Try The Rear Guard in the War room.'],
 ['Memory rescue','If your officer falls, escort the drone. Keep an armed friendly within five tiles of the recording for two seconds to shield the pickup from anti-air fire. Survey an ancient site, reach Epoch III, power a Research Centre and free one unit slot. The archive takes 15 seconds to restore the officer once. Practise in War room → Last Signal.'],
 ['Field initiative','Order three or more infantry to Guard ground near an available City Block. Some can take cover while at least two keep watch. Idle troops and assault groups can evade incoming salvos or briefly fall back under fire. Give a direct order to take over.'],
 ['Research and artillery','Choose Research to develop two branches. A powered Research Centre unlocks III. Survey and operate ancient sites to advance further. See Arsenal for all five epochs and the Late Salvo.'],
 ['02  Cross the islands','Kestrel Marines, Tide and Peregrine can all cross water. A Lift carries four land units and a Landing Craft carries six. Choose Attack, then select a bridge to open its channel to ships.'],
 ['03  Command your faction','On The Long Reach, Kestrel claims Spires in three seconds and can launch aircraft before Radar. Foundry repairs armour and buildings near powered Reactors. Helix can build Radar before its Factory to extend construction range.'],
 ['04  Establish a foothold','Scout beyond your turquoise starting fields. Gold flux on The Long Reach pays 50% more. Capture a nearby Spire, select it to place a Refinery and train a local Harvester. A working Harvester under fire heads back at 70% health.'],
 ['Scout before you strike','Unknown ground is hidden. Explored territory stays on your chart, but moving enemies disappear beyond sight. Send scouts out in different directions.'],
 ['Satellite link','Build Radar, then a Satellite for 640 credits and 20 power. It unlocks the minimap and tactical map. Losing power or your last Satellite cuts the link.'],
 ['Roads','Ground troops move 20% faster on permanent roads and intact bridges. The stronger temporary boost from a Goliath trail or a Peregrine landing takes precedence.'],
 ['05  Take the spires','Send troops within the ring of a neutral Flux Spire. Hold it uncontested for six seconds for credits, power, five extra unit slots and land to build on.'],
 ['06  Expand your grid','A Factory builds vehicles. Radar unlocks the Atlas and Tempest. On The Long Reach keep the entire chain online. A missing prerequisite or power deficit pauses training. Rebuild or restore power to resume.'],
 ['Ambush','High cloud thins as you zoom in. On some days, mist lingers at ground level. Hide light troops inside, watch the exits and scout the approach. A firing unit gives away its position.'],
 ['07  Defend a city block','In new skirmishes and online matches, up to ten infantry can fire from a City Block. An Engineer has a separate place inside and strengthens the block. In new Standard games the top floor fails at 60% health and the foundations at 25%. Choose Evacuate early. Automatic escape takes time and anyone trapped dies.'],
 ['08  Fortify buildings','Train an unarmed Engineer at the Barracks for 280 credits. Fortify a completed building for 30 seconds to increase its effective health by up to 50%.'],
 ['09  Capture enemy technology','After any ceasefire, an Engineer needs three seconds of contact to capture a ground unit and five for a finished building. You lose the Engineer when the capture succeeds. A captured Factory can produce the opposing faction’s units if you meet their requirements. Cores, Spires, bridges, loaded transports and occupied City Blocks cannot be captured.'],
 ['10  Win the three-way fight','Scout the other starting positions. Pull defenders away from a Core by intercepting its Harvesters. Let the other factions clash, then move in.']
 ].map(([h,t])=>`<article><div><b>${h}</b><p>${t}</p></div></article>`).join(''):rows.map(([h,t])=>`<article><b style="min-width:25%">${h}</b><p>${t}</p></article>`).join('')
 if(tab==='arsenal'){
  rememberTech()
  content=guide(studyFaction??battle?.me.faction??prefs.faction,studyEpoch,battle?.s.map??prefs.map,get('researchLog'))
 }
 if(tab==='atlas')content=expeditionGuide()
 if(refresh){$('manualText').innerHTML=content;return}
 panel('Field manual','Operations',`<nav>${['orders','controls','field','arsenal','atlas'].map((k,i)=>btn(['First orders','Controls','Field guide','Arsenal','Missions'][i],'manual:'+k,'',tab===k?'on':'')).join('')}</nav><div class="manualList">${tab==='controls'&&battle&&!battle.review&&!battle.practice&&!battle.s.crossing?btn('Show first orders again','retrain','aim'):''}<div id="manualText" style="display:contents">${content}</div></div>`,'manual')
 const title=$('modal').querySelector('header')
 const open=document.createElement('button')
 open.dataset.a='hangar:miner';open.textContent='3D Hangar'
 open.className='openHangar'
 title.insertBefore(open,title.lastElementChild)
 if(tab==='field'||tab==='arsenal')portraits()
}
function factionInfo(){return roster(prefs.faction,screen==='joinMode'?prefs.map:match().map,screen==='joinMode')}
// Yield between batches so opening the map picker does not synchronously
// sample eleven coastlines. Drop detached canvases on tab changes or deploy.
// Coalesce repeated updates for the same canvas, including a late atlas.
const pendingPaints=new Map(),finishedPortraits=new WeakSet()
let pendingFrame=0
function queuePaint(cv,paint){
 pendingPaints.set(cv,paint)
 if(!pendingFrame)pendingFrame=requestAnimationFrame(flushPaints)
}
function flushPaints(){
 pendingFrame=0
 const start=performance.now()
 for(const [cv,paint] of pendingPaints){
  pendingPaints.delete(cv)
  if(!cv.isConnected)continue
  paint()
  if(performance.now()-start>4)break
 }
 if(pendingPaints.size)pendingFrame=requestAnimationFrame(flushPaints)
}
function portraits(index,allowFallback=false){
 const modal=$('modal')
 let pending=false
 for(const cv of modal.querySelectorAll('canvas[data-roster],canvas[data-type]')){
  const kind=cv.dataset.roster||cv.dataset.type
  if(finishedPortraits.has(cv)||!matchesSheet(kind,index))continue
  if(!allowFallback&&!isArtReady(kind)){pending=true;continue}
  const color=col(cv.dataset.roster?prefs.faction:D[kind]?.faction??(cv.closest('.techGuide')?studyFaction??battle?.me.faction??prefs.faction:prefs.faction))
  queuePaint(cv,()=>{
   paintIcon(cv,kind,color)
   if(isArtReady(kind)){finishedPortraits.add(cv);stage.portrait(cv,kind,color)}
  })
 }
 // One fallback pass per panel. A late decoded atlas can still upgrade it.
 if(pending&&index===undefined){
  const first=modal.firstElementChild
  setTimeout(()=>{if(first?.isConnected)portraits(undefined,true)},800)
 }
}
window.addEventListener('rift-art-ready',e=>portraits(e.sheetIndex))
function factionHTML(){return `<h3>Faction</h3><div class="factions">${FACTIONS.map((f,i)=>btn(mark(i,27)+f.name,'faction:'+i,'',prefs.faction===i?'on':'',`style="--tone:${col(i)}"`)).join('')}</div><div id="fdesc">${factionInfo()}</div>`}
function fieldInfo(){
 const m=MAPS[prefs.map],crown=prefs.map===9
 return `<div id="fieldIntel"><div class="locator"><canvas id="mapLarge" width="400" height="260"></canvas></div><div><span>${prefs.map===10?'240 × 240   /   9 BRIDGES':crown?'120 × 120   /   9 BRIDGES':'80 × 80   /   '+([3,4,6,7,8].includes(prefs.map)?'COAST':'INLAND')}</span><strong>${m.name}</strong><p>${prefs.map===0?'Scout the Market for ground mist. Garrison an Engineer to fortify a block.':prefs.map===10?'Nine possible starts. Scout for hidden Cores, gold and patches of mist. Hold Spires to open new mines.':m.desc}</p></div></div>`
}
function conditions(){
 if(screen==='solo'&&[0,10].includes(prefs.map)&&draft.format==='standard'){
  const race=!!draft.spireRace
  const choice=(label,on)=>btn(label,'spireRace:'+Number(on),'',race===on?'on':'','aria-pressed="'+(race===on)+'"')
  return '<div class="twoModes"><div class="choices" role="group" aria-label="Victory condition">'+choice('Core victory',false)+choice('Spire Race · 45 min',true)+'</div><p>'+
   (race?'From 30:00 each Spire earns 1 point per second. At 45:00 the surviving leader wins. Ties draw. A lone Core wins immediately.':'No time limit. Destroy both rival Cores to win.')+'</p></div>'
 }
 if(prefs.map!==9||draft.format!=='standard')return ''
 return `<div class="twoModes"><div class="choices"><button data-a="victory:1" class="${prefs.dominion?'on':''}">Dominion</button><button data-a="victory:0" class="${!prefs.dominion?'on':''}">Annihilation</button></div><p>${prefs.dominion?'Hold 6 Spires for 90s after the truce or destroy both rival Cores.':'Destroy both rival Cores to win.'}</p></div>`
}
function chartPick(){
 const slow=prefs.map===10
 const rivals=document.querySelector('[data-a=rivals]'),hint=document.querySelector('.rivalHint')
 if(rivals){
   rivals.hidden=slow;hint.hidden=slow
   if(slow&&prefs.rivals){
    prefs.rivals=false;rivals.classList.remove('on')
    document.querySelector('[data-a="difficulty:'+prefs.difficulty+'"]')?.classList.add('on')
    savePrefs()
   }
 }
 $('mdesc').innerHTML=fieldInfo()
 const cv=$('mapLarge')
 queuePaint(cv,()=>theatreCard(cv,prefs.map))
 $('conditions').innerHTML=conditions()
}
function mapHTML(solo=false){return `<h3>Battlefield</h3><div id="mdesc"></div>
 <div class="maps">${picker.map(i=>btn(`<canvas width="202" height="115" data-map="${i}"></canvas><span>${MAPS[i].name}</span>`,'map:'+i,'',prefs.map===i?'on':'')).join('')}</div>
 <div id="conditions"></div>
 <h3>Opening force</h3><div class="choices opener" id="openers">${opener()}</div>
 ${levels(solo)}`}
function levels(solo){return `<h3>${solo?'Opponents':'AI difficulty'}</h3><div class="choices levels">${hints.map((l,i)=>btn(l,'difficulty:'+i,'',prefs.difficulty===i&&!(solo&&prefs.rivals)?'on':'')).join('')}${solo?btn('Rivals','rivals','',prefs.rivals?'on':''):''}</div>${solo?'<p class="minor rivalHint">Choose Rivals to face the commanders from the War Room.</p>':''}`}
function opener(){
 if(prefs.map===10)return '<div class="foundation"><b>'+time(match().truce)+'</b><span>Ceasefire · Build a Refinery for your armoured Harvester. Scout for gold flux worth 50% more before weapons go live.</span></div>'
 return btn(prefs.map>=3?'Advanced · Tier II':'Classic · Core','opening:0','',!prefs.pioneer?'on':'')+btn('Pioneer · Infantry & APC','opening:1','',prefs.pioneer?'on':'')}
const nameField=()=>`<label class="label">Callsign<input id="name" maxlength="16" autocomplete="off" value="${esc(prefs.name)}" placeholder="Commander"></label>`
let joinCode=''
function setup(k,focus=''){
 loadForge();ensureArt()
 screen=k
 const solo=k==='solo',join=k==='joinMode',o=match(),site=!join&&siteOf(o)
 const title=join?'Join room':!solo?'Create room':site?'Expeditions':'Skirmish'
 const status=solo?'Free-for-all   /   2 AI rivals':'Online   /   Private match'
 const post=solo&&site&&o.theatre===4?'<label class="spur57">Core approach<select id="spur57"><option value="-1">Random</option><option value="1">West · near Pit spur</option><option value="2">East · near Siding</option><option value="0">South · longer approach</option></select></label>':''
 const unit=(solo?'':nameField())+factionHTML()+(site?firstPosting(o.theatre):'')+post
 const hostLink=site?btn(solo?'Create a room':'Solo play',solo?'atlasHost':'atlasSolo',solo?'multi':'solo'):''
 let body=join?'':formatTabs(o)
 if(site){
  body+='<div class="configuration atlasLayout">'+atlas(o)+'<section class="atlasUnit">'+unit+levels(solo)+'</section></div>'+
    '<div class="atlasLinks">'+(o.theatre===0&&solo?drills():'<p>Follow leads between battles. Every new command starts fresh.</p>')+btn('Evidence journal','evidence','book')+hostLink+'</div>'
 }else{
  const options=join?`<label class="label">Code or invite link<input id="code" maxlength="1024" autocapitalize="characters" autocomplete="off" placeholder="8 characters" value="${esc(joinCode)}"></label><label id="altSeat" class="minor" ${net?.hasSeat(joinCode)?"":"hidden"}><input type="checkbox" id="guest"> Use another seat in this tab</label>`:mapHTML(solo)
  body+=(join?'':'<div id="rules">'+modeNote(o)+'</div>')+'<div class="configuration"><section>'+unit+'</section><section>'+options+'</section></div>'
 }
 const end=solo?btn('Deploy','deploy','play','primary'):join?btn('Join room','join','multi','primary',`id="join" ${joinCode.length===8?'':'disabled'}`):btn('Create room','host','plus','primary')
 const warn=get('save')?.s?'Replaces your save.':''
 panel(title,status,'<div class="battleRoll">'+body+`</div><footer>${solo?`<span class="minor"><b id="battleChoice">${esc(campaignName(o))} · ${time(o.truce)}</b> ${warn}</span>`:btn('Back','online')}${end}</footer>`,k)
 portraits()
 if(!join&&!site){
  queuePaint($('mdesc'),()=>prepareTerrain(prefs.map,prefs.pioneer))
  chartPick()
  paintPreviews()
 }
 if(focus)$('modal').querySelector(focus)?.focus({preventScroll:true})
}
function configure(k,format='standard',i=prefs.theatre){
 draft={format,truce:2700,theatre:atlasIndex(i)}
 setup(k)
}
function chooseTheatre(i,select=false){
 prefs.theatre=draft.theatre=atlasIndex(i)
 draft.format='expedition'
 savePrefs()
 setup(screen,select?'#theatrePick':'[data-a="theatre:'+draft.theatre+'"]')
}
function paintPreviews(){
 for(const cv of $('modal').querySelectorAll('.maps canvas')){
  queuePaint(cv,()=>theatreCard(cv,+cv.dataset.map))
 }
}
function online(){
 if(!net)net=network()
 const c=net.savedCode()
 panel('Multiplayer','Online   /   Three seats',`<p class="intro">Create a room and send the link to two friends. Anyone with the link can join an open seat. AI fills vacant seats at launch.</p><div class="stack">${c?btn('Reconnect · '+esc(c),'resumeNet','ping'):''}${btn('Create room','hostMode','plus','primary')}${btn('Join with code','joinMode','multi')}</div>`,'online')
}
function network(){
 let n=new Network({
  onFinish:(s,opts,p,orders)=>{
    if(n!==net)return
    evidenceResult({s,opts,p,net:n,me:s.players[p]})
    const roll=report86(s,p,true)
    lastTape={opts,p,orders,clashes:[],origin:null,end:s.tick,format:2}
    const stored=put('replay',lastTape)
    retain86(roll,get,put)
    showToast((s.winner===p?'Victory':s.winner===-1?'Stalemate':'Defeat')+' · '+(stored?'Recovered in War room':'Recording available until reload'))
  },
  onRoom:r=>{if(net!==n)return;if(r.phase==='playing'&&battle&&screen==='result'&&battle.s.winner!==null&&(r.host===battle.p)!==!!document.querySelector('[data-a=rematch]'))result(true);if(r.phase==='lobby'){matchToken++;$('loading').hidden=true;if(battle){battle.dispose();battle=null;menu()}lobby(r)}},
  onStart:(opts,seat)=>{if(net===n)launch(opts,seat,n)},
  onError:m=>{if(net===n){if(n.status==='offline')exit();showToast(String(m))}}
 });return n
}
function lobby(r){
 prepareTerrain(r.map,r.pioneer)
 let host=net.seat===r.host,me=r.players[net.seat],ready=r.players.every((p,i)=>!p||i===r.host||(!p.offline&&p.ready))
 const current=['rift-23','rift-22','rift-21','rift-20','rift-19','rift-18','rift-17','rift-16','rift-15','rift-14','rift-13','rift-12'].includes(r.version),atlas=current&&siteOf(r)
 const battlefield=atlas?'':`<label>Battlefield<select id="hostMap">${picker.filter(i=>i!==10||current||['rift-6','rift-7','rift-8','rift-9','rift-10','rift-11'].includes(r.version)).map(i=>`<option value="${i}" ${r.map===i?'selected':''}>${MAPS[i].name}</option>`).join('')}</select></label>${r.map===10?'':`<label>Opening<select id="hostOpening"><option value="0" ${!r.pioneer?'selected':''}>${r.map>=3?'Advanced':'Classic'}</option><option value="1" ${r.pioneer?'selected':''}>Pioneer</option></select></label>`}${r.map===9&&(!current||r.format==='standard')?`<label>Victory<select id="hostRule"><option value="1" ${r.dominion?'selected':''}>Dominion</option><option value="0" ${r.dominion?'':'selected'}>Annihilation</option></select></label>`:''}`
 const opener=r.map===10||r.pioneer?'Pioneer':r.map>=3?'Advanced':'Classic'
 const legacy=(['rift-9','rift-10','rift-11'].includes(r.version)?'04:30 ceasefire · '+opener:r.map===10?'3 min ceasefire':opener)+(r.map===9?'   /   '+(r.dominion?'Dominion':'Annihilation'):'')
 panel('Match room',campaignName(r)+'   /   '+hints[r.difficulty]+' AI   /   '+(current?opener:legacy),`<div class="invite"><div><span class="eyebrow">Room code</span><strong>${esc(r.code)}</strong></div>${btn('Copy invite','copy','copy')}</div><p class="minor">Share the link or room code to invite the other generals. If the host disconnects, control transfers after 45 seconds.</p>
 <div class="roomPick"><label>My faction<select id="seatChoice">${FACTIONS.map((f,i)=>`<option value="${i}" ${me?.faction===i?'selected':''}>${f.name}</option>`).join('')}</select></label>${host?(current?formatEditor(r):'')+battlefield:''}</div>
 ${current?roomBrief(r):r.map===10?'<p class="minor">Build and scout during the ceasefire. Search nine landing sites for two hidden Cores. Last Core standing wins.</p>':r.dominion?'<p class="minor">Hold any six Spires for 90 seconds '+(['rift-9','rift-10','rift-11'].includes(r.version)?'after the ceasefire ':'')+'or destroy both enemy Cores.</p>':''}
 ${[0,1,2].map(i=>{let p=r.players[i];return `<div class="seat" style="--c:${teamColors(r.players)[i]}">${p?mark(p.faction,35):icon('plus')}<div><b>${p?esc(p.name)+(i===net.seat?' (you)':''):'Open seat'}</b><small>${p?FACTIONS[p.faction].name:'AI at launch'}</small></div><span>${p?(p.offline?'Offline':i===r.host?'Host':p.ready?'Ready':'Waiting'):'Vacant'}</span>${host&&p&&i!==r.host?ib('kick:'+i,'close','Remove guest'):''}</div>`}).join('')}
 <footer>${btn('Leave','leave','exit')}${host?btn(ready?(r.players.every(Boolean)?'Start match':'Start with '+r.players.filter(x=>!x).length+' AI'):'Awaiting ready','startNet','play','primary',ready?'':'disabled'):btn(me?.ready?'Unready':'Ready','ready','check','primary')}</footer>`,'lobby',null)
}
document.addEventListener('change',e=>{
 if(e.target.id==='theatrePick')return chooseTheatre(+e.target.value,true)
 if(screen!=='lobby'||!net?.room)return
 if(e.target.id==='hostFormat')netAction('hostFormat',e.target.value)
 if(e.target.id==='hostTheatre'||e.target.id==='hostTruce')netAction(e.target.id,+e.target.value)
 if(e.target.id==='seatChoice')netAction('seatChoice',+e.target.value)
 if(e.target.id==='hostOpening')netAction('hostOpening',+e.target.value)
 if(e.target.id==='hostRule')netAction('hostRule',+e.target.value)
 if(e.target.id==='hostMap')netAction('hostMap',+e.target.value)
})
async function netAction(key,v){
 if(lobbyBusy){if(screen==='lobby'&&net?.room){lobby(net.room);showToast('Waiting for room update…')}return}
 lobbyBusy=true
 const waiting=[...document.querySelectorAll('#modal.lobby select,#modal.lobby button:not(:disabled),#modal.hostMode [data-a=host],#modal.joinMode [data-a=join]')]
 for(const field of waiting)field.disabled=true
 try{
  let profile={name:prefs.name.trim()||('Pilot '+Math.floor(100+Math.random()*900)),faction:prefs.faction}
  if(!net)net=network()
  if(key==='seatChoice')await net.faction(v)
  if(['hostRule','hostMap','hostOpening','hostFormat','hostTheatre','hostTruce'].includes(key)&&['rift-23','rift-22','rift-21','rift-20','rift-19','rift-18','rift-17','rift-16','rift-15','rift-14','rift-13','rift-12'].includes(net.room?.version)){
   const choice={...net.room}
   if(key==='hostFormat')Object.assign(choice,{format:v,truce:2700,theatre:atlasIndex(prefs.theatre)})
   if(key==='hostTheatre')choice.theatre=v
   if(key==='hostTruce')choice.truce=v
   if(key==='hostRule')choice.dominion=!!v
   if(key==='hostMap')choice.map=v
   if(key==='hostOpening')choice.pioneer=!!v
   await net.configure(matchOptions(choice))
  }else if(key==='hostRule')await net.configure({dominion:!!v})
  else if(key==='hostMap'||key==='hostOpening')await net.configure({map:key==='hostMap'?v:net.room.map,difficulty:net.room.difficulty,pioneer:key==='hostOpening'?!!v:!!net.room.pioneer})
  if(key==='host')await net.create({...profile,...match()})
  if(key==='join')await net.join(roomCode($('code').value),{...profile,another:!!$('guest')?.checked})
  if(key==='resumeNet')await net.resume(v||net.savedCode())
  if(key==='startNet')await net.start()
  if(key==='ready')await net.ready(!net.room.players[net.seat].ready)
  if(key==='kick')await net.kick(+v)
  if(key==='rematch')await net.rematch()
  if(key==='leave'){try{await net.leave();exit()}catch{showToast('Leave unconfirmed. Retry or reconnect to this room.')}}
 }catch(e){showToast(e.message||'Could not connect. Try again.')}finally{lobbyBusy=false;for(const field of waiting)if(field.isConnected)field.disabled=false}
}
function launch(opts,p=0,n=null,saved=null,event=''){
 loadForge();ensureArt()
 let token=++matchToken
 if(battle)battle.dispose()
 battle=null;screen='';close();$('loading').hidden=false;$('loadLabel').textContent=campaignName(opts)
 stage.scene(false)
 const s=saved?.s||createGame(opts)
 // Concurrent with terrain and the existing 120 ms loading transition.
 // A stalled or corrupt atlas never blocks the procedural fallback.
 const ready=Promise.allSettled([prepareTerrain(opts.map,s.pioneer,s),
  opts.rivals&&!n&&!saved?.review?prepareRivals():null,waitForge(300)])
 setTimeout(async()=>{
  try{
   const results=await ready
   if(token!==matchToken)return
   if(results[1].status==='rejected')throw Error('Check your connection and retry Rivals.')
   $('home').hidden=true;$('game').hidden=false
   director?.stop()
   director=direction(prefs,s,p,saved,record.voice)
   battle=new Battle(s,p,prefs,n,{...director,...(s.crossing?hooks():{}),pause,eliminated,result,exit,take,finishTrial,toast:showToast,save:()=>save(false)},saved)
   if(!saved||s.crossing&&!s.tick&&!saved.review)record.signature?.()
   battle.opts=s.map===10?{...opts,frontier:!!s.frontier}:opts
   attachMap(battle);journal(battle)
   if(saved?.start61){
    const {path,view,tick}=saved.start61
    if(path)change61(battle,path)
    if(view===2)swap61(battle)
    if(tick)battle.seekTo(tick)
   }
   if(saved?.focus59&&event==='take'){
    const unit=s.entities.find(q=>q.id===saved.focus59&&q.p===p)
    if(unit){battle.selected=[unit];battle.focus(unit);battle.nextHud=0}
   }
   if(!saved)noteDeparture(battle)
   if(battle.review&&saved.moment){
     battle.setBroadcast(false)
     battle.seekTo(Math.max(0,saved.moment.tick-(saved.moment.kind?100:50)),saved.moment)
     const mark=saved.moment
     battle.clip57=mark.kind?mark:battle.review.notes57?.find(n=>n.tick===mark.tick&&n.x===mark.x&&n.y===mark.y)
     if(battle.clip57?.id&&!battle.reduced)battle.setBroadcast(true)
   }
   if(battle.practice?.river)runRiver(battle)
   else if(battle.practice?.rear)setupRear(battle)
   else if(battle.practice?.signal)setupSignal(battle)
   else if(battle.practice?.market||battle.practice?.rangers||battle.practice?.half||battle.practice?.air56)battle.practice.mount(battle,panel)
   else if(battle.practice)setupTrial(battle)
   if(!n&&!saved?.review){
    if(!saved&&opts.afterAction)tally('start'+battle.me.faction)
    if(event)tally(event)
   }
   cue('start');if(s.crossing)beginMission(battle,director,!s.tick&&!saved?.review);else if(!saved)director.announce('start')
  }catch(e){console.error(e);showToast('Unable to deploy. '+e.message);menu()}
  $('loading').hidden=true
 },120)
}
let lastTape=get('replay')
if(lastTape?.format!==2)lastTape=null
// Long Reach recordings made before 2.6 have no rules revision.
if(lastTape?.opts?.map===10)lastTape.opts.frontier??=false
let theatre,scenarios,frontier,crownReplay,loadingTapes
async function loadTapes(then){
 const token=matchToken
 try{
  loadingTapes??=Promise.all([import('./replays.js'),import('./frontier-replays.js'),import('./crown-replay.js')])
  const parts=await loadingTapes
  scenarios=parts[0].scenarios;frontier=parts[1].frontier;crownReplay=parts[2].crownReplay
  theatre=[...scenarios,...frontier,crownReplay].sort((a,b)=>a.opts.map-b.opts.map)
  if(token===matchToken&&!battle&&!screen)then()
 }catch{loadingTapes=null;showToast('Recordings unavailable. Check your connection and try again.')}
}
const reelRows=tapes=>tapes.map(o=>{
 const i=o.opts.map
 return `<div class="record">${btn(MAPS[i].name+'   /   '+time(o.end),'review:'+i,'play',i===9?'primary':'')}${btn('Last stand','rescue:'+i,'aim','',`title="Save ${o.opts.players[o.rescue.seat].name} on ${MAPS[i].name}"`)}</div>`
}).join('')
function tally(key){
 const log=get('fieldLog')||{}
 if(log.off)return
 const date=new Date(),day=[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
 if(day!==log.lastDay){
  log.lastDay=day;log.days=(Number(log.days)||0)+1
 }
 log[key]=(Number(log[key])||0)+1
 put('fieldLog',log)
}
function fieldLog(){
 const log=get('fieldLog')||{}
 const count=k=>Number(log[k])||0
 return `<details class="fieldLog"><summary>Field log · ${log.off?'Paused':'This browser'}</summary>
  <p class="minor">Only this browser stores these counts and the last local play date. No names or uploads. Clearing totals keeps your saves and replays.</p>
  <table><thead><tr><th>Faction</th><th>Starts</th><th>Wins</th><th>Losses</th><th>Draws</th></tr></thead>
  <tbody>${FACTIONS.map((v,i)=>'<tr><td>'+v.name+'</td><td>'+count('start'+i)+'</td><td>'+count('win'+i)+'</td><td>'+count('loss'+i)+'</td><td>'+count('draw'+i)+'</td></tr>').join('')}</tbody></table>
  <p>Days played ${count('days')}${log.lastDay?' · Last played '+esc(log.lastDay):''}<br>
  Rematches ${count('rematch')} · Resumes ${count('resume')} · Takeovers ${count('take')}<br>
  Cores saved ${count('saved')} / ${count('rewind')} starts · Bridge wins ${count('hit')} / ${count('drill')} starts<br>
  Convoys through ${count('crossed')} / ${count('convoy')} starts<br>
  Rear Guard · ${count('readRight')} of ${count('readRight')+count('readMiss')} decisions recognised</p>
  <footer>${btn(log.off?'Resume log':'Pause log','log')}${btn('Clear totals','clearLog')}</footer></details>`
}
function updateLog(clear){
 const log=get('fieldLog')||{}
 if(!put('fieldLog',clear?{off:!!log.off}:{...log,off:!log.off}))return showToast('Storage unavailable')
 document.querySelector('.fieldLog').outerHTML=fieldLog()
 document.querySelector('.fieldLog').open=true
}
const homeRehearsal=true
const canRehearseHome=()=>homeRehearsal&&!battle&&!net?.room&&!lobbyBusy&&!reconstructing&&$('loading').hidden
async function rehearseHome(){
 const entry=$('modal').querySelector('[data-a="home54"]')
 // A hash, close or new session can replace this War room during the import.
 const current=()=>entry?.isConnected&&screen==='war'&&canRehearseHome()
 if(!current()||entry.hasAttribute('aria-busy'))return
 entry.setAttribute('aria-busy','true')
 try{
  const {homeDrill}=await import('./opening54.js')
  if(current())homeDrill(panel)
 }catch{
  if(current())showToast('Rehearsal unavailable. Reopen the War room to retry.')
 }finally{entry.removeAttribute('aria-busy')}
}
// Resolve local links against a journal already in this browser. Nothing
// supplied in a URL is allowed to add orders or replace a stored save.
function recordings61(){
 const o=get('save'),list=lastTape?.story61?.cards?.length?[lastTape]:[]
 if(o?.format===2&&o.s&&o.tape?.story61?.cards?.length&&o.tape.story61.key!==lastTape?.story61?.key)
  list.push({...o.tape,opts:o.opts,p:o.p,end:o.s.tick,format:2})
 return list
}
function gallery61(){
 return recordings61().map(t=>{
  const links=t.story61.cards.map(m=>btn(esc(m.actor+' · '+m.title)+' · '+time(m.tick),'watch61:'+t.story61.key+'-'+m.tick+'-'+m.id,'play')).join('')
  return '<section class="bridgeDrill"><h3>'+(t===lastTape?'Last match':'Current save')+' · Field recordings</h3><div class="stack">'+links+'</div><p>Take command before the turn, or export a clip. Links stay in this browser while the recording is here.</p></section>'
 }).join('')
}
function watch61(key){
 if(battle||net?.room||!/^\w{1,24}-\d+-\d+$/.test(key))return
 const t=recordings61().find(v=>v.story61.key===key.split('-')[0])
 const m=t?.story61.cards.find(v=>t.story61.key+'-'+v.tick+'-'+v.id===key)
 if(!m){showToast('This recording needs the original save or last match in this browser.');return}
 launch(t.opts,t.p,null,{s:t.origin?structuredClone(t.origin):createGame(t.opts),review:{...t,anchor61:m,link61:'#moment/'+key},moment:m})
}
function reviewMenu(){
 if(!theatre)return loadTapes(reviewMenu)
 const branch=get('history61')
 const recent=lastTape?btn('Last match · '+campaignName(lastTape.opts)+'   /   '+time(lastTape.end-(lastTape.origin?.tick||0)),'review:last','clock','primary'):''
 panel('War room','Alternative histories',`${ledgerMenu()}${gallery61()}${invitation(lastTape)}
 <div class="stack">${btn('Vera × Jin · One order, three endings','vera','play','primary','style="min-height:46px"')}
 ${branch?.opts?.history61?btn('Continue alternative · '+time(branch.s.tick),'resume61','clock'):''}
 ${btn('Market Street · Evacuate','market','flag','','style="min-height:46px"')}
 ${btn('Thirteen · A field recording','thirteen','play','','style="min-height:46px"')}
 ${btn('The East Face · Collapse drill','east','play','','style="min-height:46px"')}
 ${btn('Uma 42 · The next twenty seconds','uma','play','','style="min-height:46px"')}
 ${btn('Iltani 16 · Under fire','iltani','play','','style="min-height:46px"')}
 ${btn('Oren 89 · Two hit points','oren','play','','style="min-height:46px"')}
 ${btn('Two Rangers · The last inch','rangers:edge','aim','','style="min-height:46px"')}
 ${btn('Two Rangers · Take cover','rangers','aim','','style="min-height:46px"')}
 ${btn('The airlift · Watch or take command','airlift','play','','style="min-height:46px"')}
 ${btn('Split the sky · Air defence','air56','aim','','style="min-height:46px"')}
 ${btn('The Missing Half-Second · 12s','half','clock','','style="min-height:44px" title="Egypt · Try one order to save Naram’s recording"')}
 ${canRehearseHome()?btn('Leave a way home','home54','flag','','style="min-height:44px" title="Private rehearsal · Bring your Harvester home"'):''}</div>
 <section class="bridgeDrill"><h3>The Rear Guard · Crown of Tides</h3>
 <p>Nine have advanced into the crossfire. Bring at least two back to South Spire and secure it. Get Iltani there alive, or protect the drone carrying her recording until it reaches the Core.</p>
 ${btn('Take command · 36s','rear','flag')}</section>
 <section class="bridgeDrill"><h3>Shattered Isles · Live exercise</h3>
 <p>Fire on the bridge and withdraw your Tempest, or take the other side and lead two Bastions through the strike.</p>
 <div class="drillSides">${btn('Late Salvo · Play drill','drill','aim')}${btn('Lead the convoy','convoy','flag')}</div></section>
 <section class="bridgeDrill signal86"><h3>Last Signal · Officer recovery</h3>
 <p>The bridge is down. You have twelve seconds to cover Iltani’s drone while it retrieves her memories. Your Research Centre already holds the Mesopotamian archive.</p>
 ${btn('Play Last Signal','signal','flag')}</section>
 ${archiveList(get,lastTape)}
 ${fieldLog()}
 <p class="intro">Rewind a recording, choose a surviving side and take command.</p>
 ${recent?'<div class="stack">'+recent+'</div>':''}<h3>Crown of Tides · Three generals</h3>
 <div class="stack">${reelRows([crownReplay])}</div>
 <h3>The Seventh Day</h3>
 <div class="stack">${reelRows(frontier)}</div>
 <h3>Classic tournament</h3>
 <div class="stack">${reelRows(scenarios)}</div>
 <p class="detail"><strong>Last stand</strong> pauses the replay 45 seconds before the first Core falls. Take command of the side in danger and try to save it.</p>
 <p class="minor" style="margin-top:16px">The last match you finish is saved in this browser. Taking command creates a solo game and leaves the original room untouched.</p>`,'war')
}
let reconstructing=false
async function practice(kind,v){
 if(net?.room||battle?.net||battle?.review||reconstructing)return
 const token=matchToken
 reconstructing=true
 try{
  let data
  if(kind==='rewind'){
   if(!canRewind(lastTape))return
   $('loading').hidden=false;$('loadLabel').textContent='Rewinding to '+time(lastTape.rescue.tick)
   if(lastTape.opts.rivals)await prepareRivals()
   data=await restore(lastTape,rewindSurvey(lastTape.opts,lastTape.rescue.tick),()=>token===matchToken)
  }else if(kind==='river'){
   const p=+v||0,s=rehearsal({faction:prefs.faction,seat:p})
   data={p,s,opts:{...matchOptions({format:'expedition',theatre:0,difficulty:1}),seed:s.seed,players:s.players.map(({faction,ai,name})=>({faction,ai,name})),rehearsal:true,practice:true,legacy86:true},practice:{river:true,end:4570}}
  }else if(kind==='rear'){
   $('loading').hidden=false;$('loadLabel').textContent='The Rear Guard · Crown of Tides'
   data=await rearGuard(()=>token===matchToken)
  }else if(kind==='market'){
   $('loading').hidden=false;$('loadLabel').textContent='Market Street'
   data=(await import('./market60.js')).begin()
  }else if(kind==='rangers'){
   $('loading').hidden=false;$('loadLabel').textContent='Two Rangers'
   data=(await import('./rangers58.js')).begin(v==='edge'?10:9,v==='edge')
  }else if(kind==='air56'){
   $('loading').hidden=false;$('loadLabel').textContent='Split the sky · The Long Reach'
   data=(await import('./air-drill56.js')).begin(v)
  }else if(kind==='half'){
   $('loading').hidden=false;$('loadLabel').textContent='The Missing Half-Second · Egypt'
   data=(await import('./egypt-pilot.js')).begin(v==='watch')
  }else if(kind==='signal')data=lastSignal()
  else data=drill(kind==='convoy')
  if(!data||token!==matchToken||net?.room||battle?.net)return
  launch(data.opts,data.p,null,data,kind==='market'||kind==='rangers'||kind==='half'||kind==='air56'?'':kind)
 }catch(e){
  console.error(e);$('loading').hidden=true;showToast('Could not restore this position. Your recording is unchanged.')
 }finally{reconstructing=false}
}
function finishTrial(){
 if(battle.practice?.river){
   const v=missionView(battle.s,battle.p)
   tension(0)
   const role=['West bank','East bank','North road'][battle.p]
   const delivered=v.score[2]>0
   const banks=v.forecast.filter(text=>/^(West|East) ·/.test(text))
   panel(v.state.armed?'The pulse':'No call','Iraq   /   '+role,`<div class="battleRoll"><div class="drillReceipts">
    <p>${v.state.armed?'A completed call opened both banks.':'No one finished the call. Both patrols stayed lost.'}</p>
    ${banks.map(line=>'<b>'+esc(line)+'</b>').join('')}
    <p>${delivered?'The road escort delivered the workshop while the others held the banks.':'The workshop failed to reach the exit. Take custody at the fork and follow it north.'}</p>
    <b>North road · ${v.score[2]} delivered</b></div>
    <p class="minor">In the full battle, workshops count until 12:00. A recovery alone earns no points.</p>
    ${drills()}</div><footer>${btn('Main menu','exit','exit')}${btn('War room','returnWar','book')}${btn('Set up in Iraq','visit:0','play','primary')}</footer>`,'result',null)
   return
 }
 if(battle.practice?.rear){
   const {score}=battle.practice
   tension(0);cue(score.won?'victory':'defeat')
   panel(score.title,'The Rear Guard  /  Crown of Tides',rearCard(score,btn),'result',null)
   return
 }
 if(battle.practice?.signal){
   const {score}=battle.practice
   tension(0);cue(score.won?'victory':'defeat')
   panel(score.title,'Last Signal  /  Shattered Isles',`<p class="intro">${score.story}</p><h3>${score.stat}</h3>
    <div class="stack">${btn('Try again','signal','clock','primary')}${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`,'result',null)
   return
 }
 const {drill,score,escort}=battle.practice
 if(score.won)tally(escort?'crossed':drill?'hit':'saved')
 tension(0);cue(score.won?'victory':'defeat')
 panel(score.title,escort?'Convoy  /  Shattered Isles':drill?'Late Salvo  /  Shattered Isles':'Resurrection Machine  /  '+time(battle.s.tick),
  `<p class="intro">${score.story}</p><h3>${score.stat||''}</h3><div class="stack">
  ${btn('Try again',escort?'convoy':drill?'drill':'rewind','clock','primary')}${!drill?btn('Watch original','review:last','play'):btn(escort?'Command the Tempest':'Lead the convoy',escort?'drill':'convoy','flag')}
  ${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`,'result',null)
}
function recordOutcome(){
 const {s,p,me,opts}=battle
 if(battle.net||battle.practice||battle.review||!opts.afterAction||opts.takeover||s.crossing||battle.counted)return
 battle.counted=true
 tally((s.winner===p?'win':s.winner===-1?'draw':'loss')+me.faction)
}
function recordTape(){
 if(battle.opts?.history61)return
 lastTape={...battle.tape,format:2,opts:battle.opts,p:battle.p,end:battle.s.tick}
 if(put('replay',lastTape))return
 if(canRewind(lastTape)&&put('replay',{...lastTape,rescue:{...lastTape.rescue,checkpoint:undefined}}))return
 showToast('Storage full · recording available until you reload')
}
// One verified, anonymous match only. Links never decode user state or
// import a remote order list. Until Take command is confirmed this is a
// regular read-only War room replay.
async function playable61(kind,live=false,path=0,view=1,tick=0){
 if(net?.room||reconstructing||battle&&!(live&&battle.practice?.market&&battle.practice.score))return
 const token=matchToken
 reconstructing=true
 try{
  const saved=await chapter61(kind,live?battle.s:null)
  if(token!==matchToken||net?.room)return
  saved.start61={path,view,tick}
  launch(saved.review.opts,saved.review.p,null,saved)
 }catch(e){console.error(e);showToast('Recording unavailable. Reopen the War room.')}
 finally{reconstructing=false}
}
async function oren59(){
 if(battle||net?.room||reconstructing)return
 const token=matchToken
 reconstructing=true
 try{
  const {opts,snapshot,command}=await import('./oren59.js')
  if(token!==matchToken||battle||net?.room)return
  const origin=JSON.parse(snapshot)
  const clashes=[3408,3458,3574,3631,3912,3986,4517].map(tick=>({tick,x:25.7,y:43.9}))
  const review={origin,p:1,opts,format:2,orders:{},clashes,end:4550,oren59:true,command59:command}
  launch(opts,1,null,{s:structuredClone(origin),cam:{x:27,y:44,z:1.4},review})
 }catch{
  if(token===matchToken)showToast('Recording unavailable. Try Oren 89 in the War room again.')
 }finally{reconstructing=false}
}
// Two separate runs of one match seed. Each carries its original rules,
// path, damage, player states and recovery history into a takeover.
async function iltani60(){
 if(battle||net?.room||reconstructing)return
 const token=matchToken
 reconstructing=true
 try{
  const {default:histories}=await import('./iltani61.js')
  if(token!==matchToken||battle||net?.room)return
  const {opts,snapshot}=histories[1],origin=JSON.parse(snapshot)
  const clashes=[3520,3564,3573,3574,3582,3594,3628,3635,3794,3811,3887,4102].map(tick=>({tick,x:99,y:118}))
  const review={origin,p:1,opts,format:2,orders:{},clashes,end:4132,iltani60:histories}
  launch(opts,1,null,{s:structuredClone(origin),cam:{x:99.7,y:119,z:1.4},review})
 }catch{
  if(token===matchToken)showToast('Recording unavailable. Try Iltani 16 in the War room again.')
 }finally{reconstructing=false}
}
async function airlift58(){
 if(battle||net?.room||reconstructing)return
 const token=matchToken
 reconstructing=true
 try{
  const {opts,snapshot}=await import('./landing58.js')
  if(token!==matchToken||battle||net?.room)return
  const origin=JSON.parse(snapshot)
  const clashes=[9166,9225,9531,9646,9705].map(tick=>({tick,x:120,y:191}))
  const review={origin,p:0,opts,format:2,orders:{},clashes,end:10711,landing58:true}
  launch(opts,0,null,{s:structuredClone(origin),cam:{x:120,y:193,z:1.15},review})
 }catch{
  if(token===matchToken)showToast('Airlift recording unavailable. Try the War room again.')
 }finally{reconstructing=false}
}
function review(v,rescue=false,moment=null){
 if(v!=='last'&&!theatre)return loadTapes(()=>review(v,rescue))
 const tape=v==='last'?lastTape:theatre[v]
 if(!tape)return
 launch(tape.opts,rescue?tape.rescue.seat:tape.p,null,{s:tape.origin?structuredClone(tape.origin):createGame(tape.opts),review:tape,rescue,moment})
}
function take(){
 if(!battle?.review||battle.seekTick!=null||battle.scrubbing||battle.me.dead||battle.s.winner!==null)return
 panel('Take command?',FACTIONS[battle.me.faction].name+' / '+time(battle.s.tick),`<p class="intro">You’ll control ${esc(battle.me.name)} from this point. AI takes over the other surviving factions. This replaces only the War room alternative. Your skirmish, mission and last match stay saved.</p><footer>${btn('Cancel','resumeReview')}${btn('Take command','fork','play','primary')}</footer>`,'take','resumeReview')
}
function fork(){
 if(!battle?.review||battle.seekTick!=null||battle.scrubbing||battle.me.dead||battle.s.winner!==null)return
 const s=structuredClone(battle.s),p=battle.p
 transferSeat(s,p,battle.opts.rivals)
 const opts={...battle.opts,takeover:true,history61:true,players:s.players.map(({name,ai,faction})=>({name,ai,faction}))}
 const a=s.starts[p],saveData={format:2,s,opts,p,focus59:battle.review.history61?battle.review.history61.actor??(battle.review.history61.kind==='uma'?42:p===2?119:133):battle.review.iltani60?s.chronicle[p].id:battle.review.oren59?89:undefined,cam:s.crossing||battle.review.history61||battle.review.iltani60||battle.review.landing58||battle.review.oren59?{...battle.cam}:{x:a.x,y:a.y,z:battle.cam.z},tape:{origin:structuredClone(s),orders:{},clashes:[],...comparison55(battle)}}
 if(!put(saveKey(s,opts),saveData))showToast('Storage full · playing an unsaved alternative')
 launch(opts,p,null,saveData,'take')
}
function retryPosition(){
 if(!battle||battle.net||battle.review||!battle.opts.takeover||!battle.tape.origin)return
 const s=structuredClone(battle.tape.origin),{p,opts}=battle,a=s.starts[p]
 const saved={format:2,s,p,opts,cam:s.crossing?{...battle.cam}:{x:a.x,y:a.y,z:battle.cam.z},tape:{origin:structuredClone(s),orders:{},clashes:[],...(battle.tape.original55?{original55:{...battle.tape.original55}}:{})}}
 put(saveKey(s),saved);launch(opts,p,null,saved)
}
function startSolo(){
 const o=match(),seed=Math.floor(Math.random()*1e8),rivals=o.map!==10&&!!prefs.rivals
 const start=o.format==='expedition'&&o.theatre===4?Number($('spur57')?.value):-1
 const p=[0,1,2].includes(start)?start:seed%3
 const players=[0,1,2].map(i=>{
  const faction=(prefs.faction+i+3-p)%3
  return {name:i===p?(prefs.name.trim()||'Commander'):rivals?FACTIONS[faction].name:(i+3-p)%3===1?'Sable':'Orion',ai:i!==p&&!rivals,faction}
 })
 launch({...o,legacy86:true,afterAction:true,astra:true,horizon:true,urban:true,expedition:true,extended:true,seed,players,rivals},p)
}
function save(notify=true){
 rememberTech()
 if(!battle||battle.net||battle.review||battle.practice||battle.s.winner!==null||battle.s.players[battle.p].dead)return
 // A quick pause can beat the next 100 ms tick. Carry the local input
 // batch into the save exactly once. It has not entered the tape yet.
 const pending=battle.input.length?battle.input:undefined
 const saved=put(saveKey(battle.s),{format:2,pending,brains:battle.brains,s:battle.s,p:battle.p,tape:battle.tape,opts:battle.opts,explored:battle.explored,intel:battle.s.horizon?battle.intel:undefined,cam:battle.cam,groups:battle.groups})
 if(notify)showToast(saved?'Game saved':'Storage unavailable in this browser')
 return saved
}
function eliminated(refresh=false){
 if(!battle||battle.review||!battle.me.dead||battle.s.winner!==null)return
 const online=!!battle.net
 const rescue=!online&&battle.tape.rescue?.personal
 if(!refresh){
 if(!online)put(saveKey(battle.s),null)
 recordOutcome()
 if(rescue)recordTape()
 cue('defeat');director?.announce('defeat',0,1);tension(0)
 battle.closingRecord=evidenceResult(battle)
 }
 panel('Core destroyed',campaignName(battle.opts)+'   /   '+time(battle.s.tick),
   '<div class="battleRoll">'+(battle.closingRecord||'')+(rescue?invitation(lastTape):'')+'<p class="intro">Your command has fallen. The two remaining factions are still fighting.</p></div><footer>'+
   btn('Main menu',online?'leave':'exit','exit',rescue?'':'primary')+
   (!online&&!battle.s.crossing&&!battle.opts?.takeover?siteOf(battle.opts)?btn('Play again','rematchSolo','play'):btn('New skirmish','fresh','play'):'')+
   (battle.opts?.takeover&&!online?btn('Retry position','retry','clock'):'')+
   btn('Watch','observe','camera')+'</footer>','eliminated','')
}
function pause(){
 if(!battle)return
 if(battle.review){battle.reviewPaused=true;panel('War room','Playback paused',`<div class="stack">${btn('Resume replay','resumeReview','play','primary')}${btn('Main menu','exit','exit')}</div>`,'reviewPause','resumeReview');return}
 if(battle.practice){
  const r=battle.practice
  const [name,retry]=r.market?['Market Street','market']:r.rangers?['Two Rangers','rangers']:r.air56?['Split the sky',r.index?'air56:outer':'air56']:r.half?['The Missing Half-Second','half']:r.rear?['The Rear Guard','rear']:
   r.river?['Iraq · Gilgamesh','river:'+battle.p]:r.signal?['Last Signal','signal']:r.escort?['Lead the convoy','convoy']:
   r.drill?['Late Salvo','drill']:['Resurrection Machine','rewind']
  panel('Paused',name,`<p class="intro">Practice stays separate from your saves and recordings. Leaving ends this attempt.</p>
   <div class="stack">${btn('Resume','close','play','primary')}${btn('Try again',retry,'clock')}${btn('War room','returnWar','book')}${btn('Main menu','exit','exit')}</div>`,'pause')
  return
 }
 let on=!!battle.net
 panel(on?'Match menu':'Paused',on?'Match still running':campaignName(battle.opts),`${battle.s.spireRace?'<p class="intro">Hold Spires from 30:00 to 45:00. Each earns 1 point per second. Only surviving Cores can win. Ties draw.</p>'+missionScores(battle.s):''}<div class="stack">${btn('Resume','close','play','primary')}${!on&&battle.opts.takeover?btn('Retry position','retry','clock'):''}${on||battle.me.dead?'':btn(battle.opts.history61?'Save alternative':battle.s.crossing?'Save mission':siteOf(battle.opts)?'Save expedition':'Save skirmish','save','save')}${btn('Field manual','manual','book')}${btn('Settings','settings','settings')}${btn(battle.me.dead?'Main menu':on?'Leave match':'Save and exit',battle.me.dead?(on?'leave':'exit'):'quit','exit')}</div>`,'pause')
}
function missionScores(s,v){
 if(s.spireRace)v={score:s.spireRace}
 if(!v)return ''
 const river=v.theatre===0,grand=v.format==='grand'
 const clock=n=>time(n)+'.'+n%10
 const column=river?'Loads':grand?'Control':'Points'
 return '<table class="missionScores"><thead><tr><th>Commander</th><th>'+column+'</th>'+(river?'<th>North hold</th>':'')+'</tr></thead><tbody>'+
  s.players.map((pl,i)=>'<tr><td style="color:'+battle.col(i)+'">'+esc(pl.name)+(pl.dead?' · Out':s.winner===i?' · Won':'')+'</td>'+
  '<td>'+(grand?clock(Math.round(v.score[i]*10)):v.score[i])+'</td>'+(river?'<td>'+clock(v.state.hold[i])+'</td>':'')+'</tr>').join('')+'</tbody></table>'
}
function outcome(s){
 const v=missionView(s,battle.p),alive=s.players.flatMap((p,i)=>p.dead?[]:[i])
 if(!alive.length)return 'All Cores fell.'
 const name=esc(s.players[s.winner]?.name)
 if(s.victory==='spireRace'){
  const points=Math.max(...alive.map(i=>s.spireRace[i]))
  return (s.winner===-1?'The surviving leaders tied':name+' won the Spire Race')+' with '+points+' Spire point'+(points===1?'':'s')+'.'
 }
 if(s.victory==='dominion')return name+' held six Spires for 90 seconds.'
 if(!v||alive.length===1)return name+' holds the last surviving Core.'
 const best=Math.max(...alive.map(i=>v.score[i]))
 const out=s.players.findIndex((p,i)=>p.dead&&v.score[i]>=best)
 const reason=out<0?'':esc(s.players[out].name)+' lost their Core and could no longer win. '
 const score=v.format==='grand'?best+'s of control':best+(v.theatre===0?' load':' point')+(best===1?'':'s')
 const tied=alive.filter(i=>v.score[i]===best).length>1
 if(s.winner===-1)return reason+(out<0?'The leaders':'The survivors')+' tied on '+score+(v.theatre===0?' and north exit time.':'.')
 if(tied&&v.theatre===0)return reason+name+' broke the tie on '+score+' by holding the north exit longer.'
 return reason+name+' won with '+score+'.'
}
function result(refresh=false){
 let s=battle.s,me=battle.p,won=s.winner===me
 if(!refresh){
 rememberTech()
 if(!battle.net)put(saveKey(s),null)
 recordTape()
 if(!battle.practice&&!battle.review&&!battle.opts.takeover&&retain86(report86(s,me,true,battle.opts.rivals,battle.tape),get,put)===false)showToast('Storage full · report available on the results screen')
 recordOutcome()
 cue(won?'victory':'defeat');director?.announce(won?'victory':'defeat',0,1);tension(0)
 }
 if(s.crossing){
  panel(s.winner<0?'Deadlock':won?'Victory':'Defeat','The crossing   /   '+time(s.tick),epilogue(s)+`<div class="stack">${btn('Retry as '+s.players[me].name,'restartEpisode:'+me,'play','primary')}${btn('Change command','episodeMenu','flag')}${btn('Replay','review:last','clock')}${btn('Main menu','exit','exit')}</div>`,'result',null)
  return
 }
 if(!refresh)battle.closingRecord=evidenceResult(battle)
 const mission=missionView(s,me)
 const service=report86(s,me,true,battle.opts.rivals,battle.tape)
 panel(s.winner===-1?'Stalemate':won?'Victory':'Defeat',campaignName(battle.opts)+'   /   '+time(s.tick),`<div class="battleRoll">
 <p class="intro">${outcome(s)}</p>${protectionStory(service,!battle.net)}${missionScores(s,mission)}${battle.closingRecord||''}${!battle.net?invitation(lastTape):''}
 ${fieldBook57(service,!battle.net)}
 ${missionMoments(service,!battle.net)}
 ${mission?'<details class="archive86"><summary>Combat and income</summary>':''}
 <table><thead><tr><th>Commander</th><th>Kills</th><th>Losses</th><th>Income</th></tr></thead><tbody>${s.players.map((v,i)=>`<tr><td style="color:${teamColors(s.players)[i]}">${esc(v.name)}</td><td>${v.kills}</td><td>${v.losses}</td><td>${Math.floor(v.income).toLocaleString()}</td></tr>`).join('')}</tbody></table>${mission?'</details>':''}
 ${s.legacy86?'<details class="archive86"><summary>After action · Officer route and dispatches</summary>'+recordCard(service,{replay:!battle.net,showMission:false})+'</details>':''}</div>
 <footer>${btn('Main menu',battle.net?'leave':'exit','exit')}${!battle.net?btn('Replay','review:last','clock')+(battle.opts.takeover?btn('Retry position','retry','play','primary'):btn('Rematch','rematchSolo','play','primary')):net.room.host===me?btn('Return to lobby','rematch','multi','primary'):'<span class="minor">Waiting for host</span>'}</footer>`,'result',null)
}
function exit(){rememberTech();director?.stop();$('loading').hidden=true;if(location.hash.startsWith("#join="))history.replaceState(null,"",location.pathname);matchToken++;battle?.dispose();battle=null;net?.close();net=null;screen='';close();menu();tension(0)}
let bookFrom='',bookY=0
function showEvidence(){
 if(screen!=='evidence'){bookFrom=screen;bookY=($('modal').querySelector('.battleRoll')||$('modal')).scrollTop}
 panel('Evidence journal','War room   /   This browser',evidenceBook(),'evidence','backBook')
}
function backBook(){
 if(screen!=='evidence')return
 if(bookFrom==='war')reviewMenu()
 else if(bookFrom==='eliminated'&&battle)eliminated(true)
 else if(bookFrom==='result'&&battle)result(true)
 else if(bookFrom==='solo'||bookFrom==='hostMode')setup(bookFrom)
 else close()
 const roll=$('modal').querySelector('.battleRoll')||$('modal')
 roll.scrollTop=bookY
 $('modal').querySelector('[data-a="evidence"]')?.focus({preventScroll:true})
}
async function action(a){
 let [k,v]=a.split(':');cue('click')
 if(k==='evidence')showEvidence()
 else if(k==='backBook'||k==='close'&&screen==='evidence')backBook()
 else if(k.startsWith('case')&&evidenceClick(k,v,battle))return
 else if(k==='visit'||k==='expeditions'){
  if(battle?.net&&battle.s.winner==null)return showToast('Leave the room before opening a new expedition.')
  if(battle)exit()
  const i=k==='visit'?atlasIndex(+v):atlasIndex(prefs.theatre)
  prefs.theatre=i;savePrefs();configure('solo','expedition',i)
 }
 else if(k==='atlasHost'||k==='atlasSolo')setup(k==='atlasHost'?'hostMode':'solo')
 else if(k==='format'){
  if(Object.hasOwn(formats,v)){
   draft.format=v
   setup(screen,'[data-a="format:'+v+'"]')
  }
 }
 else if(k==='truce'){
  draft.truce=+v
  $('rules').innerHTML=modeNote(match())
  $('openers').innerHTML=opener()
  $('rules').querySelector('.on')?.focus()
  if($('battleChoice'))$('battleChoice').textContent=campaignName(match())+' · '+time(match().truce)
 }
 else if(k==='theatre')chooseTheatre(+v)
 else if(k==='river')await practice(k,v)
 else if(k==='mute'){prefs.muted=!prefs.muted;gesture();sound();tools();savePrefs()}
 else if(k==='restartScore')record.restart()
 else if(k==='replayIdent'&&!battle){close();record.mix(0,0);stage.open(true,sound)}
 else if(k==='motion'){prefs.motion=prefs.motion===false;savePrefs();tools();stage.sync()}
 else if(k==='full'){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{showToast('Use your browser’s fullscreen command.')}}
 else if(k==='service'&&battle&&!battle.blocked&&!battle.review&&battle.s.legacy86){
   let r=report86(battle.s,battle.p,false,false,battle.tape)
   panel('Officer record',campaignName(battle.opts)+(battle.net?' · Match still running':''),recordCard(r,{live:true,status:status86(battle.s,battle.p)})+'<footer>'+btn('Return to field','close','play','primary')+'</footer>','service')
 }
 else if(k==='officerFocus'&&battle&&screen==='service'){
   const c=battle.s.chronicle[battle.p]
   close()
   const unit=battle.s.entities.find(e=>e.p===battle.p&&e.id===c.id&&e.hp>0)
   if(unit&&!unit.embarked&&!unit.inside&&!unit.carrier&&!unit.garrisoned)battle.select([unit])
   battle.focus(c.phase==='rescue'?c.drone:c.phase==='reconstruction'||c.phase==='archived'?battle.s.starts[battle.p]:c)
 }
 else if(k==='locateSquad'||k==='replanSquad')selectSquad(battle,k==='replanSquad')
 else if(k==='clearService'&&screen==='war'){
   if(!put('service86',null))return showToast('Storage unavailable')
   document.querySelector('#modal .archive86').outerHTML=archiveList(get,lastTape)
   showToast('Service history cleared')
 }
 else if(k==='moment'&&lastTape&&(!battle||!battle.net)){
   const t=+v,x=+a.split(':')[2],y=+a.split(':')[3]
   if(Number.isFinite(t)&&Number.isFinite(x)&&Number.isFinite(y))review('last',false,{tick:t,x,y})
 }
 else if(k==='home54')await rehearseHome()
 else if(k==='close'&&screen==='opening54'){
  reviewMenu()
  $('modal').querySelector('[data-a="home54"]')?.focus()
 }
 else if(k==='close'){if(screen==='service')close();else if(screen==='reviewPause'||screen==='take'){close();battle.reviewPaused=false}else if(screen==='pause'||screen==='eliminated')close();else if(screen==='manual'&&battle?.directHelp){battle.directHelp=false;close()}else if(battle)pause();else close()}
 else if(k==='collection'&&!battle&&!document.documentElement.dataset.offline){
  if(screen==='film')close()
  panel('Screening room','2086   /   The Wars Before Us',screenings(),'collectionView')
 }
 else if(k==='film')cinematic()
 else if(k==='jump')player?.go(+v)
 else if(k==='episodeMenu')episodeMenu()
 else if(k==='episode')playEpisode(+v)
 else if(k==='restartEpisode'){exit();playEpisode(+v,false)}
 else if(k==='resumeEpisode')continueFrom('episode')
 else if(k==='spireRace'&&screen==='solo'&&[0,10].includes(prefs.map)&&draft.format==='standard'){
  draft.spireRace=v==='1'
  $('conditions').innerHTML=conditions()
  $('rules').innerHTML=modeNote(match())
  $('battleChoice').textContent=campaignName(match())+' · '+time(match().truce)
  $('conditions').querySelector('.on')?.focus({preventScroll:true})
 }
 else if(k==='victory'){prefs.dominion=!!+v;savePrefs();$('conditions').innerHTML=conditions();$('rules').innerHTML=modeNote(match())}
 else if(k==='opening'){
  prefs.pioneer=!!+v;savePrefs();$('openers').innerHTML=opener();chartPick();paintPreviews();prepareTerrain(prefs.map,prefs.pioneer)
 }
 else if(k==='war')reviewMenu()
 else if(k==='log'||k==='clearLog')updateLog(k==='clearLog')
 else if(k==='watch61')watch61(v)
 else if(k==='resume61')continueFrom('history61')
 else if(k==='vera'||k==='uma'||k==='east'||k==='thirteen')await playable61(k,v==='street')
 else if(k==='returnWar'){exit();reviewMenu()}
 else if(k==='recall')recallAnswer(battle,v,tally)
 else if(k==='market'||k==='rangers'||k==='rear'||k==='signal'||k==='drill'||k==='rewind'||k==='convoy'||k==='half'||k==='air56')await practice(k,v)
 else if(k==='review')review(v)
 else if(k==='iltani')await iltani60()
 else if(k==='oren')await oren59()
 else if(k==='airlift')await airlift58()
 else if(k==='rescue')review(v,true)
 else if(k==='take')take()
 else if(k==='fork')fork()
 else if(k==='resumeReview'){close();if(battle)battle.reviewPaused=false}
 else if(k==='retry')retryPosition()
 else if(k==='rematchSolo'){if(battle){let o={...battle.opts,...matchOptions(battle.opts),legacy86:true,afterAction:true,astra:true,horizon:true,urban:true,frontier:true,seed:Math.floor(Math.random()*1e8)};launch(o,battle.p,null,null,'rematch')}}
 else if(k==='retrain'&&battle){battle.directHelp=false;prefs.hints=true;savePrefs();close();battle.lesson.reset(true)}
 else if(k==='settings')settings()
 else if(k==='compareTerrain'){
  const input=document.querySelector('[data-pref=ember]')
  if(!input)return
  try{(await import('./ember-view.js')).survey(input)}
  catch{showToast('Terrain preview unavailable. Choose a terrain in Settings.')}
 }
 else if(k==='hangar'){
  const frame=$('manualText')?.parentElement
  if(!frame)return
  try{(await import('./hangar.js')).inspect(frame,v,D[v]?.faction??prefs.faction)}
  catch{showToast('Hangar unavailable. Reopen the field manual to retry.')}
 }
 else if(k==='browseTech'){
  ;[studyFaction,studyEpoch]=v.split('-').map(Number)
  manual('arsenal',true)
 }
 else if(k==='manual'){if(battle&&!screen)battle.directHelp=true;manual(v)}
 else if(k==='online')online()
 else if(k==='observe')close()
 else if(k==='fresh'){exit();configure('solo')}
 else if(k==='exit')exit()
 else if(k==='quit'){if(battle.net)panel('Leave match?','Your force will surrender',`<footer>${btn('Stay','close')}${btn('Surrender','leave','exit','primary')}</footer>`,'quit');else{if(battle.me.dead)put(saveKey(battle.s),null);else if(!save(false)){panel('Save failed','Browser storage unavailable',`<p class="intro">You can stay in this match or leave without saving your latest progress.</p><footer>${btn('Exit without saving','exit')}${btn('Stay','close','play','primary')}</footer>`,'saveFail');return}exit()}}
 else if(k==='save')save()
 else if(['solo','joinMode','hostMode'].includes(k))configure(k)
 else if(k==='rivals'){
   prefs.rivals=true;savePrefs()
   for(let b of document.querySelectorAll('.levels button'))b.classList.toggle('on',b.dataset.a==='rivals')
 }
 else if(['faction','map','difficulty'].includes(k)){
   if(k==='difficulty'&&screen==='solo'){prefs.rivals=false;document.querySelector('[data-a=rivals]')?.classList.remove('on')}
   prefs[k]=+v;savePrefs()
   for(let b of document.querySelectorAll('[data-a^="'+k+':"]'))b.classList.toggle('on',b.dataset.a===a)
   if(k==='faction'||k==='map'){$('fdesc').innerHTML=factionInfo();portraits();stage.sync()}
   if(k==='map'){
    $('openers').innerHTML=opener();chartPick();prepareTerrain(prefs.map,prefs.pioneer)
    $('rules').innerHTML=modeNote(match())
    if($('battleChoice'))$('battleChoice').textContent=campaignName(match())+' · '+time(match().truce)
   }
 }
 else if(k==='deploy')startSolo()
 else if(k==='continue')continueFrom('save')
 else if(k==='copy'){
  let url=location.origin+location.pathname+'#join='+net.room.code
  try{await navigator.clipboard.writeText(url);showToast('Invite link copied')}catch{showToast('Share code '+net.room.code)}
 }else await netAction(k,v)
}
document.addEventListener('keydown',e=>{
 if(battle||screen||stage.active||!$('loading').hidden||e.ctrlKey||e.altKey||e.metaKey)return
 if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
 e.preventDefault()
 const buttons=[...$('menu').querySelectorAll('button')],i=buttons.indexOf(document.activeElement)
 const to=e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?i+1:i<0?buttons.length-1:i-1
 buttons[(to+buttons.length)%buttons.length]?.focus()
})
document.addEventListener('input',scrubFormation)
document.addEventListener('click',e=>{let a=e.target.closest('[data-a]');if(a)action(a.dataset.a)})
document.addEventListener('keydown',e=>{if(screen&&e.key==='Escape'&&screen!=='result'&&screen!=='lobby'){e.stopImmediatePropagation();if(screen==='prologue')$('skipIntro')?.click();else action('close')}},true)
window.addEventListener('pagehide',()=>save(false))
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){save(false);battle?.cancelGesture()}
 else {net?.wake();if(battle){battle.last=performance.now();battle.size()}}
})
stage.open(false,interacted=>{if(interacted)gesture()})
menu()
function deepLink(){
 if(battle||screen==='lobby'||screen==='prologue')return
 if(screen==='film')close()
 const code=roomCode(location.hash)
 if(code){
  joinCode=code;net?.close();net=network();setup('joinMode');if(net.hasSeat(code))netAction('resumeNet',code)
 }else if(location.hash==='#crown'||location.hash==='#generals'||location.hash==='#settlers'){
  Object.assign(prefs,{map:9,difficulty:location.hash==='#generals'?1:0,rivals:location.hash==='#generals',pioneer:location.hash==='#settlers',dominion:location.hash!=='#generals'})
  configure('solo')
 }else if(location.hash==='#match')review(9)
 else if(location.hash==='#isles'||location.hash==='#pioneer'){
  Object.assign(prefs,{faction:location.hash==='#isles'?2:0,map:3,difficulty:0,rivals:false,pioneer:location.hash==='#pioneer'})
  configure('solo')
 }else if(/^#expeditions?(?:=[0-9])?$/.test(location.hash))configure('solo','expedition',location.hash.includes('=')?+location.hash.at(-1):prefs.theatre)
 else if(/^#vera(?:\/(hold|north|south)(?:\/(jin|vera)(?:\/\d{4})?)?)?$/.test(location.hash)){
  const [,plan,side,tick]=location.hash.split('/')
  playable61('vera',false,Math.max(0,['hold','north','south'].indexOf(plan)),side==='vera'?2:1,+tick||0)
 }
 else if(/^#thirteen(?:\/(record|hold|move)(?:\/\d{4})?)?$/.test(location.hash)){
  const [,plan,tick]=location.hash.split('/')
  playable61('thirteen',false,Math.max(0,['record','hold','move'].indexOf(plan)),1,+tick||0)
 }
 else if(/^#(east|uma)(?:\/(move|hold)(?:\/\d{4})?)?$/.test(location.hash)){
  const [kind,plan,tick]=location.hash.slice(1).split('/')
  playable61(kind,false,Number(plan==='move'),1,+tick||0)
 }
 else if(location.hash==='#iltani')iltani60()
 else if(location.hash==='#oren')oren59()
 else if(location.hash==='#market')practice('market')
 else if(location.hash==='#last-inch')practice('rangers','edge')
 else if(location.hash==='#airlift')airlift58()
 else if(location.hash==='#rangers')practice('rangers')
 else if(location.hash.startsWith('#moment/'))watch61(location.hash.slice(8))
 else if(location.hash==='#war')reviewMenu()
 else if(location.hash==='#crossing')episodeMenu()
 else if(location.hash==='#film')cinematic()
 else if(location.hash==='#films')action('collection')
}
window.addEventListener('hashchange',deepLink)
deepLink()
