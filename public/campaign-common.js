import {D,visible,setOrder} from './sim.js'
import {THEATRES} from './campaign-data.js'

export const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
export const xy=({x,y})=>({x,y})
export const inside=(a,b,r=b.r)=>d2(a,b)<=r*r
export const alive=e=>!!e&&e.p>=0&&e.hp>0&&!e.embarked
export const ground=e=>alive(e)&&!!D[e.type].speed&&(!D[e.type].domain||D[e.type].domain==='amphibious')
export const worker=e=>ground(e)&&(D[e.type].damage||e.type==='engineer')&&!D[e.type].capacity
export const boat=e=>alive(e)&&(e.type==='landing'||D[e.type].domain==='sea'&&D[e.type].speed)
export const escort=e=>ground(e)&&!!D[e.type].damage
export const findUnit=(s,id)=>s.entities.find(e=>e.id===id)
export const chart=s=>THEATRES[s.campaign.theatre]
export const notes=(s,p)=>s.campaign.crews[p]
export const seconds=t=>Math.max(0,Math.ceil(t/10))+'s'
export const clock=t=>String(Math.floor(t/600)).padStart(2,'0')+':'+String(Math.floor(t/10)%60).padStart(2,'0')
export const closest=(units,site)=>units.slice().sort((a,b)=>d2(a,site)-d2(b,site)||a.id-b.id)
export const stationed=e=>!e.walking&&!e.mission&&e.order==='guard'&&!e.watch
export const available=(s,p,site,test=worker)=>closest(s.entities.filter(e=>e.p===p&&test(e)&&stationed(e)&&inside(e,site)&&s.players[p].tech?.field?.unit!==e.id),site)

// This is the complete radio feed. Private reports have individual sequence
// numbers so the other two commanders cannot detect gaps in transmission.
export function signal(s,p,type,text,site=0){
 const c=notes(s,p)
 c.signals.push({id:++c.serial,tick:s.tick,type,text,site})
 if(c.signals.length>10)c.signals.shift()
}
export function broadcast(s,type,text,site=0){
 for(let p=0;p<3;p++)signal(s,p,type,text,site)
}
const slugs=['iraq','egypt','bhutan','pass','zimbabwe','bolivia','atlantic','japan','norway','antarctica']
export function found(s,p,key){
 return notes(s,p).findings.some(f=>f.id===slugs[s.campaign.theatre]+'.'+key)
}
export function finding(s,p,key,title,text,site=0){
 const c=notes(s,p)
 if(found(s,p,key)||s.players[p].dead)return
 c.findings.push({id:slugs[s.campaign.theatre]+'.'+key,title,text,tick:s.tick})
 signal(s,p,'find',title,site)
}
export function award(s,p,n,what,site){
 if(p<0||s.players[p].dead)return
 s.campaign.score[p]+=n
 broadcast(s,'score',what+' · seat '+(p+1)+' +'+n,site)
}

// -1 vacant, -2 contested. This is for adjudication only. An observed
// forecast never calls it over an unseen unit or an unseen body of water.
export function holder(s,at,r=at.r,test=escort){
 let p=-1
 for(const e of s.entities)if(test(e)&&inside(e,at,r)){
   if(p>=0&&p!==e.p)return -2
   p=e.p
 }
 return p
}
export function action(action,label,detail,site,units,extra={}){
 const ids=units?.map(e=>e.id)||[]
 const {choice=0,min=units?1:0,max=min,reason='',duration=0}=extra
 return {action,label,detail,site,choice,min,max,ids,duration,
  reason:reason||(ids.length<min?'Stop a ground fighter or Engineer here':'')}
}
export function start(s,p,a,ids){
 const crew=notes(s,p)
 const team=ids.map(id=>findUnit(s,id))
 for(const u of team){
   setOrder(u,'guard')
   u.mission=a.action
 }
 crew.job={action:a.action,site:a.site,choice:a.choice,label:a.label,start:s.tick,end:s.tick+a.duration,
  team:team.map(u=>({id:u.id,...xy(u)}))}
}
export function valid(s,p,job){
 return job.team.every(at=>{
  const u=findUnit(s,at.id)
  return alive(u)&&u.p===p&&u.mission===job.action&&u.lastHit!==s.tick&&
    !u.walking&&u.order==='guard'&&inside(u,at,.18)&&s.players[p].tech?.field?.unit!==u.id
 })
}
export function release(s,p){
 const c=notes(s,p),job=c.job
 if(!job)return
 for(const at of job.team){
  const u=findUnit(s,at.id)
  if(u?.p===p&&u.mission===job.action)delete u.mission
 }
 c.job=null
}
export function cancel(s,p){
 const job=notes(s,p).job
 if(!job)return
 if(job.action==='call')broadcast(s,'fail','Call interrupted at '+chart(s).landmarks[job.site].name,job.site)
 else signal(s,p,'fail',job.label+' interrupted',job.site)
 release(s,p)
}
export function convoy(s,type,path=chart(s).route,p=-1){
 const c=s.campaign
 return c.cargo={type,p,...xy(path[0]),path:path.map(xy),leg:1,hp:240,maxHp:240,contact:-1,claim:0,born:s.tick}
}
export function publicCargo(actor){
 const {x,y,p,type,hp,maxHp,path,leg}=actor
 return {x,y,p,type,hp,maxHp,from:xy(path[leg-1]),to:xy(path[leg])}
}
export function travelLine(t,pace){
 const dest=t.path[t.leg],d=Math.sqrt(d2(t,dest))
 if(d<=pace){
  t.x=dest.x;t.y=dest.y
  if(t.leg===t.path.length-1)return true
  t.leg++
 }else{
  t.x=Math.round((t.x+(dest.x-t.x)*pace/d)*10000)/10000
  t.y=Math.round((t.y+(dest.y-t.y)*pace/d)*10000)/10000
 }
 return false
}
// Custody transfers after three seconds with exactly one escorting army.
// A crossfire ruins the cargo after 24 seconds. The driver brakes for an
// empty, contested or changing escort. No cargo can deliver itself.
export function custody(s,t,r=5,test=escort){
 const p=holder(s,t,r,test)
 if(t.contact!==p){t.contact=p;t.claim=0}
 if(p===-2){t.hp--;return false}
 if(p<0)return false
 if(p!==t.p&&++t.claim>=30){t.p=p;t.claim=0}
 return t.p===p
}
export function escortOffer(s,p,site,sea=false){
 const t=s.campaign.cargo
 if(!t||!(t.p===p||visible(s,p,t.x,t.y)))return
 const hulls=t.type==='pilot'||t.type==='ferry'
 const free=closest(s.entities.filter(e=>e.p===p&&(hulls?boat(e)||t.type==='ferry'&&e.type==='marine':!sea?escort(e):escort(e)||boat(e))&&!e.mission&&
  (!e.passengers?.length||hulls)&&s.players[p].tech?.field?.unit!==e.id),t)
 return action('escort','Follow '+t.type,'Stay with the load. Crossfire stops the driver. Move or Stop to release.',site,free,
  {max:s.campaign.practice?1:4,reason:free.length?'':'Bring a fighting escort'})
}
