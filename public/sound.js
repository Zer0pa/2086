import {fieldAudio,prepare} from './field-audio.js'

/* 2086 — "Salt Meridian"
 * An original procedural score and instrument bank. No sample downloads.
 * The sequencer uses the audio clock, independently of simulation speed. */
const unitInterval = n => Math.min(1, Math.max(0, Number(n) || 0));
const noteHz = note => 440 * 2 ** ((note - 69) / 12);
const stepTime = 60 / 106 / 4;
let ctx, master, music, score, fx, musicRoom, effects, waves, kit;
let volumeM = .30, volumeF = .62, intensity = 0, heat = 0;
let bankReady=false, timer;
let nextTime = 0, counter = 0, active = false;
let bridgeAt = -10;

function bus(dest, amount=1) {
  const out = ctx.createGain();
  out.gain.value = amount;
  out.connect(dest);
  return out;
}

function stereo(node, pan) {
  if (!ctx.createStereoPanner || !pan) return node;
  const split = ctx.createStereoPanner();
  split.pan.value = Math.min(1, Math.max(-1, pan));
  node.connect(split);
  return split;
}

// Two different reflection lengths give panned metal and glass a distant tail.
function space(destination, delay, feedback) {
  const input = ctx.createGain();
  for (const side of [-1,1]) {
    const line = ctx.createDelay(1);
    line.delayTime.value = delay * (side < 0 ? 1 : 1.54);
    const shade = ctx.createBiquadFilter();
    shade.type = 'lowpass';
    shade.frequency.value = 2400;
    const loop = bus(line, feedback);
    input.connect(line);
    line.connect(shade);
    shade.connect(loop);
    stereo(shade, side * .77).connect(destination);
  }
  return input;
}

function harmonic(values) {
  return ctx.createPeriodicWave(new Float32Array(values.length+1),new Float32Array([0,...values]));
}

function initBank() {
  waves = {
    iron: harmonic([1,.48,.39,.14,.17,.10,.07,.04,.05,.025]),
    wire: harmonic([1,.11,.36,.05,.14,.024,.065,.01,.04]),
    reed: harmonic([1,.38,.07,.06,.035]),
    brass: harmonic([.78,1,.56,.34,.29,.09,.08,.027]),
    horn: harmonic([1,.67,.42,.16,.125,.033,.019,.013]),
    chime: harmonic([1,.28,0,.025,0,.10]),
  };
  kit = {};
  // Keep the audio context and immediate oscillator feedback on the input
  // gesture. Build the long percussion tails off the rendering thread.
  prepare(ctx,kit,()=>{bankReady=true;schedule()})
}

function send(source, dest, pan, wet) {
  const p=stereo(source,pan);
  p.connect(dest);
  if (wet) p.connect(bus(musicRoom,wet));
}
function strike(dest,key,t,gain,pan=0,speed=1,wet=0) {
  if(!kit[key])return;
  const src=ctx.createBufferSource();
  src.buffer=kit[key];
  src.playbackRate.value=speed;
  const level=ctx.createGain();
  level.gain.value=gain;
  src.connect(level);
  send(level,dest,pan,wet);
  src.start(t);
}
function voice(dest,t,hz,life,gain,shape='sine',pan=0,attack=.004,wet=0,endHz=0) {
  const osc=ctx.createOscillator(), level=ctx.createGain();
  if (waves?.[shape]) osc.setPeriodicWave(waves[shape]);
  else osc.type=shape;
  osc.frequency.setValueAtTime(hz,t);
  if (endHz) osc.frequency.exponentialRampToValueAtTime(endHz,t+life*.88);
  const a=level.gain;
  a.setValueAtTime(0,t);
  a.linearRampToValueAtTime(gain,t+attack);
  a.exponentialRampToValueAtTime(.0001,t+life);
  osc.connect(level);
  send(level,dest,pan,wet);
  osc.start(t);
  osc.stop(t+life+.01);
}

// Pedal bass, suspended upper voices, the occasional flattened second.
const chords=[
  [38,50,57,64,65], [34,50,53,57,60], [31,50,53,58,62],
  [36,48,55,62,64], [39,51,55,58,65], [33,49,52,55,62],
];
const sequences=[
  [0,0,1,1,2,2,3,0], [0,1,0,4,0,2,1,5],
  [2,2,1,1,0,4,3,3], [0,0,0,0,4,4,1,5],
  [0,0,1,4,2,2,3,3], [1,1,2,2,0,0,0,5],
];
const energy=[.27,.55,.69,.18,.83,.6,.41,.09,.31,.64,.81,.22];
const riffs=[
  [0,0,0,12,0,7,0,0], [0,0,7,12,0,0,0,12], [0,12,0,0,0,0,7,0],
];
const phrases=[
  [[0,2,6],[7,4,4],[12,3,6],[21,1,9]],
  [[2,1,3],[6,2,4],[12,4,8],[23,3,6],[29,1,3]],
  [[0,3,9],[10,2,6],[19,1,11]], [],
];
function playStep(i,t) {
  heat+=(intensity-heat)*.067;
  const k=i%16, bar=Math.floor(i/16), phase=bar%8, section=Math.floor(bar/8);
  const harmony=sequences[section%sequences.length][phase], chord=chords[harmony];
  const root=chord[0], build=energy[section%energy.length];
  const e=Math.min(1,build+heat*.51);
  const u=stepTime;
  const drum=(name,amp,pan=0,pitch=1,wet=0)=>strike(music,name,t,amp,pan,pitch,wet);
  const tone=(note,steps,amp,type,pan=0,atk=.006,wet=.1,delay=0)=>
    voice(music,t+delay,noteHz(note),steps*u,amp,type,pan,atk,wet);
  if(k===0){
    drum('wind',.044,bar%2?.52:-.52,.82);
    tone(root,35,.175,'reed',-.18,.35,.06);
    // A slow open fifth swells behind the downbeat as the battle intensifies.
    if(heat>.18 && phase%2===0){
      tone(root+12,17,.066*heat,'brass',-.38,.65,.22);
      tone(root+19.04,14,.046*heat,'brass',.4,.74,.24,.08);
    }
    tone(root+7.04,31,.069,'reed',.25,.67,.13);
    for(let j=1;j<=4;j++){
      tone(chord[j]+(j%2?.043:-.043),32+j,.075-j*.006,'wire',(j-2.5)*.48,.5+j*.16,.2);
    }
  }
  // Sparse answering phrases leave room for combat cues.
  const motif=phrases[(Math.floor(bar/2)+section)%phrases.length];
  if (phase<6 || section%3===2) {
    for(const [pos,j,dur] of motif) if(pos===i%32) {
      const pitch=chord[j]+(section%4===2?0:12);
      tone(pitch,dur,.069*(1-heat*.35),'chime',-.32,.015,.34);
      tone(pitch-.07,dur*1.26,.043,'sine',.36,.047,.28,.017);
    }
  }
  if(e>.18 && [0,6,10,12].includes(k) || e>.53 && [3,8,14].includes(k) || e>.76 && [2,5,11,15].includes(k)){
    const offset = riffs[(bar+section)%3][Math.floor(k/2)];
    tone(root+offset, k===0?5:2.9,.182,'iron',0,.004,.027);
    tone(root+offset,4,.10,'sine',0,.01,0);
  }
  if(e>.48 && (k%4===2 || (e>.78 && k%4===1))){
    const n=chord[1+(Math.floor(k/3)+bar)%4];
    tone(n,1.7,.062,'iron',k<8?.5:-.55,.006,.18);
  }
  if(e>.21){
    if(k===0 || (k===8 && phase%2===0) || (e>.52 && (k===6 || k===10 && phase%2)) || (e>.74 && k===14)) drum('kick',.53);
    if(k===4||k===12){
      drum('clap',.245*e,.08,.86,.11);
      drum('rim',.112,-.18,.69,.13);
    }
    if(k===2||k===10||k===14||e>.66&&k%2===1) drum('hat',k%2?.05:.094,k%4===2?-.4:.33,1+(bar%3)*.04);
    if(k===6 || k===14&&phase%2) drum('chain',.098,.47,.67,.18);
  }
  if(phase===7 && k>=10 && (k%2===0 || e>.73))drum('drum',.24,(k-12)*.19,1.4-(k-10)*.12,.11);
  if(phase===3 && k===13)drum('drum',.25,-.34,.83,.15);
  if(phase===0 && k===0) drum('chain',.16,-.67,.46,.29);
}

function schedule() {
  if(!ctx||!bankReady||ctx.state!=='running'||volumeM===0||globalThis.document?.hidden)return;
  const t=ctx.currentTime;
  if (nextTime<t) nextTime=t+.015;
  while(nextTime<t+.187){
    playStep(counter,nextTime+(counter%2===1?.008:0));
    counter++;nextTime+=stepTime;
  }
}

function clock(){
  clearInterval(timer)
  if(globalThis.document?.hidden)return
  if(volumeF>0)effects.ready()
  if(volumeM>0){
    if(!music){
      music=bus(score)
      musicRoom=space(music,3*stepTime,.31)
      initBank()
    }
    schedule()
    timer=setInterval(schedule,60)
  }
}
export function initSound(){
  try {
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!AC) return;
    if(!ctx){
      ctx=new AC({latencyHint:'interactive'});
      const limited=ctx.createDynamicsCompressor();
      limited.threshold.value=-11;
      limited.knee.value=8;
      limited.ratio.value=8;
      limited.attack.value=.004;
      limited.release.value=.16;
      const sub=ctx.createBiquadFilter();
      sub.type='highpass';sub.frequency.value=26;
      sub.connect(limited);limited.connect(ctx.destination);
      master=bus(sub);
      score=bus(master,volumeM);fx=bus(master,volumeF);
      effects=fieldAudio(ctx,fx)
      active=true;
      // Let the gesture handler apply saved preferences and the selected
      // score before starting workers. A muted bus needs no instrument bank.
      queueMicrotask(()=>{if(!timer)clock()})
      globalThis.document?.addEventListener('visibilitychange',()=>{
        master.gain.setTargetAtTime(document.hidden?0:1,ctx.currentTime,.035);
        clock();
      });
    }
    if(ctx.state!=='running')ctx.resume().then(schedule).catch(()=>{});
    else schedule();
  } catch { /* Audio can be unavailable in embedded browsers. */ }
}
export function musicBus(){return active?{ctx,master,fx}:null}
export function volumes(m,s) {
  volumeM=unitInterval(m);volumeF=unitInterval(s);
  if(!active)return;
  clock();
  score.gain.setTargetAtTime(volumeM,ctx.currentTime,.038);
  fx.gain.setTargetAtTime(volumeF,ctx.currentTime,.018);
}
export function tension(value){intensity=unitInterval(value)}

// The deck falls out of the score for one beat. A low horn answers the
// steel and a pair of bells brings the existing sequence back in phase.
// This is routed through the player's music setting independently of FX.
function bridgeCue(t){
  if(!volumeM||!music||t-bridgeAt<6)return
  bridgeAt=t
  const bar=Math.floor(Math.max(0,counter-1)/16),section=Math.floor(bar/8)
  const chord=chords[sequences[section%sequences.length][bar%8]]
  music.gain.setTargetAtTime(.18,t,.026)
  music.gain.setTargetAtTime(1,t+.87,.64)
  for(const side of [-1,1]){
    voice(score,t+.27,noteHz(chord[0]+12+side*.057),3.18,.126,'horn',side*.49,.29,.17)
    voice(score,t+.52,noteHz(chord[2]+side*.04),3.25,.064,'reed',-side*.66,.36,.18)
  }
  for(let i=0;i<2;i++)voice(score,t+.62+stepTime*4*i,noteHz(chord[4-i]),2.7,.077,'chime',i?.3:-.3,.029,.18)
}

export function ambience(s,things,v){
  if(active&&volumeF&&!globalThis.document?.hidden&&ctx.state==='running')
    effects.ambience(s,things,v,intensity)
}

export function cue(name,pan=0,unit='',zoom=1,range=0,sweep=0){
  if(!active||globalThis.document?.hidden||ctx.state!=='running')return
  if(name==='radio'||name==='radioWarning'){
    if(!volumeF)return
    const t=ctx.currentTime,warning=name==='radioWarning',shape=waves?'reed':'sine'
    voice(fx,t,warning?880:587,.072,.058,shape)
    voice(fx,t+.077,warning?523:784,.104,.055,shape)
    return
  }
  if(name==='collapsed')bridgeCue(ctx.currentTime)
  if(volumeF)effects.cue(name,pan,unit,zoom,range,sweep)
}

// Optional material accents share the effects fader. The archive and silent
// review stay independent from this live audio path.
export function siteCue(site,kind,pan=0){
  if(active&&volumeF&&!globalThis.document?.hidden&&ctx.state==='running')
    effects.archaeology(site,kind,pan)
}
