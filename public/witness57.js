// Pure projection of current, seat-owned story evidence. Call after a
// simulation step, when s.events still contains that step's events.
// No writes, orders, enemy transcripts, hidden positions or rendering here.
import {D} from './sim.js'
import {branches,epochs} from './astra.js'
import {THEATRES} from './campaign-data.js'

const ROMAN=['','I','II','III','IV','V']
const finitePoint=e=>Number.isFinite(e?.x)&&Number.isFinite(e?.y)
const positiveTick=t=>Number.isInteger(t)&&t>=0
const card=(key,kind,tick,actor,title,text,extra={})=>({key,kind,tick,actor,title,text,...extra})

function ordinary(b){
 const s=b?.s
 return !!s&&!b.review&&!b.practice&&s.legacy86===true&&s.series>=4&&
  ['standard','expedition'].includes(s.campaign?.format)
}

function officerMoments(s,p,h){
 const out=[]
 if(!Array.isArray(h.history)||!h.name)return out
 for(const e of h.history){
  if(e.tick!==s.tick||!positiveTick(e.tick))continue
  const actor=h.name,pt=finitePoint(e)?{x:e.x,y:e.y}:{}
  if(e.kind==='promotion'&&Number.isInteger(e.rank)&&e.rank>=2&&e.rank<=6&&e.id>0&&
     (e.id===h.id||h.fellAt===e.tick&&h.history.some(f=>f.kind==='fallen'&&f.id===e.id&&f.tick===e.tick))){
   out.push(card('promotion:'+e.tick+':'+e.rank,'promotion',e.tick,actor,
    actor+' earned rank '+e.rank,'A battlefield promotion was recorded after the officer’s own kills.',pt))
  }else if(e.kind==='fallen'&&e.id>0&&h.fellAt===e.tick&&h.phase==='rescue'){
   out.push(card('fallen:'+e.tick,'fall',e.tick,actor,'Officer down',
    actor+' fell. The recording drone is now trying to reach the Core.',pt))
  }else if(e.kind==='recovered'){
   const a=e.protection
   if(!a||typeof a.actor!=='string'||!a.actor.trim()||!D[a.unit]?.damage||
    !Number.isInteger(a.ticks)||a.ticks<1||a.ticks>20||!Number.isInteger(a.at)||a.at<0||
    a.at+a.ticks-1>e.tick||!finitePoint(a))continue
   out.push(card('recovered:'+e.tick+':'+a.actor,'recovery',e.tick,a.actor,
    'Recording recovered',a.actor+' held the line for '+(a.ticks/10)+'s while '+actor+'’s recording copied.',
    {x:a.x,y:a.y,subject:actor}))
  }else if(e.kind==='archived'){
   out.push(card('archived:'+e.tick,'arrival',e.tick,actor,'The recording reached the Core',
    actor+'’s recovered recording reached the Core.',pt))
  }else if(e.kind==='reconstruction'){
   out.push(card('reconstruction:'+e.tick,'reconstruction',e.tick,actor,'Reconstruction began',
    'The Core began rebuilding '+actor+' from the recovered recording.',pt))
  }else if(e.kind==='restored'){
   out.push(card('restored:'+e.tick,'return',e.tick,actor,actor+' returned to duty',
    'The officer was restored to the field.',pt))
  }else if(e.kind==='lost'){
   const ending=e.role==='captured'?'was captured':e.role==='second loss'?'was lost in a second fall':
    e.role==='Core lost'?'was lost when the Core fell':e.role==='Recording expired'?'was lost when the recording expired':'was lost'
   out.push(card('lost:'+e.tick+':'+String(e.role||''),'loss',e.tick,actor,'Officer lost',actor+' '+ending+'.',pt))
  }
 }
 return out
}

function researchMoments(s,p){
 if(s.campaign?.format!=='standard'||!s.astra||!Array.isArray(s.events))return []
 const pl=s.players?.[p],faction=pl?.faction,tech=pl?.tech
 if(!Number.isInteger(faction)||!tech)return []
 const out=[]
 for(const e of s.events){
  if(e?.type!=='research'||e.p!==p||!Number.isInteger(e.branch)||!Number.isInteger(e.level)||
   e.branch<0||e.branch>1||e.level<1||e.level>5||!positiveTick(s.tick)||
   (tech.levels?.[e.branch]||0)<e.level)continue
  const node=branches[faction]?.[e.branch]?.nodes?.[e.level-1]
  const path=branches[faction]?.[e.branch]
  if(!node||!path)continue
  out.push(card('research:'+s.tick+':'+e.branch+':'+e.level,'research',s.tick,
   path.name+' program',node.name+' completed',
   'Your '+path.name+' program completed Epoch '+ROMAN[e.level]+' · '+epochs[e.level]+'. '+node.desc))
 }
 return out
}

function discoveryMoments(s,p){
 const m=s.campaign,c=m?.crews?.[p],theatre=m?.theatre
 if(m?.format!=='expedition'||!c||!Array.isArray(c.findings))return []
 const field=THEATRES[theatre]
 const out=[]
 for(let i=c.findings.length-1;i>=0;i--){
  const f=c.findings[i]
  if(f?.tick<s.tick)break
  if(!f||f.tick!==s.tick||!positiveTick(f.tick)||typeof f.id!=='string'||
   typeof f.title!=='string'||!f.title.trim()||typeof f.text!=='string'||!f.text.trim())continue
  const signal=Array.isArray(c.signals)?c.signals.findLast(z=>z.type==='find'&&z.tick===f.tick&&z.text===f.title):null
  const landmark=Number.isInteger(signal?.site)?field?.landmarks?.[signal.site]:null
  const extra=landmark&&Number.isFinite(landmark.x)&&Number.isFinite(landmark.y)?
   {site:landmark.name,x:landmark.x,y:landmark.y}:{}
  out.push(card('finding:'+f.id+':'+f.tick,'discovery',f.tick,field?.crew?.split(' · ')[0]||'Field crew',
   f.title,f.text,extra))
 }
 return out
}

// Returns only story cards recorded at this exact tick. The source collections
// are already bounded/current-step (chronicle 64 rows, simulation events for
// one step, campaign findings capped by their subsystem).
export function witness57(b){
 if(!ordinary(b))return []
 const {s,p}=b,h=s.chronicle?.[p]
 if(!Number.isInteger(p)||!h||!positiveTick(s.tick))return []
 return [
  ...officerMoments(s,p,h),
  ...researchMoments(s,p),
  ...discoveryMoments(s,p)
 ]
}
