// Local construction comes from a real occupied city block. The permanent
// link on a paid outwork prevents chained reach and survives evacuation,
// capture and rejoining. Building ownership and ordinary power stay intact.
import {D,detected} from './sim.js'
import {reachSites,terrainAt,wetMap} from './world.js'

const possibleStarts=reachSites()
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
export const districtRadius=6.5
export const towns=s=>s.series>=6&&s.urban&&!s.crossing&&!s.campaign?.practice&&!s.campaign?.rehearsal&&
 ['standard','blitz','grand'].includes(s.campaign?.format)
export const stationed=(e,p)=>e.p===p&&e.type==='block'&&e.hp>0&&!e.fall60&&e.build===1&&
 e.passengers.some(u=>u.type==='engineer'&&u.p===p&&u.hp>0&&u.embarked)
export const defence=type=>type==='wall'||type==='turret'||type==='flak'

function contest(s,p,block){
 return s.entities.some(e=>e.p>=0&&e.p!==p&&e.hp>0&&!e.embarked&&d2(e,block)<=16&&
  !D[e.type].building&&(!D[e.type].domain||D[e.type].domain==='amphibious')&&
  (D[e.type].damage||e.type==='engineer')&&detected(s,p,e))
}
export function district(s,p,block){
 const ready=stationed(block,p)
 const contested=ready&&contest(s,p,block)
 let walls=0,guns=0
 for(const site of s.entities)if(site.ward55===block.id&&site.hp>0){
  if(site.type==='wall')walls++
  else guns++
 }
 return {ready,contested,walls,guns}
}
function reason(s,p,block,type){
 if(!defence(type))return 'Only Bulwark, Sentry or Flak here'
 const d=district(s,p,block)
 return !d.ready?'Garrison an Engineer':d.contested?'Town contested · clear nearby troops':
  type==='wall'?d.walls>=4?'Town limit · four Bulwarks':'':
  d.guns?'Town limit · one gun':''
}
export function districtReach(s,p,block,type){
 return towns(s)&&!reason(s,p,block,type)?districtRadius:0
}
// Check *every* possible Reach landing pad. Choosing a hidden opponent's
// actual start here would make the placement strip a reconnaissance tool.
function siteReason(s,block,at){
 const pads=s.map===10?possibleStarts:s.starts
 if(pads.some(o=>o&&d2(o,at)<16**2))return 'Move away from starting ground'
 if(wetMap(s.map))for(let i=1;i<=28;i++){
  const x=block.x+(at.x-block.x)*i/28,y=block.y+(at.y-block.y)*i/28
  if(terrainAt(s,x,y)!==0)return 'Build on the same bank'
 }
 return ''
}
// Ordinary base reach wins when both are legal. This function is only for
// sites beyond all ordinary completed anchors, never for generic discounts.
export function townIssue(s,p,type,at,detail){
 let issue=''
 for(const block of s.entities)if(block.type==='block'&&block.hp>0&&block.p===p&&d2(block,at)<=districtRadius**2){
  const why=reason(s,p,block,type)||siteReason(s,block,at)
  if(why){issue||=why;continue}
  if(detail)detail.ward55=block.id
  return ''
 }
 return issue||'Outside build range'
}
