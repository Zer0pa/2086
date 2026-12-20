import {hash} from './world.js'
// Two surveyed layouts on each chart. Repeat the same opportunity in
// all three sectors. No mutable weather clock or match RNG consumption.
import {directions} from './coasts/crown.js'
import {D} from './sim.js'
const empty=Object.freeze([])
const radius=2.25
const q=n=>Math.round(n*10000)/10000
const sectors=(centre,...sites)=>Object.freeze(sites.flatMap(([r,t])=>
 directions.map(([u,v])=>Object.freeze({
  x:q(centre+u*r+v*t),y:q(centre+v*r-u*t),rx:radius,ry:radius
 }))))
const basin=[sectors(40,[13.5,6.5]),sectors(40,[12,6.5])]
const reach=[sectors(120,[52,3],[55,35.5]),sectors(120,[51.5,3],[52.5,-32.5])]
// An independent mix. Reusing the ore selector would reveal the rich
// side of The Long Reach before anyone had surveyed it.
function weather(s){
 if(!(s.series>=6)||s.campaign?.format!=='standard'||s.map!==0&&s.map!==10)return -1
 let h=Math.imul(s.seed^(s.seed>>>13),0x85ebca6b)
 return Math.imul(h^(h>>>16),0xc2b2ae35)>>>16
}
export const clearWeather=s=>weather(s)>=0xc000
export function pockets(s){
 // A rival gets only already detected contacts and a synthetic seed.
 const code=weather(s)
 if(code<0||code>=0xc000||s.fieldView)return empty
 return (s.map===0?basin:reach)[code&1]
}
// Whole footprint inside, not firing. A pilot or heavy chassis cannot
// disappear. This status gives away nothing about enemy observers.
export function misted(s,e){
 if(!(s.series>=6)||!e||e.embarked||e.lastShot>s.tick-40)return false
 const d=D[e.type]
 if(!d?.damage||!d.infantry&&e.type!=='buggy')return false
 const banks=pockets(s),r=radius-d.r
 for(let i=0;i<banks.length;i++){
  const b=banks[i],dx=b.x-e.x
  if(dx>=-r&&dx<=r&&dx*dx+(b.y-e.y)**2<=r*r)return true
 }
 return false
}
export function forecast58(s){
 if(!(s.series>=6)||s.campaign?.format!=='standard')return ''
 const roll=hash(s.map,6,s.seed),tactical=s.map===0||s.map===10
 if(tactical?clearWeather(s):roll<-.5)return 'sun'
 if(s.map===4||s.map===6)return roll>-.25?'snow':'cloud'
 if(s.map===5)return roll>0?'ash':'sun'
 if(s.map===2)return 'sun'
 if(s.map===1||s.map===0)return 'cloud'
 return roll>-.25?'rain':'cloud'
}
