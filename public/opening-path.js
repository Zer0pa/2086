// A War room drill owns its scene. Only authored choices enter, and only
// observations in tiles along and across the wall leave. No match or save.
import {createGame,step,D,maxHealth,ceasefire,detected} from './sim.js'

export const openingPreview=options=>trial(options,false)
export const openingPath=options=>trial(options,true)

function trial({layout='compact',waypoint=false,alternate=false,traffic=false}={},run){
 if(!['compact','wide','road'].includes(layout))throw Error('Unknown opening')
 const r=D.wall.r,inner=r*(layout==='wide'?4:3),outer=inner+2*r
 const walls=layout==='road'?[]:[-outer,-inner,inner,outer].map(x=>({x,y:0,r}))
 const angle=alternate?Math.PI/2:Math.PI/4,a=Math.cos(angle),b=Math.sin(angle)
 const world=(x,y)=>({x:32+a*x-b*y,y:32+b*x+a*y})
 const s=createGame({series:5,format:'standard',map:0,seed:1729,players:[0,1,2].map(()=>({ai:false}))})
 s.entities=[];s.rocks=[];s.ore=[];s.sites=[];s.geom++

 // As in the convoy drill, stage the completed position. The reference
 // builds the four ordinary Bulwarks and lets construction finish at rest.
 const q=v=>Math.round(v*10000)/10000
 function place(p,type,pos){
  const hp=maxHealth(s,p,type),x=q(pos.x),y=q(pos.y)
  const e={id:s.next++,p,type,x,y,hp,maxHp:hp,build:1,a:0,target:null,queue:[],progress:0,cd:0}
  if(D[type].building){e.repair=false;e.rally=null}
  else Object.assign(e,{walking:false,order:'guard',goal:null,anchor:{x,y}})
  if(type==='miner')Object.assign(e,{order:'harvest',cargo:0,deposit:-1})
  s.entities.push(e)
  return e
 }
 place(0,'core',world(0,-7.4))
 place(1,'core',{x:7,y:7})
 place(2,'core',{x:54,y:54})
 place(0,'reactor',world(-7.5,-3))
 place(0,'barracks',world(7.5,-3))
 const units=[place(0,'miner',world(alternate?2:-2,4))]
 const lanes=traffic?[-1.1,1.1]:[]
 lanes.forEach((x,i)=>units.push(place(i+1,'buggy',world(x,-4))))
 for(const wall of walls)place(0,'wall',world(wall.x,wall.y))
 const tracks=units.map(({p,type})=>({p,type,r:D[type].r,points:[]}))

 // Gate the preview, every position and each line result on actual sight.
 function observe(i){
  if(s.winner!==null||s.players[0].dead||!ceasefire(s))throw Error('Rehearsal ended')
  for(const e of units){
   if(e.hp<=0||e.embarked||!s.entities.includes(e)||!detected(s,0,e))throw Error('Rehearsal out of sight')
   const track=tracks[e.p],dx=e.x-32,dy=e.y-32
   const x=dx*a+dy*b,y=dy*a-dx*b
   track.points.push({x,y})
   const distance=e.p?-y:y
   if(distance<=0&&!track.via)track.via=!walls.length?'direct':Math.abs(x)<inner?'gap':'outside'
   if(distance<=-3&&!track.at)track.at=i
  }
 }
 // Refresh the staged totals at rest before issuing normal 10 Hz orders.
 s.tick=run?84:85
 if(run)step(s)
 observe(0)
 if(!run)return {walls,tracks,ticks:0}
 const move=(p,x,y)=>({cmd:'move',p,ids:[units[p].id],...world(x,y)})
 const home=move(0,0,-4)
 const orders=waypoint?[move(0,0,0),{...home,append:true}]:[home]
 lanes.forEach((x,i)=>orders.push(move(i+1,x,4)))
 for(let i=1;i<=85;i++){
  step(s,i===1?orders:[])
  observe(i)
  if(tracks.every(t=>t.at))return {walls,tracks,ticks:i}
 }
 throw Error('Return line not reached')
}
