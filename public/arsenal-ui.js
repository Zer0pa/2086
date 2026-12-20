// Research is a view over the command journal. No timers award designs,
// charge cells or spend funds. Orders always pass through Battle.send.
import {$,esc,icon,mark,time,clamp} from './ui.js'
import {FACTIONS,D,reason,canHit} from './sim.js'
import {branches,costs,power,times,floors,epochs,techIssue,jobIssue,fieldIssue,siteKnown,labReady,operatorAt,folding,travel} from './astra.js'
import {salvoIssue} from './salvo.js'
import {routes} from './arsenal-guide.js'
import {mapMarks,project} from './dispatch.js'
import {cue} from './sound.js'

const roman=['','I','II','III','IV','V'],letters='AB'
const number=n=>Math.floor(n).toLocaleString('en-US')
const remaining=t=>Math.max(0,t/10).toFixed(1)+'s'
const levelName=(b,a,l)=>branches[b.me.faction][a].nodes[l-1].name
const sighted=(b,i)=>!!(b.s.sites[i].seen&(1<<b.p))
const known=(b,i)=>!b.shroud||siteKnown(b.s,b.p,i)
function owner(b,p){
 if(b.p===p&&!b.review)return 'You'
 const player=b.s.players[p],side=FACTIONS[player.faction].name
 return b.s.players.some((u,i)=>i!==p&&u.faction===player.faction)?side+' '+(p+1):side
}
const guns=b=>b.selected.filter(e=>e.p===b.p&&e.type==='artillery'&&e.hp>0&&!e.embarked)
// Use the public mark, never a firing position, ID, or concealed target.
// Sort a copy only. The simulation must resolve in accepted command order.
function impactRisk(s,p,shot){
 return shot.p===p?2:s.entities.some(e=>e.p===p&&e.hp>0&&!e.embarked&&
  (shot.x-e.x)**2+(shot.y-e.y)**2<=D.artillery.splash**2&&canHit({type:'artillery'},e))?0:1
}
export function impactQueue(s,p){
 const danger=s.salvos.map(shot=>({shot,risk:impactRisk(s,p,shot)}))
 return danger.sort((a,b)=>a.risk-b.risk||a.shot.at-b.shot.at)
}
function impact(b){
 const ui=b.arsenal,{s}=b
 if(!s.salvos.length){ui.first=ui.lastMark=null;return}
 const list=impactQueue(s,b.p)
 if(ui.first!==list[0].shot){ui.first=list[0].shot;ui.lastMark=null}
 const index=(list.findIndex(x=>x.shot===ui.lastMark)+1)%list.length
 const {shot,risk}=list[index]
 return {shot,risk,label:'Impact · '+owner(b,shot.p)+' · '+remaining(shot.at-s.tick)+
  (list.length>1?' · '+(index+1)+'/'+list.length+' ↻':'')}
}
function jumpToImpact(b){
 const hit=impact(b)
 if(!hit)return
 const {x,y}=hit.shot
 b.arsenal.lastMark=hit.shot;b.focus({x,y})
 arsenalHUD(b)
}
const fieldR=4,sharedR=6
const inField=(e,site)=>Math.hypot(e.x-site.x,e.y-site.y)<=fieldR
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const write=(id,v)=>text($(id),v)
const emitter='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2 21 7V17L12 22 3 17V7ZM3 7 12 12 21 7M12 12V22M8 5 17 10V14"/></svg>'
export const openResearch='<button id="research" data-c="research" aria-haspopup="dialog" aria-keyshortcuts="Y" title="Research (Y)">'+emitter+'Research<b hidden></b></button>'

function track(path,a){
 return '<div class="techPath"><h3>'+letters[a]+'<span>'+esc(path.name)+'</span></h3>'+
 path.nodes.map((node,i)=>'<button data-node="'+a+'-'+(i+1)+'" aria-pressed="false"><i>'+roman[i+1]+'</i><span>'+esc(node.name)+'<small></small></span><b></b></button>').join('')+'</div>'
}
function panel(b){
 const faction=b.me.faction
 return `<section role="dialog" aria-modal="true" aria-labelledby="researchTitle">
 <div class="techHead">${mark(faction,38)}<h2 id="researchTitle">Research</h2><span>${esc(FACTIONS[faction].name)}</span>
 <div>${icon('credits',16)}<b id="funds"></b>${icon('power',16)}<b id="reserve"></b></div>
 <button id="techImpact" data-op="impact" hidden></button><button data-op="close" aria-label="Close research">${icon('close')}</button></div>
 <div class="techBoard">
 <div class="techTree">${branches[faction].map(track).join('')}</div>
 <div class="techDetail">
 <div class="techPlate"><canvas width="330" height="171" aria-hidden="true"></canvas></div>
 <div id="budgetFork" hidden></div>
 <div class="techCopy">
 <small id="epochName"></small><strong id="designName"></strong>
 <div class="techPrice">${icon('credits',15)}<span id="techCost"></span>${icon('clock',15)}<span id="techTime"></span>${icon('power',15)}<span id="techPower"></span></div>
 <p id="designEffect"></p><p id="designExtra"></p>
 </div>
 <div class="techFoot"><p id="researchNeed"></p><button id="techCommit" data-op="commit"></button></div>
 </div></div>
 <div class="techQueue"><button data-op="job" id="working"></button><i><b></b></i><button data-op="cancel" id="cancelResearch"></button></div>
 <p id="decodePlans" hidden></p>
 <div class="techSites"><div>${emitter}<span id="fieldCell"></span></div>
 ${[0,1].map(i=>'<button data-op="site'+i+'">'+icon('aim',15)+'<span></span></button>').join('')}</div>
 </section>`
}
function nextChoice(b){
 const t=b.me.tech
 if(t.job)return [t.job.branch,t.job.level]
 const a=t.levels[0]>=t.levels[1]?0:1,l=t.levels[a]
 if(l>=4&&(!t.proof[a]||l===5&&!t.used))return [a,l]
 if(l===5&&t.levels[1-a]<4)return [1-a,t.levels[1-a]+1]
 return [a,Math.min(l+1,5)]
}
function pick(b,a,l){
 const ui=b.arsenal
 ui.a=a;ui.l=l;ui.cancel=0
 const f=b.me.faction,node=branches[f][a].nodes[l-1]
 for(const button of ui.shell.querySelectorAll('[data-node]'))button.setAttribute('aria-pressed',String(button.dataset.node===a+'-'+l))
 write('epochName',roman[l]+' · '+epochs[l]+(l<=3?' / Passive':l===4?' / Field':' / Shared'))
 write('designName',node.name)
 write('designEffect',node.desc)
 write('techCost',String(costs[l]))
 write('techTime',times[l]/10+'s')
 write('techPower',power[l]+' power')
 write('designExtra',[
  'Designs last this match. Scout a site for IV. Operate it to reach V.',
  'After Radar, build a Research Centre for the next epoch.',
  'Tempest gains Hold shot. Mark visible ground and wait for a target.',
  'Survey a site. Hold it with ground troops for 3s for one Late Salvo within 8s.',
  'Closes the other final path. After 8s of warning, all sides share both sites for 12s.'
 ][l-1])
 // Use the same animated models as the command rail. The optical graticule
 // in the panel is independent of the terrain and reveals no map data.
 ui.model=l>=4?'lab':l===3?'artillery':[['marine','peregrine'],['goliath','coil'],['miner','ghost']][f][a]
 ui.illustrated=false
 refreshPanel(b)
}
function close(b){
 const ui=b.arsenal
 if(!ui?.open)return
 ui.open=false;ui.shell.hidden=true;b.needsPaint=true
 $('research')?.focus({preventScroll:true})
}
export function setResearch(b,site){
 const ui=b.arsenal
 if(!ui||b.review||b.cameraMode||b.blocked||b.me.dead||b.s.winner!==null||b.chartOpen)return
 if(ui.open){close(b);return}
 b.cancelGesture();b.introInterrupted=true;b.setMode('');b.mouse=null;b.pressed.clear()
 $('help').hidden=true;$('speedMenu').hidden=true
 if(!ui.shell.innerHTML)ui.shell.innerHTML=panel(b)
 ui.open=true;ui.shell.hidden=false;ui.site=site
 let [a,l]=nextChoice(b)
 if(site!=null){
  const levels=b.me.tech.levels
  a=levels[0]>=levels[1]?0:1
  l=Math.max(4,levels[a])
 }
 pick(b,a,l)
 ui.shell.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
export function installArsenal(b,paint){
 if(!b.s.astra)return
 const shell=document.createElement('div'),warning=document.createElement('button')
 shell.hidden=warning.hidden=true;shell.id='techScreen';warning.id='astraWarning'
 $('game').append(shell,warning)
 const ui=b.arsenal={shell,warning,paint,open:false}
 const announcement=document.createElement('div')
 announcement.className='commandReader';announcement.setAttribute('role','alert')
 ui.announcement=announcement;$('game').append(announcement)
 warning.onclick=()=>{
  if(b.blocked||!ui.point)return
  if(ui.impact){close(b);jumpToImpact(b);return}
  if(ui.openSite>=0){setResearch(b,ui.openSite);return}
  close(b)
  if(ui.fire&&!b.cameraMode){
   const ready=e=>e.type==='artillery'&&!salvoIssue(b.s,b.p,e,undefined,undefined,'late')
   const gun=b.selected.find(ready)||b.own().find(ready)
   if(gun){b.select([gun]);b.focus(gun);weaponOrder(b,'late');return}
   b.notify('Train a Tempest or wait for it to reload')
  }
  b.focus(ui.point)
 }
 shell.onclick=e=>{
  if(b.blocked)return
  const el=e.target.closest('button')
  if(e.target===shell||el?.dataset.op==='close')return close(b)
  if(!el)return
  if(el.dataset.fork){pick(b,...el.dataset.fork.split('-').map(Number));return}
  if(el.dataset.node){pick(b,...el.dataset.node.split('-').map(Number));return}
  const {tech:t}=b.me,op=el.dataset.op
  if(op==='impact'){close(b);jumpToImpact(b);return}
  if(op==='job'&&t.job)return pick(b,t.job.branch,t.job.level)
  if(op==='cancel'&&t.job){
   if(!(ui.cancel>b.t)){ui.cancel=b.t+3;refreshPanel(b);return}
   if(b.send({cmd:'cancelResearch'})){ui.cancel=0;cue('click')}
   return
  }
  if(op?.startsWith('site')){
   const i=+op.at(-1)
   if(known(b,i)){close(b);b.focus(b.s.sites[i]);b.notify(sighted(b,i)?'Bring a ground unit or Engineer into the ring':'Signal only · scout the site')}
   return
  }
  if(op!=='commit')return
  // Validate the exact action printed on the button. A clock transition
  // or a just-finished job must never turn a tap into another purchase.
  const state=decision(b)
  if(el.dataset.command!==state.kind||state.disabled||el.textContent!==state.label)return
  if(state.kind==='build'){
   close(b);b.action('tab:0')
   $('buy-'+state.type)?.scrollIntoView({block:'nearest',inline:'nearest'})
   b.action('buy:'+state.type)
  }else if(state.kind==='start'){
   if(b.send({cmd:'research',branch:ui.a})){ui.cancel=0;cue('queue')}
  }else if(state.kind==='operate'){
   if(b.send({cmd:'operate',branch:ui.a,site:state.site,level:ui.l,unit:state.unit})){
    close(b);b.focus(b.s.sites[state.site]);cue('click')
   }
  }else if(state.kind==='previous')pick(b,ui.a,t.levels[ui.a]+1)
  else if(state.kind==='use')pick(b,ui.a,4)
  else if(state.kind==='next')pick(b,ui.a,ui.l+1)
 }
 window.addEventListener('keydown',e=>{
  if(!ui.open||b.blocked)return
  e.stopImmediatePropagation()
  if(e.key==='Escape'||e.key.toLowerCase()==='y'){
   e.preventDefault();if(!e.repeat)close(b)
  }else if(e.key==='Tab'){
   const buttons=[...shell.querySelectorAll('button:not([disabled]):not([hidden])')].filter(el=>el.offsetWidth),at=buttons.indexOf(document.activeElement)
   e.preventDefault();buttons[(at+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
  }
 },{capture:true,signal:b.ctrl.signal})
}
function decision(b){
 const {s,p,me,arsenal:{a,l,site}}=b,t=me.tech,done=t.levels[a]
 const disabled=(label,note)=>({disabled:true,label,note,kind:'locked'})
 if(l>2&&project(b)?.format==='blitz')return disabled('Blitz · I and II only','Use Standard, Grand or an expedition to reach this epoch')
 if(done>=l){
  if(l<4)return {kind:'next',label:'View '+roman[l+1]+'  ›',note:'In service · applies automatically'}
  if(l===5&&t.used)return {kind:'use',label:'Use epoch IV instead',note:'Shared activation spent this match'}
  if(t.field)return disabled('Operating '+letters[t.field.site],'Keep your crew inside the ring')
  const options=[0,1].filter(i=>sighted(b,i))
  if(!options.length)return disabled('Site required','Scout a site to survey it')
  const local=options.find(i=>b.selected.some(e=>e.p===p&&inField(e,s.sites[i])))
  // A private field beyond sight cannot announce its occupation by
  // changing the button. The simulation still resolves every conflict.
  const observed=!b.shroud?s:{...s,windows:s.windows.filter(w=>w.level===5||w.p===p||w.sites.some(i=>b.canInspect(s.sites[i])))}
  const chosen=site??[local,...options].find(i=>i!=null&&!fieldIssue(observed,p,i,a,undefined,l))??local??options[0]
  const issue=fieldIssue(observed,p,chosen,a,undefined,l)
  const label='Activate '+roman[l]+' · Site '+letters[chosen]
  if(issue)return disabled(label,issue==='Move a ground unit into the ring'?'Stop a ground fighter or Engineer in the ring':issue)
  const crew=b.selected.find(e=>operatorAt(s,p,chosen,e)&&!e.walking)||b.own().find(e=>operatorAt(s,p,chosen,e)&&!e.walking)
  if(!crew)return disabled(label,'Stop your crew inside the ring')
  return {kind:'operate',site:chosen,unit:crew.id,label,note:D[crew.type].name+' · hold for 3s · spends 1 cell'}
 }
 if(l===5&&t.levels[1-a]===5)return disabled('Path closed','One final design per match')
 if(t.job?.branch===a&&t.job.level===l){
  const pause=jobIssue(s,p)
  return disabled(pause?'Research paused':'Researching · '+remaining(t.job.total-t.job.work),pause||'Research continues with the panel closed')
 }
 if(done+1<l)return {kind:'previous',label:'View '+roman[done+1]+'  ›',note:'Requires '+levelName(b,a,l-1)+' first'}
 if(l===5&&!t.proof[a])return {kind:'use',label:'View '+roman[4]+'  ›',note:'Operate '+levelName(b,a,4)+' at a site first'}
 const issue=techIssue(s,p,a)
 if(!issue)return {kind:'start',label:'Research · '+number(costs[l]),note:l===5?'Only one final design per match':'Available now'}
 const type=['','barracks','radar','lab','lab','lab'][l]
 if(!t.job&&!b.own().some(e=>e.type===type&&e.hp>0)&&!reason(s,p,type)){
  return {kind:'build',type,label:'Place '+D[type].name+' · '+number(D[type].cost),note:issue}
 }
 return disabled('Research · '+number(costs[l]),issue)
}
function refreshPanel(b){
 const {s,p,me,arsenal:ui}=b,t=me.tech,j=t.job
 const {shell}=ui
 write('funds',number(me.money));write('reserve',me.used+' / '+me.power)
 for(const el of shell.querySelectorAll('[data-node]')){
  const [a,l]=el.dataset.node.split('-').map(Number)
  const done=t.levels[a]>=l,busy=j?.branch===a&&j.level===l,closed=l===5&&t.levels[1-a]===5||l>2&&project(b)?.format==='blitz'
  const state=done?'done':busy?'busy':closed?'closed':t.levels[a]+1===l&&!techIssue(s,p,a)?'ready':'locked'
  if(el.dataset.state!==state)el.dataset.state=state
  text(el.querySelector('b'),done?'✓':busy?Math.round(j.work/j.total*100)+'%':closed?'×':'')
  text(el.querySelector('small'),done?(l<4?'In service':l===5&&t.used?'Spent':'Installed'):busy?'In progress':closed?'Closed':costs[l]+'  ·  '+(s.tick<floors[l]?'from '+time(floors[l]):times[l]/10+'s'))
 }
 const fork=$('budgetFork')
 const proof=t.proof.findIndex((ok,a)=>ok&&t.levels[a]===4&&!t.levels[1-a])
 fork.hidden=!!j||proof<0
 if(!fork.hidden){
  const stamp=proof+'/'+Math.ceil(s.tick/10)
  if(stamp!==ui.lastFork){
   // Update finish labels without replacing the focused design.
   const card=routes(me.faction,proof,s.tick,true)
   if(!fork.innerHTML||ui.proof!==proof)fork.innerHTML=card
   else{
    const template=document.createElement('template');template.innerHTML=card
    const items=template.content.querySelectorAll('span:last-child')
    fork.querySelectorAll('span:last-child').forEach((span,i)=>text(span,items[i].textContent))
   }
   ui.lastFork=stamp;ui.proof=proof
  }
 }
 const action=decision(b),commit=$('techCommit')
 write('researchNeed',action.note)
 text(commit,action.label);commit.disabled=!!action.disabled;commit.dataset.command=action.kind
 const pause=j&&jobIssue(s,p)
 write('working',j?(pause?'Paused · '+pause:levelName(b,j.branch,j.level)+' · '+remaining(j.total-j.work)):'Research queue idle')
 $('working').disabled=!j
 shell.querySelector('.techQueue b').style.width=(j?j.work/j.total*100:0)+'%'
 const plans=[]
 for(let f=0;f<3;f++){
  if(f===me.faction)continue
  if(t.salvage[f])plans.push(FACTIONS[f].name+' plans retained')
  else if(t.decode[f]||s.entities.some(e=>e.p===p&&e.type==='factory'&&e.techFaction===f)){
   plans.push(FACTIONS[f].name+' · '+(labReady(s,p)?'Decoding '+Math.floor(t.decode[f]/6)+'% · hold Factory':'Power a Research Centre to retain plans'))
  }
 }
 $('decodePlans').hidden=!plans.length
 if(plans.length)write('decodePlans',plans.join('  /  '))
 const hit=impact(b),jump=$('techImpact')
 jump.hidden=!hit
 if(hit)text(jump,hit.label)
 const cancel=$('cancelResearch')
 cancel.hidden=!j
 if(j)text(cancel,ui.cancel>b.t?'Cancel · refund '+Math.floor(j.cost*(j.total-j.work)/j.total):'Cancel')
 write('fieldCell',t.field?'Operating · '+remaining(30-t.field.work):t.cell>=300?'Cell ready':!labReady(s,p)?'Cell · Centre offline':j||me.power<=me.used?'Cell paused':'Cell · '+remaining(300-t.cell))
 for(const i of [0,1]){
  const button=shell.querySelector('[data-op=site'+i+']')
  button.disabled=!known(b,i)
  text(button.querySelector('span'),letters[i]+' · '+(sighted(b,i)?'Surveyed':button.disabled?'Unknown':'Signal'))
 }
 if(!ui.illustrated||!b.reduced){
  const canvas=shell.querySelector('canvas')
  if(canvas.offsetWidth){ui.paint(canvas,ui.model,b.color,b.reduced?0:b.t);ui.illustrated=true}
 }
}

function offer(b){
 const {s,p}=b
 return s.windows.find(w=>(!b.shroud||w.p===p||w.level===5)&&s.tick<w.end)
}
function hasShot(b){
 return b.s.windows.some(w=>(w.p===b.p||w.level===5)&&w.start<=b.s.tick&&b.s.tick<w.end&&!w.spent[b.p])
}
export function arsenalHUD(b){
 const {s,p,me,arsenal:ui}=b
 if(!ui)return
 const t=me.tech,j=t.job,button=$('research')
 if(b.shroud&&ui.lastTick<3600&&s.tick>=3600&&!s.sites.every((_,i)=>sighted(b,i)))b.notify('Site signals available · open Research to locate them','#f2c589')
 ui.lastTick=s.tick
 if(button){
  const state=button.querySelector('b')
  const label=j?jobIssue(s,p)?'Paused':Math.floor(100*j.work/j.total)+'%':t.field?'Active':''
  text(state,label);state.hidden=!label;button.classList.toggle('running',!!label)
 }
 if(ui.open){
  if(b.blocked||b.review||me.dead||s.winner!==null)close(b)
  else refreshPanel(b)
 }
 const {warning}=ui,hit=impact(b),shot=hit?.shot,win=offer(b),field=t.field
 if(ui.shot!==shot){
  ui.shot=shot
  ui.announcement.textContent=shot?'Late Salvo. '+hit.label+'. Choose Impact and move clear.':''
 }
 ui.impact=!!shot
 warning.title=shot?(s.salvos.length>1?'Centre on impact. Press again for the next mark.':'Centre on impact'):''
 let msg='',point,color,fire=false
 if(shot){
  point=shot;color=b.col(shot.p)
  msg=(hit.risk===0?'! ':'')+hit.label
 }else if(field&&!b.review&&!me.dead){
  point=s.sites[field.site];color=b.color
  msg='Site '+letters[field.site]+' · Hold '+remaining(30-field.work)
 }else if(win){
  point=s.sites[win.sites[0]];color=b.col(win.p)
  const name=branches[win.faction][win.branch].nodes[win.level-1].name
  fire=!b.review&&!me.dead&&hasShot(b)
  msg=s.tick<win.start?name+' · '+owner(b,win.p)+' · '+remaining(win.start-s.tick):
   (fire?'Late Salvo › ':name+' · ')+(win.level===5?'All sides':'Private')+' · '+remaining(win.end-s.tick)
 }else if(!b.review&&!me.dead&&s.winner===null&&!b.mode&&t.levels.some(l=>l>=4)){
  const i=s.sites.findIndex((_,k)=>sighted(b,k)&&b.selected.some(e=>operatorAt(s,p,k,e)))
  if(i>=0){point=s.sites[i];color=b.color;msg='Site '+letters[i]+' · Operate ›'}
 }
 warning.hidden=!msg
 if(msg){
  text(warning,msg);warning.style.setProperty('--warn',color)
  ui.point=point;ui.fire=fire;ui.openSite=!shot&&!win&&!field?s.sites.indexOf(point):-1
 }
}
export function weaponOrder(b,mode,at){
 const list=guns(b)
 if(!list.length){b.error('Select a Tempest');return}
 const gun=list.find(e=>!salvoIssue(b.s,b.p,e,at?.x,at?.y,mode))
 if(!gun){b.error(salvoIssue(b.s,b.p,list[0],at?.x,at?.y,mode));return}
 if(!at){b.setMode(mode);b.prevSig='';b.selectionHUD();return}
 if(b.send({cmd:'salvo',mode,id:gun.id,x:at.x,y:at.y})){
  b.setMode('');b.pulse(at,b.color)
  if(mode==='hold'){cue('defend');b.notify('Watching the mark · Move or Stop to cancel')}
 }
}
export function siteClick(b,pt){
 if(!b.arsenal||b.review||b.me.dead)return false
 const i=b.s.sites.findIndex((q,i)=>known(b,i)&&Math.hypot(pt.x-q.x,pt.y-q.y)<Math.max(1.1,16/b.cam.z/40))
 if(i<0)return false
 setResearch(b,i);return true
}
export function techStatus(b,e){
 const {s,p,me}=b,t=me.tech
 if(e.p!==p||e.build<1)return ''
 if(e.mission){
  const job=project(b)?.job
  if(job)return job.label+' · '+remaining(job.end-s.tick)+' · hold still'
 }
 if(e.order==='escort')return 'Escorting · Move or Stop to release'
 if(e.watch)return 'Watching · Stop cancels'
 if(e.silenced>s.tick)return 'Donor offline · '+remaining(e.silenced-s.tick)
 if(e.unfold>s.tick&&!e.walking)return 'Unfolding · '+remaining(e.unfold-s.tick)
 if(e.shield>s.tick)return 'Catch ring · '+remaining(e.shield-s.tick)
 if(e.plate>0)return 'Plate · '+Math.ceil(e.plate)+' HP'+(!e.lightPlate&&D[e.type].speed?' · Heavy':'')
 if(e.mast>=20)return 'Mast raised · +2 sight'
 if(folding(s,e))return 'Folded · +'+Math.round((travel(s,e)-1)*100)+'% speed'
 if(e.transit>s.tick)return 'Field speed +'+Math.round((travel(s,e)-1)*100)+'%'
 if(e.rush>s.tick)return 'Rush +15% · '+remaining(e.rush-s.tick)
 if(e.type==='lab'){
  if(!labReady(s,p))return 'Offline · restore power'
  if(t.job)return 'Research · '+Math.floor(t.job.work/t.job.total*100)+'%'
  return t.cell===300?'Cell ready · 1 / 1':me.power<=me.used?'Cell needs 1 spare power':'Cell · '+Math.floor(t.cell/3)+'%'
 }
 if(e.type==='factory'&&e.techFaction!=null&&e.techFaction!==me.faction){
  const f=e.techFaction
  return FACTIONS[f].name+(t.salvage[f]?' · plans retained':labReady(s,p)?' · decode '+Math.floor(t.decode[f]/6)+'%':' · plans on loan')
 }
 if(t.field?.unit===e.id)return 'Operating site '+letters[t.field.site]+' · '+remaining(30-t.field.work)
 if(e.type==='artillery'&&hasShot(b))return e.cd?'Reloading · '+remaining(e.cd):'Late Salvo ready'
 return ''
}
export function techEvent(b,ev){
 const {s,p}=b,k=ev.type
 if(k==='salvo'){
  if(ev.p===p){cue('attack',0,b.me.faction);return true}
  // All public marks for this tick have arrived before dispatch. Rank the
  // batch once, independently of the mark selected with the Impact button.
  const ui=b.arsenal
  if(ui.incomingTick===s.tick)return true
  ui.incomingTick=s.tick
  let risk='distant'
  if(b.review||b.me.dead||b.seekTick!=null||b.net?.catchingUp)risk=''
  else for(const shot of s.salvos){
   if(impactRisk(s,p,shot)!==0)continue
   if(shot.at===ev.at){risk='local';break}
   risk='' // An earlier local threat still covers us.
  }
  // A token keeps the audio cooldown local to this battle without
  // retaining the old UI, its listeners or its game state on the bus.
  cue('incoming',0,{risk,session:ui.warningSession??=Symbol()})
  return true
 }
 if(k==='salvoImpact'){
  const x=ev.x*48,y=ev.y*32,at=b.screen(ev)
  const local=at.x>-96&&at.y>-96&&at.x<b.w+96&&at.y<b.h+96
  if(ev.intercepted)b.notify('Late Salvo intercepted','#f1c489')
  if(local){
   b.fx.ring(x,y,86,ev.intercepted?'#9af4e5':b.col(ev.p),.85)
   if(!ev.intercepted)b.fx.blast(x,y,1.18,true)
   cue(ev.intercepted?'capture':'explosion',clamp(at.x/b.w*2-1,-1,1),'artillery')
  }
  return true
 }
 if(!['surveySite','research','aborted','operation','activation','decoded'].includes(k))return false
 if(ev.p!==p||b.review||b.me.dead)return true
 let note=''
 if(k==='surveySite')note='Site '+letters[ev.site]+' surveyed'+(b.me.tech.levels.some(l=>l>=4)?'':' · Required for IV')
 if(k==='research')note=levelName(b,ev.branch,ev.level)+' ready'+(ev.level===3?' · Tempest gains Hold shot':ev.level>=4?' · Operate at a site':'')
 if(k==='aborted')note='Operation interrupted · hold still and secure the ring'
 if(k==='activation')note=levelName(b,ev.branch,ev.level)+(ev.level===5?' · All sides in 8s':' · Late Salvo available')
 if(k==='decoded')note=FACTIONS[ev.faction].name+' plans retained for this match'
 if(note){b.notify(note,ev.type==='aborted'?'#ffad7c':b.color);cue(ev.type==='aborted'?'error':'capture')}
 return true
}

const tau=Math.PI*2
function ellipse(c,x,y,rx,ry,color,width,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function label(c,x,y,name,color,z){
 c.save();c.translate(x,y);c.scale(1/z,1/z)
 c.font='bold 12px Ink,sans-serif';c.textAlign='center'
 const w=c.measureText(name).width+16
 c.fillStyle='#090e13ed';c.fillRect(-w/2,-13,w,20)
 c.fillStyle=color;c.fillRect(-w/2,-13,2,20);c.fillText(name,0,1)
 c.restore()
}
export function equipment(c,b,e,up,color,selected){
 const tick=b.s.tick,z=b.cam.z
 if(!e.plate&&!e.mast&&!(e.shield>tick||e.silenced>tick||e.unfold>tick||e.rush>tick||e.transit>tick))return
 if(e.shield>tick){
  c.setLineDash([11/z,6/z]);ellipse(c,0,0,240,160,'#a6f7ffb0',1.5/z,'#57d5e910');c.setLineDash([])
 }
 if(e.mast>=20&&selected&&e.p===b.p){
  for(const eye of b.me.tech.eyes)if(eye.r===13&&Math.hypot(eye.x-e.x,eye.y-e.y)<=3.01){
   c.setLineDash([7/z,6/z]);ellipse(c,(eye.x-e.x)*48,(eye.y-e.y)*32,13*48,13*32,color+'96',1.3/z);c.setLineDash([])
  }
 }
 // Avoid a second floating label. Use one small silhouette beside the hull.
 if(z<.5&&!selected)return
 c.save();c.translate((D[e.type].r*48+3),-up*.55);c.scale(1/z,1/z)
 const fill=e.silenced>tick?'#ff826b':e.plate?'#f9d6a0':color
 c.fillStyle='#0a0d12ee';c.strokeStyle=fill;c.lineWidth=1.7
 if(e.plate){
  c.beginPath();c.moveTo(-6,-7);c.lineTo(6,-7);c.lineTo(5,2);c.lineTo(0,7);c.lineTo(-5,2);c.closePath();c.fill();c.stroke()
  c.fillStyle=fill;c.fillRect(-2,-4,4,Math.min(7,e.plate/9))
 }else if(e.mast>=20){
  c.fillRect(-8,-7,16,16)
  c.beginPath();c.moveTo(0,7);c.lineTo(0,1);c.stroke()
  for(const r of [4,7]){c.beginPath();c.arc(0,2,r,3.94,5.48);c.stroke()}
 }else if(e.silenced>tick||e.unfold>tick&&!e.walking){
  c.fillRect(-7,-8,14,16);c.fillStyle=fill;c.fillRect(-4,-5,3,10);c.fillRect(1,-5,3,10)
 }else if(e.rush>tick||e.transit>tick||e.unfold>tick){
  c.fillRect(-7,-6,14,13);c.beginPath()
  for(const x of [-5,1]){c.moveTo(x,-4);c.lineTo(x+4,0);c.lineTo(x,4)}
  c.stroke()
 }
 c.restore()
}
function fieldWindow(b,i){
 const {s,p}=b
 return s.windows.find(w=>w.sites.includes(i)&&w.end>s.tick&&
  (w.level===5||w.p===p||b.canInspect(s.sites[i])))
}
// Excavation material belongs under fog. The public signal alone supplies
// no terrain sample. A surveyed site gets a letter, never a second machine.
export function fieldSites(c,b,within){
 const {s,cam:{z}}=b
 if(b.cameraMode)return
 for(let i=0;i<s.sites.length;i++){
  const site=s.sites[i]
  if(!known(b,i)||!within(site,340))continue
  const visited=!b.shroud||sighted(b,i),w=fieldWindow(b,i)
  const tint=w?b.col(w.p):'#f6c888'
  const pt=b.mouse&&b.world(b.mouse)
  const inspect=pt&&inField(pt,site)||b.arsenal.open&&b.arsenal.site===i||b.selected.some(e=>e.p===b.p&&Math.hypot(e.x-site.x,e.y-site.y)<6)
  c.save();c.translate(site.x*48,site.y*32)
  if(visited&&inspect||w||b.me.tech.field?.site===i||b.mode==='late'){
   const r=w?sharedR:fieldR
   c.setLineDash([8/z,6/z]);ellipse(c,0,0,r*48,r*32,tint+'b4',1.5/z,w?tint+'24':'#da96290c');c.setLineDash([])
  }
  if(!visited){
   ellipse(c,0,0,15/z,15/z,'#edc79299',1.4/z)
   ellipse(c,0,0,3/z,3/z,tint,2/z)
  }
  const title=w?(w.level===5?'V':'IV')+' · '+owner(b,w.p)+' · '+remaining((s.tick<w.start?w.start:w.end)-s.tick):
   inspect?'Site '+letters[i]+(visited?'':' · Signal'):letters[i]
  label(c,0,visited?-56-11/z:-28/z,title,tint,z)
  c.restore()
 }
}
function reticle(c,a,r,tint,z,fill=false){
 const x=a.x*48,y=a.y*32
 ellipse(c,x,y,r*48,r*32,'#090c11b8',4/z,fill?tint+'32':null)
 ellipse(c,x,y,r*48,r*32,tint,2/z)
 c.fillStyle=tint
 c.fillRect(x-7/z,y-1/z,14/z,2/z);c.fillRect(x-1/z,y-7/z,2/z,14/z)
}
export function fieldShots(c,b,point){
 const {s,p,cam:{z},mode}=b,r=D.artillery.splash
 if(!s.salvos.length&&!b.selected.some(e=>e.type==='artillery'))return
 c.save()
 if(!b.cameraMode)for(const u of b.selected)if(u.p===p&&u.type==='artillery'){
  if(u.watch)reticle(c,u.watch,r,b.color,z)
  if((mode==='late'||mode==='hold')&&b.selected.length>1){
   c.setLineDash([8/z,8/z])
   ellipse(c,u.x*48,u.y*32,D.artillery.range*48,D.artillery.range*32,b.color,1.3/z)
   c.setLineDash([])
  }
 }
 if(point&&(mode==='late'||mode==='hold')){
  const valid=guns(b).some(u=>!salvoIssue(s,p,u,point.x,point.y,mode))
  reticle(c,point,r,valid?b.color:'#ff896f',z,true)
 }
 for(const shot of s.salvos){
  const tint=b.col(shot.p),left=shot.at-s.tick,x=shot.x*48,y=shot.y*32
  if(left<=6&&!b.reduced)b.fx?.incoming?.(c,x,y,left-clamp((b.t-(b.blendAt??b.t))*10*b.speed||0,0,1))
  reticle(c,shot,r,tint,z,true)
  const a=clamp(left/40,.03,1)
  ellipse(c,x,y,r*48*a,r*32*a,'#fff1d6',1.4/z)
  label(c,x,y-32*r-16/z,owner(b,shot.p)+' · '+remaining(left),tint,z)
 }
 c.restore()
}
export function mapSites(c,b,sx,sy,scale=1,mini=false){
 if(!b.s.astra)return
 const {s}=b,r=(mini?6:9)*Math.sqrt(scale)
 mapMarks(c,b,sx,sy,scale,mini)
 c.save()
 for(let i=0;i<s.sites.length;i++){
  if(!known(b,i))continue
  const site=s.sites[i],x=site.x*sx,y=site.y*sy,w=fieldWindow(b,i)
  const tint=w?b.col(w.p):'#f6c888'
  if(w)ellipse(c,x,y,sx*sharedR,sy*sharedR,tint,2,tint+'21')
  if(b.shroud&&!sighted(b,i))c.setLineDash([r*.55,r*.33])
  ellipse(c,x,y,r,r,tint,2,'#10171e')
  c.setLineDash([])
  c.fillStyle=tint;c.font='bold '+Math.round(1.45*r)+'px Ink';c.textAlign='center'
  c.fillText(letters[i],x,y+r*.5)
 }
 for(const shot of s.salvos){
  const x=shot.x*sx,y=shot.y*sy,tint=b.col(shot.p)
  ellipse(c,x,y,Math.max(r*1.45,sx*D.artillery.splash),Math.max(r*1.45,sy*D.artillery.splash),tint,3,tint+'54')
  ellipse(c,x,y,r*.48,r*.48,'#fff3d9',2)
  if(!mini)label(c,x,y-r*2.4,owner(b,shot.p)+' · '+remaining(shot.at-s.tick),tint,.75/scale)
 }
 c.restore()
}
