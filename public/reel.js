// Serve the film without depending on byte-range support. Keep the first scene,
// then buffer only the next few cuts around the current playback position.
const base='/cinema/reel/',cut='?cut=7',mime='video/mp4; codecs="avc1.64001F, mp4a.40.2"'
export function screenFilm(v){
 const session=new AbortController(),signal=session.signal,feedback=document.getElementById('filmStatus')
 let pending=null,url=null,fallback=false,closed=false,pump=()=>{},timer
 const show=message=>{feedback.textContent=message;feedback.hidden=!message}
 const play=()=>v.play().catch(()=>{})
 const setSource=value=>{
  if(url)URL.revokeObjectURL(url)
  url=typeof value==='string'?null:URL.createObjectURL(value)
  v.src=url||value
 }
 const bytes=async file=>{
  const response=await fetch(base+file+cut,{signal})
  if(!response.ok)throw Error(file)
  return response.arrayBuffer()
 }
 const fail=()=>{if(!closed)show('Film unavailable. Reopen the film to retry, or play The Crossing below.')}
 const list=async()=>{
  const text=new TextDecoder().decode(await bytes('film.m3u8'))
  let start=0
  const chapters=Array.from(text.matchAll(/#EXTINF:([\d.]+),\s*(part\d+\.mp4)/g),match=>{
   const segment={at:start,file:match[2]};start+=Number(match[1]);return segment
  })
  if(chapters.length!==51||start!==204)throw Error('Unexpected film edition')
  return {chapters,duration:start}
 }
 const preload=list()
 const reprise=v.parentElement.querySelector('.reprise')
 const reset=()=>{reprise.hidden=true}
 v.onended=()=>{if(!closed){reprise.hidden=false;show('')}}
 v.onplay=reset
 const go=(at)=>{
  reset()
  pending=at
  if(v.readyState<1){show('Loading chapter…');return}
  try{
   v.currentTime=at;pending=null;pump();play()
  }catch{show('Loading chapter…')}
 }
 v.onloadedmetadata=()=>{if(pending!==null)go(pending)}
 v.onplaying=()=>show('')
 v.oncanplay=()=>show('')
 v.onwaiting=()=>{if(v.seeking)show('Loading chapter…')}
 v.onseeking=()=>{reset();pump()}
 v.ontimeupdate=()=>{
  const buttons=[...document.querySelectorAll('.chapters button')]
  const current=buttons.filter(b=>+b.dataset.start<=v.currentTime).pop()
  buttons.forEach(b=>b.classList.toggle('now',b===current))
  pump()
 }
 async function full(){
  if(closed||fallback)return
  fallback=true;pump=()=>{};v.onerror=fail
  if(pending===null)pending=v.currentTime||0
  show('Preparing film…')
  try{
   const {chapters}=await preload
   const names=['init.mp4',...chapters.map(c=>c.file)],parts=[]
   for(let i=0;i<names.length;i+=5){
    parts.push(...await Promise.all(names.slice(i,i+5).map(bytes)))
    if(closed)return
    show('Preparing film · '+Math.round(parts.length/names.length*100)+'%')
   }
   setSource(new Blob(parts,{type:'video/mp4'}));play()
  }catch{fail()}
 }
 v.onerror=full
 async function stream(){
  try{
   const {chapters,duration}=await preload
   if(closed)return
   if(!window.MediaSource?.isTypeSupported(mime)){
    if(v.canPlayType('application/vnd.apple.mpegurl')){setSource(base+'film.m3u8'+cut);play();return}
    return full()
   }
   const source=new MediaSource()
   source.addEventListener('sourceopen',async()=>{
    if(closed||fallback)return
    try{
     const sb=source.addSourceBuffer(mime)
     source.duration=duration+.022
     let busy=true
     const done=new Set()
     sb.addEventListener('error',full,{signal})
     sb.addEventListener('updateend',()=>{busy=false;pump()},{signal})
     pump=async()=>{
      if(busy||closed||fallback||source.readyState==='closed'||sb.updating)return
      const at=pending??v.currentTime
      const index=Math.max(0,chapters.findLastIndex(c=>c.at<=at-.022))
      // The opening segment establishes the native timeline for immediate seeks.
      const next=done.size===0?0:chapters.findIndex((c,i)=>i>=index&&c.at<at+8&&!done.has(i))
      if(next<0){
       // A jump straight to the climax must also emit ended. Appending
       // a skipped fragment on rewind reopens the same media source.
       if(done.size===chapters.length){source.endOfStream();pump=()=>{};return}
       if(source.readyState==='open'&&done.has(chapters.length-1)&&at>duration-8){
        source.endOfStream()
       }
       return
      }
      busy=true
      try{
       const data=await bytes(chapters[next].file)
       if(closed||fallback)return
       done.add(next);sb.appendBuffer(data)
      }catch{full()}
     }
     sb.appendBuffer(await bytes('init.mp4'))
    }catch{full()}
   },{once:true,signal})
   setSource(source);play()
  }catch{fail()}
 }
 timer=setTimeout(()=>{if(!closed&&v.readyState<1&&!fallback)show('Loading film…')},650)
 stream()
 return {go,stop(){closed=true;clearTimeout(timer);session.abort();v.pause();v.onerror=null;v.removeAttribute('src');v.load();if(url)URL.revokeObjectURL(url)}}
}
