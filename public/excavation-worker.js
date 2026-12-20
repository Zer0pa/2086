import {digFoley} from './foley.js'
self.onmessage=({data:site})=>{
 for(const sample of digFoley(site))postMessage(sample,[sample.pcm.buffer])
 postMessage(null)
}
