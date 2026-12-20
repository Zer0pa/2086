// Personal history is a display projection. No new orders, game state,
// simulation events or opponent transcripts are needed to tell this story.
import {D} from './sim.js'
import {READ86} from './legacy86.js'
import {esc,icon,time} from './ui.js'

// A volunteer can arrive late, stand down or die. Only a successful copy
// with actual protected ticks supplies credit. Never infer it for old saves.
export function protection(e){
  const a=e?.kind==='recovered'&&e.protection
  if(!a||typeof a.actor!=='string'||!a.actor||!D[a.unit]?.damage||!Number.isInteger(a.ticks)||a.ticks<1||a.ticks>READ86||
    !Number.isInteger(a.at)||a.at<0||a.at+a.ticks-1>e.tick||!Number.isFinite(a.x)||!Number.isFinite(a.y))return
  const credit={actor:a.actor,unit:a.unit,ticks:a.ticks,at:a.at,x:a.x,y:a.y}
  if(Number.isFinite(a.unitX)&&Number.isFinite(a.unitY)&&Math.hypot(a.unitX-a.x,a.unitY-a.y)<=5){
    credit.unitX=a.unitX;credit.unitY=a.unitY
  }
  return credit
}
const point=e=>({tick:e.tick,x:e.x,y:e.y})
const positive=t=>Number.isInteger(t)&&t>0
const clock=t=>time(t)+'.'+t%10
const seconds=t=>t<600?t/10+'s':Math.floor(t/600)+'m '+(t%600)/10+'s'
const mobile=e=>!!D[e.unit]?.speed
const first=a=>a.actor.split(' ')[0]
const death=e=>e.captured?'was captured':e.post?'was destroyed':'fell'
const earned=(list,a)=>list.find(e=>e.kind==='loss'&&e.actor===a.actor&&e.unit===a.unit&&e.tick>=a.at)
const recordLoss=e=>({...point(e),captured:e.role==='captured',post:!mobile(e)})

// A route past the pickup is not proof of intervention. Match a single
// accepted order to this seat's journal, at this exact tick. Strategic
// routines, formation leads, queue appends and stale movements do not count.
function attribution(h,p,tape,copy,fall){
 const a=copy.protection
 if(!mobile(a)||!fall)return
 const rows=h.history.filter(e=>e.tick>=fall.tick&&e.tick<=copy.tick&&e.unit===a.unit)
 const offer=rows.find(e=>e.kind==='rescue'&&e.actor===a.actor&&e.tick<=a.at)
 const served=rows.some(e=>e.kind==='screened'&&e.actor===a.actor&&e.tick===copy.tick)
 const move=rows.findLast(e=>e.kind==='order'&&e.id===a.id&&e.tick>fall.tick&&e.tick<=a.at)
 if(move&&move.count===1&&move.cmd==='move'&&move.role==='move'&&
    Math.hypot(move.x-a.x,move.y-a.y)<=5&&(!offer||move.tick>offer.tick)){
  const sent=tape?.orders?.[move.tick-1]
  if(Array.isArray(sent)&&sent.some(c=>c.p===p&&c.cmd==='move'&&!c.routine&&!c.append&&
    c.ids?.length===1&&c.ids[0]===a.id&&c.x===move.x&&c.y===move.y))
   return {kind:offer?'both':'ordered',tick:move.tick}
 }
 if(offer&&served)return {kind:'volunteer',tick:offer.tick}
}

// Preserve one named defender's evidence before the rolling 64-entry
// chronicle rotates out an early decision or casualty. This is local tape
// metadata only. Replay, practice and archived input are never edited.
export function witness55(b){
 const {s,p,tape}=b
 if(!tape||b.review||b.practice||!(s.series>=4))return
 const h=s.chronicle?.[p]
 if(!h||h.fellAt==null)return
 const last=h.history.at(-1)
 let memo=tape.duty55
 if(last?.tick!==s.tick&&s.winner===null)return
 if(!memo){
  const copy=h.history.find(e=>e.kind==='recovered')
  if(!copy)return
  const fall=h.history.find(e=>e.kind==='fallen'&&e.tick<=copy.tick)
  if(!fall)return
  memo=tape.duty55={p,name:h.name,fall:fall.tick,copy:copy.tick}
  const a=protection(copy)
  if(a){
   memo.actor=a.actor
   const action=attribution(h,p,tape,copy,fall)
   if(action)memo.action=action
   const casualty=earned(h.history,a)
   if(casualty)memo.loss=recordLoss(casualty)
  }
 }
 if(memo.p!==p||memo.name!==h.name)return
 if(memo.actor&&!memo.loss&&last?.tick===s.tick){
  for(let i=h.history.length-1;i>=0&&h.history[i].tick===s.tick;i--){
   const e=h.history[i]
   if(e.kind==='loss'&&e.actor===memo.actor){memo.loss=recordLoss(e);break}
  }
 }
 if(h.returned&&positive(h.restoredAt))memo.back=h.restoredAt
 if(s.winner!==null&&memo.back)memo.finished=s.tick
}

// Carry one clock across an explicit Take command fork, only after the
// same officer fell in the same recording. Both outcomes must be observed.
export function comparison55(b){
 const {s,p,review}=b
 const older=review?.duty55,h=s.chronicle?.[p]
 if(!review?.opts||review.opts.takeover||review.p!==p||older?.p!==p||older.finished!==review.end||
    !positive(older.finished)||!positive(older.copy)||!positive(older.back)||older.back>older.finished||
    !(older.back>older.copy&&older.copy>s.tick)||h?.phase!=='rescue'||h.drone.phase!=='outbound'||
    older.name!==h.name||older.fall!==h.fellAt||older.fall>s.tick||h.returned||s.winner!==null||
    s.seed!==review.opts.seed||s.map!==review.opts.map||review.opts.series!==s.series)return {}
 return {original55:{p,fall:older.fall,copy:older.copy,back:older.back}}
}
function comparison(s,p,tape,fall,copy,back){
 const o=tape?.original55,b=tape?.origin,h=b?.chronicle?.[p]
 if(!o||!fall||!back||s.winner===null||o.p!==p||o.fall!==fall.tick||!positive(o.back)||o.back<=o.copy||
    h?.phase!=='rescue'||h.drone?.phase!=='outbound'||h.fellAt!==o.fall||h.name!==s.chronicle[p].name||
    b.map!==s.map||b.seed!==s.seed||b.tick<o.fall||!(b.tick<copy.tick&&b.tick<o.copy))return
 return o.back-back.tick
}

// A stored decision must match the secured copy. Keep older reports with
// no supporting evidence neutral. Distinguish a capture from a death.
function account(h,p,tape,at){
 const copy=h.history.find(e=>e.kind==='recovered'&&e.tick<=at),a=protection(copy)
 if(!a)return
 const fall=h.history.find(e=>e.kind==='fallen'&&e.tick<=a.at)
 const saved=tape?.duty55
 const memo=saved?.p===p&&saved.actor===a.actor&&saved.copy===copy.tick&&saved.fall===fall?.tick&&saved.name===h.name?saved:null
 const action=memo?.action||attribution(h,p,tape,copy,fall)
 const lost=earned(h.history,a)
 const loss=lost?recordLoss(lost):memo?.loss
 const back=h.history.find(e=>e.kind==='restored'&&e.tick>copy.tick&&e.tick<=at)
 const detail={actor:a.actor,copy:copy.tick}
 if(action&&action.tick>=fall?.tick&&action.tick<=a.at)detail.action={tick:action.tick,kind:action.kind}
 if(loss&&positive(loss.tick)&&loss.tick>=a.at&&loss.tick<=at&&Number.isFinite(loss.x)&&Number.isFinite(loss.y))
  detail.loss={...point(loss),captured:!!loss.captured,post:!mobile(a)}
 return {a,fall,copy,back,detail}
}
export function personal55(s,p,tape){
 const info=account(s.chronicle[p],p,tape,s.tick)
 if(!info)return
 const {detail,fall,copy,back}=info
 const delta=comparison(s,p,tape,fall,copy,back)
 if(delta)detail.difference=delta
 const origin=tape?.origin?.tick
 if(positive(origin))detail.origin=origin
 return detail
}

export function recentLoss55(b){
 const saved=b.tape?.duty55
 if(!saved||saved.p!==b.p||saved.name!==b.s.chronicle?.[b.p]?.name||!saved.actor||saved.copy>b.s.tick)return ''
 const e=saved.loss
 return e&&b.s.tick>=e.tick&&b.s.tick-e.tick<90?saved.actor+' '+death(e):''
}
function subject(a,action){
 const who=mobile(a)?first(a):a.actor
 if(action?.kind==='ordered')return 'On the commander’s order, '+who
 if(action?.kind==='both')return who+' volunteered, then received a Move order. '+who
 if(action?.kind==='volunteer')return who+' volunteered and'
 return who
}
function aftermath(a,loss,copy){
 const gap=loss.tick-copy.tick
 const who=mobile(a)?first(a):a.actor
 return who+' '+death(loss)+' '+(!gap?'as the copy finished':seconds(Math.abs(gap))+(gap>0?' after':' before')+' the copy finished')+'.'
}
function link(e,label,origin){
 if(!e||!positive(e.tick)||e.tick<origin||!Number.isFinite(e.x)||!Number.isFinite(e.y))return ''
 const title=esc('Replay · '+(label==='Copy'?'Recording copy':label==='Return'?'Return to duty':label)+' · '+clock(e.tick))
 return '<button data-a="moment:'+e.tick+':'+Number(e.x)+':'+Number(e.y)+'" aria-label="'+title+'" title="'+title+'">'+icon('play',13)+esc(label)+'</button>'
}
export function protectionStory(r,replay=false){
 if(!r)return ''
 const info=account(r,r.p,null,r.at)
 if(!info)return ''
 const {copy,a,back}=info
 const saved=r.duty55
 const detail=saved?.actor===a.actor&&saved.copy===copy.tick?saved:info.detail
 const {action,difference,origin=0}=detail
 const evidence=detail.loss
 const loss=evidence&&positive(evidence.tick)&&evidence.tick>=a.at&&evidence.tick<=r.at?evidence:null
 const who=mobile(a)?first(a):a.actor
 const copyText=subject(a,action)+' protected '+r.name+'’s recording for '+seconds(a.ticks)+'.'
 const ended=r.history.find(e=>e.kind==='lost'&&e.tick>=copy.tick&&e.tick<=r.at)
 const ending=ended?.role==='second loss'?'fell again':ended?.role==='captured'?'was captured':''
 const together=back&&ending&&!(loss&&loss.tick>back.tick&&loss.tick<ended.tick)
 const outcome=back?r.name+' returned to duty at '+clock(back.tick)+
  (together?' and '+ending+' '+seconds(ended.tick-back.tick)+' later.':'.'):
  ended?.role==='Core lost'?'The Core was destroyed before '+r.name+' could return.':
  r.history.some(e=>e.kind==='reconstruction')?'Reconstruction began at the Core.':
  r.history.some(e=>e.kind==='archived')?'The recording reached the Core.':'The drone secured the copy.'
 const clauses=[{tick:copy.tick,text:copyText},{tick:back?.tick??Infinity,text:outcome}]
 if(back&&ended&&!together){
  const how=ending?r.name+' '+ending:ended.role==='Core lost'?'The Core was destroyed':''
  if(how)clauses.push({tick:ended.tick,text:how+' '+seconds(ended.tick-back.tick)+' after the return.'})
 }
 if(loss)clauses.push({tick:loss.tick,text:aftermath(a,loss,copy)})
 const sentence=clauses.sort((u,v)=>u.tick-v.tick).map(c=>c.text).join(' ')
 const comparison=back&&Number.isInteger(difference)&&difference&&back.tick+difference>(info.fall?.tick??0)?
  '<small>'+esc(r.name)+' returned '+seconds(Math.abs(difference))+(difference>0?' earlier':' later')+' than in the original replay ('+clock(back.tick+difference)+').</small>':''
 const position={tick:a.at,x:a.unitX==null?a.x:(a.x+a.unitX)/2,y:a.unitX==null?a.y:(a.y+a.unitY)/2}
 const buttons=replay?[link(position,'Copy',origin),link(loss,loss?.captured?'Capture':loss?.post?'Loss':who+' fell',origin),link(back,'Return',origin)].join(''):''
 return '<section class="story55"><strong>'+esc(a.actor)+' · '+esc(D[a.unit].name)+'</strong><p>'+esc(sentence)+'</p>'+comparison+
  (buttons?'<div aria-label="Replay moments">'+buttons+'</div>':'')+'</section>'
}

export function fieldStory55(b,kind){
 const {s,p}=b,h=s.chronicle[p]
 if(!h.history)return ''
 const info=account(h,p,b.review||b.tape,s.tick)
 if(!info)return ''
 const {a,copy,back,detail:{action,loss}}=info
 const ended=back&&h.history.find(e=>e.kind==='lost'&&e.tick>=back.tick)
 if(!kind&&ended&&s.tick-ended.tick<48){
  if(ended.role==='second loss')return h.name+' fell again '+seconds(ended.tick-back.tick)+' after returning'
  if(ended.role==='captured')return h.name+' was captured after returning'
  return ''
 }
 if(!kind&&back&&!ended&&s.tick-back.tick<50&&!(loss?.tick>back.tick))
  return h.name+' returned · '+a.actor+' protected the copy'
 if(!kind&&loss&&s.tick-loss.tick<48&&loss.tick>=copy.tick)return aftermath(a,loss,copy)
 if(kind==='recovered'||!kind&&s.tick-copy.tick<48){
  const source=action?.kind==='volunteer'?' volunteered':action?.kind==='ordered'?' on orders':action?.kind==='both'?' volunteered, then took orders':''
  return a.actor+source+' · Protected '+h.name+'’s recording for '+seconds(a.ticks)
 }
 return ''
}
export function replayStory55(b){
 if(!b.review||b.review.p!==b.p||!b.s.chronicle?.[b.p]?.fellAt)return ''
 return fieldStory55(b)
}
