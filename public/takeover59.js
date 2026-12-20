// Both the playable forks and the offline verifier must enter on the same
// decision tick. Only the other seats receive the normal six-second delay.
export function transferSeat(s,p,rivals=false){
 s.players.forEach((pl,i)=>{
  pl.ai=!s.crossing&&!rivals&&i!==p
  if(pl.ai)pl.wave=Math.max(s.tick+60,pl.wave)
 })
 return s
}
