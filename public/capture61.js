// Loaded only from a replay. The native encoder reads the visible field
// canvas, never the DOM or the microphone. No renderer on the live path.
const frame=()=>new Promise(r=>requestAnimationFrame(r))
function urlFor(b){
 const r=b.review,h=r.history61
 let hash=r.link61
 if(h?.kind==='vera')hash='#vera/'+['hold','north','south'][b.path61]+'/'+(b.p===2?'vera':'jin')+'/'+b.s.tick
 else if(h?.kind==='thirteen')hash='#thirteen/'+['record','hold','move'][b.path61]+'/'+b.s.tick
 else if(h&&!h.saved)hash='#'+h.kind+'/'+(b.path61?'move':'hold')+'/'+b.s.tick
 else if(r.iltani60)hash='#iltani'
 else if(r.oren59)hash='#oren'
 else if(r.landing58)hash='#airlift'
 if(!hash)return
 const url=new URL(location.href);url.hash=hash;url.search=''
 return url.href
}
export function export61(b,clean){
 if(b.done||document.getElementById('cut61'))return
 const dlg=document.createElement('dialog'),origin=b.review.origin?.tick||0,end=b.review.end
 const here=b.s.tick,note=b.clip57,url=urlFor(b),speed=b.speed
 const type=window.MediaRecorder&&b.cv.captureStream&&['video/webm;codecs=vp8','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 dlg.id='cut61'
 dlg.innerHTML='<h2>Export clip</h2><p></p><div class="cuts"></div><output></output><a hidden>Save video</a><footer><button id="done61">Close</button></footer>'
 document.body.append(dlg)
 const info=dlg.querySelector('p'),buttons=dlg.querySelector('.cuts'),result=dlg.querySelector('output'),save=dlg.querySelector('a')
 let busy=false,stream,recorder,aborted=false
 info.textContent=type?'Start here or back up to fit the end. Keep this tab visible while the silent film plays.':'Video recording is unavailable here. Try a browser with canvas recording.'
 const stop=()=>{
  if(recorder&&recorder.state!=='inactive')recorder.stop()
  stream?.getTracks().forEach(t=>t.stop())
 }
 const revoke=()=>{if(save.href)URL.revokeObjectURL(save.href);save.removeAttribute('href');save.hidden=true}
 const cancel=()=>{aborted=true;stop();if(dlg.open)dlg.close()}
 const hidden=()=>{if(document.hidden&&busy)cancel()}
 const finished=()=>{
  revoke()
  b.ctrl.signal.removeEventListener('abort',cancel)
  document.removeEventListener('visibilitychange',hidden)
  document.removeEventListener('keydown',keys,true)
  dlg.remove()
 }
 const keys=e=>{
  if(e.key==='Escape'){e.preventDefault();cancel()}
  if(!['Tab','Enter',' '].includes(e.key)||busy)e.stopImmediatePropagation()
 }
 document.addEventListener('keydown',keys,true)
 document.addEventListener('visibilitychange',hidden)
 b.ctrl.signal.addEventListener('abort',cancel,{once:true})
 dlg.querySelector('#done61').onclick=cancel
 dlg.onclose=()=>{aborted=true;stop();finished()}
 const button=(text,fn,box=buttons)=>{
  const el=document.createElement('button');el.textContent=text;el.onclick=fn;box.append(el);return el
 }
 if(url)button(b.review.link61?'Copy local link':'Copy scene link',async()=>{
  try{await navigator.clipboard.writeText(url);result.textContent=b.review.link61?'Copied · opens with the same local recording.':'Copied · opens in the War room.'}
  catch{result.textContent=url}
 },dlg.querySelector('footer'))
 async function record(ticks,whole=false){
  if(busy||aborted)return
  busy=true;revoke()
  const start=whole?origin:Math.max(origin,Math.min(here,end-ticks)),to=start+ticks
  const chunks=[]
  try{
   dlg.classList.add('writing')
   dlg.querySelector('#done61').textContent='Cancel'
   result.textContent='Preparing…'
   if(!b.clean59)clean(b)
   b.reviewPaused=true;b.speed=1;b.filming61={end:to}
   if(b.s.tick!==start){b.seekTo(start,note);b.clip57=note}
   while(b.seekTick!=null&&!aborted)await frame()
   if(aborted)return
   await frame();await frame()
   if(aborted||b.s.tick!==start)throw Error()
   stream=b.cv.captureStream(30)
   recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5500000})
   const done=new Promise(resolve=>{
    recorder.onstop=()=>resolve(true)
    recorder.onerror=()=>resolve(false)
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   })
   recorder.start()
   stream.getVideoTracks()[0]?.requestFrame?.()
   await frame()
   if(aborted)return
   b.last=performance.now();b.acc=0;b.reviewPaused=false
   const now=performance.now()
   let shown
   while(!aborted&&b.s.tick<to&&b.s.winner===null&&recorder.state==='recording'){
    const left=Math.ceil((to-b.s.tick)/10)
    if(left!==shown){result.textContent='Recording · '+left+'s';shown=left}
    if(performance.now()-now>ticks*160+3000)throw Error()
    await frame()
   }
   if(aborted)return
   b.reviewPaused=true
   stream.getVideoTracks()[0]?.requestFrame?.()
   await frame()
   const elapsed=(performance.now()-now)/1000
   stop()
   if(!await done||!chunks.length||b.s.tick!==to)throw Error()
   if(aborted)return
   const mp4=type.startsWith('video/mp4')
   const blob=new Blob(chunks,{type:mp4?'video/mp4':'video/webm'})
   save.href=URL.createObjectURL(blob)
   save.download='2086-'+start+'-'+to+(mp4?'.mp4':'.webm')
   save.textContent='Save '+(mp4?'MP4':'WebM')+' · '+(blob.size/1e6).toFixed(1)+' MB'
   save.hidden=false
   result.textContent=(ticks/10)+'s of play'+(Math.abs(elapsed-ticks/10)>.25?' · captured in '+elapsed.toFixed(1)+'s':'')
  }catch{result.textContent='Recording interrupted. Try a shorter clip or another browser.'}
  finally{
   stop();busy=false
   if(!b.done){
    delete b.filming61
    if(b.clean59)clean(b)
    b.speed=speed;b.acc=0;b.reviewPaused=true;b.nextHud=0
    if(b.s.tick!==here){b.seekTo(here,note);b.clip57=note}
   }
   dlg.classList.remove('writing');dlg.querySelector('#done61').textContent='Close'
  }
 }
 if(type){
  for(const n of [5,10,20,30,60])if(n*10<=end-origin)button(n+'s',()=>record(n*10))
  if(end-origin<=900&&end>origin)button('Full scene',()=>record(end-origin,true))
 }
 dlg.showModal()
}
