import {foley} from './foley.js'
for(const sample of foley())postMessage(sample,[sample.pcm.buffer])
postMessage(null)
