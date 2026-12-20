import {renderBank} from './strikes.js'
renderBank((name,pcm)=>postMessage({name,pcm},[pcm.buffer]))
postMessage(null)
