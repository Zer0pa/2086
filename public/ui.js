export const $=id=>document.getElementById(id)
export const colors=['#3eddd5','#ff774a','#cca0ff'],col=p=>colors[p]||'#ffda71'
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
export const time=t=>[Math.floor(t/600),Math.floor(t/10)%60].map(i=>String(i).padStart(2,'0')).join(':')
const paths={
 solo:'M12 2 21 19l-9-4-9 4z M12 9v6',
 multi:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M2 20v-2q0-5 6-5t6 5v2z M15 4a3 3 0 0 1 0 6 M17 13q5 0 5 5v2h-4',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 settings:'M3 6h10m5 0h3M3 12h3m5 0h10M3 18h11m5 0h2 M18 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M19 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 audio:'M2 9h4l6-5v16l-6-5H2z M16 8q4 4 0 8 M19 5q6 7 0 14',
 mute:'M2 9h4l6-5v16l-6-5H2z M16 9l6 6m0-6-6 6',
 full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
 close:'M5 5l14 14M19 5 5 19', check:'M3 12l6 6L21 5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',power:'M14 2 4 14h7l-1 8 10-12h-7z',
 credits:'M12 2 4 8l5 13h6l5-13z M4 8h16 M12 2v19',units:'M3 7l9-4 9 4-9 4z M3 12l9 4 9-4M3 17l9 4 9-4',
 base:'M3 21V10l9-7 9 7v11H3 M9 21v-7h6v7',
 aim:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 1v6m0 10v6M1 12h6m10 0h6',stop:'M5 5h14v14H5z',
 repair:'M9 4v5H4v6h5v5h6v-5h5V9h-5V4z',flag:'M5 22V3l14 4-14 5',
 menu:'M3 6h18M3 12h18M3 18h18',copy:'M9 8h12v13H9z M5 16H3V3h12v2',
 save:'M3 3h15l3 4v14H3z M8 3v7h8V3 M8 21v-7h8v7',exit:'M11 3H4v18h7M9 12h12m-5-5 5 5-5 5',
 spire:'M12 2 7 15l5 7 5-7zM2 12l3 6m17-6-3 6',
 ping:'M4 20v-3m5 3v-7m5 7V9m5 11V5',
 sell:'M3 7h18M9 7V3h6v4 M6 7l1 14h10l1-14M10 11v6m4-6v6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2'
}
export const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]||paths.solo}"/></svg>`
export const btn=(label,a,i='',cls='',extra='')=>`<button class="${cls}" data-a="${a}" ${extra}>${i?icon(i):''}${label}</button>`
export const ib=(a,i,title)=>btn('',a,i,'ib',`aria-label="${title}" title="${title}"`)
export const mark=(n,size=40)=>`<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="currentColor"><path fill-rule="evenodd" d="${[
'M1 9 22 17 24 13 26 17 47 9 36 24 26 26 24 40 22 26 12 24ZM6 3l18 7 18-7-4 5-14 5-14-5Z M12 28l7 2 3 11Z M36 28l-7 2-3 11Z',
'M24 2 44 12v22L24 46 4 34V12ZM24 9 11 16v14l9 5V22l-6-3 10-5 10 5-6 3v13l9-5V16Z',
'M24 2a22 22 0 1 1-19 33L18 22l4 4-8 8A15 15 0 0 0 35 13L21 27l-4-4L31 9Q22 5 14 12l-9 9Q6 5 24 2ZM1 28 23 6l4 4L4 34ZM21 33l18-18 3 6-17 17Z'][n]}"/></svg>`
// Display numerals double as a fallback for the film artwork.
export const logo=`<svg class="wordmark" viewBox="0 0 460 103" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
 <path d="M1 29V25Q1 1 26 1H76Q100 1 100 25V37Q100 54 82 58L26 70Q17 72 17 79V87H100V102H1V78Q1 60 20 56L76 44Q84 42 84 35V26Q84 16 74 16H27Q17 16 17 26V29Z"/>
 <path d="M119 29Q119 1 147 1H191Q219 1 219 29V74Q219 102 191 102H147Q119 102 119 74ZM135 30V73Q135 87 149 87H189Q203 87 203 73V30Q203 16 189 16H149Q135 16 135 30Z"/>
 <path d="M249 51Q239 46 239 35V24Q239 1 264 1H314Q339 1 339 24V35Q339 46 329 51Q340 55 340 69V79Q340 102 315 102H263Q238 102 238 79V69Q238 55 249 51ZM255 26V33Q255 44 266 44H312Q323 44 323 33V26Q323 16 312 16H266Q255 16 255 26ZM254 69V77Q254 87 265 87H313Q324 87 324 77V69Q324 58 313 58H265Q254 58 254 69Z"/>
 <path d="M458 29H442V26Q442 16 431 16H388Q375 16 375 30V48Q380 42 390 42H434Q459 42 459 65V78Q459 102 433 102H386Q359 102 359 75V29Q359 1 386 1H433Q458 1 458 24ZM443 77V67Q443 57 432 57H387Q375 57 375 68V74Q375 87 388 87H432Q443 87 443 77Z"/>
 <path class="meridian" d="M158 70L176 33H181L163 70Z"/>
</svg><img class="citadel" alt="" src="/firstlight/fortress.webp" width="960" height="402" aria-hidden="true">`
export const brand=`<svg width="40" height="30" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
 <circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="13"/>
 <ellipse transform="rotate(-31 24 24)" cx="24" cy="24" rx="26" ry="6"/>
 <path d="M24 0v48M21 24l3-10 3 10-3 10Z" fill="currentColor"/></svg>`
// Use the signature colour whenever possible. A mirror match still needs
// three distinct forces, even if all commanders chose the same faction.
export function teamColors(players){
 const used=new Set()
 const choice=players.map(p=>{
  const id=p?.faction
  if(!Number.isInteger(id)||!colors[id]||used.has(id))return null
  used.add(id);return id
 })
 const spare=[0,1,2].filter(i=>!used.has(i))
 return choice.map(i=>colors[i??spare.shift()])
}
