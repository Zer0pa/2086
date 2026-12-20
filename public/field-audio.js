// Audio presentation only. Actors and events come from the same filtered
// view as the renderer. Never query simulation state for hidden information.
const {min,max,abs,sqrt}=Math
// Movement, selection and wreck share the same material. A missing
// chassis denotes a structure. The weapon tuple adds the travel sound
// and pitch so the actor is classified once, without simulation lookups.
const motion={
  // level, spacing, selection, selection level, wreck, wreck level
  steps:[.09,.85,'select',.14,'impact',.23],
  tracks:[.11,1.24,'armour',.18,'blast',.42],
  walker:[.12,1,'armour',.18,'blast',.44],
  drive:[.09,1.07,'armour',.18,'blast',.35],
  surf:[.11,1.58,'sonar',.13,'sink',.43],
  pass:[.14,2.15,'avionics',.15,'fall',.36]
}
const fixed=[0,0,'select',.14,'collapse',.49]
const weapons={
  rifle:['rifle',1,.22,'steps'],marine:['rifle',.88,.23,'steps'],guard:['gun',1.54,.21,'steps'],
  buggy:['rotary',1.23,.19,'drive',1.3],anvil:['gun',1.21,.24,'tracks'],tide:['rotary',1.1,.2,'tracks',1.16],
  tank:['gun',1,.3,'tracks'],goliath:['breech',.91,.35,'tracks',.78],artillery:['breech',.79,.33,'tracks'],
  turret:['gun',1.32,.24],mech:['rotary',.74,.27,'walker'],flak:['rifle',1.54,.25],hail:['rotary',1,.22],
  rocket:['rocket',1,.24,'steps'],fighter:['rocket',1.29,.26,'pass'],shrike:['rocket',1.53,.25,'pass',1.11],
  bellwether:['blast',1.32,.32,'pass',.58],breaker:['broadside',.95,.35,'surf',.71],carrier:['rocket',.79,.27,'surf',.79],
  undertow:['depth',1,.31,'surf',.62],cutter:['gun',1.11,.27,'surf'],peregrine:['beam',.78,.26,'surf',1.21],
  scout:['beam',1.56,.16,'steps'],ghost:['beam',1.26,.18,'drive',1.19],veil:['beam',.94,.21,'pass',1.33],
  coil:['arc',1,.29],blade:['lance',.78,.27],
  engineer:[,,,'steps'],miner:[,,,'drive'],landing:[,,,'surf'],lift:[,,,'pass',.69],mole:[,,,'tracks',.76]
}
const signals={
  // level, debounce, optional sample, pitch and priority pool
  hover:[.04,.09,'switch',1.87],click:[.18,.04,'switch',1.22],
  select:[.14,.06],move:[.15,.07],attack:[.17,.09],
  attackMove:[.18,.09],stop:[.17,.09],
  defend:[.15,.12,'guard'],captureOrder:[.14,.16,'guard',1.37],
  fortify:[.16,.16,'guard',.72],garrison:[.15,.16,'loaded',.86],
  harvest:[.13,.12],rally:[.14,.12,'harvest',.78],
  load:[.13,.14,'loaded',1.26],unload:[.13,.14,'unloaded',1.26],
  critical:[.31,7.5,,,4],incoming:[.2,1.1,,,4],
  queue:[.11,.07],error:[.16,.22,,,4],
  build:[.25,.24,'hydraulic'],deploy:[.26,.66,'hydraulic',.68],
  loaded:[.14,.16],unloaded:[.14,.16],
  service:[.05,3,'queue',1.33],road:[.08,.52,'switch',.48],
  tailwind:[.24,.68,'pass',1.26],mend:[.25,.68,'hydraulic',.83],bloom:[.25,.68,'arc',.78],
  rush:[.2,1.18,'pass',1.73],built:[.14,.33],
  income:[.04,3.25,'queue',1.52],reinforced:[.13,.59,'built',.84],
  capture:[.15,1,,,4],lost:[.16,1,,,4],alarm:[.22,4.4,,,4],
  collapsed:[.48,.43,'sink',.74,4]
}
const cadence={start:[38,45,50,57,62],victory:[38,45,50,54,57,62,66,69],defeat:[38,45,51,50,41,38,33]}
const scale=(v,pan)=>(.39+.61*sqrt(min(1,v)))*(1-.24*abs(pan))

export function prepare(ctx,kit,scoreReady,site){
  // Transfer each buffer, then retire the worker. On platforms that block
  // module workers, let the fallback yield to the game between samples.
  let worker,watchdog,done=false
  function install({name,hz=24000,pcm}){
    if(kit[name])return
    const buf=ctx.createBuffer(1,pcm.length,hz)
    buf.getChannelData(0).set(pcm)
    kit[name]=buf
  }
  function finish(){
    clearTimeout(watchdog);worker?.terminate();done=true
  }
  async function fallback(){
    if(done)return
    finish()
    try{
      if(scoreReady){
        try{(await import('./strikes.js')).renderBank((name,pcm)=>install({name,pcm}))}
        finally{scoreReady()}
        return
      }
      const {foley,digFoley}=await import('./foley.js')
      const bank=site==null?foley():digFoley(site)
      const build=()=>{
        const {value}=bank.next()
        if(!value)return
        install(value)
        setTimeout(build,10)
      }
      build()
    }catch{ /* Gameplay remains available without effects. */ }
  }
  try{
    worker=site!=null?new Worker(new URL('./excavation-worker.js',import.meta.url),{type:'module'}):scoreReady
      ?new Worker(new URL('./score-worker.js',import.meta.url),{type:'module'})
      :new Worker(new URL('./effects-worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      if(done)return
      if(data)install(data)
      else{finish();scoreReady?.()}
    }
    worker.onerror=e=>{e.preventDefault();fallback()}
    watchdog=setTimeout(fallback,6000)
    if(site!=null)worker.postMessage(site)
  }catch{fallback()}
  return finish
}

// One short, centred step up from the falling incoming tone. Lazy mono
// buffer shared across battles, independent of the order and combat banks.
function rise(ctx){
  const hz=9600,buf=ctx.createBuffer(1,.24*hz,hz),pcm=buf.getChannelData(0)
  for(let i=0;i<pcm.length;i++){
    const t=i/hz,high=t>=.1,d=high?t-.1:t,phase=2*Math.PI*(high?920:690)*d
    const envelope=min(1,d/.005,((high?.14:.1)-d)/.02)*Math.exp(-d*7)
    pcm[i]=envelope*(.84*Math.sin(phase)+.13*Math.sin(phase*2))
  }
  pcm[pcm.length-1]=0
  return buf
}

export function fieldAudio(ctx,bus){
  const kit=Object.create(null),last=Object.create(null),nearest=Object.create(null)
  // Separate budgets for weapons, wrecks, movement, orders and alerts.
  // Reuse gain and pan controls after a voice expires. Heavy combat must
  // never steal the player's error, command or incoming attack cues.
  const slots=[8,3,4,4,4,1,1].map(n=>Array.from({length:n},()=>({end:0})))
  const barrel=Object.create(null),accent={end:0}
  let location=-1,local,release,placeBus
  const colours=['sluice','canvas','chronometers','pawl','winch','shutters','pilot','keys','fjord','diesel']
  // A mechanic and one reply have their own two voices. Neither can
  // occupy a command, gun or warning slot, even with the score disabled.
  function archaeology(site,kind,pan){
    const name=colours[site]
    if(!name)return
    if(location!==site){
      release?.()
      location=site
      local=Object.create(null)
      if(!placeBus){placeBus=ctx.createGain();placeBus.connect(bus)}
      release=prepare(ctx,local,null,site)
    }
    if(!kind)return
    const now=ctx.currentTime,t=now+.006
    pan=max(-.77,min(.77,Number(pan)||0))
    if(kind!=='finding')play(5,name,t,kind==='near'?.124:.185,kind==='depart'?.78:1,pan)
    if(kind==='answer'||kind==='finding')play(6,'witness',t+(kind==='answer'?.43:0),.132,kind==='answer'?.891:1,-.52*pan)
  }
  // Only accepted local cues consume this stream. No calls to the game
  // generator, hidden actors, attacker IDs or wall-clock noise.
  let started=false,seed=2089,distant=false,session
  const roll=()=> (seed=Math.imul(seed,1664525)+1013904223|0)/2147483648
  const drift=()=>1+.07*roll()
  function ready(){
    if(!started){started=true;prepare(ctx,kit)}
  }
  function allow(key,t,delay){
    if(t-(last[key]??-10)<delay)return false
    last[key]=t;return true
  }
  // One darkened copy per distant report. Two smoothing stages soften
  // the muzzle crack, retaining the low chamber response and pitch.
  const far=Object.create(null)
  function soften(name,buffer){
    if(far[name])return far[name]
    const hz=buffer.sampleRate
    if(!hz)return buffer
    const copy=ctx.createBuffer(1,buffer.length,hz),out=copy.getChannelData(0)
    const pcm=buffer.getChannelData(0),k=1-Math.exp(-2*Math.PI*1300/hz)
    let a=0,b=0
    for(let i=0;i<pcm.length;i++){
      a+=k*(pcm[i]-a);b+=k*(a-b);out[i]=b
    }
    return far[name]=copy
  }
  function play(group,name,at,gain,speed=1,pan=0,travel=0,range=0){
    const buffer=group>=5?local[name]:kit[name]
    if(!buffer||gain<.003)return
    let voice,count=0
    for(const slot of slots[group]){
      if(slot.end>at)count++
      else if(!voice)voice=slot
    }
    if(!voice)return
    // Only accent an unsaturated mix. Keep every normal slot available
    // for Core hits and simultaneous alarms while the accent fades.
    if(name==='rise')voice=accent
    if(!voice.gain){
      voice.gain=ctx.createGain()
      const dest=group>=5?placeBus:bus
      if(ctx.createStereoPanner){
        voice.pan=ctx.createStereoPanner()
        voice.gain.connect(voice.pan);voice.pan.connect(dest)
      }else voice.gain.connect(dest)
    }
    const level=gain/sqrt(1+count*(group<3?.32:.12))
    voice.gain.gain.setValueAtTime(level,at)
    voice.pan?.pan.setValueAtTime(pan,at)
    if(travel)voice.pan?.pan.linearRampToValueAtTime?.(max(-.88,min(.88,pan+travel)),at+
      (group===0?min(.28,buffer.duration/speed):buffer.duration/speed))
    const src=ctx.createBufferSource()
    src.buffer=range>=7?soften(name,buffer):buffer;src.playbackRate.value=speed
    src.connect(voice.gain)
    src.start(at)
    voice.end=at+buffer.duration/speed+.004
    return true
  }
  function cue(name,pan,unit,zoom,range=0,sweep=0){
    const now=ctx.currentTime,t=now+.005
    pan=max(-.84,min(.84,Number(pan)||0))
    if(name==='fire'||name==='hit'||name==='explosion'){
      // A bridge also has a dedicated collapse event. One structural
      // report carries its initial shear and the delayed deck impact.
      if(name==='explosion'&&unit==='bridge')return
      if(!(zoom>0)){
        // Off-screen gunfire is one low, distant report. No competing
        // centred hits, or direction cues from outside the camera.
        if(name!=='hit'&&allow('distant',now,.79))play(0,'gun',t,.067,.62*drift())
        return
      }
      // Listener at camera centre. Preserve the neutral off-screen report.
      const d=min(18,max(0,(range||0)-1.5)),arrival=t+.0025*d
      const level=scale(zoom,pan)/(1+.048*d),spec=weapons[unit],family=spec?.[3]
      if(name==='fire'){
        const [key,speed,gain]=spec?.[0]?spec:weapons.tank
        if(!allow(key==='breech'||unit==='veil'||unit==='flak'?unit:key,now,key==='rotary'?.142:.099))return
        // The Goliath's second shot arrives as a separate event. Never
        // invent another shot or reveal a shooter outside the camera.
        const alt=key==='breech'&&(barrel[unit]=!barrel[unit])
        play(0,alt?'recoil':key,arrival,gain*level,drift()*speed,pan,sweep,range)
      }else if(name==='hit'){
        // Lock only the impact texture for 120–280 ms. At 10 Hz the
        // next tick stays clear, the second is a coin toss and the
        // third always qualifies. Never thin firing, alarms or deaths here.
        if(now<last.hit)return
        last.hit=now+.2+.08*roll()
        const soft=family==='steps'||!family
        play(0,soft?'impact':'metal',arrival+.055,level*(soft?.143:.157),drift()*(family==='pass'?1.45:family?1:.58),pan,0,range)
      }else{
        if(!allow('wreck',now,.155))return
        const [,,,,key,gain]=motion[family]||fixed
        play(1,key,arrival,level*gain,drift()*(family==='steps'?.74:1),pan,0,range)
      }
      return
    }
    if(cadence[name]){
      if(!allow(name,now,2))return
      play(1,'blast',t,.331,.79)
      cadence[name].forEach((n,i)=>play(i%2?4:3,'bell',t+i*.119,.153,2**((n-57)/12),i%2?.3:-.3))
      return
    }
    const signal=signals[name]
    if(!signal)return
    const [gain,delay,key=name,speed,group=3]=signal
    // The first visible hit may precede bank arrival on resume. Don't
    // silence the next warning until the current one actually starts.
    if(group===4){
      if(name==='incoming'&&session!==unit?.session){
        session=unit?.session;distant=false;delete last.incoming
      }
      const due=now-(last[name]??-10)>=delay
      const promote=name==='incoming'&&!due&&distant&&unit?.risk==='local'
      if(!due&&!promote)return
      try{
        if(promote)kit.rise??=rise(ctx)
        if(!play(group,promote?'rise':key,t,promote?.16:gain,speed,promote?0:pan))return
      }catch{return} // A lost audio device must leave the visual alert available.
      last[name]=now
      if(name==='incoming')distant=unit?.risk==='distant'
      if(placeBus&&(name==='critical'||name==='incoming'||name==='alarm')){
        const g=placeBus.gain
        g.cancelScheduledValues?.(t)
        g.setTargetAtTime?.(.14,t,.018)
        g.setTargetAtTime?.(1,t+(name==='critical'?2:.87),.26)
      }
      return
    }
    if(!allow(name,now,delay))return
    if(name==='select'){
      const spec=weapons[unit],[,,sample,amount]=motion[spec?.[3]]||fixed
      return play(3,sample,t,amount,spec?.[4])
    }
    if((unit===1||unit===2)&&(name==='move'||name.startsWith('attack')))
      return play(3,key+(unit===1?'Iron':'Glass'),t,gain,speed,pan)
    play(group,key,t,gain,speed,pan)
  }
  function ambience(s,things,v,intensity){
    const t=ctx.currentTime
    const level=(v.camera?1.19:1)*min(1,v.z)*(1-intensity*.58)
    const weather=v.weather||0,frost=s.map===4||s.map===6
    if(allow('climate',t,2.1)){
      // One bed, steered by the same passing front as the picture.
      // No coastline or occupancy queries beyond the visible actors.
      const shore=s.map>=3&&!frost&&s.map!==5
      play(2,shore?'surf':'wind',t,(.044+.049*weather)*level,
        ((frost?1:s.map===5?.61:.74)+.12*weather)*drift(),Math.sin(t*.39)*.53)
    }
    const centerX=v.x+v.w/2,centerY=v.y+v.h/2
    for(const e of things){
      if(!e.walking||e.memory)continue
      const key=weapons[e.type]?.[3]
      if(!key||t<last[key])continue
      const x=(e.x*48-centerX)/v.w,y=(e.y*32-centerY)/v.h
      if(abs(x)>.5||abs(y)>.5)continue
      const r=abs(x)+abs(y)
      const near=nearest[key]??={r:2}
      if(r<near.r){near.e=e;near.r=r;near.pan=x*1.61}
    }
    // Only the nearest moving families get a surface probe. Gliding
    // cameras, scenery outside the viewport and remembered units never do.
    for(let n=0;n<2;n++){
      let key,best=2
      for(const k in nearest)if(nearest[k].r<best){key=k;best=nearest[k].r}
      if(!key)break
      const {e,r,pan}=nearest[key],unit=e.type
      const [gain,interval]=motion[key],air=key==='pass'
      const floor=air?0:v.surface?.(s,e)
      const pitch=(weapons[unit][4]||1)*drift()*(floor===3?1.18:frost?.93:1)
      const weight=unit==='goliath'||unit==='breaker'?1.26:unit==='ghost'||unit==='undertow'?.54:1
      const sound=floor===1?'surf':floor===2?key==='steps'?'walker':'rails':key
      play(2,sound,t,gain*level*weight*(1-.67*r),pitch,pan,
        air?.47*Math.cos(e.a||0):0)
      last[key]=t+interval/pitch
      nearest[key].r=2
    }
    for(const k in nearest){nearest[k].r=2;nearest[k].e=null}
  }
  return {ready,cue,ambience,archaeology}
}
