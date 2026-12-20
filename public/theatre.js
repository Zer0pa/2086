// Theatre mood only. The picker has no world or simulation input, so a
// preview cannot disclose landing zones, coastlines or enemy positions.
const films=[
 ['#211427','#ee7040','#ffdb92'],['#171d38','#77b5d8','#edfaff'],
 ['#463230','#f9b962','#ffe7ba'],['#142632','#58b8b9','#e8ffc9'],
 ['#0a172b','#7b91bd','#e5fcff'],['#2b1220','#c8492e','#ffce62'],
 ['#122132','#a2c7d2','#fffbee'],['#1d243a','#ac8caa','#ffccaa'],
 ['#051520','#375f71','#89f2ff'],['#142035','#c17146','#fdebbf'],
 ['#102535','#428b96','#f7c580']
]
export function theatreCard(el,index){
 const [night,dusk,sun]=films[index],c=el.getContext('2d'),w=el.width,h=el.height
 let seed=4421+index*271
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const flat=[3,6,7,8,9,10].includes(index),sx=w*(.26+.47*rand()),sy=h*(.22+.19*rand())
 const sky=c.createLinearGradient(0,0,0,h*.73)
 sky.addColorStop(0,night);sky.addColorStop(.76,dusk);sky.addColorStop(1,sun)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 const bloom=c.createRadialGradient(sx,sy,0,sx,sy,w*.48)
 bloom.addColorStop(0,sun+'da');bloom.addColorStop(.19,sun+'62');bloom.addColorStop(1,sun+'00')
 c.fillStyle=bloom;c.fillRect(0,0,w,h)
 c.fillStyle=sun;c.beginPath();c.arc(sx,sy,h*(.049+.08*rand()),0,Math.PI*2);c.fill()
 const band=(y,base,tone,rough,opacity)=>{
  const phase=7*rand(),slope=(rand()-.5)*.21,cycles=3+4*rand()
  c.globalAlpha=opacity;c.fillStyle=tone;c.beginPath();c.moveTo(0,h)
  let detail=0
  for(let i=0;i<=w;i++){
   const u=i/w
   detail=detail*.89+(rand()-.5)*.034
   const z=Math.sin(u*cycles+phase)*.092+Math.sin(u*21+phase)*.03+Math.sin(u*47)*.015+detail+slope*(u-.5)
   c.lineTo(i,(y+z*rough)*h)
  }
  c.lineTo(w,h);c.closePath();c.fill()
  c.fillStyle=base;c.fillRect(0,h*.92,w,h*.08)
 }
 for(let i=0;i<250;i++){
  c.fillStyle=i%5?night:sun;c.globalAlpha=rand()*.115
  c.fillRect(w*(rand()-.2),h*(.14+rand()*.34),w*(.015+rand()*.26),rand()*h*.017)
 }
 for(let i=0;i<5;i++)band(.46+i*.087,night,night,.63+rand()*.46,.21+i*.145)
 if(flat){
  c.globalAlpha=1;c.fillStyle=night;c.fillRect(0,h*.69,w,h*.31)
  for(let i=0;i<850;i++){
   const x=w*rand(),v=rand()
   c.globalAlpha=rand()*(1-v)*.52
   c.fillStyle=Math.abs(x-sx)<w*(.04+v*.135)*rand()?sun:dusk
   c.fillRect(x,h*(.69+.31*v),rand()*w*.085,.7+rand())
  }
  band(.99,night,'#090e14',1.18,.97)
 }
 for(let i=0;i<w*h*.058;i++){
  c.globalAlpha=rand()*.18;c.fillStyle=rand()>.5?'#fff':'#000'
  c.fillRect(w*rand(),h*rand(),1,1)
 }
 c.globalAlpha=1
}
