import {THEATRES,MISSION_ACTIONS} from '../public/campaign-data.js'
// A single ordered journal per private match. Runtime-independent D1 subset,
// also exercised by the portable SQLite server and integration tests.
// Older open tabs may finish their original matches, but two simulation
// versions must never accept the same seat or append to the same journal.
const LEGACY = 'rift-2', SEVENTH = 'rift-3', EXTENDED = 'rift-4', CROWN = 'rift-5', REACH = 'rift-6', FRONTIER = 'rift-7', URBAN = 'rift-8', HORIZON = 'rift-9', ASTRA = 'rift-10', LEGACY86 = 'rift-11', THIRD = 'rift-12', FIELD = 'rift-13', MEMORY = 'rift-14', RETURN = 'rift-15', CROSSROADS = 'rift-16', CLOUD = 'rift-17', WIND = 'rift-18', GROUND = 'rift-19', AFTER = 'rift-20', LIGHT = 'rift-21', FIRE = 'rift-22', VERSION = 'rift-23';
const hasAtlas = v => v===THIRD||v===FIELD||v===MEMORY||v===RETURN||v===CROSSROADS||v===CLOUD||v===WIND||v===GROUND||v===AFTER||v===LIGHT||v===FIRE||v===VERSION;
const terminal = v => v===LEGACY86||hasAtlas(v);
const research = v => v===ASTRA||terminal(v);
const urban = version => version===URBAN||version===HORIZON||research(version);
const reach = version => version===REACH||version===FRONTIER||urban(version);
const expedition = version => version===CROWN||reach(version);
const hasExtended = version => version===EXTENDED||expedition(version);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HOUR = 3600000;
// Heartbeats are worker timestamps kept private inside the existing room
// record. Never let a slow or closed tab stall the game or block a rematch.
const PULSE = 2000, QUIET = 12000, HOST_GRACE = 45000;
const PAGE_SIZE = 200;
const enc = new TextEncoder();

function refuse(condition, message = 'Invalid request', status = 400) {
  if (condition) throw Object.assign(new Error(message), { status });
}
const int = (i,max) => Number.isInteger(i) && i >= 0 && i <= max;
const index = n => int(n,2);
const validMap = (n,version) => int(n,version===LEGACY ? 2 : reach(version) ? 10 : version===CROWN ? 9 : 8);
// Dominion only exists on Crown of Tides. Returning to Crown starts a
// fresh election of the rule, even if the host enabled it in an earlier lobby.
function victoryRule(room,d){
  if(d.dominion!==undefined){
    refuse(!expedition(room.version)||typeof d.dominion!=='boolean','Unknown victory rule');
    refuse(d.dominion&&room.map!==9,'Dominion requires Crown of Tides');
  }
  if(expedition(room.version))room.dominion=room.map===9&&(d.dominion??room.dominion??false);
}
// Freeze the game variant in the shared room. A device's saved preferences
// cannot override another commander's truce or the expedition geography.
function setFormat(room,d){
  if(!hasAtlas(room.version))return
  const format=d.format===undefined?(room.format??'standard'):d.format
  refuse(!['standard','blitz','grand','expedition'].includes(format),'Unknown battle format')
  const site=format==='expedition'
  const theatre=d.theatre===undefined?(site?room.theatre:-1):d.theatre
  refuse(site?!int(theatre,THEATRES.length-1):theatre!==-1,'Unknown expedition')
  const opening=format==='blitz'?900:2700
  const truce=d.truce===undefined?(room.format===format?room.truce:opening):d.truce
  refuse(truce!==opening&&!(format==='standard'&&truce===900),'Invalid ceasefire')
  if(format!=='standard'){
    refuse(d.dominion===true,'Dominion is available in Standard')
    room.dominion=false
  }
  if(site){
    refuse(room.map!==THEATRES[theatre].map,'Choose the expedition battlefield')
    room.pioneer=true
  }
  Object.assign(room,{format,theatre,truce})
  // Assignment belongs to this room, even through rematches and host changes.
  if(room.ledgerArm===undefined)room.ledgerArm=crypto.getRandomValues(new Uint8Array(1))[0]&1
}
const validCode = s => typeof s==='string' && /^[A-HJ-NP-Z2-9]{8}$/.test(s);
const validToken = s => typeof s==='string' && /^[a-f0-9]{32,64}$/.test(s);
async function createCode(d){
  // A dropped reply must not strand the host. A fresh request carries a
  // random token and nonce. Only retries of that pair produce the same code.
  // The auth digest stored in the database is computed separately.
  let bytes;
  if(hasExtended(d.version)&&d.nonce!==undefined){
    refuse(!validToken(d.nonce),'Invalid creation request');
    const input=enc.encode(d.version+':room:'+d.token+':'+d.nonce);
    bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',input),0,8);
  }else bytes=crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes,x=>CODE_CHARS[x & 31]).join('');
}
function newSeed(){ return (crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff) || 1; }
async function digest(token){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token))),b => b.toString(16).padStart(2,'0')).join('');
}
function profile(data,fallback){
  const name = (typeof data.name==='string'?data.name:'').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._'-]/gu,'').trim().slice(0,20);
  return { name:name||'Pilot '+(fallback+1), faction:index(data.faction)?data.faction:fallback, ready:false, ai:false };
}
function id(n){return int(n,1000000000);}
function point(obj,x,y,version){
  const limit=reach(version)?240:version===CROWN?120:80;
  refuse(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>limit||y>limit,'Order outside the field');
  obj.x = x; obj.y = y;
}
// The Worker validates the vocabulary, shape and caller. Power, ownership,
// faction and terrain checks run at the exact execution tick in sim.js.
const buildings=['reactor','refinery','barracks','factory','turret','radar'];
const units=['miner','rifle','rocket','buggy','tank','artillery','mech'];
const allBuildings=[...buildings,'wall','flak','airfield','dock','hail','coil','blade'];
const seventhUnits=[...units,'marine','cutter','landing','lift','fighter','carrier','shrike','goliath','mole'];
const allUnits=[...seventhUnits,'tide','peregrine','guard','anvil','breaker','bellwether','scout','ghost','veil','undertow'];
const horizonBuildings=[...allBuildings,'satellite'];
const astraBuildings=[...horizonBuildings,'lab'];
const urbanUnits=[...allUnits,'engineer'];
function order(input,seat,version){
  const legacy=version===LEGACY;
  refuse(!input||typeof input!=='object');
  const c = {p:seat,cmd:input.cmd};
  switch(c.cmd){
    case 'withdraw61':
      refuse(version!==VERSION||typeof input.cover!=='boolean'||typeof input.smoke!=='boolean'||
        !Array.isArray(input.ids)||!input.ids.length||input.ids.length>8||input.ids.some(n=>!id(n)||!n),'Invalid withdrawal')
      c.ids=[...new Set(input.ids)]
      c.cover=input.cover;c.smoke=input.smoke
      point(c,input.x,input.y,version)
      break
    case 'smoke58':
      if(version===VERSION&&input.ids!==undefined){
        refuse(!Array.isArray(input.ids)||input.ids.length>8||!input.ids.includes(input.id)||input.ids.some(n=>!id(n)||!n),'Invalid Smoke squad')
        c.ids=[...new Set(input.ids)]
      }
      // Fall through for common deployer checks.
    case 'dig58':
      refuse(version!==VERSION&&version!==FIRE&&version!==LIGHT&&version!==AFTER||!id(input.id)||!input.id,'Invalid field order')
      c.id=input.id
      break
    case 'takeCover':
      refuse(version!==VERSION&&version!==FIRE&&version!==LIGHT&&version!==AFTER&&version!==GROUND||!Array.isArray(input.ids)||!input.ids.length||input.ids.length>8||
        input.ids.some(n=>!id(n)||n===0),'Invalid cover order')
      c.ids=[...new Set(input.ids)]
      break
    case 'homeGuard':
      refuse(version!==VERSION&&version!==FIRE&&version!==LIGHT&&version!==AFTER&&version!==GROUND&&version!==WIND||typeof input.enabled!=='boolean','Invalid recovery order')
      c.enabled=input.enabled
      break
    case 'mission':{
      refuse(!hasAtlas(version)||!MISSION_ACTIONS.includes(input.action),'Unknown mission order')
      c.action=input.action
      if(input.ids!==undefined){
        refuse(!Array.isArray(input.ids)||input.ids.length>160||input.ids.some(n=>!id(n)||n===0),'Invalid crew')
        c.ids=[...new Set(input.ids)]
      }
      for(const field of ['site','choice'])if(input[field]!==undefined){
        refuse(!int(input[field],15),'Invalid mission selection')
        c[field]=input[field]
      }
      break
    }
    case 'research':case 'operate':
      refuse(!research(version)||![0,1].includes(input.branch),'Invalid research order');
      c.branch=input.branch;
      if(c.cmd==='operate'){
        refuse(![0,1].includes(input.site),'Invalid research site');c.site=input.site;
        if(input.level!=null){refuse(![4,5].includes(input.level));c.level=input.level}
        if(input.unit!=null){refuse(!id(input.unit));c.unit=input.unit}
      }
      break;
    case 'cancelResearch':refuse(!research(version));break;
    case 'salvo':
      refuse(!research(version)||!id(input.id)||!['hold','late'].includes(input.mode),'Invalid artillery order');
      point(c,input.x,input.y,version);c.id=input.id;c.mode=input.mode;break;
    case 'build':
      refuse(!(legacy?buildings:research(version)?astraBuildings:version===HORIZON?horizonBuildings:allBuildings).includes(input.type));
      c.type=input.type;point(c,input.x,input.y,version);
      break;
    case 'train':
      refuse(!(legacy?units:version===SEVENTH?seventhUnits:urban(version)?urbanUnits:allUnits).includes(input.type),'Unknown unit');c.type=input.type;
      if (id(input.id)) c.id=input.id;
      break;
    case 'repair':case 'sell':case 'rally':case 'cancel':
      refuse(!id(input.id));c.id=input.id;
      if(c.cmd==='rally') point(c,input.x,input.y,version);
      break;
    case 'defend':case 'garrison':case 'capture':case 'fortify':
      refuse(!urban(version),'Unknown order');
      if(c.cmd==='defend')point(c,input.x,input.y,version);
      if(c.cmd!=='defend'||input.target!=null){
        refuse(!id(input.target),'Invalid target');c.target=input.target;
      }
      // Fall through to validate the selection, as with transports.
    case 'deploy':case 'load':case 'unload':
      refuse(legacy,'Unknown order');
      // fall through to the common selection validator
    case 'move':case 'attackMove':case 'stop':case 'attack':case 'harvest':
      refuse(!Array.isArray(input.ids)||!input.ids.length||input.ids.length>250||!input.ids.every(id),'Invalid unit selection');
      c.ids=[...new Set(input.ids)];
      if(input.append===true&&(c.cmd==='move'||c.cmd==='attackMove'))c.append=true;
      if (c.cmd==='attack'||c.cmd==='load'){refuse(!id(input.target)); c.target=input.target;}
      if (c.cmd==='move'||c.cmd==='attackMove'||c.cmd==='harvest'||(c.cmd==='attack'&&Number.isFinite(input.x)&&Number.isFinite(input.y))) point(c,input.x,input.y,version);
      break;
    case 'ability':point(c,input.x,input.y,version);break;
    case 'resign':break;
    default:refuse(true,'Unknown order');
  }
  return c;
}
const prepare = (db,sql,...values) => db.prepare(sql).bind(...values);
function info(row,seat,now){
  const room=JSON.parse(row.lobby);
  for(const [i,p] of room.players.entries()){
    if(i!==seat&&p&&!p.ai&&!p.left&&room.seen?.[i]&&now-room.seen[i]>=QUIET)p.offline=true;
  }
  delete room.seen;
  delete room.previous;
  // Lobby changes bump rev. Offline markers can change between heartbeats.
  const tag=row.rev==null?undefined:row.rev*8+room.players.reduce((bits,p,i)=>p?.offline?bits|(1<<i):bits,0);
  return {room,seat,tag,until:0,entries:[],more:false};
}
function markSeen(room,seat,now){
  // Existing rooms start their first observation period on the new build.
  room.seen??=room.players.map(p=>p&&!p.ai&&!p.left?now:0);
  room.seen[seat]=Math.max(now,room.seen[seat]||0);
}
// Presence is independent of the released clock, seat ownership and orders.
// A concurrent control change wins the comparison. The next poll retries.
async function heartbeat(db,row,seat,now){
  const room=JSON.parse(row.lobby),prev=room.host;
  const stale=seat!==prev&&room.seen?.[prev]&&now-room.seen[prev]>=HOST_GRACE;
  if(!stale&&room.seen?.[seat]&&now-room.seen[seat]<PULSE)return info(row,seat,now);
  markSeen(room,seat,now);
  if(stale){
    room.host=seat;
    room.players[seat].ready=true;
    room.players[prev].ready=false;
  }
  const latest=await prepare(db,'UPDATE rl_rooms SET updated=max(updated,?),lobby=?,rev=rev+1 WHERE code=? AND rev=? RETURNING lobby,rev',now,JSON.stringify(room),room.code,row.rev).first();
  return info(latest||row,seat,now);
}
async function control(db,d,key,now){
  if(d.op==='create'){
    const seat=0, code=await createCode(d),host=profile(d,seat);
    host.ready=true;
    const map=d.map??(d.version===LEGACY ? 0 : 3);
    refuse(!validMap(map,d.version),'Unknown battlefield');
    const lobby={code,seen:[now,0,0],host:0,round:1,phase:'lobby',players:[host,null,null],map,difficulty:index(d.difficulty)?d.difficulty:1,seed:newSeed(),version:d.version};
    victoryRule(lobby,d);
    // A room's simulation rules never follow a client's mutable options.
    if(hasExtended(d.version)){
      refuse(d.pioneer!==undefined&&typeof d.pioneer!=='boolean','Unknown starting forces');
      if(expedition(d.version))lobby.expedition=true;
      lobby.extended=true;lobby.pioneer=map===10||d.pioneer===true;
    }
    setFormat(lobby,d)
    const [,ins] = await db.batch([
      prepare(db,'DELETE FROM rl_rooms WHERE updated < ?',now-24*HOUR),
      prepare(db,'INSERT OR IGNORE INTO rl_rooms (code,rev,round,started,updated,until,lobby,auth) VALUES(?,1,1,0,?,0,?,?) RETURNING lobby',code,now,JSON.stringify(lobby),JSON.stringify([key,null,null]))]);
    if(!ins.results.length&&hasExtended(d.version)&&d.nonce){
      const row=await prepare(db,`SELECT * FROM rl_rooms WHERE code=? AND json_extract(auth,'$[0]')=? AND json_extract(lobby,'$.version')=?`,code,key,d.version).first();
      if(row)return heartbeat(db,row,seat,now);
    }
    refuse(!ins.results.length,'Please create another room',409);
    return info(ins.results[0],seat,now);
  }
  // Only the lobby, not the frame-release fence, shares this revision.
  for(let attempt=0;attempt<5;attempt++){
    const row=await prepare(db,'SELECT * FROM rl_rooms WHERE code=? AND updated >= ?',d.code,now-24*HOUR).first();
    refuse(!row,'Room expired or code not found',404);
    const room=JSON.parse(row.lobby),auth=JSON.parse(row.auth);
    let seat=auth.indexOf(key);
    const playing=room.phase==='playing';
    refuse(room.version!==d.version,'Different game editions. Refresh the game and reopen the invitation.',410);
    if(d.op==='finish'){
      // One previous round, readable only by its still-seated participants.
      // Never transmit the private roster or permit writes through this path.
      const prev=room.previous;
      refuse(seat<0||!prev||prev.keys[seat]!==key||prev.round!==d.round||
        prev.expires<=now||!int(d.cursor,Number.MAX_SAFE_INTEGER),'Recording unavailable',404);
      const page=await prepare(db,'SELECT seq,tick,orders FROM rl_journal WHERE code=? AND round=? AND seq>? ORDER BY seq ASC LIMIT '+(PAGE_SIZE+1),d.code,d.round,d.cursor).all();
      return {until:prev.until,more:page.results.length>PAGE_SIZE,
        entries:page.results.slice(0,PAGE_SIZE).map(v=>[v.seq,v.tick,JSON.parse(v.orders)])};
    }
    if (d.op==='join' && seat===-1) {
      refuse(playing,'This match is already running',409);
      seat=auth.indexOf(null);
      refuse(seat<0,'All three seats are taken',409);
      auth[seat]=key;
      room.players[seat]=profile(d,seat);
    } else {
      refuse(seat<0,'This seat has been released',403);
      if(d.op==='join'||d.op==='resume'||d.op==='sync') return heartbeat(db,row,seat,now);
      refuse(d.round!==room.round,'The room changed. Wait for the lobby to refresh.',409);
      if(d.op==='leave'){
        auth[seat]=null;
        if(playing) room.players[seat].left=true;
        else room.players[seat]=null;
        if(seat===room.host){
          room.host=auth.findIndex((v,i)=>v&&now-(room.seen?.[i]||0)<QUIET);
          if(room.host===-1)room.host=auth.findIndex(Boolean);
          if(room.host!==-1)room.players[room.host].ready=true;
        }
      } else if(d.op==='rematch'){
        refuse(!playing||room.host!==seat,'Only the host can reset a match',409);
        if(terminal(room.version))room.previous={keys:auth.slice(),round:room.round,expires:now+10*60000};
        room.round++;room.phase='lobby';room.seed=newSeed();
        room.players=room.players.map((p,i)=>!auth[i]?null:{...p,ready:i===seat});
      } else {
        refuse(playing,'This match has started',409);
        if(d.op==='ready'){
          if(seat!==room.host)room.players[seat].ready=!!d.ready;
        } else if(d.op==='faction'&&d.version!==LEGACY){
          refuse(!index(d.faction),'Unknown faction');
          room.players[seat].faction=d.faction;
          room.players[seat].ready=seat===room.host;
        } else {
          refuse(seat!==room.host,'Host controls only',409);
          if(d.op==='kick'){
            refuse(!index(d.remove)||d.remove===seat||!auth[d.remove],'Invalid seat');
            auth[d.remove]=null;room.players[d.remove]=null;
          }else if(d.op==='configure'){
            if(d.map!==undefined){
              refuse(!validMap(d.map,d.version),'Unknown battlefield');
              room.map=d.map;
            }
            victoryRule(room,d);
            if(index(d.difficulty))room.difficulty=d.difficulty;
            if(d.pioneer!==undefined){
              refuse(!hasExtended(d.version)||typeof d.pioneer!=='boolean','Unknown starting forces');
              room.pioneer=d.pioneer;
            }
            if(room.map===10)room.pioneer=true;
            setFormat(room,d)
            room.players.forEach((p,i)=>{if(p)p.ready=i===seat;});
          }else if(d.op==='start'){
            refuse(room.players.some(p=>p&&!p.ready),'Wait for all commanders to ready up',409);
            refuse(room.players.some((p,i)=>p&&i!==seat&&room.seen?.[i]&&now-room.seen[i]>=QUIET),'Wait for offline commanders to reconnect or remove them',409);
            const used=new Set(room.players.filter(Boolean).map(p=>p.faction));
            room.players=room.players.map((p,i)=>{
              if(p)return p;
              const faction=[0,1,2].find(f=>!used.has(f))??i;used.add(faction);
              return {name:['Kestrel','Foundry','Helix'][faction]+' AI',faction,ai:true,ready:true};
            });
            room.phase='playing';
          }else refuse(true);
        }
      }
    }
    markSeen(room,seat,now);
    room.seen=auth.map((v,i)=>v?room.seen[i]:0);
    const apply=JSON.stringify(room),tokens=JSON.stringify(auth);
    if(room.host===-1){
      const out=await prepare(db,'DELETE FROM rl_rooms WHERE code=? AND rev=? RETURNING code',d.code,row.rev).first();
      if(out)return {left:true};continue;
    }
    if(playing&&d.op==='leave'){
      // Serialize resignation at the current unreleased tick, then revoke seat.
      const check=' WHERE code=? AND rev=?';
      const results=await db.batch([
        prepare(db,'UPDATE rl_rooms SET until=max(until,cast((?-started)/100 AS INTEGER))'+check,now,d.code,row.rev),
        prepare(db,"INSERT OR IGNORE INTO rl_journal (code,round,seat,nonce,tick,orders) SELECT code,round,?,'exit',until,? FROM rl_rooms"+check,seat,JSON.stringify([{cmd:'resign',p:seat}]),d.code,row.rev),
        prepare(db,'UPDATE rl_rooms SET auth=?,lobby=?,updated=?,rev=rev+1'+check+' RETURNING rev',tokens,apply,now,d.code,row.rev)
      ]);
      if(results[2].results.length)return {left:true};
      continue;
    }
    // Capture the released tick in the same update as the round transition.
    const lobbyValue=d.op==='rematch'&&terminal(room.version)?"json_set(?, '$.previous.until', until)":"?";
    const next=await prepare(db,'UPDATE rl_rooms SET updated=?,rev=rev+1,round=?,started=?,until=0,lobby='+lobbyValue+',auth=? WHERE code=? AND rev=? RETURNING lobby',
      now,room.round,room.phase==='playing'?now+500:0,apply,tokens,d.code,row.rev).first();
    if(next)return d.op==='leave'?{left:true}:info(next,seat,now);
  }
  refuse(true,'Room changed. Please try again.',409);
}

async function sync(db,d,key,now){
  refuse(!index(d.seat)||!int(d.round,1e8)||!int(d.cursor,Number.MAX_SAFE_INTEGER));
  const seat=d.seat,params=[d.code,d.round,key,now-24*HOUR,d.version];
  // The seat index is checked as an integer 0..2 above. Compare inside all
  // statements in one serialized D1 batch, including reads of journal pages.
  const where="code=? AND round=? AND started>0 AND json_extract(auth,'$["+seat+"]')=? AND updated>=? AND json_extract(lobby,'$.version')=?";
  const list=[];
  let extent=0;
  if(d.orders?.length){
    refuse(!validToken(d.nonce)||!Array.isArray(d.orders)||d.orders.length>12);
    const orders=d.orders.map(c=>order(c,seat,d.version));
    // Confirm the map from the room inside the same write. Never trust
    // client dimensions, or impose a second round trip for a long move.
    for(const c of orders)if(c.x!=null)extent=Math.max(extent,c.x,c.y);
    const field=extent>120?" AND json_extract(lobby,'$.map')=10":
      extent>80?" AND json_extract(lobby,'$.map') IN (9,10)":"";
    // D1 executes this batch atomically. If a step became available since
    // the last poll, attach the order to that newest still-unreleased step
    // and return it in this same reply. The previous fence is a hard floor.
    list.push(prepare(db,'INSERT OR IGNORE INTO rl_journal (code,round,seat,nonce,tick,orders) SELECT code,round,?,?,max(until,cast((?-started)/100 AS INTEGER)-1),? FROM rl_rooms WHERE '+where+field,seat,d.nonce,now,JSON.stringify(orders),...params));
  }
  const advanceIndex=list.length;
  list.push(prepare(db,'UPDATE rl_rooms SET until=max(until,cast((?-started)/100 AS INTEGER)) WHERE '+where+' RETURNING lobby,rev,until,started',now,...params));
  if(d.check){
    const {tick,hash}=d.check;
    refuse(!int(tick,1e8)||typeof hash!=='string'||!/^[a-f0-9]{8}$/.test(hash));
    list.push(prepare(db,'INSERT OR IGNORE INTO rl_journal (code,round,seat,nonce,tick,orders) SELECT code,round,?,?,until,? FROM rl_rooms WHERE '+where+' AND until>=?',seat,'check-'+tick+'-'+hash,JSON.stringify({at:tick,hash,seat,...(terminal(d.version)&&d.check.final===true?{final:true}:{})}),...params,tick));
  }
  list.push(prepare(db,'SELECT seq,tick,orders FROM rl_journal WHERE code=? AND round=? AND seq>? AND EXISTS(SELECT 1 FROM rl_rooms WHERE '+where+') ORDER BY seq ASC LIMIT '+(PAGE_SIZE+1),d.code,d.round,d.cursor,...params));
  const result=await db.batch(list), row=result[advanceIndex].results[0];
  if(!row)return control(db,d,key,now);
  if(extent>80){
    const map=JSON.parse(row.lobby).map;
    refuse(map!==10&&(map!==9||extent>120),'Order outside the field');
  }
  const entries=result.at(-1).results;
  const more=entries.length>PAGE_SIZE;
  const until=more?Math.min(row.until,entries[PAGE_SIZE].tick):row.until;
  // The heartbeat maintains the expiry index. Keep the tick fence atomic
  // and skip retransmitting identical seats only for opted-in clients.
  const out=await heartbeat(db,row,seat,now);
  if(out.tag!=null&&out.tag===d.tag)delete out.room;
  return {...out, until, more, next:Math.max(0,Math.min(100,row.started+(row.until+1)*100-now)), entries:entries.slice(0,PAGE_SIZE).map(v=>[v.seq,v.tick,JSON.parse(v.orders)])};
}

export async function handleRoom(request,db){
  const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  try{
    refuse(!db,'The room service is unavailable. Solo play remains available.',503);
    refuse(request.method!=='POST'||!request.headers.get('content-type')?.includes('application/json'),'Expected JSON',415);
    refuse(Number(request.headers.get('content-length'))>48000,'Order too large',413);
    const raw=await request.text();refuse(raw.length>48000,'Order too large',413);
    let d;try{d=JSON.parse(raw)}catch{refuse(true);}
    refuse(!d||!validToken(d.token)|| (d.op!=='create'&&!validCode(d.code)));
    refuse(!hasExtended(d.version)&&d.version!==SEVENTH&&d.version!==LEGACY,'Game versions differ. Refresh the game.',410);
    const key=await digest(d.token),now=Date.now();
    return respond(await (d.op==='sync'&&d.playing?sync:control)(db,d,key,now));
  }catch(e){
    if(e.status)return respond({error:e.message},e.status);
    console.error('Room service failure',e.name);
    return respond({error:'Connection interrupted. Please retry.'},503);
  }
}
