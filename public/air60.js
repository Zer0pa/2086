// One optional low-priority fetch for both the smoke and the light field.
// Missing art never interrupts a match. The older procedural puffs and
// sky remain available through load, on Essential and with data saving.
import {scatterURL} from './scatter60.js'
let requested=false
export let scatter60
export function loadAir60(level){
 if(!level||requested||typeof Image==='undefined'||typeof window==='undefined'||globalThis.navigator?.connection?.saveData)return
 requested=true
 const im=new Image()
 im.decoding='async';im.fetchPriority='low'
 im.onload=()=>{if(im.width===480&&im.height===620)scatter60=im}
 im.onerror=()=>{requested=false}
 im.src=scatterURL
}
