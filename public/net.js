// The simulation advances only through the server's released tick fence.
// A refresh replays the same ordered journal from the original seed.
import {createGame,step} from './sim.js';
import {worldSize} from './world.js';
// Periodic diagnostic only. No client supplies authoritative state to another.
function checksum(s){
  let hash=2166136261;
  const parts=[s.tick,s.map,s.seed,s.rng,s.next,s.winner,s.players,s.entities,s.ore,s.rocks,
    s.extended,s.pioneer,s.expedition,s.dominion,s.crownOwner,s.crownTicks,s.victory,s.roads,s.difficulty,s.starts,s.geom];
  // Keep the exact rift-5/6 digest when playing alongside an older tab.
  if(s.frontier)parts.push(s.frontier);
  if(s.urban)parts.push(s.urban);
  if(s.horizon)parts.push(s.horizon);
  if(s.astra)parts.push(s.astra,s.sites,s.windows,s.salvos);
  if(s.legacy86)parts.push(s.legacy86,s.chronicle);
  if(s.campaign)parts.push(s.campaign);
  if(s.initiative)parts.push(s.initiative,s.wrecks86);
  if(s.series)parts.push(s.series);
  if(s.series>=8)parts.push(s.craters57);
  if(s.series>=9)parts.push(s.ruins58,s.haze58);
  if(s.series>=12)parts.push(s.falls61);
  const str=JSON.stringify(parts);
  for(let i=0;i<str.length;i++)hash=Math.imul(hash^str.charCodeAt(i),16777619);
  return (hash>>>0).toString(16).padStart(8,'0');
}
// A corrected replica may have no victory field yet. Preserve the simulation
// object used by the renderer while discarding fields absent in the replay.
function restore(state,replay){
  for(const key of Object.keys(state))if(!Object.hasOwn(replay,key))delete state[key];
  Object.assign(state,replay);
}
const protocol='rift-23', hasAtlas=v=>v===protocol||v==='rift-22'||v==='rift-21'||v==='rift-20'||v==='rift-19'||v==='rift-18'||v==='rift-17'||v==='rift-16'||v==='rift-15'||v==='rift-14'||v==='rift-13'||v==='rift-12', legacy86=v=>hasAtlas(v)||v==='rift-11', astra=v=>legacy86(v)||v==='rift-10', versions=[protocol,'rift-22','rift-21','rift-20','rift-19','rift-18','rift-17','rift-16','rift-15','rift-14','rift-13','rift-12','rift-11','rift-10','rift-9','rift-8','rift-7','rift-6','rift-5'];
// Accept a private invitation as pasted, or just the eight characters.
// Read the fragment locally. Never contact an address in a pasted URL.
export function roomCode(value){
  let raw=String(value||'').trim();
  if(raw.includes('#'))raw=new URLSearchParams(raw.slice(raw.indexOf('#')+1).toLowerCase()).get('join')||'';
  const code=raw.toUpperCase().replace(/[\s-]/g,'');
  return /^[A-HJ-NP-Z2-9]{8}$/.test(code)?code:'';
}
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
// Separate seat stores stop a stale tab from forgetting a new room's key
// after the server declines an incompatible handshake. Old invite URLs,
// persistent seats and same-device guest seats remain available on refresh.
const prefix=v=>'riftline:rooms:'+v+':';
// Join retries must recover the same seat even when a refresh loads a new
// build. Creation nonces are specific to the protocol that issued them.
const storesFor=k=>k==='pending:create'||k==='creation'?[protocol]:versions;
const read=(store,k)=>{
  try{
    const a=globalThis[store];
    for(const v of storesFor(k)){
      const value=a.getItem(prefix(v)+k);
      if(value)return value;
    }
    return '';
  }catch{return ''}
};
const write=(store,k,v)=>{
  try{
    const a=globalThis[store];
    if(v)a.setItem(prefix(protocol)+k,v);
    else for(const version of storesFor(k))a.removeItem(prefix(version)+k);
  }catch{/* An in-memory seat still works when storage is blocked. */}
};
const get=k=>read('localStorage',k),put=(k,v)=>write('localStorage',k,v);
const side=k=>read('sessionStorage',k),temp=(k,v)=>write('sessionStorage',k,v);
const now=()=>performance.now();
export class Network{
  constructor({onRoom,onStart,onError,onFinish}={}){
    this.onFinish=onFinish;
    this.onRoom=onRoom||(()=>{});this.onStart=onStart||(()=>{});this.onError=onError||(()=>{});
    this.room=null;this.seat=-1;this.status='offline';this.latency=0;
    this._gen=0;this._serial=Promise.resolve();this._reset();
  }
  _reset(){
    this._hashes=new Map();this._peers=new Map();this._repairs=new Set();
    this._terminal=null;this._attempts=0;this._state=null;this._check=null;this._snapshot=null;this._verified=null;this._options=null;
    this._tag=undefined;this._until=0;this._urgent=0;this._polling=false;this._cursor=0;this._events=new Map();this._orders=[];
    this._batch=null;this._upload=null;this._run=null;this._page=false;this._stamp=now();
  }
  savedCode(){return side('last')||get('last')}
  hasSeat(code){const c=roomCode(code);return !!(c&&(side(c)||get(c)))}
  // A late join can span many pages. Reaching the end of the first one
  // does not yet mean the commander has seen the present battlefield.
  get catchingUp(){return this._page===true}
  targetTick(){
    if(this._until===0)return 0;
    // Distribute a burst of ticks over frames without predicting any input.
    // Display our own acknowledged inputs without the cosmetic frame buffer.
    // Neither local nor remote players ever cross the authoritative fence.
    return Math.min(this._until,Math.max(this._urgent,this._until-1+Math.floor((now()-this._stamp)/100)));
  }
  commandsAt(tick){return this._events.get(tick)||[]}
  report(s){
    if(this._run!==null){
      this._state=s;
      this._confirmEnd();
    }
    if(!s.tick||this._run===null||(s.tick%200!==0&&s.winner===null)||this._hashes.has(s.tick))return;
    // An incorrect early win would stop rendering before the next shared
    // 200-tick check. Verify terminal state synchronously against the local
    // journal, so the UI cannot declare victory on a corrupted replica.
    if(s.winner!==null&&this._options?.players.some((p,i)=>i!==this.seat&&!p.ai)){
      const replay=this._replayFrom(s.tick);
      while(replay.tick<s.tick&&replay.winner===null)step(replay,this.commandsAt(replay.tick));
      if(checksum(s)!==checksum(replay)){
        restore(s,replay);
        this.onError('Local state restored from the match replay.');
        if(s.winner===null&&s.tick%200!==0)return;
      }
    }
    this._state=s;
    const tick=s.tick,hash=checksum(s);
    this._hashes.set(tick,hash);this._check={tick,hash,...(s.winner!==null&&legacy86(this._protocol)?{final:true}:{})};
    this._snapshot=structuredClone(s);
    this._verify(tick);
  }
  _confirmEnd(){
    // A peer can point to a missed victory, never declare its winner.
    const end=this._terminal,s=this._state;
    if(!end||!s||s.tick<end||this._until<end||s.winner!==null)return;
    this._terminal=null;
    if(this._attempts++>=3||!this._options||end-(this._verified?.tick||0)>600)return;
    const replay=this._replayFrom(end);
    while(replay.tick<end&&replay.winner===null)step(replay,this.commandsAt(replay.tick));
    if(replay.winner===null)return;
    restore(s,replay);
    this._hashes.delete(s.tick);
    this.onError('Match ending confirmed from the local replay.');
  }
  async _previousRound(gen){
    if(!this.onFinish||!this._options?.legacy86||this._state?.winner!=null)return;
    const opts=this._options,seat=this.seat,round=this._run,orders=new Map(this._events);
    let cursor=this._cursor,page;
    do{
      page=await this._request({op:'finish',round,cursor});
      if(gen!==this._gen||this._run!==round)return;
      for(const [seq,t,items] of page.entries){
        if(seq<=cursor)continue;
        cursor=seq;
        if(Array.isArray(items))orders.set(t,[...(orders.get(t)||[]),...items]);
      }
    }while(page.more);
    const sim=this._verified?structuredClone(this._verified):createGame(opts);
    // Time-slice a suspended tab's catch-up. Only released orders are replayed.
    let yieldAt=now()+10;
    while(sim.tick<page.until&&sim.winner===null){
      step(sim,orders.get(sim.tick)||[]);
      if(now()>=yieldAt){
        await new Promise(resolve=>setTimeout(resolve,0));
        if(gen!==this._gen||this._run!==round)return;
        yieldAt=now()+10;
      }
    }
    if(sim.winner!==null)this.onFinish(sim,opts,seat,Object.fromEntries([...orders].filter(([t])=>t<sim.tick)));
  }
  _replayFrom(tick){
    const baseline=this._verified;
    return baseline&&baseline.tick<tick?structuredClone(baseline):createGame(this._options);
  }
  _verify(tick){
    const local=this._hashes.get(tick),peers=this._peers.get(tick);
    if(!local||!peers)return;
    if([...peers.values()].every(h=>h===local)){
      if(this._snapshot?.tick===tick)this._verified=this._snapshot;
      return;
    }
    // If a peer differs, recompute from the last matching checkpoint. Never
    // take state from the network. Limit retries on a persistent disagreement.
    if(this._repairs.has(tick))return;
    this._repairs.add(tick);
    const replay=this._replayFrom(tick);
    let corrected;
    while(replay.tick<this._state.tick&&replay.winner===null){
      step(replay,this.commandsAt(replay.tick));
      if(replay.tick===tick)corrected=checksum(replay);
    }
    if(corrected!==local&&replay.tick===this._state.tick&&corrected){
      restore(this._state,replay);
      this._hashes.set(tick,corrected);
      this._check={tick,hash:corrected};
      this._snapshot=structuredClone(replay);
      this.onError('Local state restored from the match replay.');
    }else if(this._repairs.has(tick-200)){
      this.onError('Match states still differ. Reload to replay from the start.');
    }
  }
  close(){ this._gen++;clearTimeout(this._timer);this.status='offline';this.room=null;this._serial=Promise.resolve();this._reset(); }
  _forget(){
    if(this.temporary){temp(this._code,null);temp('last',null);return}
    put(this._code,null);
    if(get('last')===this._code)put('last',null);
  }
  async _request(data){
    const started=now(), ac=new AbortController(), timer=setTimeout(()=>ac.abort(),8500);
    try{
      const res=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:ac.signal,body:JSON.stringify({
        code:this._code,token:this._key,seat:this.seat,round:this.room?.round,...data,version:this._protocol||protocol,extended:true,expedition:true
      })});
      const out=await res.json().catch(()=>null);
      // A proxy/login page cannot confirm a seat was revoked or expired.
      if(!out||typeof out!=='object')throw new Error('Room service unavailable');
      if(!res.ok||out.error)throw Object.assign(new Error(out.error||'Room unavailable'),{status:res.status});
      this.latency=Math.round(now()-started);
      return out;
    }catch(err){
      if(err.status)throw err;
      throw new Error('Cannot reach the room service. Check your connection.');
    }finally{clearTimeout(timer)}
  }
  async _retry(data,gen){
    // Only for operations whose seat token makes repeating them safe.
    try{return await this._request(data)}
    catch(err){
      if(gen!==this._gen||err.status<500)throw err;
      return this._request(data);
    }
  }
  _accept(data){
    if(data.left)return;
    const {room,seat}=data,changed=room!==this.room&&JSON.stringify(room)!==JSON.stringify(this.room);
    const start=room.phase==='playing'&&this._run!==room.round;
    if(start||(this._run!==null&&room.phase!=='playing'))this._reset();
    if(room!==this.room)this._tag=data.tag;
    this.room=room;this.seat=seat;this._code=room.code;this.status='online';this._failures=0;
    this._page=data.more;
    if(room.phase==='playing'){
      this._run=room.round;
      for(const [seq,tick,orders] of data.entries){
        if(seq<=this._cursor)continue;
        this._cursor=seq;
        if(!Array.isArray(orders)){
          if(orders.seat!==seat){
            const t=orders.at;
            if(orders.final===true&&legacy86(room.version)&&t>0&&this._attempts<3)this._terminal=t;
            if(!this._peers.has(t))this._peers.set(t,new Map());
            this._peers.get(t).set(orders.seat,orders.hash);
            this._verify(t);
          }
          continue;
        }
        if(orders.some(o=>o.p===seat))this._urgent=Math.max(this._urgent,tick+1);
        if(!this._events.has(tick))this._events.set(tick,[]);
        this._events.get(tick).push(...orders);
      }
      if(data.until>this._until){this._until=data.until;this._stamp=now()}
      this._confirmEnd();
    }
    if(changed)this.onRoom(room);
    if(start){
      const {map,players,seed,difficulty}=room;
      this._options={map,players:players.map(({name,faction,ai})=>({name,faction,ai})),seed,difficulty};
      // Live starts, unacknowledged joins, late resumes and rematches all
      // derive the same options. Historical replay harnesses stay vanilla.
      if(versions.includes(room.version)){
        this._options.frontier=astra(room.version)||room.version==='rift-9'||room.version==='rift-8'||room.version==='rift-7';
        if(astra(room.version)||room.version==='rift-9'||room.version==='rift-8')this._options.urban=true;
        if(astra(room.version)||room.version==='rift-9')this._options.horizon=true;
        if(astra(room.version))this._options.astra=true;
        if(legacy86(room.version))this._options.legacy86=true;
        if(hasAtlas(room.version)){
          const {format,theatre,truce,ledgerArm}=room;
          Object.assign(this._options,{series:room.version===protocol?12:room.version==='rift-22'?11:room.version==='rift-21'?10:room.version==='rift-20'?9:room.version==='rift-19'?8:room.version==='rift-18'?7:room.version==='rift-17'?6:room.version==='rift-16'?5:room.version==='rift-15'?4:room.version==='rift-14'?3:room.version==='rift-13'?2:1,format,theatre,truce,ledgerArm})
        }
        this._options.dominion=room.dominion===true;
        this._options.expedition=true;this._options.extended=true;this._options.pioneer=room.pioneer===true;
      }
      this.onStart(this._options,seat);
    }
  }
  async _enter(op,code,data={}){
    const c=roomCode(code);
    if(op!=='create'&&!c)throw new Error('Enter an eight-character room code.');
    const newSeat=op==='join'&&data.another===true;
    this.temporary=newSeat||!!(c&&side(c));
    const saved=!newSeat&&c&&(this.temporary?side(c):get(c));
    if(op==='resume'&&!saved)throw new Error('This browser has no saved seat for that room.');
    this.close();const gen=this._gen;
    this._code=c;this._protocol=protocol;
    // A create or join may have committed even if both replies were lost.
    // Manual retries in this tab should lead back to that same room and seat.
    const pending=op==='create'?'pending:create':op==='join'&&!saved?'pending:'+c+(newSeat?':side':''):null;
    this._key=saved||(pending&&(side(pending)||(this._pending?.name===pending&&this._pending.token)))||token();
    if(pending){this._pending={name:pending,token:this._key};temp(pending,this._key)}
    const clearPending=()=>{
      if(pending){temp(pending,null);this._pending=null}
      if(op==='create'){temp('creation',null);this._creation=null}
    };
    const {name,faction,map,difficulty,pioneer,dominion,format,theatre,truce}=data;
    let result;
    const payload={op,name,faction,map,difficulty,pioneer,dominion,format,theatre,truce};
    if(op==='create'){
      payload.nonce=side('creation')||this._creation||token();
      temp('creation',payload.nonce);this._creation=payload.nonce;
    }
    try{
      // Negotiate only before joining or resuming a seat. Never rewrite
      // the version on a live journal, rematch, creation or order retry.
      for(const version of versions){
        this._protocol=version;
        try{result=await this._retry(payload,gen);break}
        catch(err){
          if(op==='create'||gen!==this._gen||err.status!==410||version===versions.at(-1))throw err;
        }
      }
    }catch(err){
      if(gen===this._gen&&err.status<500&&err.status!==410){
        clearPending();
        if(saved&&[403,404].includes(err.status))this._forget();
      }
      throw err;
    }
    if(gen!==this._gen)return;
    clearPending();
    if(this.temporary){temp(result.room.code,this._key);temp('last',result.room.code)}
    else{put(result.room.code,this._key);put('last',result.room.code);temp('last',null)}
    this._accept(result);this._schedule(0);return this.room;
  }
  create(data){return this._enter('create','',data)}
  join(code,data){return this._enter('join',code,data)}
  resume(code=this.savedCode()){return this._enter('resume',code)}
  _enqueue(fn){
    const gen=this._gen;
    const task=this._serial.then(()=>gen===this._gen?fn(gen):undefined);
    this._serial=task.catch(()=>{});
    return task;
  }
  _action(op,data={}){
    return this._enqueue(async gen=>{
      if(!this.room)throw new Error('Room closed');
      const payload={op,...data};
      let result;
      if(op==='leave'){
        try{result=await this._retry(payload,gen)}
        catch(err){
          // A committed leave invalidates this token. A retry may therefore
          // confirm either a released seat or a deleted, empty room.
          if(![403,404].includes(err.status))throw err;
        }
      }else result=await this._request(payload);
      if(gen!==this._gen)return;
      if(op==='leave'){this._forget();this.close();return}
      this._accept(result);
      this._schedule(0);
      return this.room;
    });
  }
  ready(ready=true){return this._action('ready',{ready})}
  faction(faction){return this._action('faction',{faction})}
  kick(remove){return this._action('kick',{remove})}
  configure({map,difficulty,pioneer,dominion,format,theatre,truce}){return this._action('configure',{map,difficulty,pioneer,dominion,format,theatre,truce})}
  start(){return this._action('start')}
  rematch(){return this._action('rematch')}
  leave(){return this._action('leave')}
  send(command){
    if(this.status==='offline'||this._run===null||this.catchingUp)return false;
    if(command.cmd==='mission'&&!hasAtlas(this.room?.version)){
      this.onError('Expeditions need a new match.');return false
    }
    if(!astra(this.room?.version)&&(command.type==='lab'||['research','operate','cancelResearch','salvo'].includes(command.cmd))){
      this.onError('Research requires a new match.');return false
    }
    if(!astra(this.room?.version)&&this.room?.version!=='rift-9'&&command.type==='satellite'){
      this.onError('Satellite requires a new match.');return false
    }
    if(!astra(this.room?.version)&&this.room?.version!=='rift-9'&&this.room?.version!=='rift-8'&&(['capture','garrison','fortify','defend'].includes(command.cmd)||command.type==='engineer')){
      this.onError('This match uses the previous rules. Create a new room to use these orders.');return false
    }
    // Reject a stray click outside the viewport locally. Otherwise one bad
    // destination could discard up to eleven valid orders in the same batch.
    if(command.x!=null||command.y!=null){
      const limit=worldSize(this.room?.map);
      if(!Number.isFinite(command.x)||!Number.isFinite(command.y)||command.x<0||command.y<0||command.x>limit||command.y>limit){
        this.onError('Choose a point inside the battlefield.');return false
      }
    }
    if(this._orders.length>=96){this.onError('Orders are waiting for a connection.');return false}
    this._orders.push({...command});
    if(!this._polling)this._schedule(0);
    else if(!this._batch&&!this._upload&&this.latency>60){
      // A command should not wait behind an idle round trip. One optional
      // upload may overlap a read, never another upload. Both responses use
      // the same monotonically increasing journal cursor and tick fence.
      const ticket=this._upload={};
      queueMicrotask(()=>this._sendDuringPoll(ticket));
    }
    return true;
  }
  async _sendDuringPoll(ticket){
    if(this._upload!==ticket)return;
    if(!this._orders.length||this._batch){this._upload=null;return}
    const batch=this._batch={nonce:token(),orders:this._orders.splice(0,12)};
    try{
      const result=await this._request({op:'sync',playing:true,cursor:this._cursor,...batch});
      if(this._upload!==ticket||result.room?.round!==this._run||result.room.phase!=='playing')return;
      // Only serialized polls can update lobby membership and change rounds.
      // Ignore older pages automatically via _accept's cursor comparison.
      this._accept({...result,room:this.room});
      this._batch=null;
    }catch{
      // Retry this exact nonce on the serialized path, which also handles
      // offline/auth errors and exponential backoff.
    }finally{
      if(this._upload===ticket){
        this._upload=null;
        if(!this._polling)this._schedule(0);
      }
    }
  }
  wake(){
    if(this.room&&!this._polling&&!this._upload)this._schedule(0);
  }
  _schedule(ms){
    clearTimeout(this._timer);
    if(!this.room)return;
    this._timer=setTimeout(()=>this._enqueue(gen=>this._poll(gen)),ms);
  }
  async _poll(gen){
    if(!this.room||this._upload)return;
    this._polling=true;
    let delay=0;
    const start=now();
    try{
      if(!this._batch&&this._orders.length)this._batch={nonce:token(),orders:this._orders.splice(0,12)};
      const check=this._check,batch=this._batch;
      const result=await this._request({op:'sync',check,tag:this._tag,playing:this._run!==null,cursor:this._cursor,...batch});
      if(gen!==this._gen)return;
      if(!result.room){
        if(result.tag==null||this._tag!==result.tag||!this.room){this._tag=undefined;throw Error('Refresh seats')}
        result.room=this.room;
      }
      if(this._run!==null&&result.room.round!==this._run&&this.onFinish){
        try{await this._previousRound(gen)}
        catch(err){if(gen===this._gen)this.onError('Previous round recording could not be recovered.')}
        if(gen!==this._gen)return;
      }
      if(this._batch===batch)this._batch=null;
      if(check===this._check)this._check=null;
      this._accept(result);
      delay=this._run===null?850:Math.max(8,160-(now()-start));
      // Poll toward the next legal simulation step when an input is
      // waiting at the fence. Account for the server-to-client journey and
      // the next uplink. Idle polling keeps its lower request rate.
      if(this._urgent>this._until)delay=Math.min(delay,Math.max(8,(result.next??100)-this.latency+6));
      if(this._orders.length||this._page)delay=0;
      else if(globalThis.document?.hidden&&!this._batch&&this._urgent<=this._until)delay=Math.max(2000,delay);
    }catch(err){
      if(gen!==this._gen)return;
      // A rolling update can briefly route an active match to an older
      // worker. Retry the same batch and never revoke the key on version alone.
      if([403,404].includes(err.status)||(err.status===410&&this._failures>=2)){
        if(err.status!==410)this._forget();
        this.close();this.onError(err.message);return;
      }
      if([400,413].includes(err.status)){
        this._batch=null;this.onError(err.message);delay=180;
      }else{
        this.status='reconnecting';this._failures++;
        delay=Math.min(4000,200*2**Math.min(5,this._failures));
        if(this._failures===2)this.onError('Connection lost. Restoring your seat…');
      }
    }finally{
      if(gen===this._gen){this._polling=false;this._schedule(delay)}
    }
  }
}
