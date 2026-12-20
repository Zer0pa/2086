// Optional journal puzzle. The chart uses the same twelve surveyed positions
// and beacon as the glacier painter. It never reads live units or fog.
import {time,btn} from './ui.js'
const points=Array.from({length:12},(_,i)=>[-141+i%4*86+Math.floor(i/4)*12,-46+Math.floor(i/4)*48])
function layers(){
 let receivers='',airframes=''
 for(const [x,y] of points){
  receivers+=`<circle cx="${x}" cy="${y}" r="8"/><path d="M${x-11} ${y}h22"/>`
  airframes+=`<path transform="translate(${x} ${y}) rotate(-26)" d="M-14 -14L17 0 -14 14 -9 2H-16V-2H-9Z"/>`
 }
 return `<svg viewBox="-208 -88 416 176" role="img" aria-label="Twelve blue returns in three rows of four. Amber silhouettes slide across the first survey.">
 <g fill="none" stroke="#81e4e4" stroke-width="1.5">${receivers}</g>
 <g class="caseEcho" fill="#ffc6765c" stroke="#ffc676" stroke-width="1.7">${airframes}</g>
 <g class="caseRadio" transform="translate(43 2)" fill="none" stroke="#ffe9ab" stroke-width="2"><circle r="20"/><circle r="26" opacity=".7"/><circle r="4" fill="#fff"/></g></svg>`
}
export function icePrint(rows){
 const find=key=>rows.find(f=>f.key.endsWith('.'+key))
 const a=find('cover')||find('lead')
 const b=find('sweep')||find('parallax')
 if(!a||!b)return ''
 const offset=((a.tick+b.tick)%3+1)*((b.tick&1)?-1:1)
 return `<div class="caseIce" data-shift="${offset}" style="--shift:${offset*12}px">
 <small>Glacier &nbsp; / &nbsp; Survey reconstruction</small>
 <p>Match the amber outlines to the blue returns. Look for a transmitter.</p>
 <div class="caseGridlines">${layers()}</div>
 <div class="caseShuttle">
 ${btn('←','caseWest','','','aria-label="Slide left"')}
 <span aria-live="polite">${Math.abs(offset)} ${Math.abs(offset)===1?'step':'steps'} ${offset>0?'right':'left'}</span>
 ${btn('→','caseEast','','','aria-label="Slide right"')}
 </div>
 <div class="casePair"><span>${time(a.tick)} · First trace</span><span>${time(b.tick)} · ${b.key.endsWith('.sweep')?'Sweep':'Parallax'}</span></div>
 <p class="caseAnswer" hidden>Second row. Third aircraft. Eleven silent returns and one transmission. ${find('reply')?'It repeats Pema’s repair code.':'Was someone listening before the first pass?'}</p></div>`
}
export function slideIce(step){
 const el=document.querySelector('#modal .caseIce')
 if(!el)return
 const shift=Math.max(-3,Math.min(3,Number(el.dataset.shift)+step))
 el.dataset.shift=String(shift)
 el.style.setProperty('--shift',shift*12+'px')
 el.querySelector('.caseAnswer').hidden=!!shift
 el.querySelector('.caseShuttle span').textContent=shift?Math.abs(shift)+(Math.abs(shift)===1?' step ':' steps ')+(shift>0?'right':'left'):'12 aligned · 1 signal'
}
