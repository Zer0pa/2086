// All archaeological ground, machinery and cargo belong in the observed
// terrain pass, before fog. The view is the same projection as the HUD.
import {scene} from './excavation-tools.js'
import {river} from './excavation-river.js'
import {fieldCuts,cargo} from './excavation-yard.js'
import {bhutan,pamir,sanctuary} from './excavation-uplands.js'
import {egypt,atlantic,japan,norway} from './excavation-water.js'
import {engine,solar} from './excavation-engine.js'
import {listen} from './excavation-signals.js'
const paint=[river,egypt,bhutan,pamir,engine,solar,atlantic,japan,norway,sanctuary]
export function digWorld(c,b,within,view){
 const g=scene(c,b,within,view)
 c.save()
 paint[view?.theatre]?.(g)
 fieldCuts(g)
 cargo(g)
 c.restore()
 listen(b,view)
}
