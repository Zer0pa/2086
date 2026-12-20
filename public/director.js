// Presentation only. This file must never send orders or mutate the simulation.
import {D} from './sim.js'
import {cue,musicBus} from './sound.js'
const calls={scout:'scout',guard:'guard',anvil:'anvil',tide:'tide',ghost:'ghost',peregrine:'peregrine',breaker:'breaker',bellwether:'bellwether',veil:'veil',undertow:'undertow',carrier:'carrier',shrike:'shrike',mole:'mole',goliath:'goliath',hail:'hail',coil:'coil',blade:'blade',airfield:'sky',dock:'sea',radar:'radar',factory:'factory',landing:'landing',lift:'lift'}
export function direction(prefs,s,p,saved,onVoice=()=>{}){
 let under=s.players[p].used>s.players[p].power,started=0,fly=null
 const {announce,stop}=radio(prefs,onVoice,!saved?.review&&!s.players[p].dead)
 function onCameraFrame(b,dt){
  if(b.reduced||b.introInterrupted||b.cameraMode||b.blocked||!prefs.flyover||b.review||b.net||saved||started>=2.65)return
  if(!fly)fly={...b.cam}
  started+=dt
  const u=1-Math.min(1,started/2.65)
  const ease=u*u*(3-2*u)*(b.touchInput?.26:.74)
  b.cam.x=fly.x+(b.side/2-fly.x)*(s.map===10?.047:.235)*ease
  b.cam.y=fly.y+(b.side/2-fly.y)*(s.map===10?.047:.235)*ease
  b.cam.z=fly.z*(1-.44*ease)
 }
 function onEvents(state,events,b){
  if(b.review||b.blocked)return
  const me=state.players[p]
  if(me.dead)return
  // Read only the local Core and already disclosed events. The urgent
  // double pulse also works with command speech switched off.
  const hit=events.find(e=>e.type==='hit'&&e.p===p&&e.unit==='core')
  if(hit){
   const core=state.entities.find(u=>u.id===hit.id&&u.p===p&&u.type==='core')
   if(core&&core.hp>0){
    const critical=core.hp<=core.maxHp*.35
    cue(critical?'critical':'alarm')
    announce(critical?'critical':'threat',critical?12:23)
   }
  }
  if(!prefs.voice)return
  const low=me.used>me.power
  if(low!==under){under=low;announce(low?'power':'restore',12,low)}
  for(const ev of events){
   if(ev.type==='lost'&&ev.p!==p)announce('eliminated',8,1)
   if(ev.type==='explosion'&&ev.unit==='bridge')announce('bridge',6,1)
   if(ev.type==='capture'&&ev.id===state.crossing?.spire){announce(ev.p===p?'seize':'retake',5,1);continue}
   if(ev.p!==p)continue
   if(ev.type==='deploy')announce('factoryRise',12,1)
   if(ev.type==='hit'&&ev.unit!=='core'&&D[ev.unit]?.building&&!hit)announce('warning',36)
   else if(ev.type==='ability')announce('ability',8)
   else if(ev.type==='capture')announce('capture',8)
   else if(ev.type==='built')announce(calls[ev.unit]||(!D[ev.unit]?.building?'ready':null),18)
  }
 }
 return {onCameraFrame,onEvents,announce,stop}
}

// Pending speech reserves priority. Only a successful start spends a
// repeat window. The separate Core effect above never waits on a clip.
function radio(prefs,onVoice,prime){
 const urgent=['threat','critical']
 const cache=new Map(),loading=new Map(),last=new Map(),failures=new Map()
 const enabled=()=>prefs.voice&&!prefs.muted&&prefs.sfx>0&&!document.hidden
 const running=ctx=>!ctx||ctx.state==='running'
 const path=id=>'/voice/'+id+'.mp3'
 const fallback=Symbol()
 let current,intro,until=0,rank=0,ducked=false,listening=null
 function duck(on){
  if(ducked!==on){ducked=on;onVoice(on)}
 }
 function interrupted(){
  if(document.hidden||!running(listening))return stop()
  if(!intro)return
  const launch=performance.now()<intro.until&&listening===musicBus()?.ctx
  clearTimeout(intro.timer)
  intro=null
  detach()
  if(launch){announce('start');warm()}
 }
 function listen(ctx){
  if(listening===ctx)return
  listening?.removeEventListener?.('statechange',interrupted)
  listening=ctx
  ctx?.addEventListener?.('statechange',interrupted)
  document.addEventListener?.('visibilitychange',interrupted)
 }
 function detach(){
  if(current||loading.size||intro)return
  document.removeEventListener?.('visibilitychange',interrupted)
  listening?.removeEventListener?.('statechange',interrupted)
  listening=null
 }
 function abort(load){
  if(loading.get(load.id)===load)loading.delete(load.id)
  clearTimeout(load.timeout)
  load.controller.abort()
 }
 function release(call){
  if(current!==call)return
  current=null
  clearTimeout(call.timeout)
  if(call.load)abort(call.load)
  if(call.src){
   call.src.onended=null
   if(call.started&&!call.ended)call.src.stop()
   call.src.disconnect()
  }
  call.gain?.disconnect()
  const a=call.media
  if(a){
   a.onplaying=a.onpause=a.onended=a.onwaiting=a.onerror=null
   a.pause()
   a.removeAttribute?.('src')
   a.load?.()
  }
  duck(false)
  detach()
 }
 function stop(){
  prime=false
  clearTimeout(intro?.timer)
  intro=null
  if(current)release(current)
  for(const load of loading.values())abort(load)
  cache.clear()
  detach()
 }
 function valid(call){
  if(current!==call)return false
  if(enabled()&&running(call.ctx)&&(!call.ctx||musicBus()?.ctx===call.ctx))return true
  release(call)
  return false
 }
 function fail(call){
  if(!valid(call))return
  // No timer retries. A fresh matching event may try after 1, 2, 4 or 8 s.
  const delay=Math.min(8000,(failures.get(call.id)?.delay??500)*2)
  failures.set(call.id,{until:performance.now()+delay,delay})
  release(call)
 }
 function begin(call){
  if(!valid(call))return
  if(!call.started){
   clearTimeout(call.timeout)
   call.started=true
   const t=performance.now()
   last.set(call.id,t)
   failures.delete(call.id)
   rank=call.rank
   until=t+(rank===3?2100:3250)
  }
  duck(true)
 }
 function native(call){
  if(!valid(call))return
  try{
   const a=call.media=new Audio()
   a.onplaying=()=>begin(call)
   a.onended=()=>release(call)
   a.onwaiting=()=>{if(current===call)duck(false)}
   a.onpause=a.onerror=()=>call.started?release(call):fail(call)
   a.src=path(call.id)
   a.volume=Math.min(1,.98*prefs.sfx)
   a.play()?.then(()=>begin(call),()=>fail(call))
  }catch{fail(call)}
 }
 function loadClip(id,ctx){
  const old=loading.get(id)
  if(old?.ctx===ctx)return old
  if(old)abort(old)
  const load={id,ctx,controller:new AbortController()}
  const {signal}=load.controller
  loading.set(id,load)
  load.timeout=setTimeout(()=>{abort(load);detach()},1800)
  load.promise=(async()=>{
   try{
    const response=await fetch(path(id),{signal})
    // A negative response is final for this hit. No second network request.
    if(!response.ok||signal.aborted||!enabled())return null
    const data=await response.arrayBuffer()
    if(signal.aborted||!enabled())return null
    const clip=await ctx.decodeAudioData(data)
    if(signal.aborted||!enabled()||!running(ctx)||ctx!==musicBus()?.ctx)return null
    if(urgent.includes(id))cache.set(id,{ctx,clip})
    return clip
   }catch{return signal.aborted?null:fallback}
   finally{
    clearTimeout(load.timeout)
    if(loading.get(id)===load)loading.delete(id)
    detach()
   }
  })()
  return load
 }
 function play(call,clip){
  if(!valid(call))return
  call.load=null
  if(clip===fallback)return native(call)
  if(!clip)return fail(call)
  try{
   const gain=call.gain=call.ctx.createGain()
   gain.gain.value=.91
   gain.connect(call.fx)
   const src=call.src=call.ctx.createBufferSource()
   src.buffer=clip
   src.connect(gain)
   src.onended=()=>{call.ended=true;release(call)}
   src.start()
   begin(call)
  }catch{fail(call)}
 }
 function announce(id,repeat=14,priority=0){
  if(!id||!enabled())return
  const t=performance.now()
  const level=id==='victory'||id==='defeat'?4:urgent.includes(id)?3:id==='warning'?2:Number(priority)
  if(t<until&&level<=rank||t-(last.get(id)??-Infinity)<1000*repeat)return
  if(current&&!current.started&&level<=current.rank||t<(failures.get(id)?.until??0))return
  const {ctx,fx}=musicBus()??{}
  if(!running(ctx)){
   // WebKit may finish the gesture's initial resume on the next task.
   // Only the opening line can wait briefly. Never queue damage for resume.
   if(id==='start'&&prime&&ctx.state==='suspended'&&!intro){
    listen(ctx)
    intro={until:t+250,timer:setTimeout(()=>{intro=null;detach()},250)}
   }
   return
  }
  if(current)release(current)
  listen(ctx)
  const call=current={id,rank:level,ctx,fx}
  call.timeout=setTimeout(()=>fail(call),1800)
  if(!ctx?.decodeAudioData)return native(call)
  const stored=cache.get(id)
  if(stored?.ctx===ctx)return play(call,stored.clip)
  const load=call.load=loadClip(id,ctx)
  // A hit during preparation inherits the work and gets its own deadline.
  clearTimeout(load.timeout)
  load.promise.then(clip=>play(call,clip))
 }
 // Give the opening line first use of the bus. Prepare just these two
 // fixed clips, independently of all opponent positions and orders.
 function warm(){
  const ctx=musicBus()?.ctx
  if(!prime||intro||!enabled()||!ctx?.decodeAudioData||!running(ctx))return
  listen(ctx)
  for(const id of urgent)if(!loading.has(id)&&!cache.has(id))loadClip(id,ctx)
 }
 if(prime&&musicBus()?.ctx&&enabled())Promise.resolve().then(warm)
 return {announce,stop}
}
