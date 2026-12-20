// Long Reach and Ember Basin, solo only. Scores are public. No target locations are revealed.
export const OPEN=18000, CLOSE=27000
export function scoreSpires(s){
 if(s.winner!==null||s.tick<=OPEN||s.tick%10!==0)return
 for(const e of s.entities)if(e.type==='spire'&&e.p>=0&&!s.players[e.p].dead)s.spireRace[e.p]++
 if(s.tick<CLOSE)return
 let best=-1,leader=-1
 s.spireRace.forEach((score,p)=>{
  if(s.players[p].dead)return
  if(score>best){best=score;leader=p}
  else if(score===best)leader=-1
 })
 s.winner=leader
 s.victory='spireRace'
}
