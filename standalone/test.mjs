// No network traffic. Real SQLite, room handlers, event queues, timers and
// independent browser storage. The transport is the only substituted layer.
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { setTimeout as wait } from 'node:timers/promises';
import { handleRoom } from '../lib/room-core.mjs';
import {createGame,step} from '../public/sim.js';
import { Network } from '../public/net.js';
import { openDatabase } from './storage.mjs';
const db=openDatabase();
const token=n=>n.toString(16).padStart(32,'0');
function request(body){
  return handleRoom(new Request('https://room.local/api/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),db);
}
async function cmd(body,status=200){
  const response=await request({version:'rift-2',...body});
  const result=await response.json();
  assert.equal(response.status,status,JSON.stringify([body.op,result]));return result;
}
const original=Date.now;
let wall=original();
Date.now=()=>wall;
const {room:{code}}=await cmd({token:token(1),op:'create',name:'Alpha',map:2,difficulty:2});
const control=(n,op,extra={},status=200)=>cmd({token:token(n),code,op,round:1,...extra},status);
await Promise.all([control(2,'join',{name:'Bravo'}),control(3,'join',{name:'Charlie'})]);
await control(4,'join',{},409);
const b=(await control(2,'resume')).seat,c=(await control(3,'resume')).seat;
assert.notEqual(b,c);
await control(1,'start',{},409);
await control(2,'start',{},409);
await control(1,'kick',{remove:c});await control(3,'resume',{},403);
assert.equal((await control(3,'join',{name:'Charlie'})).seat,c);
await Promise.all([control(2,'ready',{ready:true}),control(3,'ready',{ready:true})]);
assert.equal((await control(1,'configure',{map:0})).room.players[b].ready,false);
await Promise.all([control(2,'ready',{ready:true}),control(3,'ready',{ready:true})]);
const {room}=await control(1,'start');
assert.equal(room.phase,'playing');assert.ok(room.players.every(p=>!p.ai));
assert.equal(room.map,0);assert.equal(room.difficulty,2);
await control(4,'join',{},409);
await control(3,'rematch',{},409);
console.log('PASS  Three separate seats, concurrent joins, guest readiness, configuration reset, host control, kick and room cap.');
wall+=3500;
const packet=(n,seat,nonce,orders,cursor=0,status=200)=>control(n,'sync',{seat,nonce:token(nonce),orders,playing:true,cursor},status);
const first=await packet(1,0,60,[{cmd:'train',p:c,type:'miner'}]);
assert.equal(first.entries[0][2][0].p,0);assert.equal(first.until,30);
const received=await packet(1,0,60,[{cmd:'train',type:'miner'}]);
assert.deepEqual(received.entries,first.entries);
const imposter=await packet(2,c,51,[{cmd:'resign'}]);
assert.equal(imposter.seat,b);assert.equal(imposter.entries.length,0);
await packet(2,b,52,[{cmd:'build',type:'core',x:-8,y:9000}],0,400);
const peek=await packet(3,c,53,[]);assert.equal(peek.entries.length,1);
wall-=2000;
const write=await packet(3,c,50,[{cmd:'move',ids:[55],x:4,y:5}]);
assert.equal(write.entries[1][1],first.until);
console.log('PASS  Wrong-seat command prevented, caller identity forced, idempotent retransmission, no mutable released ticks after backward clock jump.');
wall+=2500;
let cursor=write.entries[1][0];
for(let i=0;i<405;i++){
  const u=await packet(3,c,500+i,[{cmd:'stop',ids:[1111]}],cursor);
  assert.equal(u.entries.length,1);cursor=u.entries[0][0];
}
wall+=300;
let replay=await packet(2,b,56,[]);
assert.equal(replay.more,true);
assert.equal(replay.until,35);
const items=[...replay.entries];
while(replay.more){replay=await packet(2,b,57,[],items.at(-1)[0]);items.push(...replay.entries)}
assert.equal(items.length,407);assert.equal(new Set(items.map(i=>i[0])).size,407);assert.equal(replay.until,38);
await control(1,'leave');
const exit=await packet(2,b,58,[],cursor);
assert.equal(exit.room.host,1);assert.equal(exit.entries[0][2][0].cmd,'resign');
assert.equal(exit.room.players[0].left,true);
await control(1,'resume',{},403);
const nextHost=b===1?2:3;
const reset=await control(nextHost,'rematch');assert.equal(reset.room.round,2);assert.equal(reset.room.players[0],null);
await control(b===1?3:2,'ready',{ready:true,round:2});
const bots=await control(nextHost,'start',{round:2});assert.ok(bots.room.players[0].ai);
await control(nextHost,'sync',{playing:true,round:1,seat:1,cursor:0,nonce:token(2353),orders:[{cmd:'resign'}]});
const again=await control(nextHost,'sync',{playing:true,round:2,seat:1,cursor:0});
assert.deepEqual(again.entries,[]);
console.log('PASS  407 journal rows and paginated replay, host resignation, promotion, rematch, vacant seat AI and old-round isolation.');
Date.now=original;
const storage=new AsyncLocalStorage();
const stores=[new Map(),new Map(),new Map()];
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:k=>storage.getStore().get(k), setItem:(k,v)=>storage.getStore().set(k,v),removeItem:k=>storage.getStore().delete(k)
}});
let lostOnce=false;
globalThis.fetch=async(url,options)=>{
  assert.equal(url,'/api/rooms');
  const data=JSON.parse(options.body),response=await request(data);
  if(data.orders?.length&&!lostOnce){lostOnce=true;throw new Error('Simulated reply lost after commit')}
  return response;
};
const clients=[],problems=[],started=[];
const as=(i,fn)=>storage.run(stores[i],fn);
const client=i=>new Network({onError:m=>problems.push(m),onStart:(o,p)=>{started[i]=o;assert.equal(p,i)}});
const all=selector=>Promise.all(clients.map((n,i)=>as(i,()=>selector(n,i))));
const until=async fn=>{const expiry=original()+7000;while(!fn()&&original()<expiry)await wait(50);assert.ok(fn(),'Timed out waiting for room update')};
try{
  for(let i=0;i<3;i++)clients.push(client(i));
  const h=clients[0],l=await as(0,()=>h.create({name:'Host',faction:0,map:1,difficulty:0}));
  for(let i=1;i<3;i++)await as(i,async()=>{await clients[i].join(l.code,{name:'Guest'+i,faction:i});await clients[i].ready(true)});
  await as(0,()=>h.start());await until(()=>started.filter(Boolean).length===3);
  assert.deepEqual(started[0],started[1]);assert.deepEqual(started[1],started[2]);
  await all((n,i)=>n.send({cmd:'train',type:'miner'}));
  await until(()=>clients.every(n=>n._cursor>0&&n.targetTick()>8));
  const log=n=>Array.from(n._events.values()).flat();
  assert.equal(log(h).length,3);assert.deepEqual(log(h),log(clients[2]));
  assert.equal(lostOnce,true);
  const save=started[2];clients[2].close();clients[2]=client(2);
  await as(2,()=>clients[2].resume());
  await until(()=>clients[2].targetTick()>8);
  assert.deepEqual(started[2],save);
  assert.deepEqual(log(h),log(clients[2]));
  assert.equal(new Set(log(h).map(o=>o.p)).size,3);
  assert.deepEqual(problems,[]);
  console.log('PASS  Network client polling, lost response and retry, three-view event identity, retained local seat, late replay.');
  Date.now=()=>original()+22000;
  await until(()=>clients.every(n=>n.targetTick()>=200));
  const sims=started.map(o=>createGame(o));
  for(const [i,s] of sims.entries()){
    while(s.tick<200)step(s,clients[i].commandsAt(s.tick));
    if(i===2)s.players[2].money-=100;
    clients[i].report(s);
  }
  await until(()=>sims[0].players[2].money===sims[2].players[2].money);
  assert.deepEqual(sims[0],sims[2]);
  assert.deepEqual(problems,['Local state restored from the match replay.']);
  console.log('PASS  Peer checksum detected deliberate state drift. Local replay restored state.');
  await as(0,()=>h.rematch());
  await until(()=>clients.every(n=>n.room.phase==='lobby'&&n.room.round===2));
  await all(n=>n.leave());
  assert.equal(db.prepare('SELECT count(*) as count FROM rl_rooms WHERE code=?').bind(l.code).first().count,0);
  console.log('PASS  Rematch visible to all seats. Last explicit departure removes the room.');
}finally{
  clients.forEach(n=>n.close());db.close();
}
