// Use the same static layout as the live simulation, including Pioneer rocks
// and relocated mission objectives. The worker never needs the army or AI.
import {makeTerrain,terrainMaterial} from './terrain.js'
self.onmessage=async ({data})=>{
 const {plan=data,variant}=data
 const material=await terrainMaterial(plan.map,plan,false,variant)
 if(material?.baked)return self.postMessage(material.baked,[material.baked])
 try{
  const world=makeTerrain(plan,material)
  const picture=world.transferToImageBitmap()
  self.postMessage(picture,[picture])
 }finally{material?.close()}
}
