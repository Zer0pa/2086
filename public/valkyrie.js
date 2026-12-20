// One progressive media stream on the existing mixer. No note scheduler,
// decoded movement buffers, simulation callbacks or per-frame polling.
import {volumes,musicBus} from './sound.js'
const tracks=[
 ['ride','Ride of the Valkyries'],['rhine','Below the Rhine'],['iron','Iron Rain'],
 ['riders','Return of the Host'],['watch','The Long Watch'],['forge','Forest of Steel'],
 ['ashes','Ashes on the Water'],['dawn','First Light']
]
const key='rift_long_watch_1'
const limited=()=>navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)
export function soundtrack(prefs){
 let player,ctx,fader,bed,input,current=-1,track=3,seek=0,watchdog,failed=false,ducked=false
 let pending,localURL
 // Only the short signature is decoded. The selected movement keeps playing
 // on its original timeline, including when a commander speaks over the call.
 let greeted=false,lastCall=-Infinity,call,loadingCall,clip
 let music=0,fx=0,enabled=false,request=0,waitingForTap=false
 try{
  const pos=JSON.parse(localStorage.getItem(key))
  if(Number.isInteger(pos?.index)&&tracks[pos.index]&&Number.isFinite(pos.time)&&pos.time>=0){
   track=pos.index;seek=pos.time
  }
 }catch{}
 const ring=()=>prefs.score==='ring'||(prefs.score!=='salt'&&!limited())
 function remember(){
  const time=seek||(current===track&&player?.readyState>=1?player.currentTime:0)
  try{localStorage.setItem(key,JSON.stringify({index:track,time}))}catch{}
 }
 function label(){
  const pane=document.getElementById('movement')
  if(!pane)return
  const selected=ring()
  pane.hidden=!selected||failed
  pane.querySelector('select').value=String(track)
  document.getElementById('scoreNote').textContent=selected?
    failed?'Stream unavailable. Using Salt Meridian. Switch soundtracks to retry.':
    waitingForTap?'Tap to start the music.':
    '47 min · Wagner and 2086 variations. Streams one track at a time.':
    'Original score · Generated on this device. No music downloads.'
 }
 function level(){
  if(!fader)return
  const now=ctx.currentTime
  fader.gain.cancelScheduledValues(now)
  fader.gain.setTargetAtTime(enabled?music*(ducked?.38:1):0,now,ducked?.035:.14)
 }
 function release(){
  if(localURL){URL.revokeObjectURL(localURL);localURL=null}
 }
 // Some hosts serve a complete 200 response even for byte-range requests.
 // Chrome then exposes no seekable time. Only a saved mid-track start needs
 // a local URL. Keep the single compressed movement and release it on change.
 async function resume(path){
  const controller=new AbortController()
  pending=controller
  timeout()
  try{
   const response=await fetch(path,{signal:controller.signal})
   if(!response.ok)throw Error('Track unavailable')
   const bytes=await response.blob()
   if(controller!==pending)return
   localURL=URL.createObjectURL(bytes.slice(0,bytes.size,'audio/mp4'))
   player.src=localURL
   pending=null
   play()
  }catch{if(controller===pending)fallback()}
 }
 function cancel(){
  if(pending){pending.abort();pending=null;current=-1}
 }
 function clearCall(){
  loadingCall?.abort();loadingCall=null
  if(call){
   call.onended=null
   call.stop();call.disconnect();call=null
  }
  if(bed){
   bed.gain.cancelScheduledValues(ctx.currentTime)
   bed.gain.setTargetAtTime(1,ctx.currentTime,.06)
  }
 }
 async function signature(){
  if(!enabled||!music||!bed||limited()||document.hidden||!ring()||failed)return
  if(call||loadingCall||performance.now()-lastCall<16000)return
  const request=new AbortController()
  loadingCall=request
  // Never hold the score or the game waiting for a short, optional flourish.
  const deadline=setTimeout(()=>request.abort(),3600)
  try{
   if(!clip){
    const res=await fetch('/firstlight/call.mp3',{signal:request.signal})
    if(!res.ok)throw Error('Signature unavailable')
    const decoded=await ctx.decodeAudioData(await res.arrayBuffer())
    if(request.signal.aborted)return
    clip=decoded
   }
   if(request.signal.aborted||!enabled||document.hidden)return
   const voice=ctx.createBufferSource(),now=ctx.currentTime
   voice.buffer=clip
   voice.connect(fader)
   voice.onended=()=>{voice.disconnect();if(call===voice)call=null}
   voice.start(now)
   call=voice;lastCall=performance.now()
   // Keep a quiet bed under the sung F sharp and high B, then open it
   // during the release. The common fader still follows voice and mute.
   bed.gain.cancelScheduledValues(now)
   bed.gain.setTargetAtTime(.075,now,.055)
   bed.gain.setValueAtTime(.075,now+5.95)
   bed.gain.linearRampToValueAtTime(1,now+9.95)
  }catch{
   // Offline or unsupported decoders simply continue the long movement.
  }finally{
   clearTimeout(deadline)
   if(loadingCall===request)loadingCall=null
  }
 }
 function stop(){
  clearCall()
  cancel()
  clearTimeout(watchdog);request++
  enabled=false
  if(player&&!player.paused)player.pause()
  level()
 }
 function fallback(){
  if(!enabled)return
  remember();stop();failed=true;waitingForTap=false
  if(player){player.removeAttribute('src');player.load();release();current=-1}
  volumes(music,fx);label()
 }
 function timeout(){
  if(!enabled||waitingForTap)return
  clearTimeout(watchdog)
  watchdog=setTimeout(()=>{if(player.readyState<3||player.paused)fallback()},8500)
 }
 function setup(){
  const bus=musicBus()
  if(!bus)return false
  ctx=bus.ctx
  const el=new Audio()
  if(!el.canPlayType('audio/mp4; codecs="mp4a.40.2"'))return false
  el.preload='none'
  input=ctx.createMediaElementSource(el)
  fader=ctx.createGain()
  fader.gain.value=0
  bed=ctx.createGain()
  input.connect(bed);bed.connect(fader);fader.connect(bus.master)
  player=el
  el.onended=()=>choose((track+1)%tracks.length)
  el.onerror=()=>{if(el.error&&el.hasAttribute('src'))fallback()}
  el.onwaiting=timeout
  el.onplaying=()=>{clearTimeout(watchdog);waitingForTap=false;label()}
  el.onloadedmetadata=()=>{
   if(current!==track||!seek)return
   const target=seek
   seek=0
   if(target<el.duration-.25)try{el.currentTime=target}catch{}
  }
  return true
 }
 function play(){
  if(!enabled||!player||pending)return
  const token=++request
  waitingForTap=false
  timeout()
  player.play().catch(e=>{
   if(token!==request||!enabled)return
   if(e.name==='NotAllowedError'){
    clearTimeout(watchdog);waitingForTap=true;label()
   }else if(e.name!=='AbortError')fallback()
  })
 }
 function refresh(){
  const active=music>0&&ring()&&!failed&&!document.hidden
  if(!active){
   stop()
   volumes(!ring()||failed?music:0,fx)
   label();return
  }
  volumes(0,fx)
  enabled=true
  try{
   if(!player&&!setup()){fallback();return}
   if(track!==current){
    request++;cancel();player.pause();release();current=track
    const path='/ring/'+tracks[current][0]+'.m4a'
    if(seek>0)resume(path)
    else player.src=path
   }
   level()
   if(player.paused)play()
  }catch{fallback()}
  label()
 }
 function choose(n){
  if(!Number.isInteger(n)||!tracks[n])return
  clearCall()
  current=-1;track=n;seek=0
  remember();refresh()
 }
 function mix(m,s,introHeard=-Infinity){
  music=m;fx=s
  lastCall=Math.max(lastCall,introHeard)
  refresh()
  if(music>0&&!greeted&&!document.hidden){
   greeted=true
   signature()
  }
 }
 function voice(on){ducked=!!on;level()}
 function wake(){
  const audio=ctx||musicBus()?.ctx
  if(audio?.state==='suspended'||audio?.state==='interrupted')audio.resume().catch(()=>{})
  if(!enabled||!player||pending)return
  if(player.paused&&!player.ended)play()
 }
 document.addEventListener('visibilitychange',()=>{
  if(!player)return
  if(document.hidden)remember()
  refresh()
 })
 window.addEventListener('pagehide',()=>{if(player){remember();stop()}})
 window.addEventListener('pageshow',e=>{if(e.persisted&&player)refresh()})
 // On iOS the corresponding touchend may be the first eligible user activation.
 document.addEventListener('touchend',wake,{passive:true})
 function controls(){
  return `<label>Soundtrack<select data-pref="score"><option value="ring" ${ring()?'selected':''}>The Ring · 2086</option><option value="salt" ${ring()?'':'selected'}>Salt Meridian</option></select></label>
   <div id="movement"><select aria-label="Movement" id="trackPick">${tracks.map(([,title],i)=>'<option value="'+i+'">'+(i+1)+' · '+title+'</option>').join('')}</select><button type="button" data-a="restartScore">Restart</button></div>
   <p class="detailNote" id="scoreNote"></p>
   <details class="scoreCredits"><summary>Music credits</summary>
    <p>Richard Wagner · Der Ring des Nibelungen. Seven 2086 variations use the film score’s synthesized orchestra, choir and electronics.</p>
    <p>The Call · The title film and opening music pair the orchestral climax of Ride of the Valkyries with <a href="https://www.loc.gov/item/jukebox-124121/" target="_blank" rel="noopener noreferrer">Brünnhilde’s Ho-yo-to-ho!</a> from Die Walküre. Johanna Gadski, soprano · Rosario Bourdon · Victor B-4062, take 7, 1916. Public domain recording digitized by the Library of Congress. Restored and mixed with the 2086 film choir, strings, brass and percussion.</p>
    <p><a href="https://www.youtube.com/watch?v=uNkRW_9pHRQ" target="_blank" rel="noopener noreferrer">Ride of the Valkyries</a> · Philip Milman, funded by Ludwig and Schlatt. Lud and Schlatts Musical Emporium · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>. Edited, mixed and sampled in The Call, Return of the Host and Ashes on the Water.</p>
    <p>Archive recordings · Royal Albert Hall Orchestra, Landon Ronald (1920), <a href="https://archive.org/details/78_entry-of-the-gods-part-1-das-rheingold_royal-albert-hall-orchestra" target="_blank" rel="noopener noreferrer">Entry of the Gods</a> and <a href="https://archive.org/details/78_siegfrieds-funeral-march-part-1-gtterdmmerung_royal-albert-hall-orchestra" target="_blank" rel="noopener noreferrer">Siegfried’s Funeral March</a>. Symphony Orchestra, Percy Pitt (1921), <a href="https://archive.org/details/78_forest-murmurs-part-1-siegfried_symphony-orchestra" target="_blank" rel="noopener noreferrer">Forest Murmurs</a>. Restored excerpts from the CHARM collection.</p>
   </details>`
 }
 return {mix,voice,wake,signature,controls,label,choose,restart(){choose(track)},retry(){failed=false;waitingForTap=false}}
}
