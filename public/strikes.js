// Shared deterministic PCM renderer for the synthesis worker and fallback.
const tau=Math.PI*2
export function renderBank(sink){
  // Offline mono strikes: one cached buffer per timbre, not per combat event.
  function sample(key, seconds, render) {
    const rate = 24000;
    const pcm = new Float32Array(Math.ceil(seconds*rate));
    let seed = 316267, slow=0, mid=0, prev=0;
    for (let i=0;i<pcm.length;i++) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      const n=seed/2147483648-1;
      const t=i/rate;
      slow += .031*(n-slow);
      mid += .25*(n-mid);
      const signal=render(t,n,slow*4,mid*1.8,n-prev);
      pcm[i]=Math.tanh(signal)*Math.min(1,i/11,(pcm.length-i)/120);
      prev=n;
    }
    sink(key,pcm);
  }
  const sin=Math.sin, exp=Math.exp;
  sample('kick',.45,(t,n)=>1.5*sin(tau*(46*t+2.6*(1-exp(-52*t))))*exp(-10*t)+n*.45*exp(-290*t));
  sample('clap',.31,(t,n,s,m,h)=>
    (m*.86+n*.54+h*.13)*exp(-16*t)+sin(tau*182*t)*.85*exp(-30*t)+
    (t>.026?.46*n*exp(-20*(t-.026)):0));
  sample('rim',.23,(t,n,s,m)=> (sin(tau*398*t)+.6*sin(tau*793*t)+.46*m)*exp(-26*t)+n*.22*exp(-64*t));
  sample('chain',.4,(t,n,s,m,h)=> (.6*h+.26*sin(tau*2372*t)+.24*sin(tau*3593*t)+.15*sin(tau*1741*t))*exp(-15*t));
  sample('hat',.126,(t,n,s,m,h)=> (h*.75+(n-m)*.16)*exp(-44*t));
  sample('drum',.62,(t,n,s,m)=> (1.6*sin(tau*(82*t+1.8*(1-exp(-35*t))))+.3*sin(tau*110*t))*exp(-8.5*t)+m*exp(-44*t));
  sample('wind',4.3,(t,n,s,m)=>(s*.7+.2*m)*Math.sin(t/4.3*Math.PI)**2*(.83+.17*Math.cos(4*t)));
}
