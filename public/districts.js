import {directions} from './coasts/crown.js'
import {worldSize} from './world.js'

// Authored road shoulders and bridge approaches, in tiles from the map
// centre. Each [distance, offset] repeats in the other two sectors. In
// particular neither the hidden Long Reach starts nor its surveyed ore
// affect any block's location, ID or appearance.
const plans=[
  [[22,11,'Freight yard'],[18,-11,'Station'],[11,0,'Market']], // Ember Basin
  [[17,4,'Warehouse'],[8,3,'Exchange']],                      // Glass Strait
  [[21,1,'Depot'],[9,1,'Exchange']],                          // Vesper Reach
  [[5,-5,'Customs house']],                                   // Shattered Isles
  [[5,-5,'Gatehouse']],                                       // Frostgate
  [[18,11,'Depot'],[13,-10,'Station'],[7,5,'Signal house']],  // Cinder Vale
  [[5,5,'Harbour office']],                                   // White Sound
  [[12,-15,'Warehouse']],                                     // Seven Sisters
  [[6,6,'Quay']],                                             // Blackwater
  [[32,7,'Gatehouse'],[33,-5,'Signal house'],[18,18,'Quay']], // Crown of Tides
  [[81,-3,'Freight yard'],[63,4,'Market'],[54,22,'Station'],  // The Long Reach
   [51,-4,'Customs house'],[33,3,'Gatehouse'],[21,-4,'Court'],[15,-5,'Exchange']]
]
export function districts(map){
  const c=worldSize(map)/2
  return directions.flatMap(([u,v])=>plans[map].map(([r,t,district])=>({
    x:c+u*r+v*t,y:c+v*r-u*t,district
  })))
}
