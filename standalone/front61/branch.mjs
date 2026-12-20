import h from '../../public/thirteen61.js'
import {step} from '../../public/sim.js'
import {transferSeat} from '../../public/takeover59.js'
const s=JSON.parse(h.snapshot)
while(s.tick<4006)step(s)
const points=[null,[35,41],[33,48],[36,43],[34,50],[32,53],[26,42]]
if(!process.argv.includes('--short'))for(const r of [5,10,15])for(let i=0;i<12;i++){
 const angle=i*Math.PI/6
 points.push([Math.round(38.7+r*Math.cos(angle)),Math.round(49+r*Math.sin(angle))])
}
for(const pt of points){
 const a=structuredClone(s);transferSeat(a,1)
 let shots=0,death
 while(a.tick<4306){
  step(a,a.tick===4006&&pt?[{cmd:'move',ids:[89],x:pt[0],y:pt[1],p:1}]:[])
  for(const e of a.events)if(e.id===89){if(e.type==='fire')shots++;if(e.type==='explosion')death=a.tick}
 }
 console.log(pt,shots,death,a.entities.find(e=>e.id===89)?.hp)
}
