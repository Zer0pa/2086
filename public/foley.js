// 2086 · synthesized battlefield effects. Rendered once, off the game
// thread. Mono PCM includes the early reflections and all mechanical layers.
// No filter, delay line or oscillator is needed on the live battlefield.
const tau=2*Math.PI
const {sin,exp,abs,min,max,round}=Math
let seed
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648)

// Lengths and offsets in seconds. Noise is band limited before mixing.
// An exponentially falling pitch models the pressure drop in a chamber.
function make(name,seconds,hz,render,room=0){
  const a=new Float32Array(round(seconds*hz))
  seed=2089
  for(const c of name)seed=Math.imul(seed,31)+c.charCodeAt(0)|0
  function grain(at,length,gain,lo,hi,onset=.0007,fall=5){
    let body=0,treble=0,bass=0,amp=gain
    const begin=round(at*hz),end=min(a.length,begin+round(length*hz))
    const top=1-exp(-tau*hi/hz),bottom=1-exp(-tau*lo/hz)
    const fade=exp(-fall/(hz*length)),rise=1/(onset*hz)
    for(let i=begin;i<end;i++){
      body+=top*(noise()-body)
      treble+=top*(body-treble)
      bass+=bottom*(treble-bass)
      a[i]+=(treble-bass)*amp*min(1,(i-begin)*rise)
      amp*=fade
    }
  }
  function ring(at,length,gain,pitch,bend=0,time=.016,onset=.0012){
    let phase=0,glide=bend*tau/hz
    const begin=round(at*hz),end=min(a.length,begin+round(length*hz))
    const fade=exp(-6/(hz*length)),rise=1/(onset*hz),drop=exp(-1/(hz*time))
    for(let i=begin;i<end;i++){
      phase+=pitch*tau/hz+glide
      a[i]+=sin(phase)*gain*min(1,(i-begin)*rise)
      glide*=drop;gain*=fade
    }
  }
  function bolt(t,g=1,p=1){
    grain(t,.043,g,570,6500)
    ring(t,.048,.46*g,841*p,54)
    ring(t,.076,.27*g,1546*p)
    ring(t+.009,.067,.38*g,344*p)
    grain(t+.013,.046,g*.74,234,2240)
  }
  function thud(t,g,f){
    ring(t,.30,.73*g,f,94,.009)
    ring(t,.19,.24*g,f*2.14,167,.007)
    grain(t,.21,2*g,70,680)
  }
  render(grain,ring,bolt,thud)
  // Two offset, dark repeats. A short ramp at both ends avoids clicks,
  // including when heard slowly on the heaviest chassis.
  const d1=round(.0447*hz),d2=round(.0837*hz)
  let peak=0,air=0
  for(let i=0;i<a.length;i++){
    if(room&&i>=d2){
      air+=.39*(a[i-d1]+.72*a[i-d2]-air)
      a[i]+=room*air
    }
    const x=a[i]
    a[i]=x/(1+.77*abs(x))*min(1,i/5,(a.length-i-1)/(.019*hz))
    peak=max(peak,abs(a[i]))
  }
  const scale=.94/max(.01,peak)
  for(let i=0;i<a.length;i++)a[i]*=scale
  return {name,pcm:a,hz}
}

// A muted relay and a resonant ceramic key. The same interval language
// identifies acceptance, warnings and completion throughout the console.
function signal(name,notes,gap=.055,length=.13,metal=.33){
  return make(name,gap*(notes.length-1)+length,9600,(grain,ring,bolt)=>{
    if(metal)bolt(0,metal,1.12)
    notes.forEach((n,i)=>{
      const f=440*2**((n-69)/12),t=i*gap+.006
      ring(t,length,.47,f,7,.006,.005)
      ring(t,length*.7,.135,f*2.012)
      ring(t,length*.48,.057,f*3.19)
      grain(t,.026,.17,520,2250)
    })
  })
}
// A common rhythm and contour survive changing sides. Kestrel has an
// airy rising whistle, Foundry a sprung iron key, Helix a glass doublet.
// Move ascends, attack locks down, and attack-move arms before climbing.
function order(name,side,notes,gap,length){
  const suffix=['','Iron','Glass'][side]
  return make(name+suffix,gap*(notes.length-1)+length,9600,(grain,ring,bolt,thud)=>{
    if(side===1){bolt(0,.56,.52);thud(.005,.35,117)}
    else if(!side)grain(0,.077,1.2,603,3710,.003)
    else ring(0,.089,.29,693,711,.011)
    notes.forEach((n,i)=>{
      const f=440*2**((n-69+[0,-7,3][side])/12),t=i*gap+.003
      if(!side){
        ring(t,length,.59,f,-f*.19,.009,.0025)
        ring(t,length*.73,.21,f*2,-f*.38,.009)
      }else if(side===1){
        ring(t,length,.69,f,29)
        ring(t,length*.81,.36,2.02*f)
        ring(t,length*.66,.21,3.45*f)
        bolt(t,.33,.72)
      }else{
        ring(t,length,.49,f,61,.009)
        ring(t+.013,length*.86,.38,f*1.028,-67,.017)
        ring(t,length*.91,.13,f*2.56)
      }
      if(name!=='move'&&!i){thud(.004,.64,143);bolt(.009,.5,.88)}
      if(name==='attackMove'&&i===2)ring(t,.153,.45,1.51*f,-f*.38,.013)
    })
  })
}

// Broadside has two independent returns, a shell case and a long low
// wake. The land gun has a shorter recoil stroke and a closing breech.
// The two barrels exchange the order of pressure and metallic transients.
function cannon(name,second,sea){
  return make(name,sea?.97:.76,14000,(grain,ring,bolt,thud)=>{
    const lift=second?.009:0,recoil=sea?.21:second?.13:.11
    grain(0,.07,3.15,550,6800)
    grain(lift,.18,3.76,150,2700)
    thud(.004+lift,1.75,sea?66:second?79:86)
    ring(.009,.54,1.14,sea?44:second?56:51,114,.019)
    ring(.013,.34,.62,sea?98:113,66,.033)
    grain(.006,.61,4.13,76,900,.012,5)
    grain(.024,sea?.91:.68,6.63,36,250,.04,3.8)
    grain(.06,.41,1.77,100,1900,.04)
    if(second){
      ring(.09,.4,.2,249,615,.11,.04)
      grain(.09,.47,1.67,300,1450,.05,4.2)
    }
    if(sea){
      for(const t of [.11,.32]){
        thud(t,.74,54)
        grain(t,.64,3.7,38,400,.06)
      }
      grain(.14,.79,1.73,250,1850,.12,3.8)
      grain(.21,.72,4.07,46,450,.08,3.2)
      ring(.19,.55,.45,88,-39,.1,.04)
    }
    bolt(recoil,.68,.44)
    grain(recoil,.21,.93,200,2800,.013)
    thud(recoil+.05,.73,94)
    bolt(recoil+.06,.49,.74)
    ring(recoil+.14,.25,.14,second?1282:1563,51)
    ring(recoil+.23,.14,.08,second?1313:1591)
  },sea?.21:.16)
}

export function* foley(){
  yield make('switch',.09,16000,(_,ring,bolt)=>{
    bolt(0,.72);ring(.018,.07,.32,354,172)
  })
  yield signal('select',[67,74])
  yield make('armour',.26,16000,(grain,ring,bolt,thud)=>{
    bolt(0,.62,.59);thud(.011,.62,116)
    ring(.014,.18,.51,293)
    ring(.06,.19,.34,440)
  })
  yield make('avionics',.29,14000,(grain,ring,bolt)=>{
    bolt(0,.37,1.39)
    grain(.013,.24,.49,450,1750,.025)
    ring(.006,.18,.38,522,-177,.028)
    ring(.06,.23,.31,783,-104,.017)
  })
  yield make('sonar',.44,12500,(grain,ring,bolt)=>{
    bolt(0,.39,.88)
    ring(0,.43,.55,327,-13,.025,.009)
    ring(.06,.35,.34,656,-21,.027,.013)
    grain(.06,.38,.44,83,650,.03)
  })
  for(let side=0;side<3;side++){
    yield order('move',side,[69,76],.04,.11)
    yield order('attack',side,[66,54],.07,.15)
    yield order('attackMove',side,[57,57,74],.07,.15)
  }
  yield signal('guard',[62,62],.09,.19,.64)
  yield signal('harvest',[76,69,74],.04,.14,.16)
  yield signal('stop',[57],0,.14,.68)
  yield signal('error',[61,56],.08,.17)
  yield signal('queue',[69,74],.08,.17,0)
  yield signal('loaded',[62,69],.06,.16,.71)
  yield signal('unloaded',[69,62],.06,.16,.71)
  yield signal('alarm',[72,66,72],.16,.28,.14)
  // Two accelerating pairs, then a higher reply just beyond the last
  // stressed syllable. Leave the middle of the sentence clear.
  yield make('critical',1.997,8400,(_,ring,bolt,thud)=>{
    for(const [t,f] of [[0,440],[.14,587],[.37,440],[.48,659],[1.561,587],[1.68,880]]){
      thud(t,.44,103)
      ring(t,.28,.58,f,-81,.017)
      ring(t,.21,.31,2*f,-162,.017)
      ring(t,.21,.28,1.5*f,107,.022)
      ring(t,.27,.21,f*.5,27,.033)
    }
  })
  yield make('incoming',.65,10000,(grain,ring,bolt)=>{
    bolt(0,.4,.57)
    grain(.011,.56,.76,150,1950,.07,2.2)
    for(let i=0;i<3;i++){
      const t=.012+i*.13
      ring(t,.35,.46,523-i*87,556,.06)
      ring(t,.28,.16,261-i*44,278,.06)
    }
  })
  yield signal('built',[57,64,69],.07,.28)
  yield signal('capture',[50,57,62,69,74],.08,.43)
  yield signal('lost',[62,56,50],.1,.37)
  yield signal('bell',[57],1,1.04,0)

  // Fire. A dry muzzle crack precedes the heavier chamber response.
  // Recoil, brass and the returning bolt are part of each one-shot.
  yield make('rifle',.31,18000,(grain,ring,bolt,thud)=>{
    for(const [t,g] of [[0,.85],[.07,1]]){
      grain(t,.04,1.7*g,850,8100)
      grain(t,.16,1.89*g,200,2050)
      thud(t+.002,.68*g,161)
      bolt(t+.032,.47*g,.84)
    }
    ring(.19,.11,.13,2851,50)
  },.17)
  yield make('rotary',.33,15000,(grain,ring,bolt,thud)=>{
    for(let i=0;i<4;i++){
      const t=i*.05+.002*noise()
      const at=max(0,t)
      grain(at,.08,1.84,250,4100)
      thud(at,.73,124+noise()*17)
      bolt(at+.019,.47,.78)
    }
  },.11)
  yield make('gun',.54,16000,(grain,ring,bolt,thud)=>{
    grain(0,.06,2.44,250,7000)
    grain(.009,.39,3,57,1200)
    grain(.028,.5,4,35,200)
    thud(.004,1.34,75)
    ring(.011,.51,.62,54,59,.023)
    bolt(.09,.62,.43);bolt(.18,.28,.54)
  },.19)
  yield cannon('breech',false,false)
  yield cannon('recoil',true,false)
  yield cannon('broadside',false,true)
  yield make('rocket',.68,14500,(grain,ring,bolt,thud)=>{
    bolt(0,.58,.67);thud(.009,.77,102)
    grain(.023,.59,2.9,70,600,.09,2.8)
    grain(.04,.58,1.3,350,2550,.13,3.3)
    ring(.06,.58,.24,254,352,.18,.09)
  },.1)
  for(const blade of [false,true])yield make(blade?'lance':'beam',.42,14000,(grain,ring,bolt,thud)=>{
    grain(0,.12,.8,800,5900);thud(.007,.71,112)
    ring(0,.38,.45,blade?840:292,blade?-680:1280,blade?.034:.025)
    ring(.012,.4,.43,219,blade?97:715,.06)
    ring(.03,.38,.32,101,165,.029)
  },.22)
  yield make('arc',.46,16000,(grain,ring,bolt,thud)=>{
    thud(.009,.89,86)
    for(const [t,g] of [[0,1],[.04,.48],[.06,.83],[.12,.51],[.15,.26]]){
      grain(t,.05,1.54*g,450,6400)
      ring(t,.24,.35*g,127,689,.013)
      ring(t,.24,.35*g,267,1279,.014)
    }
    grain(.13,.31,.71,150,800)
  },.18)
  yield make('depth',.84,9000,(grain,ring,bolt,thud)=>{
    ring(0,.61,.38,226,124,.2,.024)
    grain(.024,.71,1.67,74,800,.06)
    thud(.17,1,64);grain(.18,.65,3.56,41,250,.05)
  },.12)
  yield make('metal',.22,16000,(grain,ring,bolt,thud)=>{
    thud(0,.73,182);bolt(.003,1,.69)
    ring(.004,.17,.3,1211,-135)
    ring(.013,.19,.21,1824,354,.04)
    grain(.026,.13,.48,900,6400)
  },.1)
  yield make('impact',.23,13000,(grain,ring,bolt,thud)=>{
    grain(0,.08,1.46,850,5600)
    grain(.002,.13,1.75,150,1150)
    thud(.005,.56,176);grain(.04,.16,1.3,450,2900)
  },.08)
  // The initial rupture and the landing are one acoustic event. Tune
  // the second pressure wave to hull contact, airframe fall, armour
  // separation or wall shear. A bridge uses the hull sound at .74 speed.
  for(const [name,t,f] of [['blast',.15,59],['fall',.30,72],['sink',.28,48],['collapse',.40,45]]){
    yield make(name,t+.91,12000,(grain,ring,bolt,thud)=>{
      const wet=name==='sink',air=name==='fall'
      grain(0,.11,2.5,200,4700)
      thud(.006,1.23,92)
      grain(.008,.48,3.3,69,1000)
      if(air)ring(0,.57,.45,179,1410,.14,.04)
      else for(const m of [1,2.7,5.21])
        ring(.02,.67,.32,f*m,f*m*.26,.14,.04)
      for(let i=1;i<4;i++)bolt(i*t*.23,.63,.4+.14*noise())
      thud(t,1.33,f)
      ring(t,.71,.83,f,73,.034)
      grain(t,.84,6.2,31,250,.034,3.64)
      grain(t,.79,wet?3:1.8,150,wet?2600:1300,.06,4)
      if(!wet)thud(t+.09,.72,82)
      for(let i=0;i<19;i++){
        const d=(noise()+1)**2*.19
        grain(t+d,.08,.77-d,350,4200)
        ring(t+d,.11,.18*(1-d),wet?490:887,noise()*441,.028)
      }
    },.18)
  }
  yield make('hydraulic',.66,13500,(grain,ring,bolt,thud)=>{
    bolt(0,.68,.68)
    grain(.04,.48,1.44,150,1650,.05,2)
    ring(.04,.44,.45,332,-244,.13,.05)
    grain(.22,.47,.69,700,5200,.13)
    thud(.36,1,84);bolt(.39,.68,.46);bolt(.46,.53,.84)
  },.08)

  // Movement. Separate bands keep tracks, turbines, wake and boots legible
  // at small amplitudes. Each envelope can end without a stop event.
  for(const deck of [false,true])yield make(deck?'rails':'tracks',1.40,9000,(grain,ring,bolt,thud)=>{
    grain(.005,1.4,1.47,72,700,.28,1.45)
    for(let i=0;i<17;i++){
      const t=.018+i*.07+noise()*.006,g=sin(t*2.273)**.84
      bolt(t,g*.31,.51+.05*noise())
      if(deck&&i%4===0){
        ring(t,.31,g*.66,192,83)
        ring(t,.21,g*.3,639)
      }
      thud(t+.012,g*.4,78)
      grain(t,.09,.51*g,350,3250)
    }
    ring(0,1.4,1.01,79,-21,.43,.17)
    ring(.018,1.38,.43,159,-43,.44,.2)
  })
  yield make('drive',1.16,8000,(grain,ring)=>{
    grain(0,1.21,1.47,54,600,.24,1.5)
    grain(0,1.19,.58,350,2550,.35,1.6)
    for(let i=0;i<8;i++)grain(.12*i,.11,.81,650,2600,.018)
    for(const [f,g] of [[79,1],[158,.48],[237,.29],[477,.14]]){
      ring(.025,1.07,g,f,-f*.44,.3,.2)
      ring(.49,.75,g*.73,f*1.04,-f*.23,.43,.09)
    }
  })
  yield make('steps',.85,11025,(grain,ring,bolt,thud)=>{
    for(const [t,g] of [[0,.76],[.09,.34],[.28,1],[.41,.41],[.62,.76]]){
      grain(t,.15,g,150,1300,.008)
      grain(t+.027,.14,g*.57,800,4600,.016)
      thud(t,.51*g,119)
      bolt(t+.07,g*.17,.73)
    }
  })
  yield make('walker',1,9600,(grain,ring,bolt,thud)=>{
    for(const t of [0,.52]){
      ring(t,.28,.26,328,-203,.09,.04)
      grain(t,.31,.51,350,2250,.04)
      thud(t+.11,1,68);bolt(t+.12,.62,.52)
      grain(t+.14,.32,1.68,55,350)
    }
  })
  yield make('pass',1.57,8000,(grain,ring)=>{
    for(let i=0;i<11;i++){
      const t=i*.11,g=sin(.08+t*2.46)**2
      grain(t,.55,1.84*g,61,650,.1)
      grain(t+.009,.4,.64*g,250,2150,.14)
      ring(t,.44,g*.28,389-t*144,53,.14,.08)
    }
  })
  yield make('surf',1.87,8000,grain=>{
    for(let i=0;i<12;i++){
      const t=i*.1,g=sin(.12+t*2.12)
      grain(t,.69,g,67,550,.11)
      grain(t+.05,.62,.43*g,350,2950,.16)
      grain(t+.04*abs(noise()),.06,.31*g,732,3200,.004)
    }
  })
  yield make('wind',2.61,8000,(grain,ring)=>{
    grain(0,2.6,1.85,61,300,.77,2.1)
    ring(.6,1.87,.09,368,-94,.62,.78)
    grain(.19,2.33,.55,200,1200,.92,1.96)
    grain(1.02,1.53,.87,45,250,.39,3.6)
  })
}

// The excavation pair is requested only for a live expedition. The base kit
// stays byte-identical. Synthesis runs once for the current field, retaining
// one mechanism and one quieter reply even on a long-linked itinerary.
export function* digFoley(site){
 const machine=['sluice','canvas','chronometers','pawl','winch','shutters','pilot','keys','fjord','diesel'][site]
 if(!machine)return
 const duration=[1.25,1.09,1.62,.96,1.04,1.11,1.55,.73,1.8,1.38][site]
 yield make(machine,duration,11200,(grain,ring,bolt,thud)=>{
  switch(site){
   case 0: // Counterweight, shoe against stone, water draining.
    bolt(0,.49,.54);thud(.058,.8,81)
    for(const [n,f] of [[0,97],[.01,194],[.016,284],[.019,590]]){
     ring(.075+n,1.05,.34,f,f*.13,.039)
    }
    grain(.09,1.12,1.98,148,1593,.14,2.6)
    for(let i=0;i<11;i++)grain(.15+i*.071,.046,.43,560,3230)
    break
   case 1:
    for(let i=0;i<2;i++){
     bolt(i*.12,.53,1.12)
     ring(i*.12,.25,.4,830-i*123)
     ring(i*.12,.14,.24,1245+i*107)
    }
    grain(.18,.89,3.23,116,817,.13,3.11)
    grain(.27,.37,1.32,900,4220,.016)
    ring(.29,.61,.44,103,208,.051)
    break
   case 2: // Two beacon clocks drift apart.
    for(let i=0;i<4;i++)for(let k=0;k<2;k++){
     const t=i*.39+k*(.026+i*.043)
     bolt(t,.17,1.59-k*.38)
     ring(t,.18,.46,k?734:586)
     ring(t,.11,.23,k?1463:1181)
    }
    break
   case 3:
    grain(0,.48,2.41,81,730,.055,2)
    ring(.02,.31,.76,102,-61,.12)
    for(const t of [.07,.20,.31,.39,.45])bolt(t,.61,.5)
    thud(.49,1.43,68);ring(.51,.41,.64,229,52,.034)
    break
   case 4:
    for(const t of [0,.16,.44,.79]){
     bolt(t,.44,.57);thud(t,.57,98)
     ring(t,.43,.51,290,198,.035)
     ring(t,.29,.33,705,-137,.043)
    }
    grain(.02,.94,1.31,65,920,.08,1.84)
    break
   case 5:
    for(const [i,t] of [0,.14,.34,.6].entries()){
     bolt(t,.45,.82+i*.15)
     ring(t,.39,.4,403+i*43,121,.025)
     ring(t+.01,.34,.23,811+i*87)
     grain(t+.07,.17,.32,1710,3410,.017)
    }
    break
   case 6:
    grain(0,1.52,1.64,164,1010,.22,2.6)
    for(const [f,g] of [[123,.64],[164,.34],[246,.39],[367,.19],[499,.11]]){
     ring(.04,1.46,g,f,-f*.22,.04,.19)
     ring(.54,.93,g*.51,f*.99,4,.11,.21)
    }
    break
   case 7:
    for(const [i,t] of [0,.081,.23,.33,.47].entries()){
     bolt(t,.33,.93+i*.072)
     ring(t,.089,.49,i===3?1101:879)
     grain(t+.03,.034,.79,850,4332)
    }
    ring(.52,.2,.41,440,53,.016)
    break
   case 8: // Opposing horns soften to a common pitch.
    for(const side of [-1,1]){
     const d=side===1?.096:0
     for(let i=1;i<=4;i++){
      ring(d,1.72,.62/i,146.83*i,side*13*i,.19,.16)
      ring(.68+d,.97,.17/i,146.83*i,side*.23,.3,.16)
     }
    }
    grain(.01,1.55,.9,220,751,.27,1.83)
    break
   case 9:
    for(const t of [0,.18,.34,.46,.55,.63]){
     thud(t,.52,76);grain(t,.15,.54,76,1034)
    }
    ring(.49,.86,.52,97,-32,.16,.047)
    ring(.52,.84,.26,195,-63,.19,.056)
    bolt(.74,.57,.66);bolt(.79,.42,.77)
    break
  }
 },site===6||site===8?.18:.095)
 // A small foundry bell. Hum, prime, minor third, fifth, nominal, then two
 // brief upper rim modes. Paired modes beat against one another as they die.
 yield make('witness',1.71,11200,(grain,ring)=>{
  grain(0,.032,.61,410,4410)
  for(const [n,amp,life] of [[.5,.27,1.63],[1,.47,1.54],[1.193,.35,1.26],[1.51,.15,1.01],[2,.24,.74],[2.676,.12,.5],[4.11,.073,.34]]){
   ring(.003,life,amp,n*293.66,2,.02,.007)
   ring(.007,life*.98,amp*.54,n*294.97,0,.022,.011)
  }
 },.18)
}
