// The personal record samples only the local player's live mobile units.
// Quantized positions cost two printable characters per unit. Limit each
// tape to 32 frames, retaining earlier coverage as the battle grows.
import {D} from './sim.js'
import {worldSize} from './world.js'
import {time,esc} from './ui.js'

const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function frame(s,p){
 const size=worldSize(s.map)
 const coord=x=>alphabet[Math.max(0,Math.min(63,Math.floor(64*x/size)))]
 let dots=''
 for(const u of s.entities){
  if(u.p!==p||u.hp<=0||u.embarked||!D[u.type].speed)continue
  dots+=coord(u.x)+coord(u.y)
 }
 const seat=s.players[p]
 return [s.tick,seat.kills,seat.losses,dots]
}
export function sampleFormation(b){
 const {s,p}=b
 if(b.review||b.practice||!s.legacy86)return
 const track=b.tape.formation??={frames:[],interval:100}
 if(track.frames.length&&s.tick%track.interval)return
 if(track.frames.length===32){
   track.frames=track.frames.filter((_,i)=>!(i%2))
   track.interval*=2
 }
 if(track.frames.at(-1)?.[0]!==s.tick)track.frames.push(frame(s,p))
}
export function snapshots(s,p,tape){
 const frames=tape?.formation?.frames
 if(!frames?.length)return []
 const rows=frames.slice()
 if(rows.at(-1)[0]===s.tick)rows.pop()
 if(rows.length===32)rows.splice(-1,1)
 rows.push(frame(s,p))
 return rows
}
function paint(frame,last){
 const [tick,kills,losses,dots]=frame
 let pins=''
 for(let i=0;i<dots.length;i+=2){
   const x=alphabet.indexOf(dots[i]),y=alphabet.indexOf(dots[i+1])
   pins+=`<circle cx="${13.75+2.5*x}" cy="${13.75+2.5*y}" r="2.25"/>`
 }
 return `<span>${time(tick)} / ${time(last)}</span><svg role="img" aria-label="Friendly troop positions at ${time(tick)}" viewBox="0 0 184 184">
  <g fill="#a3bdbd" font-size="8" text-anchor="middle">${Array.from({length:8},(_,i)=>`<text x="${22.5+20*i}" y="9">${String.fromCharCode(65+i)}</text><text x="5" y="${25+20*i}">${i+1}</text>`).join('')}</g>
  <g stroke="#94c2c33d" stroke-width=".75" fill="none">${Array.from({length:9},(_,i)=>`<path d="M${12.5+20*i} 12.5v160M12.5 ${12.5+20*i}h160"/>`).join('')}</g>
  <g fill="currentColor" stroke="#071312" stroke-width=".65">${pins}</g></svg>
  <span>${dots.length/2} in field · ${Number(kills)} kills · ${Number(losses)} losses</span>`
}
export function formationView(rows){
 if(!rows||rows.length<2)return ''
 return `<details class="march86"><summary>Troop movements</summary>
 <div>${paint(rows[0],rows.at(-1)[0])}</div>
 <input type="range" aria-label="Troop movement timeline" min="0" max="${rows.length-1}" step="1" value="0" data-frames="${esc(JSON.stringify(rows))}">
 <p>Scrub through the positions of your troops in the field. Each dot is one unit. Passengers are shown by their transport.</p></details>`
}
export function scrubFormation(event){
 if(!event.target.matches('.march86 input[data-frames]'))return
 const input=event.target,rows=JSON.parse(input.dataset.frames)
 const row=rows[+input.value]
 input.setAttribute('aria-valuetext',time(row[0]))
 input.previousElementSibling.innerHTML=paint(row,rows.at(-1)[0])
}
